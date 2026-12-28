# Pátio: Baixo elétrico e Campo de força

Parte do [índice de mecânica](../../../GAME_MECHANICS.md). O braço, as afinações e os acordes por estado são os do Violão: [guitar.md](guitar.md) e [guitar-ring.md](guitar-ring.md). Código: item `ebass` em `lib/pigchicken/items.ts`; campo em `lib/pigchicken/bass-field.ts` (contas) e `stepFields` de `lib/pigchicken/combat.ts`; desenho em `components/pigchicken/draw/force-field.ts`. Testes: `tests/pigchicken-electric-bass.cases.cjs`.

## 27/12, v2.41.0

Vale em todos os Pátios e modos, para todos os players locais e no online.

### O instrumento

- Família Cordas graves, tiro e som de recarga da Escopeta, com a pancada nas cordas abafadas do Violão ao recarregar. Fora da prateleira do Pátio padrão: entra pelo Modo editor, como o Harpejji. O limite do inventário passou de 50 para 52 para caberem todos os itens.
- **Escalas:** Baixo vertical (a primeira) e Baixo horizontal. São os dois braços do Violão com 4 cordas (E1 A1 D2 G2, uma oitava abaixo pelo Registro −2) e 12 casas. Cordas vai de 4 a 6: a 5ª é o Si grave (uma quarta abaixo), a 6ª uma quarta acima. Ajuste próprio em Escalas → Baixo → Forma.
- **Afinação:** a lista mostra só as que mudam nas 4 cordas, com os nomes delas.
- **Estados:** no horizontal, o acorde do estado sai uma nota por semínima (um baixo andante), como no Violão. No vertical, Pulando e Voando tocam em oitavas e Planando tem vibrato largo.
- **Som:** baixo tocado com os dedos, gravado (banco `chicken-ebass-v1`); até carregar, a voz sintetizada.
- Notas grandes e lentas: tamanho 14, 720 px/s.

### Slap e pop

- **Gatilho:** Slap e pop (`ItemDef.slapPop`, 0 ou 1), só com o som Baixo elétrico. No código, ligado agachado (parado, andando e correndo); muda em Itens → Música e em Dinâmica pelo estado.
- **Slap:** as cordas graves (todas menos as duas mais agudas), batidas com o polegar. Alcance 0,5 vez o do item; campo 1,6 vez maior e empurrão 1,5 vez mais forte (inimigos, mais 1,2).
- **Pop:** as duas cordas mais agudas, puxadas. Uma nota sozinha soa uma oitava acima da casa. Alcance 0,7 vez; campo 0,8 vez, que joga para cima, um pouco inclinado para a frente. Inimigos levam o dobro do empurrão que levariam (caem com a gravidade das explosões).
- **Acorde** (Baixo horizontal ou notas simultâneas): a nota mais grave é slap e as outras, pop, sem subir oitava; com a mira nas duas cordas agudas, todas são pop.
- Fora das escalas de braço não há corda: uma nota sozinha é sempre slap.
- **Som:** as mesmas gravações, mais brilhantes e com queda rápida, e um estalo sintetizado no ataque (`SNAPS` em `guitar-play.ts`). Não há gravação de slap com licença livre.
- **Online:** a voz da nota (`ebassSlap`, `ebassPop`) diz o golpe, então o campo é o mesmo nos outros navegadores. Números em `STRIKES` de `bass-field.ts`.

### Abafado com a palma

- **Gatilho:** Abafado com a palma (`ItemDef.palmMute`, 0 ou 1), só com o som Baixo elétrico. No código, ligado chocando; muda em Itens → Música e em Dinâmica pelo estado. Com o Slap e pop também ligado, vale o abafado.
- **Nota:** curta e surda, com 0,25 vez o alcance do item. A nota de defesa ou o inimigo que ela toca recebe a nota como sempre.
- **Campo:** 4 vezes maior e parado em volta de quem tocou (o meio fica `muzzleX` atrás do ponto de saída da nota), enquanto a nota dura. Empurra para longe do meio, em todas as direções: força cheia até metade do raio, caindo a zero na borda. Para uma nota de defesa conta o ponto mais perto do meio por onde ela ia passar, então a que vem no boneco leva o empurrão inteiro.
- **Não mexe nas notas de outros instrumentos**, que atravessam o campo. Os limites de salas e de O campo empurra são os mesmos.
- **Som:** as mesmas gravações, sem brilho e com queda rápida, e a batida surda da palma. **Online:** voz `ebassMute`.

### Galope

- **Gatilho:** Galope (`ItemDef.gallop`, 0 ou 1), em qualquer instrumento: Itens → Música e Dinâmica pelo estado. No código, ligado só no Baixo elétrico correndo.
- **Efeito:** segurando Atirar, uma colcheia e duas semicolcheias por tempo da música da zona. A primeira nota sai ao apertar e as seguintes entram na grade. Cada nota acaba antes da próxima e gasta uma de munição. Soltar para.
- Toca uma nota só, a da mira, também no Baixo horizontal, em vez do acorde do estado. Correr não dobra a velocidade. Vale no lugar de Repetir e do Tremolo de rasgueado.
- Não vale nos modos de disparo Carga e Ao soltar, no Slide do arpejador, nem nas escalas Estrela e Cordas soltas.
- Contas em `lib/pigchicken/gallop.ts`; quem toca é `stepArp` de `combat.ts`.

Ficha salva antes de uma das técnicas (slap e pop, abafado, galope) recebe os estados dela no código.

### Campo de força

Cada nota do baixo empurra o que passa perto dela na direção em que ela voa.

- **Ajustes:** em Itens → Projétil, **Campo de força: tamanho** (px além da borda da nota) e **Campo de força: empurrão** (px/s). Baixo elétrico: 40 e 900; os outros instrumentos: 0 e 900, sem campo até o tamanho subir. **O campo empurra** (`fieldOn`): Notas e inimigos (o padrão), Só notas ou Só inimigos. Os três valem em qualquer instrumento e entram no Salvar no game e no Reverter para o padrão.
- **Altura:** o valor é o da nota G2. Uma oitava abaixo o campo é 1,2 vez maior e mais forte; uma acima, 0,8 (limites 0,7 e 1,4).
- **Força:** cheia para quem passa encostado, caindo até zero na borda. Conta a menor distância entre os dois caminhos, não o quadro em que se encontram. Cada nota empurra cada coisa uma vez só.
- **Nota de defesa que vem vindo:** se o empurrão tira mais da metade da velocidade dela no caminho em que vinha, ela é anulada (ANULOU, conta como cancelamento) e segue como nota rebatida de quem atirou. Senão, só é desviada.
- **Em cheio:** a nota do baixo que vai tocar uma nota de defesa com espaço entra nela, como qualquer nota ([note-fusion.md](note-fusion.md)). Se ela já está cheia, é empurrada.
- **Notas rebatidas e bolas:** empurradas; a bola, menos quanto maior for. Notas do Refrão não são empurradas.
- **Notas de outros instrumentos:** ficam até 1,6 vez mais rápidas e voam até 50% mais longe. As de outro baixo, as seguradas e as que giram ou flutuam em volta do boneco não mudam.
- **Dentro das casas:** só entre tiros da mesma sala; não alcança as notas de fora.
- **Inimigos e bonecos de treino:** empurrados na direção do tiro, com 40% do empurrão (`BODY_PUSH`), quando a nota acerta ou passa perto. O empurrão não soma: uma rajada segura o inimigo longe, sem lançá-lo cada vez mais rápido. Não causa dano. Quem está sendo puxado pelo gancho não se move com ele.
- **Não empurra** players, itens do chão nem tiros de armas.
- **Online:** cada navegador aplica o campo das notas de todos ao que ele simula; cada inimigo se move no navegador que cuida dele.

### Desenho

Um disco leve e um anel na cor da nota, do tamanho real do campo, com três ondas saindo para a frente (no pop, para cima). No abafado, em volta de quem tocou, uma onda inteira que vai até a borda e some com a nota. Em WebGL (`glForceField`, com o `arc` de `gl/batch.ts`); no modo Clássico, e à frente das cúpulas, o mesmo desenho em 2D (`drawForceField`).
