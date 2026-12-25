# Pátio: botões encadeados e a fase Subida das Ilhas

Desde 22/12 (v2.38.0). Regras puras em `lib/pigchicken/button-chain.ts`; estado em `combat.chain`; testes em `tests/pigchicken-button-chain.cases.cjs`. Vale em qualquer Pátio, local e online.

## Trancar até outro botão

- **Ligar:** no Editar de um Botão da horda (com mais de um botão no Pátio) ou de um Baú, **Trancar até outro botão** e depois um clique no botão que ele vai esperar. Clicar de novo no mesmo solta; Esc cancela. Guardado em `needs` (id do outro botão).
- **Missão que libera** (`needsBy`):
  - *Apertar o outro botão* (padrão).
  - *Vencer a horda dele:* todos os aliens ou zumbis que ele chamou derrotados ou transformados em música. Um botão que não chama ninguém não tem o que vencer: basta apertá-lo.
  - *Rebater notas* e *Anular notas:* **Quantas notas** (`needsCount`, 1 a 50, padrão 5), contadas só depois que o outro botão foi apertado. Vale qualquer nota que vinha chegando: rebatida com um golpe, ou anulada com a Bicada, o piu do Filhote, um tiro ou uma nota que gruda nela.
- **Trancado:** o botão fica cinza com um cadeado. Um golpe nele só o faz tremer, com som de trancado: não chama nada nem gasta o limite de apertos. O Modo switch também espera. O Baú mostra o cadeado, treme ao tentar abrir e, cumprida a missão, segue o próprio **Abre com**.
- **Contador** (`components/pigchicken/draw/mission.ts`): a missão começa quando o outro botão é apertado. Daí, um arco de segmentos sobre o trancado, com VENÇA, REBATA ou ANULE e a conta (3/5) no meio. Cada parte cumprida acende um segmento com brilho, faíscas e uma nota do acorde mais aguda que a anterior; nas notas, a conta também sobe de onde a nota foi rebatida ou anulada. Acima de 24 partes o arco é contínuo.
- **Abrir:** o cadeado some com um clarão e um acorde de sinos. Continua aberto até o Pátio ser reaberto.
- **Sem saída, sem tranca:** se o outro botão foi apagado, ou se a corrente volta ao próprio botão, a tranca é ignorada. Copiar elementos ligados juntos liga as cópias entre si.
- **Limpar inimigos** não conta como vitória: é preciso apertar o botão de novo.
- **Online:** o que foi feito vale para todos no Pátio (`bc` na mensagem do mundo): cada navegador conta as suas notas e as contas se somam. Se o dono do mundo troca no meio de uma horda, essa horda não conta como vencida e o botão precisa ser apertado outra vez.

## Notas por compasso

- No Editar do botão Aliens, 0 a 8 (padrão 2, também nos botões sem o campo salvo; 0 fica salvo e nenhum atira; antes de 25/12, v2.40.0, o padrão era 0 e um 0 escolhido não era salvo): quantas notas a horda inteira atira a cada 4 batidas (`AlienHordeConfig.notes`).
- A cada vez, um alien da horda a até 1100 unidades de um player (ou a Altura da horda + 350, quando isso for maior: uma horda alta continua alcançando o chão do seu botão; `hordeNoteReach`) atira uma nota do acorde que está tocando; ela chega numa colcheia. Alien atordoado, convertido ou morto não atira.
- **Dano musical:** a nota que acerta um adulto gasta primeiro a [barra de música](music-bar.md) dele. Com a barra em zero, tira 8 de vida (de 100), sem empurrão. Sem vida ele vira Filhote, como com qualquer dano. A nota que acerta um Filhote (Player 1) não fere: enche a barra de música dele, até voltar a adulto. Só as notas de uma horda tiram vida; as das músicas e dos pássaros só gastam a barra.
- Online, cada navegador atira nos seus próprios players.

## Subida das Ilhas

Pátio de exemplo (`lib/pigchicken/example-climb.ts`): 1 cena, oito botões, um a cada 460 unidades de altura. Um botão pode ser apertado de novo depois de 15 s (5 s nos dois primeiros, para repor os alvos das missões de notas).

| Botão | Aliens | Abre com, depois de apertar o de baixo | Caminho até a ilha | Item |
| --- | --- | --- | --- | --- |
| 1 (chão) | 1 | sempre aberto | | Taco |
| 2 | 2 | rebater 3 notas | plataformas | |
| 3 | 10 | anular 5 notas | plataformas | |
| 4 | 8 | vencer a horda | fios entre postes | Pistola |
| 5 | 6 | vencer a horda | plataformas | Flauta |
| 6 | 8 | vencer a horda | fios entre torres | Arco |
| 7 | 12 | vencer a horda | fios entre postes | Guitarra |
| 8 (topo) | 20 | vencer a horda | plataformas | Fuzil e Sax |

As notas por compasso vão de 2 a 6. São três Zonas sonoras; a do topo tem gravidade da Lua. No chão há um portal para a Praça dos Portais; no topo, um Baú lendário, trancado até vencer a horda do botão 8.
