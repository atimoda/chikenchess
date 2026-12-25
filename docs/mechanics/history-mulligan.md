# Mulligan pelo histórico de jogadas

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../GAME_MECHANICS.md). Criado em 21/12/2026, v2.37.0. Substitui o tabuleirinho de 176 px que aparecia acima da jogada (26/11, v2.19.0).

## Escopo

Campanha contra o bot, Mesa de chickenchess do Pátio (mesmo `chess-game.tsx`) e online 1v1 (`online-game.tsx`), nas duas apresentações de poderes (Cards e botões) e nas duas engines de áudio. A lista de jogadas é a do rodapé (`GameFooter`).

## Prévia (hover ou toque)

- **Gatilho:** mouse entrando no texto de uma jogada do histórico; no toque, o primeiro toque numa jogada (o dedo levantando não fecha a prévia).
- **Onde para:** cada Mulligan desfaz o último lance próprio com a resposta que veio depois, então a prévia sempre para na vez do jogador. Jogada própria sob o ponteiro: ela e tudo depois saem (o jogador vai refazê-la). Jogada do adversário: ela fica e sai só o que veio depois. Exemplo: com `1. e4 e6 2. d4 d5 3. Nf3 c6`, apontar `2. d4` mostra a posição depois de `1… e6` e custa 2 Mulligans. Apontar a última jogada do adversário, na vez do jogador, não muda nada e não mostra carta. Regra pura em `historyMulliganPlan` (`lib/power-presentation.ts`).
- **Tabuleiro principal:** volta (ou avança, ao passar para outra jogada) meio-lance por meio-lance, um a cada `HISTORY_PREVIEW_STEP_MS` = 150 ms, com a animação de retorno das peças na mesma duração. Durante a prévia o tabuleiro mostra os poderes (Freeze/Shield) daquela posição, sem setas Best/Worst, sem ovos nas casas, sem marca de lance premiado, sem brilho das peças tocando e sem a prévia fantasma do Mulligan; a música continua tocando a partida real. Lances, cartas/botões de poderes e o Mulligan da mão ficam travados enquanto a prévia está aberta.
- **Lista:** as áreas de hover das jogadas são coladas umas nas outras (sem vão; o espaço entre elas é o padding de cada uma, 6 px de cada lado, e cada uma ocupa a altura inteira da faixa), então arrastar o mouse na horizontal sempre está sobre alguma jogada. Passar para outra jogada não recomeça da posição atual: o tabuleiro anda da jogada mostrada até a nova. A jogada sob o ponteiro fica na cor da cidade; as que seriam desfeitas ficam com 35% de opacidade.
- **Carta:** se o Mulligan está disponível (fim da abertura; na campanha, fora de partida de rede travada e de quem só assiste; na Mesa de chickenchess do Pátio, só contra o bot e até a partida ser decidida; no online, sem ação pendente/ocupada, sem resultado e sem lance pendente), a carta Mulligan sai da mão (ou do botão Undo, na apresentação de botões) girando uma volta anti-horária e diminuindo até 60% de 64×96 px em 420 ms (`HISTORY_CARD_FLIGHT_MS`), e para logo acima da jogada, presa às bordas da tela. A carta da mão some enquanto a flutuante existe. Em cima dela, depois de parar, aparece o preço total: `X` e um ovo dourado, com X = 2 × número de Mulligans. Trocar de jogada desliza a carta em 220 ms até a nova.
- **Saída:** tirar o mouse da jogada e da carta (com 140 ms de tolerância para ir de uma à outra), tocar ou clicar em qualquer outro lugar, Esc, ou o histórico mudar por baixo fecham a prévia: o tabuleiro volta na hora à posição real e a carta voa de volta para a mão (girando no sentido oposto). Quando o adversário (bot ou jogador online) joga durante a prévia, ela fecha no mesmo instante e o tabuleiro mostra a animação desse lance novo (200 ms); as outras peças voltam direto para a posição real.

## Confirmação

- **Gatilho:** clique na jogada sob o mouse ou na carta parada em cima dela; no toque, tocar de novo na mesma jogada ou na carta.
- **Sem ovos suficientes para a cadeia inteira:** nada é gasto; o contador de ovos balança com o som de bloqueio e o aviso de saldo insuficiente (os mesmos dos outros poderes), a prévia fecha e a carta volta para a mão no tamanho normal.
- **Com ovos:** se o tabuleiro ainda não tinha chegado, salta para o destino. Os Mulligans rodam em sequência, um por semínima do BPM da partida (`quarterNoteMs`, 60000/BPM ms; o primeiro na hora). Em cada um: caixa (`sd`) com afinação descendo 6% a cada passo (mínimo 60%), dois ovos saem do preço em cima da carta e voam para o contador (que diminui 2 e pulsa), o número do preço cai 2, a carta gira uma volta e a partida executa um Undo normal (mesmo registro, Match log `undo`, Redo, evento musical **Mulligan**). No online cada passo é uma ação `undo` confirmada pelo servidor; o passo seguinte espera a confirmação (uma confirmação lenta só atrasa a cadência) e uma recusa para a cadeia, com o aviso do servidor. Ao terminar (uma semínima depois do último), a carta volta para a mão e o tabuleiro já está na posição pedida.
- Durante a cadeia o jogo fica travado: tabuleiro, cartas/botões e histórico não respondem; o bot não joga porque cada Undo cancela a busca dele.
- Movimento reduzido: a carta e os ovos não voam nem giram (aparecem e somem no lugar); a cadeia e os sons continuam.

## Código

`hooks/use-history-mulligan.ts` (estado da prévia, passos, cadeia e saída), `components/match/history-mulligan-card.tsx` (carta flutuante e preço), `GameFooter` em `components/game-presentation.tsx` (gestos em cada jogada), `stepAnimationMs` em `components/chessground-board.tsx`, `locked` em `PowerCardHand`/`GameActionRow`. Testes da regra em `tests/music/powers.cases.cjs`.
