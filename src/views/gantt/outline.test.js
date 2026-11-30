import { describe, it, expect } from 'vitest';
import { buildOutline } from './outline';

describe('buildOutline', () => {
  const tasks = [
    { id: 'a', indentLevel: 0 },
    { id: 'b', indentLevel: 1, dependsOn: [{ id: 'c', type: 'FS', lag: 0 }] },
    { id: 'c', indentLevel: 1 },
    { id: 'd', indentLevel: 2, dependsOn: [{ id: 'c', type: 'SS', lag: 1 }] },
    { id: 'e', indentLevel: 0 },
    { id: 'f', indentLevel: 3 },
  ];
  const outline = buildOutline(tasks);

  it('numera ID pela posição no projeto inteiro', () => {
    expect(outline.get('a').id).toBe(1);
    expect(outline.get('f').id).toBe(6);
  });

  it('deriva a EDT do recuo', () => {
    expect(['a', 'b', 'c', 'd', 'e'].map((id) => outline.get(id).wbs))
      .toEqual(['1', '1.1', '1.2', '1.2.1', '2']);
  });

  it('trata salto de nível como um nível só', () => {
    expect(outline.get('f').wbs).toBe('2.1');
  });

  it('inverte predecessoras em sucessoras', () => {
    expect(outline.get('c').successors.map((s) => s.id)).toEqual(['b', 'd']);
    expect(outline.get('c').successors[1]).toMatchObject({ type: 'SS', lag: 1 });
  });
});

import { openSlot, moveBlock } from './outline';

describe('ordem', () => {
  const list = [
    { id: 'a', order: 0, indentLevel: 0 },
    { id: 'a1', order: 1, indentLevel: 1 },
    { id: 'a2', order: 2, indentLevel: 1 },
    { id: 'b', order: 3, indentLevel: 0 },
    { id: 'c', order: 4, indentLevel: 0 },
  ];
  const ids = (updates) => {
    const map = new Map(list.map((t) => [t.id, t.order]));
    updates.forEach((u) => map.set(u.id, u.order));
    return [...map.entries()].sort((x, y) => x[1] - y[1]).map(([id]) => id);
  };

  it('openSlot empurra quem está na posição e abaixo', () => {
    const { updates, order } = openSlot(list, 3);
    expect(order).toBe(3);
    expect(updates.map((u) => [u.id, u.order])).toEqual([['b', 4], ['c', 5]]);
  });

  it('moveBlock leva os filhos junto, descendo', () => {
    expect(ids(moveBlock(list, 'a', 'b'))).toEqual(['b', 'a', 'a1', 'a2', 'c']);
  });

  it('moveBlock subindo entra antes do alvo', () => {
    expect(ids(moveBlock(list, 'c', 'a'))).toEqual(['c', 'a', 'a1', 'a2', 'b']);
  });

  it('moveBlock recusa soltar dentro do próprio bloco', () => {
    expect(moveBlock(list, 'a', 'a2')).toEqual([]);
  });
});
