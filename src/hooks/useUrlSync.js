import { useContext, useEffect, useRef } from 'react';
import { AppContext } from '../context/AppContext';
import { parsePath, pathFor } from '../utils/routes';

/**
 * Mantém a URL e o estado de navegação em sincronia.
 *
 * - Ao terminar de carregar o workspace, a URL de entrada vence: um link
 *   compartilhado ou um F5 abre exatamente onde apontava.
 * - Depois, cada navegação vira uma entrada de histórico (pushState).
 * - Voltar/Avançar do navegador aplicam a rota de volta ao estado.
 *
 * Projeto inexistente na URL cai em Projetos. /admin sem permissão é
 * tratado no App (a flag de admin chega depois do workspace).
 */
export function useUrlSync() {
  const { state, applyRoute } = useContext(AppContext);
  const ready = state.auth.status === 'ready' && Boolean(state.auth.user);
  const initialized = useRef(false);
  // Rota de entrada ainda não refletida no estado: não empurrar nada antes.
  const pending = useRef(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const resolve = (route) => {
    const s = stateRef.current;
    if (!route) return null;
    if (route.activePage === 'pageProjectWorkspace' && !s.projects.some((p) => p.id === route.activeProjectId)) {
      return { activePage: 'pagePortfolio', activeProjectId: null, activeProjectTab: 'gantt' };
    }
    return route;
  };

  // Entrada: a URL decide para onde ir.
  useEffect(() => {
    if (!ready) { initialized.current = false; return; }
    if (initialized.current) return;
    initialized.current = true;
    const route = resolve(parsePath(window.location.pathname));
    if (route) { pending.current = pathFor(route); applyRoute(route); }
    else window.history.replaceState(null, '', pathFor(stateRef.current) + window.location.search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // Estado → URL.
  const path = pathFor(state);
  useEffect(() => {
    if (!ready || !initialized.current) return;
    if (pending.current) {
      if (path !== pending.current) return;
      pending.current = null;
    }
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
  }, [ready, path]);

  // Voltar/Avançar → estado.
  useEffect(() => {
    if (!ready) return undefined;
    const onPop = () => {
      const route = resolve(parsePath(window.location.pathname));
      if (route) applyRoute(route);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, applyRoute]);
}
