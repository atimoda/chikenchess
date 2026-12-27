# Pátio: Fábrica de mostarda e a linha

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). A fase que usa isto está em [campaign-playgrounds.md](campaign-playgrounds.md); a Casa de ópera, em que ela se baseia, em [opera.md](opera.md); zumbis em [enemies.md](enemies.md); o Synth de mão em [hand-synth.md](hand-synth.md).

Código: `lib/pigchicken/factory.ts` (tudo que acontece, sem desenho nem som), `factory-building.ts` (medidas, esteiras, máquinas, elevador), `factory-score.ts` (a música, uma voz por máquina), `components/pigchicken/factory-play.ts` (relógio, zumbis, sons, colisores que se movem, Piks e câmera), `components/pigchicken/factory-art.tsx` (o que fica parado), `components/pigchicken/draw/factory.ts` (o que se move), `components/pigchicken/zombie-rules.ts` (Ópera e Fábrica dividem as regras de zumbi do combate). Testes: `tests/pigchicken-factory.cases.cjs`.

**Estado:** a linha é jogável em blocos simples, sem arte, no Canvas 2D. O desenho definitivo entra depois, em WebGL com o 2D de reserva.

## O elemento

- **Fábrica de mostarda** (Modo editor → Cenário), 2900 × 1120, tamanho fixo. Três esteiras uma sobre a outra, oito máquinas, Pig na esteira de cima a caminho da tampa e uma cabine no alto. Itens que caem numa esteira ficam na altura dela.
- **Ajustes:** Tempo até a tampa com nenhuma máquina no tempo (40 a 600 s, padrão 130), Força das esteiras (0 a 300 px/s, padrão 110), Máximo de zumbis (0 a 16, padrão 8), Piks no final (0 a 100.000, padrão 1500).
- **Relógio:** tudo segue o tempo da zona de som em que o player está. Quem toca no tempo da zona (inclusive o arpejador) está no tempo da linha. A música foi escrita para 118 BPM em Mi dórico.

## A linha

1. **Começa** quando alguém em pé dentro da fábrica segura um instrumento. Um pintinho ou alguém sem instrumento não começa.
2. **Esteiras:** puxam na primeira metade de cada tempo e descansam na outra. A de baixo puxa para a esquerda, a do meio para a direita, contra o caminho de quem sobe; a de cima anda junto com Pig. Carregam qualquer player que esteja em cima (`engine.carry`); no ar elas não puxam.
3. **Máquinas:** cada uma abre a boca só nos seus tempos do compasso. Nota de instrumento que entra na boca aberta acerta um dente (uma nota por abertura); quatro dentes põem a máquina no tempo: ela acende, toca a voz dela e passa a ajudar. Nota fora do tempo é cuspida, e a boca fica fechada na abertura seguinte. Nota que chega quase no tempo (até 0,12 s) só bate e volta. Tiro de arma não afina nada. Fora do tempo, a máquina toca sozinha o primeiro som da voz a cada abertura.
4. **Embalo:** dois compassos (8 tempos) sem parar de se mexer fazem cada nota valer dois dentes. Ficar parado 0,45 s zera; ser levado pela esteira conta como parado.
5. **Cabo de guerra:** com menos de quatro máquinas no tempo, Pig vai para a tampa (mais devagar a cada uma); com quatro, para; com mais, volta. No caminho ganha guardanapo, mostarda, salsinha, laço e rótulo, e perde tudo na ordem inversa quando volta.
6. **Vence** com as oito ao mesmo tempo: a linha anda para trás, a música inteira toca por oito compassos, Pig volta ao começo, os zumbis viram gente e dançam. Depois aparecem o placar (máquinas, pessoas acordadas, mais tempo sem parar, até onde Pig foi vestido, tiros) e os Piks.
7. **Perde** se Pig chega à tampa ou se todos lá dentro viraram pintinho: a lata rola de volta e tudo recomeça. Ninguém dentro por 6 s apaga a linha.

| Máquina | Esteira | Abre nos tempos | Voz | No tempo, ela |
| --- | --- | --- | --- | --- |
| Carimbo | baixo | 2 e 4 | caixa | atordoa por 1,4 s os zumbis debaixo dela |
| Rolos | baixo | 1, 2½ e 4 | baixo | faz a esteira de baixo empurrar para a frente |
| Prensa | baixo | 1 e 3 | bumbo | move o elevador entre a esteira de baixo e a do meio |
| Relógio de ponto | meio | 3 | sino metálico | abre a passarela entre a do meio e a de cima |
| Painel de lâmpadas | meio | 1, 2½ e 4 | sequência de sintetizador | acende uma luz sobre a máquina que um zumbi vai desligar |
| Válvula de vapor | meio | 1½ e 3½ | chimbal | solta um jato a cada dois tempos, que leva à esteira de cima |
| Compressor | cima | 1 | órgão | deixa os zumbis a 45% do passo |
| Apito | cima | 4½ | flauta | só a voz, por enquanto |

- **Zumbis:** chegam pelo começo das esteiras, no máximo 2 mais um por máquina no tempo. Quem divide a esteira com o player vai atrás dele; parte deles (40%) prefere as alavancas. Sem ninguém, vai à alavanca de uma máquina no tempo; sem nenhuma, anda até o fim da esteira, cai na de baixo e, na última, sai pela calha. Zumbi que chega à alavanca apaga a máquina e os quatro dentes.
- **Pessoas:** zumbi curado vira gente, vai até uma máquina no tempo da mesma esteira e toma conta dela. Os zumbis deixam essas máquinas por último; a pessoa mordida aguenta 5 s e, se o zumbi não for curado, volta a ser zumbi. Só depois a máquina pode ser desligada.
- **Alien:** com cinco máquinas no tempo, uma silhueta na cabine atira uma nota de defesa por compasso; com mais, duas. Elas chegam no tempo.
- **Câmera:** com a linha andando, mostra as três esteiras; na vitória e na derrota, o prédio inteiro.
- **Online:** como na Ópera, a linha roda só no navegador que controla os zumbis da sala.
