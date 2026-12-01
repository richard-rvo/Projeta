import { describe, expect, it } from 'vitest';
import { attentionForTask, projectHealth } from './model';

describe('gestão solo', () => {
  it('não transforma conclusão de gestão em progresso do Gantt', () => {
    const project = { updateCadence: 'daily', lastReviewedAt: '2026-11-09T09:00:00Z' };
    const health = projectHealth(project, [], [{ status: 'done', priority: 'high', dueDate: '2026-11-01' }], '2026-11-09');
    expect(health.schedule.status).toBe('insufficient');
    expect(health.schedule.metrics.progress).toBe(0);
    expect(health.management.status).toBe('good');
  });

  it('prioriza tarefa de alta prioridade atrasada e mostra motivo', () => {
    const health = projectHealth({ lastReviewedAt: '2026-11-09', updateCadence: 'weekly' }, [], [
      { status: 'doing', priority: 'high', dueDate: '2026-11-08' },
    ], '2026-11-09');
    expect(health.overall).toBe('critical');
    expect(health.management.reasons.join(' ')).toContain('prioridade alta');
  });

  it('marca atraso e retorno pendente sem criar coluna de atraso', () => {
    expect(attentionForTask({ status: 'waiting', followUpDate: '2026-11-09' }, '2026-11-09')).toBe('Retomar contato');
    expect(attentionForTask({ status: 'doing', dueDate: '2026-11-08' }, '2026-11-09')).toBe('Atrasada');
  });

  it('não classifica como saudável um cronograma com baseline parcial', () => {
    const health = projectHealth({ lastReviewedAt: '2026-11-09', updateCadence: 'weekly' }, [
      { id: 'a', name: 'A', startDate: '2026-11-01', endDate: '2026-11-10', baselineStart: '2026-11-01', baselineEnd: '2026-11-10', progress: 100, indentLevel: 0, order: 0 },
      { id: 'b', name: 'B', startDate: '2026-11-01', endDate: '2026-11-10', progress: 100, indentLevel: 0, order: 1 },
    ], [{ status: 'done', priority: 'normal' }], '2026-11-09');
    expect(health.schedule.status).toBe('insufficient');
    expect(health.schedule.reasons[0]).toContain('50%');
    expect(health.overall).toBe('insufficient');
  });
});

describe('saúde de projeto vazio', () => {
  it('projeto sem cronograma nem ações é "sem dados", não "atenção"', () => {
    const health = projectHealth({ updateCadence: 'weekly' }, [], [], '2026-11-30');
    expect(health.overall).toBe('insufficient');
    expect(health.nextStep).toEqual({ label: 'Monte o cronograma', tab: 'gantt' });
    expect(health.management.reasons.join(' ')).not.toMatch(/\(s\)/);
  });

  it('projeto concluído nunca fica crítico', () => {
    const health = projectHealth({ status: 'Concluído', updateCadence: 'weekly' }, [], [{ status: 'todo', priority: 'high', dueDate: '2026-11-01' }], '2026-11-30');
    expect(health.overall).toBe('done');
    expect(health.nextStep).toBeNull();
  });
});
