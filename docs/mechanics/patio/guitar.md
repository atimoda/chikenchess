# Pátio: Violão (escala Violão, afinações e Dedilhado)

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Código: contas puras do braço, das afinações, do acorde, do tremolo e do Dedilhado em `lib/pigchicken/guitar.ts`; escala `GuitarScale` em `lib/pigchicken/instrument-scales.ts` (números da forma `guitarStrings` e `guitarFrets` em `scale-params.ts`, desenho `drawGuitar` em `components/pigchicken/draw/scale-fan.ts`); item `guitar` e os parâmetros `tuning` e `pick` em `lib/pigchicken/items.ts`; por estado em `stance-dynamics.ts` (`STANCE_PARAMS`); ligação em `lib/pigchicken/combat.ts` (`tones`, `shoot`, `stepPicks`). Testes em `tests/pigchicken-guitar.cases.cjs`.

## 10/12, v2.27.0

### Escala Violão

O braço do violão fica aberto dos dois lados dela: um leque por corda de cada lado, e dentro de cada leque as casas (trastes).

- **Corda:** a altura para onde a mira aponta. De cada lado as cordas dividem o semicírculo do chão ao céu em leques iguais (6 cordas = 6 leques de 30°). **À direita dela** o leque que aponta para baixo é a corda mais grave e o que aponta para cima a mais aguda; **à esquerda é invertido** (19/12, v2.35.0): a corda mais grave fica no alto e a mais aguda embaixo, como o braço de um violão visto de frente quando ela vira.
- **Casa (traste):** o alcance da mira, em anéis. São **12 casas** por padrão (19/12; antes 7): a mais perto dela é a **corda solta** e cada uma para fora sobe uma casa. Mais perto que a primeira ainda vale a corda solta; além da borda vale a última. Cada casa é uma nota só (19/12: as duas metades de cada casa, de 16/12, foram retiradas).
- **Com Notas cromáticas ligadas** (o padrão do Violão; 19/12, v2.35.0): é um braço de violão de verdade. Cada casa sobe **um semitom** e as cordas soltas são as notas reais da Afinação, fixas, qualquer que seja a zona: na afinação padrão, com o Registro do Violão, Mi2 Lá2 Ré3 Sol3 Si3 Mi4 (Drop D: Ré2 Lá2 Ré3 Sol3 Si3 Mi4). O Registro (oitava) do item move o braço inteiro por oitavas (a corda mais grave fica na oitava logo abaixo do centro do item). As notas da escala da zona aparecem ressaltadas (ver **Notas da escala ressaltadas** abaixo); nenhuma nota muda por isso.
- **Com Notas cromáticas desligadas:** como antes, cada casa sobe **um grau da escala da zona**, então toda casa é uma nota do tom. De uma corda para a outra sobe o intervalo que as cordas do violão têm entre si na Afinação, contado em graus da escala da zona (numa escala de sete notas vale o nome do intervalo: quarta = 3 graus, terça = 2; numa mais curta, a nota da afinação que existe na escala vale ela mesma e a que não existe vira a mais próxima, no empate a de baixo). Cada afinação tem a sua tônica (o Mi grave da padrão, o Ré do Drop D, o Sol do Open G), e ela é a **tônica da zona**: em Mi menor a padrão dá Mi2 Lá2 Ré3 Sol3 Si3 Mi4; em Dó maior, o mesmo desenho dentro do tom (Dó2 Fá2 Si2 Mi3 Sol3 Dó4).
- **Cordas** (19/12, v2.35.0): de 4 a 8, padrão 6. Menos de 6 tiram as mais agudas (4 cordas = as quatro graves, como um baixo). A 7ª corda fica uma quarta abaixo da mais grave (o Si grave do violão de 7 cordas, em qualquer afinação: uma quarta abaixo da corda mais grave dela) e a 8ª uma quarta acima da mais aguda. Vale nos dois modos (cromático e da escala da zona).
- **Teclas** (mira sem distância): vale a corda solta do leque da mira.
- **Desenho** (camada Escalas, prévia do painel Escalas): os leques dos dois lados, cada casa uma célula; o anel da corda solta é mais forte e as cordas graves têm a linha mais grossa. No braço cromático, as casas com nota da escala da zona ficam na cor do grau e as outras claras e bem apagadas (com Notas da escala ressaltadas desligada todas ficam iguais, claras). Sem Notas cromáticas toda casa é do tom e fica na cor do grau. Os nomes das notas aparecem no lado da mira; a casa apontada ganha o contorno branco mais forte e as outras casas do acorde contorno branco.
- **Forma:** **Cordas** (4 a 8) e **Trastes** (4 a 19; antes “Degraus por corda”, 4 a 12) ficam em Escalas → Violão → Forma, com Salvar no game e Reverter para o padrão (que volta as duas para 6 e 12).
- **Escalas:** qualquer instrumento pode ligá-la em Itens → Música → Escalas. Desde 27/12 (v2.41.0) ela se chama **Violão vertical** e o Violão tem também a [Violão horizontal](guitar-ring.md); as outras escalas continuam podendo ser ligadas nele no mesmo lugar.
- **Aim Assist:** a célula é a casa (a corda e o traste da mira).

### Notas da escala ressaltadas

(19/12, v2.35.0) Opção do item em Itens → Música, logo abaixo de Notas cromáticas (`ItemDef.scaleMarks`, padrão ligada), que só aparece com Notas cromáticas ligadas e com uma das escalas Violão, Harpejji, Estrela (Piano de cauda) ou Cordas soltas. Ligada, o desenho da escala destaca as notas da escala da zona entre as outras: no Violão e no Harpejji as casas da escala ficam na cor do grau e as outras claras e apagadas; na Estrela as notas fora da escala aparecem com a transparência de Notas fora da escala; nas Cordas soltas as cordas cuja nota não está na escala da zona ficam mais apagadas. Desligada, todas as notas aparecem iguais. Não muda nenhuma nota tocada. Com Notas cromáticas desligadas a opção some e vale o desenho de sempre (o das notas da escala).

### Nota única: a nota segurada, tremolo e ligadura

**Desde 24/12 (v2.39.0) a Nota única do Violão é uma nota simples**, tocada como as outras notas dele (a mesma gravação, com o decaimento natural); com Atirar segurado, arrastar a mira para outra casa ou corda toca de novo (27/12: [guitar-ring.md](guitar-ring.md)): a **Nota sustentada no clique** vem desligada. Ligando-a em Itens → Música volta o comportamento descrito aqui.

(19/12, v2.35.0) Com a **Nota sustentada no clique** ligada: **Ligadura** ligada e Slide máximo 1 semitom, e o Arpejador em **Nota única** ([arpeggiator.md](arpeggiator.md)):

- **Segurar e soltar:** a nota da casa soa enquanto Atirar está segurado e para quando é solto.
- **Tremolo na mesma casa:** com a nota soando, mover a mira de lado dentro do leque da corda (atravessando a corda) dobra a nota até **1 semitom** (o Slide máximo do item): na direção da corda mais aguda ela sobe, na direção da mais grave desce, nos dois lados dela. Há uma pequena zona morta perto de onde a nota começou; a dobra inteira chega um pouco antes da borda do leque (9/10 do caminho; pelo menos um quarto de leque, se a nota começou perto da borda). Voltar desfaz a dobra. (`acrossBend` em `guitar.ts`; `across` na escala; `stepSustain` em `combat.ts`.)
- **Outra casa na mesma corda:** com Atirar segurado, a nota nova é ligada à anterior, sem ataque (Ligadura).
- **Outra corda:** um ataque novo.
- Mover a mira ao longo da corda não desliza a nota: muda de casa.

### Slide: bottleneck

(19/12, v2.35.0) Com o Arpejador em **Slide** no Violão (o feixe), a nota segue o alcance da mira ao longo da corda **sem trastes**, como um bottleneck: no braço cromático um semitom por casa, contínuo entre uma casa e a seguinte (o meio de cada casa é a nota dela); sem Notas cromáticas, de um grau da escala da zona ao seguinte. Passar para a corda vizinha toca uma nota nova (ataque); dentro da mesma corda o som só desliza. A cor e a harmonia do feixe seguem a casa da mira. (`glideNote` na escala; `stepBeam` em `combat.ts`, estado `beamCell` por player.)

### Afinações

**Itens → Música → Afinação** (`ItemDef.tuning`, aparece nos instrumentos com a escala Violão ligada) e, por estado, em **Dinâmica pelo estado** (o “+” do estado, também só com a escala Violão). Trocar a afinação muda as notas das cordas soltas (no braço cromático) ou a relação de graus entre os leques (sem Notas cromáticas, onde as casas de cada corda continuam subindo um grau da zona).

| Afinação | Cordas (grave → aguda) | Tônica |
|---|---|---|
| Padrão | E A D G B E | Mi (6ª corda) |
| Drop D | D A D G B E | Ré |
| Double drop D | D A D G B D | Ré |
| DADGAD | D A D G A D | Ré |
| Open D / Open E | D A D F♯ A D | Ré |
| Open G / Open A | D G D G B D | Sol (5ª corda) |
| Open C | C G C G C E | Dó |
| Quartas | E A D G C F | Mi |

- Numa afinação aberta as cordas soltas formam o acorde da tônica da zona, maior ou menor conforme a escala dela.
- Afinações que só transpõem todas as cordas juntas (meio tom abaixo, Ré padrão, Drop C) não estão na lista: como a tônica acompanha a zona, soariam iguais às que já estão. Pelo mesmo motivo Open E divide a entrada com Open D, e Open A com Open G.
- **Eventos do jogo:** `setTuningEvent(afinação, item?)` (`lib/pigchicken/guitar.ts`) troca a afinação por cima da ficha e do estado: a do instrumento indicado ou, sem item, a de todos os que estão na escala Violão. `setTuningEvent(null, item?)` devolve a da ficha e `clearTuningEvents()` desfaz todos. O evento do instrumento vale antes do evento geral. Não é salvo: dura enquanto a página está aberta. Hoje nenhum evento do jogo chama essa função; ela é o ponto de entrada para os que vierem.

### Notas pelo estado do boneco

Tabela de estados do Violão no padrão do jogo ([stance-dynamics.md](stance-dynamics.md)). Todos os estados tocam **Forte** e o Volume pela distância do Violão não varia mais (o alcance da mira escolhe o traste): não há diferença de volume entre os estados.

| Estado | Notas | Como saem |
|---|---|---|
| Parado, Andando, Correndo | 1 | a nota da casa da mira |
| Agachado parado | 2: décima | uma depois da outra, com o Delay e o Afastamento do item |
| Agachado andando | 2: sexta | idem |
| Agachado correndo | 2: quinta | idem |
| Chocando | 3: quinta e décima | idem |
| Pulando, Voando, Planando | 4 | dedilhadas, uma semicolcheia entre cada |
| Slide | 4 | exatamente juntas (Delay 0) |

Os intervalos, o Afastamento entre as notas e o Delay entre as notas são configuráveis por item e por estado (24/12): [chord-intervals.md](chord-intervals.md). Pente de 120 notas (24/12; antes 60).

O Afastamento entre as notas (18°, 12° nos acordes de 4) é o leque dos acordes, e o cone da mira o acompanha: com uma nota só ela sai exatamente na mira e o cone fecha (24/12, v2.38.1; `spread` em `combat.ts`). Vale para todo instrumento com mira em cone. No Dedilhado, um acorde com menos notas que projéteis também abre centrado na mira.

- **Acorde (notas em Automático):** a nota da casa da mira é a fundamental e o baixo; as outras são o acorde dela na escala de sete notas dos acordes da zona, na abertura de um violão: 2 notas = fundamental e quinta; 3 = fundamental, quinta e décima (a terça uma oitava acima); 4 = fundamental, quinta, oitava e décima. Em Dó maior: Dó maior no Dó, Ré menor no Ré, Si diminuto no Si. Fundamental fora do tom: acorde maior. Nota que passaria do topo do braço desce oitavas até caber, sem repetir uma nota que o acorde já tem (o acorde continua com o número de notas pedido).
- **Dedilhado** (`ItemDef.pick`, Itens → Música → **Dedilhado**, em tempos da música da zona; padrão desligado; por estado em Dinâmica pelo estado): com mais de uma nota simultânea, as notas saem uma depois da outra com esse intervalo no andamento da zona, na ordem do acorde (o baixo primeiro), em vez do Delay entre as notas. Opções: Desligado (vale o Delay), Fusa, Semicolcheia, Colcheia, Semínima. No Violão, Pulando, Voando e Planando usam **Semicolcheia**, a menor subdivisão da grade da música (a mesma do No ritmo).
- **Correr segurado:** o intervalo do Dedilhado cai pela metade (fusa no padrão do Violão), em qualquer estado dedilhado e em qualquer instrumento.
- **Som e notas em voo:** os sons do acorde dedilhado são todos agendados no aperto, com o atraso exato de cada um (não dependem da taxa de quadros). As notas que voam saem uma a uma, cada uma quando o seu som toca, do lugar onde o instrumento estiver e na direção em que ela mirar naquele instante.
- **Prioridades e exceções:** o Dedilhado não vale com Nota sustentada no clique, no pizzicato do violino nem em Tiro instantâneo; neles as notas saem juntas como antes. Com No ritmo ligado, a primeira nota espera a próxima semicolcheia (dentro da janela do item) e as outras seguem dela. Notas já agendadas continuam saindo mesmo que ela mude de estado ou solte Correr no meio; o intervalo é decidido no aperto.
- **Nota sustentada no clique:** desligada por padrão desde 24/12; ver **Nota única** acima. Ligada, vale o que segue. Com mais de uma nota simultânea (agachado, chocando, no ar), o acorde inteiro fica soando enquanto Atirar está segurado.

### Som gravado: violão de nylon

(19/12, v2.35.0) O Som Violão (voz `guitar`) toca gravações de um violão clássico de nylon no lugar do som sintetizado: o banco inteiro do “Spanish classical guitar” do FreePats (CC0), 48 notas de Sol1 a Dó6, em `public/samples/chicken-nylon-v1` (`nylon-<nota MIDI>`, preparadas por `scripts/prepare-nylon-recordings.py`; números em `lib/pigchicken/guitar-samples.ts`). As notas que a fonte não tem (Fá♯2, Sol♯2, Lá♯2, Dó♯3, Ré♯3) e as fora dela tocam a gravação mais próxima afinada (`nylonPick`; no empate, a de baixo), com a afinação medida de cada gravação corrigida.

- **Nota tocada** (sem Nota sustentada): soa como foi gravada, com o decaimento natural, até três vezes a Duração da nota (pelo menos 0,8 s) ou até a gravação acabar (`nylonRing`), e então é abafada em ~0,1 s.
- **Nota segurada** (com a Nota sustentada no clique ligada): soa com o decaimento natural enquanto Atirar está segurado e é abafada ao soltar. O tremolo, a ligadura e o Slide deslizam a afinação da gravação (`setPitch`).
- **Ligadura:** a nota ligada entra um pouco depois do ataque da gravação, com fade-in curto, sem o toque da corda.
- **Força:** mais fraca é mais baixa e um pouco mais escura (passa-baixa que fecha com a força).
- **Carregamento:** os arquivos são buscados na primeira nota ou quando o Violão está na asa (`preloadStrings`, chamado por `parquinho.tsx`); até ficarem prontos, ou se não carregarem, toca a voz sintetizada de antes. Código em `lib/pigchicken/guitar-play.ts`, ligado em `playNote` de `synth.ts`.
- Vale para todo instrumento com o Som Violão, em todo modo, player local e para as notas dos outros jogadores no online. Não conferido aqui em aparelho físico (timbre e volume ao lado dos outros instrumentos).

### Recarga: um tapa nas cordas abafadas

(24/12, v2.39.0) O Violão recarrega uma nota por vez, mas soa **uma vez só, no início** de cada recarregamento: um tapa nas cordas abafadas (`muteSlap`). As notas que voltam depois, na recarga ou sozinhas com o tempo, não fazem som. De 19/12 a 24/12 era um padrão de batidas nas semicolcheias da zona enquanto recarregava.

- Som: sorteia uma das 6 gravações de tapa sem repetir a anterior, até 25 cents acima ou abaixo, no volume `MUTE_GAIN` e no das Armas do mixer (`lib/pigchicken/guitar-mute.ts`, `sfx.ts`). Os arquivos ficam em `public/samples/chicken-guitar-mute-v1` (`accent-N`; as batidas `mute-N` e `ghost-N` não são mais usadas), de `scripts/prepare-guitar-mute-recordings.py`; `parquinho.tsx` os busca quando o Violão está na asa (`preloadMutes`).
- Vale para todo instrumento com o Som Violão (voz `guitar`), em todo modo e player local. Os outros instrumentos de corda recarregam como antes.

### Fichas salvas antes

Uma ficha do Violão salva antes de 10/12 (no game, num Pátio ou no navegador) recebe do código a escala Violão, a tabela de estados nova, Notas simultâneas 1, Arpejador desligado, Notas da escala da zona e Volume pela distância sem variação; o resto da ficha (dano, cadência, pente, timbre) fica como estava (`applySavedItem`, reconhecida por ainda não ter Afinação). Fichas salvas depois valem como estão.

### Escopo

- Vale em todos os Pátios e modos (local, online, Templo, Campo minado), para todos os players locais. No online cada nota do dedilhado é enviada quando sai.
- **Reaproveitado para as outras cordas:** os anéis de traste do Harpejji (`fretRing`, `fretAt`, agora com a pestana como parâmetro), as regras de ligadura só na mesma corda e de bend para o lado, e o mecanismo de acorde das escalas (`cluster`). O **Dedilhado** é um número de todo instrumento: Balalaika, Harpejji, Harpa de Lira e os demais podem ligá-lo em Itens → Música ou por estado.
- Não conferido aqui: o som em aparelho físico (timbre do dedilhado e sensação do tempo) e o desenho no navegador. Os testes cobrem as notas, os atrasos, a saída das notas em voo, o tremolo, a ligadura e o Slide.

## Ideias futuras

- Afinação como campo da Zona sonora ou da cena, para um trecho do mapa trocar a afinação sozinho (hoje só por estado, pela ficha ou por `setTuningEvent`).
- Capotraste (transpor o braço dentro da escala) e dedilhados com padrão próprio (ordem das cordas, como um arpejo de bossa).
