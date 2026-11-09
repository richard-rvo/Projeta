# Component map · Gestão solo

Status: implementado localmente.

| Componente | Dados | Responsabilidade |
| --- | --- | --- |
| `ManagementProvider` | `management_tasks`, `management_reports` | Carregar e persistir dados de gestão |
| `PageToday` | gestão + projetos + Gantt | Atenção global e saúde |
| `HealthSummary` | projeto + Gantt + gestão | Sinais e motivos, com cadência |
| `ManagementTasks` | `management_tasks` | Lista/Kanban e criação |
| `ManagementTaskSheet` | tarefa + eventos | Detalhe, checklist e histórico |
| `ManagementReport` | snapshot/versionamento | Prévia e publicação de OPR |

O Gantt continua ligado apenas a `tasks`. O modelo de saúde fica em `features/management/model.js` e não grava progresso.
