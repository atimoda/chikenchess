# Pátio: Parquinho (balanço, gangorra, escorregador e trepa-trepa) e Peso

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O Modo editor fica em [editor.md](editor.md) e as classes de personagem em [characters.md](../chicken/characters.md).

Código: regras puras e física em `lib/pigchicken/playground.ts`; estado em tempo real e rede em `lib/pigchicken/playground-store.ts` (online pela mensagem `share`, chave `pg`, em `lib/pigchicken/net-world-sync.ts`); integração de quadro e colisores móveis em `components/pigchicken/playground-play.ts`; desenho em `components/pigchicken/draw/playground.ts`; colisores base em `components/pigchicken/patio-layout.tsx`; painel Editar e miniaturas em `components/pigchicken/playground-fields.tsx`; rotação do assento, lançamento (`launch`) e rampa do escorregador (`slideSlope`) em `lib/chicken/engine.ts`. Teste: `tests/pigchicken-playground.cases.cjs`.

Vale em todos os modos do Pátio (offline, tela dividida e online), para todos os players locais, bots, pintinhos e players remotos.

## Parâmetro Peso (`weight`)

- Adicionado em **Ajustes → Movimento** (`lib/chicken/params.ts`, `param-meta.ts` e `species.ts`), incluído no **Salvar no game** e no **Reverter para o padrão**, com fator próprio por classe:
  - **Pintinho / Kids:** `0,25×` (5 kg)
  - **Galinha / Chi:** `1,00×` (20 kg, base)
  - **Raposa / Ken:** `1,20×` (24 kg)
  - **Humano / Hum:** `2,50×` (50 kg)
  - **Porco / Pig:** `4,00×` (80 kg)
- **Efeito:** determina o torque e a velocidade de descida/catapulta na **Gangorra**, a inércia e a força do passo no **Balanço**, e dá um leve bônus de embalo na calha do **Escorregador**. Não altera o knockback de combate (`knockbackTaken`).

## Os 4 elementos do grupo Parquinho

Todos ficam no grupo **Parquinho** da paleta do Modo editor, pousam no chão ao soltar, podem ser redimensionados e não bloqueiam tiros nem notas. No Modo editor eles pausam em repouso.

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
- **Mecânica:** qualquer classe sobe pela escadinha caminhando (rampa + degraus individuais de mão única, além de haste/pilares escaláveis para quem escala) e pode andar ou se pendurar no **corrimão** (barra de dois lados ao longo da escada e do topo). Ao entrar na calha, a gravidade da rampa acelera o boneco automaticamente em pose de deslize (`slide`); segurar na direção da descida ou **Agachar/Chocar** aumenta o embalo, segurar na direção contrária freia suavemente e **Pular** sai mantendo a velocidade.
- **Editar:** **Cor** e **Virado para a esquerda** (espelha escada e calha).

### Trepa-trepa (`monkeybars`)
- **Estrutura:** barras metálicas de escalada (padrão 460 × 270, mínimo 200 × 140) em três formatos: **Ponte reta**, **Arco** e **Escada em pirâmide**.
- **Mecânica:** as barras horizontais/arqueadas são superfícies de dois lados (`data-chicken-wire`), permitindo andar por cima ou **se pendurar por baixo** (subindo com **Cima** ou trocando de face com **Chocar + Pulo**). As escadas laterais combinam degraus de mão única (qualquer boneco sobe) com hastes verticais escaláveis. Pousar ou se agarrar na estrutura provoca uma leve vibração dinâmica.
- **Editar:** **Formato** e **Cor**.

## No Pátio online
- Offline: este navegador simula tudo. Online (`pg` na mensagem `share`): o dono do lobby simula as gangorras e os balanços livres/próprios (~10×/s em movimento, 1×/s parados). Quando um player de outro navegador senta em um assento de balanço, pede o assento ao dono e passa a simular aquele assento localmente (sem atraso nos controles), enviando o estado ao dono para repasse aos demais. A rotação do boneco sentado viaja no byte `rot` do snapshot binário.
