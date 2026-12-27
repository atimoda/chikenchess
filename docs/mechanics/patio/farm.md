# Pátio: Galinheiro e peças de sítio

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O sítio da Praça dos Portais está em [lobbies.md](lobbies.md).

Código: parâmetros e medidas em `lib/pigchicken/farm.ts`; as raças em `lib/chicken/farm-hens.ts`; o bando em `components/pigchicken/coop-flock.ts`, com o cérebro dos pintinhos (`lib/chicken/chick-follow.ts`, `flockWays`); desenho em `components/pigchicken/farm-art.tsx`; Editar em `components/pigchicken/farm-fields.tsx`. Teste: `tests/pigchicken-farm.cases.cjs`.

Vale em todos os modos do Pátio (offline, tela dividida e online).

## Galinheiro (`coop`, 27/12, v2.41.0)

- Grupo **Sítio** da paleta, 660 × 330, redimensiona livre (mínimo 420 × 210). O telhado, a entrada e a rampa são pisos de mão única; o resto não bloqueia ninguém.
- As galinhas começam no cercado quando o Pátio abre. As raças entram nesta ordem e se repetem: Carijó, Pescoço-pelado, Canela-preta, D'Angola e Caipira. O galo é um Índio Gigante. Nenhuma das novas raças é personagem do Vestiário.
- **Seguir de longe:** elas seguem o primeiro jogador da tela. A primeira para na Distância do jogador e as outras até quase o dobro disso. Se ele chega perto demais, elas dão uns passos para trás.
- Pulam e voam para acompanhá-lo em lugares altos. A mais de 2400 px por 1,5 s, voltam para perto dele, fora da tela.
- Com o jogador dentro de uma casa, do Domo ou da Quadra, esperam na porta.
- São só companhia: não levam nem causam dano e não são capturadas.
- No Modo editor ficam paradas no galinheiro.
- **Editar:** Galinhas (0 a 8, padrão 4), Galos (0 a 2, padrão 1), Distância do jogador (120 a 600 px, padrão 230) e Virado para o outro lado.
- Online, cada navegador move as próprias galinhas; os lugares delas não são iguais em todas as telas.

## Peças de sítio (`farmprop`)

Cerca de madeira, Milharal, Bananeira e Horta, no grupo **Sítio**. São só cenário: não bloqueiam nada, podem ir para o fundo e têm Modelo e Virado para o outro lado no Editar.
