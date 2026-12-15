# DESIGN.md — webwhat? dashboard

Ferramenta interna, usada todos os dias, várias vezes. A prioridade é ler números depressa e confiar neles. Estilo: livro-razão suíço com a identidade da marca webwhat?.

## Direção
- **Papel e tinta.** Fundo papel quente, texto tinta quase preta, o verde da marca só onde significa alguma coisa: dinheiro que entrou, ação principal, a marca.
- **Números como protagonistas.** Valores grandes em Archivo semi-condensado e pesado (eco do wordmark), sempre com algarismos tabulares.
- **Sem grelha de cartões iguais.** Uma faixa de destaque assimétrica (número grande + gráfico), uma régua de totais com divisórias, e listas tipo livro-razão.
- **Sem gradientes, sem sombras grandes, sem emojis.** Ícones em SVG de traço simples, quando precisos.

## Cores
| Token | Valor | Uso |
|---|---|---|
| `--papel` | `#F4F2ED` | fundo da página |
| `--folha` | `#FFFFFF` | superfícies (tabelas, formulários) |
| `--tinta` | `#121211` | texto, barra lateral |
| `--tinta-2` | `#5C5A55` | texto secundário (6,2:1 no papel) |
| `--linha` | `#DDD9D0` | divisórias |
| `--verde` | `#74C247` | marca, barras "recebido", botão principal (texto tinta por cima) |
| `--verde-texto` | `#2F6B17` | texto verde sobre papel (5,8:1) |
| `--ocre` | `#8A5300` | pendente (5,7:1) |
| `--ocre-fundo` | `#F3E3C4` | barras "pendente", fundo de avisos |
| `--vermelho` | `#B42318` | atraso, erro, apagar (5,9:1) |

## Tipografia
- Família única: **Archivo Variable** (self-hosted via `@fontsource-variable/archivo`, eixos peso e largura).
- Números de destaque: peso 800, `font-stretch: 82%`, `letter-spacing: -0.02em`.
- Títulos de secção: 13px, peso 650, maiúsculas, `letter-spacing: .08em`, cor `--tinta-2`.
- Corpo: 15px / 1.5. Tabelas: 14px. Sempre `font-variant-numeric: tabular-nums` em valores.

## Espaço e forma
- Escala de 4px. Raios: 6px em controlos, 10px em superfícies. Sem raios em barras do gráfico (só 2px no topo).
- Divisórias de 1px `--linha` em vez de cartões com sombra.
- Largura máxima do conteúdo: 1240px. Barra lateral 232px em ≥1024px; barra superior abaixo disso.

## Movimento
Ferramenta de produtividade → perspetiva Emil Kowalski (contenção).
- Hovers e mudanças de cor: 150ms `ease-out`. Botões: `scale(.98)` ao pressionar, 100ms.
- Zona de carregamento: borda e fundo mudam em 120ms ao arrastar.
- Nada anima ao carregar a página nem quando os números mudam.
- `prefers-reduced-motion: reduce` → todas as transições a 0.

## Acessibilidade
- Contraste mínimo 4,5:1 para texto (valores acima).
- Foco visível: contorno 2px `--tinta` com 2px de afastamento.
- Estados nunca só por cor: cada etiqueta de estado tem texto.
