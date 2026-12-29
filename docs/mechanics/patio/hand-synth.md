# Pátio: Synth de mão

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e da [dinâmica pelo estado do boneco](stance-dynamics.md). Comportamento atual; ideias futuras ficam no fim.

Código: números e patch (puro) em `lib/pigchicken/hand-synth.ts` (`SYNTH_VOICE`, `SYNTH_KEYS`, `SYNTH_DEFAULT`, `synthPatch`, `cutoffHz`, `resoLevel`, `driveLevel`, `synthOpen`); voz em `lib/pigchicken/hand-synth-voice.ts` (`buildHandSynth`, o eco do contexto), ligada no `case 'handSynth'` de `playNote` (`lib/pigchicken/synth.ts`; `Vibrato.synth`, `Held.setPatch`); item `handsynth` e a tabela `SYNTH_STANCES` em `lib/pigchicken/items.ts` (grupo Synth de `ITEM_PARAM_META`); os números entram em `STANCE_PARAMS` (`stance-dynamics.ts`); no `combat.ts`, `vibOf` leva o patch do estado em cada nota, `followPatch` faz a nota segurada acompanhar o estado e o getter `synthOpen` diz a abertura do filtro; disco da mira em `components/pigchicken/draw/volume-ring.ts`; painel em `items-panel.tsx` e `stance-editor.tsx`; arte em `lib/pigchicken/art.ts`. Testes: `tests/pigchicken-hand-synth.cases.cjs`.

## 09/12, v2.26.0

### A ideia

Nos outros instrumentos o estado do boneco muda o volume das notas ([stance-dynamics.md](stance-dynamics.md)). No Synth de mão ele muda o **timbre**: cada estado troca números do sintetizador (filtro, LFO, desafinação, sub, distorção, eco) e todos tocam no mesmo volume (a tabela dele tem Forte em todos os estados, o volume que o instrumento tem sem a dinâmica).

### O som

Um sintetizador subtrativo, feito com Web Audio:

- **Osciladores:** duas ondas dente de serra, uma um pouco acima e outra um pouco abaixo da nota (Desafinação dos osciladores), e uma quadrada uma oitava abaixo (Sub-oscilador).
- **Distorção:** os osciladores passam por uma saturação; o nível é compensado para a nota não saltar.
- **Filtro:** passa-baixa ressonante. O corte fica acima da nota tocada, então o timbre é o mesmo em qualquer altura: 0% deixa só o grave da nota, 100% deixa tudo (sete oitavas acima, até 16 kHz). A ressonância reforça a altura do corte (o nível é compensado). O envelope abre o filtro no começo de cada nota e fecha rápido (o estalo).
- **LFO:** abre e fecha o filtro sozinho (o wah), em ciclos por tempo da música da zona: 1 é uma vez por tempo, 4 são semicolcheias. Mudou o andamento da zona, mudou o LFO.
- **Eco:** parte da nota vai para um eco que repete a cada três quartos de tempo da zona (colcheia pontuada), cada repetição mais escura. Há um eco só para todas as notas do Synth.
- O Vibrato natural, o Tremolo e o Slide do item continuam valendo sobre a nota, como nos outros instrumentos.

### Os números (Itens → Synth)

| Número | Faixa | Padrão do Synth de mão |
| --- | --- | --- |
| Filtro: corte | 0 a 100% | 55% |
| Filtro: ressonância | 0 a 100% | 25% |
| Filtro: envelope | 0 a 100% (até 4 oitavas acima do corte) | 30% |
| LFO: profundidade | 0 a 100% (até 2,5 oitavas para cada lado) | 0% |
| LFO: velocidade | 0,25 a 8 por tempo | 2 |
| Desafinação dos osciladores | 0 a 50 cents | 8 |
| Sub-oscilador | 0 a 100% | 20% |
| Distorção | 0 a 100% | 0% |
| Eco | 0 a 100% | 15% |

- O grupo **Synth** aparece no painel Itens de qualquer instrumento cujo **Som** (Itens → Música) seja Synth. Trocar o Som de outro instrumento para Synth dá a ele esses números; a tabela de estados dele continua a dele.
- Entram no Salvar no game, no Salvar no Pátio e no Reverter para o padrão como os outros números da ficha.

### Estados

A tabela do Synth de mão (Itens → Dinâmica pelo estado). Só aparece o que o estado troca; o resto é o número do item.

| Estado | O que muda | Como soa |
| --- | --- | --- |
| Chocando | corte 12%, ressonância 10%, envelope 0, sub 70%, eco 0 | quase só o sub-grave, abafado |
| Agachado | corte 22%, ressonância 60%, envelope 10%, sub 50% | escuro e ressonante |
| Agachado andando | o de Agachado com ressonância 65% e LFO 35% a 2 por tempo | wah lento |
| Agachado correndo | o de Agachado com ressonância 70% e LFO 50% a 4 por tempo | wah em semicolcheias |
| Planando | corte 45%, envelope 0, desafinação 18, eco 55% | macio, largo, com muito eco |
| Parado | nada | o som do item |
| Andando | corte 60%, LFO 12% a 1 por tempo | um pouco mais aberto, respirando |
| Correndo | corte 70%, ressonância 35%, LFO 30% a 4 por tempo | aberto e pulsando |
| Pulando | corte 80%, ressonância 55%, envelope 70% | cada nota estala |
| Voando | corte 90%, LFO 10%, desafinação 28, eco 40% | bem aberto e largo, com eco |
| Slide | corte 100%, ressonância 45%, LFO 40% a 8 por tempo, desafinação 35, distorção 70% | tudo aberto, rasgado |

- O **+** de cada estado oferece os nove números do Synth (só em instrumento com o Som Synth) além dos números de sempre. A lista da dinâmica continua ali: escolher outra que não Forte faz aquele estado mudar também o volume.
- **Nota segurada:** com Atirar segurado (Nota sustentada no clique), mudar de estado leva a nota que está soando para o som do estado novo, deslizando em cerca de 0,1 s, sem tocar de novo. O envelope do filtro é só do começo da nota. Vale também no feixe do violino com o Som Synth.
- Nota tocada sem segurar: sai com o som do estado em que ela estava ao tocar, e fica assim.

### O instrumento

- Família Sintetizadores, ficha da Pistola (som de equipar e de troca de escala da Pistola), as cinco escalas de sempre, notas da escala da zona, arpejador desligado, nota de 0,3 s, 8 por segundo, pente de 48 notas que voltam sozinhas, projétil dano 12, velocidade 950. **Nota sustentada no clique** e **Ligadura** ligadas, sem Fôlego, Slide máximo 2 semitons, sem vibrato, sem Volume pela distância (1 a 1). Recuo no ar 60.
- Segurado nas duas asas, desenhado a 1,6 × (**Tamanho no boneco**, desde 29/12, v2.42.1; [held-items.md](held-items.md)). Mira espacial: anel de teclas. Almas: conta como teclas (item e voz). Rebate: eco pontuado.
- **Na mira:** o disco em volta da retícula mostra o quanto o filtro está aberto no estado atual (o Corte), no lugar do volume. A marca da dinâmica só aparece quando o estado não é Forte.
- Não tem suporte no Pátio padrão: entra por Suporte (Modo editor → Instrumentos), Baú (Um instrumento) ou Item solto. Na Sala de armas e instrumentos fica na estante de cordas, teclas e percussão (migração `202612090001_example_layouts.sql`; [lobbies.md](lobbies.md)).
- **Limite do inventário:** de 43 para 46 itens, com os três instrumentos de 09/12, o Didgeridoo, o Harpejji e o Synth de mão ([items.md](items.md)).
- **Online:** as notas chegam aos outros como notas comuns de instrumento; nos outros navegadores elas tocam com o som padrão do Synth (o da tabela acima em Parado, a 120 BPM), sem os estados de quem toca.
- Vale para todos os players locais no Parquinho, Templo e Vila, com qualquer controle.

## Limitações

- Os números de cada estado foram escolhidos e medidos por número (volume parecido entre os estados e brilho crescente de Chocando ao Slide numa renderização fora do jogo), sem ouvir em aparelho físico: são ponto de partida para ajuste de ouvido no painel.
- O custo de CPU da voz (quatro osciladores, saturação e filtro por nota) não foi medido em celular.

## Ideias para depois (não implementadas)

- Levar o estado de quem toca para os outros navegadores.
- O alcance da mira mexendo num número do Synth (o corte, por exemplo), como o Volume pela distância.
- Outras formas de onda e um segundo LFO na afinação.
