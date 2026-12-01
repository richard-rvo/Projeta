import React, { useContext, useEffect, useMemo, useState } from 'react';
import { AppContext } from '../../context/AppContext';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../../components/ui/sheet';
import { Textarea } from '../../components/ui/textarea';
import { Checkbox } from '../../components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import ConfirmDialog from '../../components/ConfirmDialog';
import { MANAGEMENT_STATUSES, PRIORITIES, attentionForTask } from './model';
import { useManagement } from './ManagementContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import ViewBar, { ViewBarSegments, ViewBarSpacer } from '../../components/shell/ViewBar';
import { useOpenMinuteActions } from '../minutes/useOpenMinuteActions';
import { isActionOverdue } from '../minutes/minuteDoc';
import { formatDateShort, today } from '../../utils/schedule';
import { Plus, Trash2, X } from 'lucide-react';
import { cn } from '../../lib/utils';

const statusName = (id) => MANAGEMENT_STATUSES.find((s) => s.id === id)?.label || id;

export function ManagementState({ children }) {
  const { status, error, refresh } = useManagement();
  if (status === 'loading') return <div className="p-6 text-small text-text-2" role="status">Carregando ações…</div>;
  if (status === 'error') return <div role="alert" className="m-5 flex flex-wrap items-center gap-3 rounded-[10px] border border-line bg-surface-1 p-4 text-small"><span className="text-sched-late-ink">Não foi possível carregar as ações.</span><span className="text-text-2">{error}</span><Button type="button" variant="outline" size="sm" className="ml-auto" onClick={refresh}>Tentar novamente</Button></div>;
  return children;
}

export function ManagementTaskSheet() {
  const { tasks, selectedTaskId, setSelectedTaskId, saveTask, removeTask, loadTaskEvents, addTaskNote } = useManagement();
  const { state } = useContext(AppContext);
  const task = tasks.find((t) => t.id === selectedTaskId);
  const [form, setForm] = useState(null);
  const [events, setEvents] = useState([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => {
    setForm(task ? { ...task } : null);
    setError(''); setNote('');
    if (task) loadTaskEvents(task.id).then(setEvents).catch((e) => setError(e.message));
  }, [task?.id, task?.updatedAt, loadTaskEvents]);
  const set = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));
  const dirty = Boolean(form && task) && ['title', 'description', 'status', 'priority', 'dueDate', 'followUpDate', 'checklist']
    .some((k) => JSON.stringify(form[k] ?? '') !== JSON.stringify(task[k] ?? ''));
  const save = async () => {
    if (!form?.title.trim()) { setError('Informe o título da ação.'); return; }
    setBusy(true); setError('');
    try { await saveTask(form); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const addNote = async () => {
    if (!note.trim() || !task) return;
    setBusy(true); setError('');
    try { await addTaskNote(task, note); setEvents(await loadTaskEvents(task.id)); setNote(''); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const deleteTask = async () => {
    setBusy(true); setError('');
    try { await removeTask(task.id); } catch (e) { setError(e.message); setBusy(false); }
  };
  const done = form?.checklist?.filter((i) => i.done).length || 0;
  return <Sheet open={Boolean(selectedTaskId)} onOpenChange={(open) => !open && setSelectedTaskId(null)}>
    <SheetContent className="w-full overflow-y-auto sm:max-w-[560px]">
      <SheetHeader>
        <SheetTitle>Ação</SheetTitle>
        {form && <SheetDescription>{state.projects.find((p) => p.id === form.projectId)?.name}</SheetDescription>}
      </SheetHeader>
      {form && <form className="space-y-5 p-5 pt-1 text-small" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field id="ma-title" label="Título"><Input id="ma-title" value={form.title} maxLength={200} onChange={(e) => set('title', e.target.value)} /></Field>
        <Field id="ma-desc" label="Descrição"><Textarea id="ma-desc" className="min-h-28" value={form.description} maxLength={10000} onChange={(e) => set('description', e.target.value)} placeholder="Contexto, decisões e próximos passos" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field id="ma-status" label="Status"><ChoiceSelect id="ma-status" value={form.status} options={MANAGEMENT_STATUSES} onChange={(v) => set('status', v)} /></Field>
          <Field id="ma-priority" label="Prioridade"><ChoiceSelect id="ma-priority" value={form.priority} options={PRIORITIES} onChange={(v) => set('priority', v)} /></Field>
          <Field id="ma-due" label="Prazo"><Input id="ma-due" type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} /></Field>
          {form.status === 'waiting' && <Field id="ma-follow" label="Retomar em"><Input id="ma-follow" type="date" value={form.followUpDate} onChange={(e) => set('followUpDate', e.target.value)} /></Field>}
        </div>
        <fieldset>
          <div className="mb-2 flex items-center justify-between">
            <legend className="font-medium text-text-1">Checklist {form.checklist.length > 0 && <span className="font-normal text-text-2">{done}/{form.checklist.length}</span>}</legend>
            <Button type="button" variant="ghost" size="sm" onClick={() => set('checklist', [...form.checklist, { id: crypto.randomUUID(), text: '', done: false }])}><Plus data-icon="inline-start" />Item</Button>
          </div>
          <div className="space-y-2">{form.checklist.map((item) => <div className="flex items-center gap-2" key={item.id}>
            <Checkbox checked={item.done} aria-label={`Concluir ${item.text || 'item'}`} onCheckedChange={(v) => set('checklist', form.checklist.map((x) => x.id === item.id ? { ...x, done: v === true } : x))} />
            <Input value={item.text} maxLength={300} aria-label="Texto do item" className={item.done ? 'text-text-2 line-through' : undefined} onChange={(e) => set('checklist', form.checklist.map((x) => x.id === item.id ? { ...x, text: e.target.value } : x))} />
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Remover item" onClick={() => set('checklist', form.checklist.filter((x) => x.id !== item.id))}><X /></Button>
          </div>)}</div>
        </fieldset>
        {error && <p role="alert" className="text-sched-late-ink">{error}</p>}
        <div className="flex items-center gap-2">
          <Button type="submit" disabled={busy || !dirty}>{dirty ? 'Salvar alterações' : 'Salvo'}</Button>
          <Button type="button" variant="ghost" className="ml-auto hover:text-destructive" disabled={busy} onClick={() => setConfirmDelete(true)}><Trash2 data-icon="inline-start" />Excluir</Button>
        </div>
        <section className="border-t border-line pt-4" aria-labelledby="ma-activity">
          <h3 id="ma-activity" className="font-medium text-text-1">Atividade</h3>
          <div className="mt-3 flex items-start gap-2">
            <Textarea className="min-h-16" value={note} onChange={(e) => setNote(e.target.value)} maxLength={4000} placeholder="Registrar atualização" aria-label="Registrar atualização" />
            <Button type="button" variant="outline" disabled={busy || !note.trim()} onClick={addNote}>Registrar</Button>
          </div>
          {events.length === 0 ? <p className="mt-3 text-text-2">Nenhuma atualização ainda.</p> :
            <ol className="mt-4 space-y-3">{events.map((event) => <li className="border-l-2 border-line pl-3" key={event.id}><span className="text-micro tabular-nums text-text-2">{new Date(event.createdAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span><p className="text-text-1">{event.body}</p></li>)}</ol>}
        </section>
      </form>}
      <ConfirmDialog isOpen={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={deleteTask} title="Excluir esta ação?" message="A ação e o histórico de atividade serão removidos." confirmLabel="Excluir" />
    </SheetContent>
  </Sheet>;
}

function Field({ id, label, children }) {
  return <div><label htmlFor={id} className="mb-1 block font-medium text-text-1">{label}</label>{children}</div>;
}

function ChoiceSelect({ id, value, options, onChange }) {
  return <Select value={value} onValueChange={onChange}>
    <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
    <SelectContent>{options.map((o) => <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}</SelectContent>
  </Select>;
}

const VIEW_MODES = [{ id: 'list', label: 'Lista' }, { id: 'board', label: 'Quadro' }];
const dueLabel = (date) => (date ? formatDateShort(date) : 'Sem prazo');

/* Concluídas por último; entre as abertas, mais atrasada primeiro, depois prazo. */
function byUrgency(a, b) {
  const done = (r) => (r.status === 'done' ? 1 : 0);
  return done(a) - done(b) || b.lateDays - a.lateDays || (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
}

/** Prazo + dono + origem, na mesma ordem em lista e quadro. */
function RowMeta({ row, className }) {
  const late = row.flag === 'Atrasada';
  return <span className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-small', className)}>
    <span className={cn('tabular-nums', late ? 'font-medium text-sched-late-ink' : row.flag ? 'text-sched-at-risk-ink' : 'text-text-2')}>
      {late ? `${row.lateDays} ${row.lateDays === 1 ? 'dia' : 'dias'} de atraso` : row.flag || dueLabel(row.dueDate)}
    </span>
    {row.owner && <span className="text-text-2">· {row.owner}</span>}
    {row.priority === 'high' && row.status !== 'done' && <span className="text-text-2">· Prioridade alta</span>}
    {row.kind === 'minute' && <span className="rounded-full bg-surface-3 px-1.5 text-micro text-text-2">Ata</span>}
  </span>;
}

function UnifiedList({ rows, onOpen, onComplete, busy }) {
  const [showDone, setShowDone] = useState(false);
  const open = rows.filter((r) => r.status !== 'done');
  const done = rows.filter((r) => r.status === 'done');
  const Row = ({ row }) => <li className="group flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-0 hover:bg-surface-2">
    <span className="w-28 shrink-0 text-small text-text-2">{row.kind === 'minute' ? 'Aberta' : statusName(row.status)}</span>
    <button type="button" className="min-w-0 flex-1 truncate text-left text-[0.875rem] font-medium text-text-1 focus-visible:underline focus-visible:outline-none" onClick={() => onOpen(row)}>{row.title}</button>
    <RowMeta row={row} className="shrink-0 justify-end" />
    <span className="flex w-[72px] shrink-0 justify-end">{row.kind === 'minute' && <Button type="button" variant="ghost" size="xs" className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100" disabled={busy.has(row.id)} onClick={() => onComplete(row)}>Concluir</Button>}</span>
  </li>;
  return <>
    {open.length > 0 && <ul className="overflow-hidden rounded-[12px] border border-line bg-surface-1 shadow-[var(--elev-1)]">{open.map((row) => <Row key={row.id} row={row} />)}</ul>}
    {done.length > 0 && <div className="mt-4">
      <button type="button" className="text-[0.8125rem] text-text-2 hover:text-text-1" aria-expanded={showDone} onClick={() => setShowDone((v) => !v)}>{showDone ? 'Ocultar' : 'Mostrar'} concluídas ({done.length})</button>
      {showDone && <ul className="mt-2 overflow-hidden rounded-[12px] border border-line bg-surface-1 opacity-80">{done.map((row) => <Row key={row.id} row={row} />)}</ul>}
    </div>}
  </>;
}

/**
 * Ações do projeto: um só lugar para os compromissos com dono e prazo.
 * As registradas aqui e as que nasceram em atas aparecem juntas, cada
 * uma com a origem — a ação de ata continua editada na própria ata.
 */
export default function ManagementTasks() {
  const { state, openMinuteFromOverview } = useContext(AppContext);
  const { tasks, saveTask, setSelectedTaskId } = useManagement();
  const [mode, setMode] = useState('list');
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const projectId = state.activeProjectId;
  const minuteActions = useOpenMinuteActions(projectId, { limit: null });
  const items = useMemo(() => tasks.filter((t) => t.projectId === projectId), [tasks, projectId]);
  const todayStr = today();
  // Uma lista só: ações do projeto e ações nascidas em atas, no mesmo formato.
  const rows = useMemo(() => [
    ...items.map((task) => ({ kind: 'task', id: task.id, title: task.title, status: task.status, owner: null, dueDate: task.dueDate, priority: task.priority, flag: attentionForTask(task, todayStr), source: task })),
    ...minuteActions.actions.map((action) => ({ kind: 'minute', id: action.id, title: action.description || 'Sem descrição', status: 'todo', owner: action.ownerName, dueDate: action.dueDate, priority: null, flag: isActionOverdue(action, todayStr) ? 'Atrasada' : null, source: action })),
  ].map((row) => ({ ...row, lateDays: row.flag === 'Atrasada' && row.dueDate ? Math.round((new Date(`${todayStr}T12:00:00`) - new Date(`${row.dueDate.slice(0, 10)}T12:00:00`)) / 86400000) : 0 }))
    .sort(byUrgency), [items, minuteActions.actions, todayStr]);
  const openRow = (row) => (row.kind === 'task' ? setSelectedTaskId(row.id) : openMinuteFromOverview(row.source.minuteId));
  const add = async (event) => {
    event.preventDefault(); if (!title.trim()) return;
    try { const saved = await saveTask({ projectId, title, description: '', status: 'todo', priority: 'normal', dueDate: '', followUpDate: '', checklist: [] }); setTitle(''); setError(''); setSelectedTaskId(saved.id); }
    catch (e) { setError(e.message); }
  };
  const move = async (status, taskId = dragging) => {
    const task = items.find((item) => item.id === taskId); setDragging(null); setDropTarget(null);
    if (!task || task.status === status) return;
    try { await saveTask({ ...task, status }); setError(''); } catch (e) { setError(e.message); }
  };
  // Teclado: Alt+← / Alt+→ move o card para a coluna vizinha.
  const moveByKey = (event, task) => {
    if (!event.altKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    const index = MANAGEMENT_STATUSES.findIndex((c) => c.id === task.status) + (event.key === 'ArrowRight' ? 1 : -1);
    const target = MANAGEMENT_STATUSES[index];
    if (target) move(target.id, task.id).then(() => requestAnimationFrame(() => document.getElementById(`card-${task.id}`)?.focus()));
  };
  const empty = items.length === 0 && !minuteActions.loading && minuteActions.actions.length === 0;
  return <ManagementState><div className="flex h-full flex-col overflow-hidden">
    <ViewBar>
      <form onSubmit={add} className="flex min-w-0 flex-1 items-center gap-2">
        <Input className="max-w-md" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} placeholder="Nova ação — Enter para adicionar" aria-label="Nova ação" />
        <Button type="submit" size="sm" disabled={!title.trim()}><Plus data-icon="inline-start" />Adicionar</Button>
      </form>
      <ViewBarSpacer />
      
      <ViewBarSegments options={VIEW_MODES} value={mode} onChange={setMode} />
    </ViewBar>
    {error && <p role="alert" className="px-5 py-2 text-small text-sched-late-ink">{error}</p>}
    <div className="min-h-0 flex-1 overflow-auto p-5">
      {empty ? <div className="rounded-lg border border-dashed border-line p-8 text-small text-text-3">Nenhuma ação ainda. Registre aqui decisões e pendências fora do cronograma; as ações criadas em atas também aparecem nesta lista.</div> : <>
        {mode === 'list'
          ? <UnifiedList rows={rows} onOpen={openRow} onComplete={(row) => minuteActions.complete(row.source)} busy={minuteActions.busy} />
          : <div className="grid min-w-[820px] grid-cols-4 gap-3">{MANAGEMENT_STATUSES.map((column) => {
            const cards = rows.filter((r) => r.status === column.id);
            return <section key={column.id} aria-label={column.label} className={cn('min-h-60 rounded-[12px] border p-2.5 transition-colors', dropTarget === column.id ? 'border-line-strong bg-surface-3' : 'border-line bg-surface-2')} onDragOver={(e) => { e.preventDefault(); setDropTarget(column.id); }} onDragLeave={() => setDropTarget(null)} onDrop={() => move(column.id)}>
              <h3 className="mb-2.5 flex items-baseline gap-1.5 px-1 text-small font-semibold text-text-1">{column.label} <span className="font-normal tabular-nums text-text-3">{cards.length}</span></h3>
              <div className="space-y-2">{cards.map((row) => <button id={`card-${row.id}`} key={row.id} type="button"
                {...(row.kind === 'task' ? { 'aria-keyshortcuts': 'Alt+ArrowLeft Alt+ArrowRight', onKeyDown: (e) => moveByKey(e, row.source), draggable: true, onDragStart: () => setDragging(row.id), onDragEnd: () => { setDragging(null); setDropTarget(null); } } : {})}
                onClick={() => openRow(row)}
                className="w-full rounded-[10px] border border-line bg-surface-1 p-3 text-left shadow-[var(--elev-1)] transition-colors hover:border-line-strong">
                <span className="block text-[0.875rem] font-medium leading-snug text-text-1">{row.title}</span>
                <RowMeta row={row} className="mt-2" />
              </button>)}</div>
            </section>;
          })}</div>}
      </>}
    </div>
  </div></ManagementState>;
}
