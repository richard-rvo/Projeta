-- Gestão diária separada das tarefas de cronograma.
create table public.management_tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  project_id uuid not null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 10000),
  status text not null default 'todo' check (status in ('todo', 'doing', 'waiting', 'done')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  due_date date,
  follow_up_date date,
  checklist jsonb not null default '[]'::jsonb check (jsonb_typeof(checklist) = 'array' and octet_length(checklist::text) <= 20000),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, project_id),
  foreign key (project_id, workspace_id) references public.projects (id, workspace_id) on delete cascade
);
create index management_tasks_project_status_due_idx on public.management_tasks (project_id, status, due_date);
create index management_tasks_workspace_follow_up_idx on public.management_tasks (workspace_id, follow_up_date) where status = 'waiting';

create table public.management_task_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  project_id uuid not null,
  task_id uuid not null,
  kind text not null check (kind in ('created', 'changed', 'note')),
  body text not null default '' check (char_length(body) <= 4000),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (task_id, project_id) references public.management_tasks (id, project_id) on delete cascade,
  foreign key (project_id, workspace_id) references public.projects (id, workspace_id) on delete cascade
);
create index management_task_events_task_created_idx on public.management_task_events (task_id, created_at desc);

create table public.management_reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  project_id uuid not null,
  version integer not null check (version > 0),
  cutoff_date date not null,
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object' and octet_length(snapshot::text) <= 100000),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (project_id, version),
  foreign key (project_id, workspace_id) references public.projects (id, workspace_id) on delete cascade
);
create index management_reports_project_version_idx on public.management_reports (project_id, version desc);

create trigger management_tasks_stamp_created_at before insert on public.management_tasks
for each row execute function private.stamp_created_at();
create trigger management_tasks_forbid_column_changes before update on public.management_tasks
for each row execute function private.forbid_column_changes('workspace_id', 'project_id', 'created_by', 'created_at');
create trigger management_tasks_set_updated_at before update on public.management_tasks
for each row execute function private.set_updated_at();
create trigger management_task_events_stamp_created_at before insert on public.management_task_events
for each row execute function private.stamp_created_at();
create trigger management_reports_stamp_created_at before insert on public.management_reports
for each row execute function private.stamp_created_at();

-- Histórico completo de alterações, inclusive as feitas fora da UI.
create function private.log_management_task_change() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.management_task_events (workspace_id, project_id, task_id, kind, body, created_by)
    values (new.workspace_id, new.project_id, new.id, 'created', 'Tarefa criada', new.created_by);
  elsif row(new.title, new.description, new.status, new.priority, new.due_date, new.follow_up_date, new.checklist)
     is distinct from row(old.title, old.description, old.status, old.priority, old.due_date, old.follow_up_date, old.checklist) then
    insert into public.management_task_events (workspace_id, project_id, task_id, kind, body, created_by)
    values (new.workspace_id, new.project_id, new.id, 'changed', 'Tarefa atualizada', auth.uid());
  end if;
  return new;
end $$;
create trigger management_task_change_log after insert or update on public.management_tasks
for each row execute function private.log_management_task_change();
revoke all on function private.log_management_task_change() from public, anon, authenticated;

-- Eventos e reports publicados são append-only, inclusive sob papel editor.
alter table public.management_tasks enable row level security;
alter table public.management_tasks force row level security;
alter table public.management_task_events enable row level security;
alter table public.management_task_events force row level security;
alter table public.management_reports enable row level security;
alter table public.management_reports force row level security;
create policy management_tasks_view on public.management_tasks for select to authenticated
using (project_id in (select private.project_ids_with_role('viewer')));
create policy management_tasks_insert on public.management_tasks for insert to authenticated
with check (project_id in (select private.project_ids_with_role('editor')) and created_by = (select auth.uid()));
create policy management_tasks_update on public.management_tasks for update to authenticated
using (project_id in (select private.project_ids_with_role('editor')))
with check (project_id in (select private.project_ids_with_role('editor')));
create policy management_tasks_delete on public.management_tasks for delete to authenticated
using (project_id in (select private.project_ids_with_role('editor')));
create policy management_events_view on public.management_task_events for select to authenticated
using (project_id in (select private.project_ids_with_role('viewer')));
create policy management_events_note on public.management_task_events for insert to authenticated
with check (project_id in (select private.project_ids_with_role('editor')) and kind = 'note'
  and created_by = (select auth.uid()) and exists (
    select 1 from public.management_tasks t where t.id = task_id and t.project_id = management_task_events.project_id
      and t.workspace_id = management_task_events.workspace_id));
create policy management_reports_view on public.management_reports for select to authenticated
using (project_id in (select private.project_ids_with_role('viewer')));
create policy management_reports_insert on public.management_reports for insert to authenticated
with check (project_id in (select private.project_ids_with_role('editor')) and created_by = (select auth.uid()));

revoke all on public.management_tasks, public.management_task_events, public.management_reports from public, anon, authenticated;
grant select, insert, update, delete on public.management_tasks to authenticated;
grant select, insert on public.management_task_events to authenticated;
grant select, insert on public.management_reports to authenticated;
grant all on public.management_tasks, public.management_task_events, public.management_reports to service_role;

-- Versão atribuída no banco sob lock da linha do projeto, evitando colisão entre publicações.
create function public.publish_management_report(p_project_id uuid, p_cutoff_date date, p_snapshot jsonb)
returns public.management_reports language plpgsql security invoker set search_path = '' as $$
declare
  v_workspace_id uuid;
  v_version integer;
  v_report public.management_reports;
begin
  if p_snapshot is null or jsonb_typeof(p_snapshot) <> 'object' then
    raise exception 'invalid_snapshot';
  end if;
  if not coalesce(p_project_id in (select private.project_ids_with_role('editor')), false) then
    raise insufficient_privilege using message = 'project_editor_required';
  end if;
  select workspace_id into v_workspace_id from public.projects where id = p_project_id for update;
  if v_workspace_id is null then raise exception 'project_not_found'; end if;
  select coalesce(max(version), 0) + 1 into v_version from public.management_reports where project_id = p_project_id;
  insert into public.management_reports (workspace_id, project_id, version, cutoff_date, snapshot)
  values (v_workspace_id, p_project_id, v_version, p_cutoff_date, p_snapshot)
  returning * into v_report;
  return v_report;
end $$;
revoke all on function public.publish_management_report(uuid, date, jsonb) from public, anon;
grant execute on function public.publish_management_report(uuid, date, jsonb) to authenticated;
