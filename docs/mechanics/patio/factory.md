# Pátio: Fábrica de mostarda e a linha

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). A fase que usa isto está em [campaign-playgrounds.md](campaign-playgrounds.md); a Casa de ópera, em que ela se baseia, em [opera.md](opera.md); zumbis em [enemies.md](enemies.md); o Synth de mão em [hand-synth.md](hand-synth.md).

Código: `lib/pigchicken/factory.ts` (tudo que acontece, sem desenho nem som), `factory-building.ts` (medidas, esteiras, máquinas, elevador), `factory-score.ts` (a música, uma voz por máquina), `components/pigchicken/factory-play.ts` (relógio, zumbis, sons, colisores que se movem, Piks e câmera), `components/pigchicken/factory-art.tsx` (o que fica parado e as luzes do prédio), `components/pigchicken/draw/factory.ts` (o que se move), `components/pigchicken/draw/factory-machines.ts` (as máquinas, os canos e a roda), `components/pigchicken/draw/factory-pig.ts` (Pig, a lata e as paradas), `components/pigchicken/draw/brush.ts` (o pincel que serve ao WebGL e ao 2D), `components/pigchicken/zombie-rules.ts` (Ópera e Fábrica dividem as regras de zumbi do combate). Testes: `tests/pigchicken-factory.cases.cjs`.

**Desenho:** o prédio cortado (tijolo, janelas, telhado de serra com os vidros acesos, letreiro “SENFFABRIK”, o nome na língua do jogador e o retrato do porco em néon) é SVG parado. O telhado e o letreiro passam 380 px do topo da caixa (`FACTORY_ROOF`) e não são sólidos. As luzes (`FactoryGlow`) ficam fora da sombra da hora, como as dos postes. Tudo que se move é escrito uma vez só com o `Brush` e sai em WebGL, ou em 2D no modo Clássico, com as mesmas imagens.

## O elemento

- **Fábrica de mostarda** (Modo editor → Cenário), 2900 × 1120, tamanho fixo. Três esteiras uma sobre a outra, oito máquinas, Pig na esteira de cima a caminho da prensa e uma cabine no alto. Itens que caem numa esteira ficam na altura dela.
- **Ajustes:** Tempo até a prensa com nenhuma máquina no tempo (40 a 600 s, padrão 130), Força das esteiras (0 a 300 px/s, padrão 110), Máximo de zumbis (0 a 16, padrão 8), Piks no final (0 a 100.000, padrão 1500).
- **Relógio:** tudo segue o tempo da zona de som em que o player está. Quem toca no tempo da zona (inclusive o arpejador) está no tempo da linha. A música foi escrita para 118 BPM em Mi dórico.

## A linha

1. **Começa** quando alguém em pé dentro da fábrica segura um instrumento. Um pintinho ou alguém sem instrumento não começa.
2. **Prensa:** no fim da esteira de cima. Enquanto essa esteira vai para a prensa (também antes de a linha começar), a cada compasso um repolho cai na frente de Pig, rola até ela, é esmagado no tempo 1 e sai em lata pela calha. Ela para, erguida, quando a esteira de Pig para ou volta, e espera tremendo quando ele está perto (86% do caminho). Player debaixo dela perde 60 de vida e fica achatado, sem poder agir, por 1,1 s (`engine.flatten`). Zumbi é esmagado e sai em lata pela calha (não conta como pessoa acordada).
3. **Sala de onde tudo sai** (`FACTORY_ROOM`): uma caixa na ponta esquerda das duas esteiras de cima, com uma porta de tiras para cada uma, desenhada na frente de quem está dentro (`drawFactoryRooms`). Pig sai dela nos primeiros 2,4 s da linha; os zumbis, a partida inteira. Pig grita “Socorro!” ao sair, aos 45% e aos 72% do caminho, e debaixo da prensa.
   **O que se vê:** as setas da esteira de Pig mostram para onde ela vai (vermelhas para a prensa, amarelas de volta, cinza parada). Cada máquina no tempo manda mostarda por um cano até a roda que move essa esteira, e a roda ganha uma fatia amarela por máquina. Pig se assusta a caminho da prensa e sorri na volta. Os quatro lugares de nota da máquina se enchem a cada acerto. Só tem cor o que está no tempo ou importa agora; o resto é cinza.
   **As paradas:** cinco braços no teto, um em cada ponto em que Pig ganha uma coisa (guardanapo, mostarda, salsinha, laço, rótulo). O braço desce quando ele chega, deixa a coisa nele e sobe vazio; na volta desce de novo e a tira. São só desenho: seguem a posição de Pig e não mudam a linha. A sexta coisa é a tampa, a própria prensa.
4. **Esteiras:** puxam na primeira metade de cada tempo e descansam na outra. A de baixo puxa para a esquerda, a do meio para a direita, contra o caminho de quem sobe; a de cima anda junto com Pig. Carregam qualquer player que esteja em cima (`engine.carry`); no ar elas não puxam.
5. **Máquinas:** cada uma abre a boca (uma escotilha de duas portas) só nos seus tempos do compasso. Nota de instrumento que entra na boca aberta acerta um dente (uma nota por abertura); quatro dentes põem a máquina no tempo: ela acende, toca a voz dela e passa a ajudar. Nota fora do tempo é cuspida, e a boca fica fechada na abertura seguinte. Nota que chega quase no tempo (até 0,12 s) só bate e volta. Tiro de arma não afina nada. Fora do tempo, a máquina toca sozinha o primeiro som da voz a cada abertura.
6. **Embalo:** dois compassos (8 tempos) sem parar de se mexer fazem cada nota valer dois dentes. Ficar parado 0,45 s zera; ser levado pela esteira conta como parado.
7. **Cabo de guerra:** com menos de quatro máquinas no tempo, Pig vai para a prensa (mais devagar a cada uma); com quatro, para; com mais, volta. No caminho ganha guardanapo, mostarda, salsinha, laço e rótulo, e perde tudo na ordem inversa quando volta.
8. **Vence** com as oito ao mesmo tempo: a linha anda para trás, a música inteira toca por oito compassos, Pig volta ao começo, os zumbis viram gente e dançam. Depois aparecem o placar (máquinas, pessoas acordadas, mais tempo sem parar, até onde Pig foi vestido, tiros) e os Piks.
9. **Perde** só quando Pig chega à prensa: ela sobe um pouco, desce, segura, e dela sai uma lata com a cara dele, que rola de volta para a sala; a linha recomeça. Virar pintinho não perde a linha: Pig continua andando enquanto a pessoa [recolhe as notas](grow-notes.md) para voltar. Ninguém dentro por 6 s apaga a linha.
10. **Elevador** (à direita, entre a esteira de baixo e a do meio): leva quem pisa nele à outra esteira, uma viagem por vez (para outra, é preciso descer e subir de novo). Vazio, vem até quem espera perto dele na outra ponta. 180 px/s; com a bomba no tempo, 440 px/s.

| Máquina | Esteira | Abre nos tempos | Voz | No tempo, ela |
| --- | --- | --- | --- | --- |
| Carimbo | baixo | 2 e 4 | caixa | achata por 1,4 s os zumbis debaixo dela |
| Rolos | baixo | 1, 2½ e 4 | baixo | faz a esteira de baixo empurrar para a frente |
| Bomba do elevador | baixo | 1 e 3 | bumbo | deixa o elevador mais de duas vezes mais rápido |
| Relógio de ponto | meio | 3 | sino metálico | abre a passarela entre a do meio e a de cima |
| Painel de lâmpadas | meio | 1, 2½ e 4 | sequência de sintetizador | acende uma luz sobre a máquina que um zumbi vai desligar |
| Válvula de vapor | meio | 1½ e 3½ | chimbal | solta um jato a cada dois tempos, que leva à esteira de cima |
| Compressor | cima | 1 | órgão | solta mostarda nas esteiras, que deixa os zumbis a 45% do passo |
| Apito | cima | 4½ | flauta | só a voz, por enquanto |

- **Zumbis:** saem da sala pela porta da esteira do meio ou da de cima, no máximo 2 mais um por máquina no tempo; à de baixo chegam caindo da do meio. Quem divide a esteira com o player vai atrás dele; parte deles (40%) prefere as máquinas. Sem ninguém, vai à máquina no tempo mais próxima; sem nenhuma, anda até o fim da esteira. Na de cima, isso é a prensa. Ao lado da máquina, ele a morde: ela treme, desliga com um tranco e fumaça, e perde as quatro notas. As máquinas não têm alavanca.
- **Pessoas:** zumbi curado vira gente, dança sozinho em poses de robô, uma por tempo, vai até uma máquina no tempo da mesma esteira e toma conta dela. Os zumbis deixam essas máquinas por último; a pessoa mordida aguenta 5 s e, se o zumbi não for curado, volta a ser zumbi. Só depois a máquina pode ser desligada.
- **Alien:** com cinco máquinas no tempo, uma silhueta na cabine atira uma nota de defesa por compasso; com mais, duas. Elas chegam no tempo.
- **Câmera:** nos primeiros 5 s da linha, o prédio inteiro, com Pig de um lado e a prensa do outro; depois, mostra as três esteiras; na vitória e na derrota, o prédio inteiro.
- **Online:** como na Ópera, a linha roda só no navegador que controla os zumbis da sala.
