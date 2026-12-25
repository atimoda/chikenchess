# Nota sustentada no clique (Trompete) — 01/12, v2.21.0; Ligadura, Fôlego e Slide máximo — 03/12, v2.23.0

Parte de [Escalas dos instrumentos](instrument-scales.md). Regra pura em `lib/pigchicken/sustain-note.ts` (slide, rastro, `breathOn`/`breathCost`/`breathSpend` do Fôlego, `LEGATO_FADE` da Ligadura); aplicação em `lib/pigchicken/combat.ts` (`stepSustain`, `endSustain(…, tied)`, `spendBreath`, `shoot(…, sustained, tied)`, `Bullet.hold`, rastro em `stepBullet`); som segurado por `MusicOut.hold` (com o volume e `legato`) em `components/pigchicken/parquinho.tsx` → `playNote(…, { sustain })` de `lib/pigchicken/synth.ts`; desenho do rastro em `drawHoldTrail` de `components/pigchicken/draw/effects.ts` (chamado por `drawWorld`). Testes em `tests/pigchicken-sustain-note.cases.cjs`.

## Escopo

- Qualquer instrumento com **Nota sustentada no clique** ligado (`ItemDef.sustain`, Itens → Música, logo acima de Arpejo ao arrastar a mira). Padrão: a Flauta (slide máximo de um tom, sem ligadura), o Trompete e a Trompa ([horn.md](horn.md), desde 02/12). Não vale com Nota sustentada em feixe (o violino tem a sua nota segurada) nem nas escalas que têm o próprio jeito de tocar (Cordas soltas, Estrela, Bateria); vale nas demais (primária, quintas, tensão, espiral, campo harmônico e Hangdrum, sem o giro na bola).
- Vale só com o Arpejador na **Nota única** (desde 19/12; [arpeggiator.md](arpeggiator.md)): no Slide a nota fica no feixe, e em Repetir e nos padrões o arpejo toca sozinho com Atirar segurado. Na Nota única, o modo de disparo e a rajada do item não valem para Atirar: cada nota começa num aperto ou numa troca de célula.
- Parquinho, Templo e Vila, local e online, para cada player local e qualquer mira (mouse, toque, analógico, teclas).

## Apertar Atirar

- Começa a nota da célula sob a mira (uma por projétil do item; com Delay entre as notas, cada uma começa na sua vez, [chord-intervals.md](chord-intervals.md)), sem esperar a semicolcheia do No ritmo; no tempo, ganha o bônus de sempre. Gasta uma nota do pente como um tiro (com Fôlego, não gasta: o sopro é gasto enquanto ela soa, abaixo); sem notas ou recarregando, não começa (som de vazio).
- **Volume:** o Volume pela distância do item, pela distância da mira **no momento em que a nota começa** (perto dela baixo, na borda da escala alto); a mira não muda mais o volume depois. Desde 03/12 (v2.23.0) a dinâmica do estado do boneco multiplica esse volume e acompanha o corpo enquanto a nota soa ([Dinâmica pelo estado](stance-dynamics.md)): desde 24/12 todos os estados têm a mesma dinâmica por padrão, então o corpo não muda o volume; o vibrato, esse acompanha (Planando fica largo).
- **Voo:** a nota sai da boca do instrumento na direção da mira a 12% da velocidade do item (no Trompete, ~156 px/s) e vai deixando um rastro na cor dela: uma faixa que ondula, fina e apagada na ponta de trás, larga e acesa perto da nota (um ponto a cada 10 px, no máximo 90). Voando assim ela acerta normalmente.

## Segurando Atirar

- **Slide na mesma célula:** levar a mira para fora (rumo à borda da escala) sobe a nota até o **Slide máximo** do item ao chegar na borda; para dentro (rumo a ela) desce o mesmo tanto ao chegar nela. Desde 03/12 o Slide máximo é número do item (Itens → Música, de 0 a 3 semitons em passos de 0,25; 0 = sem slide; padrão 2, um tom, no Trompete e na Trompa); antes era fixo em 1 tom. É linear a partir do ponto onde a nota começou, então quem começa perto da borda tem pouco espaço para subir e quem começa perto dela tem pouco para descer. O Tremolo do item continua somando por cima. Na escala Registros ([woodwinds.md](woodwinds.md)) a borda é a da faixa da nota: o slide vai da borda de dentro à de fora da faixa onde a nota começou, e passar dela troca de faixa (nota nova, ligada com a Ligadura). Padrão 0,5 semitom no Fagote e no Oboé e 3 no Clarinete. Na escala Gaita ([harmonica.md](harmonica.md)) a borda é a do anel (puxar perto, soprar longe), e a nota puxada só desce: mexer a mira ao longo do furo para dentro ou para fora desce a nota pela distância andada, até o Slide máximo (2 semitons na Harmônica); a soprada não entorta. Desde 24/12 (v2.38.1) o slide inteiro pede pelo menos um quinto da faixa da célula (`SLIDE_ROOM`): a nota que começa colada na borda (ou nela) dobra só um pouco para aquele lado, em vez de ir ao máximo com um movimento mínimo.
- **Curva da trajetória pelo bend (11/12, v2.28.0; `bendVelocity` em `lib/pigchicken/sustain-note.ts`):** enquanto a nota está segurada na mesma célula, o bend (slide, tremolo atravessando a corda no Harpejji/Violão e tremolo) também desvia a trajetória do projétil dessa nota (`18°` por semitom, limitado a `±55°`, mantendo a velocidade): subir o pitch curva a nota para cima na tela (nos dois lados) e descer o pitch curva para baixo; voltar ao zero alinha de novo à direção inicial. Ao entrar em outra célula, a nota anterior é liberada seguindo na direção curvada em que estava e o bend passa a guiar somente a nova nota disparada. Vale em todos os Pátios e modos (local e online: a nota liberada sai já na direção curvada). Desde 24/12 (v2.38.1) um bend de até 0,25 semitom não curva a nota, e a curva chega inteira a partir de 1 semitom (`steerBend`): a respiração do corpo ou um tremor da mira não tiram a nota da direção.
- **Outra célula:** quando a mira entra em outra célula da escala, a nota atual é liberada (como se tivesse soltado) e começa a nota da nova célula, com o volume e o ponto de partida do slide de onde a mira está agora. Com a **Ligadura** ligada (padrão no Trompete e na Trompa), a nova nota vem emendada: sem ataque (a gravação entra já na sustentação; as vozes sintetizadas entram num fade de 0,07 s) enquanto a anterior some no mesmo 0,07 s. Sem Ligadura, a anterior some em 0,12 s e a nova tem ataque. Cada célula continua sendo uma nota própria no ar. Na Escala primária a célula é a folha do leque; nas quintas e na tensão, setor e anel; na espiral, a peça; no campo harmônico, a casa.

## Ligadura (03/12)

- Checkbox **Ligadura** do item (Itens → Música, logo abaixo de Nota sustentada no clique, só aparece com ela ligada). Ligada no Trompete e na Trompa; desligada nos outros.
- Emenda só a troca de célula com Atirar segurado e uma nota soando. A primeira nota de cada aperto sempre tem ataque: soltar e apertar de novo dá o ataque. Uma nota que começa depois do fim do fôlego ou da recarga também ataca.
- Sem efeito no pente: sem Fôlego, cada nota nova (emendada ou não) gasta uma nota do pente.

## Fôlego (03/12)

- Número **Fôlego** do item (Itens → Música, segundos, de 0 a 40; 0 = desligado; só aparece com a Nota sustentada ligada). Padrões: Trompete 12 s, Trompa 14 s (24/12: dobrados em todos os sopros, com o pente).
- Ligado, o pente vira segundos de sopro: começar uma nota não gasta nada; a nota segurada gasta o pente inteiro em Fôlego segundos na dinâmica Forte, a de todos os estados por padrão (até 24/12 era em Mezzo-piano, então o fôlego de quem está parado dura o mesmo), 15% a mais por degrau acima (Fortississimo gasta 1,3×) e 15% a menos por degrau abaixo (Pianississimo gasta um quarto). A dinâmica é a do estado do boneco naquele momento ([Dinâmica pelo estado](stance-dynamics.md)); a distância da mira não conta. O anel do pente esvazia junto.
- Sem ar, a nota é liberada como ao soltar e ela respira: a recarga do item (Recarga, 0,2 s no Trompete e 0,3 s na Trompa), com um som de inspirar no lugar do som de recarga e sem o clique do fim. O som é uma das 5 inspirações gravadas (`'breath'` em `lib/pigchicken/sfx.ts`, `public/samples/chicken-breath-v1`, preparadas por `scripts/prepare-breath-recordings.py`), sorteada sem repetir a anterior e tocada até 80 cents mais aguda ou mais grave, a 0,09 do volume das Armas (24/12: era 0,12; 19/12: era 0,4, alto demais). A recarga enche como uma inspiração (`breathFill` em `sustain-note.ts`): nada nos primeiros 15% do tempo, depois o ar entra rápido e desacelera no fim (curva 1 − (1 − u)^2,5). A barra do pente e o anel da mira seguem essa curva; o pente só fica cheio no fim, como antes. Segurar Atirar não volta a tocar: é preciso apertar de novo. Apertar sem ar também respira, mesmo com “Recarrega sozinho” desligado.
- Entre as notas o ar volta pela recarga automática gradual do item (no Trompete, 1 a cada 0,25 s sem tocar; na Trompa, 1 a cada 0,35 s); enquanto a nota soa nada volta.
- Desligado (0), o pente conta notas como antes: uma por nota começada.
- Na escala Gaita ([harmonica.md](harmonica.md)) a nota puxada segurada devolve o ar na mesma velocidade em que a soprada gasta, até o pente cheio, e começa mesmo sem ar; a soprada gasta como qualquer nota. Harmônica: Fôlego 10 s.
- **Respiração circular** (09/12; caixa em Itens → Música, só aparece com Fôlego; padrão só no Didgeridoo, [didgeridoo.md](didgeridoo.md)): sem ar a nota não é solta, ela inspira sozinha na próxima semicolcheia e recupera um terço do pente; Recarregar com a nota soando inspira sem parar a nota (no tempo, o pente inteiro; fora dele, 60%). Durante a inspiração (0,2 s) o som cai a 55% e nada é gasto. O som é o mesmo das inspirações gravadas.
- **Sopro junto com a nota** (24/12; número `airVol` em Itens → Música, 0 a 1,5 em passos de 0,05; padrão 0,7, ou seja, 30% mais baixo que antes, em todos os sopros): o volume do ar que soa junto com cada nota, sobre o som original do instrumento (1). Aparece nos instrumentos com voz que tem ar (`AIR_VOICES` em `lib/pigchicken/wind-air.ts`: flautas, Trompa, tubas, Cimbasso, trombones, Vuvuzela, Fagote, Oboé, Clarinete, Gaita, Didgeridoo; o Trompete e o Sax sintetizados não têm). Vale da próxima nota em diante. Não muda as inspirações do Fôlego.
  - *Vozes gravadas:* o ar está dentro da gravação; `splitAir` o separa do tom quando o arquivo chega (o que se repete a cada período da nota é tom, o resto é ar) e os dois tocam juntos, cada um no seu volume. Em 1 a soma é a gravação original. Um pouco do ar que cai em cima dos harmônicos fica no tom, por isso 0 é “quase sem ar”. A Tuba (camada pp, a das notas fracas) é de longe a gravação com mais ar. O latido do Didgeridoo toca inteiro.
  - *Vozes sintetizadas:* multiplica o ruído de ar da voz, que desde 19/12 já é 30% do que era (`WIND_AIR` em `synth.ts`).
  - Notas dos outros jogadores no online e efeitos tocados sem o item usam o 0,7 (`NOTE_AIR`) quando não trazem o número.

## Início suave (24/12, v2.38.1)

Regra pura em `lib/pigchicken/sustain-note.ts` (`cellReach`, `startForce`, `softFade`, `beamRise`, `continuousOn`); aplicação em `forceNow`/`fadeNow`, `stepSustain`, `stepDrone` e `stepBeam` de `lib/pigchicken/combat.ts`; `fade` de `MusicOut.hold` → `playNote`.

- **Escopo:** toda nota segurada: a Nota sustentada no clique e o Slide (feixe), em qualquer instrumento e escala, no Parquinho, Templo e Vila, para cada player local. Caixa **Início suave perto do boneco** (Itens → Música, `softStart`), ligada em todos os instrumentos; aparece com a Nota sustentada ligada ou o Arpejador no Slide. Instrumento que toca notas curtas (o Sax no arpejo de fábrica) não muda.
- **Força do início:** a posição da mira, em alcance, dentro da célula clicada, no momento em que a nota começa. No lado da célula mais perto do boneco, a nota entra num fade-in de **Início suave: duração** (`softTime`, 0 a 2 s, padrão 0,6 s); no lado mais longe, entra com força total; no meio, em proporção. Numa escala de anéis, faixas ou casas conta só o trecho daquela célula; na Escala primária a célula é a folha inteira do leque. Mexer a mira depois não muda o fade-in.
- **Soma** com o Volume pela distância: ele continua dizendo até que volume a nota chega.
- **Teclas** (mira sem distância): sempre força total. **Notas ligadas** (Ligadura): não têm início próprio, seguem a emenda de 0,07 s; sem Ligadura, cada célula nova é um início.
- **Desligado:** cada voz entra com o ataque dela, como antes.
- **Saída do feixe** (`beamTime`, 0 a 2 s, padrão 0,6 s; só no Slide): o feixe cresce do boneco até onde ele termina (o primeiro obstáculo ou o alcance do item) nesse tempo com o início mais suave, e em um quarto dele com o mais brusco (`BEAM_HARD`); 0 = instantâneo, como antes. Sai devagar e acelera (quadrado do tempo). Com o Início suave desligado leva sempre o tempo inteiro. O feixe só acerta inimigos e blocos quando chega. Depois de sair, mover a mira não o recolhe; soltar e apertar sai de novo.
- **Online:** os outros veem o feixe crescer; o som dele lá entra sem o fade-in.

## Soltar Atirar (ou trocar de célula)

- O som some em 0,12 s, a partir do volume em que está (sem nova nota nem ataque); o rastro para de crescer e se apaga em 0,6 s; a nota segue na mesma direção na velocidade do item, com o alcance inteiro pela frente.

## Cancelamento

- Cancelar o tiro: a nota some com um sopro e o som corta.
- Trocar de item, um golpe, deslizar sem Atirar deslizando, sentar num instrumento fixo: a nota é liberada como ao soltar. Se o passo do player parar de rodar (saiu da cena, morreu), a nota é liberada depois de 0,25 s sem ninguém segurando. Saindo o player do lobby, ela some com ele.

## Online

- A fase segurada é só local. Ao ser liberada, a nota vai aos outros navegadores como um tiro comum (`NetShot` 'b', marcado `sl: 1`) do ponto onde estava, já na velocidade do item: quem assiste vê a nota sair nesse momento, sem o rastro nem o som segurado. Ela voa em silêncio lá (02/12): antes tocava uma nota nova ao chegar, que soava como uma segunda nota ao soltar.

## Mira e controles

- Mouse e toque: a distância do ponteiro (ou do dedo) dá o volume e o slide.
- Analógico: o quanto o analógico está empurrado dá o volume ao começar; empurrar mais sobe, soltar um pouco desce.
- Teclas: sem distância, a nota começa sempre no volume máximo e não tem slide; trocar de célula girando a mira continua começando notas novas (emendadas, com a Ligadura).
- Ligadura, Fôlego e Slide máximo valem para todos os players locais, em qualquer mira, no Parquinho, Templo e Vila. Online, a nota liberada continua indo aos outros como antes; o ar e a emenda são só do som local.

## 03/12, v2.23.0: tubas e Vuvuzela

- A Tuba Iberian, a Tuba Elgar, o Cimbasso e a Vuvuzela vêm com a Nota sustentada ligada ([tubas.md](tubas.md)). Ligadura: desligada na Iberian (cada nota com ataque), ligada nas outras três. Slide máximo de 1 semitom nas tubas e de meio na Vuvuzela; Fôlego de 8, 10, 6 e 6 s.
- Com **Nota única** (Vuvuzela) a célula é a nota da tônica: mexer a mira nunca começa outra nota; só uma mudança de registro pelo estado do boneco (Voando e Slide, uma oitava acima) começa a nota nova, ligada pela Ligadura. Um sopro com várias notas no cone segura um som só.
- **Desafinação de fábrica** soma o desvio do exemplar ao som da nota segurada e ao do slide ([tubas.md](tubas.md)).

## Harpejji e Violão — 09/12, v2.26.0; tremolo atravessando a corda — 19/12, v2.35.0

- Uma escala pode dizer quando a Ligadura vale e dobrar a nota segurada atravessando a corda (`ties` e `across` de `InstrumentScale`; neutros nas outras escalas, onde a nota desliza pelo alcance).
- O Violão vem com a Nota sustentada desligada desde 24/12 ([guitar.md](guitar.md)); o que segue vale com ela ligada.
- Nas escalas Harpejji e Violão a Ligadura só emenda notas da **mesma corda** (mudar de traste/degrau); outra corda é um toque novo, com ataque.
- As duas metades de cada casa (16/12) saíram em 19/12, no Harpejji e no Violão: cada casa é uma nota. Com as Notas cromáticas desligadas, a nota da casa é a da escala da zona mais próxima.
- **Tremolo (19/12):** com a nota segurada, mover a mira de lado atravessando a corda dobra a nota para cima (na direção da corda mais aguda) ou para baixo (na da mais grave), até o Slide máximo (1 semitom nos dois), com zona morta perto do começo e a dobra inteira um pouco antes da borda do leque (`across` de `InstrumentScale`, `acrossBend` em `lib/pigchicken/guitar.ts`, `Sustain.x0` em `combat.ts`). Substitui o bend só para cima do Harpejji (`sideBend`, `bendWidth`). Os dois vêm com Nota sustentada no clique e Ligadura ligadas. Regras em [guitar.md](guitar.md) e [harpejji.md](harpejji.md).

## Vara (Trombone de vara) — 20/12, v2.36.0

- Na escala Vara a nota segurada segue a vara sem degraus (glissando) enquanto a mira fica na mesma faixa (parcial); outra faixa ataca outra nota (ligada com a Ligadura, com o salto de lábio). A vara andando rápido abaixa a nota (língua) e, ao parar noutra nota, ataca a nova; soltar Atirar com a vara indo para fora rápido faz caída, voltando rápido faz doit (o fim da nota dura o tempo da caída). O pedal gasta o dobro do fôlego. Regras em [trombone.md](trombone.md).
- `Held.setPitch` aceita o tempo da rampa (a caída usa 0,28 s) e `Held.setMute` leva a surdina à nota soando.
