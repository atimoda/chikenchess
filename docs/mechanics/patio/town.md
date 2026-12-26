# Pátio: rua alemã, calçamento, árvore sem folhas e cidade ao fundo

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). As outras casas estão em [houses.md](houses.md), os prédios do fundo em [skyline.md](skyline.md). Teste: `tests/pigchicken-town.cases.cjs`.

Tudo aqui é do Modo editor e vale em qualquer Pátio e em todos os modos. O primeiro a usar é o playground de Dortmund 1966 (25/12, v2.40.0).

## Estilo de casa “Rua alemã”

- **Fachada** (`lib/pigchicken/town-front.ts` medidas; `components/pigchicken/street/` desenho): casa de rua dos anos 60, colada na vizinha, de parede a parede. Reboco, tijolo ou pedra com cunhais, cornijas, calhas, telhado com telhas, mansardas, chaminés e antenas. Reboco gasto mostra o tijolo (Desgaste).
- **Janelas**: até 6 por andar. Com o vidro aceso, cada janela sorteia o que se vê nela pela semente: cortinas, gente em silhueta, abajur, gato, vasos, ou apagada.
- **Loja** no térreo: Sem loja, Café, Chapelaria, Cinema, Casa de música ou Floricultura, cada uma com a sua vitrine. **Letreiro** (até 14 letras) e **Cor do letreiro** só aparecem com uma loja; trocar de loja traz o nome e a cor dela.
- **Sacada** na frente da janela do meio do primeiro andar. **Porta entreaberta** deixa a luz sair para a calçada.
- **Pisos de mão única**: telhado, cornija, cada peitoril, a sacada, a verga da porta ou a tábua do letreiro. O interior abre pela porta como nas outras casas.
- **Luz**: janelas acesas, letreiro e porta aberta têm um brilho desenhado por cima do escuro da hora (`TownHouseGlow`), que cai na calçada em frente. Vidro “escuro” não brilha.

## Chãos Paralelepípedo e Calçada

- Dois biomas planos, vistos um pouco de cima e molhados. O Paralelepípedo tem a caixa **Trilhos de bonde**. Como os outros chãos, têm Objeto duro e pontos editáveis.

## Árvore “Plátano no inverno”

- Copa **Sem folhas**: só o tronco, os galhos e os raminhos, sorteados pela semente. **Densidade** dá mais raminhos. O tronco e os galhos podem ser escalados e pisados como nas outras; não há folhagem para pisar.

## Cidade ao fundo

- Configurações do Pátio → **Prédios** → **Cidade ao fundo**: Nenhuma ou Dortmund, 1966. Salvo em `settings.skyline.city`, com ou sem fileiras de prédios, e incluído no Salvar no game e no Reverter para o padrão da categoria.
- Três camadas de parallax (`lib/pigchicken/cityscape.ts`, `components/pigchicken/cityscape-art.tsx`), da mais funda para a mais próxima: a siderúrgica com clarão e fumaça (86%); as torres das igrejas de São Reinaldo e São Pedro, a torre de televisão e a cervejaria com o U aceso (72%); telhados com janelas acesas (52%). As cores vêm do céu e da névoa da hora.
