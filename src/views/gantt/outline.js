import { readDependencies } from '../../utils/dependencies';

/* ═══════════════════════════════════════════════════════════════
   Estrutura de tópicos — ID, EDT e sucessoras, como no MS Project.

   O ID é a posição da tarefa no projeto INTEIRO, nunca na lista
   visível: recolher um resumo não pode renumerar nada, porque a
   coluna Predecessoras referencia tarefas por esse número. Quando
   ele vinha da lista colapsada, "5" passava a apontar para outra
   tarefa só porque um grupo acima foi fechado.

   A EDT (1, 1.1, 1.2, 2…) sai do nível de recuo. Um salto de nível
   (filho de nível 2 logo abaixo de um de nível 0) é tratado como um
   nível só, que é o que a hierarquia de resumo também faz.
   ═══════════════════════════════════════════════════════════════ */

/**
 * @param {object[]} tasks tarefas do projeto, na ordem, SEM colapso
 * @returns {Map<string, {id: number, wbs: string, successors: object[]}>}
 */
export function buildOutline(tasks) {
  const out = new Map();
  const counters = [];
  let prevLevel = -1;

  tasks.forEach((task, index) => {
    const raw = Math.max(0, task.indentLevel || 0);
    const level = Math.min(raw, prevLevel + 1);
    counters.length = level + 1;
    counters[level] = (counters[level] || 0) + 1;
    prevLevel = level;
    out.set(task.id, {
      id: index + 1,
      wbs: counters.map((n) => n || 1).join('.'),
      successors: [],
    });
  });

  tasks.forEach((task) => {
    readDependencies(task.dependsOn).forEach((dep) => {
      const pred = out.get(dep.id);
      if (pred) pred.successors.push({ id: task.id, type: dep.type, lag: dep.lag });
    });
  });

  return out;
}

/** Fim do bloco de uma tarefa: ela mais todos os descendentes. */
export function blockEnd(tasks, index) {
  const level = tasks[index]?.indentLevel || 0;
  let end = index + 1;
  while (end < tasks.length && (tasks[end].indentLevel || 0) > level) end += 1;
  return end;
}

/** Tarefas cuja ordem muda ao renumerar a lista. */
function renumber(list) {
  return list
    .map((t, i) => (t.order !== i ? { ...t, order: i } : null))
    .filter(Boolean);
}

/**
 * Abre `count` posições em `index` para uma inserção, como o Insert do
 * MS Project: a tarefa nova entra NO LUGAR da linha ativa e empurra o
 * resto para baixo. Devolve as ordens a gravar e a ordem inicial livre.
 */
export function openSlot(tasks, index, count = 1) {
  const at = Math.max(0, Math.min(index, tasks.length));
  const updates = tasks
    .map((t, i) => {
      const order = i < at ? i : i + count;
      return t.order !== order ? { ...t, order } : null;
    })
    .filter(Boolean);
  return { updates, order: at };
}

/**
 * Move uma tarefa COM os descendentes para a posição da tarefa-alvo.
 * Mover só a linha arrastada deixava os filhos para trás, pendurados
 * sob outro resumo — e, com grupos recolhidos, a renumeração sobre a
 * lista visível embaralhava as ordens das tarefas ocultas.
 */
export function moveBlock(tasks, draggedId, targetId) {
  const from = tasks.findIndex((t) => t.id === draggedId);
  const target = tasks.findIndex((t) => t.id === targetId);
  if (from < 0 || target < 0) return [];
  const end = blockEnd(tasks, from);
  if (target >= from && target < end) return []; // alvo dentro do próprio bloco
  const block = tasks.slice(from, end);
  const rest = [...tasks.slice(0, from), ...tasks.slice(end)];
  const targetInRest = rest.findIndex((t) => t.id === targetId);
  /* Descendo, entra DEPOIS do bloco do alvo; subindo, antes do alvo. */
  const insertAt = target > from ? blockEnd(rest, targetInRest) : targetInRest;
  rest.splice(insertAt, 0, ...block);
  return renumber(rest);
}
