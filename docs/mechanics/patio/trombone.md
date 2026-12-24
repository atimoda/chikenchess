# Pátio: Trombone de vara e Trombone baixo (e a escala Vara)

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Código: regras puras em `lib/pigchicken/trombone.ts` (parciais, posições, válvulas, inércia, Encaixe, língua, caída e doit, posições alternativas, surdina, “uá-uá-uá”); escala `SlideScale` em `lib/pigchicken/instrument-scales.ts`; itens `trombone` e `basstrombone` em `lib/pigchicken/items.ts` (`slideSnap`, `tongue`, `valve1`, `valve2`, `slideBb`, `plunger`); vara por player, língua, caída, salto de lábio, pedal, estocada e `sadTrombone` em `lib/pigchicken/combat.ts`; vozes `trombone` e `bassTrombone` em `lib/pigchicken/synth.ts` (síntese de reserva e a surdina) e o sopro gravado em `lib/pigchicken/wind-play.ts` (troca de gravação no glissando); banco em `lib/pigchicken/trombone-samples.ts` (`public/samples/chicken-trombone-v1`, preparado por `scripts/prepare-wind-recordings.py trombone`); desenho da escala em `components/pigchicken/draw/scale-fan.ts` (`drawSlide`); arte com a vara que corre em `lib/pigchicken/art.ts` (`tromboneSvg`) e `lib/pigchicken/held-pose.ts`. Testes em `tests/pigchicken-trombone.cases.cjs`.

## 20/12, v2.36.0

Dois instrumentos novos de Metais. Vale para todos os players locais (cada um com a sua vara) no Parquinho, Templo e Vila,. Entram por Suporte (Modo editor → Instrumentos), Baú, Item solto, pela estante dos metais da Sala de armas e instrumentos e pelo Pátio de exemplo Coreto dos trombones ([lobbies.md](lobbies.md)). Não entram na estante padrão de Pátios novos. Almas: contam como sopro (item e voz).

### A escala Vara: a mira é a vara

No trombone o lábio escolhe uma nota da série harmônica do tubo (a parcial) e a vara alonga o tubo: cada uma das sete posições desce meio tom, sem trastes entre elas. No jogo:

- **Altura da mira → parcial.** O leque vira sete faixas: do lado direito do boneco, de baixo (mira para o chão) para cima, o pedal (1ª parcial), 2ª, 3ª, 4ª, 5ª, 6ª e 8ª; do lado esquerdo, espelhado (desde 24/12, v2.38.1), o pedal em cima e a 8ª embaixo. A 7ª parcial, desafinada, fica de fora. Mira reta para a frente cai na 4ª dos dois lados.
- **Distância da mira → posição da vara.** Perto dela a 1ª posição (a 0,2 do raio da escala), na borda a 7ª (0,95): mais longe, mais grave, como o braço esticando. As posições ficam mais espaçadas para fora, como na vara de verdade (cada posição alonga o tubo pela razão de um semitom).
- **A nota segue a vara sem degraus:** qualquer altura entre as posições soa (glissando). O **Encaixe da vara** (Itens → Vara, 0–100%, padrão 60%) puxa a nota para a posição afinada mais perto, até meio tom de distância, só com a vara parada; quanto mais rápido ela anda, menos puxa, e a partir de 1,2 vara por segundo não puxa nada. 0% = vara livre, afinada de ouvido.
- **Notas afinadas:** com Notas cromáticas desligadas (o padrão dos dois trombones) só as posições cuja nota está na escala da zona contam para o Encaixe e para as marcas; ligadas, todo semitom.
- **Afinação:** a 2ª parcial na 1ª posição é a tônica da zona mais perto do centro do item (de meia oitava abaixo dele): Si♭2 numa zona em Si♭ com Oitava −1. Com **Si♭ fixo** (caixa em Itens → Vara) a vara fica no Si♭ do trombone de verdade em qualquer zona. As parciais ficam acima dela: 3ª uma quinta acima, 4ª uma oitava, 5ª uma terça maior acima dessa, 6ª uma quinta, 8ª duas oitavas; o pedal uma oitava abaixo.
- **Pedal:** só da 1ª à 4ª posição (a vara para ali mesmo com a mira mais longe), a nota em voo sai 1,7 vez maior, o recuo 1,6 vez mais forte e gasta o dobro do fôlego.
- **Com as teclas** (sem distância): a direção da mira percorre todas as notas que a vara tem, do grave ao agudo (à esquerda espelhado, como as faixas), e a vara vai para a posição mais perto de onde já está que toca aquela nota.
- **Inércia:** a vara segue a mira com um pequeno atraso (constante de 0,045 s) e no máximo 7 varas inteiras por segundo, então um salto da 1ª à 7ª passa por todas as alturas do caminho.

### Forma de tocar

Usa a Nota sustentada ([sustain-note.md](sustain-note.md)): Atirar aperta começa a nota, segurado mantém. Na mesma faixa a nota acompanha a vara (glissando); outra faixa é outra parcial. A nota em voo sai e segue na direção da mira: o glissando muda só a afinação, sem curvar a nota (até 23/12 a distância entre a vara e a nota afinada curvava a nota 18° por semitom, e a vara parada entre duas posições afinadas tirava a nota da mira sempre do mesmo tanto). O tremolo ainda curva, como nos outros instrumentos.

- **Língua:** vara andando mais rápido que a **Língua** do item (Itens → Vara, posições por segundo, padrão 12; 0 = nunca) abaixa a nota a 30% do volume enquanto anda; onde a vara para, se a nota for outra, ela entra limpa (ligada com a Ligadura); se for a mesma, só volta ao volume. Devagar, a nota desliza.
- **Salto de lábio:** trocar de faixa com a nota ligada (Ligadura) entra a nota nova 0,4 semitom além dela, do lado de onde veio, e assenta no frame seguinte.
- **Caída e doit:** soltar Atirar com a vara indo para fora rápido (a partir de 2,2 varas por segundo) derruba a nota 4 semitons em 0,28 s; voltando rápido, sobe 3 (doit). A nota em voo curva junto, para o lado das faixas graves na caída e das agudas no doit. Cancelar o disparo não faz nem um nem outro.
- **Gatilho em Fá:** **Correr** segurado desce o tubo pelos semitons do **Gatilho em Fá** (padrão 5, uma quarta; 0 = sem gatilho). Com o tubo mais longo a mesma vara desce menos (pouco menos de 5 semitons no lado Fá), como no trombone de verdade, e as marcas das faixas mudam junto. **2ª válvula** (só aparece com Gatilho maior que 0): Correr segurado agachada desce mais esses semitons. O volume é o mesmo em todos os estados (Mezzo-forte, desde 24/12).
- **Surdina desentupidor** (caixa em Itens → Vara): Agachar fecha a surdina sobre a campana (rápido, 0,05 s) e o som fica abafado por um passa-baixas que fecha e ressoa; levantar abre mais devagar (0,12 s), o “uá”. Vale na síntese de reserva e no som gravado.
- **Golpe (estocada):** golpear com o trombone joga a vara toda para fora (a arte acompanha durante o golpe) e toca um “uá” curto que desce uma quarta.
- **“Uá-uá-uá-uáaa”:** zerar a vida (virar Filhote) segurando um trombone toca sozinho quatro notas descendo um semitom cada a partir da 3ª parcial na 1ª posição, a última longa e balançando, antes de os itens caírem (player 1 no Parquinho, Templo e Vila).

### Desenho

- O leque vira as faixas das parciais, nos dois lados (à esquerda espelhadas), cada uma na cor do grau da sua nota aberta; a faixa sob a mira acende. Em cada faixa, um traço por posição afinada no raio onde a vara a toca (um ponto apagado onde a nota está fora da escala), e o nome das notas só na faixa acesa, do lado em que ela mira. Um arco branco mostra onde a vara está na faixa acesa; anéis marcam as **posições alternativas** da nota atual nas outras faixas (Fá3 na 1ª posição da 3ª parcial e na 6ª da 4ª, por exemplo).
- A arte segurada tem a vara saindo e entrando com a posição (12 passos), a asa da frente indo junto; a campana para a frente.

### Os dois itens

| | Trombone | Trombone baixo |
|---|---|---|
| Registro | Si♭ tenor, Oitava −1, extensão 2 | o mesmo, com Gatilho em Fá e 2ª válvula para descer até o fundo |
| Válvulas | Gatilho em Fá 5 | Gatilho em Fá 5, 2ª válvula 3 (do Fá ao Ré) |
| Língua | 12 posições/s | 10 posições/s |
| Surdina | ligada | desligada |
| Nota em voo | 12 px, 1000 px/s, dano 16, cadência 6 | 18 px, 800 px/s, dano 20, cadência 5, recuo 280 |
| Fôlego | 10 s | 8 s |
| Golpe | dano 14, alcance 150 | dano 16, alcance 160 |
| Voz | Trombone (gravado) | Trombone baixo (o banco do Cimbasso, com troca no glissando e surdina) |
| Rebatida | transpor −2 graus | a mesma |

- Ficha do Rifle (troca de escala com o som de recarga do Rifle), Nota sustentada no clique e Ligadura ligadas, Slide máximo 0 (a vara faz o glissando), só a escala Vara. Todos os números ficam no painel Itens; o grupo **Vara** aparece só em instrumentos com a escala Vara, e Salvar no game e Reverter para o padrão do painel incluem Encaixe, Língua, Gatilho, 2ª válvula, Si♭ fixo e Surdina. Qualquer instrumento pode ligar a escala Vara em Itens → Música → Escalas.

### Som gravado

- Trombone tenor da University of Iowa Musical Instrument Samples (uso livre), pp de Mi2 a Si♭3 e mf e ff de Mi2 a Si♭4, uma gravação a cada tom (42, 0,94 MB em Opus); as pp de Dó4 para cima ficaram de fora (o corte pelos silêncios falhou). Camadas, loops e Ligadura como os das tubas ([tubas.md](tubas.md)).
- **Troca no glissando:** com a nota segurada a vara pode levá-la longe da gravação em que começou; passando de 1,1 semitom de distância, o som cruza em 0,06 s para a gravação mais perto da altura nova, sem novo ataque. Vale para o Trombone e o Trombone baixo.
