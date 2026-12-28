# Pátio: dinâmica pelo estado do boneco

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Comportamento atual; ideias futuras ficam fora daqui.

Código: regras puras em `lib/pigchicken/stance-dynamics.ts` (`DYNAMICS`, `DYNAMIC_VEL`, `dynamicGain`, `STANCES`, `stanceOf`, `bindStance`, `DEFAULT_STANCE_DYNAMICS`, `STANCE_PARAMS`, `defaultStances`, `cleanStances`, `withStanceSet`, `stanceItem`); a tabela de cada instrumento em `ItemDef.stances` (`lib/pigchicken/items.ts`, `stanceParamMeta`); aplicação em `lib/pigchicken/combat.ts` (`stance` e `seatJump` por player no `Loadout`, `staged`, `dynGain`, `noteVol`, getters `stance` e `dynamic`); painel em `components/pigchicken/stance-editor.tsx` (seção de `items-panel.tsx`); disco e marca na mira em `components/pigchicken/draw/volume-ring.ts`; a linha do Debug em `lib/pigchicken/stance-labels.ts` (`stanceModifiers`, com os nomes e valores que o painel também usa) e `components/pigchicken/draw/stance-debug.ts`. Testes: `tests/pigchicken-stance-dynamics.cases.cjs`.

O estado do boneco muda **o que** o instrumento toca (intervalos, registro, vibrato, duração), não o volume: desde 24/12 (v2.39.0) todos os estados tocam no mesmo volume por padrão. Até então o padrão ia de Pianississimo Chocando a Fortississimo no Slide.

## O que cada estado toca (24/12, v2.39.0)

Parado, Andando e Correndo tocam o instrumento como ele é (Correr só dobra o arpejo, o tremolo de rasgueado e o Dedilhado). Os outros estados, por classe (tabelas em `items.ts`: `crouchPair`, `LEFT_HAND`, `WIDE_SWAY`, `evenStances`):

| Instrumentos | Agachado (parado / andando / correndo) | Chocando | No ar e no Slide |
| --- | --- | --- | --- |
| Violão, na escala vertical ([guitar.md](guitar.md)); na horizontal, um [acorde por estado](guitar-ring.md) | 2 notas: décima / sexta / quinta | 3 notas: quinta e décima | 4 notas dedilhadas; no Slide, juntas |
| Harpejji ([harpejji.md](harpejji.md)) | 2 notas: sexta / terça / quinta | 3 notas: terça e sétima | Pulando, 4 notas; Voando e Planando, a nota e a oitava abaixo; Slide, 4 notas juntas |
| Balalaika ([balalaika.md](balalaika.md)) | com a corda solta: sexta / terça / quinta | com a corda solta: terça e quinta | Voando e no Slide, tremolo mais rápido |
| Harpa de lira | 2 notas: oitava / sexta / terça | 3 notas: oitava abaixo e quinta | Pulando, 4 notas em sequência rápida (0,04 s) |
| Teclado | 2 notas: terça / sexta / oitava | 3 notas: oitava abaixo e quinta | Planando, nota longa (1,5 s) |
| Hangdrum, Marimbula | 2 notas: oitava / quinta / terça | como é | Planando, nota longa (2 s e 1,6 s) |
| Piano de cauda | como é | Notas cromáticas ligadas | como é |
| [Clavemusicum](clavemusicum.md) | um acorde por estado | um acorde | um acorde |
| Violino | como é | como é | Planando, vibrato largo |
| Flauta, Flauta tripla | como é | como é | Planando, vibrato largo |
| Sax, Clarinete, Oboé, Fagote | como é | uma oitava abaixo | Planando, vibrato largo |
| Harmônica ([harmonica.md](harmonica.md)) | 2 furos | 3 furos | Planando, vibrato largo |
| Trompete, Trompa, Cimbasso | como é | uma oitava abaixo | Cimbasso: mais harmonia Voando e no Slide |
| Vuvuzela | como é | como é | Voando e no Slide, uma oitava acima |
| Tuba Iberian, Tuba Elgar, Trombones, Didgeridoo, Harpa de pedal, Bateria, Pandeiro | como é | como é | como é |
| Synth de mão ([hand-synth.md](hand-synth.md)) | o som muda em cada estado | idem | idem |

- Os sopros tocam sempre uma nota só (menos a Harmônica, cujos furos vizinhos são acordes).
- **Vibrato largo:** 28 cents a 4 Hz (Flauta tripla 3,5 Hz). Numa nota segurada (Nota sustentada no clique e o feixe do violino) o vibrato **acompanha o corpo**: entra quando ela começa a planar e volta ao do instrumento quando sai (`Held.setVibrato`, `heldNote`/`followVib` em `combat.ts`). As notas, os intervalos e o registro continuam os do ataque.
- **Força:** cada nota do acorde que acerta vale a [força fixa do Pátio](note-force.md); no Teclado as notas do acorde dividem a força, o empurrão e as Notas ao estourar de uma explosão (`share` em `shoot`).
- **Volume:** Forte em todos os estados (o volume que o instrumento tinha antes da dinâmica). Os Trombones e o Didgeridoo ficam em Mezzo-forte em todos: o volume deles não depende da mira, e em Forte tocariam sempre a gravação mais forte.
- **Fichas salvas antes** (`freshStances` em `items.ts`): numa tabela com pelo menos 6 dos 11 estados na dinâmica antiga, cada estado que ainda tem a dinâmica antiga passa para a nova, e os números que ninguém mudou, para os novos. O que foi personalizado fica.

## Debug (24/12, v2.39.0)

- Com **Ajustes → Debug** ligado, uma linha discreta no alto, ao centro, mostra o estado do boneco e o que está mudando no instrumento que ele segura: os números do estado diferentes dos do item, e também arpejo ou dedilhado em dobro (Correr), surdina fechada e válvulas da Vara, o Toot e a dinâmica, quando não é a de Parado. Sem nada mudando fica só o nome do estado, mais apagado.
- Uma linha por player local (na cor de cada um quando há mais de um; bots não aparecem), embaixo dos painéis do alto (Templo, partida, músicas). Sem instrumento na mão, ou sentado na Harpa de pedal e na Bateria, a linha some. Vale em todo modo do Pátio.

## 03/12, v2.23.0

### Escopo

- Todo instrumento que ela carrega, em qualquer escala (primária, quintas, tensão, espiral, campo harmônico, Hangdrum, Flauta tripla, Marimbula, Cordas soltas, Estrela e Bateria quando ligadas num instrumento de mão), e o Piano de cauda. Armas, esportivos, consumíveis e bastões não têm dinâmica.
- Parquinho, Templo e Vila, local e online, para cada player local, com qualquer controle.
- Sentada na Harpa de pedal ou na Bateria não há estado: as binds de movimento são do próprio instrumento (sustenido, peças) e ele toca como antes. Sentada num instrumento que toca a Estrela (o Piano de cauda) ou no Clavemusicum valem as binds, ver abaixo.

### Estados

O estado sai do que o motor diz do corpo dela a cada quadro (`stanceOf`), mais a velocidade e a bind Correr:

| Estado | Quando |
| --- | --- |
| Chocando | chocando (parada ou andando) ou preparando o salto de choque |
| Agachado | agachada parada, inclusive com Correr segurado parada ([movimento](../chicken/movement.md)) |
| Agachado andando | agachada acima de 5 px/s |
| Agachado correndo | agachada acima de 5 px/s com Correr segurado |
| Planando | no ar com Pular segurado, descendo |
| Parado | parada, olhando para cima, na parede, carregada ou num portal |
| Andando | andando |
| Correndo | correndo |
| Pulando | no ar sem Pular segurado, ou em queda rápida |
| Voando | no ar com Pular segurado, subindo (ou sem velocidade vertical) |
| Slide | deslizando |

- **Sentada no Piano de cauda** (`bindStance`): as binds valem como se ela se movesse: Pular é Pulando e, segurado por 0,3 s, Voando; Chocar é Chocando; Agachar é Agachado (com Esquerda ou Direita, Agachado andando; com Correr junto, Agachado correndo); Correr é Correndo; Esquerda ou Direita, Andando; nada, Parado. Ordem como no corpo: Pular primeiro, depois Chocar (a não ser com Agachar), Agachar, Correr. Planando e Slide não têm bind. **No Clavemusicum** têm: Pular segurado com Esquerda ou Direita é Planando, e Agachar com Correr, sem andar, é Slide.

### Volume

- Cada dinâmica tem um volume de nota (`DYNAMIC_VEL`): ppp 0,14, pp 0,24, p 0,36, mp 0,5, mf 0,65, f 0,8, ff 0,9, fff 1.
- **Forte é o volume que o instrumento tinha antes da dinâmica** (`dynamicGain` = volume da dinâmica ÷ o do Forte): ppp 17,5%, pp 30%, p 45%, mp 62,5%, mf 81%, f 100%, ff 112,5%, fff 125% do volume de antes.
- **Soma com as outras influências:** multiplica o que já mudava o volume, sem substituir: o Volume pela distância da mira ([músicas e instrumentos](songs.md)), a posição ao longo da corda nas Cordas soltas, a profundidade do gatilho na Estrela e a força de cada toque na Bateria. Vale para a nota do tiro, as notas simultâneas, os outros tubos da Flauta tripla, o rasgueado do Golpe, o arpejo ao arrastar da Harpa de lira e as notas do acumulador da Estrela (que guardam o volume com que foram tocadas).
- **Nota segurada:** na Nota sustentada no clique (Trompete, Trompa) e no feixe do violino, o volume acompanha o estado enquanto a nota soa: se o estado novo tem outra dinâmica, a nota cresce ou diminui (rampa de ~0,03 s). O timbre que depende da força (o filtro da Trompa) fica o do começo da nota.
- **Estrela:** o volume da nota é o da dinâmica (não o Forte como referência), como antes; o Volume pela distância não vale nela.
- **Online:** a dinâmica é do som de quem toca. Nos outros navegadores as notas dos outros players soam no volume fixo de sempre.

### Parâmetros por estado

- Além da dinâmica, cada estado pode trocar números do instrumento enquanto ela está nele (`STANCE_PARAMS`): Notas simultâneas (projéteis por tiro), os intervalos da 2ª à 4ª nota e o Afastamento entre elas (24/12; [chord-intervals.md](chord-intervals.md)), Delay entre as notas (antes Rasgueado), Cadência (desde 03/12; até 19/12 era a Velocidade do tremolo dos instrumentos com Tremolo de rasgueado, que agora segue a Velocidade do arpejo), Duração da nota, Registro (oitava), Velocidade do arpejo (desde 19/12 em notas por tempo da zona, `arpBeat`; [arpeggiator.md](arpeggiator.md)), Notas ao estourar, Vibrato natural (profundidade e velocidade), Tremolo, Velocidade da nota, Harmonia por nota, Paralisa, Recuo no ar e, desde 09/12 (v2.26.0), **Notas cromáticas** (ligadas ou desligadas: se o instrumento toca as notas de fora da escala da zona naquele estado; [harpejji.md](harpejji.md)). Desde 10/12 (v2.27.0), **Dedilhado** (o intervalo entre as notas simultâneas, em tempos da música da zona) e, nos instrumentos com a escala Violão ligada, **Afinação** ([guitar.md](guitar.md)). Os limites são os do painel Itens. Desde 09/12 (v2.26.0), num instrumento cujo Som é Synth, também os nove números do Synth (corte, ressonância e envelope do filtro, LFO, desafinação dos osciladores, sub-oscilador, distorção, eco): [hand-synth.md](hand-synth.md).
- O valor do estado vale no lugar do valor do item (`stanceItem`) para tudo que o combate lê dele naquele quadro: som, notas em voo e o desenho da escala (um Registro diferente desloca a escala desenhada). Uma nota já tocada ou em voo não muda (o vibrato e o volume de uma nota segurada, sim).
- **Padrão do jogo:** a tabela por classe no começo deste arquivo. Uma tabela salva antes de 09/12 ganha as Notas cromáticas dos estados que as têm no código (`applySavedItem`).

### Painel

- Itens → **Dinâmica pelo estado** (seção logo depois de Música, só em instrumentos; fora da Harpa de pedal e da Bateria): uma linha por estado com a lista da dinâmica (Pianississimo … Fortississimo) e um **+** que acrescenta um parâmetro àquele estado, começando no valor do próprio item. Cada parâmetro acrescentado vira um slider com um × para tirar.
- Um estado diferente do padrão do jogo fica amarelo com a setinha de voltar. Entra no Salvar no game, no Salvar no Pátio e no Reverter para o padrão como os outros campos da ficha (`stances` em `ITEM_FILE_KEYS`; os parâmetros de um estado são uma lista, guardada inteira nos níveis de `patio-tuning.ts`). Fichas salvas antes ficam com a tabela do código.

### Na mira

- O disco do Volume pela distância em volta da mira passa a mostrar o volume final (distância × dinâmica); o anel tracejado do máximo continua só quando a distância muda o volume. Desde 24/12, a marca da dinâmica (ppp … fff), embaixo do disco e no vão de baixo da Estrela, só aparece quando a tabela do instrumento tem mais de uma dinâmica; sem isso nem variação pela distância, o disco some. Num instrumento com o Som Synth (09/12) o disco mostra o quanto o filtro está aberto no estado atual, no lugar do volume.

## Limitações

- Os volumes de cada dinâmica, os intervalos e o vibrato de cada classe foram escolhidos por número, sem ouvir em aparelho; são ponto de partida para ajuste de ouvido.
- O feixe do violino toca uma nota só: não há notas duplas nele.
