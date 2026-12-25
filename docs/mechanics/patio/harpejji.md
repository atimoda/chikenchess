# Pátio: Harpejji (e a escala Harpejji) e as Notas cromáticas

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Código: contas puras do braço em `lib/pigchicken/harpejji.ts`; escala `HarpejjiScale` em `lib/pigchicken/instrument-scales.ts` (números da forma `boardStrings` e `boardFrets` em `scale-params.ts`, desenho `drawHarpejji` em `components/pigchicken/draw/scale-fan.ts`); item `harpejji` e o parâmetro `chromatic` em `lib/pigchicken/items.ts`; geometria das cordas emprestada do Violão (`guitarStringPos`, `guitarAcross`, `acrossBend` em `lib/pigchicken/guitar.ts`); ligação em `lib/pigchicken/combat.ts` (`tones(d).ties/across/glide`, `Sustain.x0`, `chromaticOff`, `aimFree`); `snap` do regente em `lib/pigchicken/music.ts`; voz `harpejji` em `lib/pigchicken/synth.ts`; arte em `lib/pigchicken/art.ts`. Testes em `tests/pigchicken-harpejji.cases.cjs`. Comportamento atual; ideias futuras ficam no fim.

## 09/12, v2.26.0; fiel ao U12 — 19/12, v2.35.0

### Escala Harpejji

O Harpejji de verdade é um instrumento de cordas tocado por toque (tapping), com as cordas afinadas em tons inteiros e trastes em semitons: o mesmo desenho de mão serve em qualquer tom. Desde 19/12 a escala segue o modelo **U12**, com as notas reais.

- **Cordas:** como no Violão ([guitar.md](guitar.md)), um leque por corda **de cada lado dela**, do chão ao céu (12 cordas = 12 leques de 15° por lado). À direita a mais grave aponta para baixo e a mais aguda para cima; **à esquerda é invertido** (a mais grave no alto). As cordas são desenhadas como linhas saindo dela, como na Harpa. Cada corda fica um **tom inteiro** acima da anterior.
- **Trastes:** o alcance da mira, em anéis: o mais perto dela é o mais grave e cada anel para fora sobe um **semitom**. São **15 trastes** por padrão. Perto demais do ombro vale o primeiro; além da borda, o último.
- **Notas reais, qualquer que seja a zona:** as 12 cordas são Dó2 Ré2 Mi2 Fá♯2 Sol♯2 Lá♯2 Dó3 Ré3 Mi3 Fá♯3 Sol♯3 Lá♯3 e o último traste da corda mais aguda é Dó5 (37 notas, três oitavas). O Registro (oitava) do item move o braço inteiro (a corda mais grave é o Dó duas oitavas abaixo do centro do item). Ir duas cordas adiante e voltar dois trastes repete a mesma nota.
- **Casas brancas e pretas:** como no Harpejji de verdade, as casas das notas naturais (Dó Ré Mi Fá Sol Lá Si) são brancas e as dos acidentes pretas, as duas translúcidas.
- **Notas da escala ressaltadas** (opção do item, padrão ligada): as casas da escala da zona ganham por cima a cor do grau; desligada, ficam só as brancas e pretas.
- **Teclas** (mira sem distância): em cada corda vale o traste mais grave que seja da escala da zona.
- **Várias notas** (Notas simultâneas, `pellets`): um desenho de acorde a partir da casa da mira, que é a fundamental. As outras notas são terças empilhadas dentro da escala de sete notas dos acordes da zona (em Dó maior: Dó maior no Dó, Ré menor no Ré, Si diminuto no Si). Duas notas: fundamental e quinta. Três: a tríade. Quatro: com a sétima. Fundamental fora do tom: acorde maior, com sétima menor a partir de quatro notas. Nota que passaria do topo do braço desce uma oitava.
- **Desenho** (camada Escalas, prévia do painel Escalas): os leques dos dois lados com as casas brancas e pretas, as cordas em linhas; os nomes das notas no lado da mira; a casa da mira com contorno branco forte e as outras casas do acorde com contorno branco.
- **Forma:** **Cordas** (8 a 24 por lado, padrão 12) e **Trastes** (4 a 24, padrão 15; antes 2 a 8, padrão 4) ficam em Escalas → Harpejji → Forma, com Salvar no game e Reverter para o padrão.
- **Escalas:** qualquer instrumento pode ligá-la em Itens → Música → Escalas.
- (19/12) Saíram: as cordas em volta dela num círculo inteiro, a tônica da zona no primeiro traste e as duas metades de cada casa (16/12).

### Como se toca (com Nota sustentada no clique)

Como no Violão com a Nota sustentada ligada ([guitar.md](guitar.md#nota-única-a-nota-segurada-tremolo-e-ligadura)):

- **Toque:** apertar Atirar toca a casa da mira e a nota fica soando enquanto segura; soltar para ([sustain-note.md](sustain-note.md)).
- **Ligadura só na mesma corda:** com Atirar segurado, mudar de traste na mesma corda emenda a nota nova sem ataque (hammer-on para fora, pull-off para dentro). Passar para **outra corda** é um toque novo, com ataque.
- **Tremolo atravessando a corda (19/12):** mover a mira de lado dentro do leque da corda dobra a nota até o Slide máximo (1 semitom): para cima na direção da corda mais aguda, para baixo na da mais grave. Antes só subia.
- **Slide:** com o Arpejador em Slide, a nota segue o alcance ao longo da corda sem trastes, e só a troca de corda toca uma nota nova.
- Mexer a mira ao longo da corda muda de traste.

### Notas cromáticas (qualquer instrumento)

- **Itens → Música → Notas cromáticas** (`ItemDef.chromatic`). **Ligado** (padrão de todos os instrumentos que já existiam): o instrumento toca todas as notas que a escala dele tem. **Desligado:** uma nota fora da escala da zona (a escala do ambiente ou da Zona sonora onde ela está) é trocada pela nota da escala **mais próxima**; num empate, a de baixo.
- **Por estado:** entra na lista de parâmetros de Itens → Dinâmica pelo estado ([stance-dynamics.md](stance-dynamics.md)), mostrado como “ligadas” ou “desligadas”. Assim um instrumento pode abrir as notas de fora só em alguns estados.
- **Onde vale:** em tudo que o instrumento toca pela mira: clique, nota sustentada, arpejo ao arrastar, a Estrela (cada casa tocada ou arrastada), as Cordas soltas (o sustenido e o bemol além das pontas da corda) e a Mira assistida. Nas escalas que já só têm notas da zona (leque, quintas, espiral, Gaita…) nada muda. O bend e o vibrato continuam livres.
- **Desenho com as cromáticas desligadas:** no Harpejji as casas de fora da escala ficam quase vazias e a casa da mira mostra a nota que vai soar, com a casa dessa nota acesa junto. Na Estrela as casas de fora da escala ficam ainda mais apagadas (a opacidade de Notas fora da escala cai para 35% do valor).
- **Notas da escala ressaltadas (19/12, v2.35.0):** com Notas cromáticas ligadas, a opção do item (padrão ligada) pinta as casas da escala da zona na cor do grau por cima das brancas e pretas; desligada, ficam só as brancas e pretas. Vale também nas Cordas soltas (as cordas fora da escala da zona ficam mais apagadas). Regras em [guitar.md](guitar.md#notas-da-escala-ressaltadas).
- **Acordes do Harpejji com as cromáticas desligadas:** a fundamental é a nota trocada, então o acorde é sempre um acorde do tom.
- **Padrão do jogo:** Harpejji ligado em todos os estados (19/12; antes só Chocando e Planando), como um instrumento cromático. **Piano de cauda** desligado, ligado só **Chocando** ([star-scale.md](star-scale.md)). Os outros instrumentos ficam ligados, como antes.
- **Fichas já salvas:** uma ficha do Piano de cauda salva no game ou num Pátio antes desta versão ganha a regra nova (o estado Chocando com as cromáticas) sem perder o resto da tabela de estados.

### O instrumento

- Família Cordas, ficha da Pistola (som de equipar e de troca de escala da Pistola), escala Harpejji como única escala, Arpejador em Nota única, nota de 1,5 s, 10 por segundo, pente de 80 notas que voltam sozinhas, projétil dano 12, velocidade 900. **Nota sustentada no clique** e **Ligadura** ligadas, Slide máximo 1 semitom, sem vibrato natural, sem Volume pela distância (1 a 1: o alcance escolhe o traste, a força vem do estado).
- **Som (24/12):** gravado (voz `harpejji`): guitarra elétrica semiacústica limpa, com o dedo batendo a corda no traste, sem palheta (hammer-on), que é o jeito de tocar um Harpejji. **Não é um Harpejji**: não foi achada gravação de um, com notas isoladas, que o jogo possa usar. São 44 notas, todos os semitons de Mi2 a Si5, do “Black And Green Guitars” da Karoryfer (CC0), em `public/samples/chicken-tapped-v1` (`tap-<nota MIDI>`, preparadas por `scripts/prepare-harpejji-recordings.py`; números em `lib/pigchicken/harpejji-samples.ts`), com a afinação medida de cada uma corrigida. As notas fora da faixa (Dó2 a Mi♭2, as quatro mais graves do braço, e as de Dó6 para cima) tocam a gravação da ponta, afinada.
  - A nota tocada, a segurada, a ligada, o volume, o Slide e o tremolo valem como no [som gravado do Violão](guitar.md) (o mesmo tocador, `playStringSample`).
  - **Carregamento:** os arquivos são buscados na primeira nota ou quando o Harpejji está na asa do primeiro player (`preloadStrings`); enquanto não chegam, ou se falharem, toca a voz sintetizada de antes (corda elétrica com o estalo do dedo no traste).
- **Pelo estado** (desde 24/12, mesmo volume em todos): 3 notas Chocando (terça e sétima); 2 Agachado (sexta parado, terça andando, quinta correndo); 4 Pulando e, juntas, no Slide; a nota e a oitava abaixo Voando e Planando; 1 nos outros. Separadas por 18° (12° nos acordes de 4) e 0,05 s ([chord-intervals.md](chord-intervals.md)). Notas cromáticas ligadas em todos.
- Segura com as duas asas. Mira espacial: ponto. Anel de notas: barras. Almas: conta como cordas (item e voz). Rebate: as notas do acorde. Não tem suporte no Pátio padrão: entra por Suporte (Modo editor → Instrumentos), Baú (Um instrumento) ou Item solto. Na Sala de armas e instrumentos fica na estante dos outros instrumentos (migração `202612090001_example_layouts.sql`; [lobbies.md](lobbies.md)).
- **Limite do inventário:** de 43 para 46 itens, com os três instrumentos de 09/12, o Didgeridoo, o Harpejji e o Synth de mão ([items.md](items.md)).

### Escopo

- Parquinho, Templo, Vila e os outros Pátios, local e online, para cada player local e qualquer mira (mouse, toque, analógico, teclas).
- O som e o balanço do bend precisam ser ouvidos no navegador e em aparelho: os testes cobrem as notas, não o timbre.

## Ideias futuras (não implementado)

- Harpejji fixo, tocado sentado com as duas mãos (como o Piano de cauda).
- Banco gravado de um Harpejji de verdade (o “Modern Harpejji” da Impact Soundworks é pago e precisa de autorização por escrito para virar instrumento tocável no jogo).
