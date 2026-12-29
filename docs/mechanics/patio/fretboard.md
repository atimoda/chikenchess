# Pátio: Braço do violão

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). A fase que usa isto está em [campaign-playgrounds.md](campaign-playgrounds.md).

Código: notas, medidas, estado, rachaduras e pose das peças em `lib/pigchicken/fretboard.ts` (puro); o jogo de cada violão e a rede em `lib/pigchicken/fretboard-store.ts` (mensagem `share`, chave `gt`); quadro do Pátio em `components/pigchicken/fretboard-play.ts`; braço, cordas, notas, brilho e botão em `components/pigchicken/draw/fretboard.ts` (WebGL, com o mesmo desenho em 2D no modo Clássico); o corpo parado em `components/pigchicken/fretboard-art.tsx`; Editar em `components/pigchicken/fretboard-fields.tsx`. Teste: `tests/pigchicken-fretboard.cases.cjs`.

Vale em todos os modos do Pátio (offline, tela dividida e online).

## A peça (`fretboard`, 28/12, v2.42.0)

- Grupo **Cenário** da paleta, 520 × 1096, tamanho fixo, no plano do jogo. Solta da paleta, cai no chão.
- O braço tem 15 casas. No padrão, mostra as 51 notas de Fá maior da corda solta à casa 13. Cada nota mostra o seu grau (1 a 7) e tem a cor do bloco: branco (0 e 1), azul (2 e 3), verde (5 e 6), laranja (7 e 8), vermelho (9 a 11) e roxo (12 e 13).
- **Editar** (`FretboardParams`), com o jogo do Rio como padrão:
  - **Rodadas:** 1 a 7, ou até o número de graus da escala (padrão 7).
  - **Erros até quebrar:** 1 a 30, ou 0 para nunca quebrar (padrão 10). **Erros somam:** no jogo inteiro (padrão) ou em cada rodada; nesse caso as rachaduras fecham quando a rodada seguinte começa.
  - **Notas:** Tom (padrão Fá), Escala (as nove do Pátio, padrão Maior), Última casa com notas (5 a 13, padrão 13) e o que está Escrito nelas: Grau (padrão), Nome da nota ou Nada.
  - **Ajuda:** Apresentar as notas antes (ligado), com o tempo entre elas (0,05 a 0,6 s, padrão 0,13); Brilho nas notas a achar (ligado) e, com ele, Brilho a cada acerto (ligado, 29/12, v2.42.1); Repetir a nota a cada 1 a 30 s, ou 0 para nunca (padrão 7).
  - **Ao completar uma rodada:** Tocar as notas em sequência (ligado), com o tempo entre elas (0,1 a 1 s, padrão 0,28), e um [evento](win-event.md) próprio (padrão: nenhum).
  - **Ao vencer:** o [evento](win-event.md) da vitória (padrão: fogos e uma Chave).
- No Modo editor o jogo para e o braço mostra todas as notas.

## O jogo

1. **Espera:** sem ninguém perto, o braço fica sem notas.
2. **Apresentação:** quando alguém chega, as notas aparecem tocadas uma a uma, um bloco por vez, da sexta corda à primeira, com uma pausa entre blocos.
3. **Rodada:** uma nota toca e fica acesa. Um brilho corre duas vezes pela borda das outras notas do mesmo grau, em qualquer oitava. O jogador toca todas. Cada rodada é um grau diferente, em ordem sorteada.
   - **Certa:** soa e fica acesa, e o brilho corre de novo nas que ainda faltam. Se ele ainda estava correndo, continua do mesmo ponto. Tocada de novo, soa de novo e continua acesa.
   - **Errada:** soa, o braço treme e mais uma rachadura abre. O brilho volta a correr.
   - Sete segundos sem ninguém tocar: a nota da rodada soa de novo, com o brilho.
   - Com todas acesas, elas tocam uma a uma, da mais grave à mais aguda, cada uma com um anel que se abre. Depois apagam e começa a rodada seguinte. O aro da boca do violão acende um pedaço por rodada vencida.
4. **Quebra:** os erros contam no jogo inteiro. No último, o braço cai em dez pedaços e o jogo acaba. Depois de 1,5 s aparece **Tentar de novo**, que encaixa as peças e recomeça da primeira rodada, sem a apresentação.
5. **Vitória:** toca um arpejo do acorde do tom. Logo depois saem os fogos, e uma **Chave** comum ([chests.md](chests.md)) pula da boca do violão para cima e para a direita, caindo fora do braço. Perto do fim do Pátio ela vai para a esquerda. As notas ficam livres para tocar, sem certo nem errado. **Jogar de novo** começa outro jogo, que dá outra Chave.

Seis segundos sem ninguém perto fazem o jogo voltar à espera. Um jogo vencido continua vencido até alguém apertar Jogar de novo ou o Pátio fechar. Nada disso é salvo.

## Tocar as notas

- **Mouse e toque:** clicar na nota. Um clique no braço, mesmo entre duas notas, não atira nem anda.
- **Teclado e controle:** os trastes são degraus. Em cima deles, **Usar** toca a nota na altura do peito, marcada com um aro azul. Embaixo, junto da boca do violão, **Usar** aperta o botão. Um item, Baú ou assento ao alcance tem prioridade.
- Com o braço em pedaços não há trastes.
- **Câmera:** perto do violão, com o jogo em andamento, a vista abre até mostrar o braço inteiro.
- O som é o do violão de náilon gravado, no volume de Notas.

## Online

O dono do lobby decide a rodada, os erros e a vitória, e conta o que mudou e as notas tocadas aos outros. Quem toca ouve a própria nota na hora. Todos jogam o mesmo braço, e os erros de todos somam. Os fogos aparecem para todos. A Chave cai uma vez só, para quem a pegar.
