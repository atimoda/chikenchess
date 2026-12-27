# Pátio: as notas que trazem o Filhote de volta

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O Filhote em si está em [characters.md](../chicken/characters.md#filhote-etapa-5).

Código: `lib/pigchicken/grow-notes.ts` (regras), `components/pigchicken/draw/grow-notes.ts` (WebGL, com o 2D de reserva), ligado em `components/pigchicken/parquinho.tsx`. Testes: `tests/pigchicken-grow-notes.cases.cjs`.

- **Gatilho:** o player 1 é um Filhote, no Pátio. Saem dele, para os dois lados, tantas notas quantas faltam para encher a barra de música (`babyNotes`, padrão 4). Quem entra num Pátio já Filhote também as recebe, só as que faltam.
- **Recolher:** encostar numa nota a leva de volta. Ela soa no acorde do momento e enche a sua parte da barra. Com a última, volta a ser adulto, com um arpejo.
- **Sozinhas:** a partir de 9 s, uma a uma, as notas voltam por conta própria e cada vez mais rápido, atravessando paredes. Ninguém fica preso como Filhote.
- **Outras formas de encher a barra** (nota rebatida, instrumento de outro player) continuam valendo e tiram uma nota do ar.
- **Escopo:** todos os Pátios e modos, só na tela do próprio player. No globo não há notas. O Campo minado tem os próprios Filhotes da rodada, com as próprias regras de volta, e não usa isto. Na Casa de ópera, virar Filhote ainda encerra o concerto.
