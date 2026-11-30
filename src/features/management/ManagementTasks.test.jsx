// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppContext } from '../../context/AppContext';
import { ManagementContext } from './ManagementContext';
import ManagementTasks from './ManagementTasks';

vi.mock('../minutes/useOpenMinuteActions', () => ({
  useOpenMinuteActions: () => ({ actions: [], loading: false, busy: new Set(), complete: vi.fn() }),
}));

beforeAll(() => { globalThis.IS_REACT_ACT_ENVIRONMENT = true; });
let root;
let container;
afterEach(() => { act(() => root?.unmount()); container?.remove(); });

describe('tarefas de gestão', () => {
  it('move no Kanban sem escrever progresso de cronograma', async () => {
    const saveTask = vi.fn().mockResolvedValue({ id: 'm1' });
    container = document.createElement('div'); document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root.render(
      <AppContext.Provider value={{ state: { activeProjectId: 'p1' } }}>
        <ManagementContext.Provider value={{
          status: 'ready', tasks: [{ id: 'm1', projectId: 'p1', title: 'Cobrar fornecedor', status: 'todo', priority: 'high', dueDate: '' }],
          saveTask, setSelectedTaskId: vi.fn(),
        }}><ManagementTasks /></ManagementContext.Provider>
      </AppContext.Provider>
    ));
    const kanbanButton = [...container.querySelectorAll('button')].find((b) => b.textContent === 'Quadro');
    await act(async () => kanbanButton.click());
    const taskButton = [...container.querySelectorAll('button')].find((b) => b.textContent.includes('Cobrar fornecedor'));
    const doingColumn = [...container.querySelectorAll('section')].find((s) => s.textContent.includes('Em andamento'));
    await act(async () => {
      taskButton.dispatchEvent(new Event('dragstart', { bubbles: true }));
    });
    await act(async () => { doingColumn.dispatchEvent(new Event('drop', { bubbles: true, cancelable: true })); });
    expect(saveTask).toHaveBeenCalledWith(expect.objectContaining({ id: 'm1', status: 'doing' }));
    expect(saveTask.mock.calls[0][0]).not.toHaveProperty('progress');
  });
});
