# Pátio: prêmios de uma fase da campanha

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). As fases ficam em [campaign-playgrounds.md](campaign-playgrounds.md).

Código: `lib/campaign-rewards.ts` (prêmios por cidade, sorteio, o que já foi feito e a fila), `components/pigchicken/phase-prizes.tsx` (a cerimônia). Teste: `tests/campaign-rewards.cases.cjs`.

## O que cada feito dá (25/12, v2.40.0)

- **Vencer a partida** da mesa da fase, contra o bot e no jogo da fase ([campaign-playgrounds.md](campaign-playgrounds.md)): uma skin da cidade, sorteada entre as que o player ainda não tem.
- **Vencer o NPC que desafia na mesa** (Dortmund: o Zelador), em vez do bot comum: além do que a partida dá, a peça de roupa que ele oferece, uma vez. Em Dortmund é o **Boina do Zelador** (chapéu).
- **Desafio da fase** (Dortmund: plateia cheia): um acessório da cidade, também sorteado sem repetir. Desde 28/12 (v2.42.0) todo desafio de fase vencido solta também uma **Chave**, que abre outra coisa no mesmo Pátio (o ChickenChess da mesa, um Baú).
- **Desafio sem nenhum tiro de arma** desde o começo do concerto: 5 ovos de ouro, uma vez por fase. Tocar um instrumento não conta como tiro.
- **Partida e desafio, em qualquer ordem:** o kit da cidade, uma vez por fase. A cerimônia passa também para quem já tinha conquistado a cidade na campanha antiga.
- Repetir a partida ou o desafio dá o próximo prêmio que falta; com tudo ganho, não dá mais nada.
- Dortmund 1966: skins **Chi Estreia** e **Chi Valsa**; acessórios **Lanterninha** (chapéu), **Binóculo de ópera** (óculos) e **Polainas** (calçado). Paris 1913 ainda não tem prêmios.
- As skins são lendárias, então não estão à venda. No Vestiário, os acessórios ainda não ganhos aparecem apagados, com cadeado, e não podem ser vestidos. “Tudo liberado” (admin) abre todos.
- As mesas de xadrez dão outras peças, em qualquer Pátio, com a mesma cerimônia: [chess-ranking.md](chess-ranking.md).
- O kit de uma cidade continua liberado no jogo para todos; por enquanto ganhá-lo é a cerimônia.

## A cerimônia

- Tela cheia escura com raios de luz: o prêmio sobe até o meio, com o nome embaixo, e uma fanfarra curta. Vários prêmios passam um por vez.
- **Kit:** um disco com a cor da cidade gira no meio e os instrumentos do kit chegam um a um em volta, ao som dos seis últimos compassos da valsa.
- Clique, toque, Enter, Espaço, Esc ou o controle passam para o próximo (a partir de 0,6 s). Sozinho, cada prêmio dura 5,5 s e o kit cerca de 13 s.
- Espera a partida da mesa fechar ou ser minimizada. Com movimento reduzido, os raios ficam parados e o prêmio só aparece.
- O som segue o volume de efeitos do Pátio.

## Onde fica guardado

Neste navegador: `chickenchess:campaign-phases:v1` (o que foi feito em cada fase), e skins e acessórios junto com o que a loja do Vestiário vendeu. Os ovos de ouro seguem as regras de sempre.
