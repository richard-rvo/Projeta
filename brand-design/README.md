# Projeta — Brand Design

Direção: **Apple Premium** (rodada 2 de conceitos). Preciso, calmo, operacional.

## A marca

Um **P** grafite de traço único (40/256 de espessura constante na haste e no bojo)
apoiado numa **barra de cronograma laranja**: o projeto (P) sobre a linha do tempo.
A barra substitui a "perna" da letra — é o único elemento laranja da marca.

### Correção em relação à versão anterior
A `logo-premium.svg` antiga desenhava um **D**, não um P: o bojo descia até a base,
a haste tinha uma fresta de 2px (x 93→95) e um triângulo laranja cobria a junção.
A nova geometria fecha o bojo na altura 160/256, abre um miolo real (`evenodd`)
e mantém espessura óptica igual em todos os traços.

## Arquivos

| Arquivo | Uso |
|---|---|
| `logo-mark.svg` / `logo-mark-dark.svg` | Símbolo sem fundo (claro / escuro) |
| `app-icon.svg` / `app-icon-dark.svg` | Ícone de app e rail (`public/logo-premium.svg`); favicon em `public/favicon.svg`, `favicon.ico`, `favicon-32.png`, `apple-touch-icon.png` |
| `logo-horizontal.svg` / `-dark.svg` | Símbolo + "Projeta" em Archivo 600 |
| `*-512.png` | Rasters para e-mail e redes |

## Cores

| Nome | Hex | Papel |
|---|---|---|
| Grafite | `#1A1A1A` | Símbolo, texto de marca |
| Laranja Projeta | `#FF6A00` (escuro: `#FF8A3D`) | Barra da marca, botão primário |
| Papel | `#F7F7F5` | Fundo do ícone |
| Névoa | `#F2F2F4` | Símbolo sobre fundo escuro |

Texto sobre laranja é sempre grafite (branco fica em 2,9:1).

## Tipografia
- **Archivo** (variável, auto-hospedada) — títulos e wordmark, peso 600, tracking −0,03em.
- **Inter / SF** — corpo e interface.

## Regras
- Área de respiro mínima: a altura da barra laranja × 2 em todos os lados.
- Tamanho mínimo: 16px (ícone), 96px de largura (horizontal).
- Não girar, não aplicar gradiente, não trocar a cor da barra, não separar a barra do P.
