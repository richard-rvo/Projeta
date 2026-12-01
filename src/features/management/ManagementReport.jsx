import React, { useContext, useEffect, useState } from 'react';
import { AppContext } from '../../context/AppContext';
import { useManagement } from './ManagementContext';
import { Button } from '../../components/ui/button';
import { ChevronLeft } from 'lucide-react';
import { ManagementState } from './ManagementTasks';
import { localDate, projectHealth } from './model';

const statusLabel = { good: 'Em dia', attention: 'Atenção', critical: 'Crítico', insufficient: 'Sem plano', done: 'Concluído' };
const field = 'w-full rounded-md border border-line bg-surface-0 px-3 py-2 text-small text-text-1';

export default function ManagementReport() {
  const { state, setProjectTab } = useContext(AppContext);
  const { tasks, reports, publish } = useManagement();
  const project = state.projects.find((p) => p.id === state.activeProjectId);
  const cutoff = localDate();
  const [summary, setSummary] = useState('');
  const [decisions, setDecisions] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [selected, setSelected] = useState('draft');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { setSelected('draft'); setSummary(''); setDecisions(''); setNextSteps(''); }, [project?.id]);
  if (!project) return null;
  const health = projectHealth(project, state.tasks.filter((t) => t.projectId === project.id), tasks.filter((t) => t.projectId === project.id), cutoff);
  const projectReports = reports.filter((r) => r.projectId === project.id).sort((a, b) => b.version - a.version);
  const published = projectReports.find((r) => r.id === selected);
  const liveSnapshot = {
    projectName: project.name, projectStatus: project.status, health: { overall: health.overall, schedule: health.schedule.status, management: health.management.status, reasons: [...health.schedule.reasons, ...health.management.reasons] },
    schedule: { planned: health.schedule.status === 'insufficient' ? null : health.schedule.metrics.planned, actual: health.schedule.status === 'insufficient' ? null : health.schedule.metrics.earned, baselineCoverage: health.schedule.metrics.baselineCoverage, deviation: health.schedule.status === 'insufficient' ? null : health.schedule.metrics.deviation },
    management: {
      open: tasks.filter((t) => t.projectId === project.id && t.status !== 'done').length,
      overdue: health.management.overdue, followUps: health.management.followUps,
      issues: tasks.filter((t) => t.projectId === project.id && t.status !== 'done' && (t.priority === 'high' || (t.dueDate && t.dueDate < cutoff)))
        .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
        .slice(0, 5).map((t) => ({ title: t.title, dueDate: t.dueDate, priority: t.priority })),
    },
    summary, decisions, nextSteps,
  };
  const snapshot = published?.snapshot || liveSnapshot;
  const publishNow = async () => { setBusy(true); setError(''); try { const saved = await publish(project.id, cutoff, liveSnapshot); setSelected(saved.id); } catch (e) { setError(e.message); } finally { setBusy(false); } };
  return <ManagementState><div className="h-full overflow-auto p-5"><div className="mb-5 flex flex-wrap items-center gap-3"><Button type="button" variant="ghost" size="icon-sm" title="Voltar ao Resumo" aria-label="Voltar ao Resumo" onClick={() => setProjectTab('overview')}><ChevronLeft /></Button><div><h2 className="text-xl font-semibold">Relatório do projeto</h2><p className="text-small text-text-3">Versão gerencial com dados do Gantt na data de consulta</p></div><button className="ml-auto rounded-md border border-line px-3 py-2 text-small hover:bg-surface-2" onClick={() => window.print()}>Imprimir / salvar PDF</button><select className={`${field} max-w-48`} aria-label="Versão do relatório" value={selected} onChange={(e) => setSelected(e.target.value)}><option value="draft">Novo rascunho</option>{projectReports.map((r) => <option key={r.id} value={r.id}>Versão {r.version} · {r.cutoffDate}</option>)}</select></div>
    {!published && <div className="mb-5 grid gap-3 rounded-lg border border-line bg-surface-1 p-4 lg:grid-cols-3"><p className="text-small">Data de corte: <strong>{cutoff}</strong><br /><span className="text-text-3">Indicadores atuais. Histórico por data entra na Fase 02.</span></p><label className="text-small lg:col-span-3">Resumo executivo<textarea className={`${field} mt-1 min-h-20`} value={summary} maxLength={700} onChange={(e) => setSummary(e.target.value)} /></label><label className="text-small">Decisões<textarea className={`${field} mt-1 min-h-20`} value={decisions} maxLength={500} onChange={(e) => setDecisions(e.target.value)} /></label><label className="text-small lg:col-span-2">Próximos passos<textarea className={`${field} mt-1 min-h-20`} value={nextSteps} maxLength={500} onChange={(e) => setNextSteps(e.target.value)} /></label>{error && <p role="alert" className="text-small text-sched-late-ink">{error}</p>}<div className="lg:col-span-3"><button disabled={busy} onClick={publishNow} className="rounded-md bg-text-1 px-4 py-2 text-small text-white disabled:opacity-50">Publicar versão</button></div></div>}
    <article className="print-report mx-auto max-w-5xl bg-white p-8 text-slate-900 shadow-sm print:shadow-none"><div className="flex items-start justify-between border-b border-slate-300 pb-4"><div><p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Projeta · Relatório gerencial</p><h2 className="mt-1 text-2xl font-bold">{snapshot.projectName}</h2><p className="text-sm text-slate-500">{published ? `Versão ${published.version} · corte ${published.cutoffDate}` : `Prévia · corte ${cutoff}`}</p></div><strong className="rounded-full border border-slate-300 px-3 py-1 text-sm">{statusLabel[snapshot.health.overall]}</strong></div>
      <div className="mt-5 grid grid-cols-3 gap-4 text-sm"><Metric title="Planejado" value={snapshot.schedule.planned == null ? 'Sem base' : `${snapshot.schedule.planned}%`} /><Metric title="Realizado comparável" value={snapshot.schedule.actual == null ? 'Sem base' : `${snapshot.schedule.actual}%`} /><Metric title="Desvio" value={snapshot.schedule.deviation == null ? 'Indisponível' : `${snapshot.schedule.deviation} p.p.`} /></div>
      {snapshot.schedule.planned != null && snapshot.schedule.actual != null && <div className="mt-5 space-y-2 text-xs"><CompareBar label="Planejado" value={snapshot.schedule.planned} color="bg-slate-400" /><CompareBar label="Realizado" value={snapshot.schedule.actual} color="bg-sky-700" /></div>}
      <div className="mt-6 grid gap-6 md:grid-cols-2"><section><h3 className="border-b border-slate-300 pb-1 font-semibold">Cronograma · {statusLabel[snapshot.health.schedule]}</h3><p className="mt-2 text-sm">Cobertura da linha de base: {snapshot.schedule.baselineCoverage}%</p><p className="mt-2 whitespace-pre-wrap text-sm">{snapshot.summary || 'Resumo ainda não informado.'}</p></section><section><h3 className="border-b border-slate-300 pb-1 font-semibold">Gestão · {statusLabel[snapshot.health.management]}</h3><p className="mt-2 text-sm">{snapshot.management.open} em aberto · {snapshot.management.overdue} atrasadas · {snapshot.management.followUps} retornos</p><ul className="mt-2 list-inside list-disc text-sm">{snapshot.health.reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul></section></div>
      {snapshot.management.issues?.length > 0 && <section className="mt-6"><h3 className="border-b border-slate-300 pb-1 font-semibold">Pontos de atenção</h3><div className="mt-2 grid gap-2 md:grid-cols-2">{snapshot.management.issues.map((issue, index) => <div key={index} className="flex justify-between gap-3 rounded border border-slate-200 px-3 py-2 text-sm"><span>{issue.title}</span><span className="shrink-0 text-slate-500">{issue.dueDate || 'Sem prazo'}</span></div>)}</div></section>}
      <div className="mt-6 grid gap-6 md:grid-cols-2"><section><h3 className="border-b border-slate-300 pb-1 font-semibold">Decisões</h3><p className="mt-2 whitespace-pre-wrap text-sm">{snapshot.decisions || 'Nenhuma registrada.'}</p></section><section><h3 className="border-b border-slate-300 pb-1 font-semibold">Próximos passos</h3><p className="mt-2 whitespace-pre-wrap text-sm">{snapshot.nextSteps || 'Nenhum registrado.'}</p></section></div>
    </article>
  </div></ManagementState>;
}

function Metric({ title, value }) { return <div className="rounded-lg border border-slate-200 p-3"><p className="text-xs uppercase text-slate-500">{title}</p><strong className="text-xl">{value}</strong></div>; }
function CompareBar({ label, value, color }) { return <div className="flex items-center gap-3"><span className="w-20 shrink-0">{label}</span><div className="h-2 flex-1 overflow-hidden rounded bg-slate-100"><div className={`h-full ${color}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div><strong className="w-10 text-right">{value}%</strong></div>; }
