# NPCs do Pátio

Desde 20/12 (v2.36.0); conversa e frases soltas desde 24/12 (v2.39.0). Plano das próximas fases (diálogo, gatilhos, ações, campanha): doc “Plano de NPCs nos Pátios”. Aqui fica só o que está implementado.

## O elemento NPC

- **Onde:** Modo editor → aba Elementos → grupo **Personagens** → **NPC**. Arrasta-se como os outros elementos; ao soltar, o pé fica no chão logo abaixo do ponteiro. Tamanho fixo (64 × 120), não gira.
- **Casa:** o meio da base da caixa, no chão abaixo dela. É de lá que ele sai e para lá que volta.
- **Modo editor:** os NPCs param na casa (ao abrir o editor cada um volta para ela), e arrastar a caixa leva o boneco junto na hora. Fora do editor, a IA roda.
- **Online e salvo:** o NPC vai no layout do Pátio (Salvar Pátio). Cada navegador roda os próprios NPCs: as posições não são sincronizadas entre jogadores.

## Painel Editar

- **Nome** (até 40 letras): aparece em branco acima da cabeça quando um player local está a até 320 px dele, e sempre no Modo editor. Sem nome, nada aparece.
- **Raça** (a lista de raças do jogo e, só para NPC, Zelador e Bilheteira) e **Direção inicial** (direita/esquerda). Trocar a raça refaz o boneco na casa.
- **Rotina:**
  - **Parado:** fica na casa; empurrado ou caído longe, volta andando.
  - **Passear por perto:** passeia em volta da casa como um bot em volta do dono (passos e pulinhos à toa, distância do “dono” = da casa).
  - **Seguir quem chega perto:** segue o player local mais próximo que esteja a até **Raio em que nota alguém** (50–3000 px, padrão 450) da casa; sem ninguém nesse raio, passeia de volta em volta da casa.
- **Nível 1–5:** escolhe a linha de números dos bots usada por ele.
- **IA deste NPC:** os campos de movimento do editor de bots (Seguir do nível: reação, corre a partir de, pausa entre tentativas de subir; e os de Seguir compartilhados: distância, vai atrás a partir de, ponto ao lado, passos e pulinhos à toa, subir, descer, tentativas). Cada um começa no valor dos bots em uso para o nível dele (padrão do jogo, do Pátio e do navegador, ver [Bots](bots.md#editor-de-bots-2012-v2360)); mexer deixa o campo âmbar e guarda **só aquele campo** neste NPC. A seta de reset volta ao valor dos bots, e o campo deixa de ser guardado. Mudanças no editor de bots continuam valendo para os campos que o NPC não mudou.
- Em **Parado**, distância, ponto ao lado, passos e pulinhos à toa são forçados a ficar na casa (os valores editados desses campos só contam nas outras rotinas).

## Conversa (24/12, v2.39.0)

- **Editar → Conversa:** uma lista de falas, cada uma num cartão com o número, **Quem fala** (o NPC, mostrado pelo nome dele, ou Player), o texto (até 140 letras; espaços repetidos viram um) e o que vem depois: **Próxima fala** (a seguinte da lista; depois da última, o fim), **Fim da conversa** ou uma fala pelo número. **+ Resposta** acrescenta até 4 respostas do player à fala, cada uma com texto (até 60 letras) e destino próprio; com respostas, o destino da fala some, porque quem decide é a resposta escolhida. A lixeira apaga a fala ou a resposta; um destino que apontava para uma fala apagada passa a ser Próxima fala. **+ Fala** acrescenta uma fala (até 40).
- **Primeira conversa começa em** (com 2 falas ou mais): a fala em que a primeira conversa com este NPC começa; as seguintes começam sempre na fala 1. “Primeira” vale por página aberta (recarregar o Pátio esquece).
- **Testar conversa** (com pelo menos uma fala): abre a conversa na hora com o Player 1, onde ele estiver, também no Modo editor; não fecha pela distância.
- **Frases soltas** (uma por linha, até 8, 80 letras cada): com um player local a até 320 px e sem conversa aberta, o NPC diz uma delas, sorteada, num balão por 3 s, de 8 a 16 s uma da outra (a primeira vem mais cedo). Não aparecem no Modo editor.
- **No jogo:** um player local a até 160 px (pé a pé) de um NPC com falas vê a tecla Usar dele numa pílula acima da cabeça do NPC (o mais perto, se houver vários). Usar abre a conversa: um balão acima de quem fala, com o nome do NPC em dourado nas falas dele (sem nome, só o texto); as falas do Player saem num balão acima da galinha dele. Usar ou um clique no balão passa para a próxima. Nas respostas, Cima e Agachar marcam uma (dourada) e Usar confirma; um clique numa resposta escolhe essa. **Pular** ou se afastar mais de 280 px fecha a conversa, e o Modo editor também (menos a de Testar conversa). Enquanto a pílula ou a conversa estão ativas, o Usar é da conversa: não pega item. Sentado, num brinquedo, na Mesa de chickenchess, no Trator ou com a roda de itens aberta, o Usar continua com eles.
- Com a conversa aberta, o nome acima da cabeça dá lugar ao balão. Cada NPC conversa com um player por vez; vários players locais podem conversar com NPCs diferentes ao mesmo tempo.
- **Online:** cada navegador conversa com os próprios NPCs; nada da conversa é enviado.

## Comportamento

- Usa o cérebro dos bots (`botStep`, modo seguir) com o motor completo de movimento: anda, corre, pula, voa, sobe e desce plataformas e desvia de Objetos duros como um bot.
- Não pega itens, não ataca, não toca e não é alvo; não entra em brinquedos, casas nem portais.
- Se ficar perdido (longe do alvo pelo tempo de “perdido” dos bots), reaparece na casa.
- A câmera, o chão e as paredes do mundo são os mesmos dos players locais; o Passaguá não o captura.

## Limites atuais

- Sem condições, variáveis, ações nos nós, gatilhos ou itens (próximas fases do plano). A “primeira conversa” não fica salva entre visitas.
- Ignora a sala da casa onde está (fica visível de fora, como no mundo aberto).
- Online, cada navegador vê o seu NPC na posição que a IA local calculou.

Código: `lib/pigchicken/npc.ts` (dados, normalização, `npcBotParams`, `npcLeader`, `normalizeNpcLines`, `npcTalkStart`/`npcTalkNext`), `lib/pigchicken/npc-talk-store.ts` (pedido do Testar conversa), `components/pigchicken/patio-npcs.ts` (motores e IA no Parquinho; conversa, pílula do Usar, balões e frases soltas), `components/pigchicken/npc-fields.tsx` (painel Editar). Testes em `tests/chicken-bots.cases.cjs`.
