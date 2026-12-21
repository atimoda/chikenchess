# Pátio: bots com IA

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O painel Players e as regras do lobby ficam em [Players e online](players-and-online.md).

Implementado em 09/12/2026 (v2.26.0); editor de bots, musical só com inimigo, mira escondida e perseguição 20% mais lenta em 20/12/2026 (v2.36.0). Código: `lib/chicken/lobby.ts` (bot de cada player, `addBotPlayer`, `cycleBot`, `cycleBotLevel`, `activeBot`), `components/chicken/players-panel.tsx` (linha “Adicionar bot”, coluna Bot / Level e ícones), `lib/chicken/bot-brain.ts` (cérebro, puro), `lib/pigchicken/bot-sense.ts` (quais itens e inimigos interessam, linha de tiro, Objetos duros no caminho), ligação no laço dos players locais em `components/pigchicken/parquinho.tsx`; números em `BotParams` (`CODE_BOT_PARAMS`, `botParamsOver`, `BOT_LEVEL_META`, `BOT_FOLLOW_META` em `bot-brain.ts`) com os três níveis em `lib/chicken/bot-params.ts` e o editor em `components/pigchicken/bots-panel.tsx`. Testes: `tests/chicken-bots.cases.cjs` e `tests/pigchicken-patio-tuning.cases.cjs`.

## No painel Players

- **Adicionar bot** (linha com “+”, logo abaixo de Adicionar player local): cria um player local chamado `Bot N`, já como bot no modo seguir e no nível 3. Conta entre os players locais deste computador (até 4 com o Player 1) e não tira nenhum input de ninguém.
- **Coluna Bot / Level**, à esquerda de Primary keyboard, em toda linha de player local depois do primeiro (o Player 1 nunca é bot; players online não mostram nada). Desligado, é um checkbox. Um clique liga e, no lugar do checkbox, aparece o ícone do modo; cada clique no ícone passa ao próximo: **seguir** (perninhas) → **musical** (nota) → **danoso** (pistola) → desligado.
- **Nível**: o número à direita do ícone, de 1 a 5. Um clique no número sobe um nível e, depois do 5, volta ao 1. Desligado e ligado de novo, o bot mantém o nível que tinha.
- **Enquanto é bot**: os rádios de input da linha ficam desativados e os inputs que o player tinha voltam para o Player 1; ele perde o Edit mode e o checkbox dele fica desativado; um input novo (gamepad que aparece) nunca vai para um bot. Nome, vestiário e Remover continuam valendo. Desligado, ele volta a ser um player comum, parado até receber um input.
- Com só bots ao lado do Player 1, ele continua ouvindo todos os inputs do computador (mouse incluso), como quando está sozinho.
- O bot e o nível ficam guardados com os players locais neste navegador (`chickenchess:patio-lobby:v1`).
- **Editar bots** (botão à direita de “Adicionar bot”, desde 20/12): abre e fecha o editor de bots (abaixo).

## Editor de bots (20/12, v2.36.0)

Painel flutuante **Bots**, aberto pelo botão **Editar bots** do painel Players, em todo Pátio e cenário, no modo Local e no Online. Mostra todos os números que comandam os bots:

- **Nível 1 a 5:** cinco botões no topo escolhem o nível editado (abre no 3; um nível com algum valor fora do padrão do jogo fica com o número amarelo). Para o nível escolhido, os campos da tabela [Níveis](#níveis), em quatro grupos: Seguir (reação antes de ir atrás, corre a partir de, pausa entre tentativas de subir, raio em que busca um item), Inimigos (raio em que vê um inimigo, reação a um inimigo novo, erro de mira em graus, giro da mira em graus/s, pula quando um inimigo chega a; 0 não pula), Danoso (Atirar apertado na arma automática, pausa entre apertos) e Musical (notas por frase, pausa entre notas, pausa entre frases). Os intervalos sorteados (mínimo–máximo) são sliders de dois pontos.
- **Seguir (todos os níveis):** distância do dono (130–360 px), vai atrás a partir de 1,5× essa distância, ponto ao lado do dono até 180 px, segue pelo menos 0,5–2,6 s antes de poder descansar, passos à toa (0,6 por segundo, 0,3–1 s cada), pulinhos à toa (0,08 por segundo), pula para subir a partir de 40 px e até 460 px de lado, desce a partir de 70 px e até 420 px de lado, 3 tentativas de pulo antes de desviar, entra no brinquedo depois de até 10 s (o último ponto do slider é Desativado), sai do brinquedo 0,3–1,5 s depois do dono, perdido a partir de 1700 px por 3 s.
- **Gerais:** **Mostrar a mira dos bots** (desligado) e **Musical toca sem inimigo** (desligado).
- **Efeito:** na hora, para todos os bots deste computador (o cérebro lê os números a cada passo; a distância e o ponto ao lado do dono valem no próximo sorteio). Valor fora do padrão do jogo fica amarelo com a setinha que o volta; duplo clique no slider também.
- **Três níveis** como os outros painéis ([padrões do jogo](game-defaults.md)): as mudanças desta pessoa ficam neste navegador (parte `bots` de `chickenchess:tuning-local:v1`); **Salvar no Pátio** (quem pode editar o Pátio) grava no Pátio aberto só o que difere do padrão do jogo (`settings.tuning.bots`); **Salvar no game** e **Versões** (admin) gravam o padrão do jogo (parte `bots`, migração `202612200003_game_defaults_bots.sql`; nunca salvo: `data/chicken/default-bots.json`, vazio, usa os números do código). **Reverter para o padrão** volta tudo (todos os níveis, o Seguir e as duas opções) ao padrão do jogo. Com o Lock do Pátio, quem não o edita vê os valores do Pátio e não muda nada.
- Online, os bots são do computador do dono deles: valem os números dele (os do Pátio aberto, por cima do padrão do jogo).
- Os [NPCs](npcs.md) usam estes números (do nível de cada um) como base da IA deles; o que for mudado no próprio NPC fica só nele.

## Mira

Desde 20/12 a mira (retícula, lente, anel de volume e trajetória) dos bots não é desenhada; o tambor/pente em volta do ombro continua. **Mostrar a mira dos bots**, no editor, volta a desenhá-la como a de um player comum. A mira dos players comuns não muda.

## O que o bot é

Um player local como os outros: a própria galinha (outra raça ao ser criado), o próprio inventário e os próprios itens, a mesma câmera e os mesmos limites de tela, e no Pátio online aparece para os outros navegadores como uma das galinhas deste computador. A IA só aperta as ações que uma pessoa apertaria (esquerda, direita, correr, pular, agachar, pegar, atirar, recarregar), diz para onde mira e equipa o item do modo dele; tudo o mais é a mecânica normal do jogo. Vale em qualquer Pátio e em todos os cenários (Parquinho, Templo, Vila), no modo Local e no Online. No globo não há players locais extras, então não há bots.

Enquanto é arrastado pelo mouse ou atravessa um portal, o bot não aperta nada.

## Seguir (os três modos)

Segue o Player 1 como os pintinhos ([pintinhos](../chicken/chicks.md)), com mais distância e mais acaso:

- **Descanso:** fica por perto, a uma distância própria sorteada (130 a 360 px; os pintinhos ficam a 45 a 170), num ponto próprio até 180 px para um lado ou outro. De vez em quando dá uns passos sozinho (0,3 a 1 s) ou um pulinho à toa.
- **Ir atrás:** quando o Player 1 passa de 1,5× essa distância (Vai atrás a partir de, no editor), espera o tempo de reação do nível e vai até o ponto dele; corre quando está longe (a distância depende do nível). Ao chegar, sorteia distância, ponto e reação novos.
- **Subir:** com o lugar para onde vai pelo menos 40 px mais alto e a até 460 px de lado, pula e, no ar, bate as asas: um toque curto de Pulo a cada vez que começa a cair, até chegar. Uma parede no caminho também faz pular.
- **Descer:** com o lugar pelo menos 70 px mais baixo, caindo segura Agachar (atravessa os pisos flutuantes) e, em cima de um piso, desce por ele (Agachar + Pulo sem direção). No chão principal não tenta.
- **Objeto duro no caminho:** embaixo de um Objeto duro (não dá para pular através), vai andando até passar 80 px da ponta mais conveniente, sobe reto ali até ficar acima do lugar e só então vai até ele; em cima de um, anda até a ponta e cai. Se mesmo assim pular ou descer não adianta (três pulos da mesma altura, 1 s no ar sem ganhar altura, ou duas descidas no mesmo piso), anda para um lado, tenta de novo dali e, se preciso, vai para o outro lado, cada vez mais longe.
- **Perdido:** a mais de 1700 px do Player 1 por 3 s (portal, queda), cai do céu ao lado dele.
- **Brinquedos (20/12):** quando o Player 1 senta num Balanço, numa cadeira do Star Flyer ou numa cabine da Roda-gigante, cada bot sorteia um tempo de 0 até **Entra no brinquedo depois de até** (padrão 10 s; no fim do slider, **Desativado**, e ele não entra) e, passado esse tempo, vai até o lugar livre daquele mesmo brinquedo mais perto dele (antes de qualquer item) e aperta Pegar/Usar ali, como um player. Sem lugar livre, continua seguindo. Sentado, não aperta nada (não balança nem pilota). Quando o Player 1 sai daquele brinquedo, o bot sai depois de um tempo sorteado em **Sai do brinquedo depois do dono** (0,3–1,5 s), apertando Usar. Código: `ride`/`boardSpot` em `components/pigchicken/playground-play.ts`, `BotSense.ride` e `botRideDelay` em `bot-brain.ts`, ligação no laço dos bots de `parquinho.tsx`. Os Tratores, a Mesa de chickenchess e os instrumentos fixos não contam.

## Musical

Além de seguir, vai até os instrumentos que encontra no chão ou nos Suportes dentro do raio do nível (o mais próximo que ele ainda não carrega), aperta Pegar em cima dele (o item entra no inventário e fica na mão) e volta para perto do Player 1. Para um item, pouca diferença de altura já o faz subir (30 px) ou descer (24 px): em cima da mesa de um Suporte, com o item logo abaixo e fora do alcance de Pegar, ele desce da mesa. Se já carrega um instrumento mas está com outro item na mão, equipa o instrumento.

Com o instrumento na mão, **só toca quando vê um inimigo** (desde 20/12): os mesmos inimigos do danoso, dentro do raio em que vê do nível (e do alcance do instrumento) e sem nada que pare notas no meio. Ao ver um inimigo novo, espera a reação a um inimigo novo do nível, vira para ele e toca em frases: algumas notas seguidas e uma pausa, cada nota um aperto de Atirar mirado no inimigo com um pequeno desvio (maior nos níveis baixos), às vezes uma nota mais longa; a direção da mira escolhe a nota na escala do instrumento, como para qualquer player. O inimigo sumiu (morto, convertido, fora do raio, atrás de algo): a nota que está apertada termina e a frase acaba; a próxima começa só com outro inimigo à vista, de novo depois da reação. Sem munição, aperta Recarregar. Instrumentos fixos (Harpa de pedais, Bateria, Piano) e as cartas não contam.

Com **Musical toca sem inimigo** ligado no editor, volta o jeito de antes: sem inimigo, toca frases à toa, cada nota um passo pequeno a partir da anterior (de vez em quando um salto maior), sempre na metade de cima.

## Danoso

Além de seguir, vai até as **armas de fogo** dentro do raio do nível e as pega: Pistola, Submetralhadora, Rifle, Escopeta, Sniper e Lança-foguetes (arma com pente que dispara no aperto; não os bastões, as arremessadas, o Arco, a Granada nem as Gaiolas).

Com a arma na mão atira no inimigo mais próximo que ele vê e que o tiro alcança: **aliens, zumbis e mortos-vivos que já se levantaram**, vivos, não convertidos e sem escudo total, dentro do alcance da arma e sem nada que pare tiros no caminho. Bonecos de treino, botões, pássaros e outros players não são alvo. Ao ver um inimigo novo, espera o tempo de reação do nível; a mira gira até ele na velocidade do nível e cada rajada sai com um erro sorteado (menor a cada nível). Atira em apertos de Atirar com pausas entre eles: numa arma automática (Submetralhadora, Rifle) segura pelo tempo do nível; numa que dá um tiro por aperto, cada aperto é um toque curto (0,07 s). Sem inimigo, não atira. Sem munição, aperta Recarregar. A partir do nível 3, um inimigo colado nele o faz pular.

## Níveis

| | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| Reação antes de ir atrás (s) | 1,08–2,4 | 0,72–1,68 | 0,42–1,08 | 0,18–0,6 | 0,036–0,144 |
| Corre a partir de (px do ponto dele) | 900 | 560 | 380 | 260 | 150 |
| Pausa no chão entre tentativas de subir (s) | 1,6–3 | 1–2,2 | 0,6–1,4 | 0,3–0,8 | 0,05–0,2 |
| Raio em que vai buscar um item (px) | 260 | 380 | 520 | 680 | 900 |
| Raio em que vê um inimigo (px) | 520 | 650 | 800 | 950 | 1200 |
| Reação a um inimigo novo (s) | 0,9–1,8 | 0,6–1,2 | 0,35–0,7 | 0,15–0,35 | 0,02–0,08 |
| Erro de mira (graus, para cada lado) | 12,6 | 8,6 | 5,2 | 2,9 | 0,7 |
| Giro da mira (graus/s) | 126 | 200 | 344 | 573 | 1719 |
| Atirar apertado a cada vez, arma automática (s) | 0,06–0,09 | 0,07–0,14 | 0,1–0,3 | 0,15–0,5 | 0,3–0,9 |
| Pausa entre apertos (s) | 1,6–3 | 1–1,9 | 0,5–1 | 0,22–0,5 | 0,05–0,1 |
| Notas por frase | 1–3 | 2–4 | 3–6 | 4–9 | 8–16 |
| Pausa entre notas (s) | 0,7–1,4 | 0,45–0,9 | 0,28–0,55 | 0,16–0,3 | 0,07–0,14 |
| Pausa entre frases (s) | 2,5–5 | 1,6–3,2 | 1–2 | 0,5–1,2 | 0,25–0,7 |
| Pula quando um inimigo chega a (px) | não | não | 110 | 140 | 170 |

A reação antes de ir atrás ficou 20% maior em todos os níveis em 20/12 (era 0,9–2, 0,6–1,4, 0,35–0,9, 0,15–0,5 e 0,03–0,12 s), para o bot não sair tão rápido atrás do dono. A primeira saída depois de o bot aparecer usa a espera inicial de 0,4–1,2 s. Todos os números da tabela mudam no editor de bots; esta tabela é o padrão do código.

O nível 1 faz tudo com calma: demora a reagir, só corre quando o Player 1 já está bem longe e dá um tiro ou uma nota de vez em quando. O 5 reage quase na hora, corre sempre, mira quase sem erro e fica com o dedo no gatilho.

## Limites atuais

- O bot segue sempre o Player 1 deste computador.
- Ele não entra em casas pela porta, não usa portais, não senta em instrumentos fixos nem abre Baús, e não joga a rodada do Campo minado nem a Mesa de chickenchess. Dos brinquedos, só entra nos do Parquinho com assento (Balanço, Star Flyer, Roda-gigante), atrás do dono.
- Só desvia de Objetos duros retos acima ou abaixo dele; paredes e labirintos ele resolve na tentativa, e pode não conseguir.
- O danoso não foge nem se protege, e não distingue inimigos de outro navegador dos daqui.
