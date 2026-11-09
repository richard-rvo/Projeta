import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppContext } from '../../context/AppContext';
import { toFriendlyError } from '../../utils/supabaseRepository';
import { addTaskNote, deleteManagementTask, loadManagement, loadTaskEvents, publishReport, saveManagementTask } from './repository';

export const ManagementContext = createContext(null);
export const useManagement = () => useContext(ManagementContext);

export function ManagementProvider({ children }) {
  const { state, showToast } = useContext(AppContext);
  const workspaceId = state.auth.workspace?.id;
  const [data, setData] = useState({ tasks: [], reports: [] });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  const refresh = useCallback(async () => {
    if (!workspaceId) return;
    setStatus('loading');
    try {
      const loaded = await loadManagement(workspaceId);
      setData(loaded);
      setError('');
      setStatus('ready');
    } catch (cause) {
      setError(toFriendlyError(cause).message);
      setStatus('error');
    }
  }, [workspaceId]);

  useEffect(() => {
    setSelectedTaskId(null);
    if (!workspaceId) {
      setData({ tasks: [], reports: [] });
      setStatus('loading');
      return;
    }
    let cancelled = false;
    setStatus('loading');
    loadManagement(workspaceId).then((loaded) => {
      if (!cancelled) { setData(loaded); setError(''); setStatus('ready'); }
    }).catch((cause) => {
      if (!cancelled) { setError(toFriendlyError(cause).message); setStatus('error'); }
    });
    return () => { cancelled = true; };
  }, [workspaceId]);

  const saveTask = useCallback(async (task) => {
    try {
      const saved = await saveManagementTask(task, workspaceId);
      setData((current) => ({ ...current, tasks: current.tasks.some((t) => t.id === saved.id)
        ? current.tasks.map((t) => t.id === saved.id ? saved : t) : [saved, ...current.tasks] }));
      return saved;
    } catch (cause) { throw toFriendlyError(cause); }
  }, [workspaceId]);

  const removeTask = useCallback(async (id) => {
    try {
      await deleteManagementTask(id);
      setData((current) => ({ ...current, tasks: current.tasks.filter((t) => t.id !== id) }));
      setSelectedTaskId(null);
    } catch (cause) { throw toFriendlyError(cause); }
  }, []);

  const publish = useCallback(async (projectId, cutoff, snapshot) => {
    try {
      const saved = await publishReport(projectId, cutoff, snapshot);
      setData((current) => ({ ...current, reports: [saved, ...current.reports] }));
      showToast(`Report v${saved.version} publicado`, 'success');
      return saved;
    } catch (cause) { throw toFriendlyError(cause); }
  }, [showToast]);

  const verify = useCallback(async () => {
    if (status !== 'ready') throw new Error('A gestão ainda não terminou de carregar.');
    const remote = await loadManagement(workspaceId);
    const normalize = (items) => JSON.stringify([...items].sort((a, b) => a.id.localeCompare(b.id)));
    if (normalize(remote.tasks) !== normalize(data.tasks) || normalize(remote.reports) !== normalize(data.reports)) {
      throw new Error('As tarefas de gestão ou reports em tela não conferem com o Supabase. Recarregue a página.');
    }
  }, [data, status, workspaceId]);

  return <ManagementContext.Provider value={{
    ...data, status, error, refresh, saveTask, removeTask, publish, verify,
    selectedTaskId, setSelectedTaskId,
    loadTaskEvents: async (id) => { try { return await loadTaskEvents(id); } catch (cause) { throw toFriendlyError(cause); } },
    addTaskNote: async (task, body) => { try { await addTaskNote(task, workspaceId, body); } catch (cause) { throw toFriendlyError(cause); } },
  }}>{children}</ManagementContext.Provider>;
}
