/**
 * Rotas do app: o estado de navegação (página, projeto, view) espelhado
 * na URL, para Voltar, F5 e links compartilháveis funcionarem.
 */

export const DEFAULT_PROJECT_TAB = 'gantt';

const GLOBAL_PATHS = {
  pageToday: '/hoje',
  pagePortfolio: '/projetos',
  pageReports: '/relatorios',
  pageSettings: '/configuracoes',
  pageAdmin: '/admin',
};

const TAB_SLUGS = {
  gantt: 'cronograma',
  overview: 'resumo',
  scurve: 'curva-s',
  anomalies: 'anomalias',
  management: 'acoes',
  minutes: 'atas',
  report: 'relatorio',
};

const PAGE_BY_PATH = Object.fromEntries(Object.entries(GLOBAL_PATHS).map(([k, v]) => [v, k]));
const TAB_BY_SLUG = Object.fromEntries(Object.entries(TAB_SLUGS).map(([k, v]) => [v, k]));

/** Caminho que representa o estado de navegação. */
export function pathFor({ activePage, activeProjectId, activeProjectTab }) {
  if (activePage === 'pageProjectWorkspace' && activeProjectId) {
    const slug = TAB_SLUGS[activeProjectTab] || TAB_SLUGS[DEFAULT_PROJECT_TAB];
    return `/p/${encodeURIComponent(activeProjectId)}/${slug}`;
  }
  return GLOBAL_PATHS[activePage] || GLOBAL_PATHS.pageToday;
}

/** Interpreta um caminho; null quando não é uma rota do app logado. */
export function parsePath(pathname) {
  const path = (pathname || '/').replace(/\/+$/, '') || '/';
  if (PAGE_BY_PATH[path]) {
    return { activePage: PAGE_BY_PATH[path], activeProjectId: null, activeProjectTab: DEFAULT_PROJECT_TAB };
  }
  const match = path.match(/^\/p\/([^/]+)(?:\/([^/]+))?$/);
  if (match) {
    return {
      activePage: 'pageProjectWorkspace',
      activeProjectId: decodeURIComponent(match[1]),
      activeProjectTab: TAB_BY_SLUG[match[2]] || DEFAULT_PROJECT_TAB,
    };
  }
  return null;
}
