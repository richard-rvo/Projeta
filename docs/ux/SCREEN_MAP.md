# Screen map

Status: implementado (branch `ux/navegacao-e-clareza`).

O trilho lateral mostra só o nível global. Dentro de um projeto, as views são abas
do TopBar em três grupos. Toda tela tem URL própria.

| Nível | Grupo | Tela | URL | Papel |
| --- | --- | --- | --- | --- |
| Público | — | Landing / Entrar | `/`, `/entrar` | Apresentação e login por convite |
| Global | — | Hoje | `/hoje` | Ações vencendo, anomalias abertas de todos os projetos, saúde de cada projeto |
| Global | — | Projetos | `/projetos` | Portfólio (cards, tabela, timeline) |
| Global | — | Relatórios | `/relatorios` | Exportações consolidadas |
| Global | — | Configurações | `/configuracoes` | Workspace, dados e backup |
| Global | — | Administração | `/admin` | Convites e usuários (só admin) |
| Projeto | Planejar | Cronograma | `/p/:id/cronograma` | Gantt — **abre por padrão** |
| Projeto | Acompanhar | Resumo | `/p/:id/resumo` | Veredito de saúde + próximo passo; primeiros passos se vazio |
| Projeto | Acompanhar | Curva S | `/p/:id/curva-s` | Planejado × realizado |
| Projeto | Acompanhar | Anomalias | `/p/:id/anomalias` | Registro e triagem |
| Projeto | Gerir | Ações | `/p/:id/acoes` | Ações do projeto + ações abertas das atas |
| Projeto | Gerir | Atas | `/p/:id/atas` | Atas de reunião |
| Projeto | (ação do Resumo) | Relatório do projeto | `/p/:id/relatorio` | OPR com versões publicadas |
| Sobreposição | — | Detalhe da ação | — | Edição e histórico |
