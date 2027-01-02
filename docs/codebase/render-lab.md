# Desenho em WebGL e o Laboratório de desenho

## No jogo (`components/pigchicken/draw/gl/`)

- `batch.ts` (`GlStage`): recebe imagens, elipses, retângulos, traços curvos e brilhos e desenha tudo em poucas chamadas. As imagens pequenas ficam juntas num atlas.
- `figures.ts`: pessoas e zumbis (`glHuman`, `glZombie`, `glPerson`), aliens comuns, manchas, poças, corpos, sangue e penas.
- `layer.ts` (`glLayer(ctx)`): desenha num canvas fora da página e cola cada lote no canvas 2D na sua vez, só no retângulo usado. Assim a ordem, a tela dividida, a luneta e a transparência continuam valendo. Antes de um desenho 2D que pode ficar por cima, chame `layer.under(x, y, w, h)`; no fim, `layer.paint()`. Cada colagem custa caro no celular: só cole quando algo 2D for mesmo ficar por cima.
- **Sem colagem (`DirectView`, em `layer.ts`):** com uma vista só na tela, sem luneta nem fantasma da lousa armado, o último lote do mundo aparece no próprio canvas do WebGL, posto na página entre o canvas do Pátio e um segundo canvas 2D. `drawWorld` devolve o canvas em que o resto do quadro (balas, notas, mira, inventário) deve continuar: use esse, não o de antes. Nos outros casos vale a colagem. Com a frente de um Domo fechado à vista, a mira e a interface vão para um canvas próprio acima dela (`aimCanvas` em `parquinho.tsx`; `aim` em `split-view.tsx`), que some quando não há Domo na vista. Um quadro só tem um WebGL à mostra; depois dele, outro `glLayer` devolve `null`. Depois de `layer.finish()` em `drawWorld`, nada pode abrir a camada de novo: o lote novo apagaria da tela o que já está nela (foi o que fez o jogo piscar com as Baquetas; teste em `tests/pigchicken-rendering.cases.cjs`).
- `rigs.ts` (`RigPainter`) e `components/pigchicken/rig-layer.tsx`: os bonecos do Pátio (jogadores, bots, NPCs, pintinhos, jogadores online) num canvas acima dos SVG deles. O `lib/chicken/engine.ts` continua movendo o SVG, que fica escondido e serve para medidas e para pegar o boneco com o ponteiro. Cada peça fixa (cabeça, asa, casaco, mão, item) vira imagem uma vez, com a chave no próprio desenho; as que faltam são pintadas juntas, várias por folha e uma folha por vez, porque cada imagem separada custa um documento SVG e num celular a cena levava muitos segundos para ficar pronta; por quadro só se leem posições, com `afterGameFrame` (`lib/game-frame.ts`), depois que todos se moveram.
- **Boneco que volta ao SVG:** imagens ainda sendo preparadas, raio-X ou outro filtro, grupo meio transparente (entrada em portal, fantasma da lousa, comida acabando), tela dividida, sem WebGL. Peça nova no desenho do boneco funciona sem mudança se for `<g>`, `circle`, `ellipse`, `rect` ou `path` com `transform`, `opacity` e `display`. Não use `<animate>`: ele custa em todo quadro, mesmo escondido.
- **Reserva:** sem WebGL 2, com WebGL feito pelo processador ou com o contexto perdido, `glLayer` devolve `null` e o desenho 2D assume. Por isso as duas versões existem: uma mudança de aparência em uma vai também na outra, e `compare.cjs` confere. A escolha da pessoa fica em `lib/drawing-mode.ts` (Modo de desenho, nas Preferências, em Ajustes e em Camadas); `?webgl=0` ou `?webgl=1` no endereço vale só naquela visita.
- **Cenário (`scenery.ts`, `components/pigchicken/scenery-layer.tsx`):** canvas logo abaixo do mundo da página. O HTML/SVG continua sendo a fonte da posição e do desenho: cada peça perto da câmera vira imagem (`page-image.ts`, um SVG com `foreignObject`, com as regras de CSS, fontes e variáveis que ela usa), cortada em ladrilhos de até 512 px, e o HTML dela fica escondido (`data-gl`). Céu e chão repetem um pedaço só (`data-scenery-period`). A borda esquerda do primeiro ladrilho copia o fim do pedaço, para não aparecer emenda.
  - *Ordem:* a página fica por cima do canvas. Por isso, peça que ainda está em HTML segura em HTML tudo o que passa na frente dela.
  - *O que balança (`scenery-motion.ts`):* árvores, pétalas, pedras e faixas das ilhas, pás do moinho, Galo dos ventos e lanternas são cortadas onde dobram e o movimento é refeito com os mesmos números do CSS. Animação nova numa arte de cenário precisa entrar em `MOVERS` (com a conta dela) ou em `RESTLESS_PARTS` (fica em HTML); um teste cobra isso.
  - *O que se desenha sozinho:* chuva entre as camadas, neve, gaivotas, aurora e fios que entortam com a câmera se registram com `drawsItself(el, …)` e são desenhados na vez deles.
  - *Mudanças:* um `MutationObserver` percebe peça alterada; ela volta ao HTML até 0,35 s depois da última mudança. Mudança só de luz (hora do dia) usa as imagens antigas enquanto as novas chegam. Peça que muda mais de 5 vezes em 1,5 s fica em HTML.
  - *Memória:* até 112 MB de imagens; o que faz tempo que não aparece sai primeiro. No zoom, a imagem anterior serve até a nítida ficar pronta.
  - *Tudo em HTML:* Modo editor, tela dividida, modo Clássico, navegador que não deixa ler a imagem da página ou WebGL perdido. O que fica por cima de tudo (interior das casas, luz ao redor) leva `data-scenery-over`.
- **Portais (`portals.ts`, `portal-shader.ts`):** cada estilo é um cálculo por ponto, escrito uma vez em `../portal-shade.ts`. `node scripts/portal-shader.mjs` converte esse arquivo no shader (`portal-shader.ts`, não editar à mão; um teste cobra) e `../portal-paint.ts` usa o mesmo código em 2D quando não há WebGL. Um canvas WebGL só, fora da página, copiado para o canvas de cada portal à vista. Entre as marcas, `portal-shade.ts` só aceita números, `const`/`let`, `if`, `?:` e funções. Os raios ficam em `../portal-bolts.ts`.
- **Continuam em 2D:** zumbi em raio-X ou eletrocutado, aliens do Templo e do catálogo, mortos-vivos, itens, interface.
- **Algo novo:** prepare a imagem uma vez num canvas pequeno e desenhe com `gl.image`; evite `ctx.filter` e `shadowBlur` a cada quadro.
- **Um desenho para os dois modos (`components/pigchicken/draw/brush.ts`):** `Brush` recebe o canvas e a camada (`glLayer`, ou `null`) e desenha igual em WebGL e em 2D: `stamp` (peça com detalhe, pintada uma vez por tamanho), `film` (canvas pequeno repintado algumas vezes por segundo, como o Pig da Fábrica), `line`, `rect`, `oval` e `glow`. Com ele não há segunda versão para manter. Quem desenha atrás de todos devolve a camada sem colar, e `drawWorld` continua nela (`begun`): assim a tela inteira segue num lote só.

# Laboratório de desenho

Página única que desenha as mesmas situações do Pátio com as duas tecnologias, uma de cada vez, para decidir o que vale migrar para WebGL. Fica em `scripts/render-lab/`, fora do jogo: nada dele entra no build do site.

- Gerar: `node scripts/render-lab/build.mjs [saida.html]` (padrão `.artifacts/render-lab.html`). É um arquivo só; abra no Chrome.
- Conferir que as duas mostram a mesma imagem: `node scripts/render-lab/compare.cjs <pagina.html> <pasta> [cenas] [webgl|tuned|game|planes|back] [desktop|phone]`. Rode também com `phone` (nitidez 2×): erro de escala não aparece em 1×.

## O que é cada lado

- **Como é hoje:** usa o próprio código do jogo. Zumbis, aliens, sangue e penas pelos arquivos de `components/pigchicken/draw/` em Canvas 2D; chuva em cinco canvas; a rua em HTML/SVG, a partir de `dortmundLayout()`.
- **Hoje, ajustado:** o mesmo, sem dois desperdícios: o clarão do golpe sem `ctx.filter` (`light` em `drawZombie`; é o desenho 2D de reserva do jogo, e "Como é hoje" mantém o filtro antigo para comparação) e a rua esticada enquanto o zoom se move, como o jogo faz desde a v2.40.1 (`holdLayer`), em vez de repintada a cada passo. Só aparece nas cenas em que muda algo.
- **Jogo agora:** o próprio `drawWorld` do jogo (`world.ts`), com o WebGL à mostra entre dois canvas 2D, ou colado quando a ordem pede.
- **Bonecos (`dolls.ts`):** os bonecos do jogo andando sozinhos. "Como é hoje" mostra o SVG; "WebGL" usa o mesmo pintor do jogo, e a medição espera todos ficarem prontos.
- **WebGL por camada (só na chuva):** cada plano continua no seu canvas, entre as camadas do cenário, e recebe a chuva desenhada em WebGL (`gl/weather.ts`). O jogo não usa este modo: no celular ele ficou bem mais lento que o 2D. No jogo a chuva vai junto com o cenário, no mesmo canvas.
- **Fundo em WebGL (só nas ruas):** céu, montanhas, prédios e mata num canvas WebGL atrás de tudo; casas, postes e chão continuam em HTML. Era a alternativa com menos memória; o jogo adotou o cenário inteiro.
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
