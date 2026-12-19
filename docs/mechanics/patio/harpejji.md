# Pátio: Harpejji (e a escala Harpejji) e as Notas cromáticas

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Código: contas puras do braço em `lib/pigchicken/harpejji.ts`; escala `HarpejjiScale` em `lib/pigchicken/instrument-scales.ts` (números da forma `boardStrings` e `boardFrets` em `scale-params.ts`, desenho `drawHarpejji` em `components/pigchicken/draw/scale-fan.ts`); item `harpejji` e o parâmetro `chromatic` em `lib/pigchicken/items.ts`; ligação em `lib/pigchicken/combat.ts` (`tones(d).ties/side`, `Sustain.a0`, `chromaticOff`, `aimFree`); `snap` do regente em `lib/pigchicken/music.ts`; voz `harpejji` em `lib/pigchicken/synth.ts`; arte em `lib/pigchicken/art.ts`. Testes em `tests/pigchicken-harpejji.cases.cjs`. Comportamento atual; ideias futuras ficam no fim.

## 09/12, v2.26.0

### Escala Harpejji

O Harpejji de verdade é um instrumento de cordas tocado por toque (tapping), com as cordas afinadas em tons inteiros e trastes em semitons: o mesmo desenho de mão serve em qualquer tom. Aqui o braço fica enrolado em volta dela.

- **Corda:** a direção da mira. São 12 cordas por padrão, uma fatia para cada. A mais grave começa logo abaixo dela e as outras seguem no sentido horário, cada uma um **tom inteiro** acima da anterior. A emenda entre a mais aguda e a mais grave fica virada para o chão.
- **Traste:** o alcance da mira. São 4 trastes por padrão, em anéis: o mais perto dela é o mais grave e cada anel para fora sobe um **semitom**. Perto demais do ombro (dentro do primeiro anel) vale o primeiro traste.
- **Notas:** o braço é cromático: todas as 12 notas existem nele. Com 12 cordas e 4 trastes são 48 casas, de Dó3 a Dó♯5 numa zona em Dó (duas oitavas e um semitom). Ir duas cordas adiante e voltar um traste repete a mesma nota.
- **Altura:** o primeiro traste da corda mais grave é a tônica da zona, a que deixa o braço em volta do centro do item. O Registro (oitava) do item move o braço inteiro.
- **Teclas** (mira sem distância): em cada corda vale o traste mais grave que seja da escala da zona.
- **Várias notas** (Notas simultâneas, `pellets`): um desenho de acorde a partir da casa da mira, que é a fundamental. As outras notas são terças empilhadas dentro da escala de sete notas dos acordes da zona (em Dó maior: Dó maior no Dó, Ré menor no Ré, Si diminuto no Si). Duas notas: fundamental e quinta. Três: a tríade. Quatro: com a sétima. Fundamental fora do tom: acorde maior, com sétima menor a partir de quatro notas. Nota que passaria do topo do braço desce uma oitava.
- **Subdivisão em duas notas por casa (16/12, v2.32.0):** a linha fina da corda no meio de cada fatia divide a casa em duas metades, dobrando as notas que podem ser iniciadas no braço. A metade anterior (sentido anti-horário) toca a nota base da casa; a segunda metade (sentido horário) toca **+1 semitom** com Notas cromáticas ligadas, ou o **próximo grau da escala da zona** quando Notas cromáticas estiver desligado. Cada metade mostra seu próprio nome de nota e acende mais forte sob a mira.
- **Desenho** (camada Escalas, prévia do painel Escalas): as casas em anéis e fatias, as cordas como linhas saindo dela dividindo cada casa ao meio. Cada metade mostra sua nota e cor do grau (as de fora da escala ficam quase apagadas); a metade da mira ganha contorno branco mais forte e a casa inteira recebe contorno suave indicando o par de slide.
- **Forma:** **Cordas** (8 a 24) e **Trastes** (2 a 8) ficam em Escalas → Harpejji → Forma, com Salvar no game e Reverter para o padrão.
- **Escalas:** qualquer instrumento pode ligá-la em Itens → Música → Escalas.

### Como se toca (com Nota sustentada no clique)

- **Toque:** apertar Atirar toca a casa da mira e a nota fica soando enquanto segura ([sustain-note.md](sustain-note.md)).
- **Ligadura só na mesma corda:** com Atirar segurado, mudar de traste na mesma corda emenda a nota nova sem ataque (hammer-on para fora, pull-off para dentro). Passar para **outra corda** é um toque novo, com ataque, mesmo com a Ligadura ligada.
- **Slide contínuo entre as duas metades (16/12, v2.32.0):** com a nota segurada dentro da mesma casa, arrastar a mira de uma metade para a outra desliza continuamente o pitch até a nota da outra metade **sem disparar outra nota** — subindo ao ir da primeira para a segunda metade e descendo ao fazer o caminho inverso (ou voltando à nota inicial ao retornar). Nada acontece nos primeiros 15% do trajeto (`BEND_DEAD`); o slide completa no centro da outra metade e estabiliza na nota alvo. Com `Slide máximo = 0` o slide fica desligado. Mexer a mira ao longo da corda continua mudando de traste.
- **Prioridade:** mudar de casa vale antes do slide (a nota nova começa sem slide, na metade em que a mira entrou).

### Notas cromáticas (qualquer instrumento)

- **Itens → Música → Notas cromáticas** (`ItemDef.chromatic`). **Ligado** (padrão de todos os instrumentos que já existiam): o instrumento toca todas as notas que a escala dele tem. **Desligado:** uma nota fora da escala da zona (a escala do ambiente ou da Zona sonora onde ela está) é trocada pela nota da escala **mais próxima**; num empate, a de baixo.
- **Por estado:** entra na lista de parâmetros de Itens → Dinâmica pelo estado ([stance-dynamics.md](stance-dynamics.md)), mostrado como “ligadas” ou “desligadas”. Assim um instrumento pode abrir as notas de fora só em alguns estados.
- **Onde vale:** em tudo que o instrumento toca pela mira: clique, nota sustentada, arpejo ao arrastar, a Estrela (cada casa tocada ou arrastada), as Cordas soltas (o sustenido e o bemol além das pontas da corda) e a Mira assistida. Nas escalas que já só têm notas da zona (leque, quintas, espiral, Gaita…) nada muda. O bend e o vibrato continuam livres.
- **Desenho com as cromáticas desligadas:** no Harpejji as casas de fora da escala ficam vazias e a casa da mira mostra a nota que vai soar, com a casa dessa nota acesa junto. Na Estrela as casas de fora da escala ficam ainda mais apagadas (a opacidade de Notas fora da escala cai para 35% do valor).
- **Notas da escala ressaltadas (19/12, v2.35.0):** com Notas cromáticas ligadas, a opção do item (padrão ligada) mantém as casas da escala da zona na cor do grau e as de fora claras e apagadas; desligada, todas as casas ficam iguais, claras. Vale também nas Cordas soltas (as cordas fora da escala da zona ficam mais apagadas). Regras em [guitar.md](guitar.md#notas-da-escala-ressaltadas).
- **Acordes do Harpejji com as cromáticas desligadas:** a fundamental é a nota trocada, então o acorde é sempre um acorde do tom.
- **Padrão do jogo:** Harpejji desligado, ligado **Chocando** e **Planando** (no ar segurando o pulo). **Piano de cauda** desligado, ligado só **Chocando** ([star-scale.md](star-scale.md)). Os outros instrumentos ficam ligados, como antes.
- **Fichas já salvas:** uma ficha do Piano de cauda salva no game ou num Pátio antes desta versão ganha a regra nova (o estado Chocando com as cromáticas) sem perder o resto da tabela de estados.

### O instrumento

- Família Cordas, ficha da Pistola (som de equipar e de troca de escala da Pistola), escala Harpejji como única escala, arpejador desligado, nota de 1,5 s, 10 por segundo, pente de 40 notas que voltam sozinhas, projétil dano 12, velocidade 900. **Nota sustentada no clique** e **Ligadura** ligadas, Slide máximo 1 semitom, sem vibrato natural, sem Volume pela distância (1 a 1: o alcance escolhe o traste, a força vem do estado).
- **Som:** sintetizado (voz `harpejji`): corda elétrica limpa tocada por toque, com o estalo do dedo no traste e um corpo que escurece enquanto soa. Não há banco gravado.
- **Dinâmica pelo estado:** regra geral. Notas simultâneas: 3 Chocando, 2 Agachado, 1 nos outros estados. Notas cromáticas: ligadas Chocando e Planando.
- Segura com as duas asas. Mira espacial: ponto. Anel de notas: barras. Almas: conta como cordas (item e voz). Rebate: as notas do acorde. Não tem suporte no Pátio padrão: entra por Suporte (Modo editor → Instrumentos), Baú (Um instrumento) ou Item solto. Na Sala de armas e instrumentos fica na estante dos outros instrumentos (migração `202612090001_example_layouts.sql`; [lobbies.md](lobbies.md)).
- **Limite do inventário:** de 43 para 46 itens, com os três instrumentos de 09/12, o Didgeridoo, o Harpejji e o Synth de mão ([items.md](items.md)).

### Escopo

- Parquinho, Templo, Vila e os outros Pátios, local e online, para cada player local e qualquer mira (mouse, toque, analógico, teclas).
- O som e o balanço do bend precisam ser ouvidos no navegador e em aparelho: os testes cobrem as notas, não o timbre.

## Ideias futuras (não implementado)

- Harpejji fixo, tocado sentado com as duas mãos (como o Piano de cauda).
- Banco gravado para a voz.
