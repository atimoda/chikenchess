# Pátio: Batuta

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). Os golpes seguem os dos [bastões](staffs.md); o que a nota vira, [note-fusion.md](note-fusion.md).

Código: `lib/pigchicken/baton.ts` (a linha da batuta e o toque, puro), `stepBaton` em `lib/pigchicken/combat.ts`, ficha `BATON` em `lib/pigchicken/items.ts` (`conducts`), desenho em `lib/pigchicken/art.ts`. Testes: `tests/pigchicken-baton.cases.cjs`. Família Esportivos, em todo Pátio (25/12, v2.40.0).

- **Encostou, rebateu:** na asa, a Batuta aponta para a mira. Toda nota de defesa que toca a vareta (12 px de folga) volta na direção da mira, sem golpe, com ela parada ou em movimento. Notas rápidas contam pelo caminho feito no passo.
- **Vira nota de ataque** e toca o som do alien que a atirou: a Batuta não tem som próprio. O padrão muda em *Nota rebatida vira* ([note-force.md](note-force.md)).
- **Bola de notas:** o toque a devolve inteira uma vez, até ela sair e encostar de novo.
- **Golpe:** responde no clique e segue o arraste como o Bastão Jedi. O combo rege em três: para baixo, para o lado e para cima, o terceiro mais largo. Dano e empurrão pequenos.
- **Som:** quase nenhum. O clique e o movimento lento são mudos; o flick da mira (16 rad/s ou mais), o golpe desenhado e o forte soltam um vento bem suave, no máximo um a cada 0,28 s.
- **Não funciona** dentro de uma casa nem enquanto está arremessada.
