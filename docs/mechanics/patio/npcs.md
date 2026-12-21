# NPCs do Pátio

Desde 20/12 (v2.36.0). Plano das próximas fases (diálogo, gatilhos, ações, campanha): doc “Plano de NPCs nos Pátios”. Aqui fica só o que está implementado.

## O elemento NPC

- **Onde:** Modo editor → aba Elementos → grupo **Personagens** → **NPC**. Arrasta-se como os outros elementos; ao soltar, o pé fica no chão logo abaixo do ponteiro. Tamanho fixo (64 × 120), não gira.
- **Casa:** o meio da base da caixa, no chão abaixo dela. É de lá que ele sai e para lá que volta.
- **Modo editor:** os NPCs param na casa (ao abrir o editor cada um volta para ela), e arrastar a caixa leva o boneco junto na hora. Fora do editor, a IA roda.
- **Online e salvo:** o NPC vai no layout do Pátio (Salvar Pátio). Cada navegador roda os próprios NPCs: as posições não são sincronizadas entre jogadores.

## Painel Editar

- **Nome** (até 40 letras): aparece em branco acima da cabeça quando um player local está a até 320 px dele, e sempre no Modo editor. Sem nome, nada aparece.
- **Raça** (a lista de raças do jogo) e **Direção inicial** (direita/esquerda). Trocar a raça refaz o boneco na casa.
- **Rotina:**
  - **Parado:** fica na casa; empurrado ou caído longe, volta andando.
  - **Passear por perto:** passeia em volta da casa como um bot em volta do dono (passos e pulinhos à toa, distância do “dono” = da casa).
  - **Seguir quem chega perto:** segue o player local mais próximo que esteja a até **Raio em que nota alguém** (50–3000 px, padrão 450) da casa; sem ninguém nesse raio, passeia de volta em volta da casa.
- **Nível 1–5:** escolhe a linha de números dos bots usada por ele.
- **IA deste NPC:** os campos de movimento do editor de bots (Seguir do nível: reação, corre a partir de, pausa entre tentativas de subir; e os de Seguir compartilhados: distância, vai atrás a partir de, ponto ao lado, passos e pulinhos à toa, subir, descer, tentativas). Cada um começa no valor dos bots em uso para o nível dele (padrão do jogo, do Pátio e do navegador, ver [Bots](bots.md#editor-de-bots-2012-v2360)); mexer deixa o campo âmbar e guarda **só aquele campo** neste NPC. A seta de reset volta ao valor dos bots, e o campo deixa de ser guardado. Mudanças no editor de bots continuam valendo para os campos que o NPC não mudou.
- Em **Parado**, distância, ponto ao lado, passos e pulinhos à toa são forçados a ficar na casa (os valores editados desses campos só contam nas outras rotinas).

## Comportamento

- Usa o cérebro dos bots (`botStep`, modo seguir) com o motor completo de movimento: anda, corre, pula, voa, sobe e desce plataformas e desvia de Objetos duros como um bot.
- Não pega itens, não ataca, não toca e não é alvo; não entra em brinquedos, casas nem portais.
- Se ficar perdido (longe do alvo pelo tempo de “perdido” dos bots), reaparece na casa.
- A câmera, o chão e as paredes do mundo são os mesmos dos players locais; o Passaguá não o captura.

## Limites atuais

- Sem diálogo, gatilhos, ações ou itens (próximas fases do plano).
- Ignora a sala da casa onde está (fica visível de fora, como no mundo aberto).
- Online, cada navegador vê o seu NPC na posição que a IA local calculou.

Código: `lib/pigchicken/npc.ts` (dados, normalização, `npcBotParams`, `npcLeader`), `components/pigchicken/patio-npcs.ts` (motores e IA no Parquinho), `components/pigchicken/npc-fields.tsx` (painel Editar). Testes em `tests/chicken-bots.cases.cjs`.
