import { AlertTriangle, ListChecks, FileBarChart, GanttChartSquare, LayoutPanelLeft, NotebookPen, TrendingUp } from 'lucide-react';

export const PROJECT_VIEWS = [
  { id: 'overview', icon: LayoutPanelLeft, label: 'Visão Geral' },
  { id: 'management', icon: ListChecks, label: 'Tarefas' },
  { id: 'report', icon: FileBarChart, label: 'Report' },
  { id: 'gantt', icon: GanttChartSquare, label: 'Gantt' },
  { id: 'scurve', icon: TrendingUp, label: 'Curva S' },
  { id: 'minutes', icon: NotebookPen, label: 'Atas' },
  { id: 'anomalies', icon: AlertTriangle, label: 'Anomalias', badge: true },
];
