import React, { useContext, useMemo, useState } from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import { useManagement } from './ManagementContext';
import { ManagementState } from './ManagementTasks';
import { attentionForTask, dueSoon, localDate, projectHealth } from './model';
import { headline } from './PageToday';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { cn } from '../../lib/utils';

/*
 * Hoje · Briefing. Responde, nesta ordem, as duas perguntas do gestor:
 *   1. como estão meus projetos?   2. o que está pendente hoje?
 * Nada aparece duas vezes: projetos em dia e sem plano viram uma linha;
 * ações com o mesmo título em vários projetos viram um grupo.
 */

const RANK = { critical: 0, attention: 1, good: 2, insufficient: 3, done: 4 };
const PILL = {
  critical: { label: 'Crítico', variant: 'late' },
  attention: { label: 'Atenção', variant: 'atRisk' },
  good: { label: 'Em dia', variant: 'done' },
  insufficient: { label: 'Sem plano', variant: 'neutral' },
  done: { label: 'Concluído', variant: 'neutral' },
};
const SEVERITY_RANK = { crítica: 0, alta: 1, média: 2, baixa: 3 };
const severityTone = { crítica: 'text-sched-critical-ink', alta: 'text-sched-late-ink', média: 'text-sched-at-risk-ink', baixa: 'text-text-3' };

const daysBetween = (from, to) => Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / 86400000);
const shortDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');

/** Rótulo de prazo que diz o tamanho do problema, não só que ele existe. */
function dueLabel(task, cutoff) {
  const flag = attentionForTask(task, cutoff);
  if (flag === 'Atrasada') {
    const d = daysBetween(task.dueDate, cutoff);
    return { text: `${d} ${d === 1 ? 'dia' : 'dias'} de atraso`, late: true };
  }
  if (flag) return { text: flag, late: false };
  return { text: shortDate(task.dueDate), late: false };
}

function Kpi({ value, label, alarm }) {
  return <div className="flex min-w-0 flex-1 flex-col gap-0.5 px-5 py-3.5 first:pl-0">
    <span className={cn('text-[1.75rem] font-semibold leading-none tracking-[-0.03em] tabular-nums', alarm && value > 0 ? 'text-sched-late-ink' : 'text-text-1')}>{value}</span>
    <span className="text-small text-text-2">{label}</span>
  </div>;
}

function Section({ title, count, children, action }) {
  return <section className="mt-9 first:mt-0">
    <div className="mb-2.5 flex items-baseline gap-2">
      <h2 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-text-1">{title}</h2>
      {count != null && <span className="text-small tabular-nums text-text-3">{count}</span>}
      {action && <div className="ml-auto">{action}</div>}
    </div>
    {children}
  </section>;
}

const List = ({ children }) => <div className="overflow-hidden rounded-[12px] border border-line bg-surface-1 shadow-[var(--elev-1)]">{children}</div>;
const rowCls = 'flex w-full items-center gap-3 border-b border-line px-4 py-2.5 text-left text-[0.875rem] last:border-0 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:bg-surface-2';

function ProgressBar({ value }) {
  return <span className="flex w-[92px] shrink-0 items-center gap-2" aria-label={`${value}% concluído`}>
    <span className="h-1 flex-1 overflow-hidden rounded-full bg-surface-3"><span className="block h-full rounded-full bg-text-1" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></span>
    <span className="w-8 text-right text-small tabular-nums text-text-2">{value}%</span>
  </span>;
}

function ProjectRow({ item, onOpen }) {
  const { project, health } = item;
  const pill = PILL[health.overall];
  const step = health.nextStep;
  return <div className={cn(rowCls, 'cursor-default hover:bg-transparent')}>
    <Badge variant={pill.variant} className="w-[74px]">{pill.label}</Badge>
    <button type="button" onClick={() => onOpen(project.id)} className="min-w-0 truncate text-left text-[0.875rem] font-semibold text-text-1 hover:underline underline-offset-2" title={project.name}>{project.name}</button>
    <span className="ml-auto min-w-0 truncate text-small text-text-2">{headline(health)}</span>
    {step?.tab && <Button type="button" size="xs" variant="ghost" className="shrink-0 text-text-1" onClick={() => onOpen(project.id, step.tab)}>{step.label}<ArrowRight data-icon="inline-end" /></Button>}
    <ProgressBar value={Math.round(health.schedule.metrics.progress || 0)} />
  </div>;
}

/** Linha que resume um grupo inteiro (em dia, sem plano, concluídos). */
function GroupRow({ status, items, onOpen }) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  const pill = PILL[status];
  return <>
    <button type="button" className={rowCls} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
      <Badge variant={pill.variant} className="w-[74px]">{pill.label}</Badge>
      <span className="min-w-0 truncate text-[0.875rem] text-text-2">{items.map((i) => i.project.name).join(' · ')}</span>
      <span className="ml-auto flex shrink-0 items-center gap-1 text-small text-text-3">{items.length} {items.length === 1 ? 'projeto' : 'projetos'}<ChevronRight className={cn('size-3.5 transition-transform', open && 'rotate-90')} /></span>
    </button>
    {open && items.map((item) => <ProjectRow key={item.project.id} item={item} onOpen={onOpen} />)}
  </>;
}

function ActionGroup({ group, cutoff, projectName, onSelect }) {
  const [open, setOpen] = useState(false);
  const worst = group.tasks[0];
  const due = dueLabel(worst, cutoff);
  const many = group.tasks.length > 1;
  return <>
    <button type="button" className={rowCls} aria-expanded={many ? open : undefined} onClick={() => (many ? setOpen((v) => !v) : onSelect(worst.id))}>
      <span className="min-w-0 flex-1 truncate text-[0.875rem] font-medium text-text-1">{group.title}</span>
      <span className="shrink-0 rounded-full bg-surface-3 px-2 py-px text-micro text-text-2">{many ? `${group.tasks.length} projetos` : projectName(worst.projectId)}</span>
      <span className={cn('w-[124px] shrink-0 text-right text-small tabular-nums', due.late ? 'font-medium text-sched-late-ink' : 'text-text-2')}>{due.text}</span>
      {many && <ChevronRight aria-hidden className={cn('size-3.5 shrink-0 text-text-3 transition-transform', open && 'rotate-90')} />}
    </button>
    {many && open && group.tasks.map((task) => {
      const d = dueLabel(task, cutoff);
      return <button key={task.id} type="button" className={cn(rowCls, 'bg-surface-2 pl-8')} onClick={() => onSelect(task.id)}>
        <span className="min-w-0 flex-1 truncate text-text-2">{projectName(task.projectId)}</span>
        <span className={cn('w-[124px] shrink-0 text-right text-small tabular-nums', d.late ? 'text-sched-late-ink' : 'text-text-2')}>{d.text}</span>
        <span className="w-3.5" />
      </button>;
    })}
  </>;
}

export default function TodayBriefing() {
  const { state, applyRoute } = useContext(AppContext);
  const { tasks, setSelectedTaskId } = useManagement();
  const cutoff = localDate();
  const openProject = (projectId, tab) => applyRoute({ activePage: 'pageProjectWorkspace', activeProjectId: projectId, activeProjectTab: tab || 'overview' });
  const projectName = (id) => state.projects.find((p) => p.id === id)?.name || 'Projeto removido';

  const projects = useMemo(() => state.projects
    .map((project) => ({ project, health: projectHealth(project, state.tasks.filter((t) => t.projectId === project.id), tasks.filter((t) => t.projectId === project.id), cutoff) }))
    .sort((a, b) => RANK[a.health.overall] - RANK[b.health.overall] || (a.health.schedule.metrics.deviation ?? 0) - (b.health.schedule.metrics.deviation ?? 0)),
  [state.projects, state.tasks, tasks, cutoff]);
  const byStatus = (s) => projects.filter((p) => p.health.overall === s);
  const flagged = projects.filter((p) => p.health.overall === 'critical' || p.health.overall === 'attention');

  const live = new Set(state.projects.map((p) => p.id));
  const pending = tasks.filter((t) => live.has(t.projectId) && (attentionForTask(t, cutoff) || dueSoon(t, cutoff)));
  const overdue = pending.filter((t) => attentionForTask(t, cutoff) === 'Atrasada');
  const dueToday = pending.filter((t) => t.dueDate === cutoff || attentionForTask(t, cutoff) === 'Retomar contato');

  // Agrupa por título: a mesma ação em cinco projetos é UMA decisão do gestor.
  const groups = useMemo(() => {
    const map = new Map();
    [...pending].sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999')).forEach((t) => {
      const key = t.title.trim().toLowerCase();
      if (!map.has(key)) map.set(key, { title: t.title.trim(), tasks: [] });
      map.get(key).tasks.push(t);
    });
    return [...map.values()];
  }, [pending]);
  const urgent = groups.filter((g) => attentionForTask(g.tasks[0], cutoff));
  const upcoming = groups.filter((g) => !attentionForTask(g.tasks[0], cutoff));

  const anomalies = state.anomalies
    .filter((a) => a.status === 'aberta' && live.has(a.projectId))
    .sort((a, b) => (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9));

  const rawDate = new Date(`${cutoff}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateLine = rawDate.charAt(0).toUpperCase() + rawDate.slice(1);

  return <ManagementState><div className="h-full overflow-auto"><div className="mx-auto max-w-[1080px] px-8 pb-16 pt-7">
    <p className="text-small text-text-2">{dateLine}</p>

    <div className="mt-3 flex divide-x divide-line border-b border-line">
      <Kpi value={byStatus('critical').length} label="projetos críticos" alarm />
      <Kpi value={byStatus('attention').length} label="em atenção" />
      <Kpi value={overdue.length} label="ações atrasadas" alarm />
      <Kpi value={dueToday.length} label="para hoje" />
    </div>

    <div className="mt-8">
      <Section title="Projetos" count={projects.length}>
        {projects.length ? <List>
          {flagged.map((item) => <ProjectRow key={item.project.id} item={item} onOpen={openProject} />)}
          <GroupRow status="good" items={byStatus('good')} onOpen={openProject} />
          <GroupRow status="insufficient" items={byStatus('insufficient')} onOpen={openProject} />
          <GroupRow status="done" items={byStatus('done')} onOpen={openProject} />
        </List> : <Empty>Nenhum projeto ainda. Crie o primeiro em Projetos.</Empty>}
      </Section>

      <Section title="Pendente hoje" count={urgent.length}>
        {urgent.length ? <List>{urgent.map((g) => <ActionGroup key={g.title} group={g} cutoff={cutoff} projectName={projectName} onSelect={setSelectedTaskId} />)}</List>
          : <Empty>Nada atrasado nem vencendo hoje.</Empty>}
      </Section>

      {upcoming.length > 0 && <Section title="Próximos 7 dias" count={upcoming.length}>
        <List>{upcoming.map((g) => <ActionGroup key={g.title} group={g} cutoff={cutoff} projectName={projectName} onSelect={setSelectedTaskId} />)}</List>
      </Section>}

      {anomalies.length > 0 && <Section title="Anomalias abertas" count={anomalies.length}>
        <List>{anomalies.map((a) => <button key={a.id} type="button" className={rowCls} onClick={() => openProject(a.projectId, 'anomalies')}>
          <span className="min-w-0 flex-1 truncate text-[0.875rem] font-medium text-text-1">{a.title}</span>
          <span className="shrink-0 truncate text-small text-text-2">{projectName(a.projectId)}</span>
          <span className={cn('w-[124px] shrink-0 text-right text-small capitalize', severityTone[a.severity] || 'text-text-3')}>{a.severity}</span>
        </button>)}</List>
      </Section>}
    </div>
  </div></div></ManagementState>;
}

const Empty = ({ children }) => <p className="rounded-[12px] border border-dashed border-line-strong px-4 py-5 text-small text-text-2">{children}</p>;
