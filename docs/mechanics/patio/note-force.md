# Pátio: força das notas musicais

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O que são notas de defesa e de ataque está em [note-fusion.md](note-fusion.md); a barra dos bonecos, em [music-bar.md](music-bar.md).

Código: `lib/pigchicken/note-force.ts` (`MUSIC_BAR`, `NOTE_FORCE`, `RebateKind`), `patioNoteForces` em `lib/pigchicken/patio-settings.ts`, `setNoteForces`, `forceOf` e `bulletForce` em `lib/pigchicken/combat.ts`. Testes: `tests/pigchicken-note-force.cases.cjs`.

## Valores fixos (25/12, v2.40.0)

- **Barra de 100:** a barra de música de todo personagem vai até 100: alien de qualquer espécie ou variação (inclusive a cabeça do dragão), zumbi, robô caído e boneco. A vida física de cada um continua a sua e não muda a barra. Cheia, o alien vira alma, o zumbi vira gente e o robô caído volta como pássaro.
- **Cada nota vale o mesmo**, seja qual for o instrumento, a mira, a carga, a dinâmica, a batida ou a distância. Dois números do Pátio, de 0 a 100, padrão **33** (três notas deixam 99; a quarta enche):
  - **Força da nota de ataque:** o que cada nota de instrumento, nota rebatida que virou de ataque ou nota solta por um estouro enche da barra de um alien, zumbi ou robô caído.
  - **Força da nota de defesa:** o que cada nota de alien, horda ou pássaro tira da barra do boneco, e o que ela tira da barra de um zumbi por onde passa. Rebatida sem virar de ataque, enche a do inimigo com essa mesma força.
- Ficam em Configurações do Pátio, junto de Notas dentro da nota de defesa. Entram no Salvar no game e no Reverter para o padrão.

## Casos

- **Acorde:** cada nota que acerta conta. Três notas do mesmo acorde no mesmo alvo valem três.
- **Vuvuzela:** os projéteis de um toque são uma nota só e dividem a força.
- **Explosão musical** (Teclado, Pandeiro, Baralho azul): uma nota para cada um dentro do raio, sem perder força com a distância; as notas de um acorde explosivo dividem a explosão. As notas que saem em roda valem uma cada.
- **Feixe do Violino:** o equivalente a uma nota por batida, enchendo aos poucos.
- **Alma que canta:** a Força da ajuda dela (0 a 1) vezes a força da nota de ataque; a Ritmada, que canta na batida, 1,5 vez isso.
- **Chuva musical:** 4 por gota, como antes, agora sobre 100.
- **Mordida de zumbi e golpe do templo** não são notas: seguem *Perde por mordida ou golpe* do painel Personagem (padrão 15).
- **Filhote e Entidade** contam notas, não força: as barras deles não mudaram.
- A Harmonia por nota, a Harmonia no estouro e o Bônus na batida saíram do painel Itens e dos estados do instrumento, porque não valem mais. O aviso “no tempo!” continua.
- **Online:** cada navegador aplica as forças do Pátio às notas dos seus players e manda o valor ao dono do inimigo.

## Nota rebatida vira

Itens → Rebate → **Nota rebatida vira** (`rebateAs`), em toda arma, instrumento e mão vazia: *Nota de ataque* (padrão dos instrumentos, do Baralho azul e da Batuta) ou *Nota de defesa* (padrão do resto: só muda de direção). Muda só o que a nota passa a ser. O som do rebate não depende disso: o instrumento toca a própria voz na nota da mira, os outros tocam o timbre do alien.

O empurrão que as notas do Baixo elétrico dão nas outras é outra coisa, sem relação com esta força: [electric-bass.md](electric-bass.md).
