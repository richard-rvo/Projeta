import React, { useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { useManagement } from './ManagementContext';
import { ManagementState } from './ManagementTasks';
import { attentionForTask, dueSoon, localDate, projectHealth } from './model';

const tone = { good: 'text-sched-done', attention: 'text-sched-at-risk', critical: 'text-sched-late', insufficient: 'text-text-3' };
const label = { good: 'Em dia', attention: 'Atenção', critical: 'Crítico', insufficient: 'Dados insuficientes' };

export function HealthSummary({ project }) {
  const { state, updateProjectPatch } = useContext(AppContext);
  const management = useManagement();
  if (!management) return null;
  if (management.status === 'loading') return <p className="text-small text-text-3">Carregando saúde…</p>;
  if (management.status === 'error') return <p role="alert" className="text-small text-sched-late">Saúde indisponível: {management.error} <button onClick={management.refresh}>Tentar novamente</button></p>;
  const { tasks } = management;
  const health = projectHealth(project, state.tasks.filter((t) => t.projectId === project.id), tasks.filter((t) => t.projectId === project.id));
  const markReviewed = () => updateProjectPatch(project.id, { lastReviewedAt: new Date().toISOString() });
  return <section className="rounded-lg border border-line bg-surface-0 p-4 text-small">
    <div className="flex flex-wrap items-center gap-3"><h3 className="font-semibold text-text-1">Saúde do projeto</h3><strong className={tone[health.overall]}>{label[health.overall]}</strong><button className="ml-auto rounded-md border border-line px-3 py-1.5 hover:bg-surface-2" onClick={markReviewed}>Registrar revisão de hoje</button></div>
    <div className="mt-3 grid gap-4 sm:grid-cols-2"><div><strong className={tone[health.schedule.status]}>Cronograma · {label[health.schedule.status]}</strong>{health.schedule.reasons.map((r) => <p className="mt-1 text-text-2" key={r}>{r}</p>)}</div><div><strong className={tone[health.management.status]}>Gestão · {label[health.management.status]}</strong>{health.management.reasons.map((r) => <p className="mt-1 text-text-2" key={r}>{r}</p>)}<label className="mt-2 block text-text-3">Revisão esperada <select className="ml-2 rounded border border-line bg-surface-0 p-1 text-text-1" value={project.updateCadence || 'weekly'} onChange={(e) => updateProjectPatch(project.id, { updateCadence: e.target.value })}><option value="daily">Diária</option><option value="weekly">Semanal</option></select></label></div></div>
  </section>;
}

export default function PageToday() {
  const { state, selectProject, setProjectTab } = useContext(AppContext);
  const { tasks, setSelectedTaskId } = useManagement();
  const cutoff = localDate();
  const attention = tasks.filter((t) => attentionForTask(t, cutoff) || dueSoon(t, cutoff));
  const sorted = [...attention].sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
  return <ManagementState><div className="h-full overflow-auto p-5"><div className="mb-5"><h2 className="text-xl font-semibold text-text-1">Hoje</h2><p className="text-small text-text-3">Pendências de gestão e situação dos projetos · {new Date(`${cutoff}T12:00:00`).toLocaleDateString('pt-BR')}</p></div>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]"><section><h3 className="mb-3 font-semibold">Precisa de atenção <span className="text-text-3">{sorted.length}</span></h3>{sorted.length ? <div className="overflow-hidden rounded-lg border border-line bg-surface-0">{sorted.map((task) => <button key={task.id} onClick={() => setSelectedTaskId(task.id)} className="flex w-full flex-wrap items-center gap-3 border-b border-line px-4 py-3 text-left text-small last:border-0 hover:bg-surface-1"><span className="min-w-0 flex-1 font-medium text-text-1">{task.title}</span><span className="text-text-3">{state.projects.find((p) => p.id === task.projectId)?.name}</span><span className={attentionForTask(task) ? 'text-sched-late' : 'text-text-3'}>{attentionForTask(task) || `Próxima · ${task.dueDate}`}</span></button>)}</div> : <p className="rounded-lg border border-dashed border-line p-6 text-small text-text-3">Nenhuma tarefa vencida ou próxima. Abra um projeto para criar tarefas de gestão.</p>}</section>
    <section><h3 className="mb-3 font-semibold">Projetos</h3><div className="space-y-3">{state.projects.map((project) => <div key={project.id} className="rounded-lg border border-line bg-surface-0 p-4"><button className="mb-3 font-semibold text-text-1 hover:underline" onClick={() => selectProject(project.id)}>{project.name}</button><HealthSummary project={project} /><button className="mt-3 text-small text-text-2 hover:underline" onClick={() => { selectProject(project.id); setProjectTab('management'); }}>Ver tarefas →</button></div>)}</div></section></div>
  </div></ManagementState>;
}
