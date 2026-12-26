# Movimento do Pig e do Ken

Vale em todos os modos e também nas prévias do Vestiário e do editor Boneco, porque é o próprio motor que desenha. Módulo: `lib/chicken/beast-gait.ts` (poses e ciclos, só números); o motor escolhe e mistura as poses em `beastAnimate` (`engine.ts`); braços em `arm-rig.ts`. Não muda velocidade, alcance, pulo nem área de acerto.

## Pernas

- Perna de mamífero que anda na ponta da pata: coxa, canela e pé comprido, com o **joelho para a frente** e o jarrete para trás. Até 25/12/2026 os dois usavam o passo da galinha.
- **Andar, correr e andar agachado** são ciclos que correm com o chão percorrido: a pata apoiada não desliza. O calcanhar sai primeiro, a pata dobra atrás, passa sob o corpo e pousa pela ponta. Na corrida há um instante sem nenhuma pata no chão.
- **Velocidade:** devagar o passo encurta; com pressa ele fica mais comprido e a pata fica menos tempo no chão, em vez de as pernas girarem cada vez mais rápido (`beastStep`).
- **Ken:** passos longos e leves, corpo inclinado na corrida, rabo que acompanha o quadril com atraso. **Pig:** passos curtos, com a barriga balançando de um lado para o outro.

## Braços e corpo

- Com as mãos vazias, os braços balançam ao contrário das pernas. A mão que segura um item, dá um golpe ou carrega o golpe forte vai para o lugar dela, como antes, e a outra continua no movimento.
- **Parado:** respiração leve e rabo abanando. **Chocar:** Pig em Guarda, com os antebraços na frente; Ken na Espreita, baixo e inclinado.
- **Pulo:** joelho da frente sobe na subida, pernas recolhidas no alto, pernas buscando o chão na descida. **Planagem do Ken:** pernas soltas, com o rabo girando. **Queda rápida:** braços para cima.
- **Pouso:** os joelhos dobram e o corpo desce antes do movimento seguinte (0,24 s). **Freada:** ao parar depois de correr, o corpo joga para trás na perna da frente e volta (0,32 s).
- **Golpes:** o peso do corpo vai junto com a Correntada e a Rabada, com um passo; carregando o golpe forte, ele recua.
- Agarrado na parede, sentado, no ataque de esgrima a fundo, segurado pelo ponteiro e na preparação do super pulo valem as poses antigas do motor.

## Painel Personagem

As colunas Pig e Ken continuam valendo: intervalo entre passos (comprimento do passo), balanço, gingado e inclinação da corrida multiplicam os números deste módulo; as profundidades de agachar e chocar são as do painel. As opções do passo da galinha (dobra da perna, coxa, cabeça que fica para trás) não têm efeito nos dois.

## Todos os bonecos

- **Reação ao dano:** quem leva dano dobra o corpo e a cabeça para longe do golpe e volta em 0,3 s, mais forte conforme a parte da vida perdida (`flinch` no motor). Vale para galinha, Pig, Ken, humanos e filhotes.
- Humanos: ver [humanoid.md](humanoid.md).
