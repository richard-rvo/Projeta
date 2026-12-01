import { calculateProjectMetrics } from '../../utils/progress';
import { leaves } from '../../utils/taskState';

export const MANAGEMENT_STATUSES = [
  { id: 'todo', label: 'A fazer' },
  { id: 'doing', label: 'Em andamento' },
  { id: 'waiting', label: 'Aguardando' },
  { id: 'done', label: 'Concluída' },
];
export const PRIORITIES = [
  { id: 'low', label: 'Baixa' },
  { id: 'normal', label: 'Normal' },
  { id: 'high', label: 'Alta' },
];

export function localDate(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function attentionForTask(task, cutoff = localDate()) {
  if (task.status === 'done') return null;
  if (task.dueDate && task.dueDate < cutoff) return 'Atrasada';
  if (task.status === 'waiting' && task.followUpDate && task.followUpDate <= cutoff) return 'Retomar contato';
  if (task.dueDate && task.dueDate <= cutoff) return 'Vence hoje';
  return null;
}

export function dueSoon(task, cutoff = localDate(), days = 7) {
  if (task.status === 'done' || !task.dueDate) return false;
  const end = new Date(`${cutoff}T12:00:00`);
  end.setDate(end.getDate() + days);
  return task.dueDate >= cutoff && task.dueDate <= localDate(end);
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function projectHealth(project, scheduleTasks, managementTasks, cutoff = localDate()) {
  const metric = calculateProjectMetrics(scheduleTasks);
  const leafTasks = leaves(scheduleTasks);
  const scheduleReasons = [];
  let scheduleStatus = 'insufficient';
  if (!leafTasks.length) scheduleReasons.push('Cronograma sem atividades.');
  else if (metric.baselineCoverage < 100) scheduleReasons.push(`Linha de base em ${metric.baselineCoverage}% das atividades.`);
  else {
    scheduleStatus = metric.deviation < -15 ? 'critical' : metric.deviation < -5 ? 'attention' : 'good';
    scheduleReasons.push(`Desvio de ${metric.deviation} p.p. entre planejado e realizado.`);
  }

  const active = managementTasks.filter((task) => task.status !== 'done');
  const overdue = active.filter((task) => task.dueDate && task.dueDate < cutoff);
  const highOverdue = overdue.filter((task) => task.priority === 'high');
  const followUps = active.filter((task) => task.status === 'waiting' && task.followUpDate && task.followUpDate <= cutoff);
  const managementStatus = highOverdue.length ? 'critical' : overdue.length || followUps.length ? 'attention' : managementTasks.length ? 'good' : 'insufficient';
  const managementReasons = [
    ...(!managementTasks.length ? ['Nenhuma ação registrada.'] : []),
    ...(overdue.length ? [`${plural(overdue.length, 'ação atrasada', 'ações atrasadas')}.`] : managementTasks.length ? ['Nenhuma ação atrasada.'] : []),
    ...(highOverdue.length ? [`${highOverdue.length} de prioridade alta.`] : []),
    ...(followUps.length ? [`${plural(followUps.length, 'retorno pendente', 'retornos pendentes')}.`] : []),
  ];
  const cadence = project.updateCadence === 'daily' ? 1 : 7;
  const reviewed = project.lastReviewedAt?.slice(0, 10);
  const stale = !reviewed || Math.floor((new Date(`${cutoff}T12:00:00`) - new Date(`${reviewed}T12:00:00`)) / 86400000) > cadence;
  if (stale) managementReasons.push(`Atualização ${reviewed ? 'antiga' : 'ainda não registrada'} (cadência ${cadence === 1 ? 'diária' : 'semanal'}).`);
  // Revisão atrasada só é alarme quando existe algo para revisar: um
  // projeto vazio está "sem dados", não "em atenção".
  const hasContent = leafTasks.length > 0 || managementTasks.length > 0;
  // Projeto encerrado não é alarme: concluído vence qualquer desvio
  // histórico, senão o portfólio "grita" por algo que já acabou.
  if (project.status === 'Concluído') {
    return {
      overall: 'done', nextStep: null, schedule: { status: scheduleStatus, reasons: scheduleReasons, metrics: metric },
      management: { status: managementStatus, reasons: managementReasons, overdue: overdue.length, followUps: followUps.length, stale: false },
    };
  }
  const overall = scheduleStatus === 'critical' || managementStatus === 'critical' ? 'critical'
    : scheduleStatus === 'attention' || managementStatus === 'attention' || (stale && hasContent) ? 'attention'
      : scheduleStatus === 'insufficient' || managementStatus === 'insufficient' ? 'insufficient' : 'good';
  const nextStep = !leafTasks.length ? { label: 'Monte o cronograma', tab: 'gantt' }
    : metric.baselineCoverage < 100 ? { label: 'Grave a linha de base', tab: 'gantt' }
      : overdue.length || followUps.length ? { label: 'Trate as ações pendentes', tab: 'management' }
        : stale ? { label: 'Registre a revisão', tab: null }
          : null;
  return {
    overall, nextStep, schedule: { status: scheduleStatus, reasons: scheduleReasons, metrics: metric },
    management: { status: managementStatus, reasons: managementReasons, overdue: overdue.length, followUps: followUps.length, stale },
  };
}
