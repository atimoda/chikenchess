# Pátio: Trator com caçamba

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). A Partida fica em [soul-match.md](soul-match.md) e o Modo editor em [editor.md](editor.md).

Código: regras puras (parâmetros, forma, percurso, modos) em `lib/pigchicken/tractor.ts`; quem move cada trator e a rede em `lib/pigchicken/tractor-store.ts` (online pela mensagem `share`, chave `tr`, em `lib/pigchicken/net-world-sync.ts`); o quadro do Pátio em `components/pigchicken/tractor-play.ts`; o desenho em `components/pigchicken/draw/tractor.ts`; os colisores em `TractorCollider` de `components/pigchicken/patio-layout.tsx`; o Editar em `components/pigchicken/tractor-fields.tsx`. Teste: `tests/pigchicken-tractor.cases.cjs`.

Vale em todos os modos do Pátio (offline, tela dividida e online).

## O elemento (10/12, v2.27.0)

- Elemento `tractor` (“Trator com caçamba”) do grupo **Veículos** da paleta do Modo editor, de tamanho fixo 800 × 300: um trator amarelo puxando uma caçamba verde aberta em cima, com laterais de ripas. Solto da paleta, cai no chão. Por padrão a cabine fica à direita e ele anda para a direita; **Virado para a esquerda** espelha tudo.
- **Caçamba:** o piso fica entre as duas laterais; as faces de dentro das laterais seguram quem está dentro (é um Objeto duro), então só se sai pulando por cima. O topo de cada lateral é um piso estreito. Os bonecos aparecem entre as ripas e acima da lateral (a lateral de perto é desenhada na frente deles).
- **Capô e teto da cabine:** pisos de mão única, dá para subir neles.
- O trator não bloqueia quem anda na frente dele e não recebe tiros.
- Anda em linha reta na altura em que foi posto, sem subir rampas, e nunca passa das paredes do Pátio. Atravessa o cenário (casas, chãos) no caminho.

## Modos

| Modo | Como fica |
| --- | --- |
| Desligado | Parado, sem fumaça, farol apagado |
| Ligado | Parado, fumacinha saindo do escapamento e o corpo tremendo um pouco sobre as rodas |
| Andando automático | Acelera até a velocidade, freia para parar no fim do percurso. Mais fumaça, as rodas giram |
| Dirigido | Um player na direção: esquerda e direita andam, soltar freia |

Quem está na caçamba (ou em pé no capô ou no teto) vai junto com o trator, como numa plataforma que se move.

## Editar

| Campo | Faixa | Padrão | O que faz |
| --- | --- | --- | --- |
| Ao abrir o Pátio | Desligado, Ligado | Desligado | como ele começa |
| Andar automático | Nunca, Ao abrir o Pátio, No início da partida, Quando alguém sobe na caçamba | Nunca | o evento que o faz andar sozinho |
| Espera antes de andar | 0 a 30 s | 2 | do evento até começar a andar (ele liga na hora) |
| Velocidade andando sozinho | 40 a 900 px/s | 200 | a galinha corre a cerca de 510 |
| Distância do percurso | 0 a 20000 px | 0 | 0 mostra “Até o fim do Pátio” |
| No fim do percurso | Para ligado, Para e desliga, Volta ao lugar | Para ligado | o que faz ao chegar |
| Põe os jogadores na caçamba | sim/não | não | só com “No início da partida” |
| Pode ser dirigido | sim/não | sim | se um player pode entrar e dirigir |
| Velocidade dirigido | 80 a 1200 px/s | 380 | a velocidade máxima de quem dirige |
| Virado para a esquerda | sim/não | não | cabine à esquerda, anda para a esquerda |

Os campos do percurso só aparecem com um evento escolhido; a Velocidade dirigido só com “Pode ser dirigido”.

## Andando automático: os eventos

O Pátio ainda não tem um editor geral de eventos: cada trator escolhe o seu no campo **Andar automático**.

- **Ao abrir o Pátio:** uma vez, quando o Pátio abre (e de novo ao sair do Modo editor, que vale como abrir o Pátio).
- **No início da partida:** usa a Partida do Gerenciador de partida. Quando uma partida começa (a contagem regressiva), o trator volta na hora para o lugar dele (se ninguém estiver dirigindo) e espera ligado; quando ela fica **Valendo!**, conta a Espera e sai andando. Uma partida que já estava em andamento quando o Pátio abriu não conta. Com **Põe os jogadores na caçamba**, no começo da partida cada player da partida (quem tem time) que não está dirigindo é posto dentro da caçamba, espalhados pelo piso; vale o primeiro trator com essa opção. Para não brigar com a ida à base, desligue “Levar cada um ao portal do seu time” no Gerenciador. É o uso de battle royale: todos na caçamba, o trator anda e cada um pula onde quiser.
- **Quando alguém sobe na caçamba:** com o trator parado no lugar dele (desligado ou ligado), alguém entrar na caçamba vazia dispara. Só dispara de novo quando a caçamba esvaziou e alguém entra com ele no lugar. Conta os players deste navegador e, online, os dos outros.
- Um evento não tira a direção de quem está dirigindo.

## Dirigido

- **Entrar:** com “Pode ser dirigido”, o trator desligado ou ligado e ninguém na direção, um player parado junto da cabine ou do capô (no chão, no capô ou no teto) vê “`tecla` - Dirigir” sobre a cabine e aperta **Usar**. Ali o Usar é do trator, não pega item.
- **Na direção:** senta no banco, aparece pelo vidro da cabine e a câmera o acompanha. Esquerda e direita aceleram para cada lado até a Velocidade dirigido; sem direção, freia. O trator fica ligado.
- **Sair:** **Usar** ou **Pular**. O player vai para cima do teto da cabine (com Pular, já sai pulando). O trator fica ligado onde parou.
- Um só player dirige cada trator, e um player dirige um trator de cada vez. Enquanto anda sozinho (ou volta ao lugar) ninguém entra.

## No Pátio online
- **Entrar no online, cair ou voltar (23/12/2026, v2.37.2):** quem dirige continua ao volante; no lobby de outra pessoa, o pedido vai de novo ao dono. Offline, o volante de quem estava em outro navegador fica livre.
- **Troca de dono:** o novo dono continua de onde o trator está. “Ao abrir o Pátio” não dispara outra vez, nem quem já estava na caçamba.

- **Quem move:** offline, este navegador; online, o dono do lobby, que manda a posição, a velocidade, o modo e quem dirige cerca de 10 vezes por segundo (`tr` na mensagem `share`; parado, uma vez por segundo). Os outros mostram o trator deslizando até lá. Sem servidor que repasse `share`, cada navegador move os seus.
- **Dirigir de outro navegador:** o Usar pede a direção ao dono (o primeiro a pedir leva). Com a direção, o navegador de quem dirige passa a mover o trator e manda a posição ao dono, que repassa a todos. Ao sair, avisa o dono, que volta a mover dali. Se o navegador de quem dirige sai do lobby, a direção fica livre.
- Os eventos (abrir, partida, caçamba) são vistos por quem move o trator. Cada navegador põe os próprios players na caçamba no começo da partida.
- Cada navegador leva os próprios players na caçamba pelo colisor local, então quem está dentro anda junto em todas as telas.

## Limites conhecidos

- Não sobe rampas nem desvia de paredes do cenário; anda sempre na altura do chão em que foi posto.
- Durante a rodada do Campo minado (HUD no canvas da frente) o trator é desenhado por cima do HUD.
