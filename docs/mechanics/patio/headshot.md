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
- **Online.** Quem atira num zumbi do dono do lobby manda o dano normal com a marca `hs` (`NetHit`), e o dono aplica o multiplicador; um dono numa versão anterior aplica o dano normal. Entre players, cada navegador decide se o tiro que chegou pegou na cabeça do seu.
- **Escopo.** Todas as cenas do Pátio, o Templo, a Vila e o Campo minado, local ou online, todos os players e dispositivos.
- **Ver as cabeças:** camada **Hit-boxes**, círculos cor-de-rosa.
- Código: `lib/pigchicken/headshot.ts` (cabeças, multiplicadores em `HEADSHOT`, `hitsHead`), `getHead` em `lib/chicken/engine.ts` (`HEADS`, a cabeça de cada classe), `headOfTarget` e `headOfPlayer` em `lib/pigchicken/combat.ts`. Testes em `tests/pigchicken-headshot.cases.cjs`.
