import React, { useContext, useEffect, useMemo, useState } from 'react';
import { AppContext } from '../../context/AppContext';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '../../components/ui/sheet';
import { localDate, MANAGEMENT_STATUSES, PRIORITIES, attentionForTask } from './model';
import { useManagement } from './ManagementContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import ViewBar, { ViewBarSegments, ViewBarSpacer } from '../../components/shell/ViewBar';
import { useOpenMinuteActions } from '../minutes/useOpenMinuteActions';
import { isActionOverdue } from '../minutes/minuteDoc';
import { formatDateShort, today } from '../../utils/schedule';
import { Plus, X } from 'lucide-react';

const inputClass = 'w-full rounded-md border border-line bg-surface-0 px-3 py-2 text-small text-text-1 focus:outline-none focus:ring-2 focus:ring-sched-on-track';
const btnClass = 'rounded-md border border-line px-3 py-1.5 text-small text-text-1 hover:bg-surface-2 disabled:opacity-50';
const statusName = (id) => MANAGEMENT_STATUSES.find((s) => s.id === id)?.label || id;

export function ManagementState({ children }) {
  const { status, error, refresh } = useManagement();
  if (status === 'loading') return <div className="p-6 text-small text-text-2">Carregando ações…</div>;
  if (status === 'error') return <div className="p-6 text-small text-sched-late-ink">{error} <button className={btnClass} onClick={refresh}>Tentar novamente</button></div>;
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
  useEffect(() => {
    setForm(task ? { ...task } : null);
    setError(''); setNote('');
    if (task) loadTaskEvents(task.id).then(setEvents).catch((e) => setError(e.message));
  }, [task?.id, task?.updatedAt, loadTaskEvents]);
  const set = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));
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
    if (!window.confirm('Excluir esta ação?')) return;
    setBusy(true); setError('');
    try { await removeTask(task.id); } catch (e) { setError(e.message); setBusy(false); }
  };
  return <Sheet open={Boolean(selectedTaskId)} onOpenChange={(open) => !open && setSelectedTaskId(null)}>
    <SheetContent className="w-full overflow-y-auto sm:max-w-[560px]">
      <SheetHeader><SheetTitle>Ação</SheetTitle></SheetHeader>
      {form && <div className="space-y-5 p-5 pt-1 text-small">
        <div><label className="mb-1 block font-medium">Título</label><input className={inputClass} value={form.title} maxLength={200} onChange={(e) => set('title', e.target.value)} /></div>
        <div className="text-text-3">{state.projects.find((p) => p.id === form.projectId)?.name}</div>
        <div><label className="mb-1 block font-medium">Descrição</label><textarea className={`${inputClass} min-h-28`} value={form.description} maxLength={10000} onChange={(e) => set('description', e.target.value)} placeholder="Contexto, decisões e próximos passos" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="mb-1 block font-medium">Status</label><select className={inputClass} value={form.status} onChange={(e) => set('status', e.target.value)}>{MANAGEMENT_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
          <div><label className="mb-1 block font-medium">Prioridade</label><select className={inputClass} value={form.priority} onChange={(e) => set('priority', e.target.value)}>{PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></div>
          <div><label className="mb-1 block font-medium">Prazo</label><input type="date" className={inputClass} value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} /></div>
          {form.status === 'waiting' && <div><label className="mb-1 block font-medium">Retomar em</label><input type="date" className={inputClass} value={form.followUpDate} onChange={(e) => set('followUpDate', e.target.value)} /></div>}
        </div>
        <div><div className="mb-2 flex items-center justify-between"><strong>Checklist</strong><button className={btnClass} onClick={() => set('checklist', [...form.checklist, { id: crypto.randomUUID(), text: '', done: false }])}>Adicionar item</button></div>
          <div className="space-y-2">{form.checklist.map((item) => <div className="flex items-center gap-2" key={item.id}>
            <input type="checkbox" checked={item.done} aria-label={`Concluir ${item.text || 'item'}`} onChange={(e) => set('checklist', form.checklist.map((x) => x.id === item.id ? { ...x, done: e.target.checked } : x))} />
            <input className={inputClass} value={item.text} maxLength={300} aria-label="Texto do item" onChange={(e) => set('checklist', form.checklist.map((x) => x.id === item.id ? { ...x, text: e.target.value } : x))} />
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Remover item" onClick={() => set('checklist', form.checklist.filter((x) => x.id !== item.id))}><X /></Button>
          </div>)}</div>
        </div>
        {error && <p role="alert" className="text-sched-late-ink">{error}</p>}
        <div className="flex gap-2"><Button type="button" disabled={busy} onClick={save}>Salvar alterações</Button><button className={btnClass} disabled={busy} onClick={deleteTask}>Excluir</button></div>
        <div className="border-t border-line pt-4"><strong>Atividade</strong><div className="mt-3 flex gap-2"><textarea className={`${inputClass} min-h-16`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={4000} placeholder="Registrar atualização" /><button className={btnClass} disabled={busy || !note.trim()} onClick={addNote}>Registrar</button></div>
          <ol className="mt-4 space-y-3">{events.map((event) => <li className="border-l-2 border-line pl-3" key={event.id}><span className="text-text-3">{new Date(event.createdAt).toLocaleString('pt-BR')}</span><p>{event.body}</p></li>)}</ol>
        </div>
      </div>}
    </SheetContent>
  </Sheet>;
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
  const move = async (status) => {
    const task = items.find((item) => item.id === dragging); setDragging(null); setDropTarget(null);
    if (!task || task.status === status) return;
    try { await saveTask({ ...task, status }); setError(''); } catch (e) { setError(e.message); }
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
        {items.length > 0 && (mode === 'list' ?
          <div className="overflow-hidden rounded-lg border border-line bg-surface-0">{items.map((task) => <button key={task.id} className="flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left text-small last:border-0 hover:bg-surface-2" onClick={() => setSelectedTaskId(task.id)}><span className="w-32 shrink-0 text-text-2">{statusName(task.status)}</span><span className="min-w-0 flex-1 truncate font-medium text-text-1">{task.title}</span>{attentionForTask(task) && <span className="text-sched-late-ink">{attentionForTask(task)}</span>}<span className="tabular-nums text-text-2">{dueLabel(task.dueDate)}</span></button>)}</div> :
          <div className="grid min-w-[820px] grid-cols-4 gap-3">{MANAGEMENT_STATUSES.map((column) => <section key={column.id} aria-label={column.label} className={`min-h-60 rounded-lg border bg-surface-1 p-3 transition-colors ${dropTarget === column.id ? 'border-brand bg-brand-soft' : 'border-line'}`} onDragOver={(e) => { e.preventDefault(); setDropTarget(column.id); }} onDragLeave={() => setDropTarget(null)} onDrop={() => move(column.id)}><h3 className="mb-3 text-small font-semibold text-text-2">{column.label} <span className="text-text-3">{items.filter((t) => t.status === column.id).length}</span></h3><div className="space-y-2">{items.filter((t) => t.status === column.id).map((task) => <button draggable onDragStart={() => setDragging(task.id)} onDragEnd={() => { setDragging(null); setDropTarget(null); }} onClick={() => setSelectedTaskId(task.id)} key={task.id} className="w-full rounded-md border border-line bg-surface-0 p-3 text-left text-small shadow-elev-1 hover:border-line-strong"><strong className="block text-text-1">{task.title}</strong><span className="mt-2 block tabular-nums text-text-2">{dueLabel(task.dueDate)}</span>{attentionForTask(task) && <span className="text-sched-late-ink">{attentionForTask(task)}</span>}</button>)}</div></section>)}</div>)}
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
