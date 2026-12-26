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
  - **Desafiar no chickenchess** (25/12, v2.40.0): fica na casa e convida quem dá pronto numa Mesa de chickenchess por perto ([abaixo](#desafiar-no-chickenchess-2512-v2400)). Escolher esta rotina num NPC sem falas já traz o convite pronto.
- **Nível 1–5:** escolhe a linha de números dos bots usada por ele.
- **IA deste NPC:** os campos de movimento do editor de bots (Seguir do nível: reação, corre a partir de, pausa entre tentativas de subir; e os de Seguir compartilhados: distância, vai atrás a partir de, ponto ao lado, passos e pulinhos à toa, subir, descer, tentativas). Cada um começa no valor dos bots em uso para o nível dele (padrão do jogo, do Pátio e do navegador, ver [Bots](bots.md#editor-de-bots-2012-v2360)); mexer deixa o campo âmbar e guarda **só aquele campo** neste NPC. A seta de reset volta ao valor dos bots, e o campo deixa de ser guardado. Mudanças no editor de bots continuam valendo para os campos que o NPC não mudou.
- Em **Parado** e em **Desafiar no chickenchess**, distância, ponto ao lado, passos e pulinhos à toa são forçados a ficar na casa (os valores editados desses campos só contam nas outras rotinas).

## Conversa (24/12, v2.39.0)

- **Editar → Conversa:** uma lista de falas, cada uma num cartão com o número, **Quem fala** (o NPC, mostrado pelo nome dele, ou Player), o texto (até 140 letras; espaços repetidos viram um) e o que vem depois: **Próxima fala** (a seguinte da lista; depois da última, o fim), **Fim da conversa**, **Jogar chickenchess com ele** (abaixo) ou uma fala pelo número. **+ Resposta** acrescenta até 4 respostas do player à fala, cada uma com texto (até 60 letras) e destino próprio; com respostas, o destino da fala some, porque quem decide é a resposta escolhida. A lixeira apaga a fala ou a resposta; um destino que apontava para uma fala apagada passa a ser Próxima fala. **+ Fala** acrescenta uma fala (até 40).
- **Primeira conversa começa em** (com 2 falas ou mais): a fala em que a primeira conversa com este NPC começa; as seguintes começam sempre na fala 1. “Primeira” vale por página aberta (recarregar o Pátio esquece).
- **Testar conversa** (com pelo menos uma fala): abre a conversa na hora com o Player 1, onde ele estiver, também no Modo editor; não fecha pela distância.
- **Frases soltas** (uma por linha, até 8, 80 letras cada): com um player local a até 320 px e sem conversa aberta, o NPC diz uma delas, sorteada, num balão por 3 s, de 8 a 16 s uma da outra (a primeira vem mais cedo). Não aparecem no Modo editor.
- **No jogo:** um player local a até 160 px (pé a pé) de um NPC com falas vê a tecla Usar dele numa pílula acima da cabeça do NPC (o mais perto, se houver vários). Usar abre a conversa: um balão acima de quem fala, com o nome do NPC em dourado nas falas dele (sem nome, só o texto); as falas do Player saem num balão acima da galinha dele. Usar ou um clique no balão passa para a próxima. Nas respostas, Cima e Agachar marcam uma (dourada) e Usar confirma; um clique numa resposta escolhe essa. **Pular** ou se afastar mais de 280 px fecha a conversa, e o Modo editor também (menos a de Testar conversa). Enquanto a pílula ou a conversa estão ativas, o Usar é da conversa: não pega item. Sentado, num brinquedo, na Mesa de chickenchess, no Trator ou com a roda de itens aberta, o Usar continua com eles.
- Com a conversa aberta, o nome acima da cabeça dá lugar ao balão. Cada NPC conversa com um player por vez; vários players locais podem conversar com NPCs diferentes ao mesmo tempo.
- **Online:** cada navegador conversa com os próprios NPCs; nada da conversa é enviado.

## Desafiar no chickenchess (25/12, v2.40.0)

- **Gatilho:** um player deste navegador dá pronto, sozinho, numa Mesa de chickenchess cujo meio está a até **Área em que vê as mesas** (50–3000 px, padrão 450) da casa do NPC. Depois de um tempo sorteado em **Vai até o player depois de** (mínimo e máximo, 0–60 s, padrão 3 a 8 s), o NPC vai até ele, para do lado de fora do banquinho (ou em cima do tampo, se o player está lá) e abre a conversa.
- **Cancela** se, antes de ele chegar, o player sai da fila ou a partida começa com outra pessoa; também se ele não consegue chegar em 15 s de caminhada. Se a partida começa durante a conversa, ela fecha. Depois ele volta para a casa.
- **Falas** (no painel, junto da Conversa): **Ao chegar no player, começa em** diz por onde a conversa abre quando é ele que vem; falar com ele com Usar abre pelas falas de sempre. **Se alguém já espera na mesa** e **Se não há mesa livre** são as falas dos dois casos abaixo; “Não diz nada” pula a fala.
- **Jogar chickenchess com ele** (destino de uma fala ou resposta) aceita o convite. O NPC olha as mesas da área dele, primeiro a mesa em que o player está pronto:
  - **Mesa livre, ou só com este player:** os dois são levados aos banquinhos e a contagem começa. O player joga com as brancas e o NPC é o bot, com o bot e a dificuldade de sempre. O nome dele aparece no lugar de “Bot”, e ele segura as cartas.
  - **Outra pessoa pronta e um banquinho vago:** o NPC diz a fala desse caso e, no fim dela, o player entra como pronto no banquinho vago e joga com essa pessoa. Se ela saiu nesse meio tempo, joga com o NPC.
  - **Nenhuma mesa com vaga:** o NPC diz a fala desse caso e a conversa acaba.
- **Recusa:** quem termina a conversa sem aceitar, quando foi o NPC que veio, não é mais convidado por ele enquanto a página está aberta. Falar com o NPC abre o convite de novo, e aceitar volta a liberar as visitas. Fechar com Pular ou se afastar não conta como recusa.
- Com qualquer conversa aberta, o Usar é dela, também em cima de um banquinho.
- Sentado na partida, o NPC não conversa nem diz frases soltas. A mesa livre de novo, ele levanta e volta para a casa.
- **Testar conversa** não começa partida.
- **Online:** cada navegador vê o próprio NPC vir convidar só os seus players. A partida aceita passa pelo dono do lobby, como as outras, e em todas as telas o NPC aparece sentado. O mesmo NPC não joga em duas mesas ao mesmo tempo.

## Comportamento

- Usa o cérebro dos bots (`botStep`, modo seguir) com o motor completo de movimento: anda, corre, pula, voa, sobe e desce plataformas e desvia de Objetos duros como um bot.
- Não pega itens, não ataca, não toca e não é alvo; não entra em brinquedos, casas nem portais. Só senta no banquinho da Mesa de chickenchess, na partida contra ele.
- Se ficar perdido (longe do alvo pelo tempo de “perdido” dos bots), reaparece na casa.
- A câmera, o chão e as paredes do mundo são os mesmos dos players locais; o Passaguá não o captura.

## Limites atuais

- Fora o convite para o chickenchess, sem condições, variáveis, ações nos nós, gatilhos ou itens (próximas fases do plano). A “primeira conversa” não fica salva entre visitas.
- Ignora a sala da casa onde está (fica visível de fora, como no mundo aberto).
- Online, cada navegador vê o seu NPC na posição que a IA local calculou.

Código: `lib/pigchicken/npc.ts` (dados, normalização, `npcBotParams`, `npcLeader`, `normalizeNpcLines`, `npcTalkStart`/`npcTalkNext`/`npcTalkWay`, `npcChallenge` com o convite pronto), `lib/pigchicken/npc-talk-store.ts` (pedido do Testar conversa e os nomes dos NPCs para a mesa), `components/pigchicken/patio-npcs.ts` (motores e IA no Parquinho; conversa, pílula do Usar, balões e frases soltas), `components/pigchicken/npc-fields.tsx` (painel Editar). A mesa do lado do convite: `chessNpcOffer`, `chessTableNpc` e `chessNpcSeat` em `lib/pigchicken/chess-table-store.ts`, `npcSeat` em `components/pigchicken/chess-table-play.ts`. Testes em `tests/chicken-bots.cases.cjs` e `tests/pigchicken-chess-table.cases.cjs`.
