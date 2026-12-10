# Pátio: fases de notas por zona, metas e sequenciadores

Como uma fase de notas (o modo guitar hero do [Templo](temple.md) e das [Músicas](songs.md)) é pedida, onde ela vale, como se ganha e quem pode pará-la. Vale desde 18/11 (v2.14.0) em todos os modos do Pátio (local e online; o layout vai ao lobby como qualquer edição) e para todos os players locais.

Código: pedido, resultado, meta e corações em `lib/pigchicken/note-stage.ts` (`StageRequest`, `StageResult`, `StageGoal`, `createNoteStage`); várias fases ao mesmo tempo em `lib/pigchicken/note-stages.ts` (`createNoteStages`); relógio próprio por `snapshot`/`restore` do maestro em `lib/pigchicken/music.ts`; escolha de cada sequenciador em `lib/pigchicken/song-library.ts` (`pickOf`, `pickSong`, `pigchicken-song-picks-v1`); meta dos sequenciadores e Gongo em `lib/pigchicken/gong.ts`; ligação no jogo em `components/pigchicken/parquinho.tsx`; desenho em `components/pigchicken/note-stage-draw.ts` (`drawJukebox`, `drawVitrola`, HUD, `drawStageDebug`) e `components/pigchicken/temple-draw.ts` (`drawGongTotem`). Testes em `tests/pigchicken-notes.cases.cjs`, `tests/pigchicken-gong.cases.cjs` e `tests/pigchicken-songs.cases.cjs`.

## Pedido e resultado

- **Quem pede:** uma Jukebox ou uma Vitrola toca-discos (Tocar no painel delas), um Gongo (pelas batidas, que apertam Tocar no sequenciador da zona dele), o Gongo do Templo, o Tocar daqui do editor de músicas (rascunho) e, mais tarde, a bomba (Descriptografar; o tipo do pedido já existe, a bomba ainda não).
- **O pedido leva:** a música (uma cópia: mudar a biblioteca durante a música não a altera), o dono (o player cujo leque recebe as notas: quem estava mais perto do Gongo em x; Tocar no painel e o Tocar daqui são do player 1), a zona, quem pediu, o sequenciador, a meta, se conta recorde (o rascunho não conta) e o texto do fim (“Bata no gongo/na vitrola/na jukebox para tocar de novo.”).
- **O resultado** sai no quadro em que a fase acaba: ganhou ou não, por quê (`done`, `accuracy`, `hearts`, `afina`, `left`, `stopped`), a precisão, os pontos, o combo máximo e as contagens. O recorde é gravado só quando ganhou e o pedido conta recorde.

## Zona da fase

- **Zona:** a Zona sonora do mapa onde quem pediu está (o sequenciador, o Gongo, ou a galinha no Tocar daqui; os blocos da Grade de blocos contam como zonas); fora de qualquer uma, a zona própria da cena, a cena inteira, mesmo com as zonas das cenas desligadas.
- **Uma por zona:** cada zona toca no máximo uma fase. Um pedido numa zona que já toca (ou que já tem um pedido na fila) é recusado e nada é interrompido: o sequenciador treme, o neon pisca em vermelho e soa um som abafado. Exceção: o Tocar daqui substitui o rascunho que já toca na zona. Durante a campanha dos aliens do Templo, a zona da cena do Gongo do Templo também recusa.
- **Várias zonas ao mesmo tempo:** zonas diferentes tocam fases diferentes juntas, cada uma com o seu relógio: uma cópia do maestro do Pátio no mesmo tempo, que entra na zona da música na virada do compasso. A música que se ouve é a da fase da zona onde o player 1 está; ao entrar nela, o maestro do Pátio se alinha ao relógio da fase (mesma batida), para os rebates continuarem no tempo.
- **Sair da zona:** se o dono da fase passa 2,5 s fora da zona dela, a música se perde (“Você saiu da zona da música.”). Voltar antes disso zera a conta.
- **Notas e tiros:** cada fase tem a sua fonte de tiros-nota (`stage:<n>`), então o leque, os rebates e os cancelamentos de cada uma não se misturam.

## Meta e corações

- **Meta:** quem pede define a precisão mínima no fim (0 a 100%) e os corações (1 a 9). Jukebox e Vitrola têm no Editar **Precisão mínima** (passo de 5%; 0 mostra “Nenhuma”, o padrão) e **Corações** (padrão 3). O Gongo usa a meta do sequenciador que ele aciona. O Tocar daqui usa sem mínimo e 3 corações.
- **Prêmio ao vencer (23/11):** Jukebox e Vitrola têm no Editar, abaixo de Corações, a lista **Prêmio ao vencer**, igual à dos itens de um Baú: até 12 linhas, cada uma um item ou um sorteio de grupo (inclusive Uma chave) com a chance de 0 a 100%; “+ Item” acrescenta Qualquer item a 100%. Vazia por padrão (sem prêmio). Quando uma música pedida por ela (pelo Tocar do painel ou pelo Gongo da zona) termina ganha, cada linha é sorteada pela sua chance e os itens pulam de cima dela, lado a lado, com um brilho, “Prêmio!” e o som do Baú, e caem no chão em volta como itens soltos (ninguém os pega nos primeiros 0,45 s). Perdida, parada ou sem nada sorteado, nada sai. O rascunho do editor e a Jukebox do Templo não têm prêmio. No online, os itens saem no navegador de quem venceu e, desde 27/11 (v2.20.0), vão para o chão de todos, como os de um Baú ([itens compartilhados](online-share.md)) (`popPrize` em `combat.ts`, `normalizeLoot` em `chests.ts`, `PlayerParams.prize` em `gong.ts`).
- **Corações:** aparecem no HUD da fase, antes do nome da música. Um alien que chega nela tira um coração (“-♥”, som de dano) e dá 1,4 s em que outro toque não tira coração; o toque continua baixando a afinação e zerando o combo, como antes. Sem corações, a música se perde (“Os aliens te derrubaram.”).
- **Precisão no fim:** se a música chega ao fim abaixo da precisão mínima, ela se perde (“N% de precisão, a meta era M%.”), sem recorde.
- **Afinação:** continua igual: notas perdidas e toques baixam a barra; em zero, a música se perde.

## Parar

- **X ao lado do painel da fase (02/12, v2.22.0):** enquanto uma fase toca (menos a de uma bomba), um X redondo fica à direita do painel dela no alto da tela (o dos corações, nome, pontos e afinação); com várias fases, cada painel tem o seu. Apertar o X (clique ou toque) para aquela fase na hora (banner “Música parada”), sem atirar nem andar; com o mouse em cima ele acende, o cursor vira a mão e a mira some. Em tela estreita o painel encolhe e vai um pouco para a esquerda para o X caber à direita (à esquerda ficam as Gaiolas penduradas). A campanha dos aliens do Templo tem o mesmo X à direita da pista dela, que a devolve ao repouso como 3 batidas na pedra Recomeçar. Desenho em `components/pigchicken/draw/close-x.ts`; o clique em `onCloseDown` e `closeTaps` de `parquinho.tsx`.
- **Parar** no painel do sequenciador para a fase que ele começou (banner “Música parada”).
- **Pedra Recomeçar:** 3 batidas param a fase da zona dela.
- **Parar** do editor de músicas para o rascunho.
- A fase de uma bomba nunca é parada de fora.

## Sequenciadores e Gongo

- **Só golpe corpo a corpo (02/12, v2.22.0):** Gongo, Jukebox e Vitrola (também o Gongo do Templo e a Jukebox do Templo) só contam um acerto de Golpe (asa, arma, instrumento, Golpe desenhado, golpe forte dos bastões) ou de Bicada. Tiros, tiros-nota e notas rebatidas, arremessos, bumerangue, explosões, cocô e o feixe do violino passam sem ativá-los (os outros botões e a pedra Recomeçar continuam aceitando qualquer acerto). Regra em `meleeOnlyLabel` (`gong.ts`) e no `melee` de `hitTarget` (`combat.ts`).
- **Não reativa enquanto toca (02/12, v2.22.0):** enquanto a zona de uma Jukebox ou Vitrola toca uma fase (aqui ou em outro navegador) ou a campanha do Templo ocupa a zona dela, um golpe nela não abre o painel: ela treme, pisca em vermelho e soa o abafado, como num pedido recusado. Um Gongo nessa situação soa abafado e não conta a batida. Quando a música termina (ou o X a encerra), voltam a responder.
- **Jukebox e Vitrola toca-discos** (grupo Música da paleta): cada uma guarda a sua música escolhida neste navegador (`pigchicken-song-picks-v1`, por botão `jukebox:<id>`/`vitrola:<id>`; a do Templo é `jukebox`). Um golpe numa delas abre o painel da biblioteca com o título “Jukebox” ou “Vitrola toca-discos”; Tocar começa a escolhida dela, na zona dela; o disco Campanha do Gongo começa a campanha do Templo. Enquanto a sua fase toca, Tocar vira Parar.
- **Vitrola toca-discos:** caixa de madeira com o disco girando (um brilho que gira), braço da agulha, pescoço e corneta de 8 pétalas dourada (caixa de 150 × 190 no layout; área de acerto de 130 × 180), que cai no chão ou na plataforma logo abaixo. Enquanto toca, a manivela do canto de baixo à direita gira uma volta a cada 2 batidas e a corneta pulsa na batida; recusada, treme e pisca em vermelho.
- **Gongo:** não tem música própria. O Editar perdeu Música e Título (18/11) e Batidas para parar (02/12); ficaram Batidas para começar, Esquecer as batidas, Gongo do Templo e Lâmpadas. Sem texto acima dele: só a contagem “0/5”, sempre visível na trave de cima. Ao completar as batidas, aperta Tocar na Jukebox ou Vitrola mais perto dele na zona dele (senão, na zona da cena dele), com o dono sendo o player mais perto; sem sequenciador, som abafado. Enquanto a zona dele toca uma fase, as batidas soam abafadas e não contam (até 01/12 elas contavam para parar a música).
- **Gongo do Templo:** continua (com ele ligado, as batidas começam a campanha dos aliens ou a música escolhida no sequenciador da zona dele, como no [Templo](temple.md)).

- **Piks ao vencer (10/12, v2.27.0):** a Jukebox e a Vitrola têm o campo **Piks** (`PlayerParams.piks`, padrão 100, zero desliga; as salvas antes passam a dar 100). Vencida a música, os Piks pulam do topo do sequenciador junto com o prêmio, mesmo sem itens de prêmio ([piks.md](piks.md)).

## No Pátio online (27/11, v2.20.0)

Código: `lib/pigchicken/net-stages.ts` (pacote `ns`, limpeza e o que cada navegador guarda dos outros), envio na lista de `shots` em `lib/pigchicken/net-world-sync.ts` (`stageActs`), desenho em `components/pigchicken/draw/net-stages.ts`, ligação em `components/pigchicken/parquinho.tsx`; testes em `tests/pigchicken-net-stages.cases.cjs`.

- **Onde roda:** a fase roda só no navegador do player dono do leque (o rebate e o julgamento continuam no tempo exato dele). Vale também para a campanha dos aliens do [Templo do Gongo](temple.md), tocada pelo player 1.
- **O que vai:** 10 vezes por segundo, cada fase tocando manda um `ns` com a zona, o nome da música (na campanha, a fase), a cor, os pontos, o combo, os corações (restantes e dados), a afinação, o centro do leque, até 24 aliens (posição, tamanho, espécie, cor, tamanho da variação, morrendo) e até 48 tiros-nota dela (posição, velocidade, cor, raio, estado e nota); na campanha, as bombas no lugar dos tiros, sem leque nem afinação. Vai na mesma lista dos tiros (no máximo 2 fases por lote, dentro do limite de tamanho do servidor), então qualquer servidor repassa e um navegador antigo descarta.
- **Nos outros:** o anel do leque pulsando na batida, os aliens e os tiros-nota onde ela diz (os tiros seguem pela velocidade entre um pacote e outro), e abaixo dos painéis das fases próprias um painel menor por fase alheia: corações, nome de quem toca e da música, pontos, combo e a barra de afinação. Cada nota que ela rebate toca baixinho (sinos) aqui quando a fase está na cena. Os aliens alheios são só desenho: não levam acertos daqui. A fase some 600 ms depois do último pacote (acabou, ou o navegador saiu).
- **Zona ocupada:** enquanto outro navegador toca uma fase numa zona, um pedido nela daqui (Tocar, Gongo, Tocar daqui, o disco da campanha) é recusado como se a zona tocasse aqui: o sequenciador treme e soa o abafado; o Gongo da zona não conta batidas e mostra que não espera.
- **Música:** a trilha da fase continua tocando só no navegador de quem joga; os outros ouvem as notas rebatidas.

## Depuração

**Camadas → Debug da fase de notas** (padrão desligado, guardado com as outras camadas) mostra no canto de baixo à esquerda um bloco por fase: música, quem pediu, dono do leque, zona e estado; batida do relógio dela, afinação, corações e tempo fora da zona; PERFEITO, BOM, FORA, perdidas, anuladas, passarinhos e abates (com as notas que os abates impediram); notas disparadas, precisão contra a mínima (verde quando atinge, vermelha quando não) e pontos; e os acertos de cada player (com as anuladas).
