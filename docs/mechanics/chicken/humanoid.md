# Boneco humanoide (classe Humano)

Comportamento atual (04/12, v2.24.0), etapas 1 a 5. Vale no globo e em todos os modos do Pátio (local, online, Modo editor), para cada player local e para os players remotos. Código em `lib/chicken/humanoid.ts` (puro) e no modo humano de `lib/chicken/engine.ts`.

## O que existe

Oito pessoas, raças do Vestiário na classe **Humano**. Todas vêm liberadas. Os nomes (Muié, Homi, Minina, Minino e os zumbis) ficam em português em todos os idiomas (18/12).

| Raça | Id | Seção do Vestiário | Raridade | Esqueleto |
| --- | --- | --- | --- | --- |
| Muié | `humano-mulher` | Humanos | Comum | adulto |
| Homi | `humano-homem` | Humanos | Comum | adulto |
| Muié zumbi | `humano-mulher-zumbi` | Zumbis | Incomum | adulto |
| Homi zumbi | `humano-homem-zumbi` | Zumbis | Incomum | adulto |
| Minina | `humano-menina` | Crianças | Comum | criança |
| Minino | `humano-menino` | Crianças | Comum | criança |
| Minina zumbi | `humano-menina-zumbi` | Zumbis | Incomum | criança |
| Minino zumbi | `humano-menino-zumbi` | Zumbis | Incomum | criança |

- **Estilo:** plano, sem contorno. Cabeça redonda grande em três quartos (os dois olhos, deslocados para a frente), corpo de túnica, braços e pernas soltos (uma curva só passando pela junta), mãos redondas, sapato. Membros de trás um tom mais escuros.
- **Zumbi:** a mesma pessoa com a roupa desbotada e rasgada, pele esverdeada, cabelo desarrumado, uma perna da calça cortada e um pé sem sapato, mãos caídas e o porte curvado com os braços estendidos.

- **Roupa de corte, penteado e rosto com detalhe** (25/12, v2.40.0; `lib/chicken/human-dress.ts`): casaca, smoking, vestido longo, uniforme e guarda-pó, com lapela, botões, gravata, flor, estola e colar; penteados colmeia, coque, virado, topete, de lado, cartola e quepe; bigode, barba, óculos, monóculo, batom e brinco; punho de camisa e luva longa. A saia do vestido é uma peça à parte e vai para onde vão os joelhos. Usam: a roupa de gala da horda (`humanoid-horde.ts`) e as pessoas de ofício.
- **Pessoas de ofício** (`HUMAN_TRADES`): Zelador (`humano-zelador`), Bilheteira (`humano-bilheteira`) e, desde 28/12 (v2.42.0), Baterista (`humano-baterista`: cabelo longo, bigode, óculos redondos e colete de camurça com franjas). Só para NPC e bonecos de treino, na lista Raça deles; não aparecem no Vestiário nem na escolha de personagem.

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
| `jump` / `fly` saindo de uma corrida | Pulo para a frente correndo: chuta a perna da frente ao subir, abre as pernas no alto, estica o pé da frente para o chão ao descer e amortece agachando ao pousar | #09 |
| `crouch`, `brood`, `lookUp`, `slide`, `seat`, `cling`, `held`, `fastFall`, os outros `jump` / `fly`, preparo do Pulo chocante | Poses fixas (o pulo muda da subida para a queda pela velocidade vertical) | |

- **Passo e velocidade (`humanStep`):** na caminhada, na corrida e agachado, com pressa a passada fica mais longa e o pé fica menos tempo no chão; quase parando, ela encurta. A Caminhada zumbi e o Andar chocando não mudam.
- **Pouso e freada:** todo pouso dobra os joelhos antes do movimento seguinte (forte no pulo correndo, leve no pulo comum); ao parar depois de correr, o corpo joga para trás no pé da frente e volta. **Deslizar:** sentado na perna de trás dobrada, a da frente esticada e uma mão buscando o chão. **Levar dano:** o corpo cede para longe do golpe ([Todos os bonecos](beast-movement.md#todos-os-bonecos)).
- **Fase pelo chão:** a fase da caminhada avança pela distância percorrida (`humanGaitDistance`: passada dividida pela fração do ciclo em que o pé fica no chão), então o pé não escorrega. Andando de costas, a fase volta.
- **Criança:** os comprimentos dos passos escalam com a perna (60% do adulto).
- **Troca de movimento:** mistura de 0,14 s a partir da pose em que estava.
- **[Super pulo e pulo chocando](movement.md#super-pulo-e-pulo-chocando-1512-v2310)** (15/12, v2.31.0). A pessoa agachada abaixa mais o quadril durante o preparo do super pulo, sem perder os passos. Chocando, dobra mais as pernas e segura a pose. Nos dois saltos, estica os joelhos e aponta os pés para baixo antes de retomar a pose aérea. No toque rápido e no super pulo aéreo, recolhe os pés logo na saída. A amplitude acompanha o tamanho das pernas de adultos e crianças, inclusive zumbis.
- **Pulo correndo:** vale quando o pulo sai do chão com o boneco no estado de corrida, e dura até pousar (o segundo pulo no ar continua nele). As poses acompanham a velocidade vertical do pulo de verdade, sem relógio próprio. Ao pousar no chão, o próximo movimento sai da pose agachada de amortecer, em 0,26 s. Não muda a física do pulo.
- **Olhos:** fecham junto com os da galinha (piscar, Chocar).
- **Bicada:** a pessoa de mão vazia não bica (Atirar é o soco forte). Quando uma Bicada chega por outro caminho (um boneco remoto de versão antiga), ela aparece como uma cabeçada.
- **Voz:** nenhuma por enquanto (sem cacarejo).

## Itens e golpes

O corpo da galinha continua no boneco, sem desenho, preso ao ombro da frente: é ele que carrega o item e diz onde vão as mãos, como em Pig e Ken. O item é desenhado entre o corpo e o braço da frente.

- A mão da frente vai ao ponto de mão do item e a de trás ao segundo ponto, quando existe; sem item, os braços são os do movimento.
- **Pontos Hum:** Itens → Pontos tem a aba **Hum**, com os Pontos do item para a classe Humano ([Itens na mão](../patio/held-items.md)). Sem Pontos próprios valem os do Chi.
- Item sem pontos (rifle, submetralhadora) ou com o ponto de mão fora do alcance do braço (a pistola com os Pontos do Chi, ajustados para a asa): a pessoa segura pelo punho do item, com o braço estendido na direção da mira.
- **Soco:** com a mão vazia, Golpe e Atirar deixam de ser asa e Bicada, como em Pig e Ken. **Golpe** dá o soco rápido, no combo; **Atirar** arma o soco forte, que carrega enquanto o botão fica apertado (o punho vai para trás e treme na carga cheia) e sai ao soltar. Os números são a ficha virtual `punchBlow` (Itens → Soco, “Humano sem item”): dano 9, alcance 84, arcos 110/110/150, forte 26 de dano e alcance 96. Zumbis e crianças usam o mesmo Soco; o Kid de uma pessoa segue as regras dos Kids.
- Os itens ficam na altura do peito (0,4 raio de cabeça abaixo do ombro).

## Classe e ajustes

- **Espécie `human`** (`lib/chicken/species.ts`): fatores sobre a galinha, editáveis na coluna **Hum** do painel Personagem (entra no Reverter para o padrão e no Salvar no game do painel). Padrão do código: escala 1,2, Pulo 1,1, empurrão recebido 0,9, sem bater asas (sem pulos extras de asa nem freio na queda), 1 pulo no ar, escala paredes como a galinha, vida igual à da Chi.
- **Hit-area:** classe **Humanoide** no editor Boneco (padrão 70 × 236, barra de vida a 276), com as mesmas poses das outras classes.
- **Pontos dos itens:** classe própria (aba Hum); sem Pontos próprios, os da Chi.
- **Kids:** uma pessoa que vira Kid vira criança do mesmo tipo (mulher: menina; homem: menino; zumbi: criança zumbi). A aba Kids oferece as quatro crianças. O Kid se move com os ajustes da coluna Kids e é desenhado no tamanho de pessoa (escala da coluna Hum).

## Vestiário

- Aba Raças: seções **Humanos**, **Zumbis** e **Crianças**.
- Peças (misturam entre as pessoas): **Cabelo e chapéu** e **Rosto e pele** (aba Cabeça), **Mangas** (aba Braços, que para as outras classes se chama Penas), **Roupa** (aba Corpo), **Pernas e sapatos** (aba Pernas). Bico, barbela, pescoço e cauda não existem para pessoas.
- A **Roupa** traz o esqueleto (adulto ou criança) e o porte de zumbi; o **Rosto e pele** traz a pele e o rosto de zumbi.
- Miniaturas, prévia, avatar (cabeça) e ícone do botão Personagem desenham a pessoa parada.

## Expressões

`humanFaceArt` desenha o rosto com três controles separados: humor (neutro, feliz, bravo, assustado, convencido, chocado, triste, determinado), piscar e falar.

**Humor pela situação.** A cada quadro o motor diz o que está acontecendo com o boneco (`humanCues`) e o rosto é o da primeira situação da lista abaixo que está ativa, ou que acabou há menos tempo que a sua permanência (`humanExpression`, tabela `HUMAN_EXPRESSIONS`). Sem nenhuma, o rosto é o neutro. A ordem é a prioridade: dano vem antes de tudo, a luta antes do movimento.

| Situação (gatilho) | Humor | Permanência |
| --- | --- | --- |
| Levou dano | chocado | 0,45 s |
| Arremessado por explosão, enquanto está no ar | assustado | |
| Golpe forte acontecendo | bravo, de boca aberta | 0,3 s |
| Golpe acontecendo (Golpe, cajados, Soco, cabeçada) | bravo | 0,3 s |
| Carga do golpe forte completa | bravo | |
| Carregando golpe forte, arremesso ou arco | determinado | |
| Tiro saindo (o item dá coice) | determinado | 0,4 s |
| Pulo chocante (preparo e descida) | determinado | |
| Mergulho (queda rápida) | determinado | |
| Queda longa: caindo há 0,55 s ou mais | assustado | |
| Vida abaixo de 30% | triste | |
| Comendo ou bebendo um consumível | feliz, de boca aberta | |
| Estado buda | feliz | |
| Efeito do refrigerante | feliz | |
| Sentado em instrumento fixo | feliz | |
| Pulo correndo | feliz | |
| Correndo | determinado | |
| Andando agachado ou chocando | convencido | |

- **Zumbis** não sentem medo, tristeza nem alegria: só mostram bravo, determinado e chocado. Nas outras situações ficam com o rosto de zumbi, e a situação seguinte da lista continua valendo.
- **Piscar:** os olhos fecham junto com os da galinha (piscada, Chocar parado), em qualquer humor.
- **Falar:** ao enviar uma mensagem no chat, a boca abre e fecha em três aberturas por 0,07 s por caractere (mínimo 0,6 s, máximo 4 s), por cima do humor do momento (`engine.say`, chamado pelo balão em `components/chicken/chicken-chat.tsx`). Vale também para os players remotos. O balão fica acima da cabeça da pessoa (`headTop` no estado do motor).
- O rosto só é redesenhado quando humor, olhos ou boca mudam.
- Escopo: todos os modos; em players remotos valem as situações que o motor remoto conhece (movimentos, golpes, item na mão), não o dano.

## Mais peças e pessoas sorteadas

- **Peças que não são de nenhuma raça** (`HUMAN_EXTRA_PARTS`, registradas no catálogo do Vestiário por `look-art.ts`): 10 de Cabelo e chapéu (Careca, Black power, Cabelo longo ruivo, Cabelo curto loiro, Cabelo longo loiro, Rabo de cavalo loiro, Coques loiros, Moicano rosa, Chapéu de palha, Gorro verde), 6 de Roupa (três de adulto e três de criança), 3 de Mangas (Sem mangas, compridas brancas, curtas escuras) e 3 de Pernas e sapatos. Cada uma tem a versão zumbi (desbotada, rasgada, cabelo desgrenhado): 44 peças. Aparecem nas abas Cabeça, Braços, Corpo e Pernas quando o visual é de pessoa, todas liberadas; as de zumbi são incomuns.
- **Sortear** (rodapé do Vestiário, só com visual de pessoa): troca cabelo, rosto, roupa, mangas e pernas por peças sorteadas do mesmo tipo da pessoa atual (adulto ou criança, zumbi ou não). É uma mudança de visual como as outras (rascunho, Desfazer).
- **`randomHumanLook(rand, { zombie, child })`:** sorteia uma peça por parte entre todas as do tipo pedido (as das oito pessoas e as novas) e devolve os ids, como um visual os guarda. São 13.720 combinações de cada tipo (14 cabelos × 4 rostos × 5 roupas × 7 mangas × 7 pernas). `humanRandom(seed)` dá uma fonte fixa a partir de um número inteiro: a mesma semente sorteia as mesmas pessoas em toda tela, para as hordas.
- **Hordas:** os zumbis das hordas do Pátio são pessoas sorteadas assim, cada uma pelo próprio número, com poses próprias de morder, levar dano e cair; curados, viram a mesma pessoa viva. Regras em [Zumbis e hordas](../patio/enemies.md) (`lib/chicken/humanoid-horde.ts`).

## Editor Boneco (admin)

- O botão **Boneco** do Vestiário abre e fecha o editor. Escolha **Humanoide, Pig, Chi, Ken ou Kids** e, na linha seguinte, **Esqueleto, Movimentos, Expressões ou [Hit-area](characters.md#hit-area-desde-1811-v2140)**. Abre em Humanoide → Esqueleto. Ao trocar de classe, o editor mantém Hit-area se ela estiver aberta. Nas demais abas passa a Movimentos. Esqueleto e Expressões continuam exclusivos do Humanoide.
- **Chi, Pig, Ken e Kids → Movimentos** abre em Caminhada. O seletor mantém a escolha entre essas quatro classes. A seta ao lado avança para a próxima amostra. Há 21 opções, incluindo Parado, Sentado, Olhar para cima, caminhada, corrida, agachar e andar agachado, slide, chocar parado e andando, pulo normal e no ar, super pulo, pulo chocando no chão e no ar, voo, queda rápida, agarrar, ser arrastado, arremesso e empurrão.
- A prévia repete a ação com os parâmetros atuais. A caminhada alterna frente e costas, Agarrar inclui a saída da parede e os saltos especiais mostram preparo e lançamento. Ela acompanha o boneco na horizontal e limita o deslocamento vertical na tela. A carga aérea mantém o boneco enquadrado até a soltura. Trocar de movimento ou sair encerra a amostra. A simulação não recebe comandos do jogador, não toca sons e não interage com os objetos do Pátio. As restrições da classe continuam valendo, como a velocidade de escalada zero do Pig.
- Os sliders usam os mesmos valores de [Personagem](characters.md#movimento-por-classe). A Chi define a base. Pig, Ken e Kids mostram o fator da classe (0 a 5) e o resultado com a unidade do parâmetro. Uma base zero continua zero com qualquer fator. Pulos no ar é uma contagem própria e Levantar ao andar durante Chocar é comum a todas as classes. Se o mesmo parâmetro aparece em vários movimentos, alterá-lo ou revertê-lo afeta todos eles. O ponto no seletor identifica movimentos com alterações. O rascunho vale imediatamente no navegador e o padrão salvo vale no globo e em todos os modos do Pátio, inclusive online.
- **Inimigos**, ao lado das classes, exibe uma prévia animada e quatro controles compartilhados em `enemyVisuals`. Eles ajustam a duração das peças dos robôs e dos corpos dos zumbis, o jorro ao levar dano e o tamanho da poça. Veja [Dano e restos no cenário](../patio/enemies.md). A prévia reinicia em ciclos curtos e não altera o combate.
- **Movimentos → Olhar para cima** ajusta cada classe separadamente. O ângulo vai de 0° a 90°. Arraste o ponto azul na prévia ou ajuste os eixos X e Y de −90 a 90 unidades em relação à articulação da classe. X positivo avança e Y positivo sobe. Nos humanos a referência acompanha a base do pescoço do esqueleto. Kids compartilham um ajuste. Os padrões são 24° no Humanoide, 28° no Pig, 52° na Chi, 32° no Ken e 40° nos Kids.
- No globo e nos modos local, online e editor do Pátio, segurar Cima parado aplica o giro inteiro. Andando, correndo, agachado ou no ar, o giro adicional é proporcional (40/52 do ângulo). Ao soltar, a cabeça volta suavemente à pose do movimento. A bicada dos animais controla a cabeça durante o golpe. No online, a animação comunica o olhar junto com a locomoção, com prioridade para as fases especiais de salto. O giro preserva a caixa de colisão.
- **Esqueleto:** Adulto ou Criança, com as 18 medidas de `HUMAN_SKEL` (alturas, comprimentos dos ossos, espessuras, pé). A Altura do quadril é a de pé: coxa e canela maiores que ela dobram o joelho.
- **Movimentos do Humanoide:** Caminhada, Corrida, Agachado andando, Andar chocando e Caminhada zumbi, com os 21 valores de cada passo (`HUMAN_GAITS`), mais a Troca de movimento e a saída do pouso do pulo correndo. A Prévia anda no lugar, no ritmo do próprio passo; a Caminhada zumbi mostra um zumbi.
- **Expressões:** uma linha por situação da tabela acima, com o rosto, o humor, a boca (0 a 1) e a permanência (0 a 3 s); clicar no rosto ou na linha mostra o rosto grande na Prévia. Mais o tempo da queda longa e o limite da vida baixa. A ordem (prioridade) das situações não é editável.
- **Efeito:** cada mudança vale na hora para todas as pessoas na tela (rascunho do Personagem). Valor diferente do salvo fica amarelo, com a setinha de voltar; nas Expressões, duplo clique no nome da situação volta a linha.
- **Reverter para o padrão** restaura todo o rascunho do Personagem ao salvo no game, inclusive visual, Hit-area, giro e Inimigos. **Salvar no game** mostra as mudanças para confirmação antes de gravar a configuração central inteira. Os ajustes também participam de Desfazer e Salvar no Pátio do Personagem.
- **Onde ficam:** `lookUp` por classe, `frames` por classe e pose e `humanoid` na configuração central (`lib/chicken/config.ts`, `normalizeHumanTuning`): só valores conhecidos e dentro da faixa; o que falta numa versão salva antiga vale o do código. `setHumanTuning` põe os valores em uso no lugar (`HUMAN_SKEL`, `HUMAN_GAITS`, `HUMAN_EXPRESSIONS`, `HUMAN_FEEL`) e o motor redesenha a pessoa.
- **Fora do editor por enquanto:** as poses fixas dos estados, as poses do pulo correndo, a perna arrastada do zumbi e as artes.

## Limites conhecidos

- Raio-X: a pessoa fica escura com o brilho, sem ossos.
- Uma criança escolhida direto no Vestiário usa a Hit-area da classe Hum (a do adulto).
- Os estados sem referência usam poses fixas; a pessoa não tem animação própria de bater asas (não voa).

## Ainda não implementado

- Poses próprias dos demais estados e golpes diferentes para zumbis.
- Expressão por acertar ou derrotar um inimigo (o combate ainda não diz ao boneco de quem foi o golpe).
