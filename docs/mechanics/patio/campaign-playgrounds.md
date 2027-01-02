# Pátio: playgrounds de campanha

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). Os Pátios de exemplo ficam em [lobbies.md](lobbies.md), a mesa em [chess-table.md](chess-table.md) e a Espada de esgrima em [fencing.md](fencing.md).

Código: `lib/campaign-playgrounds.ts` (qual cidade tem playground, o link, `isCampaignTable`), um layout por fase em `lib/pigchicken/playground-<cidade>.ts`, e as dos Jogos musicais juntas em `lib/pigchicken/playground-lessons.ts`. Teste: `tests/campaign-playgrounds.cases.cjs`.

## O que é (25/12, v2.40.0)

- Cada fase da campanha pode ter o seu playground: um Pátio de exemplo com visual próprio, às vezes uma mecânica própria, e sempre uma Mesa de xadrez com a cidade da fase escolhida. As fases ganham o seu uma a uma; por enquanto Dortmund 1966, Düsseldorf 1970 (em construção), Paris 1913, Rio de Janeiro 1960 e as treze dos [Jogos musicais](#as-fases-dos-jogos-musicais-2912-v2430).
- **Botão Playground**: no popup da cidade, embaixo de Campaign e Lobby, em largura total. Só aparece na cidade/ano que tem playground (trocar de ano no popup troca junto) e abre `/patio?lobby=<id>`.
- **Cutscene antes da fase**: toda vez que a fase abre, a cutscene dela passa antes, quando existe uma (`lib/cutscene/phases.ts`; hoje só Dortmund). Vale pelo botão Playground, por link, ao recarregar a página, pelo painel Playgrounds e por portal. Dá para pular com um clique ([cutscenes.md](../cutscenes.md)).
- **Só a cidade na tela**: num playground de campanha não aparece o letreiro com o nome da zona musical ao entrar nela.
- **A mesa da fase**: sem a foto da cidade e sem as opções alteráveis por slam; quem chega à mesa lê o ano, a cidade e o estilo acima dela ([chess-table.md](chess-table.md)). Um playground novo usa `campaignChessTable(cidade)`.
- **Conquistar pela mesa**: dar xeque-mate no bot na mesa da cidade da fase, dentro do playground dela, conquista a cidade como a partida da campanha (bandeira no mapa). O jogo que vale é o do NPC que desafia ali (28/12, v2.42.0): onde ele joga xadrez normal (Dortmund), qualquer vitória conquista; onde ele pede a Chave ou joga ChickenChess, só a vitória em ChickenChess. Fase sem NPC desafiante (Paris): qualquer uma (`chessWinsPhase`). Não vale contra outro player, em empate, em outro Pátio. A Chave de ouro e os ovos seguem as regras da mesa.
- **Prêmios da fase**: a partida e o desafio dão skin, acessório, ovos de ouro e o kit da cidade ([campaign-rewards.md](campaign-rewards.md)).
- **Título**: o Pátio de cada fase se chama “ano cidade - nome da brincadeira” (29/12, v2.42.1), por exemplo “1966 Dortmund - Noite na Ópera”. É o nome em Destaques, em Playgrounds e no topo. A migração `202612290002_campaign_patio_titles.sql` troca só o título dos quatro primeiros no banco, e só onde ele ainda é o antigo; o layout não muda.
- **Uma fase nova**: o layout em `lib/pigchicken/`, a entrada em `lib/pigchicken/example-seed.ts`, a cidade em `CAMPAIGN_PLAYGROUNDS` e a migração de `scripts/example-patios-migration.cjs`. Até a migração ser aplicada, o playground abre com o layout do código (inclusive no desenvolvimento local), e as edições dele ficam só no navegador; depois vale o do banco.

## 1913 Paris - Duelo de esgrima

- Layout em `lib/pigchicken/playground-paris.ts`, 1 cena, ferimentos entre players ligados (`pvp`). Um parque ao amanhecer, com névoa, a torre de ferro ao fundo e uma rua de fachadas com mansarda; paleta Foto antiga a 45%. Em 1913 a federação internacional de esgrima foi fundada em Paris.
- Da esquerda para a direita: portal para o Pátio padrão, entrada, lousa com os controles, o Mestre de armas (NPC, com conversa sobre estocada, parada, afundo e flecha), três suportes de Espada de esgrima, a pista de pedra (1560 de largura), o botão que chama zumbis (3 vezes a cada 30 s), dois bonecos de treino, a mesa e outro portal de volta.
- Não há placar de toques: o duelo usa as regras comuns de dano da Espada de esgrima.

## 1966 Dortmund - Noite na Ópera

- Layout em `lib/pigchicken/playground-dortmund.ts`, 3 cenas, ao anoitecer. A primeira fase da história: começa onde a cutscene “A entrega” termina.
- Da esquerda para a direita: o trator parado com o motor ligado, a entrada, a pistola no chão, a rua com zumbis em roupa de gala, Ken na esquina, a praça sem zumbis com a Mesa de xadrez (Dortmund 1966) e o Zelador, e a Casa de ópera ([opera.md](opera.md)) com a moça da bilheteria no foyer (sem nome: a placa já diz) e a Batuta no pódio do palco. Depois do prédio, o portal de volta.
- O **Zelador** desafia no xadrez normal, Fácil ([npcs.md](npcs.md#desafiar-no-xadrez); 28/12, v2.42.0): vem até quem dá pronto na mesa da praça, pergunta “Quer jogar uma partidinha de xadrez?” e aposta a boina dele ([prêmios](campaign-rewards.md)). A migração `202612280002_dortmund_caretaker.sql` troca só as falas e o jogo dele no layout do banco. Quem fala com ele ouve antes as duas falas dele sobre o maestro e a música, e depois vem o convite. Vencer essa partida vale como vencer o bot da fase.
- **Cenário** ([town.md](town.md)): duas fileiras de casas “Rua alemã” (casa de música, cinema e chapelaria com letreiro aceso), rua de paralelepípedo com trilhos, praça e entrada da Ópera em calçada, plátanos sem folhas e Dortmund ao fundo. A casa da entrega fica com a porta entreaberta.
- **Força da nota de ataque: 50** neste Pátio (o padrão é 33), então duas notas rebatidas transformam um zumbi em gente.
- Não há música de fundo: a cidade está sem música, e a valsa só toca no concerto.
- A pistola funciona lá dentro, mas zumbi derrubado a tiro não senta na plateia.

## 1970 Düsseldorf - A linha (em construção)

- Layout em `lib/pigchicken/playground-dusseldorf.ts`, 1 cena. Por enquanto só um pátio com o Baterista, a Mesa de xadrez (Düsseldorf), um Suporte com o Synth de mão e a Fábrica de mostarda ([factory.md](factory.md)), para jogar a linha. Zona em Mi dórico a 118 BPM, sem som próprio.
- O **Baterista** (28/12, v2.42.0) desafia na mesa, dificuldade Médio, e pede a Chave ([npcs.md](npcs.md#desafiar-no-xadrez)). A Chave cai para quem vence a linha. Com ela, ele explica as cartas a quem nunca jogou, recebe a Chave e começa o ChickenChess, a única vitória que conquista Düsseldorf. Sem ela, oferece um xadrez normal. Quem fala com ele ouve antes duas falas que apontam para a fábrica. A migração `202612280003_dusseldorf_drummer.sql` só o acrescenta ao layout do banco, se ele ainda não estiver lá.
- Sem cutscene, prêmios nem migração ainda: abre com o layout do código.

## 1960 Rio de Janeiro - Violão na calçada (28/12, v2.42.0)

- Layout em `lib/pigchicken/playground-rio.ts`, 1 cena: o calçadão no fim da tarde, com palmeiras, morros e prédios baixos ao fundo e gaivotas. Da esquerda para a direita: portal de volta, entrada, o Violonista (NPC, três falas que dão a pista), o Braço do violão ([fretboard.md](fretboard.md)), a mesa da fase e outro portal de volta.
- **Aprendizado:** achar a mesma nota em vários lugares do braço. O violão está em Fá maior, o tom da cidade, e a zona toca bateria e baixo de bossa nova a 116 BPM num acorde só, então cada grau é ouvido sobre a mesma fundamental.
- **Chave:** vencer o jogo solta fogos e uma Chave comum ([chests.md](chests.md)), que pula da boca do violão para o lado ([win-event.md](win-event.md)). A fase não tem Baú.
- O Brilho dos itens está ligado, de 33% a 100%.
- Sem cutscene nem prêmios próprios ainda. Migração `202612280001_example_patios.sql`.

## As fases dos Jogos musicais (29/12, v2.43.0)

- Treze fases de 1 cena, todas com o mesmo caminho, da esquerda para a direita: portal de volta, entrada, um NPC com três falas que dizem o que escutar (em Havana, uma quarta entrega as [Baquetas](sticks.md), também a quem sai da conversa antes), o jogo ([lessons.md](lessons.md)), a mesa da fase e outro portal de volta. A Chave que o jogo solta abre o ChickenChess da mesa.
- Tudo o que muda de uma para outra é uma entrada de `LESSON_PHASES_LIST` em `lib/pigchicken/playground-lessons.ts`: céu, chão, casas, árvores, falas e os valores do jogo. A zona da fase só dá o tom, sem bateria nem baixo: o que se ouve é o jogo.
- Nas fases com `open`, nenhuma casa ou árvore da rua fica atrás do jogo: ali só aparece o cenário dele.
- Brilho dos itens ligado, de 33% a 100%. Sem cutscene nem prêmios próprios ainda. Migração `202612290001_example_patios.sql`. Em 01/01/2027 (v2.45.0) oito jogos foram refeitos, com novas falas, e duas fases mudaram de nome (Copenhague e Kalamata): `202701010001_example_layouts.sql` e `202701010002_campaign_patio_names.sql` atualizam as cópias do banco.

| Título | Jogo | Cenário |
| --- | --- | --- |
| 1950 Havana - Roda da clave | `clave` | Rua de sobrados coloridos e palmeiras. |
| 1961 Nova York - Quatro vozes na esquina | `chords` | Rua de tijolo à noite, prédios acesos ao longe. |
| 1723 Leipzig - Ovelhas na pauta | `staff` | Campo de manhã, com casas e carvalhos. Um suporte com a flauta, que também responde. |
| 1958 Chicago - Doze compassos nos trilhos | `blues` | Rua de tijolo com trilhos no fim da tarde. |
| 1991 Tóquio - Sons nos vidros | `timbre` | Rua à noite, com letreiros. |
| 1960 Santiago del Estero - Carreta de duas rodas | `poly` | Estrada de terra, cerca e casas baixas. |
| 1982 Lagos - Tambor que fala | `contour` | Terra vermelha, casas de zinco e baobás. |
| 1953 Nova Orleans - Rio que treme | `tuning` | Cais no fim da tarde, salgueiros e vaga-lumes. |
| 1725 Veneza - Pontes que cantam | `interval` | Calçada entre palácios. |
| 1869 Copenhague - Voo do cisne | `dynamics` | Casas de madeira e pinheiros na neve. |
| 1930 Kalamata - Passo longo, passo curto | `meter` | Aldeia branca, ciprestes e gaivotas. |
| 1960 Cairo - Escada que falta degrau | `scale` | Casas de barro e palmeiras. |
| 1935 Ubud - Metade para cada um | `hocket` | Jardim com palmeiras e morros verdes. |
