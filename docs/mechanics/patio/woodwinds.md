# Pátio: Fagote, Oboé e Clarinete (e a escala Registros)

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Código: itens `bassoon`, `oboe` e `clarinet` em `lib/pigchicken/items.ts` (base `WOODWIND`), escala `RegistersScale` em `lib/pigchicken/instrument-scales.ts` (números da forma em `scale-params.ts`, desenho `drawRegisters` em `components/pigchicken/draw/scale-fan.ts`), vozes `bassoon`, `oboe` e `clarinet` em `lib/pigchicken/synth.ts` (síntese de reserva) e o tocador de sopros gravados `lib/pigchicken/wind-play.ts` ([horn.md](horn.md)), números dos bancos em `lib/pigchicken/{bassoon,oboe,clarinet}-samples.ts`, bancos `public/samples/chicken-{bassoon,oboe,clarinet}-v1` (preparados por `scripts/prepare-wind-recordings.py bassoon|oboe|clarinet`), arte em `lib/pigchicken/art.ts`. Testes em `tests/pigchicken-woodwinds.cases.cjs`.

## 03/12, v2.23.0

### Escala Registros (Chave de registro)

A chave de registro das madeiras: a mesma posição dos dedos, com a chave, toca num registro mais alto. No jogo, a altura da mira escolhe a nota (o dedilhado) e o alcance da mira escolhe o registro.

- **Notas:** uma oitava da escala da zona em volta do centro (do centro − 5 ao centro + 6 semitons; na oitava 0, do Sol3 ao Fá4), como um leque de uma oitava com folhas maiores. A folha da mira é a da direção, de baixo (a mais grave) para cima (a mais aguda), nos dois lados, como no leque.
- **Faixas (registros):** o raio é dividido em 1 a 3 faixas pelo alcance da mira. Perto toca a 1ª faixa, a partir de "2ª faixa a partir de" (padrão 0,45 do raio) a 2ª, a partir de "3ª faixa a partir de" (padrão 0,75) a 3ª. Com as teclas ou o analógico todo esticado o alcance é 1: a faixa mais alta.
- **Salto de cada faixa:** a 2ª faixa toca cada folha "Salto da 2ª faixa" semitons acima da 1ª, a 3ª mais "Salto da 3ª faixa" acima da 2ª. O salto é contado em graus da escala da zona (12 semitons são uma volta da escala; o resto, arredondado pela proporção de graus), então a nota continua na escala: uma oitava e uma quinta numa escala de 7 notas são 11 graus, numa pentatônica 8.
- **Ao segurar Atirar** (Nota sustentada): mudar de folha ou de faixa troca a nota; com a Ligadura ligada, a nota nova entra ligada, sem ataque. O slide da nota segurada (Slide máximo) acontece só dentro da faixa da nota: da borda de dentro à de fora da faixa ([sustain-note.md](sustain-note.md)).
- **Desenho:** as folhas do leque cortadas em anéis, um por faixa, cada célula na cor do grau, a célula tocando acesa e nome e grau das notas do lado em que ela mira; arcos brancos separam as faixas.
- **Escalas:** qualquer instrumento pode ligá-la em Itens → Música → Escalas. Os números da forma (onde começa cada faixa) ficam em Escalas → Registros → Forma, com Salvar no game e Reverter para o padrão. As faixas e os saltos são do item (Itens → Música → Chave de registro), porque mudam de instrumento para instrumento.

### Os três instrumentos

Todos na ficha do Rifle (troca de escala com o som de recarga do Rifle), um aperto por nota (6 por segundo, pente de 40 notas que voltam sozinhas), escala Registros como única escala, notas da escala da zona, arpejador desligado, nota curta de 0,35 s, **Nota sustentada no clique** ligada (segurar Atirar segura a nota) e **Ligadura** ligada. Dinâmica pelo estado do boneco pela regra geral ([stance-dynamics.md](stance-dynamics.md)), menos onde dito. Seguros pela boca (a palheta na boca), a asa nas chaves. Mira espacial: anel de pontos. Almas: contam como sopro (item e voz). Não têm suporte no Pátio padrão: entram por Suporte (Modo editor → Instrumentos), Baú (Um instrumento) ou Item solto.

| | Fagote | Oboé | Clarinete |
|---|---|---|---|
| Família | Palhetas duplas | Palhetas duplas | Palhetas |
| Oitava | −1 (uma oitava abaixo da Trompa) | +1 | 0 |
| Faixas | 2: oitava | 2: oitava | 3: oitava e quinta, depois mais uma sexta (harmônicos 1, 3 e 5) |
| Slide máximo | 0,5 semitom | 0,5 semitom | 3 semitons (o glissando) |
| Fôlego | 12 s | 20 s | 16 s |
| Vibrato | 5 cents depois de 0,3 s | 12 cents depois de 0,4 s | nenhum |
| Volume pela distância | 0,5 a 1 | 0,6 a 1 | 0,3 a 1 (a maior dinâmica) |
| Recuo | 180 | 120 | 140 |
| Projétil | mais pesado e lento (dano 15, velocidade 950) | rápido, atravessa dois inimigos (dano 12, velocidade 1250) | dano 13, velocidade 1100 |
| Rebate | Oitava acima | Transpor 2 graus (terça) | Glissando de baixo, 3 notas |

- **Oboé:** Chocando toca Pianissimo, não Pianississimo (o oboé não sussurra). Editável em Itens → Dinâmica pelo estado.
- **Notas do Fagote:** 1ª faixa Sol2 a Fá3, 2ª Sol3 a Fá4 (oitava 0 dele, Dó maior). **Oboé:** Sol4 a Fá5 e Sol5 a Fá6. **Clarinete:** Sol3 a Fá4, depois Ré5 a Dó6 e Si5 a Lá6.
- **Editor:** Itens → Música → Chave de registro (só em instrumento com a escala Registros ligada): Faixas (1 a 3), Salto da 2ª faixa e Salto da 3ª faixa (1 a 24 semitons; cada salto só aparece quando há aquela faixa). Entram no Salvar no game e no Reverter para o padrão de Itens. Padrão de qualquer outro instrumento: 2 faixas, oitava e oitava.
- **Som gravado** (University of Iowa Musical Instrument Samples, uso livre; detalhes em `public/samples/README.md`): os três em três camadas, pp, mf e ff, escolhidas pela força da nota como na Trompa ([horn.md](horn.md)), uma gravação a cada terça menor, loop da sustentação na nota segurada, entrada ligada sem o ataque.
  - Fagote: Si♭1 a Dó♯5, 42 gravações, 0,72 MB.
  - Oboé: Si♭3 a Sol6, 33 gravações, 0,52 MB (faltam Dó♯4 em pp e mf e Mi4 em mf, que tocam pela gravação vizinha ou pela outra camada).
  - Clarinete: Ré3 a Si6, 45 gravações, 0,82 MB (faltam Sol♯6 e Si6 em pp e Sol♯6 em ff).
  - Baixados uma vez, quando o instrumento chega na mão de alguém ou na primeira nota da voz; até lá, a voz sintetizada.
- **Vozes sintetizadas** (reserva, escolhíveis em qualquer instrumento em Itens → Música → Voz): Fagote (serra e quadrada, ressonâncias em 500 e 1150 Hz), Oboé (serra aberta, ressonâncias em 1400 e 3000 Hz), Clarinete (quadrada e triângulo fechados, com sopro).
- **Limite do inventário:** de 39 para 42 itens (35 + as tubas e a Vuvuzela + os três) ([items.md](items.md)).
- **Online:** as notas chegam aos outros como notas comuns de instrumento, tocadas pela voz de cada um no navegador de cada um.
- Vale para todos os players locais no Parquinho, Templo e Vila. Conferidos nos testes e num desenho de teste do leque; timbre e equilíbrio das camadas não foram ouvidos em aparelho físico.

## Ideias para depois (não implementadas)

- Gravações das notas que faltam (Dó♯4 e Mi4 do oboé, as mais agudas do clarinete).
- Staccato do fagote com articulação própria (ataque mais seco no aperto curto).
