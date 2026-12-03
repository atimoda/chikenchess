# Pátio: Beija-flor-dourado e almas caçadoras

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). As almas em geral ficam em [souls.md](souls.md), as Gaiolas em [cages.md](cages.md), o catálogo em [soul-library.md](soul-library.md), o Baú em [chests.md](chests.md) e o Modo editor em [editor.md](editor.md).

Código: regras puras (parâmetros da flor e a IA do pássaro solto) em `lib/pigchicken/gold-bird.ts`; quem voa os pássaros e a rede em `lib/pigchicken/gold-bird-store.ts` (online pela mensagem `share`, chave `gb`, em `lib/pigchicken/net-world-sync.ts`); o quadro do Pátio em `components/pigchicken/gold-bird-play.ts`; o desenho em `components/pigchicken/draw/gold-bird.ts`; o Editar em `components/pigchicken/gold-bird-fields.tsx`. A alma (`species: 'gold'`, `worth`, `act`) em `lib/pigchicken/souls.ts`; a caça (“Caçar almas”) em `lib/pigchicken/soul-acts.ts` (opções e números) e em `lib/pigchicken/combat.ts` (`soulHunts`, `huntPrey`, `huntCatch`, `setWild`). Teste: `tests/pigchicken-gold-bird.cases.cjs`.

Vale em todos os modos do Pátio (offline, tela dividida e online).

## O elemento: a flor (03/12, v2.23.0)

- Elemento `goldbird` (“Beija-flor-dourado”) do grupo **Almas** da paleta do Modo editor, de tamanho fixo 70 × 110: uma flor dourada. Solto da paleta, cai no chão. Não tem colisão.
- Cada flor tem o seu pássaro: ele nasce sobre a flor quando o Pátio abre. Uma flor tirada do layout leva o pássaro junto. A flor aparece apagada enquanto o pássaro dela está capturado.
- Todos os números são da flor (`params.goldBird`, `normalizeGoldBird`), então cada Pátio regula o seu. O Editar tem duas partes.

**Solto no Pátio**

| Campo | Faixa | Padrão | O que faz |
| --- | --- | --- | --- |
| Velocidade de passeio | 60 a 800 | 260 | px/s de um ponto a outro enquanto ninguém o incomoda |
| Velocidade de fuga | 200 a 2000 | 900 | px/s fugindo (a galinha corre a cerca de 510) |
| Distância de alerta | 80 a 1200 | 420 | um player mais perto do que isso o assusta |
| Tempo de reação | 0 a 1 s | 0,12 | quanto demora para notar o player dentro do alerta |
| Pausa pairando | 0,2 a 6 s | 1,2 | quanto paira em cada ponto (0,6 a 1,4 vezes isso) |
| Raio de passeio | 0 a 6000 | 0 | até onde se afasta da flor; 0 mostra “Pátio inteiro” |
| Fôlego | 0 a 30 s | 6 | quanto aguenta fugindo antes de cansar; 0 mostra “Nunca cansa” |
| Descanso | 0,2 a 10 s | 1,5 | quanto fica cansado |
| Altura mínima | 40 a 600 | 140 | altura que mantém acima do chão |
| Nasce de novo após | 0 a 600 s | 0 | depois de capturado, quando outro nasce na flor; 0 mostra “Não nasce de novo” (só quando o Pátio abrir de novo) |

**Capturado**

| Campo | Faixa | Padrão | O que faz |
| --- | --- | --- | --- |
| Vale por (almas) | 1 a 99 | 25 | quantas almas ele conta nas gaiolas (Merecimento) |
| O que caça | 5 opções | Captura almas livres | ver “Caçar almas” |
| Velocidade da caça | 100 a 1500 | 700 | px/s até a presa |
| Intervalo entre capturas | 1 a 30 s | 4 | espera entre uma captura e a próxima |
| Alcance da caça | 50 a 2000 | 700 | até onde enxerga uma presa, contado de onde ele está |

## Solto: o fujão (03/12, v2.23.0)

`goldBirdStep`, um quadro por vez. Estados: pairando, indo a um ponto, fugindo, cansado.

- **Passeio:** paira num ponto, escolhe o próximo (`goldWanderSpot`: o melhor de 6 sorteios, longe de onde está e dos players; com Raio 0, um em cada quatro sorteios é em qualquer lugar do Pátio) e vai até lá na Velocidade de passeio.
- **Gatilho da fuga:** um player (deste navegador ou, online, de outro) dentro da Distância de alerta por pelo menos o Tempo de reação. Um Passaguá sem Gaiola que passa por ele o faz fugir na hora, sem esperar a reação (`scareGoldBird`).
- **Fuga:** escolhe o ponto de fuga (`goldEscapeSpot`: o melhor de 14 sorteios, a maioria no sentido oposto ao player mais próximo e alguns em qualquer direção, para um canto não virar armadilha; perde pontos o caminho que passa a menos de 45% do alerta de qualquer player) e voa na Velocidade de fuga. Com um player na frente, a menos de metade do alerta, escolhe outra saída. Chegando com alguém ainda perto, foge de novo; sem ninguém, paira por metade da pausa normal.
- **Fôlego:** fugindo, o fôlego desce; fora da fuga, volta. Zerado (e Fôlego maior que 0), ele fica **cansado** pelo tempo de Descanso: quase parado, sem fugir de ninguém. É a hora de pegá-lo. Descansado, com alguém ao lado, foge na hora.
- **Limites:** nunca sai da caixa do Pátio nem desce a menos de 40 px do chão; os pontos que escolhe respeitam a Altura mínima e o Raio de passeio.
- **Captura:** só o Passaguá, com lugar numa Gaiola, como os pintinhos (`Catchable` do combate, raio 22). Vira uma alma `gold` na gaiola de quem pegou e entra na biblioteca. Sem lugar, as gaiolas negam e ele fica.
- **Desenho:** brilho dourado, rastro de faíscas na fuga, mais apagado quando cansado.

## Capturado: a alma (03/12, v2.23.0)

- Espécie `gold`, entrada única “Beija-flor-dourado” do catálogo (lendária, classe de voo **Beija-flor**: perto do dono, rápida, sem explorar nem fugir de outros players). Não tem família, nota nem arma, como o pintinho.
- **Vale por:** a alma guarda `worth` (o “Vale por” da flor dela). O Merecimento dos Baús soma o valor de cada alma (`cageWorth`); na gaiola ela ocupa um lugar só.
- **O que faz solta da gaiola:** “Caçar almas”, com as opções da flor dela (`soul.act`, que vale por cima da ficha do catálogo).

## Caçar almas (03/12, v2.23.0)

Ajuda nova das almas (`help: 'hunt'`), escolhida na ficha de qualquer alma pelo editor de fichas (admin) e, no Beija-flor-dourado, pelos campos da flor. Almas livres são os pássaros soltos no Pátio (aliens convertidos e pássaros mortos-vivos); almas capturadas são as dos outros players, voando com eles ou nas gaiolas deles. Rival, por enquanto, é qualquer outro player.

| O que caça (`hunt`) | Presas, na ordem |
| --- | --- |
| Captura almas livres | pássaros soltos |
| Captura almas capturadas | almas dos outros players |
| Liberta almas capturadas (não captura) | almas dos outros players, que voltam a ser pássaros soltos |
| Captura almas capturadas, depois as livres | as dos outros players; sem nenhuma à vista, os pássaros soltos |
| Captura almas livres, depois as capturadas | os pássaros soltos; sem nenhum à vista, as dos outros players |

- **Gatilho:** o relógio da alma (Intervalo, `every`) chegou e há uma presa do tipo dela a até o Alcance (`range`), medido da própria alma. Escolhe a mais próxima que nenhuma outra caçadora esteja perseguindo.
- **Lugar na gaiola:** para capturar, o dono precisa ter lugar numa Gaiola (contam as almas a caminho, as pedidas a outro navegador e as presas das outras caçadoras dele). Sem lugar, ela não sai. Libertar não precisa de lugar.
- **Voo:** vai em linha reta até a presa na Velocidade da caça (`huntSpeed`), deixando um rastro da cor dela. Chega a 30 px. Desiste depois de 8 s, se a presa sumir ou se alguém pegar antes; o Callback também a interrompe.
- **Efeito, capturando:** a presa some numa nuvenzinha e voa para a Gaiola do dono da caçadora (abdução normal). Pássaro solto conta como alma nova na biblioteca; alma que já era de alguém não. De uma gaiola, sai a última alma da gaiola da frente que tiver alguma (a gaiola pisca vermelho).
- **Efeito, libertando:** a alma sai do rival e vira um pássaro solto do tipo dela, que se comporta como os pássaros recém-convertidos (circula, pousa ou vai embora). Pintinhos e Beija-flores-dourados não são libertados.
- **Intervalo:** conta a partir da captura (ou da desistência).
- As almas do próprio dono nunca são presa.

## No Pátio online

- **Quem voa os pássaros soltos:** offline, este navegador; online, o dono do lobby, que manda a posição de cada um cerca de 10 vezes por segundo (`gb` na mensagem `share`). Os outros mostram espelhos que deslizam até lá. Sem servidor que repasse `share`, cada navegador voa os seus.
- **Captura por outro navegador:** o Passaguá sobre um espelho pede o pássaro ao dono do lobby, como um pintinho de outro navegador (`take`/`give`, tipo `c`); o primeiro pedido leva. O espelho some por 1,5 s enquanto a resposta não vem. A alma viaja com o “Vale por” e as opções de caça.
- **Troca de dono do lobby:** o novo dono continua de onde os espelhos estavam; flor sem espelho conta como capturada e segue o “Nasce de novo após”.
- **Caça:** almas voando com players de outro navegador são pedidas a ele (tipo `s`, como o Passaguá). Almas nas gaiolas de uma galinha de outro navegador são pedidas com o tipo novo `g` (identificado pelo navegador e pelo lugar da galinha); a caçadora só vai até galinhas cujos contadores de gaiola mostram almas. Libertando, o pedido leva `r: 1`: o navegador do rival solta o pássaro lá e nada volta. Sem servidor que repasse os pedidos, a caçadora só caça o que é deste navegador.
- Os pássaros soltos (aliens convertidos) são de cada navegador, então a caça de almas livres vale para os que este navegador mostra; os mortos-vivos do dono do lobby são pedidos a ele (tipo `f`).

## Na partida do Pátio (03/12, v2.23.0)

- **Times:** com uma partida de times no Pátio ([soul-match.md](soul-match.md)), “rival” é só quem é de outro time: a caçadora não rouba nem liberta as almas de colegas de time (salvo com “Dano entre colegas de time” ligado no Gerenciador). Sem partida, ou em Cada um por si, todo outro player é rival, como antes.
- **Pontos:** depositado num Ninho de almas, o Beija-flor-dourado vale os pontos do “Vale por” dele e, com “Beija-flor-dourado depositado encerra a partida” ligado no Gerenciador, termina a partida.

## Ainda não implementado

- Gaviões e águias com a mesma configuração de caça.
