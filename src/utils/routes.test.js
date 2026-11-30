import { describe, expect, it } from 'vitest';
import { parsePath, pathFor } from './routes';

describe('rotas', () => {
  it('ida e volta das páginas globais', () => {
    for (const page of ['pageToday', 'pagePortfolio', 'pageReports', 'pageSettings', 'pageAdmin']) {
      expect(parsePath(pathFor({ activePage: page })).activePage).toBe(page);
    }
  });
  it('ida e volta das views de projeto', () => {
    for (const tab of ['gantt', 'overview', 'scurve', 'anomalies', 'management', 'minutes', 'report']) {
      const route = { activePage: 'pageProjectWorkspace', activeProjectId: 'a b', activeProjectTab: tab };
      expect(parsePath(pathFor(route))).toEqual(route);
    }
  });
  it('projeto sem view abre no cronograma; caminho desconhecido é null', () => {
    expect(parsePath('/p/x').activeProjectTab).toBe('gantt');
    expect(parsePath('/p/x/').activeProjectTab).toBe('gantt');
    expect(parsePath('/qualquer')).toBeNull();
    expect(pathFor({ activePage: 'pageProjectWorkspace', activeProjectId: 'x', activeProjectTab: 'scurve' })).toBe('/p/x/curva-s');
  });
});
