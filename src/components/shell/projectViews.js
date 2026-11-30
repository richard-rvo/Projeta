import { AlertTriangle, GanttChartSquare, LayoutPanelLeft, ListChecks, NotebookPen, TrendingUp } from 'lucide-react';

/**
 * Views do projeto, agrupadas pelo trabalho que servem:
 * Planejar (montar o cronograma), Acompanhar (ler o andamento),
 * Gerir (compromissos e reuniões).
 *
 * O relatório do projeto não é um destino: é gerado a partir do Resumo.
 */
export const PROJECT_VIEW_GROUPS = [
  {
    id: 'plan',
    label: 'Planejar',
    views: [{ id: 'gantt', icon: GanttChartSquare, label: 'Cronograma' }],
  },
  {
    id: 'track',
    label: 'Acompanhar',
    views: [
      { id: 'overview', icon: LayoutPanelLeft, label: 'Resumo' },
      { id: 'scurve', icon: TrendingUp, label: 'Curva S' },
      { id: 'anomalies', icon: AlertTriangle, label: 'Anomalias', badge: true },
    ],
  },
  {
    id: 'manage',
    label: 'Gerir',
    views: [
      { id: 'management', icon: ListChecks, label: 'Ações' },
      { id: 'minutes', icon: NotebookPen, label: 'Atas' },
    ],
  },
];

export const PROJECT_VIEWS = PROJECT_VIEW_GROUPS.flatMap((g) => g.views);
