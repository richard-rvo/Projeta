# UX SPEC · Gestão solo (Fase 01)

Status: implementado localmente; validação autenticada pendente.

## Objetivo

Um gestor acompanha 3–5 projetos diariamente, com visão imediata de pendências e saúde, sem confundir tarefas de gestão com atividades do cronograma. O MS Project continua como ferramenta de planejamento avançado.

## Regras

- `Hoje` reúne tarefas vencidas, que vencem em até sete dias e retornos de `Aguardando`.
- Cada projeto tem uma coleção de ações (Gerir · Ações) com visualizações Lista e Quadro; as ações abertas das atas aparecem junto, com origem "Ata". Status: A fazer, Em andamento, Aguardando, Concluída. Atraso é um marcador.
- Detalhe da tarefa contém descrição, prioridade, prazo, retorno, checklist e histórico datado. Mover ou concluir tarefa de gestão nunca altera progresso do Gantt.
- Saúde mostra Cronograma, Gestão e resultado geral com motivos. Linha de base incompleta é `Dados insuficientes`. Revisão esperada é diária ou semanal; ausência ou desatualização gera aviso.
- O relatório do projeto (aberto a partir do Resumo) é uma prévia editável, publicada como snapshot imutável com versão. A data de corte da Fase 01 é o dia da publicação, pois não há série histórica confiável de avanços.
- Anomalias, Atas, Curva S e Relatórios anteriores permanecem acessíveis. Gantt avançado, importação do MS Project, curva histórica e anexos ficam para Fase 02.

## Estados

- Carregando: mensagem explícita.
- Erro remoto: mensagem e ação Tentar novamente.
- Vazio: convite para criar a primeira tarefa, sem dados de exemplo.
- Salvar: confirmação por persistência; falha mantém formulário e exibe erro.
- Relatório publicado: somente leitura; nova correção exige nova versão.

## Acessibilidade

Botões e campos usam nomes; o detalhe usa Sheet com foco modal; mensagens de erro usam `role=alert`. Lista oferece alternativa ao arraste do Quadro; o Quadro destaca a coluna de destino durante o arraste.
