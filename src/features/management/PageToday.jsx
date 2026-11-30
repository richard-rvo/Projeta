import React, { useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { useManagement } from './ManagementContext';
import { ManagementState } from './ManagementTasks';
import { attentionForTask, dueSoon, localDate, projectHealth } from './model';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { ArrowRight, ChevronRight } from 'lucide-react';

const SEVERITY_RANK = { crítica: 0, alta: 1, média: 2, baixa: 3 };
const severityTone = { crítica: 'text-sched-critical-ink', alta: 'text-sched-late-ink', média: 'text-sched-at-risk-ink', baixa: 'text-text-3' };

const VERDICT = {
  good: { label: 'Em dia', variant: 'done' },
  attention: { label: 'Atenção', variant: 'atRisk' },
  critical: { label: 'Crítico', variant: 'late' },
  insufficient: { label: 'Sem dados', variant: 'neutral' },
};
const toneInk = { good: 'text-sched-done-ink', attention: 'text-sched-at-risk-ink', critical: 'text-sched-late-ink', insufficient: 'text-text-2' };

/** Primeira frase do veredito: o motivo mais forte, em linguagem direta. */
function headline(health) {
  if (health.overall === 'insufficient') {
    return health.schedule.reasons[0] === 'Cronograma sem atividades.' ? 'Ainda não há cronograma para avaliar.' : health.schedule.reasons[0];
  }
  const worst = [health.schedule, health.management].find((part) => part.status === health.overall);
  return worst?.reasons.find((r) => !r.startsWith('Nenhuma')) || (health.management.stale ? 'Revisão do projeto pendente.' : 'Cronograma e ações sob controle.');
}

/**
 * Saúde do projeto como RESPOSTA, não painel: um veredito, uma frase e
 * o próximo passo. Os motivos ficam recolhidos para quem quiser ler.
 */
export function HealthSummary({ project, compact = false }) {
  const { state, updateProjectPatch, applyRoute } = useContext(AppContext);
  const management = useManagement();
  if (!management) return null;
  if (management.status === 'loading') return <p className="text-small text-text-3" role="status">Carregando saúde…</p>;
  if (management.status === 'error') return <p role="alert" className="flex items-center gap-2 text-small text-sched-late-ink">Saúde indisponível: {management.error} <Button type="button" variant="outline" size="xs" onClick={management.refresh}>Tentar novamente</Button></p>;
  const health = projectHealth(project, state.tasks.filter((t) => t.projectId === project.id), management.tasks.filter((t) => t.projectId === project.id));
  const verdict = VERDICT[health.overall];
  const markReviewed = () => updateProjectPatch(project.id, { lastReviewedAt: new Date().toISOString() });
  const step = health.nextStep;
  const runStep = () => (step.tab
    ? applyRoute({ activePage: 'pageProjectWorkspace', activeProjectId: project.id, activeProjectTab: step.tab })
    : markReviewed());
  return <section aria-label="Saúde do projeto" className={compact ? 'text-small' : 'rounded-[10px] border border-line bg-surface-1 p-4 text-small'}>
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Badge variant={verdict.variant}>{verdict.label}</Badge>
      <p className="min-w-0 flex-1 text-body text-text-1">{headline(health)}</p>
      {step && <Button type="button" size="sm" variant={step.tab ? 'outline' : 'ghost'} onClick={runStep}>{step.label}{step.tab && <ArrowRight data-icon="inline-end" />}</Button>}
      {(!step || step.tab) && health.overall !== 'insufficient' && <Button type="button" size="sm" variant="ghost" onClick={markReviewed}>Registrar revisão</Button>}
    </div>
    <details className="group mt-2">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-small text-text-2 hover:text-text-1"><ChevronRight className="size-3.5 transition-transform group-open:rotate-90" />Ver motivos</summary>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div><strong className={toneInk[health.schedule.status]}>Cronograma · {VERDICT[health.schedule.status].label}</strong>{health.schedule.reasons.map((r) => <p className="mt-1 text-text-2" key={r}>{r}</p>)}</div>
        <div><strong className={toneInk[health.management.status]}>Ações · {VERDICT[health.management.status].label}</strong>{health.management.reasons.map((r) => <p className="mt-1 text-text-2" key={r}>{r}</p>)}
          <div className="mt-2 flex items-center gap-2 text-text-2">Revisão esperada
            <Select value={project.updateCadence || 'weekly'} onValueChange={(v) => updateProjectPatch(project.id, { updateCadence: v })}>
              <SelectTrigger size="sm" aria-label="Cadência de revisão" className="w-28"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="daily">Diária</SelectItem><SelectItem value="weekly">Semanal</SelectItem></SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </details>
  </section>;
}

export default function PageToday() {
  const { state, selectProject, applyRoute } = useContext(AppContext);
  const openProject = (projectId, tab) => applyRoute({ activePage: 'pageProjectWorkspace', activeProjectId: projectId, activeProjectTab: tab });
  const openAnomalies = state.anomalies
    .filter((a) => a.status === 'aberta')
    .sort((a, b) => (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9));
  const { tasks, setSelectedTaskId } = useManagement();
  const cutoff = localDate();
  const attention = tasks.filter((t) => attentionForTask(t, cutoff) || dueSoon(t, cutoff));
  const sorted = [...attention].sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
  return <ManagementState><div className="h-full overflow-auto p-5"><div className="mb-5"><p className="text-small text-text-3">Ações, anomalias e situação dos projetos · {new Date(`${cutoff}T12:00:00`).toLocaleDateString('pt-BR')}</p></div>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]"><section><h3 className="mb-3 font-semibold">Precisa de atenção <span className="text-text-3">{sorted.length}</span></h3>{sorted.length ? <div className="overflow-hidden rounded-lg border border-line bg-surface-0">{sorted.map((task) => <button key={task.id} onClick={() => setSelectedTaskId(task.id)} className="flex w-full flex-wrap items-center gap-3 border-b border-line px-4 py-3 text-left text-small last:border-0 hover:bg-surface-1"><span className="min-w-0 flex-1 font-medium text-text-1">{task.title}</span><span className="text-text-3">{state.projects.find((p) => p.id === task.projectId)?.name}</span><span className={attentionForTask(task) ? 'text-sched-late-ink' : 'text-text-3'}>{attentionForTask(task) || `Próxima · ${task.dueDate}`}</span></button>)}</div> : <p className="rounded-lg border border-dashed border-line p-6 text-small text-text-3">Nenhuma ação vencida ou próxima. Abra um projeto e vá em Gerir · Ações para registrar uma.</p>}
      <h3 className="mb-3 mt-8 font-semibold">Anomalias abertas <span className="text-text-3">{openAnomalies.length}</span></h3>
      {openAnomalies.length ? <div className="overflow-hidden rounded-lg border border-line bg-surface-0">{openAnomalies.map((anomaly) => <button key={anomaly.id} onClick={() => openProject(anomaly.projectId, 'anomalies')} className="flex w-full flex-wrap items-center gap-3 border-b border-line px-4 py-3 text-left text-small last:border-0 hover:bg-surface-1"><span className="min-w-0 flex-1 font-medium text-text-1">{anomaly.title}</span><span className="text-text-3">{state.projects.find((p) => p.id === anomaly.projectId)?.name}</span><span className={`capitalize ${severityTone[anomaly.severity] || 'text-text-3'}`}>{anomaly.severity}</span></button>)}</div> : <p className="rounded-lg border border-dashed border-line p-6 text-small text-text-3">Nenhuma anomalia aberta em nenhum projeto.</p>}
    </section>
    <section><h3 className="mb-3 font-semibold">Projetos <span className="text-text-3">{state.projects.length}</span></h3><ul className="overflow-hidden rounded-lg border border-line bg-surface-1">{state.projects.map((project) => <li key={project.id} className="border-b border-line px-4 py-3 last:border-0"><button type="button" className="mb-2 block text-left text-body font-semibold text-text-1 hover:underline" onClick={() => selectProject(project.id)}>{project.name}</button><HealthSummary project={project} compact /></li>)}</ul></section></div>
  </div></ManagementState>;
}
