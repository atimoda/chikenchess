# Pátio: Harmônica (e a escala Gaita)

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Código: item `harmonica` em `lib/pigchicken/items.ts`, escala `HarmonicaScale` e `harmonicaLayout` em `lib/pigchicken/instrument-scales.ts` (número da forma `blowFrom` em `scale-params.ts`, desenho `drawHarmonica` em `components/pigchicken/draw/scale-fan.ts`), `slideTo` e `breathStep` em `lib/pigchicken/sustain-note.ts`, ligação em `combat.ts` (`tones(d).way/inhale/cluster`, `Sustain.way/inhale`, `spendBreath`, `shotNotes`, `pushBack` em `shoot`), voz `harmonica` em `lib/pigchicken/synth.ts` (síntese de reserva) e o tocador de sopros gravados `lib/pigchicken/wind-play.ts` ([horn.md](horn.md)), números do banco em `lib/pigchicken/harmonica-samples.ts`, banco `public/samples/chicken-harmonica-v1` (preparado por `scripts/prepare-wind-recordings.py harmonica`), arte em `lib/pigchicken/art.ts`. Testes em `tests/pigchicken-harmonica.cases.cjs`.

## 04/12, v2.24.0

### Escala Gaita

Uma gaita diatônica de dez furos (afinação Richter, como a Hohner Special 20), afinada na tônica da zona. Cada furo dá uma nota soprando e outra puxando.

- **Furo:** a altura da mira escolhe o furo. Do lado direito do boneco, de baixo (o 1, o mais grave, mirando para baixo) para cima (o 10); do lado esquerdo, espelhado como no leque (desde 24/12, v2.38.1): o 1 em cima e o 10 embaixo. O desenho acompanha.
- **Soprar ou puxar:** o alcance da mira. A partir de **Sopro a partir de** (padrão 0,5 do raio) ela sopra; mais perto, puxa. Com as teclas ou o analógico todo esticado o alcance é 1: sopra.
- **Notas soprando:** o acorde da tônica da zona (tônica, terça e quinta da escala dos acordes da zona; terça menor numa zona menor), três furos por oitava: 1 3 5 · 1 3 5 · 1 3 5 · 1.
- **Notas puxando:** as outras notas da escala da zona, onde a gaita em Dó de verdade tem as puxadas (Ré Fá Si · Ré Fá Lá · Si Ré Fá Lá): para cada furo, a nota da escala fora do acorde mais perto da da gaita em Dó (num empate, a de baixo). O furo 2 da gaita de verdade puxa Sol, uma nota do acorde: aqui puxa a quarta (Fá em Dó), para as puxadas serem só as outras notas. Numa pentatônica maior em Dó as puxadas são só Ré e Lá.
- **Altura:** a tônica mais perto do centro do item (Dó4 na oitava 0, como uma gaita em Dó; Sol3 em Sol; de Fá♯3 a Fá4). A Oitava do item move a gaita inteira.
- **Ao segurar Atirar** (Nota sustentada): mudar de furo ou de anel troca a nota; com a Ligadura ligada, a nota nova entra ligada. A nota **puxada** segurada só entorta para baixo: mexer a mira ao longo do furo, para dentro ou para fora, desce a nota até o Slide máximo (padrão da Harmônica 2 semitons, um tom), pela distância andada dentro do anel. A nota **soprada** não entorta ([sustain-note.md](sustain-note.md)).
- **Várias notas** (Notas simultâneas, `pellets`): furos vizinhos no mesmo sopro. Duas: o furo da mira e o de cima; três: um de cada lado. Nas pontas, os furos de dentro (três no furo 1: 1, 2 e 3).
- **Desenho:** os dez furos em leque, cada um cortado em dois anéis: perto as puxadas, longe as sopradas (um pouco mais fortes), um arco branco onde começa o sopro; cada célula na cor do grau, a célula tocando acesa, nome e grau das notas do lado em que ela mira.
- **Escalas:** qualquer instrumento pode ligá-la em Itens → Música → Escalas. "Sopro a partir de" fica em Escalas → Gaita → Forma, com Salvar no game e Reverter para o padrão.

### Soprar e puxar no corpo e no fôlego

- **Recuo no ar:** a nota soprada empurra para trás (o Recuo no ar do item, 120); a puxada puxa para a frente com a mesma força. Vale em qualquer instrumento na escala Gaita.
- **Fôlego** (Nota sustentada com Fôlego, padrão da Harmônica 10 s): soprar segurado gasta o fôlego como nos outros sopros; puxar segurado devolve na mesma velocidade, até o pente cheio. Sem fôlego, a nota soprada fica seca e ela respira (a recarga); uma puxada ainda começa e devolve o ar. Alternando os dois ela não fica sem.

### O instrumento

- Família Palhetas livres, ficha da Pistola (som de equipar e de troca de escala da Pistola), escala Gaita como única escala, notas da escala da zona, arpejador desligado, nota de 0,3 s, 8 por segundo, pente de 40 notas que voltam sozinhas, projétil dano 12, velocidade 900. **Nota sustentada no clique** e **Ligadura** ligadas, Fôlego 10 s, Slide máximo 2 semitons, sem vibrato, sem Volume pela distância (1 a 1: o alcance escolhe soprar ou puxar, a força vem do estado).
- **Dinâmica pelo estado:** mesmo volume em todos e vibrato largo Planando (desde 24/12). Notas simultâneas: 3 furos Chocando, 2 Agachado, 1 nos outros estados, abertos a 12° um do outro ([chord-intervals.md](chord-intervals.md); o acorde ritmado de trem agachando). Editável em Itens → Dinâmica pelo estado ([stance-dynamics.md](stance-dynamics.md)).
- Segura na boca, as duas asas em concha em volta. Mira espacial: anel de pontos. Almas: conta como sopro (item e voz). Rebate: as notas do acorde. Não tem suporte no Pátio padrão: entra por Suporte (Modo editor → Instrumentos), Baú (Um instrumento) ou Item solto. Na Sala de armas e instrumentos fica na estante dos sopros (migração `202612040003_example_layouts.sql`; [lobbies.md](lobbies.md)).
- **Som gravado** (Versilian Community Sample Library, VCSL, CC0; detalhes em `public/samples/README.md`): uma Hohner Special 20 em Dó, os dez furos soprados (Dó4 a Dó7) tocados suave (pp, 10 gravações) e normal (mf, 9, sem Sol4), 0,47 MB. Não há gravação forte: uma nota forte toca a normal, mais aberta. As puxadas e as outras tonalidades tocam a gravação soprada mais perto, afinada para a nota. Loop da sustentação na nota segurada. Baixado uma vez, quando a Harmônica chega na mão de alguém ou na primeira nota da voz; até lá, a voz sintetizada.
- **Voz sintetizada** (reserva, escolhível em qualquer instrumento em Itens → Música → Voz): Harmônica (serra e quadrada pela concha das mãos, ressonância perto de 1,6 kHz, um pouco de sopro no começo).
- **Limite do inventário:** de 42 para 43 itens ([items.md](items.md)).
- **Online:** as notas chegam aos outros como notas comuns de instrumento, tocadas pela voz de cada um no navegador de cada um; o empurrão e o fôlego são só de quem toca.
- Vale para todos os players locais no Parquinho, Templo e Vila. Conferido nos testes; timbre, equilíbrio das camadas e a sensação do empurrão não foram ouvidos nem jogados em aparelho físico.

## Ideias para depois (não implementadas)

- Gravações das puxadas e de uma camada forte (a VCSL só tem as sopradas, suave e normal).
- Bend soprado nos furos de cima (7 a 10), como na gaita de verdade.
