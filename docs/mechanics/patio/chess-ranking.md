# Pátio: itens estéticos e placar das mesas de xadrez

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). A mesa, os Piks e a Chave de ouro ficam em [chess-table.md](chess-table.md).

Código: `lib/chess-prizes.ts` (as peças), `lib/pigchicken/chess-table-store.ts` (`takeChessRewards`, `takeChessDuels`), `lib/online/chess-ranking.ts` (envio e leitura), `components/chicken/ranking-board.tsx` (o quadro) e a migração `202612280003_chess_ranking.sql`. Testes: `tests/campaign-rewards.cases.cjs`, `tests/pigchicken-chess-table.cases.cjs`, `supabase/tests/chess-ranking.test.cjs`.

## Itens estéticos (28/12, v2.42.0)

- **Gatilho**: uma partida decidida em qualquer mesa, nos dois jogos, no Pátio local e no online. Derrota só conta no xeque-mate: desistir ou sair não dá nada. Empate dá só Piks.
- Cada peça se ganha uma vez, por navegador; repetir o feito dá só os Piks.

| | Vitória | Derrota |
| --- | --- | --- |
| Xadrez normal contra bot ou NPC | Coroa de rei (chapéu) | Rei tombado (chapéu) |
| ChickenChess contra bot ou NPC | Coroa de ovo (chapéu) | Ovo frito (chapéu) |
| Contra outro player, nos dois jogos | Óculos xadrez | Tênis xadrez |

- Usam a cerimônia dos prêmios de fase ([campaign-rewards.md](campaign-rewards.md)), depois que o tabuleiro fecha ou é minimizado. Na mesa de uma fase, somam-se aos prêmios da cidade.
- Até serem ganhas, aparecem com cadeado no Vestiário, como as peças das fases. Não são vendidas.

## Pontos (28/12, v2.42.0)

- **Gatilho**: uma partida que dois players de navegadores diferentes começaram juntos no Pátio online, nos dois jogos, os dois com conta. Vitória 10, empate 5, derrota 3.
- Não contam: bot, dois players no mesmo navegador, quem entrou no lugar do bot no meio da partida, convidados sem conta, e a partida abandonada antes de dez lances somados.
- **Desistir** depois disso conta como derrota de quem desistiu e vitória do outro.
- **Confirmação**: cada navegador diz ao banco como a partida acabou para a sua conta (`online_chess_result`), e os pontos só entram quando os dois dizem o mesmo. Quem fecha o jogo no meio da partida não confirma, e ela não dá pontos a ninguém. O que ficou sem confirmação é apagado depois de um dia.
- **Limite**: os mesmos dois players pontuam em até 10 partidas por dia (dia de São Paulo).
- Os pontos não mudam o rank nem os pontos do perfil, que são da campanha e do 1v1.

## O quadro no globo (28/12, v2.42.0)

- Uma lousa estreita, no estilo do Quadro de lousa do Pátio, em cima do portal: “Placar da semana” e os cinco players com mais pontos desde segunda-feira (horário de São Paulo). No empate, vem antes quem chegou primeiro àquela pontuação. A linha da sua conta aparece em giz amarelo.
- Sem pontos na semana, ou sem conexão, aparecem só os lugares 1, 2 e 3 vazios.
- Lido ao abrir o globo e ao voltar para a aba (no máximo uma vez por minuto). Quem não tem conta também vê.
- É cenário: não recebe cliques e não é plataforma. Fica menor no celular e em telas baixas, e some quando não cabe entre o portal e o botão do LAB. A lista de lobbies passa na frente dele.
