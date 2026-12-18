# Pátio: brilho dos itens

Comportamento atual (17/11, v2.13.0; cores por grupo 24/11, v2.16.1; mínimo, máximo e distância 18/12, v2.34.0). Vale em todos os modos do Pátio (local, online, Modo editor), para todos os players.

Código: `lib/pigchicken/item-glow.ts` (valor salvo, normalização, grupo e cor de cada item, `itemGlowGroup`/`itemGlowColor`, e a aparência por intensidade, `itemGlowLook`), `components/pigchicken/draw/item-glow.ts` (desenho da coluna, da luz no chão e do contorno), chamado em `drawWorld` de `components/pigchicken/draw/world.ts`; controle em `components/pigchicken/patio-settings-panel.tsx`. Testes: `tests/pigchicken-item-glow.cases.cjs`.

## O que é

- **Configurações do Pátio → Brilho dos itens** (`settings.itemGlow = { amount, min, distance, colors: { instrument, weapon, utility, consumable } }`): um slider de dois pontos de 0 a 100% (o da esquerda é o mínimo, `min`; o da direita, o máximo, `amount`), embaixo dele o slider **Distância do brilho** e um quadrado de cor por grupo (Instrumentos, Armas, Utilitários, Consumíveis), cada um abrindo o seletor de cor daquele grupo. O valor mostrado é “N%” com os dois pontos juntos e “mín–máx%” com eles separados.
- **Pela distância** (`itemGlowAt`): cada item brilha no máximo com um boneco local a distância 0 dele e cai em linha reta até o mínimo na Distância do brilho; mais longe que ela, fica no mínimo. A distância é a reta (horizontal e vertical) entre o ponto do boneco e o ponto do item no chão, contando o boneco mais próximo entre os players locais (o principal e os locais extras, bots incluídos). Em tela dividida, cada tela usa só o boneco do seu player. Players de outros navegadores não contam. Mínimo 0 apaga o item por completo quando ninguém está perto.
- **Distância do brilho** (`distance`): de 50 a 3.840 u, em passos de 10; padrão 600 u. Só aparece com o mínimo abaixo do máximo, que é quando faz diferença. Duplo clique ou a setinha voltam a 600 u.
- **Desligado (máximo 0):** nada muda no desenho dos itens. É o padrão: Pátios salvos sem o ajuste ficam sem brilho. Duplo clique no slider de dois pontos volta os dois a 0.
- **Pátios salvos antes da distância** (só `amount`): o mínimo passa a ser igual ao máximo, então o brilho continua igual em qualquer distância.
- **Com brilho:** cada item caído no chão (`combat.pickups`: itens dos suportes, Itens soltos, itens largados ou derrubados) ganha:
  - uma **coluna de luz** em pé no lugar do item, mais forte embaixo e no meio (quase branca ali), sumindo para cima e para os lados, com uma respiração leve;
  - uma **luz no chão** embaixo dele;
  - um **contorno aceso** em volta do desenho do item (luz difusa mais uma borda nítida), por baixo do item e por baixo do contorno azul/cinza de “pegar/trocar”.
- **Intensidade** (a do item naquele quadro, entre o mínimo e o máximo): valores baixos ficam bem mais suaves (coluna baixa, estreita e quase transparente, contorno fino); a 100% é a coluna alta e forte da referência (cerca de 250 u de altura). A opacidade da coluna cresce mais que linearmente, para a parte de baixo do slider ser sutil.
- **Cor por grupo do item** (`itemGlowGroup`): **Instrumentos** (instrumentos e os fixos) dourado `#ffc93c`; **Armas** (Pistola, SMG, Rifle, Pump, Sniper, Lançador, Granada, Arco) roxo `#b05cff`; **Consumíveis** (Bear Gummy, Cok) verde `#3ddc84`; **Utilitários** (todo o resto: esportivos, magia, chaves, Chave dourada e Bomba da Grade de blocos, gaiolas) azul `#3d8bff`. O grupo vem do tipo do item, não do grupo em que o player o arrastou no inventário. Coluna, luz no chão e contorno usam a cor do grupo.
- Mudar uma cor ou a distância com o brilho desligado guarda o valor para quando ligar. Com brilho desligado, a distância padrão e as cores padrão, o ajuste sai de `settings` (`itemGlowUnset`). Duplo clique no slider zera só a intensidade, não as cores nem a distância.
- **Pátios salvos antes dos grupos** (`itemGlow.color`, uma cor só): essa cor passa a ser a dos Instrumentos; os outros grupos recebem as cores padrão.
- **Gaiolas no chão:** só a coluna e a luz no chão; o contorno não se aplica ao desenho da gaiola.
- **Itens em voo** (arremessados) e itens nas mãos ou no inventário não brilham.

## Quem muda e onde fica salvo

- Quem pode editar o Pátio muda; os demais veem o valor (“Brilho dos itens: Desligado / N% / mín–máx% · distância u”). Salvo com o Pátio como o resto de `settings`, então vale para todos no online.
- **Salvar no game** (admin) leva o brilho para `data/pigchicken/default-patio.json`, para Pátios vazios novos (`PATIO_DEFAULT_KEYS`). O **Padrão** do cabeçalho não mexe no brilho. **Reverter para o padrão** volta mínimo, máximo, distância e cores ao do arquivo de padrões (o ajuste inteiro faz parte de `PATIO_DEFAULT_KEYS`).

## Fora do escopo atual

- Cor por raridade do item (planejado para depois): hoje a cor é a do grupo, do Pátio.
