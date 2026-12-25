# Pátio: Espada de esgrima

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). É um bastão (pose no corpo em [Armas de bastão](staffs.md); combo, rastro e rebate em [Golpe e combo](melee.md)) que acerta com a ponta e se defende com a lâmina.

## Item — 24/12, v2.39.0

Código: `lib/pigchicken/fencing.ts` (puro: contato da estocada, parada, afundo), `lib/pigchicken/swing.ts` (tipos de golpe `thrust` e `disengage`, `thrustReach`), `lib/pigchicken/items.ts` (`epee`, `fencing` e os campos do grupo **Esgrima**), `lib/pigchicken/combat.ts` (`stab`, `parryPress`, `stepParry`, `parriesFrom`, `parried`, `parryPose`, `footwork`), `lib/chicken/engine.ts` (`lunge` e a pose do afundo; a da pessoa em `humanoid.ts`), `lib/pigchicken/staff-pose.ts` (`parryPose`), `components/pigchicken/draw/effects.ts` (`drawThrust`), `lib/pigchicken/net-acts.ts` (`kd`, `tp`, `pr`).

- **Onde:** grupo **Esportivos** (painel Itens, paleta de suportes do Modo editor e Baú); no inventário, **Utilitário**. Qualquer personagem usa. Sem munição e sem desgaste. É carregada em guarda, com a ponta para a frente.
- **Golpe (toque):** uma frase de quatro golpes, que recomeça 0,6 s depois do último: estocada direta, estocada com passe, batida curta de baixo para cima e estocada longa (×1,25 de alcance).
  - *Estocada:* o braço recolhe na preparação, estica no golpe e fica esticado na continuação. Acerta o que a linha reta da lâmina toca (15 px de folga para cada lado), do fim da preparação ao fim da continuação; a rápida para no primeiro que encontra. Rebate as notas dentro de 30° da mira.
  - *Estocada com passe:* igual, com a ponta passando por baixo da linha na ida. Não é detida por uma parada.
  - Os dois tipos estão também em Itens → Combo e Combo golpe forte de todos os itens (Direção); o ângulo deles é fixo.
- **Toque de ponta:** a estocada que toca a partir de 60% do alcance tira `tipBonus` (×1,5) e mostra “Toque!”. De perto, o dano é o normal.
- **Arraste:** um golpe por flick, sem arco mínimo: arrastar reto para fora é uma estocada, com o bônus de ponta; um arraste curvo é um corte.
- **Parada (apertar Atirar):** a lâmina cruza na frente por `parryTime` (0,22 s) e cobre `parryArc` (110°) em torno da mira.
  - *Volta:* notas (rebatidas como num golpe) e balas de outros players (só com Dano entre jogadores), para onde ela mira.
  - *Para ali:* golpes e Bicada de outros players, daqui ou de outro navegador, e mordida de zumbi no player 1. Não segura explosão, arremesso nem a estocada com passe.
  - Interrompe o fim do golpe dela, nunca o começo. Uma parada que não pegou nada faz esperar 0,45 s até a próxima; a que pegou, não.
- **Resposta:** uma parada certa mostra “Parada!”, soa o choque das lâminas e abre `riposteTime` (0,8 s). O primeiro golpe ou afundo nessa janela tira `riposteBonus` (×1,6), somado ao da ponta, e mostra “Resposta!” ao acertar.
- **Em guarda (Atirar segurado):** depois do tempo da parada, a carga começa a encher (`heavyCharge`, 0,7 s). A mão recolhe com a ponta na mira e ela anda a `guardSpeed` (×0,65).
- **Afundo (soltar):** estocada forte que atravessa todos na linha. O corpo sai antes da lâmina, a `lungeSpeed` (620 px/s com a carga cheia, metade sem carga), e por até 0,26 s o chão não responde às teclas de andar. No ar o empurrão é 55% e segue a mira também para cima e para baixo. Não avança agarrada, sentada, chocando nem carregada. Soltar antes do fim da parada é só a parada.
- **Flecha:** soltar correndo na direção da mira multiplica o impulso por `flecheMult` (×1,5).
- **Cancelamento:** Golpe, Arremesso, trocar de item, Deselecionar e a bicada de uma alma cancelam a carga; trocar de item, Deselecionar e a bicada também fecham a parada e a resposta.
- **O desenho durante a carga** dos outros bastões não vale aqui: com Atirar segurado, mexer a mira só aponta o afundo.
- **Pátio online:** a estocada viaja com o tipo e o bônus de ponta e é julgada na linha dela no navegador de quem leva, que também decide a parada; a pose da parada aparece para os outros. Um navegador com versão anterior ignora as estocadas.
- **Painel:** Itens → **Esgrima** (bônus de ponta, duração e abertura da parada, janela e bônus da resposta, velocidade em guarda, impulso do afundo e da flecha), com Salvar no game e Reverter para o padrão.
- **Escopo:** todo Pátio onde o item exista, com os players locais e os dos outros navegadores. O globo só tem golpes de mãos vazias.

Testes: `tests/pigchicken-fencing.cases.cjs`, em `npm run test:pigchicken`.
