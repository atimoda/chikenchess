# Desenho em WebGL e o Laboratório de desenho

## No jogo (`components/pigchicken/draw/gl/`)

- `batch.ts` (`GlStage`): recebe imagens, elipses, retângulos, traços curvos e brilhos e desenha tudo em poucas chamadas. As imagens pequenas ficam juntas num atlas.
- `figures.ts`: pessoas e zumbis (`glHuman`, `glZombie`, `glPerson`), aliens comuns, manchas, poças, corpos, sangue e penas.
- `layer.ts` (`glLayer(ctx)`): desenha num canvas fora da página e cola cada lote no canvas 2D na sua vez, só no retângulo usado. Assim a ordem, a tela dividida, a luneta e a transparência continuam valendo. Antes de um desenho 2D que pode ficar por cima, chame `layer.under(x, y, w, h)`; no fim, `layer.paint()`. Cada colagem custa caro no celular: só cole quando algo 2D for mesmo ficar por cima.
- **Sem colagem (`DirectView`, em `layer.ts`):** com uma vista só na tela, sem luneta nem fantasma da lousa armado, o último lote do mundo aparece no próprio canvas do WebGL, posto na página entre o canvas do Pátio e um segundo canvas 2D. `drawWorld` devolve o canvas em que o resto do quadro (balas, notas, mira, inventário) deve continuar: use esse, não o de antes. Nos outros casos vale a colagem. Um quadro só tem um WebGL à mostra; depois dele, outro `glLayer` devolve `null`.
- `rigs.ts` (`RigPainter`) e `components/pigchicken/rig-layer.tsx`: os bonecos do Pátio (jogadores, bots, NPCs, pintinhos, jogadores online) num canvas acima dos SVG deles. O `lib/chicken/engine.ts` continua movendo o SVG, que fica escondido e serve para medidas e para pegar o boneco com o ponteiro. Cada peça fixa (cabeça, asa, casaco, mão, item) vira imagem uma vez, com a chave no próprio desenho; as que faltam são pintadas juntas, várias por folha e uma folha por vez, porque cada imagem separada custa um documento SVG e num celular a cena levava muitos segundos para ficar pronta; por quadro só se leem posições, com `afterGameFrame` (`lib/game-frame.ts`), depois que todos se moveram.
- **Boneco que volta ao SVG:** imagens ainda sendo preparadas, raio-X ou outro filtro, grupo meio transparente (entrada em portal, fantasma da lousa, comida acabando), tela dividida, sem WebGL. Peça nova no desenho do boneco funciona sem mudança se for `<g>`, `circle`, `ellipse`, `rect` ou `path` com `transform`, `opacity` e `display`. Não use `<animate>`: ele custa em todo quadro, mesmo escondido.
- **Reserva:** sem WebGL 2, com WebGL feito pelo processador ou com o contexto perdido, `glLayer` devolve `null` e o desenho 2D assume. Por isso as duas versões existem: uma mudança de aparência em uma vai também na outra, e `compare.cjs` confere. A escolha da pessoa fica em `lib/drawing-mode.ts` (Modo de desenho, nas Preferências, em Ajustes e em Camadas); `?webgl=0` ou `?webgl=1` no endereço vale só naquela visita.
- **Continuam em 2D:** zumbi em raio-X ou eletrocutado, aliens do Templo e do catálogo, mortos-vivos, itens, interface.
- **Algo novo:** prepare a imagem uma vez num canvas pequeno e desenhe com `gl.image`; evite `ctx.filter` e `shadowBlur` a cada quadro.

# Laboratório de desenho

Página única que desenha as mesmas situações do Pátio com as duas tecnologias, uma de cada vez, para decidir o que vale migrar para WebGL. Fica em `scripts/render-lab/`, fora do jogo: nada dele entra no build do site.

- Gerar: `node scripts/render-lab/build.mjs [saida.html]` (padrão `.artifacts/render-lab.html`). É um arquivo só; abra no Chrome.
- Conferir que as duas mostram a mesma imagem: `node scripts/render-lab/compare.cjs <pagina.html> <pasta> [cenas] [webgl|tuned|game|planes|back] [desktop|phone]`. Rode também com `phone` (nitidez 2×): erro de escala não aparece em 1×.

## O que é cada lado

- **Como é hoje:** usa o próprio código do jogo. Zumbis, aliens, sangue e penas pelos arquivos de `components/pigchicken/draw/` em Canvas 2D; chuva em cinco canvas; a rua em HTML/SVG, a partir de `dortmundLayout()`.
- **Hoje, ajustado:** o mesmo, sem dois desperdícios: o clarão do golpe sem `ctx.filter` (`light` em `drawZombie`; é o desenho 2D de reserva do jogo, e "Como é hoje" mantém o filtro antigo para comparação) e a rua esticada enquanto o zoom se move, como o jogo faz desde a v2.40.1 (`holdLayer`), em vez de repintada a cada passo. Só aparece nas cenas em que muda algo.
- **Jogo agora:** o próprio `drawWorld` do jogo (`world.ts`), com o WebGL à mostra entre dois canvas 2D, ou colado quando a ordem pede.
- **Bonecos (`dolls.ts`):** os bonecos do jogo andando sozinhos. "Como é hoje" mostra o SVG; "WebGL" usa o mesmo pintor do jogo, e a medição espera todos ficarem prontos.
- **WebGL por camada (só na chuva):** cada plano continua no seu canvas, entre as camadas do cenário, e recebe a chuva desenhada em WebGL (`gl/weather.ts`). É como ela entraria no jogo hoje; o jogo ainda usa o 2D, à espera desta medição.
- **Fundo em WebGL (só nas ruas):** céu, montanhas, prédios e mata num canvas WebGL atrás de tudo; casas, postes e chão continuam em HTML. É o primeiro passo possível do cenário no jogo, com bem menos memória que a rua inteira.
- **WebGL:** um canvas só, com as mesmas imagens, poses e cores (`gl/batch.ts` e `gl/figures.ts`). A rua vira imagens pintadas uma vez a partir do mesmo HTML (`street.tsx`).

A simulação (`scenes.ts`) tem sorteio fixo e é a mesma nos dois lados.

## Como ler

- **Quadros/s** e **5% piores:** o que se vê na tela.
- **Cálculo** e **desenho:** tempo de JavaScript por quadro. Não inclui o trabalho da placa de vídeo nem o do navegador ao compor HTML e canvas, que só aparecem nos quadros/s.
- **Limite:** a maior carga que ainda segura 54 quadros/s ou mais. É a melhor comparação quando os dois lados já estão em 60.
- As medições vão em ida e volta (do primeiro lado ao último e de novo ao primeiro), para o aquecimento do aparelho pesar igual.

Números de navegador sem placa de vídeo (contêiner, CI) não servem para decidir.

## Limites conhecidos

- O laboratório usa 24 pessoas diferentes na horda. O jogo pode ter mais; o cache de `human-figure.ts` guarda 400 imagens.
- As nuvens ficam paradas nos dois lados e o fundo da rua é pintado em 1×; ao aproximar, a rua em WebGL perde nitidez.
- A rua em WebGL ocupa memória de vídeo (o total sai no fim do resultado).
- O Safari pode recusar transformar a rua em imagens; a página avisa.
- Som, física, controles e interface do jogo não entram na conta.
