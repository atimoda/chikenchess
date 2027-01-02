# Pátio: Jogos musicais

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). As fases que usam os jogos estão em [campaign-playgrounds.md](campaign-playgrounds.md); o que acontece ao vencer, em [win-event.md](win-event.md). O Braço do violão é um jogo à parte: [fretboard.md](fretboard.md).

Código: um arquivo por jogo em `lib/pigchicken/lessons/` (regras puras), com o contrato em `types.ts`, a partida comum em `core.ts` e o relógio dos jogos de ritmo em `rhythm.ts`; rede e partidas em `lib/pigchicken/lesson-store.ts` (mensagem `share`, chave `lg`); quadro do Pátio em `components/pigchicken/lesson-play.ts`; desenho do que se move em `components/pigchicken/lessons/*-draw.ts`, ligado por `draw/lessons.ts` (WebGL, e o mesmo desenho em 2D no Clássico); o cenário parado em `lesson-art.tsx`; Editar em `lesson-fields.tsx`. Teste: `tests/pigchicken-lessons.cases.cjs` (um jogador simulado vence e perde cada jogo, com todas as opções).

Vale em todos os modos do Pátio (offline, tela dividida e online).

## A peça (`lesson`, 29/12, v2.43.0)

Um só tipo de elemento, com `params.lesson = { game, v, clear, win }`. A paleta tem o grupo **Jogos musicais**, um cartão por jogo. Cada jogo tem tamanho fixo e, solto da paleta, cai no chão. No Editar, **Jogo** troca um pelo outro no mesmo lugar e mantém os dois eventos.

| Jogo | O que ensina | O que fazer | O que o erro estraga |
| --- | --- | --- | --- |
| A roda da clave (`clave`) | As cinco batidas que organizam o ritmo cubano | Bater quando a luz passa pelas cinco lâmpadas | Um casal se irrita e sai correndo do salão |
| As quatro vozes da esquina (`chords`) | Ouvir o que falta num acorde | Chamar na janela do vizinho que completa o acorde | A janela errada bate e alguém da calçada vai embora |
| As ovelhas na pauta (`staff`) | Ler a pauta | Apertar o arame ou o vão onde mora a nota da ovelha. A flauta também responde, em qualquer oitava; nota fora da pauta (sustenido, bemol) é erro | Uma criança do coro vai embora |
| O trem dos doze compassos (`blues`) | O caminho do blues: 1, 4 e 5 | Virar a chave antes de cada compasso. Errar o último compasso conta o erro e termina a rodada | O trem perde um vagão |
| Os sons nos vidros (`timbre`) | Reconhecer os instrumentos de uma música | Abrir os vidros dos instrumentos que estão tocando | O vidro racha até o fim da rodada e um freguês vai embora |
| A carreta de duas rodas (`poly`) | Dois ritmos ao mesmo tempo | Bater nos dois tambores, um por roda | Uma tábua da cerca cai |
| O tambor que fala (`contour`) | O contorno da melodia | Escolher o ônibus pintado com o caminho da voz do tambor | O ônibus errado toca o próprio desenho e parte; um passageiro desiste |
| O rio que treme (`tuning`) | Afinar de ouvido | Segurar a vara do trombone e mover até a água parar | Uma tábua do píer cai ao soltar desafinado |
| As pontes de Veneza (`interval`) | A distância entre duas notas | Segurar para a ponte crescer e soltar na nota do outro lado | O mascarado que atravessa cai na água |
| O voo do cisne (`dynamics`) | Crescer e diminuir a força | Segurar para a música crescer e o cisne subir, soltar para descer, passando na altura dos lampiões | Passar com um lampião apagado: um patinador vai embora |
| Passo longo, passo curto (`meter`) | Compassos desiguais | Bater o pé em cada pedra onde a roda cai | O último da roda vai embora |
| A escada que falta degrau (`scale`) | Tons e meios-tons de uma escala | Escolher a altura do próximo degrau | A pedra esfarela |
| Metade para cada um (`hocket`) | Completar a parte do outro | Rebater a bola de luz quando ela chega do seu lado | Alguém da escadaria vai embora |

## A partida

1. **Espera** sem ninguém perto. Quando alguém chega, a rodada é tocada e mostrada; depois é a vez do jogador.
2. **Ajuda visual** só nas primeiras rodadas; nas outras, a resposta é de ouvido.
3. **Rodada certa:** o jogo toca o que foi montado e acende uma lâmpada no alto.
4. **Erros demais:** o cenário quebra. Depois de 1,5 s aparece **Tentar de novo**, que conserta tudo e recomeça.
5. **Vitória:** o jogo toca um final, dispara o evento **Ao vencer** (padrão: fogos e uma Chave) e fica livre para tocar. **Jogar de novo** recomeça.

Seis segundos sem ninguém perto voltam o jogo à espera. Um jogo vencido continua vencido até apertarem Jogar de novo ou o Pátio fechar. Nada é salvo. No Modo editor o jogo para e mostra tudo.

- **Ritmo** (clave, carreta, passo longo, metade para cada um): a contagem começa na primeira batida certa do jogador. Quem entra um pouco antes da hora (até a Folga de tempo) já vale. Fora da vez do jogador (enquanto se ouve e entre as rodadas) nada é erro: um toque de antes da vez que não cai numa batida é ignorado. Perder a última batida é um erro e encerra a rodada. Cada batida é julgada pela hora em que foi dada, no relógio do som, dentro da Folga de tempo.
- **Metade para cada um** com uma pessoa perto: o Pátio toca o outro lado. Com duas, cada uma fica com um.

## A linguagem comum de oito jogos (01/01/2027, v2.45.0)

`staff`, `interval`, `dynamics`, `meter`, `hocket`, `chords`, `contour` e `timbre` foram refeitos para se entenderem sem explicação, com as mesmas peças (`crowd.ts` e `turn.ts` em `components/pigchicken/lessons/`):

- **O que fazer:** em cima das lâmpadas aparece “Escute” e, na vez do jogador, uma frase curta do que fazer. Com ajuda visual ela fica; sem ajuda, some em 2 s. `meter` e `hocket` usam a contagem da clave (“Sua vez em...” e “Sua vez!”).
- **Como fazer:** na primeira rodada, se ninguém agir, uma mão branca mostra onde apertar ou segurar. Some no primeiro acerto.
- **Mão direta:** aperta-se a própria coisa (o arame, a janela, o ônibus, o vidro), nunca um botão que a representa.
- **Resposta no lugar:** verde onde acertou, vermelho onde errou.
- **Gente:** uma pessoa por erro permitido (com 0, Nunca, são 5 e ninguém sai). Entram correndo; a cada erro uma faz cara de raiva e sai correndo. Em `meter` são os dançarinos da roda; em `interval`, a fila de mascarados, e quem sai é quem atravessa.

Como cada um funciona:

- **`staff`:** uma ovelha por vez sai do curral, canta e leva o nome da nota na lã. Com ajuda, todos os lugares têm a placa do nome no mourão; depois, só o da clave. A nota é cantada de novo após cada resposta. Todas no lugar, a frase toca inteira (o Minueto em Sol, uma frase por rodada).
- **`interval`:** a cada Tempo de cada pedra a ponte ganha uma pedra, que soa a próxima nota da escala. Soltar antes ou depois é erro. Sem ajuda, a neblina esconde a distância até a resposta.
- **`dynamics`:** a música não para. Um lampião acende quando o cisne passa na altura dele; os já acesos continuam acesos na passada seguinte. Uma passada inteira em que o jogador tocou e sobrou lampião apagado é um erro. Sem ajuda, só se vê o poste: a altura foi ouvida antes.
- **`meter`:** a distância entre as pedras é a duração do passo (3, 2, 2). Sem ajuda as pedras somem e reaparecem onde ele acertou.
- **`hocket`:** a bola de luz vai de um lado ao outro com a melodia. Sem ajuda ela se apaga antes de chegar.
- **`chords`:** dez casas sobem a escala, uma nota cada (doze com sétima). O acorde é ouvido inteiro e uma ou duas vozes se calam; as outras seguem cantando. Entre uma voz e outra há sempre uma casa. A mesma nota em outra oitava também vale.
- **`contour`:** um dos ônibus tem o desenho certo e nenhum se repete. Quem já partiu não pode ser apertado.
- **`timbre`:** a música toca sem parar. As bolinhas no alto dizem quantos instrumentos tocam; o achado soa mais alto.

## A roda da clave

- **Contagem:** enquanto se ouve, “Sua vez em...” com 4, 3, 2, 1 aparece em cima das lâmpadas das rodadas, piscando a cada número. Depois, “Sua vez!” fica até a primeira batida.
- **Velocidade:** quando ela muda (Mais rápido a cada rodada, ou de volta ao começo em Tentar de novo), “BPM: 140” aparece no círculo, acima das baquetas e atrás do ponteiro, com o número correndo do valor antigo até o novo. Some em cerca de 3 s.
- **Casais:** são os **Erros até quebrar**: 10 erros, 10 casais (com 0, Nunca, são 5 e ninguém sai). Eles entram correndo durante a contagem, se seguram ao chegar no lugar e dançam. A cada erro um casal para, faz cara de raiva e sai correndo pelo lado do salão. Quando os erros são por rodada, todos voltam na rodada seguinte.
- **Lâmpadas:** na vez do jogador, as cinco batidas ficam acesas, mais fracas. Batida certa: a lâmpada dela pisca em verde forte. Batida fora de hora ou perdida: pisca em vermelho. Na vez do jogador, batida fora de hora conta como erro desde a primeira.
- **Com as [Baquetas](sticks.md) na mão**, Atirar em qualquer lugar bate a clave. **Sem elas**, é preciso clicar no círculo do meio (ou Usar).

## Tocar

- **Mouse e toque:** clicar no alvo. O clique em cima do jogo não atira nem anda. Vara, ponte e cisne: segurar e soltar.
- **Teclado e controle:** **Usar** toca o alvo mais perto, marcado com uma seta azul e a tecla. Nos jogos de dois alvos (carreta e metade para cada um), **Usar** é o da esquerda e **Golpe** o da direita. Um item, Baú ou assento ao alcance tem prioridade.
- **Câmera:** com o jogo em andamento, a vista abre até mostrar ele inteiro.

## Editar

Todos têm **Rodadas**, **Erros até quebrar** (0: nunca), **Erros somam** (no jogo inteiro ou em cada rodada), **Rodadas com ajuda visual** e os eventos **Ao completar uma rodada** e **Ao vencer**. Os que fazem uma pergunta têm **Repetir a pergunta a cada**; os de ritmo têm Velocidade, Mais rápido a cada rodada, Voltas por rodada, Voltas para ouvir antes e Folga de tempo. Os próprios de cada um:

| Jogo | Campos próprios (padrão) |
| --- | --- |
| `clave` | Clave: Son 3-2 (também 2-3, Rumba, ou Desenhada em 16 passos) |
| `chords` | Sequência (Doo-wop), Vozes que faltam (uma no começo, duas no fim), Tom (Dó), Acordes com sétima (não), Nome da nota nas janelas (não) |
| `staff` | Melodia (Minueto em Sol; ou Sorteada, com Ovelhas na primeira rodada, a mais por rodada, Onde elas ficam e Maior salto), Clave (Sol), Nome da nota na ovelha (sim), Flauta também responde (sim) |
| `blues` | Caminho dos acordes (doze compassos), Tom (Mi), Folga depois do compasso (0,25 s), Tocar o caminho inteiro antes (sim) |
| `timbre` | Quantos vidros (5), Sons tocando na primeira rodada (1) e a mais por rodada (0,5), Quais sons (bem diferentes ou parecidos), Velocidade |
| `poly` | Batidas das rodas (2 e 3; também 3 e 4, 4 e 3, 4 e 5), Rodadas com uma roda só (2), Roda que começa |
| `contour` | Ônibus para escolher (3), Notas na primeira frase (3) e a mais (1), Alturas do tambor (3), Distância entre elas (5 meios-tons), Notas que se repetem |
| `tuning` | Quão perto precisa chegar (14 centésimos de semitom), Tempo segurando (1,2 s), Tamanho da vara (4 semitons), Som |
| `interval` | Menor (2) e Maior ponte (8), Tempo de cada pedra (0,55 s), Direção, Escala (Maior), Tom (Ré) |
| `dynamics` | Lampiões no caminho (5), Desenho da força (um por rodada), Folga da altura (20%), Tempo até a força cheia (1,5 s), Tempo entre os lampiões (0,9 s) |
| `meter` | Compasso (7: longo, curto, curto; também 5, 8, 9 e 11) |
| `scale` | Escala (uma por rodada) e o caminho delas (maior, menor, hijaz, hijaz duplo), Tom (Ré), Som, Repetir o próximo degrau (sim) |
| `hocket` | Jogadores (um ou dois), Divisão das notas (uma em cada rodada, cada vez mais cheia) |

Um campo novo é uma linha em `fields` do jogo: Editar, padrão, limites, limpeza e botão de voltar ao padrão saem dela.

## Online

O dono do lobby decide a pergunta, os erros e a vitória, e conta aos outros. Quem toca ouve a própria nota na hora, e a batida dos outros vai com a hora em que eles a deram. Os erros de todos somam. Os fogos aparecem para todos e a Chave cai uma vez só. Enquanto alguém segura a vara ou a ponte, os outros só veem o resultado; o voo do cisne todos veem.

## Um jogo novo ou uma variação

- **Variação em outra cidade:** só valores diferentes em `LESSON_PHASES_LIST` de `lib/pigchicken/playground-lessons.ts`.
- **Jogo novo:** um arquivo em `lib/pigchicken/lessons/` com o contrato `LessonGame`, o id em `LESSON_IDS`, o desenho em `components/pigchicken/lessons/`, o cenário e a miniatura em `lesson-art.tsx`. O teste passa a cobri-lo sozinho.
