import React, { useContext, useMemo, useState } from 'react';
import { AppContext } from '../context/AppContext';
import { generateId } from '../utils/ids';
import { cn } from '@/lib/utils';
import ViewBar, { ViewBarSegments, ViewBarButton } from '../components/shell/ViewBar';
import ConfirmDialog from '../components/ConfirmDialog';
import PortfolioTimeline from '../components/PortfolioTimeline';
import ProjectDialog from '../components/ProjectDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { calculateProjectMetrics } from '../utils/progress';
import { useManagement } from '../features/management/ManagementContext';
import { projectHealth } from '../features/management/model';
import { headline } from '../features/management/PageToday';
import { today, addDays, formatDateLong } from '../utils/schedule';
import { countByStage, isDueWithin, projectSpan } from '../utils/taskState';
import {
  Plus, Search, LayoutGrid, Table2, GanttChartSquare, Trash2, FolderOpen,
  CalendarRange, Pencil,
} from 'lucide-react';

const MODES = [
  { id: 'cards', label: 'Cards', icon: LayoutGrid },
  { id: 'table', label: 'Tabela', icon: Table2 },
  { id: 'timeline', label: 'Timeline', icon: GanttChartSquare },
];

const HEALTH_LABEL = { good: 'Em dia', attention: 'Atenção', critical: 'Crítico', insufficient: 'Sem plano', done: 'Concluído' };
const HEALTH_VARIANT = { good: 'done', attention: 'atRisk', critical: 'late', insufficient: 'neutral', done: 'neutral' };
/* Pior primeiro: a lista já é a fila de atenção do gestor. */
const HEALTH_RANK = { critical: 0, attention: 1, good: 2, insufficient: 3, done: 4 };

/** Prazo em linguagem de gestor: quanto falta, não só a data. */
function deadline(span, status) {
  if (!span.end) return { text: 'Sem datas', tone: 'muted' };
  const days = Math.round((new Date(`${String(span.end).slice(0, 10)}T12:00:00`) - new Date(`${today()}T12:00:00`)) / 86400000);
  const date = formatDateLong(span.end);
  if (status === 'Concluído') return { text: date, sub: 'encerrado', tone: 'muted' };
  if (days < 0) return { text: date, sub: `${-days}d vencido`, tone: 'late' };
  if (days === 0) return { text: date, sub: 'termina hoje', tone: 'late' };
  return { text: date, sub: `em ${days}d`, tone: 'muted' };
}

function HealthPill({ health }) {
  if (!health) return <span className="text-small text-text-3">Carregando…</span>;
  return <Badge variant={HEALTH_VARIANT[health.overall]} className="w-[74px]">{HEALTH_LABEL[health.overall]}</Badge>;
}

/**
 * Portfólio — a fusão de Dashboard e Projetos.
 *
 * Eram duas telas mostrando a mesma coisa: KPIs de topo + saúde dos
 * projetos. Agora é uma, com modos de visualização em vez de rotas
 * separadas.
 *
 * A faixa de métricas troca os cinco cards com ícone colorido por
 * números grandes em tipografia — número é o dado, o ícone era enfeite.
 */
export default function PagePortfolio() {
  const management = useManagement();
  const { state, addProject, updateProject, removeProject, selectProject, showToast } =
    useContext(AppContext);

  const [mode, setMode] = useState('table');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const { projects, tasks, anomalies } = state;

  /* Métricas por projeto, calculadas uma vez só. */
  const rows = useMemo(() => {
    return projects.map((p) => {
      const projTasks = tasks.filter((t) => t.projectId === p.id);
      return {
        project: p,
        metrics: calculateProjectMetrics(projTasks),
        health: management?.status === 'ready' ? projectHealth(p, projTasks, management.tasks.filter((t) => t.projectId === p.id)) : null,
        span: projectSpan(projTasks),
        lateCount: countByStage(projTasks).late,
        taskCount: projTasks.length,
        openAnomalies: anomalies.filter(
          (a) => a.projectId === p.id && a.status === 'aberta'
        ).length,
      };
    });
  }, [projects, tasks, anomalies, management?.status, management?.tasks]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? rows.filter((r) => r.project.name.toLowerCase().includes(q)) : rows;
    return [...list].sort((a, b) => (HEALTH_RANK[a.health?.overall] ?? 9) - (HEALTH_RANK[b.health?.overall] ?? 9)
      || (a.metrics.deviation ?? 0) - (b.metrics.deviation ?? 0));
  }, [rows, query]);

  /* Faixa de métricas do portfólio inteiro. */
  const summary = useMemo(() => {
    const active = projects.filter((p) => p.status === 'Em Andamento').length;
    const avg = rows.length
      ? Math.round(rows.reduce((s, r) => s + r.metrics.progress, 0) / rows.length)
      : 0;
    /* Antes contava por um status que ninguém atribuía: este número
       era sempre zero, num portfólio cheio de tarefas vencidas. */
    const dueSoon = tasks.filter((t) => isDueWithin(t, 7)).length;
    const late = countByStage(tasks).late;
    const openAnoms = anomalies.filter((a) => a.status === 'aberta').length;
    return { total: projects.length, active, avg, dueSoon, late, openAnoms };
  }, [projects, tasks, anomalies, rows]);

  const handleCreate = (fields) => addProject({
    id: generateId(),
    ...fields,
    createdAt: new Date().toISOString(),
  });

  const handleUpdate = async (fields) => {
    await updateProject({
      ...editingProject,
      ...fields,
      updatedAt: new Date().toISOString(),
    });
    showToast('Projeto atualizado', 'success');
  };

  return (
    <div className="flex h-full flex-col">
      <ViewBar>
        <ViewBarSegments options={MODES} value={mode} onChange={setMode} />

        <label className="relative ml-1 flex items-center">
          <Search size={14} strokeWidth={1.8} className="absolute left-2.5 text-text-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar projetos"
            className={cn(
              'h-7.5 w-56 rounded-[6px] border border-line bg-surface-0 pl-8 pr-2.5',
              'text-small text-text-1 placeholder:text-text-3',
              'transition-colors duration-100 focus:border-line-strong'
            )}
          />
        </label>

        <div className="ml-auto" />

        <ViewBarButton icon={Plus} variant="primary" onClick={() => setCreateOpen(true)}>
          Novo Projeto
        </ViewBarButton>
      </ViewBar>

      <div className="min-h-0 flex-1 overflow-auto">
        <MetricsStrip summary={summary} />

        <div className="p-5">
          {visible.length === 0 ? (
            <EmptyState
              hasProjects={projects.length > 0}
              onCreate={() => setCreateOpen(true)}
            />
          ) : mode === 'cards' ? (
            <CardsGrid
              rows={visible}
              onOpen={selectProject}
              onEdit={setEditingProject}
              onDelete={setConfirmId}
            />
          ) : mode === 'timeline' ? (
            <PortfolioTimeline rows={visible} onOpen={selectProject} />
          ) : (
            <ProjectsTable
              rows={visible}
              onOpen={selectProject}
              onEdit={setEditingProject}
              onDelete={setConfirmId}
            />
          )}
        </div>
      </div>

      <ProjectDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSave={handleCreate}
      />

      <ProjectDialog
        open={Boolean(editingProject)}
        onOpenChange={(open) => !open && setEditingProject(null)}
        project={editingProject}
        onSave={handleUpdate}
      />

      <ConfirmDialog
        isOpen={!!confirmId}
        onClose={() => setConfirmId(null)}
        onConfirm={() => removeProject(confirmId)}
        title="Excluir Projeto"
        message="Tem certeza que deseja excluir este projeto? Todas as tarefas associadas serão removidas."
      />
    </div>
  );
}

/* ── Faixa de métricas ───────────────────────────────────────────── */

function MetricsStrip({ summary }) {
  const items = [
    { label: 'projetos', value: summary.total },
    { label: 'em andamento', value: summary.active },
    { label: 'progresso médio', value: `${summary.avg}%` },
    { label: 'atividades atrasadas', value: summary.late, tone: summary.late > 0 ? 'late' : null },
    { label: 'vencem em 7 dias', value: summary.dueSoon },
    { label: 'anomalias abertas', value: summary.openAnoms, tone: summary.openAnoms > 0 ? 'late' : null },
  ];

  return (
    <div className="mx-5 flex flex-wrap items-stretch divide-x divide-line border-b border-line">
      {items.map((it) => (
        <div key={it.label} className="flex min-w-32 flex-1 flex-col-reverse gap-1 px-5 py-4 first:pl-0">
          <span className="text-small text-text-2">
            {it.label}
          </span>
          <span
            className={cn(
              'text-[1.75rem] font-semibold leading-none tracking-[-0.03em] tabular-nums',
              it.tone === 'late' ? 'text-sched-late-ink'
                : it.tone === 'at-risk' ? 'text-sched-at-risk-ink'
                  : 'text-text-1'
            )}
          >
            {it.value}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ── Cards ───────────────────────────────────────────────────────── */

function CardsGrid({ rows, onOpen, onEdit, onDelete }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-3">
      {rows.map(({ project, metrics, health, span, lateCount, taskCount, openAnomalies }) => (
        <article
          key={project.id}
          onClick={() => onOpen(project.id)}
          onKeyDown={(e) => { if (e.target === e.currentTarget && e.key === 'Enter') onOpen(project.id); }}
          tabIndex={0}
          aria-label={`Abrir ${project.name}`}
          className={cn(
            'group cursor-pointer rounded-[8px] border border-line bg-surface-1 p-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30',
            'transition-all duration-150 hover:border-line-strong hover:shadow-elev-2'
          )}
        >
          <div className="flex items-start gap-2">
            <h2 className="min-w-0 flex-1 truncate text-read font-semibold tracking-tight text-text-1">
              {project.name}
            </h2>
            <Button
              type="button"
              onClick={(e) => { e.stopPropagation(); onEdit(project); }}
              title="Editar projeto"
              variant="ghost"
              size="icon-sm"
              aria-label="Editar projeto"
              className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
            >
              <Pencil />
            </Button>
            <Button
              type="button"
              onClick={(e) => { e.stopPropagation(); onDelete(project.id); }}
              title="Excluir projeto"
              aria-label="Excluir projeto"
              variant="ghost"
              size="icon-sm"
              className="opacity-0 hover:text-destructive group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
            >
              <Trash2 />
            </Button>
          </div>

          {project.description && (
            <p className="mt-1.5 line-clamp-2 text-small leading-relaxed text-text-2">
              {project.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <HealthPill health={health} />
            <span className="text-small text-text-2">{project.status || 'Planejado'}</span>
            <Pill variant="secondary">
              {taskCount} tarefa{taskCount !== 1 ? 's' : ''}
            </Pill>
            {lateCount > 0 && (
              <Pill variant="late">
                {lateCount} atrasada{lateCount !== 1 ? 's' : ''}
              </Pill>
            )}
            {openAnomalies > 0 && (
              <Pill variant="atRisk">
                {openAnomalies} anomalia{openAnomalies !== 1 ? 's' : ''}
              </Pill>
            )}
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="text-micro font-medium uppercase tracking-wide text-text-3">
                Progresso
              </span>
              <span className="text-small font-semibold tabular-nums text-text-1">
                {metrics.progress}%
              </span>
            </div>
            <ProgressTrack value={metrics.progress} planned={metrics.baselineCoverage === 100 ? metrics.planned : null} />
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-micro text-text-3">
            <CalendarRange size={12} strokeWidth={1.8} />
            <span className="tabular-nums" title="Período real, calculado das tarefas">
              {formatDateLong(span.start)} → {formatDateLong(span.end)}
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}

/* ── Tabela ──────────────────────────────────────────────────────── */

function ProjectsTable({ rows, onOpen, onEdit, onDelete }) {
  const head = 'h-9 px-3 text-left text-small font-medium text-text-2';
  return (
    <div className="overflow-hidden rounded-[12px] border border-line bg-surface-1 shadow-[var(--elev-1)]">
      <Table className="min-w-[860px] table-fixed">
        <colgroup>
          <col className="w-[104px]" /><col /><col className="w-[180px]" /><col className="w-[150px]" /><col className="w-[84px]" />
        </colgroup>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={head}>Saúde</TableHead>
            <TableHead className={head}>Projeto</TableHead>
            <TableHead className={head}>Progresso</TableHead>
            <TableHead className={head}>Término</TableHead>
            <TableHead className={head}><span className="sr-only">Ações</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ project, metrics, health, span }) => {
            const due = deadline(span, project.status);
            return (
              <TableRow key={project.id} onClick={() => onOpen(project.id)} className="group cursor-pointer">
                <TableCell className="px-3 py-3 align-top"><HealthPill health={health} /></TableCell>
                <TableCell className="px-3 py-3">
                  <span className="block truncate text-[0.875rem] font-semibold text-text-1" title={project.name}>{project.name}</span>
                  <span className="mt-0.5 block truncate text-small text-text-2">
                    {project.status || 'Planejado'}{health && health.overall !== 'good' ? ` · ${headline(health)}` : ''}
                  </span>
                </TableCell>
                <TableCell className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <ProgressTrack value={metrics.progress} planned={metrics.baselineCoverage === 100 ? metrics.planned : null} />
                    <span className="w-9 shrink-0 text-right text-small tabular-nums text-text-1">{metrics.progress}%</span>
                  </div>
                </TableCell>
                <TableCell className="px-3 py-3 tabular-nums">
                  <span className="block text-small text-text-1">{due.text}</span>
                  {due.sub && <span className={cn('block text-micro', due.tone === 'late' ? 'font-medium text-sched-late-ink' : 'text-text-2')}>{due.sub}</span>}
                </TableCell>
                <TableCell className="px-2 py-3">
                  <div className="flex items-center justify-end gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                    <Button type="button" onClick={(e) => { e.stopPropagation(); onEdit(project); }} title="Editar projeto" aria-label="Editar projeto" variant="ghost" size="icon-sm"><Pencil /></Button>
                    <Button type="button" onClick={(e) => { e.stopPropagation(); onDelete(project.id); }} title="Excluir projeto" aria-label="Excluir projeto" variant="ghost" size="icon-sm" className="hover:text-destructive"><Trash2 /></Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

/* ── Peças ───────────────────────────────────────────────────────── */

function Pill({ children, variant = 'secondary' }) {
  return <Badge variant={variant}>{children}</Badge>;
}

/**
 * Barra de progresso do projeto — um dos quatro lugares onde o
 * gradiente da marca é permitido.
 * O traço do planejado revela o desvio sem precisar de um segundo número.
 */
function ProgressTrack({ value, planned }) {
  return (
    <div className="relative h-1 w-full overflow-hidden rounded-full bg-surface-3">
      <div
        className="h-full rounded-full transition-[width] duration-300"
        style={{ width: `${Math.min(100, value)}%`, background: 'var(--text-1)' }}
      />
      {planned !== null && planned > 0 && planned < 100 && (
        <span
          className="absolute inset-y-0 w-px bg-text-3"
          style={{ left: `${Math.min(100, planned)}%` }}
          title={`Planejado hoje: ${planned}%`}
        />
      )}
    </div>
  );
}

function EmptyState({ hasProjects, onCreate }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <FolderOpen size={40} strokeWidth={1.2} className="text-text-3" />
      <div>
        <h3 className="text-read font-semibold text-text-1">
          {hasProjects ? 'Nenhum projeto corresponde ao filtro' : 'Nenhum projeto ainda'}
        </h3>
        <p className="mt-1 text-small text-text-2">
          {hasProjects
            ? 'Ajuste o texto da busca para ver outros projetos.'
            : 'Crie o primeiro projeto para começar a planejar.'}
        </p>
      </div>
      {!hasProjects && (
        <ViewBarButton icon={Plus} variant="primary" onClick={onCreate}>
          Criar Projeto
        </ViewBarButton>
      )}
    </div>
  );
}
