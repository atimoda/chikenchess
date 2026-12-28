# Pátio: Mesa de xadrez

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O Modo editor fica em [editor.md](editor.md), o Arquipélago das Almas em [arquipelago.md](arquipelago.md) e a partida em si em [powers.md](../powers.md) e [board-and-layout.md](../widgets/board-and-layout.md).

Código: regras puras em `lib/pigchicken/chess-table.ts`, as mesas, a fila, as partidas e quem decide em `lib/pigchicken/chess-table-store.ts` (online pela mensagem `share` em `lib/pigchicken/net-world-sync.ts`), o quadro do Pátio (Usar, slams, assento, câmera) em `components/pigchicken/chess-table-play.ts`, o desenho em `components/pigchicken/draw/chess-table.ts` (o lugar das peças bagunçadas e das capturadas em `lib/pigchicken/chess-pieces.ts`), as mesas que este navegador já abriu com a Chave em `lib/pigchicken/chess-open.ts`, a partida sobre o Pátio em `components/pigchicken/patio-chess.tsx` (prop `embed` de `components/chess-game.tsx`). Teste: `tests/pigchicken-chess-table.cases.cjs`.

## Os dois jogos (28/12, v2.42.0)

- **Xadrez normal** é o padrão de toda mesa. Na tela ficam só o tabuleiro, as peças capturadas e os botões Encerrar e Minimizar: sem título e seletores musicais, música, widgets, cartas, poderes, ovos, contadores, barra de chance, sugestões, dicas nem Mulligan (`embed.plain` em `components/chess-game.tsx`). Os sons das peças e do fim da partida continuam.
- **ChickenChess** é a partida da campanha, com tudo isso. A mesa nasce trancada (um cadeado dourado embaixo do tampo) e uma **Chave** (item `key`, a mesma dos Baús) a abre: com a mesa livre e uma Chave no inventário, Usar junto dela é **Liberar o ChickenChess com a Chave**, que gasta a chave. Entregar a Chave a um NPC que a pede faz o mesmo ([npcs.md](npcs.md#desafiar-no-xadrez)).
- **Depois de aberta**, a mesa joga ChickenChess, para todos no Pátio. A etiqueta do meio do tampo diz o jogo da próxima partida, e um slam ali alterna entre “ChickenChess” e “xadrez” (numa mesa sem opções alteráveis, o tampo inteiro). A partida em andamento não muda.
- O navegador de quem abriu guarda a mesa como aberta (`chickenchess:chess-open:v1`, por Pátio): na próxima visita ela já está liberada, para quem estiver com ele também.
- **O que a partida dá**: Piks para os dois lados, a partir do campo Piks da mesa (padrão 200), multiplicados por jogo, adversário e resultado:

| | Vitória | Empate | Derrota no tabuleiro |
| --- | --- | --- | --- |
| ChickenChess contra bot ou NPC | ×5 | ×2 | ×2 |
| Xadrez normal contra bot ou NPC | ×3 | ×1 | ×1 |
| Contra outro player, nos dois jogos | ×1 | ×0,5 | ×0,5 |

- Vencer e perder também dão uma peça de roupa cada, e as partidas online entre dois players valem pontos no placar do globo: [chess-ranking.md](chess-ranking.md).
- Desistir ou sair não dá nada a quem saiu. A **Chave de ouro** e os ovos de ouro só saem de ChickenChess.
- **Dificuldade**: a do NPC que joga (`params.npc.chess.bot`) ou, contra o bot comum, a da mesa (`params.chessTable.bot`, padrão Fácil). Em xadrez normal joga o Xadrez Puro; em ChickenChess, o ChickenBot.

## Tabuleiro em cima da mesa (28/12, v2.42.0)

- Durante a partida, o tabuleiro com a posição atual e o último lance marcado fica acima da mesa, no lugar da foto, para todo mundo no Pátio. Some na tela que está com a partida aberta.
- Continua enquanto houver um player na partida, mesmo decidida, e some quando todos saem (Encerrar partida ou sair do Pátio). O bot não conta como player.
- Quem passa perto vê só esse tabuleiro. **Assistir à partida** (Usar junto da mesa) abre o grande, e se afastar mais de 1100 unidades o fecha.
- Desenho: um canvas repintado só quando a posição muda e colado na cena, igual nos dois modos de desenho. Não é desenhado em WebGL porque fica entre camadas 2D da mesa, e isso custaria uma colagem a mais por quadro.

## O elemento (26/11, v2.19.0)

- Elemento `chesstable` (“Mesa de xadrez”) do grupo **Jogos** da paleta do Modo editor, de tamanho fixo 440 × 190: uma mesinha de madeira com um tabuleiro e peças em cima e um banquinho de assento vermelho de cada lado. Solto da paleta, cai no chão como os outros elementos que ficam de pé.
- Colisão: a mesa (do tampo ao chão) é um bloco duro, então dá para subir no tampo e não dá para atravessá-la; cada banquinho é um piso de mão única (sobe por baixo, cai com Chocar).
- Parâmetros (Editar → “Ano/cidade”, “Raio do som”, “ChickenChess”, “Dificuldade do bot”, “Mostrar foto da cidade”, “Opções alteráveis na mesa” e “Chave de ouro para”, salvos em `params.chessTable`):
  - **Ano/cidade**: “Random” (padrão; uma cidade sorteada a cada partida) ou uma cidade do mapa do chickenchess, na ordem do ano e do nome (“1723 Leipzig”).
  - **Raio do som**: 0 (som desligado), 400, 800, 1200 (padrão), 1600, 2400 ou 3200 unidades.
  - **ChickenChess** (28/12, v2.42.0; `chicken`): “Com uma Chave” (padrão) ou “Liberado” (já começa em ChickenChess). **Dificuldade do bot** (`bot`, padrão Fácil).
  - **Mostrar foto da cidade** (25/12, v2.40.0; `photo`, ligado por padrão): a moldura com a foto acima da mesa.
  - **Opções alteráveis na mesa** (25/12, v2.40.0; `tags`, ligado por padrão): as etiquetas embaixo do tampo e o slam que as troca. Desligado, as etiquetas somem, nenhum slam muda nada (nem pedido por outro navegador) e vale o que está salvo no elemento. Enquanto um player desta tela está na mesa ou num banquinho (em pé, no chão junto do banquinho ou pulando ali), o ano, a cidade e o estilo aparecem acima da mesa, no lugar da foto; com a foto ligada, que já traz ano e cidade, só o estilo aparece, acima dela. Some com o tabuleiro aberto na tela. Numa mesa Random o texto é “Random”.
  - Nas mesas dos playgrounds de campanha os dois ficam desligados (`campaignChessTable`).
  - **Chave de ouro para** (03/12, v2.23.0; `prize`, `chessPrized`): “Quem vence” (padrão) ou “Quem perde”. Com “Quem perde”, a chave vai para quem toma o xeque-mate no tabuleiro, inclusive do bot; desistir (Encerrar partida) ou sair do Pátio não dá chave a ninguém, e vencer o bot também não. Só o Editar muda isso (não há slam), e a mudança vale na hora, mesmo com opções trocadas por slam. Uma mesa em “Quem perde” mostra uma terceira etiqueta dourada, embaixo das outras: “a chave é de quem perde”.

## As opções embaixo do tampo

- Valem com “Opções alteráveis na mesa” ligado. Sob a borda do tampo ficam duas etiquetas no estilo das etiquetas de zona: a cidade (metade esquerda) e o raio (metade direita, “raio 1200” ou “som desligado”).
- **Slam**: pular e cair segurando Chocar em cima do tampo passa a opção daquela metade para o valor seguinte: Random, cada cidade e de volta a Random; o raio sobe os degraus e volta a 0. A etiqueta gira ao trocar. Vale para qualquer player deste navegador e também durante a partida.
- Com uma cidade escolhida e “Mostrar foto da cidade” ligado, a foto dela aparece numa moldura de polaroid acima da mesa (some com Random).
- O que muda por slam vale enquanto o Pátio está aberto neste navegador e não é salvo no layout; o Editar do Modo editor guarda os valores iniciais.
- O motor da galinha agora avisa um pouso segurando Chocar em qualquer piso (`takeLandSlam`), não só no chão; por enquanto só a mesa usa isso.

## A fila

- Em pé num banquinho (em cima do assento ou no chão junto dele; até 02/12 o assento não contava, porque o ponto do corpo fica ~14 unidades acima dele), o player vê embaixo `<bind de Usar / pegar> - <ação>`; Usar faz a ação e não pega item nesse quadro:
  - **Em cima da mesa** (25/12, v2.40.0): em pé no tampo, Usar faz o mesmo que no banquinho mais perto (metade esquerda ou direita); se ali não há nada a fazer (outro player o ocupa), vale o outro banquinho. A dica aparece embaixo do banquinho em questão.
  - **Entrar na fila**: banquinho livre. O nome do player aparece acima do banquinho (de outro navegador: o nome daquele navegador, na cor dele, com o número do player quando ele tem mais de um).
  - **Sair da fila**: no banquinho em que já está.
  - **Iniciar contra um bot**: já pronto num banquinho e no outro, livre. O player joga sempre com as brancas: se estava no banquinho da direita, vai para o da esquerda, e o bot fica com o da direita (“Bot” acima dele, em azul claro).
  - **Entrar no jogo no lugar do bot** (02/12, v2.22.0; antes “Entrar no lugar do bot”): durante uma partida contra o bot que ainda não acabou, para qualquer player que não está nela, de qualquer navegador, no banquinho do bot. A partida segue do mesmo lance entre os dois players, cada um na sua tela.
  - **Abrir partida**: com a partida desta mesa minimizada nesta tela, em pé num banquinho ou junto da mesa.
- **NPC que desafia** (25/12, v2.40.0): um NPC com a rotina Desafiar no xadrez pode ocupar o lugar do bot, sentado no banquinho e com o nome dele acima; vale tudo o que vale para o bot, inclusive outro player entrar no lugar dele. Regras em [npcs.md](npcs.md#desafiar-no-xadrez).
- Entrar na fila não cria lobby nem anuncia a cidade fora dali: a fila é da mesa, e só quem está no mesmo Pátio (no mesmo lobby, no online) a vê e pode sentar no outro banquinho.
- Quando os dois banquinhos têm alguém, começa a contagem. Um player fica numa fila só: entrar em outra mesa o tira da anterior. Quem se afasta mais de 700 unidades do meio da mesa sai da fila (não da partida).
- Uma partida por navegador: dois prontos numa mesa esperam se um deles (ou outro player do mesmo navegador) está numa partida em outra mesa, e começam sozinhos quando ela acaba.

## Quem decide (online, 02/12, v2.22.0)

- Antes a fila e a partida existiam só no navegador de cada um: dois players em navegadores diferentes entravam na fila e nada acontecia. Agora, no Pátio online, o navegador do **dono do lobby** decide as mesas: Usar num banquinho, cada lance, o fim da partida, Encerrar partida e o slam no tampo de quem não é o dono vão para ele como pedido (dentro da mensagem `share`, chave `ct`), ele aplica como se fosse dele e manda todas as mesas para todos quando mudam, a cada 2 s e quando alguém entra. Quem não é o dono mostra as mesas como chegaram (a fila, os nomes, as etiquetas e a foto da cidade escolhida por slam). Se o dono sai, o novo dono continua das mesas que via.
- Cada player é identificado pelo pid do navegador e pelo id dele naquele navegador. Offline (ou com um servidor sem `share`), o próprio navegador decide, como antes.
- **Lances**: quem tem a vez joga na própria tela e o lance vai para a mesa com o número dele na partida e a posição depois dele; a mesa só aceita o próximo lance, do navegador do lado que tem a vez (contra o bot, o navegador do player, que roda o bot). Freeze e Shield também viajam (`P:<poder>:<casa>`), e o Mulligan contra o bot (`U:<meios-lances que ficam>`): as outras telas voltam o tabuleiro junto. As outras telas jogam o lance no próprio tabuleiro, sem ovos (os ovos são contados onde o lance foi feito). Se a cópia de uma tela se desencontra da mesa (um lance recusado, ou 6 s sem a mesa confirmar o seu), a partida recomeça ali a partir dos lances da mesa.
- **Saída**: o player de um navegador que saiu do lobby deixa a fila; numa partida contra outro player, ele a perde (o outro ganha a Chave de ouro); contra o bot, a mesa fica livre.

## A partida

- **Contagem**: 3, 2, 1 em números enormes no meio da tela (3 s), só para quem joga, com os players já presos nos banquinhos (o banquinho da esquerda joga com as brancas).
- **Os players no banquinho**: enquanto o tabuleiro está aberto na tela deles, cada player da partida é arrastado (0,52 s, num arco) de onde estava até o banquinho dele e fica sentado ali, parado. Minimizar a partida o solta; abri-la de novo o arrasta de volta.
- **Câmera**: com o primeiro player desta tela sentado na mesa e o tabuleiro aberto, a câmera centraliza a mesa (a não ser com a câmera manual).
- **Tabuleiro**: a partida de chickenchess da campanha aparece transparente sobre o Pátio, abaixo do cabeçalho do Pátio (que continua clicável), saindo de dentro do tampo da mesa como uma janela que sai do Dock (0,62 s: um funil que abre a partir do tampo). Em ChickenChess, os widgets, as cartas, os poderes, a música e o visual são os da campanha. O título e os seletores de kit, tom, escala e harmonia ficam centralizados logo acima do tabuleiro (encostados na fileira dos ovos do adversário; desde 04/12 fazem parte da coluna do tabuleiro, e não mais de um cabeçalho no alto da tela). Os menus da partida abrem por cima do Pátio.
- **Posições iniciais no computador** (28/12, v2.42.0): o tabuleiro abre acima da mesa, um pouco à esquerda do centro, sem cobrir os bonecos. As cartas ficam embaixo, deslocadas para o lado em que o player desta tela está sentado (`embedRestOffsets` em `hooks/use-board-pan.ts`). O Mixer abre à esquerda do tabuleiro e a Partitura à direita; os outros widgets começam minimizados. No celular, todos começam minimizados.
- **Contadores de ovos** (28/12, v2.42.0; só em ChickenChess): os dois ficam embaixo do tabuleiro, cada um do lado em que o boneco está sentado, com o rosto desse boneco e o nome dele: o player, o amigo ou o NPC. O bot sem boneco mostra o avatar de bot.
- **Quem vê**: quem passa perto vê o tabuleiro em cima da mesa e pode abri-lo para assistir, sem mexer (acima). Quem joga vê sempre a própria partida.
- **Posição e tamanho**: arrastar o título da partida (a cidade, acima do tabuleiro) move a partida inteira só nesta tela (em xadrez normal não há título: o tabuleiro se arrasta por uma casa vazia); a posição fica guardada neste navegador (`chickenchess:patio-chess-offset:v1`). O tamanho do tabuleiro muda pelas alças do próprio tabuleiro, também só nesta tela. Nada disso passa pela rede.
- **Botões** (04/12: à direita do dropdown de Harmonia, na mesma linha do título; antes ficavam no canto de cima à esquerda): só os dois abaixo. Sem o dropdown do bot (o bot se escolhe no avatar dele), sem o globo, sem Maximizar (o Pátio tem os dele) e, desde 04/12, sem Code/Debug, Preferências e os botões de ligar/desligar a música: o cabeçalho da campanha não é montado sobre o Pátio (`embed.headerEnd` em `components/chess-game.tsx`).
  - **Encerrar partida** (“X”): só para quem joga. Contra o bot, fecha a partida e libera a mesa. Contra outro player, ele desiste: não ganha nada, o outro vence e ganha a Chave de ouro, e a partida fecha na tela de quem desistiu; o vencedor continua vendo o tabuleiro até fechar o dele, e então a mesa fica livre. Com a partida já decidida, só fecha e libera o banquinho.
  - **Minimizar partida**: para quem assiste e para quem joga contra outro player (não contra o bot). O tabuleiro volta para dentro do tampo pelo mesmo funil e a música para, só nesta tela; a partida continua. Usar num banquinho ou junto da mesa (**Abrir partida**) o traz de volta.
- **Lados**: contra o bot, as brancas são do player e as pretas do ChickenBot. Entre dois players de navegadores diferentes, cada um move só o seu lado na sua tela (quem joga de pretas vê o tabuleiro virado, com as pretas embaixo, e o mixer acompanha), e os ovos e os poderes de cada tela são os do lado que ela joga. Entre dois players do mesmo navegador (hotseat), cada um move na sua vez, com o status “White's move” / “Black's move”, e os ovos e os poderes são os do lado das brancas. **Mulligan** (25/12, v2.40.0; só em ChickenChess): vale para quem joga contra o bot, com as regras da campanha (2 ovos, pela carta ou pelo histórico de jogadas), até a partida ser decidida; o xeque-mate na mesa é final, porque já entregou os prêmios. Entre dois players, e para quem assiste, fica desligado; se alguém entra no lugar do bot, desliga na hora. Refazer fica desligado em toda partida da mesa. Quem assiste vê o status de vez como no hotseat.
- **Som**: a música da partida toca com volume cheio até a metade do raio e some suavemente até o raio, medido do primeiro player ao meio da mesa; fora do raio o motor musical da partida desliga (com 2 s de folga para quem anda na borda). Raio 0: sem música. Mudar o raio por slam vale na hora. Minimizada, a partida não toca nesta tela.
- **Volume** (04/12, v2.24.0): o som da partida é multiplicado pelo **Volume geral** do Pátio e pelo slider **Partidas de xadrez** do painel Volume (logo abaixo do Volume geral; camada `chess` de `lib/pigchicken/mixer.ts`, padrão 100%). A música vale raio × Volume geral × Partidas de xadrez; os efeitos da partida (lances, capturas, poderes) valem Volume geral × Partidas de xadrez, sem o raio. O mudo do Pátio cala os dois. Vale na hora, com a partida em andamento.
- Uma troca de cidade por slam durante a partida troca a cidade (e a música) da partida, em todas as telas.
- **Fim** (ChickenChess): no xeque-mate (dito pela tela de um dos players; vale o primeiro), o player do lado vencedor ganha uma **Chave de ouro**, uma vez por partida, no navegador dele (“Chave de ouro!” e um brilho dourado sobre ele). Empate ou vitória do bot não dão chave. Numa mesa com “Chave de ouro para: Quem perde”, a chave é de quem tomou o xeque-mate (acima).

- **Playground de campanha** (25/12, v2.40.0): vencer o bot na mesa da fase, no playground dela e no jogo da fase, também conquista a cidade; ver [campaign-playgrounds.md](campaign-playgrounds.md).

## Modo chickenchess (04/12, v2.24.0)

- **Gatilho**: nesta tela, a partida da mesa está em jogo (depois da contagem 3, 2, 1), com o tabuleiro aberto, e um player desta tela joga nela (`chessMode` em `lib/pigchicken/chess-table.ts`, `chessTableStore.mode()`). Quem só assiste não entra no modo.
- **Jogos**: vale nos dois, xadrez normal e ChickenChess; as cartas e os widgets abaixo são só do ChickenChess.
- **Efeitos**:
  - O fundo atrás do tabuleiro escurece com 50% de preto na tela inteira, do topo da janela para baixo, entrando e saindo em 0,5 s. Atrás do cabeçalho do Pátio o cenário também escurece, uma camada abaixo dele: os botões e o título do cabeçalho continuam claros e clicáveis. Não bloqueia cliques.
  - A barra de inventário dos players desta tela que estão na partida some, junto com a área clicável dela (`chessTableStore.modeFor`). Num navegador com mais players locais, a de quem não joga continua.
- **Retorno**: quando a partida é decidida (xeque-mate, empate, desistência ou a saída do outro), ao Encerrar partida ou enquanto ela está minimizada, o fundo volta ao normal e o inventário reaparece. Reabrir uma partida ainda em jogo liga o modo de novo.
- **Cartas de super-poderes**: sobre o Pátio a partida mostra sempre o modo de cartas, qualquer que seja a preferência salva de botões ou cartas (que continua valendo na campanha e no online, e não é alterada).
- **Widgets**: os widgets da partida começam minimizados (só a faixa do título) sobre o Pátio, menos o Mixer e a Partitura no computador; o botão Minimizar de cada um os abre ([board-and-layout.md](../widgets/board-and-layout.md)).
- **Cartas na mão**: numa partida de ChickenChess, da contagem até a mesa ficar livre, cada player da partida que está sentado no banquinho dele segura um leque de cinco miniaturas de cartas de super-poderes no lugar do item em uso (`chessHandPose` em `lib/pigchicken/held-pose.ts`, arte `CHESS_HAND_SVG`). Vale para os players desta tela e para os de outros navegadores (`chessTableStore.holdsCards`, pelo assento perto do banquinho), e também para quem assiste a cena. Quem minimiza a partida levanta do banquinho e volta a segurar o item dele. O bot não tem boneco, então não segura cartas; um NPC no lugar dele segura. O item em uso não muda: é só o que aparece na mão.

## As peças em cima da mesa (02/12, v2.22.0)

- As 32 peças do tabuleiro da mesa seguem a mesa, vistas de lado: as brancas do lado do banquinho da esquerda (a primeira fileira à esquerda, a oitava à direita), a coluna a no fundo e a h na frente, as do fundo um pouco menores. O tabuleiro e o tampo aparecem em perspectiva, indo para trás (o tampo desde 25/12, v2.40.0: antes só o tabuleiro ia, e as peças fora dele ficavam no ar).
- Sem partida, as peças ficam bagunçadas em cima do tampo, algumas deitadas (sempre a mesma bagunça em cada mesa), espalhadas sem se amontoar e inteiras dentro do tampo.
- Quando um player senta num banquinho (entra na fila), as peças do lado dele se arrumam na posição inicial; quando o outro senta (ou o bot entra), as do outro lado também.
- Durante a partida, cada peça fica na casa em que está no jogo; as capturadas deitam ao lado do tabuleiro, as brancas à esquerda e as pretas à direita. Um peão promovido vira a peça da promoção. Cada peça desliza até o lugar novo.
- Ao fim da partida (mesa livre), as peças se bagunçam de novo.

## Chave de ouro

- Item `chesskey` (“Chave de ouro”), grupo Chaves: consumível em pilha até 9 no grupo Utilitário do inventário, ajustável no painel Itens (grupo Chaves). Só se ganha na mesa (vencendo ou, conforme a mesa, perdendo): não está nos suportes, no Item solto nem nos Baús. Não abre um Baú de Chave (não é uma Chave). Abre o [Ativador de grid](mine-activator.md) trancado (junto de um, Usar gasta uma Chave de ouro e liga a grade do Campo minado para todos) e, desde 03/12 (v2.23.0), o Baú com “Abre com: Chave de ouro” ([chests.md](chests.md)).

- **Piks (10/12, v2.27.0):** a mesa tem o campo **Piks** (`ChessTableParams.piks`, padrão 200, zero desliga). Desde 28/12 (v2.42.0) é a base dos Piks da partida, para os dois lados (tabela em Os dois jogos), direto no saco ([piks.md](piks.md)).
- **Ovos de ouro (19/12, v2.35.0):** no fim da partida (xeque-mate ou empate), os ovos de ouro que a regra da campanha dá ao player daquela tela voam dele para o cesto de ovos pendurado no Pátio, uma vez por partida; desistir ou sair não dá ovos. O empate toca seu som e entrega o resultado uma vez só, mesmo que o volume da mesa mude depois. Eles só vão para o perfil quando o player volta ao globo, pelo Cofre ([piks.md](piks.md#ovos-de-ouro-e-cesto-1912-v2350)).

## No Arquipélago das Almas

- A mesa fica no meio da Arena das Almas (chão do centro), com a Jukebox à esquerda e o Gongo e o Baú à direita. No banco, a migração `202611260001_arquipelago_chess_table.sql` acrescenta a mesa ao layout salvo (uma vez) e só afasta a Jukebox, o Gongo e o Baú se ainda estiverem onde o exemplo os pôs.

## Escopo e limites

- Vale no Pátio local e no online. Online, a fila, as opções por slam e as partidas passam pelo dono do lobby (acima) quando o servidor repassa `share`; com um servidor antigo, cada navegador fica com as suas, como antes.
- As cartas da partida podem ser arrastadas pelo fundo, como em qualquer partida (sobre o Pátio não há modo botões).
- O Modo chickenchess, os widgets iniciando minimizados, as posições iniciais, a linha do título com os botões e o volume pelo painel Volume valem só nas partidas da Mesa (Pátio local e online). O botão Minimizar dos widgets vale em todas as partidas.
