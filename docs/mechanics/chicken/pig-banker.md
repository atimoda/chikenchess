# Porco capitalista e as roupas dos porcos

Comportamento atual (10/12, v2.27.0). Vale no globo e em todos os modos do Pátio (local, online, Modo editor), para cada player local. Movimento, golpes, vida e Kids são os da classe Porco: ver [Personagens](characters.md).

## A raça

| Raça | Id | Categoria | Raridade | Origem | Kid |
| --- | --- | --- | --- | --- | --- |
| Porco capitalista | `porco-capitalista` | Porcos | Lendária | conquista | leitão rosa |

- É o banqueiro da nota de [Piks](../patio/piks.md): porco rosa-claro, sobrancelhas pesadas, pálpebras caídas, boca fechada num sorriso de canto e papada.
- Escolher a raça na aba Raças veste as nove peças de uma vez, como qualquer raça. Aparece meio apagada (bloqueada; Lendária, não está à venda), mas dá para testar, como as outras.
- Só a cabeça e o rabinho têm a pele dele. O resto é roupa.

## As peças

| Peça (seção do Vestiário) | Nome | O que desenha |
| --- | --- | --- |
| Chapéu (`comb`) | Cartola | Cartola preta com fita dourada, inclinada para trás, por cima da cabeça inteira (as orelhas saem por baixo da aba) |
| Óculos (`wattle`) | Monóculo de ouro | Aro dourado no olho grande, com a correntinha caindo até a gola |
| Boca (`beak`) | Charuto | Charuto aceso no canto da boca, com anel dourado |
| Corpo (`torso`) | Terno risca de giz com gravata | Paletó e calça azul-escuros de risca de giz cobrindo o corpo todo, lapelas, camisa branca, gravata verde com prendedor dourado, dois botões dourados e lenço no bolso |
| Braços (`wing`) | Mangas de terno com relógio de bolso | Mangas do paletó, punho de camisa com abotoadura dourada nos dois braços; o casco da frente segura um relógio de bolso de ouro pela corrente |
| Pernas e pés (`legs`) | Calça social e sapatos de verniz | Pernas escuras e sapato preto no lugar do casco |
| Rosto e Rabo | Cabeça de porco capitalista, Rabinho enrolado | A pele dele |

- **Servem em qualquer porco:** terno, mangas e calça não mostram pele (os cascos das mãos são escuros em todos os porcos), então Pig, Pig Hampshire e Pig Mangalica podem vestir cada peça sozinha, com a própria cabeça e o próprio rabo. Cartola, monóculo e charuto usam a mesma cabeça de porco e também servem em todos.
- **Tirar:** cada seção de Cabeça tem a opção vazia (Sem chapéu, Sem óculos, Sem charuto). As peças vazias dos outros porcos são a mesma opção: o Vestiário mostra uma só (a que está no visual, senão a primeira).
- **Relógio e Correntada:** o relógio pendurado fica no lugar da corrente partida das algemas. A Correntada (Golpe de mão vazia) usa o mesmo braço e os mesmos números; só o desenho muda.
- **Boca:** o ponto da boca (instrumentos de sopro, consumíveis) é o mesmo com e sem charuto.
- **Kids:** virando filhote, começa no leitão rosa (`PIG_BABY` em `lib/chicken/baby.ts`).

A cartola e o monóculo também estão nos [Acessórios universais](breeds.md#acessórios). Cada um ocupa um único lugar no desenho, mesmo no banqueiro.

## Vestiário com um porco ou uma raposa

- A aba Penas chama-se **Braços e rabo**; as seções Asas e Cauda chamam-se **Braços** e **Rabo**. Com um porco, Crista, Barbela e Bico chamam-se **Chapéu**, **Óculos** e **Boca** (`BEAST_SLOT_LABEL`).
- Seção com uma opção só não aparece: nas raposas, Crista, Barbela, Bico e Pescoço continuam escondidas; nos porcos, só Pescoço.
- As miniaturas das peças enquadram onde a peça fica no porco e na raposa (`BEAST_VIEW`), não onde fica na galinha. A prévia e o cartão da raça ganham altura quando o visual tem chapéu.
- **Avatar:** o avatar de cabeça (canto do Pátio, lista de players, contadores das gaiolas, partida) usa `LOOK_ART.headView(look)`: o quadro da cabeça da galinha, do porco ou da raposa, e um quadro maior quando há chapéu.

## Código

- `lib/chicken/beast-art.ts`: estilo `capitalista` em `PIG_STYLES` (`banker`), rosto em `pigHead`, roupas em `BANKER`, `bankerTorso`, `bankerArms`, `bankerHat`, `bankerMonocle`, `bankerCigar`; `pigParts` monta as nove peças; `BEAST_SLOT_LABEL` e `BEAST_VIEW`.
- `lib/chicken/look-art.ts`: campo `over` da peça (`comb.over`, desenhado depois de todas as outras partes da cabeça) e `headView`.
- `lib/chicken/engine.ts`: grupo `artOver` dentro da cabeça, pintado por `paintLook`; acompanha a cabeça em todas as poses e o raio-x.
- `components/chicken/chicken-vestiario.tsx`: nomes das seções, opção vazia única (`blank`), miniaturas e `fullView` com chapéu; origem em `SRC`. Raridade em `BREED_RARITY` (`lib/chicken/rarity.ts`).
- Testes: `tests/chicken-characters.cases.cjs`.

## Ainda não implementado

- Como Lendário, não está na [Loja do Vestiário](breeds.md#loja-do-vestiário): virá de missões e conquistas.
- O relógio e a correntinha do monóculo não balançam (como a corrente das algemas, sem física).
- O charuto não solta fumaça.
- Charuto para outras classes.
