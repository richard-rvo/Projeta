/** "1 tarefa" / "3 tarefas" — no lugar de "tarefa(s)". */
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
