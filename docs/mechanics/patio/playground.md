# Pátio: Parquinho (balanço, gangorra, escorregador, trepa-trepa, Star Flyer, roda-gigante e montanha-russa) e Peso

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O Modo editor fica em [editor.md](editor.md) e as classes de personagem em [characters.md](../chicken/characters.md).

Código: regras puras e física em `lib/pigchicken/playground.ts`, `lib/pigchicken/starflyer.ts`, `lib/pigchicken/ferriswheel.ts` e `lib/pigchicken/rollercoaster.ts`; estado em tempo real e rede em `lib/pigchicken/playground-store.ts` (online pela mensagem `share`, chave `pg`, em `lib/pigchicken/net-world-sync.ts`); integração de quadro, atropelamento dos carrinhos e colisores móveis em `components/pigchicken/playground-play.ts`; desenho em `components/pigchicken/draw/playground.ts`, `draw/starflyer.ts`, `draw/ferriswheel.ts` e `draw/rollercoaster.ts`; hit-boxes de embarque em `components/pigchicken/draw/hitboxes.ts`; colisores base em `components/pigchicken/patio-layout.tsx`; editor visual de nós em `components/pigchicken/coaster-points.tsx`; painel Editar e miniaturas em `components/pigchicken/playground-fields.tsx`; rotação do assento, lançamento (`launch`) e rampa do escorregador (`slideSlope`) em `lib/chicken/engine.ts`. Teste: `tests/pigchicken-playground.cases.cjs`.

Vale em todos os modos do Pátio (offline, tela dividida e online), para todos os players locais, bots, pintinhos e players remotos.

## Parâmetro Peso (`weight`)

- Adicionado em **Ajustes → Movimento** (`lib/chicken/params.ts`, `param-meta.ts` e `species.ts`), incluído no **Salvar no game** e no **Reverter para o padrão**, com fator próprio por classe:
  - **Pintinho / Kids:** `0,25×` (5 kg)
  - **Galinha / Chi:** `1,00×` (20 kg, base)
  - **Raposa / Ken:** `1,20×` (24 kg)
  - **Humano / Hum:** `2,50×` (50 kg)
  - **Porco / Pig:** `4,00×` (80 kg)
- **Efeito:** determina o torque e a velocidade de descida/catapulta na **Gangorra**, a inércia e a força do passo no **Balanço**, e dá um leve bônus de embalo na calha do **Escorregador**. Não altera o knockback de combate (`knockbackTaken`).

## Os elementos do grupo Parquinho

Todos ficam no grupo **Parquinho** da paleta do Modo editor, pousam no chão ao soltar, podem ser redimensionados e não bloqueiam tiros nem notas. Eles continuam rodando e interativos mesmo com o Modo editor aberto, permitindo ajustar parâmetros e testar o comportamento em tempo real.

### Balanço (`swing`)
- **Estrutura:** pórtico em "A" (padrão 400 × 320, mínimo 160 × 180) com barra superior pisável e de **1 a 4 balanços** lado a lado (padrão **2**; alterar a quantidade no Editar ajusta a largura proporcionalmente ao redor do centro).
- **Em pé no assento (sem sentar):** começa parado na vertical. Cada assento é uma plataforma móvel (`data-chicken-catch-dive`, então cair do ar com **Chocar** pousa no assento em vez de atravessar); quando um boneco sobe e anda para a esquerda ou direita, empurra o balanço na direção da caminhada (ponderado pelo Peso), e cair fazendo **super-queda** (Chocar segurado no ar) aplica um tranco forte proporcional ao Peso e à altura da queda. Sem impulso, volta gradualmente ao repouso.
- **Sentado (`Usar` / padrão `E`):** em cima ou próximo de um assento livre, aparece a tecla de **Usar**; apertá-la senta e fixa o boneco no assento (1 por balanço), girando o corpo junto com o pêndulo (inclusive no online).
- **Embalo e giro 360°:** **Esquerda / Direita** bombeia gradualmente com inércia — segurar um único lado não dá volta; alternar frente e trás no ritmo acumula velocidade até cruzar o topo (180°) e dar voltas completas de **360°** em torno da barra superior. Bonecos mais pesados têm mais inércia.
- **Sair:** **Pular** lança o boneco conservando a velocidade tangencial do arco/giro; **Usar** solta de forma mais suave.
- **Editar:** **Balanços** (1 a 4), **Dureza** (0% a 100%, padrão 50%: quanto maior, mais devagar ganha embalo e mais ciclos exige para dar 360°) e **Cor** (Clássico, Azul e amarelo, Verde e laranja).

### Gangorra (`seesaw`)
- **Estrutura:** cavalete central com batentes de borracha nas pontas e prancha dinâmica inclinável (padrão 460 × 150, mínimo 220 × 90).
- **Mecânica:** qualquer quantidade de bonecos (players, bots, pintinhos, online) pode subir e andar sobre a prancha. Cada um aplica torque `Peso × distância do centro`, descendo o lado mais pesado proporcionalmente à diferença de peso.
- **Repouso real:** quando ninguém está em cima, a gangorra desacelera e **fica caída do lado em que parou**, sem mola de retorno ao centro.
- **Catapulta e super-queda com Chocar:** a prancha usa `data-chicken-catch-dive`, então cair do ar segurando **Chocar** (super-queda) pousa em qualquer ponto da gangorra sem atravessar e multiplica o **peso efetivo** proporcionalmente à altura de onde o boneco caiu em relação ao centro (somado ao efeito alavanca da distância até o pivô), permitindo inclusive que um boneco leve derrube e catapulte um mais pesado na ponta oposta. Quedas comuns também somam impulso de impacto.
- **Editar:** **Dureza** (0% a 100%, padrão 50%: quanto maior, mais resistência para inclinar e virar) e **Cor**.

### Escorregador (`slide`)
- **Estrutura:** escada inclinada com degraus, plataforma plana no topo com guarda-corpo e calha côncava (padrão 440 × 260, mínimo 220 × 130).
- **Mecânica:** qualquer classe sobe pela escadinha caminhando (rampa + degraus individuais de mão única, além de haste/pilares escaláveis para quem escala) e pode andar ou se pendurar no **corrimão** (barra de dois lados ao longo da escada e do topo). Ao entrar na calha, a gravidade da rampa acelera o boneco automaticamente em pose de deslize (`slide`); segurar na direção da descida ou **Agachar/Chocar** aumenta o embalo, segurar na direção contrária sem Cima apenas freia/resiste um pouco, e **Pular** sai mantendo a velocidade. Caminhar na direção da subida da calha segurando **Cima** sobe pelo próprio escorrega (inclusive subindo direto da base pelo chão), com uma força contrária proporcional à inclinação reduzindo a velocidade durante a subida; soltar Cima faz escorregar de volta.
- **Editar:** **Cor** e **Virado para a esquerda** (espelha escada e calha).

### Trepa-trepa (`monkeybars`)
- **Estrutura:** barras metálicas de escalada (padrão 460 × 270, mínimo 200 × 140) em três formatos: **Ponte reta**, **Arco** e **Escada em pirâmide**.
- **Mecânica:** as barras horizontais/arqueadas são superfícies de dois lados (`data-chicken-wire`), permitindo andar por cima ou **se pendurar por baixo** (subindo com **Cima** ou trocando de face com **Chocar + Pulo**). As escadas laterais combinam degraus de mão única (qualquer boneco sobe) com hastes verticais escaláveis. Pousar ou se agarrar na estrutura provoca uma leve vibração dinâmica.
- **Editar:** **Formato** e **Cor**.

### Star Flyer (`starflyer` — réplica do *Around the World Star Flyer* de Edimburgo)
- **Estrutura:** torre treliçada gigante iluminada com luzinhas de Natal, estrela/globo giratório no topo, plataforma de embarque elevada com escadinhas laterais, coroa giratória que sobe e desce pela torre e **4 a 12 cadeiras duplas** (padrão **8 duplas = 16 lugares**) em projeção 2.5D com abertura centrífuga realista e **Altura das cordas** configurável (`chainLength`, **60–500 px**, padrão **240 px**), com as duas correntes conectadas exatamente da borda circular inferior da coroa até os cantos da barra superior de cada cadeira (padrão **760 × 1800 px**, redimensionável a partir de 320 × 520). A base, o topo e a treliça central possuem colisores (base/escadas e topo pisáveis; haste da torre escalável).
- **Embarcar e sair:** perto de qualquer cadeira dupla com vaga livre (raio de `64 px`, visível na camada **Hit-boxes** em magenta tracejado junto dos assentos do Balanço), aparece `[E]` (**Usar**). Apertar **Usar** senta o boneco ao lado de quem já estiver naquela dupla; vários players locais e online podem andar juntos. **Pular** arremessa o boneco a partir da posição exata da cadeira somando a velocidade tangencial, o arremesso centrífugo e um impulso para cima; **Usar** (`E`) também projeta no embalo do giro, porém com arremesso mais suave que o Pulo.
- **Direção sensível ao lado do giro (`Esquerda / Direita`):** tanto na influência automática quanto no modo Manual, a direção acompanha o deslocamento horizontal real da cadeira na tela — quando a cadeira está indo da **esquerda para a direita**, **Direita** acelera e **Esquerda** freia (ou inverte no Manual); quando vira de lado e passa a ir da **direita para a esquerda**, **Esquerda** acelera e **Direita** freia/inverte.
- **Modos:**
  - **Automático ao embarcar** *(padrão)*: parado na base; após o 1º embarque conta a **Espera de embarque** (padrão 4 s), sobe girando até o topo, cruza pelo **Tempo no topo** (padrão 12 s) e desce desacelerando até parar.
  - **Sempre rodando:** repete o ciclo continuamente mesmo vazio.
  - **Manual:** o piloto (1º passageiro sentado; transfere automaticamente se ele sair) controla **Cima/Baixo** (sobe/desce), **Esquerda/Direita** (acelera, freia e inverte o sentido conforme o lado da volta) e **Shift / Correr** (boost 1,65×). Vazio no Manual, volta suavemente para a base após 2 s.
- **Influência dos passageiros (`riderInfluence`, 0%–100%, padrão 15%):** nos modos automáticos, cada passageiro segurando Esquerda/Direita (acompanhando o sentido horizontal da própria cadeira) ou Shift exerce esse percentual de boost/freio sobre a velocidade do giro.
- **Resposta manual (`manualResponse`, 10%–200%, padrão 100%):** controla o quão gradual ou brusca é a aceleração, frenagem e inversão de direção no modo Manual.
- **Câmera no brinquedo:** configurável no Editar com **Zoom-out na altura** (0%–70%, padrão 22%), **Acompanhar a cadeira** (0%–100%, padrão 35%), **Vista panorâmica** (olhar para baixo no topo, 0–300 px, padrão 80 px) e **Suavidade da câmera** (0,2–4,0 s, padrão 1,2 s).
- **Temas:** **Natal de Edimburgo**, **Noite Real** e **Clássico Parque**.

### Roda-gigante (`ferriswheel`)
- **Estrutura:** roda metálica gigante de aro duplo com raios treliçados, luzinhas piscantes correndo pela estrutura, cubo central iluminado com estrela festiva, duas pernas treliçadas em "A", plataforma de embarque elevada com escadinhas laterais e **6 a 20 cabines duplas** suspensas (padrão **12 duplas = 24 lugares**) com **Balanço das cabines** em pêndulo amortecido (`cabinSwing`, **0%–100%**, padrão **50%**) que reage à aceleração da roda e aos movimentos dos passageiros (padrão **1100 × 1260 px**, redimensionável a partir de 420 × 480). A base/escadas e o topo do cubo central são pisáveis, e as duas pernas em "A" são escaláveis.
- **Embarcar e sair:** perto de qualquer cabine com vaga livre (raio de `64 px`, destacado na camada **Hit-boxes** em magenta tracejado junto dos assentos do Star Flyer e do Balanço), aparece `[E]` (**Usar**). Apertar **Usar** senta o boneco ao lado de quem já estiver na cabine; vários players locais e online podem andar juntos. **Pular** arremessa o boneco a partir da posição exata da cabine com a velocidade tangencial do giro + impulso para cima; **Usar** (`E`) solta também no embalo do giro, de forma mais suave que o Pulo.
- **Controle direcional 2D tangencial (`Esquerda / Direita / Cima / Baixo`):** tanto na influência automática quanto no modo Manual, a direção pressionada é projetada na tangente da posição atual da cabine na roda — pressionar para o lado em que você quer que a cabine ande na tela acelera ou inverte o giro naquele sentido, e balançar **Esquerda / Direita** também balança suavemente a própria cabine.
- **Modos:**
  - **Automático ao embarcar** *(padrão)*: parada com a cabine 0 alinhada na estação inferior; após o 1º embarque conta a **Espera de embarque** (0–15 s, padrão 3 s), gira pelo número configurado de **Voltas por ciclo** (1–6, padrão 2) na **Velocidade do giro** (6–120 °/s, padrão 24 °/s) e estaciona suavemente alinhando a próxima cabine na base.
  - **Sempre rodando:** gira continuamente mesmo vazia.
  - **Manual:** o piloto (1º passageiro sentado; transfere automaticamente se ele sair) acelera, freia e inverte o giro com **Esquerda / Direita / Cima / Baixo** (projeção tangencial 2D) e usa **Shift / Correr** para boost de **2,0×**, com **Resposta manual** ajustável (`10%–200%`, padrão `100%`). Soltando os controles, desacelera suavemente por inércia.
- **Influência dos passageiros (`riderInfluence`, 0%–100%, padrão 15%):** nos modos automáticos, cada passageiro pressionando as direções ou Shift acelera ou freia levemente o giro da roda.
- **Câmera no brinquedo:** configurável no Editar com **Zoom-out na altura** (0%–70%, padrão 24%), **Acompanhar a cabine** (0%–100%, padrão 45%), **Vista panorâmica** (olhar para baixo no topo, 0–300 px, padrão 90 px) e **Suavidade da câmera** (0,2–4,0 s, padrão 1,2 s).
- **Temas:** **Natal de Edimburgo**, **Noite Real** e **Clássico Parque**.

### Montanha-russa (`rollercoaster`)
- **Trilho personalizável e editor no mapa (`components/pigchicken/coaster-points.tsx`):** curva suave (*Catmull-Rom* centrípeta) formada por nós arrastáveis direto no Pátio (padrão **2000 × 680 px**, redimensionável a partir de 480 × 240, com reajuste automático da caixa ao puxar nós para fora). Clicar na curva insere novo nó; duplo clique ou `Delete` remove (mínimo 3 nós); setas movem fino (Shift = 10 px).
- **Tipos de trecho (por segmento entre dois nós):** **Normal** (gravidade pura), **Estação** (plataforma elevada com escadas, embarque e estacionamento), **Corrente de subida** (puxa o trem na velocidade `liftSpeed`), **Acelerador** (dispara o trem até `boostSpeed`) e **Freio** (reduz suavemente a velocidade).
- **Peças prontas e modelos (presets):** no painel Editar, troque entre **Clássica**, **Looping 360°** e **Lançamento (Vai-e-Volta)** ou carimbe peças diretamente após o nó selecionado (**`+ Subida`**, **`+ Queda`**, **`+ Morro`**, **`+ Looping 360°`**, **`+ Acelerador`**, **`+ Freio`**). O circuito pode ser **Fechado** (retorno suave em 2.5D atrás da estrutura até a estação) ou **Aberto / Vai-e-Volta** (batentes com mola nas pontas, permitindo voltar de ré por subidas e loopings).
- **Trem articulado e física:** de **1 a 6 vagões** em fila (padrão **4 vagões = 4 cadeirinhas** uma atrás da outra), acompanhando a tangente da curva (inclusive girando 360° de cabeça para baixo no topo dos loopings), com gravidade tangencial real, rollback natural em subidas sem embalo e leve influência do **Peso** dos passageiros.
- **Andar no trilho e atropelamento:** toda a estação, escadas e trechos normais do trilho são pisáveis (`data-chicken-line`), e o topo invertido dos loopings funciona como barra de dois lados (`data-chicken-wire`), permitindo andar, correr e escalar pelo percurso. Quando um carrinho em movimento (`|v| > 95 px/s`) bate num boneco fora do assento (player, bot ou pintinho), empurra-o com força via `impulse` na direção do movimento do trem.
- **Embarque, saída e modos:** `[E]` (**Usar**) perto de qualquer vagão livre (raio `64 px`, destacado em magenta na camada **Hit-boxes**) embarca; **Pular** arremessa o boneco em projeção tangencial a qualquer momento do percurso; **Usar** solta de forma mais suave. Modos **Automático ao embarcar** (espera, voltas por ciclo e estacionamento), **Sempre rodando** e **Manual** (piloto acelera, freia e dá ré com Esquerda/Direita + Shift turbo), além de **Influência dos passageiros** (padrão 15%) e **Câmera no brinquedo** (*Zoom-out na altura*, *Acompanhar o vagão*, *Olhar à frente* e *Suavidade da câmera*).
- **4 estilos visuais:** **Madeira Clássica** (treliça de madeira em X), **Feira de Edimburgo** (aço branco/vinho/dourado com luzinhas piscantes no trilho e pilares), **Aço Moderno** (tubular limpo estilo hypercoaster) e **Trem de Mina** (toras com lampiões acesos e vagonetes).

## No Pátio online
- **Entrar no online, cair ou voltar (23/12/2026, v2.37.2):** quem está sentado num brinquedo continua no lugar. Como dono do lobby ou offline, o assento é mantido; quem entra no lobby de outra pessoa pede de novo o mesmo assento ao dono e fica nele se estiver livre. Offline, os assentos de quem estava em outros navegadores ficam livres.
- A direção e o impulso de quem está num brinquedo automático vão ao dono também quando a tecla é solta, e o efeito para.
- Offline: este navegador simula tudo. Online (`pg` na mensagem `share`): o dono do lobby simula as gangorras, os balanços livres/próprios e os Star Flyers, Rodas-gigantes e Montanhas-russas automáticos (~10×/s em movimento, 1×/s parados). No balanço ou nos brinquedos em modo **Manual**, o navegador do jogador no assento/comando simula localmente (sem atraso) e envia ao dono para repasse aos demais; nos modos automáticos, seguidores pedem vaga (`fu`/`fwu`/`rcu`), enviam sua influência (`fi`/`fwi`/`rci`) e recebem o estado sincronizado (`sf`/`fw`/`rc`). A rotação dos bonecos sentados viaja no byte `rot` do snapshot binário.
