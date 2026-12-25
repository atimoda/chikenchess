# Pátio: barra de música dos bonecos

Desde 23/12 (v2.38.0). Regras puras em `lib/pigchicken/groove.ts`; estado em `combat.groove(id)`; testes em `tests/pigchicken-groove.cases.cjs`. Vale para todo boneco adulto, dos players 1 a 4, em qualquer Pátio e a qualquer momento, local e online. O Filhote tem a própria barra, a de crescer.

## Encher e esvaziar

Começa pela metade ao abrir o Pátio. Os valores são do painel Personagem, grupo **Barra de música** (Salvar no game e Reverter para o padrão os incluem).

| O que acontece | Padrão |
| --- | --- |
| Rebater uma nota | +10% |
| Anular uma nota (bicada, tiro, nota que gruda nela) | +7% |
| Tocar um instrumento e a nota acertar um alien ou zumbi | +2% |
| Ser acertado por uma nota (alien, horda, pássaro, música) | a [Força da nota de defesa](note-force.md) do Pátio: −33% |
| Ser mordido por um zumbi, e o golpe dos inimigos do templo | −15% |

- **Em zero** a barra não desce mais, e as notas continuam sem tirar vida: o dano delas é só musical (desde 25/12). A mordida do zumbi tira vida sempre.
- **Zumbis:** a nota do alien (ainda não rebatida) atravessa o zumbi e segue. Ela nunca o salva: cada nota tira dele, uma vez, a [Força da nota de defesa](note-force.md) (33 de 100) da barra que os players já encheram, até zero, com faíscas esverdeadas. Só a nota rebatida ou a de um instrumento enche. Online, quem viu a nota passar avisa o dono do zumbi (`NetHit.un`).
- A mordida e o golpe do templo só atingem o Player 1, como a vida.

## Cheia: Refrão

- “REFRÃO!”, faíscas douradas e o acorde em sinos. Dura 10 s; a barra, dourada, escoa e serve de relógio. No fim fica em zero.
- **Campo de rebate:** uma bolha magnética violeta em volta do boneco, com linhas de força girando e um brilho que pulsa na batida. Começa com 200 unidades de raio e encolhe junto com a barra, até quase encostar no corpo; no último 1,5 s apaga aos poucos. O desenho é a própria área que rebate (`chorusField`), e a borda acende onde uma nota bateu.
- As notas que entram no campo voltam sozinhas, no tempo certo, para o alien ou zumbi mais próximo (sem inimigo, pelo caminho de onde vieram), e atravessam as outras notas. Contam como rebatidas nas missões dos botões.
- O boneco corre 1,35 vez mais rápido e solta uma ♪ a cada meia batida. Nada desce nem enche a barra. Uma mordida ainda tira vida.

## Na tela

Barra roxa sobre a cabeça, logo abaixo da de vida (ou no lugar dela, se a de vida não está visível). Aparece por 3 s quando muda e durante todo o Refrão.

Online, cada navegador cuida das barras dos seus players e manda o valor em décimos (e se está no Refrão, para o campo aparecer do mesmo tamanho) junto com a aparência (`netGroove`), para os outros verem.
