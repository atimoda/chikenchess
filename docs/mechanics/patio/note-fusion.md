# Pátio: notas de defesa e de ataque (o que entra, a bola e o estouro)

O que acontece quando uma nota encontra outra no ar e quando um tiro de dano físico encontra uma nota de defesa. Regras do rebate em [Templo](temple.md), “Tiros-nota” e “Rebate”. Vale em todos os modos do Pátio e para todos os players locais. As bolas existem desde 09/12 (v2.26.0); a divisão entre defesa e ataque, desde 25/12 (v2.40.0).

## Defesa e ataque

- **Nota de defesa:** o tiro-nota que os aliens das [fases de notas](note-stages.md), as [Entidades](entities.md) e os pássaros atiram. Uma bolinha. Continua de defesa quando é rebatida por arma de fogo, espada, Taco ou asa (o padrão, que cada item pode mudar em [Nota rebatida vira](note-force.md#nota-rebatida-vira)): muda de direção e toca o timbre do alien com a cadeia do item, as faixas fixas e o leque da fase.
- **Nota de ataque:** o que um instrumento atira. Também a nota de defesa que um **instrumento** ou a [Batuta](baton.md) **rebate** e as que saem de um estouro (`NoteShot.attack`). Desenhada como as notas dos instrumentos, não como bolinha.
- **Rebate com instrumento:** toca uma nota só, na voz do instrumento e na altura em que a mira dele está na escala naquele momento, a mesma que ele atiraria. Não passa pela cadeia do item, por faixa fixa nem pelo leque da fase, e uma nota de percussão deixa de ser batida. O julgamento, a pontuação, a direção e a velocidade são os de antes. A cadeia do instrumento continua valendo nas superfícies “Rebate notas” que delegam a ele.

Código: regras puras em `lib/pigchicken/note-fuse.ts` (`NOTE_LOAD`, `isDefense`, `fusedParts`, `sticks`, `stickable`, `touches`, `fuseKeeps`, `fuseInto`, `fuseVelocity`, `fuseRadius`, `fuseSpeed`, `popAngles`, `popGap`, `jellyStretch`, `gulpAt`, `fuseAlpha`); aplicação em `lib/pigchicken/combat.ts` (`fuseNoteShots` no fim de `stepNoteShots`, `loadNote` e `popNoteShot`, chamadas em `stepBullet` e `explode`; o rebate em `rebateNotes`); campos em `NoteShot` e eventos `fuse`/`pop` em `lib/pigchicken/note-shots.ts`; desenho em `drawFusedBall` de `components/pigchicken/note-stage-draw.ts`; online em `lib/pigchicken/net-stages.ts` (estado 3). Limite: `noteLoad` em `lib/pigchicken/patio-settings.ts`. Testes: casos “fused balls” até “online, a fused ball” de `tests/pigchicken-notes.cases.cjs` e o rebate em `tests/pigchicken-transforms.cases.cjs`.

## O que entra na nota de defesa

- **Gatilho:** uma nota de ataque (atirada por instrumento ou rebatida por um) que encosta numa nota de defesa **entra** nela, venha a de defesa do alien ou de um rebate de arma. A de defesa vira uma bola e guarda só o que entrou: ela é a casca. O teste é varrido: conta o caminho feito no passo, com a soma dos dois raios.
- **Limite:** Configurações do Pátio → **Notas dentro da nota de defesa**, de 0 a 24, padrão 5. Cheia, a bola deixa as outras passarem por ela. Em 0 nada entra: as notas se atravessam.
- **Duas de defesa:** a rebatida por arma que encosta em outra nota de defesa gruda nela e a bola guarda as duas, dentro do mesmo limite. Duas de ataque se cruzam.
- **Quem não entra:** nota perdida (cinza), nota solta por um estouro, o feixe do Violino, o piu do Filhote, notas de outros navegadores, as atiradas dentro de uma casa e a previsão de trajetória. Duas rebatidas que saíram juntas do mesmo golpe (velocidade relativa abaixo de 80 px/s) também não grudam, nem duas que ainda vêm do alien. As notas do Refrão não recebem as dos instrumentos.
- **Quem fica:** a de defesa. Entre duas de defesa, a maior (uma bola antes de uma avulsa; iguais, a que foi atingida). Ela mantém o próprio id e a fonte, e o que entra vindo de um instrumento passa a ter essa fonte.
- **Tamanho:** as áreas se somam, raio = √(a² + b²), até 84 px. Duas bolinhas de 11 px dão 15,6; quatro, 22; nove, 33.
- **Notas guardadas:** na ordem em que entraram, com a nota, a cor, o tamanho original, a fonte, a regra, o timbre ou a voz e a percussão de cada uma. A nota rebatida entra com a nota que o rebate tocou; a de defesa que ainda vinha, com a nota sequenciada.
- **Rumo:** a direção é a da soma das duas velocidades. A velocidade é a de vagar: 110 px/s com duas notas, dividida por √(notas ÷ 2), nunca abaixo de 28 px/s; vezes (soma ÷ a maior das duas velocidades), no máximo 1, de modo que duas que se anulam de frente deixam a bola quase parada. Como a rebatida é muito mais rápida que a bola, cada rebatida acertada nela a vira para onde a nota ia.
- **Posição:** o centro novo é a média dos dois centros pesada pelas áreas.
- **Cor e nota da bola:** as da última que entrou.
- **Som:** a que foi engolida toca a própria nota uma oitava abaixo, curta e baixa (0,22), na grade. Percussão não toca.
- **Cumulativo:** a bola segue recebendo até o limite, inclusive notas que ainda vêm do alien e outras bolas (se o total couber). Cada entrada zera o tempo de vida.

## A bola

- **Movimento:** vaga em linha reta. Atravessa paredes, plataformas, superfícies “Rebate notas” e paredes de zona; não é puxada pelo Bullet Magnetism nem afinada pelas faixas fixas. No chão ela não afunda: fica com a borda no chão e a velocidade vertical vira para cima.
- **O que ela não faz:** não acerta aliens, zumbis, players, Filhote nem as partes da Entidade (só as notas soltas pelo estouro fazem isso). A Bicada não a anula.
- **Rebate por Golpe**. Asa, arma ou instrumento devolve a bola inteira na direção da mira, com a assistência do item. A velocidade é a base de 620 px/s vezes o multiplicador de rebate, dividida por (1 + raio em pixels ÷ 30). Cada golpe toca uma vez a nota mais recente (com instrumento, a da mira na voz dele), sem pontuar de novo, soltar as notas, renovar a vida nem impedir novas fusões. Vale também no Golpe desenhado.
- **Vida:** 12 s depois da última fusão ela some, sem tocar. Nos últimos 3 s treme e, no último 1,5 s, desbota.
- **Aparência:** corpo translúcido na cor da última nota, contorno claro, brilho e as notas guardadas girando dentro, cada uma na sua cor (as 16 mais recentes): as de ataque como notas musicais, as de defesa como bolinhas. Efeito de geleia: a que entrou aparece como um calombo na borda, do lado de onde veio, e afunda até o centro em 0,3 s; a bola estica 28% nesse eixo e balança amortecendo por 0,9 s. Parada, respira de leve.

## Estouro

- **Quem estoura:** um projétil de arma de dano físico de um player deste navegador (dano ou explosão maior que zero, sem nota) que encosta numa **nota de defesa**: vindo do alien, rebatida por arma ou já bola. Também a explosão de qualquer coisa (granada, foguete, baralho vermelho, bomba da Grade de blocos) dentro do raio dela.
- **Quem não estoura:** notas de instrumentos (inclusive o piu do Filhote, que continua anulando a nota como a Bicada), tiros de outros navegadores, tiros dados dentro de uma casa, a previsão de trajetória. Notas de ataque não são estouradas, venham de um instrumento ou de um estouro.
- **O tiro:** some junto com a nota (25/12, v2.40.0), mesmo o que perfura vários alvos, e deixa quatro fumacinhas cada vez menores na direção em que ia. Um projétil explosivo explode no ponto do contato, e é a explosão que estoura.
- **Vazia:** é pulverizada como na Bicada, com uma nuvem e som de ar. Nada sai dela. Se ainda vinha do alien, conta como anulada.
- **Som da bola:** as notas guardadas tocam uma depois da outra, na grade, na voz de cada uma (timbre do alien ou do rebate; sinos se não houver; a percussão toca o tambor), volume 0,6. O intervalo é uma semicolcheia; com mais de 8 notas, todas cabem em dois tempos.
- **Com notas dentro:** uma por nota guardada, saindo do centro em roda, igualmente espaçadas, a primeira na direção do tiro (numa explosão, para longe do centro dela). Voam a 620 px/s e são notas de ataque: 1,6 s de voo, Bullet Magnetism, superfícies “Rebate notas”, faixas fixas, Filhote, a [Força da nota de ataque](note-force.md) na barra do alien ou zumbi que acertarem, afinação da voz da Entidade (a fonte original é mantida). Não entram em outra nota de defesa. A casca não solta nota.
- **Efeito:** anel e faíscas na cor da bola, mais faíscas quanto mais notas.

## Fases de notas e eventos

- A nota **ainda vindo** que recebe uma nota de ataque, é engolida por uma bola ou é estourada por um tiro gera o evento `parry` (ANULOU): sem pontos, sem perder combo nem afinação, creditada a quem rebateu a outra nota ou a quem atirou. Ela deixa de contar como nota a caminho.
- Eventos novos em `combat.noteEvents`: `fuse` (a que sumiu e a bola) e `pop` (o tiro-nota estourado, o player e as notas tocadas). As fases e as Entidades ignoram os dois.
- A Entidade só engole notas no estado rebatida: uma bola passa por ela; as notas soltas pelo estouro afinam a parte que alcançarem.
- Ao limpar os tiros de uma fonte (fim de fase), a bola some se a fonte dela (a de quem ficou na fusão) for essa.

## Pátio online

- A fase continua rodando só no navegador do dono do leque. A bola vai no `ns` como estado 3, com o raio (limite de 90 px no recebimento); um navegador de versão anterior a desenha como nota vindo.
- Nos outros navegadores a bola aparece como geleia já assentada, sem as notas dentro nem o calombo. As notas soltas de uma bola aparecem como notas rebatidas novas (cada uma toca baixinho ao aparecer).
