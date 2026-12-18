# Pátio: bolas de notas (fusão dos tiros-nota e estouro)

O que acontece quando um tiro-nota rebatido encontra outro e quando um tiro de dano físico encontra um tiro-nota. Os tiros-nota são as bolinhas musicais que os aliens das [fases de notas](note-stages.md), as [Entidades](entities.md) e os pássaros atiram (regras do rebate em [Templo](temple.md), “Tiros-nota” e “Rebate”). Vale desde 09/12 (v2.26.0) em todos os modos do Pátio e para todos os players locais.

Código: regras puras em `lib/pigchicken/note-fuse.ts` (`sticks`, `stickable`, `touches`, `fuseKeeps`, `fuseInto`, `fuseVelocity`, `fuseRadius`, `fuseSpeed`, `popAngles`, `popGap`, `jellyStretch`, `gulpAt`, `fuseAlpha`); aplicação em `lib/pigchicken/combat.ts` (`fuseNoteShots` no fim de `stepNoteShots`, `popNoteShot`, `poppable`, chamadas em `stepBullet` e `explode`); campos em `NoteShot` e eventos `fuse`/`pop` em `lib/pigchicken/note-shots.ts`; desenho em `drawFusedBall` de `components/pigchicken/note-stage-draw.ts`; online em `lib/pigchicken/net-stages.ts` (estado 3). Testes: casos “fused balls” até “online, a fused ball” de `tests/pigchicken-notes.cases.cjs`.

## Fusão

- **Gatilho:** a cada passo do mundo, um tiro-nota **rebatido** (ou uma bola já formada) que encosta em outro tiro-nota gruda nele. O teste é varrido: conta o caminho que ele fez no passo, com a soma dos dois raios. O outro pode ser uma nota ainda vindo do alien, outra rebatida ou outra bola.
- **Quem não gruda:** nota perdida (cinza), nota solta por um estouro, e duas rebatidas que saíram juntas do mesmo golpe (velocidade relativa abaixo de 80 px/s: voam lado a lado, não se encontram). Uma nota que ainda vem do alien não gruda em outra que também vem.
- **Quem fica:** a maior das duas vira a bola (uma bola antes de uma nota avulsa; iguais, a que foi atingida). Ela mantém o próprio id e a fonte.
- **Tamanho:** as áreas se somam, raio = √(a² + b²), até 84 px. Duas bolinhas de 11 px dão 15,6; quatro, 22; nove, 33.
- **Notas guardadas:** a bola guarda as notas das duas, na ordem em que entraram (até 48; passando disso, saem as mais antigas). De cada uma ficam a nota, a cor, o tamanho original, a fonte, a regra, o timbre ou a voz do rebate e a percussão. A nota rebatida entra com a nota que o rebate tocou; a que ainda vinha, com a nota sequenciada.
- **Rumo:** a direção é a da soma das duas velocidades. A velocidade é a de vagar: 110 px/s com duas notas, dividida por √(notas ÷ 2), nunca abaixo de 28 px/s; vezes (soma ÷ a maior das duas velocidades), no máximo 1, de modo que duas que se anulam de frente deixam a bola quase parada. Como a rebatida é muito mais rápida que a bola, cada rebatida acertada nela a vira para onde a nota ia.
- **Posição:** o centro novo é a média dos dois centros pesada pelas áreas.
- **Cor e nota da bola:** as da última que entrou.
- **Som:** a que foi engolida toca a própria nota uma oitava abaixo, curta e baixa (0,22), na grade. Percussão não toca.
- **Cumulativo:** a bola segue grudando em tudo o que encosta nela, inclusive notas que ainda vêm do alien e outras bolas. Cada fusão zera o tempo de vida.

## A bola

- **Movimento:** vaga em linha reta. Atravessa paredes, plataformas, superfícies “Rebate notas” e paredes de zona; não é puxada pelo Bullet Magnetism nem afinada pelas faixas fixas. No chão ela não afunda: fica com a borda no chão e a velocidade vertical vira para cima.
- **O que ela não faz:** não acerta aliens, zumbis, players, Filhote nem as partes da Entidade (só as notas soltas pelo estouro fazem isso). A Bicada não a anula.
- **Rebate por Golpe**. Asa, arma ou instrumento devolve a bola inteira na direção da mira, com a assistência do item. A velocidade é a base de 620 px/s vezes o multiplicador de rebate, dividida por (1 + raio em pixels ÷ 30). Cada golpe toca a nota mais recente uma vez, sem pontuar de novo, soltar as notas, renovar a vida nem impedir novas fusões. Vale também no Golpe desenhado.
- **Vida:** 12 s depois da última fusão ela some, sem tocar. Nos últimos 3 s treme e, no último 1,5 s, desbota.
- **Aparência:** corpo translúcido na cor da última nota, contorno claro, brilho e as notas guardadas girando dentro, cada uma na sua cor (as 16 mais recentes). Efeito de geleia: a que entrou aparece como um calombo na borda, do lado de onde veio, e afunda até o centro em 0,3 s; a bola estica 28% nesse eixo e balança amortecendo por 0,9 s. Parada, respira de leve.

## Estouro

- **Quem estoura:** um projétil de arma de dano físico de um player deste navegador (dano ou explosão maior que zero, sem nota) que encosta num tiro-nota **ainda vindo do alien** ou numa **bola**. Também a explosão de qualquer coisa (granada, foguete, baralho vermelho, bomba da Grade de blocos) dentro do raio dela.
- **Quem não estoura:** notas de instrumentos (inclusive o piu do Filhote, que continua anulando a nota como a Bicada), tiros de outros navegadores, tiros dados dentro de uma casa, a previsão de trajetória. Notas rebatidas avulsas e notas já soltas por um estouro não são estouradas.
- **O tiro:** conta como um dos alvos que ele pode atravessar (`pierce`): sem perfuração ele para ali. Um projétil explosivo explode no ponto do contato, e é a explosão que estoura.
- **Nota avulsa**. O tiro ou a explosão anula a nota que vinha, com uma nuvem e som de ar. Nenhum projétil ou nota musical sai dela.
- **Som da bola:** as notas guardadas tocam uma depois da outra, na grade, na voz de cada uma (timbre do alien ou do rebate; sinos se não houver; a percussão toca o tambor), volume 0,6. O intervalo é uma semicolcheia; com mais de 8 notas, todas cabem em dois tempos.
- **Notas soltas:** uma por nota guardada, saindo do centro em roda, igualmente espaçadas, a primeira na direção do tiro (numa explosão, para longe do centro dela). Voam a 620 px/s e valem como notas rebatidas: 1,6 s de voo, Bullet Magnetism, superfícies “Rebate notas”, faixas fixas, Filhote, metade da barra de harmonia do alien ou zumbi que acertarem, afinação da voz da Entidade (a fonte original é mantida). Nunca grudam de novo.
- **Efeito:** anel e faíscas na cor da bola, mais faíscas quanto mais notas.

## Fases de notas e eventos

- A nota **ainda vindo** que é engolida por uma bola ou estourada por um tiro gera o evento `parry` (ANULOU): sem pontos, sem perder combo nem afinação, creditada a quem rebateu a outra nota ou a quem atirou. Ela deixa de contar como nota a caminho.
- Eventos novos em `combat.noteEvents`: `fuse` (a que sumiu e a bola) e `pop` (o tiro-nota estourado, o player e as notas tocadas). As fases e as Entidades ignoram os dois.
- A Entidade só engole notas no estado rebatida: uma bola passa por ela; as notas soltas pelo estouro afinam a parte que alcançarem.
- Ao limpar os tiros de uma fonte (fim de fase), a bola some se a fonte dela (a de quem ficou na fusão) for essa.

## Pátio online

- A fase continua rodando só no navegador do dono do leque. A bola vai no `ns` como estado 3, com o raio (limite de 90 px no recebimento); um navegador de versão anterior a desenha como nota vindo.
- Nos outros navegadores a bola aparece como geleia já assentada, sem as notas dentro nem o calombo. As notas soltas de uma bola aparecem como notas rebatidas novas (cada uma toca baixinho ao aparecer).
