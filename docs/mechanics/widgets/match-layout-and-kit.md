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

`components/match/player-kit-selectors.tsx`. No canto inferior direito da tela (fixo; sobe acima da faixa do Code quando ela está ligada; no celular, centralizado abaixo da partida) aparecem o kit, o tom, a escala e a progressão de quem joga embaixo. Os seletores são os mesmos do cabeçalho (`BoardMusicSelectors`, `slot="bottom"`, menus abrindo para cima, acima dos widgets). O cabeçalho continua mostrando a cidade da partida, que é o kit de cima. Um seletor aberto (no cabeçalho ou embaixo) fica com fundo na cor da cidade e texto escuro, como os botões do cabeçalho pressionados.

### Tom e escala de cada jogador (21/12/2026, v2.37.0)

- **Antes do primeiro lance**: o tom e a escala são os do anfitrião (na campanha, os do kit da cidade) e valem para os dois kits. Trocá-los no cabeçalho ou embaixo é grátis e muda os dois.
- **Depois do primeiro lance**: cada lado tem o próprio tom e escala. O painel de baixo mostra os do jogador; o cabeçalho mostra os de cima (bot ou adversário), sem poder trocá-los. A progressão continua compartilhada e grátis nos dois lugares.
- **Preço**: cada item dos menus de tom e de escala mostra, à direita, `X [ovo dourado]`, o custo de passar para aquele tom/escala; o atual não tem preço. O custo (`lib/music/tonality-cost.ts`) compara o tom/escala escolhido com o do outro lado: 1 ovo por nota fora da escala do outro lado, mais 1 se a tônica nova estiver fora dela, no mínimo 1 e no máximo 6. Exemplos contra Dó maior: Sol ou Fá maior, Lá menor e Dó pentatônica maior custam 1; Ré maior, 2; Dó menor, 3; Dó# ou Fá# maior, 6. Voltar ao tom do outro lado é grátis. Sem ovos suficientes, o contador balança, toca o som de ação bloqueada e aparece o aviso de quantos ovos faltam; nada muda.
- **Som**: as peças de cada lado tocam na própria escala (`MusicSnapshot.teamScales`, usada por `voiceSpecs`). Nada fica desafinado: todos os instrumentos seguem a mesma afinação cromática; o que muda é quais notas cada lado usa, então dois tons distantes soam fora da escala um do outro.
- **Eventos**: as reações que mudam tom ou escala (transposição, troca de escala, relativa, modo, escala fixa) valem para os dois lados ao mesmo tempo, cada um a partir do próprio tom; se a mudança não serve para a escala de um lado, só esse lado a ignora (`applyReactions` em `lib/music/reactions.ts`).
- **Mulligan e nova partida**: o tom pago continua mesmo que o Mulligan volte ao primeiro lance, e então o tom compartilhado segue sem poder ser trocado. Outra partida começa com o tom compartilhado; os ovos gastos não voltam.
- **Online**: o comando `team-tonality` (`lib/online/domain.ts`) cobra os ovos no servidor, com a mesma fórmula, a partir do tom do kit da cidade da partida (o kit salvo no banco, senão a tabela de `lib/online/match-tonality.ts`; o tom que o navegador envia não conta), e grava o tom de cada jogador em `MatchState.teamMusic`; espectadores ouvem cada lado no próprio tom. Depois do primeiro lance, o servidor recusa trocar o tom/escala compartilhado (`board-music` só aceita a progressão). Precisa do deploy da function `match-command`.
- **Pátio e Mesa entre duas pessoas**: sem o painel de baixo, o tom e a escala continuam compartilhados.

- **Campanha**: o kit pode ser trocado durante a partida. O menu lista todos os kits como `ANO CIDADE`, primeiro os liberados (a cidade da partida e as fases conquistadas na campanha, `conqueredCityIds` do perfil), depois os bloqueados, esmaecidos e com cadeado. Passar o mouse num bloqueado, ou clicar nele, mostra “Locked (Campaign)” e não seleciona. Escolher um liberado carrega o kit (`loadCityKit`) e troca só os instrumentos das peças brancas (`replaceTeamKit` em `hooks/use-music.ts`), mantendo o loop de cada peça, tom, escala, progressão e Sections; as pretas continuam com o kit da cidade. A escolha vale só para essa partida e volta à cidade ao trocar de cidade.
- **Online (kit)**: mostra o kit da própria conta, sem troca durante a partida.
- Não aparece na partida sobre o Pátio (embed) nem na Mesa de chickenchess entre duas pessoas (hotseat).
