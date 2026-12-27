# Pátio: Quadra de futebol e bola

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). Entrar e sair pela porta segue [houses.md](houses.md).

Código: regras puras da bola, das medidas e do gol em `lib/pigchicken/football.ts`; estado, placar e rede em `lib/pigchicken/football-store.ts` (mensagem `share`, chave `fb`); quadro do Pátio em `components/pigchicken/football-play.ts`; bola, números e barra de vida em `components/pigchicken/draw/football.ts` (WebGL, com o mesmo desenho em 2D no modo Clássico); a parte parada da quadra em `components/pigchicken/court-art.tsx`; Editar em `components/pigchicken/football-fields.tsx`. Teste: `tests/pigchicken-ball.cases.cjs`.

Vale em todos os modos do Pátio (offline, tela dividida e online).

## Quadra de futebol (`court`, 27/12, v2.41.0)

- Grupo **Futebol** da paleta, 1900 × 640, redimensiona livre (mínimo 1100 × 480). Solta da paleta, cai no chão.
- Tem grade atrás, em cima, dos lados e na frente. Enquanto um jogador desta tela está dentro, a grade da frente some, menos o portão.
- **Portão:** funciona como a porta de uma casa. **Usar** parado nele entra e sai, e não há outra saída. Dentro, dá para andar no chão, nas paredes e no teto; a troca de lado para fora não existe.
- **É vista dos dois lados.** Diferente de uma casa, quem está dentro continua vendo o Pátio e continua visto de fora. Para golpes, tiros e colisão ela é um cômodo fechado: o que é disparado dentro não sai, e o de fora não entra.
- **Editar:** Lugar do portão (20 a 80% da largura, padrão 28) e Vida do placar (20 a 2000, padrão 200).

## Bola de futebol (`ball`)

- Grupo **Futebol** da paleta. Pode ficar em qualquer lugar do Pátio, dentro de uma casa ou na quadra; não muda de cômodo.
- **Encostar** nela a empurra um pouco para o lado do movimento.
- **Bater** (bicada, golpe, arma, projétil ou nota que causa dano) a manda na direção do golpe, com velocidade de 420 a 1700 px/s conforme o empurrão e o dano. A Corrente-gancho não a puxa.
- **Ângulo para baixo:** no chão, ela quica na hora e sobe; no ar, desce, bate no chão e sobe.
- Quica no chão, nas paredes, no teto da quadra e nas plataformas, perde força a cada quique e, rolando, para sozinha.
- O layout guarda só onde ela começa. No Modo editor ela volta para esse lugar.

## Gols e placar

- Há uma trave em cada ponta. É gol quando a bola cruza a linha vindo do campo, abaixo do travessão, em qualquer altura. A bola que entra na trave da direita soma no número da esquerda, e o contrário. Cada número vai até 99.
- Depois do gol a bola fica 1,2 s na rede e rola de volta para o campo. Só conta outra vez depois de sair. A que cai em cima da rede desce para o campo e não conta.
- O **placar** fica no centro, no alto da quadra. Ele recebe os mesmos golpes que a bola. A barra de vida só aparece por alguns segundos depois de cada golpe.
- Vida em zero: o placar volta para 0 × 0 e a vida enche. Os gols não mudam a vida.
- O placar não é salvo: abrir o Pátio de novo começa em 0 × 0.

## Online

O dono do lobby decide onde estão as bolas, os gols e a vida do placar, e avisa os outros cerca de 10 vezes por segundo. Quem toca ou bate na bola a vê sair na hora no próprio aparelho, e o dono recebe o movimento e o dano. São enviadas até 16 bolas e 16 placares.
