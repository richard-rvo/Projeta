# Redesign "Grafite" — análise PO/GP e plano por página

> 30/11/2026 · aprovado em conversa (layout Hoje = Briefing; identidade = Grafite + Laranja Projeta)

## Por quê

Usuário principal: **gestor de projetos, no desktop**. Ao abrir o Projeta ele precisa responder, em ~10 s:
**(1) como estão meus projetos? (2) o que está pendente hoje?** Hoje as telas mostram tudo com o mesmo peso, repetem
informação e marcam quase tudo como crítico — então nada é prioridade.

## Diagnóstico (prints de 30/11)

| Tela | Problema | Impacto |
|---|---|---|
| Hoje | Badge "2" (anomalias) ≠ "15" na tela; mesma ação repetida 5× (uma por projeto); coluna de projetos apertada, frases quebram em 3 linhas | O gestor não sabe por onde começar |
| Projetos | Nome cortado em ~10 caracteres, "Período" ocupa metade; **Concluído 100% = Crítico**; 5/8 vermelhos | Alarme falso → descrédito no indicador |
| Ações | Dois sistemas (quadro + "Das atas") com visuais diferentes; card "Atrasada" sem dono nem dias | Pendência fragmentada |
| Anomalias | Filtros pesados para 1 item; status "resolvida" com mesmo peso que aberta | Ruído |
| Barra do projeto | Título truncado; 6 abas + busca + Sair na mesma linha | Wayfinding fraco |

## Princípios (PRODUCT.md)

1. Status primeiro, depois pendências de hoje. 2. Cor é informação (laranja só marca + ação primária).
3. Nunca alarme falso. 4. Uma lista por conceito. 5. Densidade de desktop sem bagunça.

## Identidade "Grafite"

- Neutros sem matiz (papel `#F7F7F5`, grafite `#1A1A1A`), fonte do sistema, tracking negativo em títulos, números tabulares.
- Laranja `#FF6A00` só em: logo, botão primário (texto grafite), anel de foco. Progresso passa a ser grafite.
- Status: vermelho = crítico/atrasado; mostarda = atenção (afastado do laranja); verde = em dia; cinza = sem plano / concluído.

## Abordagens consideradas

- **Por página, tokens primeiro (escolhida):** troca tokens (todo o app muda de pele de uma vez), depois reestrutura página a página por prioridade. Entrega valor cedo e cada passo é verificável.
- Big-bang em branch única: risco alto, nada utilizável até o fim.
- Só pele (tokens): rápido, mas não resolve prioridade — que é a queixa principal.

## Plano de ação (ordem = prioridade)

| # | Entrega | Critério de pronto |
|---|---|---|
| P0 | Tokens Grafite + regras de saúde verdadeiras (Concluído ≠ Crítico; sem cronograma = "Sem plano") | Nenhum projeto concluído vermelho; contraste ≥ 4.5:1 |
| P1 | **Hoje = Briefing**: 4 números, projetos pior→melhor com motivo + próximo passo, pendências agrupadas por título, badge do menu = ações atrasadas | Leitura em 10 s; zero repetição |
| P2 | Projetos (tabela): nome em largura total, status+saúde fundidos, período compacto, ordenação por saúde | Nome legível; ordem = prioridade |
| P3 | Ações: lista única (quadro + atas) com etiqueta de origem; card mostra dono e dias de atraso | Uma lista; atraso quantificado |
| P4 | Barra do projeto: título inteiro + abas agrupadas (Plano: Cronograma/Curva S · Operação: Ações/Atas/Anomalias · Resumo) | Título sem corte em 1440px |
| P5 | Anomalias: abertas primeiro, resolvidas recolhidas; filtros só com > 8 itens | — |
| P6 | Relatórios, Configurações, Admin, Login/Landing: aplicar identidade e revisar hierarquia | — |

## Deixado para o executor

Microcopy fina, motion (springs críticos, sem bounce), dark theme derivado dos mesmos papéis.

## Status (01/12/2026)

P0–P5 entregues e verificados no navegador; P6 parcial: Configurações (nav neutra, sem kickers), Login (sem kickers),
Curva S em grafite. Pendentes: Relatórios e Admin (revisão de hierarquia), Cronograma (laranja segue como seleção/foco,
permitido), ações de atas na tela Hoje (precisa de consulta por workspace), DESIGN.md a regenerar.
