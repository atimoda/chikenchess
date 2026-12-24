# Pátio: Didgeridoo (e a escala Didgeridoo)

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Código: regras puras em `lib/pigchicken/didgeridoo.ts` (harmônicos, voz, toot, respiração, notas em voo, formato da boca); item `didgeridoo` em `lib/pigchicken/items.ts` (`circular`, `toot`); escala `DidgeScale` e `didgeLayout` em `lib/pigchicken/instrument-scales.ts` (número da forma `voiceUntil` em `scale-params.ts`, desenho `drawDidge` em `components/pigchicken/draw/scale-fan.ts`); ligação em `combat.ts` (`tones(d).drone/mouth/toot`, `stepDrone`, `droneShot`, `blow`, `askBreath`, `swell`, `Sustain.drone`); vozes `didgeridoo`, `didgeToot` e `didgeBark` em `lib/pigchicken/synth.ts`, boca em `lib/pigchicken/drone-mouth.ts`, banco gravado em `lib/pigchicken/didgeridoo-samples.ts` e `lib/pigchicken/wind-play.ts` (`playWindShot`), arquivos em `public/samples/chicken-didgeridoo-v1` (preparados por `scripts/prepare-wind-recordings.py didgeridoo`), arte em `lib/pigchicken/art.ts`. Testes: `tests/pigchicken-didgeridoo.cases.cjs`.

## 09/12, v2.26.0

### O drone

- O Didgeridoo tem uma nota só: a tônica da zona no registro de um tubo de verdade, de Lá1 a Sol♯2 (Oitava −2 e Transposição +3 do item). Ré2 numa zona em Ré, Dó2 em Dó.
- **Atirar** apertado começa o drone; segurado, mantém. Nada que a mira faça ataca a nota de novo. Soltar Atirar solta a nota.
- Mudando a zona (outra tônica) com Atirar segurado, o drone novo entra ligado ao anterior.

### Escala Didgeridoo

A mira não escolhe a nota: escolhe o timbre do drone. O alcance escolhe o anel, a altura da mira escolhe a célula (de baixo, a mais grave, para cima, nos dois lados, como no leque).

- **Boca** (anel de fora, a partir de **Voz até**, padrão 0,45 do raio): a boca e a língua realçam um harmônico do drone, como as vogais u, o, a, e, i. As células são os harmônicos 4 a 12 que caem numa nota da escala da zona, com até 55 cents de folga. Em Ré menor: 4, 6, 7, 8, 9, 11 e 12 (Ré4, Lá4, Dó5, Ré5, Mi5, Sol5, Lá5); em Ré maior entram o 5 e o 10 (Fá♯) e sai o 7. O som usa a afinação natural do tubo (o 7º harmônico soa 31 cents abaixo do Dó temperado, o 11º 51 cents acima do Sol); a nota que voa é a temperada. Com menos de três harmônicos na escala, valem todos os nove.
- **Voz** (anel de dentro): ela canta dentro do tubo uma nota do acorde da tônica da zona na oitava acima do drone: tônica, terça, quinta e a tônica de cima (terça menor numa zona menor). A voz bate contra o drone.
- Com as teclas ou o analógico todo esticado o alcance é 1: anel Boca.
- **Cada célula nova** em que a mira entra, com o drone soando, muda o formato da boca (o som) e solta uma nota pequena e rápida daquela altura, no máximo na Cadência do item (8 por segundo). Uma célula cruzada antes disso muda o som, mas não solta nota. Numa voz sem boca (outro instrumento usando esta escala), a célula toca a própria nota curta.
- A nota não desliza (Slide máximo 0).
- **Desenho:** um disco no meio com o nome do drone, o anel Voz em volta e o anel Boca por fora, um arco branco onde a Boca começa; cada célula na cor do grau, a célula sob a mira acesa, nome e grau das notas do lado em que ela mira.
- **Escalas:** qualquer instrumento pode ligá-la em Itens → Música → Escalas. "Voz até" fica em Escalas → Didgeridoo → Forma, com Salvar no game e Reverter para o padrão.

### Toot (Correr)

- Segurar **Correr** com a nota soando troca o drone pelo toot, a nota soprada mais forte: uma décima acima do drone (a terça da zona uma oitava acima; menor numa zona menor). Soltar Correr devolve o drone. Com a Ligadura, as duas trocas entram ligadas, sem ataque.
- Apertar Atirar com Correr já segurado começa direto no toot.
- Pulo, estado do boneco e mira não mudam a nota. O estado segue valendo só para a dinâmica (volume e gasto de fôlego), como em todo instrumento.
- O toot é soprado mais forte: nunca soa nem gasta fôlego abaixo de Forte, qualquer que seja a dinâmica do estado (o padrão é Mezzo-forte em todos, desde 24/12). Acima de Forte vale a do estado. A letra da dinâmica na mira acompanha.
- **Toot** do item (Itens → Música, só aparece com a escala Didgeridoo): 1 = a décima (padrão), 2 = duas oitavas acima do drone, 0 = Correr não muda a nota.
- O drone e o toot trocam no máximo na Cadência do item: Correr martelado não solta uma nota por quadro.
- O toot empurra para trás no ar (Recuo no ar do item, 240), como o ataque do drone. O drone que volta ligado não empurra.

### Respiração circular

Vale para qualquer item com Nota sustentada e Fôlego que tenha **Respiração circular** ligada (Itens → Música; padrão só no Didgeridoo). Regras gerais do Fôlego em [sustain-note.md](sustain-note.md).

- O drone gasta o Fôlego (12 s em Forte, um pouco mais no Mezzo-forte do padrão) como os outros sopros.
- **Recarregar** com a nota soando inspira sem parar a nota: por 0,2 s o som cai a 55% e fecha (mais escuro), e nesse tempo nada é gasto. Apertado no tempo (até 0,07 s de uma batida) inspira na hora e devolve o fôlego inteiro, com o aviso "no tempo!". Fora do tempo, inspira na próxima semicolcheia e devolve 60% do pente.
- **Sem ar** a nota não morre: ela inspira sozinha na próxima semicolcheia e recupera só um terço do pente.
- Apertar Atirar sem ar também começa a nota (ela inspira em seguida).
- Sem nota soando, Recarregar troca o Arpejador, como em todo instrumento (19/12; antes era a respiração comum do item). Sem ar, Atirar respira (Recarga 0,5 s).
- Com Respiração circular desligada vale a regra comum: sem ar a nota é solta e ela respira.

### Notas em voo

- **Drone:** a nota do item (tamanho 20, velocidade 600, dano 18, atravessa 2), que sai devagar deixando rastro enquanto soa. É solta a cada inspiração (outra começa na hora), ao trocar para o toot e ao soltar Atirar. Quanto mais tempo soou, mais harmoniza: de 40% do dano ao começar a 100% depois de um fôlego inteiro (6 s). Solta por uma inspiração no tempo, ganha o Bônus no tempo do item.
- **Célula** (boca ou voz): 36% do tamanho, 1,83× a velocidade, 45% do dano; no tempo, com o Bônus no tempo.
- **Toot:** 27% do tamanho, 2,67× a velocidade, 110% do dano, atravessa 1, reta (sem onda). Segurada como o drone, voa ao soltar Correr ou Atirar.

### O instrumento

- Família Metais, ficha do Rifle (som de equipar e de troca de escala do Rifle), escala Didgeridoo como única escala, Cadência 8, pente 32, alcance 1100. Nota sustentada no clique, Ligadura e Respiração circular ligadas, Fôlego 12 s, Toot 1, sem vibrato, sem Volume pela distância.
- **Golpe:** faz o som do ar e só toca ao rebater uma nota, como nos [demais instrumentos](melee.md).
- Segura na boca, a asa no meio do tubo. Mira espacial: anel de pontos. Almas: conta como sopro (item e vozes). Não tem suporte no Pátio padrão: entra por Suporte (Modo editor → Instrumentos), Baú (Um instrumento) ou Item solto. Na Sala de armas e instrumentos fica na estante dos metais (migração `202612090001_example_layouts.sql`; [lobbies.md](lobbies.md)).
- **Som gravado** (Versilian Community Sample Library, VCSL, CC0; detalhes em `public/samples/README.md`): um didgeridoo com o tubo perto de Dó♯2, três sustentações usadas como camadas suave, normal e forte, com loop de cerca de 2 s, mais dois latidos e uma nota curta; 0,21 MB. A gravação é afinada para a tônica da zona. A boca é um filtro sobre a gravação: um pico no harmônico da célula (anel Boca), a voz cantada modulando o volume do drone (anel Voz) e um passa-baixas que fecha na inspiração. O toot é sempre sintetizado. Baixado uma vez, quando o Didgeridoo chega na mão de alguém ou na primeira nota da voz; até lá, a voz sintetizada.
- **Vozes sintetizadas** (escolhíveis em qualquer instrumento em Itens → Música → Voz): Didgeridoo (lábios em serra e quadrada pelas ressonâncias do tubo, com a mesma boca), Didgeridoo (toot) e Didgeridoo (latido).
- **Limite do inventário:** de 43 para 46 itens, com os três instrumentos de 09/12, o Didgeridoo, o Harpejji e o Synth de mão ([items.md](items.md)).
- **Online:** a fase segurada é só de quem toca. As notas soltas (drone e toot) chegam aos outros voando em silêncio, como toda nota sustentada; as notas das células chegam como notas comuns, tocadas lá pela voz do toot. Fôlego e empurrão são só de quem toca.
- Vale para todos os players locais no Parquinho, Templo e Vila. Conferido nos testes e no desenho da escala; timbre, equilíbrio das camadas, a batida da voz contra o drone e a sensação da respiração não foram ouvidos nem jogados em aparelho físico. Alto-falante de celular quase não reproduz o grave do drone (55 a 104 Hz): lá o que se ouve são os harmônicos.

## Ideias para depois (não implementadas)

- Toot pelo pulo ou num terceiro anel na borda da mira (as outras opções do plano; a escolhida foi o Correr).
- Ouvir nos outros navegadores o drone enquanto é segurado.
- Gravações de toots e de vocalizações de animais (dingo, kookaburra) como golpes diferentes.
- Ritmos tradicionais prontos (padrões de língua) como arpejo da boca.
