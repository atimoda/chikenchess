# Plaquinhas de Usar

Os avisos do Pátio que mostram a tecla de Usar (“E · Entrar”, “E: pegar”, a tecla sobre um NPC) também são botões (29/12/2026, v2.43.0; `lib/pigchicken/use-tags.ts`, `onTagDown` em `components/pigchicken/parquinho.tsx`, `setPlate` em `lib/chicken/engine.ts`).

- **Gatilho:** o botão esquerdo do mouse ou um dedo na plaquinha. O mouse precisa estar nela (margem de 4 px); o dedo tem uma área de pelo menos 44 × 44 px em volta do centro. Entre duas próximas, vale a que contém o ponto; senão, a mais perto. Com o mouse em cima, o cursor vira a mão e a mira some.
- **Efeito:** é o Usar do jogador para quem a plaquinha aparece, com as mesmas prioridades da tecla. Fica apertado enquanto o botão ou o dedo não solta, e por pelo menos dois quadros. O clique não atira, não bica, não anda e não levanta o boneco.
- **Onde:** portas das casas (entrar e sair), Jukebox e Vitrola, NPCs (a tecla e o nome embaixo dela), itens, Piks e Gaiolas no chão, Baús, instrumentos fixos, Balanço, Star Flyer, Roda-gigante e Montanha-russa, Trator, Mesa de xadrez, Partida (botões e placas de time), Ativador de grid, bombas do Campo minado, Braço do violão e Jogos musicais. Nos Jogos musicais com dois alvos, a segunda plaquinha é a de Golpe, e o clique nela é Golpe.
- **Quando não age:** os avisos do que falta (“precisa de chave”), que não são de Usar; com a Roda do inventário aberta, a tecla da câmera apertada ou uma sessão de fantasma; sobre painéis e sobre o que o Modo editor seleciona.
- **Plaquinha sobre um alvo:** uma nota do Braço do violão ou um alvo de um Jogo musical que está sob o ponto do clique (ou do dedo) vem antes da plaquinha, que pode estar desenhada por cima do vizinho de quem ela aciona (v2.45.1; `over` em `fretboard-play.ts` e `lesson-play.ts`).
- **Vários jogadores:** cada plaquinha age pelo jogador dela, mesmo que ele use só teclado ou gamepad. Na tela dividida, o ponto é lido pela câmera da vista em que está. Só há plaquinhas dos jogadores deste navegador.
- **Escopo:** todos os Pátios, locais e online. O globo não tem essas plaquinhas: o portal já tem o próprio botão.

Uma plaquinha nova precisa dizer onde foi desenhada: `addTextTag` (texto no canvas) ou `addUseTag` (qualquer caixa, em unidades do mundo), a cada quadro.
