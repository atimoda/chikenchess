# Pátio: Marimbula e a escala Marimbula

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Código: `MarimbulaScale` (`layout`, `tineAt`) e os números `TINES_DEFAULT` / `TINE_BASE` / `TINE_TIP` em `lib/pigchicken/instrument-scales.ts`, item `marimbula` em `lib/pigchicken/items.ts`, voz `marimbula` (`woodRing`) em `lib/pigchicken/synth.ts`, desenho `drawMarimbula` em `components/pigchicken/draw/scale-fan.ts`, números `tines` / `tineShort` em `lib/pigchicken/scale-params.ts` e `data/pigchicken/default-scales.json`, arte em `lib/pigchicken/art.ts`. Testes: casos “Marimbula” no fim de `tests/pigchicken-scales.cases.cjs`.

## 02/12, v2.22.0

Primeira versão, inspirada no vídeo “Thumper the Marimbula” (o nome veio do título do vídeo; o áudio não pôde ser ouvido daqui): uma caixa de madeira com teclas tocadas com o polegar, parente da kalimba, com som percussivo de madeira.

- **Item** (`marimbula`, família Idiofones, ficha da Pistola como o Hangdrum: uma nota por toque, recarga da Pistola na troca de escala): voz **Marimbula (madeira)**, oitava 0, nota de 0,8 s, sem vibrato, arpejador desligado, Notas da escala da zona, volume fixo (0,8). Escala padrão: só a Marimbula. Não tem suporte no Pátio padrão: entra por Suporte (Modo editor → Instrumentos → Marimbula), Baú (Um instrumento) ou como Item solto. Mira espacial: anel de barras. Almas: conta como percussão (item e voz).
- **Afinação:** uma madeirinha por nota da escala da zona, subindo a partir da tônica, que fica uma oitava abaixo do centro do item (de Dó3 a Si3 na oitava 0). Ex. no Campo (Dó pentatônica maior), 9 madeirinhas: C3 D3 E3 G3 A3 C4 D4 E4 G4.
- **Forma** (camada Escalas, `drawMarimbula`): as madeirinhas saem de um anel fino (a ponte, a 0,18 do raio) para fora, cada uma numa fatia igual do círculo. Em ziguezague como numa kalimba: a mais grave aponta reto para baixo; a seguinte vai para um lado, a outra para o outro, e assim por diante, até a mais aguda no alto. O comprimento cai por igual da mais grave (ponta a 0,95 do raio) até a mais aguda (pelo padrão, 45% do comprimento da mais grave). A madeira é da mesma cor em todas; a ponta tem a cor do grau da nota, e logo depois dela ficam a nota e, pequeno em cima, o grau. A da mira fica acesa. Standby como nas outras escalas.
- **Toque:** só a direção da mira conta (o alcance não muda nada): a madeirinha cuja fatia contém a direção. Célula da mira: a madeirinha.
- **Arpejos e frases** andam pelas próprias madeirinhas, da grave para a aguda.
- **Voz Marimbula (madeira)** (escolhível em qualquer instrumento): fundamental triangular um pouco aguda no ataque e caindo na afinação, filtrada para escurecer logo depois da batida; oitava suave que some antes; o primeiro modo de flexão da lingueta (6,27 × a nota, fora da afinação) estalando por um instante; a batida do polegar na madeira (ruído curto) e o ar da caixa (um baque grave de 150 → 96 Hz). Curta: cerca de 0,7 s no Lá3, um pouco mais nos graves, multiplicada pela Duração da nota ÷ 0,8 s (entre 0,15 e 1,6 s).
- **Painel Escalas → Marimbula → Forma:** **Madeirinhas** (5 a 17, padrão 9) e **Tamanho da mais curta** (0,2 a 1, padrão 0,45; 1 deixa todas iguais). Entram no Padrão da escala, no Reverter para o padrão e no Salvar no game (`default-scales.json`).
- **Outros instrumentos:** Itens → Música → Escalas → Marimbula liga a escala em qualquer instrumento (desligada por padrão).
- **Online:** as notas chegam aos outros como notas comuns de instrumento.
- Vale para todos os players locais no Parquinho, Templo e Vila. Não testado no navegador nem ouvido em aparelho: o timbre precisa de confirmação de ouvido.

## Ideias para depois (não implementadas)

- As madeirinhas girando devagar em volta do boneco (a nota da direção mudaria com o giro).
- Usar o alcance da mira: perto da ponte, nota abafada; na ponta, nota aberta.
