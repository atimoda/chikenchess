# Pátio: Headshot

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O dano entre players fica em [pvp.md](pvp.md); os zumbis, em [enemies.md](enemies.md).

- **Gatilho.** Um acerto num ponto cuja linha encontra a cabeça antes do resto do corpo. A cabeça é um círculo que acompanha a pose: um zumbi que se joga para morder leva a cabeça para a frente e para baixo. De frente, de costas ou de cima vale; de baixo, os pés vêm antes. A cobertura das orelhas, da crista, do chapéu e da ponta do bico não conta.
- **O que pode dar headshot.** Tiros (cada chumbo de uma escopeta conta sozinho) e tiros instantâneos, item arremessado, bastões que voltam (Martelo de Thor, Boomerang), estocadas da esgrima e a Bicada, pela direção da mira. Golpes em arco, explosões, cartas, gancho, choque e cocô nunca dão. Notas de instrumentos não machucam e também não.
- **Quem tem cabeça.**
  - *Zumbis* adultos e crianças: dano ×2.
  - *Bonecos de treino:* o alvo pintado na placa faz o papel da cabeça, dano ×2. Destruído, não tem.
  - *Players* (Chi, Pig, Ken, humanos e Kids), só com **Dano entre jogadores** ligado: dano ×1,5. A Guarda do Pig e o Kid imortal seguem valendo depois da conta.
  - *Aliens* e *mortos-vivos* não têm cabeça separada do corpo: dano normal em qualquer ponto.
- **Escudo e defesa** vêm antes: o que bloqueia ou desvia o acerto bloqueia o headshot.
- **Online.** Quem atira num zumbi do dono do lobby manda o dano normal com a marca `hs` (`NetHit`), e o dono aplica o multiplicador; um dono numa versão anterior aplica o dano normal. Entre players, cada navegador decide se o tiro que chegou pegou na cabeça do seu; quem atirou ouve o estalo e tem a micropausa pela cabeça que vê. O chapéu do zumbi viaja nos dados dele (`data.hat`), e o do player, no ato `hh` (`net-acts.ts`), repetido a cada 3 s enquanto algo estiver danificado ou fora. Versões anteriores ignoram o ato.
- **Efeitos do acerto.** Som próprio (`headshot`), número maior e rosa com “!”, e a cabeça vai no sentido do tiro e volta (players por `snapHead`, zumbis por `Target.snap`; em quem já está mordendo também). Matar um zumbi, ou zerar a vida de um player, com headshot solta um clarão e faíscas na cabeça, com um baque (`headKill`). Sai mais sangue ou pena que no corpo, sempre a partir da cabeça: ×1,6 (`HEADSHOT.more`), e ×2,4 no headshot que mata (`HEADSHOT.kill`), sobre a conta normal pela fração da vida ([enemies.md](enemies.md)). Online, os outros veem o mesmo exagero.
- **Micropausa.** Campos de cada item em **Itens → Impacto**: `headStop` (headshot, padrão 60 ms) e `hitStop` (qualquer acerto direto: tiro, nota, golpe ou arremesso, padrão 0); explosões não contam, e num headshot vale o maior dos dois. O tempo cai a 2% para os players, tiros e inimigos daquela tela; a música, os textos e as faíscas seguem. Online, os inimigos não param, para não travar a tela dos outros. Entre uma pausa e a seguinte passam pelo menos 120 ms, senão uma arma rápida viraria câmera lenta. Quem leva o tiro de outro navegador não pausa.
- **Acessórios da cabeça.** Um headshot bate primeiro no chapéu; os óculos só recebem quando não há chapéu (ou ele não conta). Cada peça gasta um tiro por projétil:

  | Peça | Tiros que aguenta | Protege do dano |
  |---|---|---|
  | Capacete de obra | 3 | 100% |
  | Chapéus, bonés e gorros, inclusive os que vêm com o cabelo dos humanos e zumbis e a cartola do Pig capitalista | 1 | 100% |
  | Óculos e monóculo | 1 | 0% |

  - *Dano visual:* até três níveis de furos e rachaduras, pela fração dos tiros gastos. O que a proteção segura sai do dano já multiplicado; com 100%, o empurrão e a cabeça para trás continuam, sem número nem sangue.
  - *Queda:* no último tiro a peça sai **contra o sentido do tiro** e para cima, num arco, com giro sorteado. No chão se espatifa, guarda parte da velocidade para arrastar e deita. Fica quebrada por 20 s, some aos poucos, cai de novo se a plataforma acabar e nunca é item, alvo ou colisão.
  - *Volta:* a do player, 30 s depois ou na hora em que troca de acessório no Vestiário (0 = só ao trocar). A do zumbi não volta, nem quando ele vira gente.
  - *Kids e Filhotes* não perdem o que usam.
  - *Ajustes:* **Vestiário → Boneco → Acessórios** (`headGear` na configuração central), com Reverter para o padrão. 0 tiros = a peça não cai nem protege. “Voa no sentido do tiro” inverte o voo.
- **Escopo.** Todas as cenas do Pátio, o Templo, a Vila e o Campo minado, local ou online, todos os players e dispositivos.
- **Ver as cabeças:** camada **Hit-boxes**, círculos cor-de-rosa.
- Código: `lib/pigchicken/headshot.ts` (cabeças, multiplicadores em `HEADSHOT`, `hitsHead`), `getHead` em `lib/chicken/engine.ts` (`HEADS`, a cabeça de cada classe), `headOfTarget` e `headOfPlayer` em `lib/pigchicken/combat.ts`. Acessórios: `lib/chicken/head-gear.ts` (configuração), `lib/chicken/gear-wear.ts` (marcas), `lib/pigchicken/headgear.ts` (arte quebrada e voo), `components/pigchicken/draw/headgear.ts`, `gearHit`/`stepWears` em `combat.ts`. Testes em `tests/pigchicken-headshot.cases.cjs` e `tests/pigchicken-headgear.cases.cjs`.
