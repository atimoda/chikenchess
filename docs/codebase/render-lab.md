# Laboratório de desenho

Página única que desenha as mesmas situações do Pátio com as duas tecnologias, uma de cada vez, para decidir o que vale migrar para WebGL. Fica em `scripts/render-lab/`, fora do jogo: nada dela entra no build do site.

- Gerar: `node scripts/render-lab/build.mjs [saida.html]` (padrão `.artifacts/render-lab.html`). É um arquivo só; abra no Chrome.
- Conferir que as duas mostram a mesma imagem: `node scripts/render-lab/compare.cjs <pagina.html> <pasta> [cenas] [webgl|tuned]`.

## O que é cada lado

- **Como é hoje:** usa o próprio código do jogo. Zumbis, aliens, sangue e penas pelos arquivos de `components/pigchicken/draw/` em Canvas 2D; chuva em cinco canvas; a rua em HTML/SVG, a partir de `dortmundLayout()`.
- **Hoje, ajustado:** o mesmo, sem dois desperdícios: o clarão do golpe sem `ctx.filter` (`light` em `drawZombie`; é como o jogo já desenha, e "Como é hoje" mantém o filtro antigo para comparação) e a rua esticada enquanto o zoom se move, em vez de repintada a cada passo. Só aparece nas cenas em que muda algo.
- **WebGL:** um canvas só (`gl.ts`), com as mesmas imagens, poses e cores (`gl-draw.ts`). A rua vira imagens pintadas uma vez a partir do mesmo HTML (`street.tsx`).

A simulação (`scenes.ts`) tem sorteio fixo e é a mesma nos dois lados.

## Como ler

- **Quadros/s** e **5% piores:** o que se vê na tela.
- **Cálculo** e **desenho:** tempo de JavaScript por quadro. Não inclui o trabalho da placa de vídeo nem o do navegador ao compor HTML e canvas, que só aparecem nos quadros/s.
- **Limite:** a maior carga que ainda segura 54 quadros/s ou mais. É a melhor comparação quando os dois lados já estão em 60.
- As medições vão em ida e volta (hoje, ajustado, WebGL, WebGL, ajustado, hoje), para o aquecimento do aparelho pesar igual.

Números de navegador sem placa de vídeo (contêiner, CI) não servem para decidir.

## Limites conhecidos

- O laboratório usa 24 pessoas diferentes na horda. O jogo pode ter mais, e o cache de `human-figure.ts` guarda 160 imagens.
- As nuvens ficam paradas nos dois lados e o fundo da rua é pintado em 1×; ao aproximar, a rua em WebGL perde nitidez.
- A rua em WebGL ocupa memória de vídeo (o total sai no fim do resultado).
- O Safari pode recusar transformar a rua em imagens; a página avisa.
- Som, física, controles e interface do jogo não entram na conta.
