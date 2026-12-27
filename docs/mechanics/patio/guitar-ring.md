# Pátio: Violão horizontal (cordas em volta do boneco, acorde por estado)

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). O braço, as afinações e a escala vertical ficam em [guitar.md](guitar.md). Código: contas puras e tipos de acorde em `lib/pigchicken/guitar-ring.ts`; escala `GuitarRingScale` em `lib/pigchicken/instrument-scales.ts`; som, voo e casas que piscam em `lib/pigchicken/combat.ts` (`ringed`, `ringChords`, `cutRing`, `stepRing`); desenho `drawGuitarRing` em `components/pigchicken/draw/scale-fan.ts`. Testes em `tests/pigchicken-guitar-ring.cases.cjs`.

## 27/12, v2.41.0

O Violão tem duas escalas: **Violão vertical** (a de antes, a primeira) e **Violão horizontal**. Trocam como qualquer escala (Próxima variação, e a troca de item com “Incluir variações/escalas”). Vale em todos os Pátios e modos e para todos os players locais; qualquer instrumento pode ligá-las em Itens → Música → Escalas.

### O braço

- **Corda:** o alcance da mira. Cada corda é um anel em volta dela: a mais grave por fora, a mais aguda junto dela. Mais perto que o último anel ainda vale a mais aguda; além da borda, a mais grave.
- **Casa:** a direção da mira. As casas dão a volta no sentido do relógio a partir de baixo (a pestana, a linha branca): corda solta embaixo à esquerda, 3ª casa à esquerda, 6ª no alto, 9ª à direita.
- Notas, Afinação, Notas cromáticas e Notas da escala ressaltadas: como na vertical. Cordas (4 a 8) e Trastes (4 a 19) são próprios desta escala, em Escalas → Violão horizontal → Forma.
- **Teclas** (mira sem distância): a corda mais grave.
- **Slide:** a nota segue a direção da mira em volta da corda, sem trastes. **Nota sustentada:** mover a mira para dentro sobe até o Slide máximo e para fora desce; a Ligadura só vale na mesma corda.

### Acorde por estado

**Acorde** (`ItemDef.chordType`, em Itens → Música e em Dinâmica pelo estado, só com esta escala ligada): o acorde que sai com a nota da mira como base. Nesta escala ele diz sozinho quantas notas soam; Notas simultâneas, intervalos, Afastamento, Delay e Dedilhado ficam só para a vertical.

| Estado | Acorde | Estado | Acorde |
|---|---|---|---|
| Parado | Maior | Chocando | Com nona (add9) |
| Andando | Menor | Pulando | Sus4 |
| Correndo | Com sétima (7) | Voando | 6/9 |
| Agachado | Diminuto | Planando | Com sétima maior (7M) |
| Agachado andando | Menor com sétima (m7) | Slide | Só a quinta |
| Agachado correndo | Meio-diminuto (ø) | | |

- Outras opções: Uma nota, Do tom (a tríade que a tonalidade da zona tem ali), Aumentado, Sus2.
- O acorde é decidido no aperto. Com Notas cromáticas desligadas, cada nota vai para a mais próxima da escala da zona. Nota que passaria do topo do braço desce oitavas.
- **Tempo:** uma nota por **semínima** da música da zona, da base para cima; a primeira segue o No ritmo. **Correndo** (Correr segurado em qualquer estado, ou Correndo, Agachado correndo e Slide), todas juntas.
- **Batida (correndo):** o acorde de um arraste em Nota única soa como a mão que passa pelas cordas, uma nota a cada 22 ms (`RING_BRUSH`, `ringBrush`). Para dentro (em direção ao boneco) ou no sentido do relógio pela mesma corda, da grave para a aguda; para fora ou ao contrário, da aguda para a grave. Se mudar de corda e de casa, vale a corda. O aperto, sem arraste, continua com todas exatamente juntas.
- **Voo:** no arpejo cada nota sai quando soa, reta para onde ela mira naquele instante; juntas, abrem em leque de 12° entre uma e outra. O acorde inteiro gasta uma nota do pente.
- **Cancelamento:** tocar outro acorde, trocar de item ou de escala cancela as notas que faltavam; as que já soam continuam. Soltar Atirar não cancela.
- **Arpejador:** Repetir toca o acorde todo junto a cada passo; Subindo, Descendo etc. andam pelas notas do acorde na Velocidade do arpejo.

### Desenho

- A casa da mira fica acesa com o nome do acorde (C6/9) e as outras casas do acorde, contornadas. Cada casa **pisca** quando a sua nota soa e apaga em 0,45 s. As casas do acorde são as mais próximas da mira no braço. A escala não some (standby) enquanto há nota do acorde por sair.
- É interface, em 2D nos dois modos de desenho: a parte parada é pintada uma vez numa imagem e reaproveitada; por quadro só se desenham as casas acesas.

### Arrastar na Nota única (as duas escalas)

Com o Arpejador em **Nota única** e Atirar segurado, levar a mira para outra casa ou outra corda toca de novo, como um aperto novo (na horizontal, o acorde recomeça da casa nova). Não passa da Cadência do item, e voltar em menos de 0,12 s para a casa de onde acabou de sair não repete a nota. Só nas escalas do Violão, em qualquer instrumento que as use com disparo semiautomático; nas outras escalas segue uma nota por aperto. Com a Nota sustentada ligada vale a regra dela.

### Fichas salvas antes

Uma ficha do Violão sem Acorde recebe a escala horizontal ao lado da vertical e o acorde de cada estado; o resto fica como estava (`applySavedItem`).

Não conferido aqui: o som e a sensação em aparelho físico.

## Ideias futuras

- As casas do acorde também piscando na escala vertical.
