import { requireClient, throwIfError } from '../../utils/supabaseRepository';

const taskFromRow = (row) => ({
  id: row.id, projectId: row.project_id, title: row.title, description: row.description,
  status: row.status, priority: row.priority, dueDate: row.due_date || '',
  followUpDate: row.follow_up_date || '', checklist: row.checklist || [],
  createdAt: row.created_at, updatedAt: row.updated_at,
});
const reportFromRow = (row) => ({
  id: row.id, projectId: row.project_id, version: row.version,
  cutoffDate: row.cutoff_date, snapshot: row.snapshot, createdAt: row.created_at,
});

async function allRows(table, workspaceId, orderColumn = 'created_at') {
  const client = requireClient();
  const rows = [];
  for (let from = 0; ; from += 500) {
    const data = throwIfError(await client.from(table).select('*').eq('workspace_id', workspaceId)
      .order(orderColumn, { ascending: false }).range(from, from + 499)) || [];
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

export async function loadManagement(workspaceId) {
  const [tasks, reports] = await Promise.all([
    allRows('management_tasks', workspaceId), allRows('management_reports', workspaceId),
  ]);
  return { tasks: tasks.map(taskFromRow), reports: reports.map(reportFromRow) };
}

export async function loadManagementEventsForBackup(workspaceId) {
  return allRows('management_task_events', workspaceId);
}

export async function saveManagementTask(task, workspaceId) {
  const row = {
    workspace_id: workspaceId, project_id: task.projectId, title: task.title.trim(),
    description: task.description || '', status: task.status, priority: task.priority,
    due_date: task.dueDate || null, follow_up_date: task.followUpDate || null,
    checklist: task.checklist || [],
  };
  const query = task.id
    ? requireClient().from('management_tasks').update(row).eq('id', task.id)
    : requireClient().from('management_tasks').insert(row);
  return taskFromRow(throwIfError(await query.select('*').single()));
}

export async function deleteManagementTask(id) {
  throwIfError(await requireClient().from('management_tasks').delete().eq('id', id).select('id').single());
}

export async function loadTaskEvents(taskId) {
  const rows = throwIfError(await requireClient().from('management_task_events').select('*')
    .eq('task_id', taskId).order('created_at', { ascending: false }).limit(100)) || [];
  return rows.map((r) => ({ id: r.id, kind: r.kind, body: r.body, createdAt: r.created_at }));
}

export async function addTaskNote(task, workspaceId, body) {
  throwIfError(await requireClient().from('management_task_events').insert({
    workspace_id: workspaceId, project_id: task.projectId, task_id: task.id, kind: 'note', body: body.trim(),
  }));
}

export async function publishReport(projectId, cutoffDate, snapshot) {
  return reportFromRow(throwIfError(await requireClient().rpc('publish_management_report', {
    p_project_id: projectId, p_cutoff_date: cutoffDate, p_snapshot: snapshot,
  })));
}
