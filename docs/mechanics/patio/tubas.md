# Pátio: Tubas (Iberian, Elgar, Cimbasso) e Vuvuzela

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Código: itens `iberian`, `elgar`, `cimbasso` (sobre o molde `TUBA`) e `vuvuzela` em `lib/pigchicken/items.ts`; Nota única e Desafinação de fábrica em `lib/pigchicken/vuvuzela.ts` (puro) e em `tones`/`shotNotes`/`tuneOf` de `lib/pigchicken/combat.ts`; vozes `tubaC`, `tubaEb`, `cimbasso` e `vuvuzela` em `lib/pigchicken/synth.ts` (síntese de reserva e a Vuvuzela) e o sopro gravado em `lib/pigchicken/wind-play.ts`; bancos em `lib/pigchicken/tuba-samples.ts` e `lib/pigchicken/basstrombone-samples.ts` (`public/samples/chicken-tuba-v1` e `chicken-basstrombone-v1`, preparados por `scripts/prepare-wind-recordings.py tuba` e `basstrombone`); arte em `lib/pigchicken/art.ts` (`tubaBody`). Testes em `tests/pigchicken-tubas.cases.cjs`.

## 03/12, v2.23.0

Quatro instrumentos novos de Metais. Nenhum tem suporte no Pátio padrão: entram por Suporte (Modo editor → Instrumentos), Baú (Um instrumento) ou Item solto. Mira espacial: anel de pontos. Almas: contam como sopro (item e voz). Vale para todos os players locais no Parquinho, Templo e Vila; online, as notas chegam aos outros como notas comuns de instrumento (a nota segurada só vai ao ser solta, como em toda Nota sustentada).

### Base Tuba (as três tubas)

- Molde comum (`TUBA`): ficha do Rifle (troca de escala com o som de recarga do Rifle), família Metais, **Nota sustentada no clique** ligada ([sustain-note.md](sustain-note.md)), arpejador desligado, notas da escala da zona, as cinco escalas dos instrumentos, voz gravada em três camadas, **nota em voo grande** e **Fôlego curto** (pente de 16: segundos de sopro). Segura pela boca; a asa nas válvulas, a asa de trás na volta de baixo.
- Cada uma muda o que a diferencia; todos os números ficam no painel Itens (Salvar no game e Reverter para o padrão).

| | Tuba Iberian | Tuba Elgar | Cimbasso |
|---|---|---|---|
| Instrumento real | tuba contrabaixo em Dó, rotores | tuba baixo em Mi♭ compensada, pistões | trombone contrabaixo de válvulas em Si♭ |
| Particularidade | o peso | a agilidade | o rasgado |
| Registro | oitava −2 (centro Dó2, duas oitavas abaixo do Trompete), extensão 1,5 | oitava −2 com Transposição +5 (centro Fá2, uma quarta acima da Iberian), extensão 2 | oitava −1 com Transposição −2 (centro Si♭2), extensão 2 |
| Nota em voo | 20 px, 650 px/s, atravessa 2 inimigos, harmonia 20 | 14 px, 1050 px/s, atravessa 1, harmonia 14 | 6 px, 1700 px/s, reta (sem onda), atravessa 1, harmonia 24 |
| Ligadura | desligada: cada nota tem seu ataque | ligada | ligada |
| Slide máximo | 1 semitom | 1 semitom | 1 semitom |
| Vibrato natural | nenhum | 10 cents (banda inglesa), depois de 0,3 s | nenhum |
| Fôlego | 8 s | 10 s | 6 s |
| Recuo no ar | 320 (o maior do jogo) | 220 | 280 |
| Voz | Tuba em Dó: a tuba gravada, mais escura | Tuba em Mi♭: a mesma tuba, filtro aberto | Cimbasso: o trombone baixo gravado |
| Arte | tuba grande, campana para cima, rotores | a mesma forma menor, pistões | trombone de lado, válvulas embaixo, campana para a frente |

- **Dinâmica pelo estado** ([stance-dynamics.md](stance-dynamics.md)): a Iberian e a Elgar seguem a regra geral. O Cimbasso não toca macio: piso em Piano (Chocando, Agachado e Agachado correndo tocam Piano em vez de ppp/pp) e, Voando e no Slide, mais Harmonia por nota (30 e 34).
- A nota sai da campana: no alto das tubas (a nota sai acima da cabeça e voa na direção da mira), na frente do Cimbasso.
- **Transposição** (novo número de todo instrumento, Itens → Música, −11 a 11 semitons, padrão 0): sobe ou desce o centro do registro dado pela oitava; as notas continuam na escala da zona (o leque, os gráficos redondos, a espiral e as escalas próprias usam o centro novo). `pitchOctave` em `items.ts` soma os dois. O Registro por estado (oitava) continua trocando só a oitava.
- **Tamanho** da nota em voo (Itens → Projétil) vai agora até 24 px (era 12).

### Som gravado das tubas

- Tuba: a tuba da University of Iowa Musical Instrument Samples (coleção anterior a 2012, uso livre), pp, mf e ff, uma nota a cada terça menor de Mi1 a Si♭3 (33 gravações, 0,64 MB em Opus). As três camadas vêm do mesmo músico; o Mi♭1 ff da Iowa está quase um semitom acima, então o banco começa no Mi1. A Tuba em Dó toca o banco com o filtro fechado a 55% (mais escura); a Tuba em Mi♭, como gravado. As duas vozes dividem os arquivos (baixados uma vez).
- Cimbasso: o trombone baixo da Iowa, pp, mf e ff, uma nota a cada terça menor de Lá1 a Dó4 (30 gravações, 0,75 MB). Não há gravação livre de cimbasso; o trombone baixo tem o tubo estreito e a campana para a frente que dão o rasgado.
- Camadas, loops e afinação como os da Trompa ([horn.md](horn.md)): a força final (Volume pela distância × dinâmica do estado) escolhe a camada, a nota segurada repete a sustentação em loop, a Ligadura entra direto na sustentação. Baixadas com o instrumento na mão; até chegarem, toca a síntese de reserva (duas serras e um seno na fundamental, filtro que abre no ataque, corpo escuro na Tuba em Dó, um pouco mais claro na Tuba em Mi♭ e brilhante e áspero no Cimbasso).
- Preparação: o script corta as gravações em sequência pelos silêncios entre as notas (o trecho mais longo perto do piso de ruído; a gravação pp da tuba é ruidosa) e, numa nota que morre rápido, aceita uma sustentação que cai até 8 dB.

### Vuvuzela

- **Item** (`vuvuzela`, Metais, ficha da Escopeta: retícula em cone, troca de escala com o som da Escopeta): Nota sustentada no clique numa nota só, soprada num **cone curto e largo** (4 notas por sopro, abertura de 34° a 40°, alcance 420) que **paralisa** quem pega (0,6 s). Ligadura ligada, Slide máximo de meio semitom, Fôlego de 6 s (pente de 32), Recuo no ar 300. Só a Escala primária. Segura pela boca; a asa no meio do cone.
- **Nota única** (`tonicOnly`, checkbox de todo instrumento em Itens → Música): toda nota é a tônica da zona, a primeira a partir de meia oitava abaixo do centro do registro (Si♭3 numa zona em Si♭ com oitava 0, a nota da vuvuzela de verdade). A mira só diz para onde as notas voam: mexer a mira não começa outra nota, e um sopro toca um som só, por mais notas que voem no cone. O leque da camada Escalas vira uma faixa só, na cor da tônica. Se o registro mudar com a nota segurada (o estado do boneco), a nota recomeça na oitava nova, ligada pela Ligadura.
- **Desafinação de fábrica** (`outTune`, número de todo instrumento em Itens → Música, 0 a 100 cents; 30 na Vuvuzela, 0 nos outros): cada exemplar do item nasce desafinado até esse tanto, para cima ou para baixo, e fica assim (a fração sorteada na primeira nota fica guardada com o item, `Owned.tune`; mudar o número no painel muda na hora). Várias vuvuzelas juntas batem como num estádio. 0 = afinado.
- **Dinâmica pelo estado:** nunca abaixo de Mezzo-forte. Chocando, Agachado e Agachado correndo mf; Agachado andando, Planando, Parado e Andando f; Correndo e Pulando ff; Voando e Slide fff com Registro +1 (a oitava de cima, a vuvuzela soprada com força).
- **Voz Vuvuzela** (sintetizada): quadrada e serra um fio desafinadas, a nota entrando um pouco abaixo, duas ressonâncias nasais (1,1 kHz e 2,6 kHz), graves cortados, sopro áspero o tempo todo e um tremido leve dos lábios.
- **Arte:** o cone reto de plástico amarelo, do bocal fino à campana larga, com um anel verde.

### Inventário

- Limite do inventário: 35 → 39, para caber todos os itens carregáveis com os quatro novos ([items.md](items.md)).

Conferido nos testes e na checagem de tipos; timbre, volume e equilíbrio entre as camadas não foram ouvidos em aparelho físico.

## Ideias para depois (não implementadas)

- Gravação de vuvuzela de verdade (nenhuma CC0 confirmada) no lugar da síntese.
- Uma tuba diferente para a Elgar (a War Tuba da Karoryfer, CC0) em vez da mesma tuba da Iberian.
