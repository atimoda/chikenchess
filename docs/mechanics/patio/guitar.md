# Pátio: Violão (escala Violão, afinações e Dedilhado)

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Código: contas puras do braço, das afinações, do acorde e do Dedilhado em `lib/pigchicken/guitar.ts`; escala `GuitarScale` em `lib/pigchicken/instrument-scales.ts` (número da forma `guitarFrets` em `scale-params.ts`, desenho `drawGuitar` em `components/pigchicken/draw/scale-fan.ts`); item `guitar` e os parâmetros `tuning` e `pick` em `lib/pigchicken/items.ts`; por estado em `stance-dynamics.ts` (`STANCE_PARAMS`); ligação em `lib/pigchicken/combat.ts` (`tones`, `shoot`, `stepPicks`). Testes em `tests/pigchicken-guitar.cases.cjs`.

## 10/12, v2.27.0

### Escala Violão

O braço do violão fica aberto dos dois lados dela: seis leques de cada lado, um por corda, e dentro de cada leque os degraus, que são os trastes.

- **Corda:** a altura para onde a mira aponta. De cada lado são 6 leques de 30°, do chão ao céu: o leque que aponta para baixo é a corda mais grave e o que aponta para cima é a mais aguda. Os dois lados são iguais (espelhados), então a mesma corda existe à esquerda e à direita.
- **Degrau (traste):** o alcance da mira. São **7 degraus** por padrão, em anéis: o mais perto dela é a **corda solta** e cada degrau para fora sobe **um grau da escala da zona** (a escala do ambiente ou da Zona sonora onde ela está). Todo degrau é uma nota do tom, com qualquer escala de zona (de 5, 6 ou 7 notas). Mais perto que o primeiro degrau ainda vale a corda solta; além da borda vale o último.
- **De uma corda para a outra:** sobe o intervalo que as cordas do violão têm entre si na **Afinação** do instrumento, contado em graus da escala da zona. Numa escala de sete notas vale o nome do intervalo: quarta = 3 graus, terça = 2 (maior ou menor, a que a escala tiver). Numa escala mais curta (pentatônica, blues), a nota da afinação que existe na escala vale ela mesma; a que não existe vira a nota mais próxima da escala (num empate, a de baixo).
- **Altura:** cada afinação tem a sua tônica (o Mi grave da afinação padrão, o Ré do Drop D, o Sol do Open G), e ela é a **tônica da zona**. A corda mais grave fica na oitava logo abaixo do centro do item. Numa zona em Mi menor a afinação padrão dá as cordas do violão de verdade (Mi2 Lá2 Ré3 Sol3 Si3 Mi4); em Dó maior, o mesmo desenho transposto dentro do tom (Dó2 Fá2 Si2 Mi3 Sol3 Dó4). O Registro (oitava) do item move o braço inteiro.
- **Teclas** (mira sem distância): vale a corda solta do leque da mira.
- **Subdivisão em duas notas por degrau (16/12, v2.32.0):** a linha da corda no meio de cada leque divide cada degrau em duas metades (nos dois lados espelhados): a metade de baixo toca a nota do degrau na escala da zona e a metade de cima toca **+1 semitom** com Notas cromáticas ligadas, ou o **próximo grau da escala da zona** com Notas cromáticas desligadas. Cada metade mostra seu próprio nome de nota no lado da mira e acende mais forte quando apontada.
- **Desenho** (camada Escalas, prévia do painel Escalas): os seis leques de cada lado, cada metade de degrau na cor do grau da sua nota (ou clara quando cromática fora da escala); o anel da corda solta é mais forte e as cordas graves têm a linha mais grossa. Os nomes das duas metades aparecem no lado da mira; a metade apontada ganha contorno branco mais forte e os degraus do acorde ganham contorno branco.
- **Forma:** **Degraus por corda** (4 a 12) fica em Escalas → Violão → Forma, com Salvar no game e Reverter para o padrão.
- **Escalas:** qualquer instrumento pode ligá-la em Itens → Música → Escalas. O Violão passa a ter só ela; as outras escalas continuam podendo ser ligadas nele no mesmo lugar.
- **Aim Assist:** a célula é o degrau (a corda e o traste da mira).

### Afinações

**Itens → Música → Afinação** (`ItemDef.tuning`, aparece nos instrumentos com a escala Violão ligada) e, por estado, em **Dinâmica pelo estado** (o “+” do estado, também só com a escala Violão). Trocar a afinação muda a relação de graus entre os leques; os degraus de cada corda continuam subindo um grau da zona.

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
| Parado, Andando, Correndo | 1 | a nota do degrau da mira |
| Agachado (parado, andando, correndo) | 2 | juntas, com o Rasgueado do item |
| Chocando | 3 | juntas, com o Rasgueado do item |
| Pulando, Voando, Planando | 4 | dedilhadas, uma semicolcheia entre cada |
| Slide | 4 | exatamente juntas (Rasgueado 0) |

- **Acorde:** a nota do degrau da mira é a fundamental e o baixo; as outras são o acorde dela na escala de sete notas dos acordes da zona, na abertura de um violão: 2 notas = fundamental e quinta; 3 = fundamental, quinta e décima (a terça uma oitava acima); 4 = fundamental, quinta, oitava e décima. Em Dó maior: Dó maior no Dó, Ré menor no Ré, Si diminuto no Si. Fundamental fora do tom: acorde maior. Nota que passaria do topo do braço desce oitavas até caber, sem repetir uma nota que o acorde já tem (o acorde continua com o número de notas pedido).
- **Dedilhado** (`ItemDef.pick`, Itens → Música → **Dedilhado**, em tempos da música da zona; padrão desligado; por estado em Dinâmica pelo estado): com mais de uma nota simultânea, as notas saem uma depois da outra com esse intervalo no andamento da zona, na ordem do acorde (o baixo primeiro), em vez de rasgueadas. Opções: Desligado (rasgueado), Fusa, Semicolcheia, Colcheia, Semínima. No Violão, Pulando, Voando e Planando usam **Semicolcheia**, a menor subdivisão da grade da música (a mesma do No ritmo).
- **Correr segurado:** o intervalo do Dedilhado cai pela metade (fusa no padrão do Violão), em qualquer estado dedilhado e em qualquer instrumento.
- **Som e notas em voo:** os sons do acorde dedilhado são todos agendados no aperto, com o atraso exato de cada um (não dependem da taxa de quadros). As notas que voam saem uma a uma, cada uma quando o seu som toca, do lugar onde o instrumento estiver e na direção em que ela mirar naquele instante.
- **Prioridades e exceções:** o Dedilhado não vale com Nota sustentada no clique, no pizzicato do violino nem em Tiro instantâneo; neles as notas saem juntas como antes. Com No ritmo ligado, a primeira nota espera a próxima semicolcheia (dentro da janela do item) e as outras seguem dela. Notas já agendadas continuam saindo mesmo que ela mude de estado ou solte Correr no meio; o intervalo é decidido no aperto.
- **Nota sustentada no clique** (se ligada no item): as regras de braço do Harpejji ([harpejji.md](harpejji.md)): ligadura só na mesma corda, mover a mira ao longo da corda muda de degrau em vez de deslizar, e arrastar entre as duas metades do mesmo degrau (para cima ou para baixo, nos dois lados) desliza continuamente entre as duas notas sem disparar outra nota.

### Recarga: cordas abafadas no ritmo

(19/12) O Violão recarrega uma nota por vez (60 notas, 0,2 s cada, herdado da Escopeta). Antes cada nota recarregada tocava a mesma nota do violão; agora, enquanto ele recarrega, saem batidas nas cordas abafadas (a mão segurando as cordas, como num rasgueado espanhol) nas semicolcheias do relógio da zona, num padrão de dois tempos: tapa no tempo, uma batida fantasma três semicolcheias depois, a batida abafada no tempo seguinte e outra fantasma logo antes do próximo tapa (`MUTE_PATTERN`, `muteStroke` em `lib/pigchicken/guitar-mute.ts`). A primeira semicolcheia da recarga sempre soa (uma fantasma onde o padrão pausa), para a recarga ser ouvida na hora. As batidas seguem o andamento da zona, não as notas recarregadas: atirar com algo carregado para a recarga e as batidas. A recarga por cartucho e o “fim da recarga” não tocam mais nota no Violão.

- Som: 19 batidas recortadas de uma gravação de violão abafado enviada em 19/12 (6 tapas, 5 abafadas, 8 fantasmas; duas fantasmas quase no ruído ficaram de fora), em `public/samples/chicken-guitar-mute-v1` (`accent-N`, `mute-N`, `ghost-N`), preparadas por `scripts/prepare-guitar-mute-recordings.py`. `sfx.ts` sorteia uma gravação do tipo sem repetir a anterior, até 25 cents acima ou abaixo, no volume do tipo (`MUTE_GAIN`: tapa 0,32, abafada 0,2, fantasma 0,12) e no volume das Armas do mixer. `parquinho.tsx` busca os arquivos quando o Violão está na asa (`preloadMutes`).
- Vale para todo instrumento com o Som Violão (voz `guitar`), em todo modo e player local (`stepMutes` em `combat.ts`, estado `muteSteps` por player). Os outros instrumentos de corda recarregam como antes.

### Fichas salvas antes

Uma ficha do Violão salva antes de 10/12 (no game, num Pátio ou no navegador) recebe do código a escala Violão, a tabela de estados nova, Notas simultâneas 1, Arpejador desligado, Notas da escala da zona e Volume pela distância sem variação; o resto da ficha (dano, cadência, pente, timbre) fica como estava (`applySavedItem`, reconhecida por ainda não ter Afinação). Fichas salvas depois valem como estão.

### Escopo

- Vale em todos os Pátios e modos (local, online, Templo, Campo minado), para todos os players locais. No online cada nota do dedilhado é enviada quando sai.
- **Reaproveitado para as outras cordas:** os anéis de traste do Harpejji (`fretRing`, `fretAt`, agora com a pestana como parâmetro), as regras de ligadura só na mesma corda e de bend para o lado, e o mecanismo de acorde das escalas (`cluster`). O **Dedilhado** é um número de todo instrumento: Balalaika, Harpejji, Harpa de Lira e os demais podem ligá-lo em Itens → Música ou por estado.
- Não conferido aqui: o som em aparelho físico (timbre do dedilhado e sensação do tempo). Os testes cobrem as notas, os atrasos e a saída das notas em voo.

## Ideias futuras

- Afinação como campo da Zona sonora ou da cena, para um trecho do mapa trocar a afinação sozinho (hoje só por estado, pela ficha ou por `setTuningEvent`).
- Capotraste (transpor o braço dentro da escala) e dedilhados com padrão próprio (ordem das cordas, como um arpejo de bossa).
