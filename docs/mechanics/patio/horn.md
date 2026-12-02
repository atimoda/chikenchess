# Pátio: Trompa

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Código: item `horn` em `lib/pigchicken/items.ts`, voz `horn` em `lib/pigchicken/synth.ts` (síntese de reserva) e `lib/pigchicken/horn-play.ts` (gravações), escolha da gravação e loops em `lib/pigchicken/horn-samples.ts`, banco `public/samples/chicken-horn-v1` (preparado por `scripts/prepare-horn-recordings.py`), arte em `lib/pigchicken/art.ts`. Testes em `tests/pigchicken-horn.cases.cjs`.

## 02/12, v2.22.0

Primeira versão: a trompa (trompa em Fá, a "french horn"), o metal redondo e escuro da orquestra.

- **Item** (`horn`, família Metais, ficha do Rifle como o Trompete: troca de escala com o som de recarga do Rifle): voz **Trompa**, oitava 0 com extensão de 1,5 oitava (do Mi3 ao Lá4, o registro em que a trompa canta), notas da escala da zona, nota de 0,4 s, vibrato natural pequeno (5 cents, entrando depois de 0,35 s), arpejador desligado, uma nota por aperto (tiro semiautomático, 6 por segundo, pente de 20 notas que voltam sozinhas), atravessa um inimigo, Volume pela distância de 0,5 a 1. Escalas padrão: as cinco dos instrumentos (primária, quintas, tensão, espiral, campo harmônico). Rebate: contracanto em sextas, abaixo. Não tem suporte no Pátio padrão: entra por Suporte (Modo editor → Instrumentos → Trompa), Baú (Um instrumento) ou como Item solto. Mira espacial: anel de pontos. Almas: conta como sopro (item e voz).
- **Nota sustentada no clique** vem ligada, como no Trompete ([sustain-note.md](sustain-note.md)): segurar Atirar segura a nota, que sai devagar com rastro; soltar ou passar para outra célula libera a nota em velocidade cheia, sem tocar outra nota ao soltar. Desligada em Itens → Música, cada aperto toca uma nota da Duração da nota.
- **Na mão:** segura pela boca (bocal na boca), a asa nas alavancas das três válvulas rotativas e a asa de trás embaixo da volta do tubo. A nota sai da campana.
- **Arte:** a trompa de lado, dourada: bocal, tubo de entrada, a volta redonda (dois anéis de tubo), três válvulas com as alavancas em cima e a campana larga na frente.
- **Som gravado:** a trompa de verdade, tocada ff, gravada uma nota a cada terça menor de C2 a Eb5 (14 gravações da University of Iowa Musical Instrument Samples, uso livre; detalhes em `public/samples/README.md`). Cada nota toca a gravação mais próxima, afinada no máximo 1,5 semitom (e corrigindo o quanto o músico estava fora da afinação temperada naquela gravação). Os arquivos (0,4 MB em Opus) são baixados uma vez, quando a Trompa chega na mão de alguém ou na primeira nota da voz Trompa; até ficarem prontos, ou se não puderem ser baixados, toca a Trompa sintetizada.
  - Nota curta: toca o ataque gravado e, ao fim da Duração da nota, morre em 0,18 s.
  - Nota segurada (Nota sustentada no clique ou qualquer nota mais longa que a gravação): depois do ataque, a sustentação da gravação repete em loop sem emenda até soltar; soltar some em 0,12 s.
  - Força: a gravação é ff; uma nota mais fraca (Volume pela distância) sai mais baixa e mais escura (um filtro que fecha com ela, de 11,6 kHz na força máxima a 3,4 kHz na metade), como a trompa tocada piano.
  - Vibrato do item e slide da Nota sustentada mexem na afinação da gravação.
- **Trompa sintetizada** (reserva): duas serras um fio desafinadas e um triângulo, escurecidas por um filtro que abre no ataque (mais numa nota forte), corpo em volta de 450 Hz, a nota entrando um pouco abaixo e subindo para a afinação e um sopro no começo.
- **Voz Trompa** escolhível em qualquer instrumento (Itens → Música → Voz).
- **Limite do inventário:** passou de 32 para 34 itens, para caber todos os itens carregáveis com a Trompa ([items.md](items.md)).
- **Online:** as notas chegam aos outros como notas comuns de instrumento, tocadas pela voz Trompa no navegador de cada um.
- Vale para todos os players locais no Parquinho, Templo e Vila. Volume da gravação nivelado pelo do Trompete numa renderização de teste; não ouvido em aparelho físico.

## Ideias para depois (não implementadas)

- Uma segunda camada gravada (mf ou p) para as notas fracas, em vez do filtro.
- Mão na campana: a asa de trás na campana abafando a nota (som "bouché").
