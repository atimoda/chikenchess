# Raças de galinha do Vestiário

Comportamento atual (03/12, v2.23.0). Vale no globo e em todos os modos do Pátio (local, online, Modo editor), para cada player local.

## Quais são

Sete raças da classe Galinha, todas com o mesmo movimento (o da galinha configurada; ver [Personagens](characters.md)). A raça muda só o visual.

| Raça | Id | Categoria | Raridade | Origem | Visual |
| --- | --- | --- | --- | --- | --- |
| Caipira | `caipira` | Galinhas | Comum | liberada | Dourada com detalhes vermelhos (a Chi) |
| Galinha-d'angola | `angola` | Galinhas | Rara | conquista | Cinza-chumbo com pintas peroladas, cabeça pelada azulada |
| Onagadori | `onagadori` | Galos | Lendária | loja | Peito preto, dorso branco e cauda longuíssima |
| Sedosa (Silkie) | `sedosa` | Galinhas | Incomum | conquista | Branca e fofa, pompom na cabeça, rosto escuro, brinco turquesa, pernas ardósia |
| Polonesa | `polonesa` | Galinhas | Rara | conquista | Preta brilhante, grande topete branco, crista em V vermelha |
| Sebright | `sebright` | Galinhas | Épica | conquista | Dourada com cada pena contornada de preto, crista rosa, cauda em leque |
| Ayam Cemani | `cemani` | Galos | Lendária | loja | Toda preta (crista, rosto, bico e pernas), reflexos verdes e roxos, cauda de foices |

## Como funcionam

- **Peças:** cada raça tem uma variante em cada uma das nove peças (crista, rosto, bico, barbela, pescoço, asas, cauda, corpo, pernas). Escolher a raça veste todas; nas abas Cabeça, Penas, Corpo e Pernas do Vestiário cada peça aparece sozinha e se mistura com as das outras galinhas (e com Pig e Ken). O visual escolhido entra no rascunho da configuração central, como sempre, e o “Salvar no game” do admin em Personagem grava.
- **Desenho:** no mesmo esqueleto e coordenadas da Caipira, estilo plano sem contorno; as pernas usam o desenho de pernas da galinha, só com outras cores. As quatro mais novas ficam em `lib/chicken/hen-breeds.ts` (`HEN_BREEDS`), que `lib/chicken/look-art.ts` junta ao catálogo; as três primeiras ficam no próprio `look-art.ts`.
- **Raridade e origem:** `BREED_RARITY` em `lib/chicken/rarity.ts`; origem (liberado / conquista / loja) em `SRC` de `components/chicken/chicken-vestiario.tsx`. Só a Caipira vem liberada; as outras aparecem meio apagadas, mas dá para testar no Vestiário.
- **Kids:** ao virar filhote, a galinha começa no pintinho mais parecido (`CHICK_BABY` em `lib/chicken/baby.ts`): Sedosa creme, Polonesa e Ayam Cemani preto e creme, Sebright caramelo; as outras, amarelo-claro.
- **Voz:** só a Galinha-d'angola tem cacarejos próprios ([Movimento](movement.md)); as outras usam os da galinha.
