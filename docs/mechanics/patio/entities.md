# Pátio: Entidades (A Vigia)

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md).

- **Entidades, primeira etapa: A Vigia (08/12, v2.25.0;** regras em `lib/pigchicken/entity.ts`, dados da Vigia em `lib/pigchicken/entity-vigia.ts`, desenho em `components/pigchicken/draw/entity.ts`, ligação em `components/pigchicken/parquinho.tsx`, elemento em `lib/pigchicken/layout.ts` e `layout-sync.ts`**):** um chefe musical. A Entidade é um rosto gigante feito de partes soltas, tirado de uma ilustração de arte abstrata; ela não é morta, é **afinada**.
  - **Onde:** o elemento **Fogueira da Miração** (Modo editor → Música; tamanho fixo 150 × 250, fica no piso abaixo de onde é solto). Cada Fogueira do Pátio tem a sua Entidade; hoje toda Fogueira traz A Vigia. A Fogueira é um alvo do tipo botão com o rótulo `entity:<id do elemento>` (caixa de golpe 130 × 240 a partir do pé), então qualquer golpe ou tiro conta como batida.
  - **Forma pixel (fora da Miração):** a Entidade dorme como um corpo pequeno em pixel (74 × 92 pixels, desenhado a 2×), flutuando 150 px acima do pé da Fogueira e balançando a cada dois tempos da zona. A fogueira são três pedras e chamas nas cores dos graus da escala.
  - **Acordar:** 3 batidas (`WAKE_KNOCKS`). Uma batida é esquecida 4 s depois da última (`KNOCK_MEMORY`). Cada batida solta faíscas; a chama cresce com as batidas.
  - **Expansão** (1,6 s): os pixels do corpo se espalham em blocos e somem, enquanto as 35 partes chegam voando de longe, girando, até o lugar delas. O meio do rosto fica 380 px acima do pé da Fogueira; o rosto tem 384 × 492 px no mundo (escala 0,48 da folha de peças).
  - **Partes soltas:** as 35 partes são desenhadas uma a uma, por cima da base (o capuz, com um vazio escuro atrás de cada parte). Cada parte flutua poucos pixels no próprio ritmo; as 17 penduradas (folhas, pingente e broto) balançam como pêndulos presos pelo topo, um vaivém a cada dois tempos; as duas faixas do capuz giram em volta da cabeça; a flor da coroa balança e pulsa na batida, o terceiro olho e a boca pulsam, os olhos piscam a cada 3,7 s, a serpente mastiga no tempo. Na **Peia** (nota perdida ou parte afinada) todas se afastam do meio da cabeça por um instante e voltam.
  - **Vozes:** sete partes cantam, cada uma com quantas notas rebatidas precisa para afinar: olho esquerdo 2, olho direito 2, boca 3, nariz 2, bochecha esquerda 2, bochecha direita 2 e terceiro olho 4. O terceiro olho é a última voz: só canta e só recebe nota quando as outras seis estão afinadas; antes disso a nota rebatida que chega nele some com uma faísca cinza.
  - **Notas:** as vozes abertas se revezam (pergunta e resposta). Cada nota é um tiro-nota do combate ([Templo](temple.md)): sai da parte 2 tempos antes e chega ao anel de 72 px em volta do player mais próximo exatamente no tempo. As notas vêm da escala da zona, em motivos próprios de cada voz, na cor do grau. Os tempos do compasso em que as notas chegam aumentam com as vozes já afinadas: 0 afinadas, tempos 1 e 3; 1, tempos 1, 3 e 4; 2, tempos 1, 2 e 3; 3, os quatro tempos; a partir de 4, entram contratempos (`BAR_PATTERNS`).
  - **Afinar:** rebater é o rebate normal (qualquer golpe melee, julgamento PERFEITO, BOM ou FORA pelo tempo de chegada). A nota rebatida voa para onde a mira aponta; ao tocar uma voz aberta, enche o anel de harmonia dela em 1/necessárias. Anel cheio: a parte fica afinada, ganha um brilho dourado que pulsa na batida e para de atirar. Só as notas da própria Entidade contam: tiros, golpes e notas de instrumentos ou de outras fases não afinam nada.
  - **Ecos:** três cópias pequenas em pixel (42 × 52 pixels, a 2×) circulam o rosto numa elipse (0,9 rad/s). Uma nota rebatida que encontra um eco (raio 30 px) é engolida: o eco estoura e volta 8 tempos depois. É o único jeito de tirá-los do caminho.
  - **Nota perdida:** a voz que atirou a nota perde metade de uma nota de harmonia (`MISS_COST`), se ainda não estiver afinada, e o rosto faz uma Peia curta. Não há dano nem derrota nesta etapa.
  - **Fim:** com as sete vozes afinadas as notas em voo somem, há 4 s de fogos sobre o rosto, ele se desmancha em 1,1 s e a Entidade volta à forma pixel com um brilho dourado. Pode ser acordada de novo; a afinação recomeça do zero.
  - **Abandono:** se o player mais próximo ficar a mais de 1100 px do meio do rosto por 5 s, a Entidade se recolhe na forma pixel e perde a afinação. Apagar a Fogueira no editor também a recolhe e limpa as notas dela.
  - **Interface:** acima do rosto, o nome (“A Vigia”) e um ponto por voz, cheio quando afinada. Em cada voz aberta, um anel em volta da parte mostra a harmonia.
  - **Sons:** efeitos da fase de notas, no volume de Efeitos: disparo baixinho na voz da parte, nota ao acertar uma voz, trinado ao afinar, acorde com gongo ao acordar e ao terminar, gongo abafado na batida e ao se recolher, estalo no eco.
  - **Arte:** a folha `public/pigchicken/entities/vigia/atlas.webp` (2048 × 1409) traz a base e as 35 partes; `pixel.png` e `echo.png` são as formas pixel. A origem é o desenho em camadas `data/pigchicken/entities/vigia/entidade-partes.svg` (uma camada por parte, recortada pelos contornos do desenho) com as medidas em `entidade-partes.json`. A folha e os números de `entity-vigia.ts` foram gerados a partir desse SVG fora do repositório, a 0,4 do tamanho.
  - **Escopo:** todos os modos do Pátio, todos os players locais (as notas miram o mais próximo). No Pátio online a Entidade ainda não é sincronizada: cada navegador simula a sua, e os outros players não veem as notas nem a afinação dela. Testes: `tests/pigchicken-entity.cases.cjs`.

## Clima (23/12, v2.38.0)

Enquanto está acordada, a Entidade traz um evento natural, escolhido em **Clima do boss** na Fogueira (`params.weather`, padrão Chuva, Nenhum desliga). Detalhes em [weather.md](weather.md).

## Piks ao afinar (10/12, v2.27.0)

A Fogueira da Miração tem o campo **Piks** (`params.piks`, padrão 500, zero desliga), editável pelo lápis do Modo editor. No instante em que todas as vozes da Entidade ficam afinadas (o mesmo momento do som final), os Piks pulam da Fogueira em bolos ([piks.md](piks.md)).

## Ainda não feito

Fica para as próximas etapas, descritas no documento de conceito: os atos 2 (A Peia) e 3 (A Expansão), a entrada pelo Chá da Miração, a alma da Entidade como prêmio, um Pátio de exemplo, a sincronização no online, sons próprios e as outras dez Entidades.
