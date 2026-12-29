# Pátio: Baquetas

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). Desde 29/12 (v2.43.0).

Código: item `sticks` (campo `taps`) em `lib/pigchicken/items.ts`, `lib/pigchicken/sticks.ts` (puro: desenho do par, batida, onde elas se tocam), `tapSticks` em `lib/pigchicken/combat.ts`, traços em `components/pigchicken/draw/stick-taps.ts`. Testes: `tests/pigchicken-staff.cases.cjs`.

- **Na mão:** uma baqueta em cada mão, de pé na frente do corpo.
- **Atirar:** bate uma na outra, como o baterista que conta o tempo da música. Cada clique é uma batida, na hora, sem intervalo mínimo. Segurar não repete. Toca o som de baqueta e solta traços brancos no ponto em que elas se tocam (0,24 s). Não causa dano, não empurra, não rebate e não gasta nada.
- **Golpe:** o golpe comum dos [bastões](staffs.md), leve (dano 10, alcance 62). Não há golpe forte, porque Atirar já é a batida.
- **Jogos musicais:** com elas na mão, a batida vale como o toque na [Roda da clave](lessons.md#a-roda-da-clave) em qualquer lugar da tela. O jogo toca o som, para não sair dobrado.
- **Online:** os outros veem as baquetas se cruzando e os traços, e ouvem a batida.
- **Escopo:** todos os modos do Pátio, qualquer dispositivo. Desenho igual em WebGL e no Clássico.
