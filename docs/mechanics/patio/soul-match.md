# Pátio: Partida (Gerenciador de partida, times, Ninho de almas e lobbies prontos)

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). As almas ficam em [souls.md](souls.md), as Gaiolas em [cages.md](cages.md), o Beija-flor-dourado e a caça em [gold-bird.md](gold-bird.md), os Portais de nascimento em [spawn-portals.md](spawn-portals.md), o Dano entre jogadores em [pvp.md](pvp.md) e o Modo editor em [editor.md](editor.md).

Código: regras puras em `lib/pigchicken/soul-match.ts`; a partida aberta, quem decide e a rede em `lib/pigchicken/soul-match-store.ts` (online pela mensagem `share`, chave `sm`, em `lib/pigchicken/net-world-sync.ts`); o quadro do Pátio em `components/pigchicken/soul-match-play.ts`; o desenho e o placar em `components/pigchicken/draw/soul-match.ts`; o Editar e as miniaturas em `components/pigchicken/soul-match-fields.tsx`; os lobbies e as bases prontos em `lib/pigchicken/match-kits.ts`; os portais de time em `lib/pigchicken/spawn-portals.ts` e `components/chicken/chicken-patio.tsx`; colegas de time em `lib/pigchicken/combat.ts` (`setAllies`). Testes: `tests/pigchicken-soul-match.cases.cjs`, `tests/pigchicken-match-kits.cases.cjs`, e os casos de colegas e de depósito em `tests/pigchicken-pvp.cases.cjs` e `tests/pigchicken-cages.cases.cjs`.

Vale em todos os modos do Pátio (offline, tela dividida e online) e em qualquer Pátio: tudo é elemento do Modo editor, e um Pátio sem Gerenciador de partida se comporta como antes.

## Os elementos (03/12, v2.23.0)

Grupo **Partida** da paleta. Todos têm tamanho fixo, não colidem, caem no chão ao serem soltos da paleta e têm Editar.

- **Gerenciador de partida** (`matchmanager`, 90 × 210): um totem com mostrador. É ele que liga a partida no Pátio e guarda todas as regras (`params.match`). Um Pátio tem uma partida só: vale o primeiro Gerenciador do layout; os outros aparecem apagados, só no Modo editor. O mostrador mostra “1/2” (jogadores com time / necessários) na espera, o número da contagem, o tempo que falta (ou o tempo corrido, sem limite) e, com times, os pontos de cada time no poste.
- **Botão de partida** (`matchbutton`, 70 × 90): Editar tem “Ação” (Iniciar, Encerrar, Iniciar e encerrar). Fica verde quando Usar começa algo e vermelho quando encerra ou cancela; apagado, Usar não faz nada (e Pegar funciona normalmente ali).
- **Placa de time** (`teamsign`, 80 × 150): Editar tem “Time” (Azul, Vermelho, Verde, Amarelo). Mostra quantos jogadores o time tem. Usar nela entra no time, quando os times são escolhidos.
- **Ninho de almas** (`soulnest`, 170 × 120): Editar tem “Time” (um dos quatro ou “De qualquer um”). Mostra a bandeira do time e os pontos dele.
- **Portal de nascimento com Time** (o elemento que já existia): com um Gerenciador no Pátio, o Editar do portal ganha “Time” (“Sem time” ou um dos quatro). O Portal de entrada é sempre sem time.

O alcance do Usar nesses elementos: 30 unidades para os lados, 60 acima e 70 abaixo do pé do elemento (um botão numa prateleira continua ao alcance de quem está no chão). A dica aparece embaixo do elemento com a tecla de Pegar/Usar do jogador.

## As regras do Gerenciador

O Editar do Gerenciador mostra só o que se aplica ao que está escolhido. Dois cliques numa barra voltam ao padrão.

| Seção | Regra | Padrão | Faixa ou opções |
| --- | --- | --- | --- |
| Times | Formato da partida | Times | Times, Cada um por si |
| Times | Número de times | 2 | 2 a 4 |
| Times | Como os times são escolhidos | Sorteio equilibrado | Cada jogador escolhe (Placas), Pelo portal de nascimento, Sorteio equilibrado |
| Times | Manter times equilibrados (escolha e portal) | ligado | um time não aceita quem o deixaria 2 acima do menor |
| Times | Trocar de time com a partida valendo (escolha) | desligado | |
| Times | Manter os times na próxima partida | ligado | desligado, todos ficam sem time depois do resultado |
| Início | Começa | Por botão | Sozinha, Por botão |
| Início | Jogadores com time necessários | 2 | 1 a 16 |
| Início | Só o dono do lobby usa o botão (por botão) | desligado | offline, qualquer jogador conta como dono |
| Início | Contagem regressiva | 3 s | 0 a 10 s |
| Início | Levar cada um ao portal do seu time | ligado | |
| Início | Gaiolas começam vazias | ligado | |
| Pontos e fim | Duração | 5:00 | sem tempo a 30:00, de 30 em 30 s |
| Pontos e fim | Meta de pontos | sem meta | até 500, de 5 em 5 |
| Pontos e fim | Tempo para depositar cada alma | 0,2 s | 0,05 a 2 s |
| Pontos e fim | Morte súbita no empate (com duração) | desligado | |
| Pontos e fim | Beija-flor-dourado depositado encerra a partida | desligado | |
| Depois do fim | Tempo do resultado | 10 s | 3 a 60 s |
| Depois do fim | Levar todos de volta ao portal sem time | desligado | |
| Jogadores | Quem chega com a partida valendo | Entra na partida | Entra na partida, Espera a próxima |
| Jogadores | Dano entre jogadores | Segue o Pátio | Segue o Pátio, Só com a partida valendo |
| Jogadores | Dano entre colegas de time (times) | desligado | |
| Aparência | Mostrar o totem no jogo | ligado | desligado, só aparece no Modo editor |

O botão **Reiniciar partida** do Editar volta a partida para a espera com o placar zerado (os times ficam), para testar de novo.

Mudar uma regra com a partida na espera vale na hora. Uma partida que já começou (contagem, valendo ou resultado) segue com as regras com que começou.

- **Piks para quem vence (10/12, v2.27.0):** regra `winPiks` (0 a 2.000 em passos de 50, padrão 300), no grupo “Depois do fim”. No fim da partida, cada player do time vencedor recebe o valor direto no saco; em cada um por si, só quem venceu. Empate não paga. Cada navegador paga os seus players ([piks.md](piks.md)).

## As fases

Espera → Contagem → Valendo → Resultado → Espera.

- **Espera.** Quem está no Pátio é conhecido pela partida; quem tem time conta para “necessários”. *Começa sozinha*: a partida começa assim que há jogadores com time suficientes. *Por botão*: com jogadores suficientes, Usar num Botão de partida que inicia (“Começar a partida”).
- **Contagem.** O número grande no meio da tela e no mostrador. Quem chega durante a contagem joga. Por botão, Usar num Botão de partida cancela (“Cancelar a contagem”); sozinha, a contagem é cancelada se faltar jogador. Com contagem 0 a partida vai direto a Valendo.
- **Ao começar** (o momento em que a contagem inicia): o placar zera, todos os que estão no Pátio sem time ganham um (o menor; em Cada um por si todos jogam); com “Gaiolas começam vazias”, as Gaiolas de quem tem time perdem as almas; com “Levar cada um ao portal do seu time”, cada jogador com time é levado a um Portal de nascimento do time dele (sorteado pelas chances desses portais). Em Cada um por si, a um portal de qualquer time. Sem portal do time, o jogador fica onde está.
- **Valendo.** “Valendo!” sobre cada jogador. O relógio corre; com duração, conta para trás e pisca em vermelho nos últimos 10 s.
  - *Depositar*: parado num Ninho do próprio time (ou num Ninho “De qualquer um”; em Cada um por si, em qualquer Ninho), uma alma sai das Gaiolas do jogador a cada “Tempo para depositar cada alma”, a última capturada primeiro, e vira pontos do time dele: 1 por alma, e o que o Beija-flor-dourado vale (ver [gold-bird.md](gold-bird.md)). Aparece “+N” no Ninho. Só capturar não pontua.
  - *Fim*: o tempo acaba (vence quem tem mais pontos; igual, empate); um time (ou, em Cada um por si, um jogador) chega à Meta de pontos; com a opção ligada, um Beija-flor-dourado é depositado (os pontos dele entram antes); ou Usar num Botão de partida que encerra (“Encerrar a partida”: vence quem está na frente).
  - *Morte súbita*: com a opção ligada e empate no fim do tempo, a partida continua sem relógio (“Morte súbita”) e o próximo depósito que desempata encerra.
  - *Quem chega com a partida valendo*: “Entra na partida” dá um time na hora (sorteio e Cada um por si), deixa escolher uma Placa (escolha) ou nascer num portal de time (portal); “Espera a próxima” deixa sem time até o resultado passar. Quem ganha um time (ou troca) com a partida valendo também é levado ao portal do time, se a regra estiver ligada.
- **Resultado.** “Time Azul venceu!”, “Empate!” e, em Cada um por si, “Vitória!” para quem venceu e “Fim da partida” para os outros; o placar fica na tela pelo Tempo do resultado. Usar num Botão de partida fecha antes (“Fechar o resultado”). Depois: com “Levar todos de volta ao portal sem time”, cada jogador vai para o Portal de entrada ou um Portal de nascimento sem time; sem “Manter os times”, todos ficam sem time.

## Times

- **Cada jogador escolhe**: Usar numa Placa de time (“Entrar no time Azul”). Com times equilibrados, a Placa de um time que ficaria 2 acima do menor não aceita. Com a partida valendo, só entra quem não tem time (e a regra de quem chega deixa) ou quem pode trocar.
- **Pelo portal de nascimento**: quem nasce num Portal de nascimento com Time é desse time. Ao abrir o Pátio, o sorteio do nascimento usa só os portais dos times com vaga (com times equilibrados, os menores); sem nenhum, os portais sem time.
- **Sorteio equilibrado**: quem não tem time recebe o menor (empate: sorteio), na espera e ao começar.
- **Cada um por si**: sem times; o placar mostra os três jogadores com mais pontos.
- Sobre cada galinha com time aparece a flâmula da cor do time (não em Cada um por si).
- **Colegas de time**: com o Dano entre jogadores valendo, tiros, golpes, arremessos, bastões e gancho de um colega não machucam, salvo com “Dano entre colegas de time” ligado. As almas caçadoras não roubam nem libertam as almas de colegas ([gold-bird.md](gold-bird.md)). Explosões continuam acertando todos.
- **Dano entre jogadores**: “Segue o Pátio” usa a chave das Configurações do Pátio; “Só com a partida valendo” liga o dano só na fase Valendo, qualquer que seja a chave.

## Onde se nasce

- **Sem Gerenciador**: como sempre ([spawn-portals.md](spawn-portals.md)).
- **Com Gerenciador**: quem chega nasce num portal sem time (o Portal de entrada e os Portais de nascimento sem time, pelas chances deles); esses portais são o lobby. Com times pelo portal, nasce num portal de um dos times com vaga. Sem portal que sirva, vale qualquer um.

## Placar na tela

No topo do palco, embaixo do cabeçalho: na espera, “1/2” enquanto faltam jogadores; depois o relógio e um quadro por time com os pontos (“12/30” com meta), ou os três melhores em Cada um por si. O vencedor ganha a borda dourada no resultado.

## Lobbies e bases prontos (03/12, v2.23.0)

Grupo **Lobbies e bases prontos** da paleta: cada cartão põe vários elementos de uma vez, já nos lugares e com as regras certas. Um arraste é um passo do desfazer. Enquanto se arrasta aparece o contorno do tamanho real; solto a até 160 unidades de um piso, o conjunto assenta nele; mais alto, fica onde foi solto (um lobby tem o próprio piso, então pode flutuar).

- **Lobby**: uma sala fechada de Paredes de pedra duras (piso, teto e duas paredes de 40 de espessura, 460 de altura por dentro) com, lado a lado: um Portal de nascimento sem time, o Gerenciador com as regras do tipo de jogo, o Botão de partida (quando começa por botão) e uma Placa por time (quando os times são escolhidos). Ao soltar um lobby, o portal dele fica com toda a chance de nascimento dos portais sem time (o Portal de entrada e os outros sem time vão a 0%; os portais de time não mudam): quem chega nasce dentro do lobby. Todos os lobbies levam cada um ao portal do time ao começar e trazem todos de volta depois do resultado.
- **Base do time** (Azul, Vermelho, Verde, Amarelo): o Portal de nascimento do time, o Ninho de almas dele e um Suporte com uma Gaiola (volta 5 s depois de pega). É o que cada time precisa na arena; em Cada um por si, as bases de qualquer cor servem a todos.

| Lobby | Times | Começa | Fim | Outras regras |
| --- | --- | --- | --- | --- |
| Caça às Almas | 2, escolhidos nas Placas, troca liberada | botão, 2 jogadores, contagem 5 s | 5 min, morte súbita | dano só com a partida valendo |
| Corrida de almas | 2, sorteados | botão, 2 jogadores, contagem 5 s | sem tempo, meta 30 | dano só com a partida valendo |
| Beija-flor-dourado | 2, escolhidos nas Placas, troca liberada | botão, 2 jogadores, contagem 5 s | 10 min, o dourado depositado encerra, morte súbita | dano só com a partida valendo |
| Quatro times | 4, escolhidos nas Placas, troca liberada | botão, 2 jogadores, contagem 5 s | 5 min, morte súbita | dano só com a partida valendo |
| Cada um por si | sem times | botão, 2 jogadores, contagem 5 s | 3 min | dano só com a partida valendo |
| Partida rápida | 2, sorteados | sozinha com 2 jogadores, contagem 10 s | 3 min, resultado 8 s | recomeça sozinha depois do resultado |
| Contra o relógio | sem times | botão, 1 jogador | 2 min, resultado 8 s | dano segue o Pátio |

Um lobby sozinho não tem para onde levar os jogadores: é preciso pelo menos uma Base (ou um Portal de nascimento com Time e um Ninho) em algum lugar do Pátio.

Um Pátio de exemplo já montado com um lobby e duas bases, a Avenida das Almas, está em [avenida.md](avenida.md).

## Online

- Quem decide a partida é o dono do lobby (offline, o próprio navegador). Os outros navegadores pedem (quem está aqui, Usar num botão, escolher time, time do portal, depósito, reiniciar) e mostram o que o dono manda: fase, tempo, regras da partida, pontos, times, quanto cada um depositou e quem venceu. Entre duas mensagens o relógio de quem assiste segue sozinho.
- O dono envia o estado quando a fase, os times ou os pontos mudam, e uma vez por segundo com a partida em andamento. Quem sai do lobby sai do time (os pontos que depositou ficam com o time).
- Trocando o dono, o novo continua a partida do ponto em que estava.
- Cada navegador esvazia as Gaiolas e leva aos portais os próprios jogadores, e decide os acertos neles (colegas incluídos).

## Ainda não implementado

- Mover ou apagar um lobby inteiro de uma vez (hoje cada elemento do conjunto é movido sozinho; Ctrl+Z desfaz o arraste todo).
- Reviver ou voltar à base durante a partida (a galinha vira Kid como em qualquer Pátio).
- Outros jeitos de pontuar além de depositar almas (por exemplo, pontos por acerto ou por zona).
