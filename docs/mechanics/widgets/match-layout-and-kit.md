# Posições iniciais da partida e painel do kit de baixo

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O resto do layout da partida (arraste, resize, layout mobile) fica em [board-and-layout.md](board-and-layout.md).

## Posições iniciais em tablet/desktop (21/12/2026, v2.37.0)

Vale na campanha (ambas as engines) e no online, fora do layout mobile e do embed (a partida sobre o Pátio mantém o layout dela). Os valores reproduzem o print de referência de 21/12 (janela de 1415 × 962).

- **Tabuleiro** (`matchRestOffsets` em `hooks/use-board-pan.ts`): começa deslocado 27 px para a esquerda e 35 px para cima do centro. Esse é o ponto de repouso: o arraste parte dele, Escape/cancelamento voltam para ele, e com o arraste desligado o tabuleiro fica nele.
- **Cartas de super-poderes**: largura padrão `min(90vw, 100dvh − 276px, 686px)` (`DESKTOP_CARDS_WIDTH`); começam 17 px acima e deslocadas para a esquerda até 210 px, o quanto couber sem sair da janela (16 px de margem). As alças e o arraste das cartas seguem como em board-and-layout.md.
- **Mixer** (`DESIGN_ANCHORS` em `hooks/use-game-widget-layout.ts`): à esquerda do tabuleiro, com a borda direita 127 px antes da borda esquerda dele (o crossfader vertical fica nesse vão) e o topo 75 px abaixo do topo do tabuleiro.
- **Partitura/Score** (painel de knobs): à direita, 91 px depois da borda direita do tabuleiro e 21 px acima do topo dele; altura padrão 72vh (antes 60vh).
- Essas duas posições não têm a variação aleatória dos outros painéis nem o limite de 20–250 px do tabuleiro; só são presas à janela (8 px das bordas, 56 px do topo). Como nos demais painéis, são recalculadas apenas no resize da janela, conservando um arraste manual.

## Kit, tom, escala e progressão do jogador de baixo (21/12/2026, v2.37.0)

`components/match/player-kit-selectors.tsx`. No canto inferior direito da tela (fixo; sobe acima da faixa do Code quando ela está ligada; no celular, centralizado abaixo da partida) aparecem o kit, o tom, a escala e a progressão de quem joga embaixo. Os seletores de tom, escala e progressão são os mesmos do cabeçalho (`BoardMusicSelectors`, `slot="bottom"`, menus abrindo para cima) e mudam a mesma tonalidade da partida: a engine tem uma tonalidade só, compartilhada pelos dois lados. O cabeçalho continua mostrando a cidade da partida, que é o kit de cima.

- **Campanha**: o kit pode ser trocado durante a partida. O menu lista todos os kits como `ANO CIDADE`, primeiro os liberados (a cidade da partida e as fases conquistadas na campanha, `conqueredCityIds` do perfil), depois os bloqueados, esmaecidos e com cadeado. Passar o mouse num bloqueado, ou clicar nele, mostra “Locked (Campaign)” e não seleciona. Escolher um liberado carrega o kit (`loadCityKit`) e troca só os instrumentos das peças brancas (`replaceTeamKit` em `hooks/use-music.ts`), mantendo o loop de cada peça, tom, escala, progressão e Sections; as pretas continuam com o kit da cidade. A escolha vale só para essa partida e volta à cidade ao trocar de cidade.
- **Online**: mostra o kit da própria conta, sem troca durante a partida; tom, escala e progressão seguem as regras do cabeçalho online.
- Não aparece na partida sobre o Pátio (embed) nem na Mesa de chickenchess entre duas pessoas (hotseat).
