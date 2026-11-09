import React, { useContext, useEffect, useMemo, useState } from 'react';
import { AppContext } from '../../context/AppContext';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '../../components/ui/sheet';
import { localDate, MANAGEMENT_STATUSES, PRIORITIES, attentionForTask } from './model';
import { useManagement } from './ManagementContext';

const inputClass = 'w-full rounded-md border border-line bg-surface-0 px-3 py-2 text-small text-text-1 focus:outline-none focus:ring-2 focus:ring-sched-on-track';
const btnClass = 'rounded-md border border-line px-3 py-1.5 text-small text-text-1 hover:bg-surface-2 disabled:opacity-50';
const statusName = (id) => MANAGEMENT_STATUSES.find((s) => s.id === id)?.label || id;

export function ManagementState({ children }) {
  const { status, error, refresh } = useManagement();
  if (status === 'loading') return <div className="p-6 text-small text-text-2">Carregando tarefas de gestão…</div>;
  if (status === 'error') return <div className="p-6 text-small text-sched-late">{error} <button className={btnClass} onClick={refresh}>Tentar novamente</button></div>;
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
    if (!form?.title.trim()) { setError('Informe o título da tarefa.'); return; }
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
    if (!window.confirm('Excluir esta tarefa de gestão?')) return;
    setBusy(true); setError('');
    try { await removeTask(task.id); } catch (e) { setError(e.message); setBusy(false); }
  };
  return <Sheet open={Boolean(selectedTaskId)} onOpenChange={(open) => !open && setSelectedTaskId(null)}>
    <SheetContent className="w-full overflow-y-auto sm:max-w-[560px]">
      <SheetHeader><SheetTitle>Detalhe da tarefa</SheetTitle></SheetHeader>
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
            <button aria-label="Remover item" onClick={() => set('checklist', form.checklist.filter((x) => x.id !== item.id))}>×</button>
          </div>)}</div>
        </div>
        {error && <p role="alert" className="text-sched-late">{error}</p>}
        <div className="flex gap-2"><button className="rounded-md bg-text-1 px-4 py-2 text-white disabled:opacity-50" disabled={busy} onClick={save}>Salvar alterações</button><button className={btnClass} disabled={busy} onClick={deleteTask}>Excluir</button></div>
        <div className="border-t border-line pt-4"><strong>Atividade</strong><div className="mt-3 flex gap-2"><textarea className={`${inputClass} min-h-16`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={4000} placeholder="Registrar atualização" /><button className={btnClass} disabled={busy || !note.trim()} onClick={addNote}>Registrar</button></div>
          <ol className="mt-4 space-y-3">{events.map((event) => <li className="border-l-2 border-line pl-3" key={event.id}><span className="text-text-3">{new Date(event.createdAt).toLocaleString('pt-BR')}</span><p>{event.body}</p></li>)}</ol>
        </div>
      </div>}
    </SheetContent>
  </Sheet>;
}

export default function ManagementTasks() {
  const { state } = useContext(AppContext);
  const { tasks, saveTask, setSelectedTaskId } = useManagement();
  const [mode, setMode] = useState('list');
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(null);
  const projectId = state.activeProjectId;
  const items = useMemo(() => tasks.filter((t) => t.projectId === projectId), [tasks, projectId]);
  const add = async (event) => {
    event.preventDefault(); if (!title.trim()) return;
    try { const saved = await saveTask({ projectId, title, description: '', status: 'todo', priority: 'normal', dueDate: '', followUpDate: '', checklist: [] }); setTitle(''); setError(''); setSelectedTaskId(saved.id); }
    catch (e) { setError(e.message); }
  };
  const move = async (status) => {
    const task = items.find((item) => item.id === dragging); setDragging(null);
    if (!task || task.status === status) return;
    try { await saveTask({ ...task, status }); setError(''); } catch (e) { setError(e.message); }
  };
  return <ManagementState><div className="flex h-full flex-col overflow-hidden">
    <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3"><div><h2 className="font-semibold text-text-1">Tarefas de gestão</h2><p className="text-small text-text-3">Acompanhamento separado do Gantt</p></div><div className="ml-auto flex gap-1 rounded-md border border-line p-1"><button className={`${btnClass} ${mode === 'list' ? 'bg-surface-2' : ''}`} onClick={() => setMode('list')}>Lista</button><button className={`${btnClass} ${mode === 'board' ? 'bg-surface-2' : ''}`} onClick={() => setMode('board')}>Kanban</button></div></div>
    <form onSubmit={add} className="flex gap-2 border-b border-line px-5 py-3"><input className={`${inputClass} max-w-lg`} value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} placeholder="Nova tarefa de gestão" aria-label="Nova tarefa de gestão" /><button className="rounded-md bg-text-1 px-4 text-small text-white" type="submit">Adicionar</button></form>
    {error && <p role="alert" className="px-5 py-2 text-small text-sched-late">{error}</p>}
    <div className="min-h-0 flex-1 overflow-auto p-5">{items.length === 0 ? <div className="rounded-lg border border-dashed border-line p-8 text-small text-text-3">Nenhuma tarefa de gestão ainda. Adicione uma para acompanhar decisões e pendências fora do cronograma.</div> : mode === 'list' ?
      <div className="overflow-hidden rounded-lg border border-line">{items.map((task) => <button key={task.id} className="flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left text-small last:border-0 hover:bg-surface-1" onClick={() => setSelectedTaskId(task.id)}><span className="w-32 shrink-0 text-text-3">{statusName(task.status)}</span><span className="min-w-0 flex-1 truncate font-medium text-text-1">{task.title}</span>{attentionForTask(task) && <span className="text-sched-late">{attentionForTask(task)}</span>}<span className="text-text-3">{task.dueDate || 'Sem prazo'}</span></button>)}</div> :
      <div className="grid min-w-[820px] grid-cols-4 gap-3">{MANAGEMENT_STATUSES.map((column) => <section key={column.id} className="min-h-60 rounded-lg border border-line bg-surface-1 p-3" onDragOver={(e) => e.preventDefault()} onDrop={() => move(column.id)}><h3 className="mb-3 text-small font-semibold text-text-2">{column.label} <span className="text-text-3">{items.filter((t) => t.status === column.id).length}</span></h3><div className="space-y-2">{items.filter((t) => t.status === column.id).map((task) => <button draggable onDragStart={() => setDragging(task.id)} onClick={() => setSelectedTaskId(task.id)} key={task.id} className="w-full rounded-md border border-line bg-surface-0 p-3 text-left text-small shadow-sm hover:border-line-strong"><strong className="block text-text-1">{task.title}</strong><span className="mt-2 block text-text-3">{task.dueDate || 'Sem prazo'}</span>{attentionForTask(task) && <span className="text-sched-late">{attentionForTask(task)}</span>}</button>)}</div></section>)}</div>}
    </div>
  </div></ManagementState>;
}
