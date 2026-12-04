# Boneco humanoide (classe Humano)

Comportamento atual (04/12, v2.24.0), etapa 1. Vale no globo e em todos os modos do Pátio (local, online, Modo editor), para cada player local e para os players remotos. Código em `lib/chicken/humanoid.ts` (puro) e no modo humano de `lib/chicken/engine.ts`.

## O que existe

Oito pessoas, raças do Vestiário na classe **Humano**. Todas vêm liberadas.

| Raça | Id | Seção do Vestiário | Raridade | Esqueleto |
| --- | --- | --- | --- | --- |
| Mulher | `humano-mulher` | Humanos | Comum | adulto |
| Homem | `humano-homem` | Humanos | Comum | adulto |
| Mulher zumbi | `humano-mulher-zumbi` | Zumbis | Incomum | adulto |
| Homem zumbi | `humano-homem-zumbi` | Zumbis | Incomum | adulto |
| Menina | `humano-menina` | Crianças | Comum | criança |
| Menino | `humano-menino` | Crianças | Comum | criança |
| Menina zumbi | `humano-menina-zumbi` | Zumbis | Incomum | criança |
| Menino zumbi | `humano-menino-zumbi` | Zumbis | Incomum | criança |

- **Estilo:** plano, sem contorno. Cabeça redonda grande em três quartos (os dois olhos, deslocados para a frente), corpo de túnica, braços e pernas soltos (uma curva só passando pela junta), mãos redondas, sapato. Membros de trás um tom mais escuros.
- **Zumbi:** a mesma pessoa com a roupa desbotada e rasgada, pele esverdeada, cabelo desarrumado, uma perna da calça cortada e um pé sem sapato, mãos caídas e o porte curvado com os braços estendidos.

## Esqueleto

15 ossos: quadril (raiz), tronco, cabeça; em cada braço, braço, antebraço e mão; em cada perna, coxa, canela e pé. Um esqueleto só, com duas tabelas de medidas (`HUMAN_SKEL`): adulto (239 unidades do rig até o topo da cabeça) e criança (167). Unidades e eixos são os da galinha: pés em y = 0, para cima é negativo, de frente para +x.

- **Pernas:** o pé manda. Cada pose diz onde está cada pé; o joelho sai por cinemática inversa, sempre dobrando para a frente, e o quadril desce o que for preciso para um pé no chão não sair do lugar.
- **Braços:** pelos ângulos da pose (ombro e cotovelo) ou indo até um ponto (cotovelo dobrando para trás), quando a mão segura algo.
- **Cabeça:** fica quase em pé enquanto o tronco inclina (acompanha 40% da inclinação).
- **Tamanho:** fator de escala 1,2 da classe sobre a galinha (o esqueleto adulto tem quase a altura da Caipira com a crista, então o adulto fica cerca de 25% mais alto que ela).

## Movimentos

O motor continua o mesmo da galinha (física, estados, colisão, itens). Em modo humano ele só troca o desenho: o estado do motor escolhe a pose.

| Estado do motor | O que a pessoa faz | Referência |
| --- | --- | --- |
| `idle` | Parada, respirando | |
| `walk` | Caminhada normal | #13 |
| `walk` (zumbi) | Caminhada de zumbi: a perna boa dá um passo curto, a outra é arrastada, o corpo afunda nela | #15 |
| `run` | Corrida, com fase de voo | #05 |
| `crouch` andando, e andando na parede ou no teto (`cling`) | Agachada andando | #24 |
| `brood` andando | Andando de pernas abertas, balançando de um lado para o outro | #30 |
| `crouch`, `brood`, `lookUp`, `slide`, `seat`, `cling`, `held`, `fastFall`, `jump` / `fly`, preparo do Pulo chocante | Poses fixas (o pulo muda da subida para a queda pela velocidade vertical) | |

- **Fase pelo chão:** a fase da caminhada avança pela distância percorrida (`humanGaitDistance`: passada dividida pela fração do ciclo em que o pé fica no chão), então o pé não escorrega. Andando de costas, a fase volta.
- **Criança:** os comprimentos dos passos escalam com a perna (60% do adulto).
- **Troca de movimento:** mistura de 0,14 s a partir da pose em que estava.
- **Olhos:** fecham junto com os da galinha (piscar, Chocar).
- **Bicada:** vira uma cabeçada (o corpo recua no preparo e vai à frente no golpe). O alcance e o dano são os da Bicada.
- **Voz:** nenhuma por enquanto (sem cacarejo).

## Itens e golpes

O corpo da galinha continua no boneco, sem desenho, preso ao ombro da frente: é ele que carrega o item e diz onde vão as mãos, como em Pig e Ken. O item é desenhado entre o corpo e o braço da frente.

- A mão da frente vai ao ponto de mão do item (Itens → Pontos, os da Chi) e a de trás ao segundo ponto, quando existe; sem item, os braços são os do movimento.
- Item sem pontos (rifle, submetralhadora) ou com o ponto de mão fora do alcance do braço (a pistola, ajustada para a asa): a pessoa segura pelo punho do item, com o braço estendido na direção da mira.
- Golpe de mão vazia: o da Chi (Asada), com o braço.
- Os itens ficam na altura do peito (0,4 raio de cabeça abaixo do ombro).

## Classe e ajustes

- **Espécie `human`** (`lib/chicken/species.ts`): fatores sobre a galinha, editáveis na coluna **Hum** do painel Personagem (entra no Reverter para o padrão e no Salvar no game do painel). Padrão do código: escala 1,2, Pulo 1,1, empurrão recebido 0,9, sem bater asas (sem pulos extras de asa nem freio na queda), 1 pulo no ar, escala paredes como a galinha, vida igual à da Chi.
- **Hit-area:** classe **Hum** no editor do Vestiário (padrão 70 × 236, barra de vida a 276), com as mesmas poses das outras classes.
- **Pontos dos itens:** usa os da Chi.
- **Kids:** uma pessoa que vira Kid vira criança do mesmo tipo (mulher: menina; homem: menino; zumbi: criança zumbi). A aba Kids oferece as quatro crianças. O Kid se move com os ajustes da coluna Kids e é desenhado no tamanho de pessoa (escala da coluna Hum).

## Vestiário

- Aba Raças: seções **Humanos**, **Zumbis** e **Crianças**.
- Peças (misturam entre as pessoas): **Cabelo e chapéu** e **Rosto e pele** (aba Cabeça), **Mangas** (aba Braços, que para as outras classes se chama Penas), **Roupa** (aba Corpo), **Pernas e sapatos** (aba Pernas). Bico, barbela, pescoço e cauda não existem para pessoas.
- A **Roupa** traz o esqueleto (adulto ou criança) e o porte de zumbi; o **Rosto e pele** traz a pele e o rosto de zumbi.
- Miniaturas, prévia, avatar (cabeça) e ícone do botão Personagem desenham a pessoa parada.

## Expressões

`humanFaceArt` desenha o rosto com três controles separados: humor (neutro, feliz, bravo, assustado, convencido, chocado, triste, determinado), piscar e falar. Nesta etapa o jogo usa só o neutro e o piscar.

## Limites conhecidos

- Raio-X: a pessoa fica escura com o brilho, sem ossos.
- Uma criança escolhida direto no Vestiário usa a Hit-area da classe Hum (a do adulto).
- Os estados sem referência usam poses fixas; a pessoa não tem animação própria de bater asas (não voa).

## Ainda não implementado

- Etapa 2: pulo para a frente correndo (#09), poses próprias dos demais estados, pontos de mão dos itens por classe (coluna Hum em Itens) e golpes.
- Etapa 3: expressões ligadas às situações de jogo e aos movimentos.
- Etapa 4: editor do humanoide (esqueleto, movimentos e expressões) no Vestiário, para admin.
- Etapa 5: variações de peças e sorteio para hordas de zumbis.
