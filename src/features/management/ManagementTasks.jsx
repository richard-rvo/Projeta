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
      {mode === 'board' && <span className="hidden text-micro text-text-2 lg:inline">Alt + ← → move o card selecionado</span>}
      <ViewBarSegments options={VIEW_MODES} value={mode} onChange={setMode} />
    </ViewBar>
    {error && <p role="alert" className="px-5 py-2 text-small text-sched-late-ink">{error}</p>}
    <div className="min-h-0 flex-1 overflow-auto p-5">
      {empty ? <div className="rounded-lg border border-dashed border-line p-8 text-small text-text-3">Nenhuma ação ainda. Registre aqui decisões e pendências fora do cronograma; as ações criadas em atas também aparecem nesta lista.</div> : <>
        {items.length > 0 && (mode === 'list' ?
          <div className="overflow-hidden rounded-lg border border-line bg-surface-0">{items.map((task) => <button key={task.id} className="flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left text-small last:border-0 hover:bg-surface-2" onClick={() => setSelectedTaskId(task.id)}><span className="w-32 shrink-0 text-text-2">{statusName(task.status)}</span><span className="min-w-0 flex-1 truncate font-medium text-text-1">{task.title}</span>{attentionForTask(task) && <span className="text-sched-late-ink">{attentionForTask(task)}</span>}<span className="tabular-nums text-text-2">{dueLabel(task.dueDate)}</span></button>)}</div> :
          <div className="grid min-w-[820px] grid-cols-4 gap-3">{MANAGEMENT_STATUSES.map((column) => <section key={column.id} aria-label={column.label} className={`min-h-60 rounded-lg border bg-surface-1 p-3 transition-colors ${dropTarget === column.id ? 'border-brand bg-brand-soft' : 'border-line'}`} onDragOver={(e) => { e.preventDefault(); setDropTarget(column.id); }} onDragLeave={() => setDropTarget(null)} onDrop={() => move(column.id)}><h3 className="mb-3 text-small font-semibold text-text-2">{column.label} <span className="text-text-3">{items.filter((t) => t.status === column.id).length}</span></h3><div className="space-y-2">{items.filter((t) => t.status === column.id).map((task) => <button id={`card-${task.id}`} aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight" onKeyDown={(e) => moveByKey(e, task)} draggable onDragStart={() => setDragging(task.id)} onDragEnd={() => { setDragging(null); setDropTarget(null); }} onClick={() => setSelectedTaskId(task.id)} key={task.id} className="w-full rounded-md border border-line bg-surface-0 p-3 text-left text-small shadow-elev-1 hover:border-line-strong"><strong className="block text-text-1">{task.title}</strong><span className="mt-2 block tabular-nums text-text-2">{dueLabel(task.dueDate)}</span>{attentionForTask(task) && <span className="text-sched-late-ink">{attentionForTask(task)}</span>}</button>)}</div></section>)}</div>)}
        {minuteActions.actions.length > 0 && <section className="mt-6">
          <h3 className="mb-3 text-small font-semibold text-text-2">Das atas <span className="text-text-3">{minuteActions.actions.length}</span></h3>
          <ul className="overflow-hidden rounded-lg border border-line bg-surface-0">{minuteActions.actions.map((action) => {
            const overdue = isActionOverdue(action, todayStr);
            return <li key={action.id} className="flex items-center gap-3 border-b border-line px-4 py-3 text-small last:border-0 hover:bg-surface-2">
              <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => openMinuteFromOverview(action.minuteId)}>
                <span className="w-32 shrink-0 text-text-2">Ata</span>
                <span className="min-w-0 flex-1 truncate font-medium text-text-1">{action.description || 'Sem descrição'}</span>
                <span className="text-text-2">{action.ownerName || 'Sem responsável'}</span>
                <span className={overdue ? 'font-semibold tabular-nums text-sched-late-ink' : 'tabular-nums text-text-2'}>{dueLabel(action.dueDate)}{overdue && ' · Atrasada'}</span>
              </button>
              <Button type="button" variant="ghost" size="sm" disabled={minuteActions.busy.has(action.id)} onClick={() => minuteActions.complete(action)}>Concluir</Button>
            </li>;
          })}</ul>
        </section>}
      </>}
    </div>
  </div></ManagementState>;
}
