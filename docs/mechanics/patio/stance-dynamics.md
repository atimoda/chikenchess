# Pátio: dinâmica pelo estado do boneco

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Comportamento atual; ideias futuras ficam fora daqui.

Código: regras puras em `lib/pigchicken/stance-dynamics.ts` (`DYNAMICS`, `DYNAMIC_VEL`, `dynamicGain`, `STANCES`, `stanceOf`, `bindStance`, `DEFAULT_STANCE_DYNAMICS`, `STANCE_PARAMS`, `defaultStances`, `cleanStances`, `withStanceSet`, `stanceItem`); a tabela de cada instrumento em `ItemDef.stances` (`lib/pigchicken/items.ts`, `stanceParamMeta`); aplicação em `lib/pigchicken/combat.ts` (`stance` e `seatJump` por player no `Loadout`, `staged`, `dynGain`, `noteVol`, getters `stance` e `dynamic`); painel em `components/pigchicken/stance-editor.tsx` (seção de `items-panel.tsx`); disco e marca na mira em `components/pigchicken/draw/volume-ring.ts`. Testes: `tests/pigchicken-stance-dynamics.cases.cjs`.

## 03/12, v2.23.0

### Escopo

- Todo instrumento que ela carrega, em qualquer escala (primária, quintas, tensão, espiral, campo harmônico, Hangdrum, Flauta tripla, Marimbula, Cordas soltas, Estrela e Bateria quando ligadas num instrumento de mão), e o Piano de cauda. Armas, esportivos, consumíveis e bastões não têm dinâmica.
- Parquinho, Templo e Vila, local e online, para cada player local, com qualquer controle.
- Sentada na Harpa de pedal ou na Bateria não há estado: as binds de movimento são do próprio instrumento (sustenido, peças) e ele toca como antes. Sentada num instrumento que toca a Estrela (o Piano de cauda) valem as binds, ver abaixo.

### Estados

O estado sai do que o motor diz do corpo dela a cada quadro (`stanceOf`), mais a velocidade e a bind Correr:

| Estado | Quando | Dinâmica padrão |
| --- | --- | --- |
| Chocando | chocando (parada ou andando) ou preparando o salto de choque | Pianississimo (ppp) |
| Agachado | agachada parada, inclusive com Correr segurado parada ([movimento](../chicken/movement.md)) | Pianissimo (pp) |
| Agachado andando | agachada acima de 5 px/s | Mezzo-piano (mp) |
| Agachado correndo | agachada acima de 5 px/s com Correr segurado | Pianissimo (pp) |
| Planando | no ar com Pular segurado, descendo | Piano (p) |
| Parado | parada, olhando para cima, na parede, carregada ou num portal | Mezzo-piano (mp) |
| Andando | andando | Mezzo-piano (mp) |
| Correndo | correndo | Mezzo-forte (mf) |
| Pulando | no ar sem Pular segurado, ou em queda rápida | Forte (f) |
| Voando | no ar com Pular segurado, subindo (ou sem velocidade vertical) | Fortissimo (ff) |
| Slide | deslizando | Fortississimo (fff) |

- **Sentada no Piano de cauda** (`bindStance`): as binds valem como se ela se movesse: Pular é Pulando e, segurado por 0,3 s, Voando; Chocar é Chocando; Agachar é Agachado (com Esquerda ou Direita, Agachado andando; com Correr junto, Agachado correndo); Correr é Correndo; Esquerda ou Direita, Andando; nada, Parado. Ordem como no corpo: Pular primeiro, depois Chocar (a não ser com Agachar), Agachar, Correr. Planando e Slide não têm bind.

### Volume

- Cada dinâmica tem um volume de nota (`DYNAMIC_VEL`): ppp 0,14, pp 0,24, p 0,36, mp 0,5, mf 0,65, f 0,8, ff 0,9, fff 1.
- **Forte é o volume que o instrumento tinha antes da dinâmica** (`dynamicGain` = volume da dinâmica ÷ o do Forte): ppp 17,5%, pp 30%, p 45%, mp 62,5%, mf 81%, f 100%, ff 112,5%, fff 125% do volume de antes.
- **Soma com as outras influências:** multiplica o que já mudava o volume, sem substituir: o Volume pela distância da mira ([músicas e instrumentos](songs.md)), a posição ao longo da corda nas Cordas soltas, a profundidade do gatilho na Estrela e a força de cada toque na Bateria. Vale para a nota do tiro, as notas simultâneas, os outros tubos da Flauta tripla, o rasgueado do Golpe, o arpejo ao arrastar da Harpa de lira e as notas do acumulador da Estrela (que guardam o volume com que foram tocadas).
- **Nota segurada:** na Nota sustentada no clique (Trompete, Trompa) e no feixe do violino, o volume acompanha o estado enquanto a nota soa: pular no meio da nota faz crescendo, agachar faz diminuendo (rampa de ~0,03 s). O timbre que depende da força (o filtro da Trompa) fica o do começo da nota.
- **Estrela:** o volume da nota é o da dinâmica (não o Forte como referência), como antes; o Volume pela distância não vale nela.
- **Online:** a dinâmica é do som de quem toca. Nos outros navegadores as notas dos outros players soam no volume fixo de sempre.

### Parâmetros por estado

- Além da dinâmica, cada estado pode trocar números do instrumento enquanto ela está nele (`STANCE_PARAMS`): Notas simultâneas (projéteis por tiro), os intervalos da 2ª à 4ª nota e o Afastamento entre elas (24/12; [chord-intervals.md](chord-intervals.md)), Delay entre as notas (antes Rasgueado), Cadência (desde 03/12; até 19/12 era a Velocidade do tremolo dos instrumentos com Tremolo de rasgueado, que agora segue a Velocidade do arpejo), Duração da nota, Registro (oitava), Velocidade do arpejo (desde 19/12 em notas por tempo da zona, `arpBeat`; [arpeggiator.md](arpeggiator.md)), Notas ao estourar, Vibrato natural (profundidade e velocidade), Tremolo, Velocidade da nota, Harmonia por nota, Paralisa, Recuo no ar e, desde 09/12 (v2.26.0), **Notas cromáticas** (ligadas ou desligadas: se o instrumento toca as notas de fora da escala da zona naquele estado; [harpejji.md](harpejji.md)). Desde 10/12 (v2.27.0), **Dedilhado** (o intervalo entre as notas simultâneas, em tempos da música da zona) e, nos instrumentos com a escala Violão ligada, **Afinação** ([guitar.md](guitar.md)). Os limites são os do painel Itens. Desde 09/12 (v2.26.0), num instrumento cujo Som é Synth, também os nove números do Synth (corte, ressonância e envelope do filtro, LFO, desafinação dos osciladores, sub-oscilador, distorção, eco): [hand-synth.md](hand-synth.md).
- O valor do estado vale no lugar do valor do item (`stanceItem`) para tudo que o combate lê dele naquele quadro: som, notas em voo e o desenho da escala (um Registro diferente desloca a escala desenhada). Uma nota já tocada ou em voo não muda.
- **Padrão do jogo:** o Violão (desde 10/12, v2.27.0) toca Forte em todos os estados e troca as Notas simultâneas: 3 Chocando (quinta e décima), 2 Agachado (décima parado, sexta andando, quinta correndo), 4 Pulando, Voando e Planando com Dedilhado de semicolcheia, 4 no Slide com Delay 0 (1 nos outros); até 09/12 eram 4 Chocando, 3 Agachado e 2 nos outros, na regra geral de dinâmica ([guitar.md](guitar.md)). A Balalaika (03/12) troca 1 nota Chocando (só a melodia) e 2 Agachado (3 nos outros), Delay lento Agachado (0,06 s, arpejado) e seco no Slide (0,004 s), e Velocidade do arpejo do tremolo em Fusa Voando e no Slide (Sextina nos outros; Correr dobra); a dinâmica é a regra geral ([balalaika.md](balalaika.md)). O Cimbasso (03/12) tem piso em Piano (Chocando, Agachado e Agachado correndo tocam p) e mais Harmonia por nota Voando (30) e no Slide (34); a Vuvuzela nunca fica abaixo de mf (Chocando, Agachado e Agachado correndo mf; Agachado andando, Planando, Parado e Andando f; Correndo e Pulando ff; Voando e Slide fff, com Registro uma oitava acima) ([tubas.md](tubas.md)). A Harmônica (04/12) troca 3 notas simultâneas Chocando e 2 Agachado (1 nos outros): na escala Gaita são furos vizinhos no mesmo sopro; a dinâmica é a regra geral ([harmonica.md](harmonica.md)). O Harpejji (09/12) troca 3 notas simultâneas Chocando (terça e sétima) e 2 Agachado (sexta) (1 nos outros) e tem as Notas cromáticas ligadas só Chocando e Planando; o Piano de cauda (09/12) tem as Notas cromáticas ligadas só Chocando ([harpejji.md](harpejji.md)). Uma tabela de estados salva antes de 09/12 ganha essas entradas de Notas cromáticas do código (`applySavedItem`). O Synth de mão (09/12) tem Forte em todos os estados (o volume não muda) e troca os números do Synth em cada um: o estado muda o timbre ([hand-synth.md](hand-synth.md)).

### Painel

- Itens → **Dinâmica pelo estado** (seção logo depois de Música, só em instrumentos; fora da Harpa de pedal e da Bateria): uma linha por estado com a lista da dinâmica (Pianississimo … Fortississimo) e um **+** que acrescenta um parâmetro àquele estado, começando no valor do próprio item. Cada parâmetro acrescentado vira um slider com um × para tirar.
- Um estado diferente do padrão do jogo fica amarelo com a setinha de voltar. Entra no Salvar no game, no Salvar no Pátio e no Reverter para o padrão como os outros campos da ficha (`stances` em `ITEM_FILE_KEYS`; os parâmetros de um estado são uma lista, guardada inteira nos níveis de `patio-tuning.ts`). Fichas salvas antes ficam com a tabela do código.

### Na mira

- O disco do Volume pela distância em volta da mira passa a mostrar o volume final (distância × dinâmica) e aparece em todo instrumento com estado, mesmo sem variação pela distância; o anel tracejado do máximo continua só quando a distância muda o volume. Embaixo do disco fica a marca da dinâmica atual (ppp … fff). Na Estrela a marca continua no vão de baixo da estrela. Num instrumento com o Som Synth (09/12) o disco mostra o quanto o filtro está aberto no estado atual, no lugar do volume, e a marca só aparece quando o estado não é Forte.

## Limitações

- Os volumes de cada dinâmica foram escolhidos por número, sem ouvir em aparelho; são ponto de partida para ajuste de ouvido.
