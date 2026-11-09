import React, { Suspense, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { PageScroll } from '../App';
import PageProjectOverview from '../pages/PageProjectOverview';
import GanttView from '../views/gantt/GanttView';
import ManagementTasks from '../features/management/ManagementTasks';
import ManagementReport from '../features/management/ManagementReport';
import PageSCurve from '../pages/PageSCurve';
import PageProjectAnomalies from '../pages/PageProjectAnomalies';
import LazyErrorBoundary from './LazyErrorBoundary';

const PageMinutes = React.lazy(() => import('../features/minutes/PageMinutes'));

/**
 * Roteador de views do projeto.
 *
 * A tab bar que morava aqui foi absorvida pelo TopBar — era a terceira
 * cópia do mesmo contexto na tela.
 *
 * O Gantt é o único que renderiza sem contêiner de rolagem: ele ocupa
 * a altura inteira e administra o próprio scroll.
 */
export default function ProjectWorkspace() {
  const { state } = useContext(AppContext);
  const activeProject = state.projects.find((p) => p.id === state.activeProjectId);

  if (!activeProject) return null;

  switch (state.activeProjectTab || 'overview') {
    case 'gantt':
      return <GanttView />;
    case 'management':
      return <ManagementTasks />;
    case 'report':
      return <ManagementReport />;
    /* Views com ViewBar própria renderizam sem contêiner de rolagem:
       elas administram o próprio scroll abaixo da barra. */
    case 'scurve':
      return <PageSCurve />;
    case 'minutes':
      return (
        <LazyErrorBoundary>
          <Suspense fallback={null}>
            <PageMinutes />
          </Suspense>
        </LazyErrorBoundary>
      );
    case 'anomalies':
      return <PageProjectAnomalies />;
    case 'overview':
    default:
      return <PageScroll><PageProjectOverview /></PageScroll>;
  }
}
