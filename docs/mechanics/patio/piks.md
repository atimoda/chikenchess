# Pátio: Piks, o dinheiro, e o saco de dinheiro (10/12, v2.27.0)

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). As Gaiolas, que o saco acompanha na tela, ficam em [cages.md](cages.md); o Baú em [chests.md](chests.md); cavaletes e itens soltos em [editor.md](editor.md).

Código: `lib/pigchicken/piks.ts` (regras puras: valores padrão, bolo, saco, nota no ar, bolsa de cada player), `lib/pigchicken/piks-art.ts` (arte SVG: nota detalhada, nota pequena, bolo, saco inteiro e rasgado), `components/pigchicken/draw/piks.ts` (bolos e notas no mundo, saco pendurado, contador dos outros players, notas voando para o saco), `components/pigchicken/piks-view.tsx` (entrada “Piks” do painel Itens), ganchos em `lib/pigchicken/combat.ts` (`purses`, `takePiks`, `popPiks`, `burstPiks`, `joinPile`, `leavePiks`, `payPiks`, `grantPiks`, `setEnemyPiks`). As ilustrações também ficam guardadas em `data/pigchicken/piks/`: `nota-porco.svg` (a nota em uso) e `nota-galinha.svg` (a versão com a galinha, guardada para uso futuro; ainda não aparece no jogo). Testes: `tests/pigchicken-piks.cases.cjs`.

## A moeda

- **Piks** é o dinheiro do Pátio: notas verdes. O Porco, “o Capitalista”, é o personagem da nota, desenhado como um presidente. Na nota pequena (a do jogo), o símbolo do meio é um focinho de porco: o círculo com o cifrão e um buraquinho de cada lado.
- **Uma nota solta vale 1 Pik.** Um valor maior é um **bolo de notas**: quanto mais vale, mais grosso (`pileLayers`: cresce com o logaritmo do valor; 10 Piks têm umas 4 notas de altura, 100 umas 9, 1.000 umas 13). A partir de 4 notas de altura o bolo ganha uma cinta de papel. O bolo não mostra número.
- **Não é item de mão:** Piks é o item `piks`, mas nunca entra no inventário, não tem roda, arremesso nem troca. O valor do bolo é guardado na munição do item no chão. Vale em todos os modos do Pátio (um jogador, tela dividida e online).
- **Só acumula:** não há gasto. A [Loja do Vestiário](../chicken/breeds.md#loja-do-vestiário) mostra preços em Piks, mas ainda não desconta do saco. Os Piks duram a sessão, como as Gaiolas: acompanham o player de um Pátio a outro pelo portal (`exportCarry`/`importCarry`) e se perdem ao fechar o jogo. Limite por player: 999.999 (`PIKS_MAX`); o que não cabe fica no chão.
- **Painel Itens:** a entrada “Piks” mostra a nota em detalhe, os bolos de 1, 10, 100 e 1.000 e o saco com 1, 150 e 1.000. Não tem parâmetros.

## Pegar

- Um bolo ou uma nota no chão é pego como qualquer item: **Usar/Pegar**, **Golpe** ou **Bicada** sobre ele. Não há coleta automática por encostar.
- Pegar soma o valor à bolsa do player, toca um som próprio, mostra “+N Piks” e faz de 1 a 6 notas voarem de onde estavam até o saco (só visual: o valor já conta).
- Bolos lado a lado não se juntam sozinhos, exceto notas que acabaram de pousar (ver A morte).

## O saco de dinheiro

- **Ganha-se com os primeiros Piks.** Ele entra balançando pelo canto superior esquerdo, como uma Gaiola.
- **Primeiro player:** o saco fica pendurado por um fio que sobe até o topo da tela, **abaixo das Gaiolas** (centrado sob a da frente; o fio passa por trás delas). Sem Gaiolas, fica no lugar delas, no canto superior esquerdo. Ele balança com as mudanças de velocidade da câmera (pêndulo mais lento e menor que o das Gaiolas) e leva um empurrãozinho a cada valor que entra.
- **Translúcido:** o tecido deixa ver as notas bagunçadas lá dentro. As primeiras 6 aparecem uma a uma; depois a quantidade segue a raiz do valor até o saco parecer cheio com 1.000 Piks (`PIKS_BAG_FULL`, 52 notas). As notas ficam sempre nos mesmos lugares: um saco mais cheio só ganha notas por cima.
- **Número:** o valor aparece embaixo do saco, em branco, e corre até o valor novo quando entra dinheiro. O saco brilha em verde por um instante.
- **Outros players locais:** um saquinho com o valor, à esquerda dos contadores de Gaiolas, ao lado do avatar. A fileira do inventário recua o mesmo tanto.
- Players de outros navegadores não mostram os Piks deles aqui.

## A morte

- “Morrer” no Pátio é a vida chegar a zero e o personagem virar Filhote (`dropAll`). Nesse momento **o saco rasga** e o player **perde todos os Piks**.
- As notas saem **de trás do personagem para o alto** e depois **caem devagar, voando para todo lado** (sobem contra a gravidade, descem a no máximo ~78 px/s, balançando para os dois lados). A quantidade é relativa ao dinheiro: uma nota para cada Pik até 60 notas (`PIKS_BURST_MAX`); acima disso são 60 notas e cada uma vale a sua parte do total. Nada se perde: a soma das notas é o valor que havia no saco.
- **No ar,** qualquer **outro** personagem pega uma nota com Golpe ou Usar. Quem morreu não pega as próprias notas no ar durante 8 s (`PIKS_LOST_GUARD`).
- **No chão,** a nota para e fica estática, como um bolo que **qualquer um** pega, inclusive quem morreu. Notas que pousam a até 16 px de um bolo parado se juntam a ele, que engrossa.
- O saco rasgado fica pendurado vazio por um instante e cai (2,8 s). Os próximos Piks trazem um saco novo.
- Um player local que sai da tela dividida deixa os Piks dele no chão, num bolo só.

## Recompensas

Cada coisa tem o seu valor, que quem edita o Pátio pode mudar. Zero desliga.

| O que | Onde se ajusta | Padrão |
| --- | --- | --- |
| Bolo solto ou de cavalete | Modo editor: aba Itens da paleta, grupo “Dinheiro” (item solto) ou item “Piks” de um cavalete/item solto, campo **Piks** (1 a 9.999) | 10 |
| Baú simples / lendário | Modo editor: campo **Piks** do Baú | 25 / 150 |
| Música vencida numa Jukebox ou Vitrola | Modo editor: campo **Piks** do sequenciador | 100 |
| Entidade A Vigia afinada | Modo editor: campo **Piks** da Fogueira da Miração | 500 |
| Mesa de chickenchess | Modo editor: campo **Piks** da mesa | 200 |
| Zumbi / alien derrubado | Configurações do Pátio → Piks | 3% deles, de 1 a 10 |
| Cada título do Campo minado | Configurações do Pátio → Piks | 50 |
| Partida de almas, para quem vence | Gerenciador de partida: **Piks para quem vence** | 300 |

- **Bolo solto e cavalete:** o bolo que espera no lugar toma o valor novo na hora. O cavalete repõe o bolo 30 s depois de pego (`PIKS_RACK_DELAY`; o tempo é o do cavalete, editável). Piks não entram nas linhas de sorteio de um Baú nem nos grupos (“Qualquer item” etc.): o Baú tem o campo próprio.
- **Baú:** os Piks pulam junto com os itens, em até 5 bolos (`rewardPiles`). Um Baú salvo antes recebe o valor da sua raridade. “Vazio” só aparece quando não há item nem Piks.
- **Música vencida:** os Piks pulam do topo do sequenciador com o “Prêmio!”, mesmo sem itens de prêmio. Sequenciadores salvos antes passam a dar 100.
- **Entidade:** no instante em que todas as vozes ficam afinadas, os Piks pulam da Fogueira. A Fogueira passou a ter o lápis de editar só para este campo.
- **Mesa de chickenchess:** vão direto para o saco de quem recebe a Chave de ouro (quem vence ou quem perde, conforme a mesa).
- **Zumbi e alien** (uma regra só para os dois, em Configurações do Pátio → Piks; `enemyDrop` em `piks.ts`, `leavePiks` em `combat.ts`):
  - **Zumbis e aliens que deixam Piks** (0 a 100%, passo 1, padrão 3%): a chance de cada um deixar um bolo ao ser derrubado. Sorteada por inimigo; zero desliga.
  - **Mínimo de Piks de cada um** e **Máximo de Piks de cada um** (de 1 a 100, padrão 1 e 10): o valor do bolo é um inteiro sorteado do mínimo ao máximo, os dois incluídos. Um empurra o outro: o mínimo nunca passa do máximo. Os dois iguais dão valor fixo.
  - **Também ao virar alma musical** (padrão desligado): desligado, só deixa Piks quem é derrubado por dano; ligado, o zumbi curado e o alien harmonizado pelas notas também entram no mesmo sorteio.
  - Mortos-vivos não dão Piks. Os valores fixos por zumbi e por alien que existiam antes (mesma versão, 10/12) deixaram de ser lidos.
- **Campo minado:** no fim da rodada, cada título ganho (Sapador, Minador, Desbravador, Guardião) dá o valor direto no saco.
- **Partida:** no fim, cada player do time vencedor (em cada um por si, só quem venceu) recebe o valor direto no saco. Empate não paga.
- **Reverter para o padrão / Salvar no game:** os três valores das Configurações do Pátio fazem parte de `piks` nas configurações ([game-defaults.md](game-defaults.md)); com tudo no padrão, nada é gravado.

## Pátio online

- Bolos e notas são itens do mundo: o dono do lobby guarda todos e os outros veem cópias e pedem o que pegam ([online-share.md](online-share.md)). Uma nota no ar viaja com o seu voo (`NetFly`: velocidade lateral, tempo e semente), para esvoaçar igual em todos os navegadores.
- O saco rasgado de quem não é o dono entrega as notas ao dono (fila de até 160 itens, 32 por mensagem).
- A bolsa de cada player é do navegador dele; os inimigos dão Piks no navegador do dono, que é quem decide a morte deles.
- A Entidade, as músicas, a Mesa, o Campo minado e a Partida pagam em cada navegador para os players locais dele, como já faziam com os seus prêmios.

## Ainda não existe

- Gastar Piks (loja, preços), guardar Piks entre sessões e mostrar os Piks dos players de outros navegadores.
- A nota com a galinha (guardada em `data/pigchicken/piks/nota-galinha.svg`).
