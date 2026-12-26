# Cutscenes da campanha

Desde 25/12 (v2.40.0). Histórias curtas que abrem as fases, contadas só por figuras, movimento, música e ruídos: nenhum narrador, legenda ou balão na tela. O que se lê está escrito no cenário (o letreiro, a placa da estrada, o cartaz da ópera).

## Tocador

- Ocupa a tela inteira, em 16:9, com faixas pretas quando sobra espaço (`components/cutscene/cutscene-player.tsx`). Fica por cima de tudo, até dos avisos do jogo.
- O relógio do áudio marca o passo da imagem, descontado o atraso da saída de som do aparelho. Fora da aba, som e imagem seguem juntos.
- **Aparelho lento:** depois de 24 quadros seguidos com média acima de 21 ms, a tela de desenho encolhe um quarto (até metade do tamanho). Se isso não acelerar nada, o limite não é o desenho (uma tela de 30 quadros por segundo): ela volta ao tamanho e só tenta de novo 8 s depois. A história nunca atrasa. Enquanto ela passa, o ajuste automático de qualidade do jogo não julga nada (`restQualityMonitor`), e o jogo que vem depois tem os mesmos 10 s de folga de uma página recém-aberta.
- **Pausar:** o botão ao lado do Pular cena, Backspace ou o X do controle. O relógio do som para, e a imagem com ele; um botão de tocar aparece no meio. Os mesmos três continuam de onde parou. O atalho vale com o foco em qualquer lugar (a cutscene fica com o teclado enquanto passa) e um aperto conta uma vez só; apertado enquanto a arte carrega, a história espera no primeiro quadro.
- **Voltar 5 s:** a seta para a esquerda, ou dois cliques ou toques seguidos (350 ms) nos 20% da esquerda da janela. Vale tocando e pausada (aí só o quadro muda), e cada repetição volta mais 5 s. É um atalho oculto, a pedido: nada na tela, no título dos botões nem no changelog fala dele.
- **Pular:** o botão Pular cena, sempre à vista no canto de baixo, Esc ou o Start do controle. Em tela cheia, o primeiro Esc do teclado só sai dela, como em qualquer página; o B do controle pula mesmo assim.
- **Tela cheia:** o botão fica no canto superior direito, no mesmo lugar e tamanho do cabeçalho do Pátio, também enquanto a arte carrega.
- Aberta direto pelo endereço, sem nenhum clique antes, o navegador não deixa sair som: aparece um botão de tocar no meio, junto do Pular cena.
- No fim, ou se a arte não carregar, a cutscene termina sozinha. Se só o som não vier, ela passa muda.
- **Volume:** o volume geral e o mudo do jogo. A chuva e os outros efeitos do Pátio sobre o áudio não valem para ela.

## Da cutscene para o jogo

- No fim, ou ao pular, o último quadro continua na tela e se mexendo enquanto o playground abre por trás; não há tela preta (`lib/cutscene/curtain.ts`, fora do React, que troca de página nesse meio-tempo).
- Nos últimos segundos a imagem cresce das faixas para a janela inteira. Quando a galinha está de pé no ponto de partida, a câmera estável e os quadros regulares, o quadro desliza até a câmera do jogo e se dissolve nela (`components/cutscene/curtain-call.tsx`).
- Quem já se mexe não espera: a passagem fica mais rápida. Se o playground não abrir em 15 s, a imagem sai assim mesmo.
- **Pintinhos:** os quatro que nascem no fim da história são o bando daquela visita, com o mesmo estilo e no mesmo lugar ([pintinhos](chicken/chicks.md)).
- **Som:** a última valsa ainda soa por 6 s sob o começo do jogo; 1,5 s se você já saiu andando. Pulando, o som some em 0,25 s.

## “A entrega” (Dortmund 1966)

112,5 s, nove cenas. O roteiro e a história ficam no documento de lore do projeto.

1. **As janelas:** noite de chuva na casa do serviço de aluguel de galinhas. O nome no neon segue o idioma do jogo na hora em que a cutscene carrega: Disque-Frango (pt), Rent-a-Cluck (en), Tele Gallina (es), Allô Cocotte (fr), Курица на час (ru), レンタコッコ (ja), 咯咯到家 (zh) e डायल-ए-मुर्गी (hi); as letras são traços próprios em `lib/cutscene/delivery/names.ts`, sem depender das fontes do aparelho. O neon acende por partes (a galinha, o nome, o relógio). A lousa cobra por tempo (3, 12 e 20 marcos), e cada ninho tem um disco: galinha no verde para quem está, relógio no vermelho para quem está alugada. Pig inveja a comida de Chi, Chi inveja a liberdade de Ken na chuva, Ken inveja a cama de Pig sob a coberta vermelha.
2. **A carona:** o disco de Chi vira para o vermelho, Chi é a última a subir na carreta, Ken entra escondido atrás da cabine e Pig corre alguns passos atrás do trator.
3. **A placa:** o farol acende a placa amarela “Dortmund” na estrada, com o corvo em cima e a cidade no horizonte.
4. **Entre as ripas:** a cidade acesa e vazia, um bonde parado com as portas abertas e, depois, as costas de gente em roupa de gala que não se mexe. O regente vira o rosto; no fim, todas as cabeças acompanham o trator.
5. **A campainha:** contada por sombras na parede. O dono é mordido, a galinha foge, o chapéu voa.
6. **A pistola:** cai no chão, Chi vê do meio das ripas, estica o pescoço duas vezes e a pega antes de os zumbis chegarem.
7. **Os olhos:** os postes voltam a acender e mostram quem vem. Pelo vidro embaçado da cabine, Chi e Ken se encaram e se entendem.
8. **O galope:** Ken dirige sem alcançar os pedais, o trator leva postes, chapéus e a coluna de cartazes: um deles, o do *Rosenkavalier* da estreia da Ópera, gruda no vidro da cabine e Ken não vê mais nada. O risco dos pneus na praça desenha uma clave de sol sobre os trilhos do bonde.
9. **O jogo começa:** a batida contra o poste, a galinha em contraluz com a pistola, os passageiros que descem por cima dela, os quatro ovos que rolam pela rampa e viram pintinhos. O quadro final é o do jogo.

- **Página:** `/cutscene` mostra um botão de tocar (o navegador só libera som depois de um clique) e volta a ele no fim. Serve para rever.
- **Antes da fase:** passa toda vez que a fase abre. Pelo botão Playground do popup, por cima do globo; por link ou recarregando, antes de o Pátio montar; de dentro de outro Pátio (painel Playgrounds, portal), por cima dele, que fica sem som até ela acabar (`lib/cutscene/phases.ts`, `components/cutscene/phase-opening.tsx`). A tela só fica preta enquanto a arte carrega.
- **Música:** a valsa de Dortmund (156 por minuto; cada corte cai num compasso), tocada por uma orquestra feita com os instrumentos gravados do jogo: na rua, dentro do rádio, assobiada pelo dono, em galope com o trator, em pedaços depois da batida e inteira no fim.
- **Ruídos e vozes:** tudo o que se mexe soa no quadro em que se mexe e do lado da tela em que está. As galinhas usam as vozes gravadas do jogo; ninguém fala.

## Código

- `lib/cutscene/timeline.ts`: palco de 1600 × 900, cenas, cortes e curvas de movimento. Cada cena é função pura do próprio tempo: qualquer instante pode ser desenhado sozinho. `picture.ts` põe o palco na janela.
- `lib/cutscene/drawing.ts` (SVG lido uma vez e pintado em qualquer pose, com a luz e o contorno da noite) e `stagecraft.ts` (cenário pintado uma vez, câmera com profundidade, postes, chuva, poças, fumaça, sombras).
- `lib/cutscene/apart.ts`: as telas de rascunho para o que é pintado à parte (um boneco iluminado como uma peça só, a rua fora de foco). A placa de vídeo lê e devolve a tela inteira a cada troca de uma para outra, então cada rascunho tem só o tamanho do que vai nele. `stamp` guarda a pose de quem é pequeno e está longe por alguns quadros: no reflexo do vidro cada zumbi muda de pose 15 vezes por segundo, em rodízio. O fora de foco é pintado pequeno e ampliado por `grown`, de dobro em dobro com o alisamento simples: o alisamento fino do navegador (`imageSmoothingQuality = 'high'`) custava de 30 a 60 ms por ampliação num Mac M1, e uma tela desenhada nela mesma é copiada inteira a cada vez (por isso o borrão de velocidade, `smear`, também é feito à parte e pequeno).
- `lib/cutscene/cast/`: os bonecos, com pose nova a cada quadro a partir dos desenhos do jogo: `chi.ts`, `ken.ts`, `pig.ts`, `chick.ts`, `people.ts` (os donos e o público, dos humanoides; `behind.ts` é o lado das costas) e `rig.ts` (o que eles dividem). O trator é o do Pátio (`components/pigchicken/draw/tractor.ts`).
- `lib/cutscene/delivery/`: “A entrega”. `beats.ts` diz quando cada coisa acontece, para a imagem, o som e os testes; um arquivo por lugar (`house`, `town`, `city`, `doorway`, `cab`, `square`, `street`), o cartaz da ópera (`poster`, colado ou solto no vento) e um por cena em `scenes/`. `street.ts` desenha as casas e os postes do playground de Dortmund, por isso o último quadro bate com o jogo.
- `lib/cutscene/soundtrack.ts`: toca o arquivo de som. Há um clique antes do começo da história, para achar o ponto exato em qualquer decodificador de MP3.
- `scripts/cutscene-sound/`: escreve o som, fora do jogo (Node e `ffmpeg`): `desk.ts` (mesa: lugar, distância, salas), `orchestra.ts` (gravações do jogo em naipes), `foley.ts` e `voices.ts` (ruídos e gargantas), `delivery-*.ts` (música, tempo, motor e efeitos de cada parte). **Mudou um tempo em `beats.ts`? Rode `node scripts/cutscene-sound/render.mjs delivery`**, que regrava `public/samples/cutscene-delivery-v2/a-entrega.mp3`; `--from a --to b --out pasta --stems` grava só um trecho, com as faixas separadas.
- Testes: `tests/cutscene.cases.cjs`.
