# Pátio: paleta de cores

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O céu e a hora do dia ficam em [sky-and-power.md](sky-and-power.md).

## Paleta de cores (24/12, v2.39.0)

`lib/pigchicken/palette.ts` (paletas, limites, contas do filtro), `components/pigchicken/patio-palette.tsx` (filtro, opções, campos e popup).

- **O que é:** um filtro de cor sobre toda a cena do Pátio (céu, cenário, bonecos, itens, efeitos, balões de fala e moldura). Cabeçalho, inventários, controles de toque, painéis e diálogos ficam com as cores normais.
- **Onde:** Configurações do Pátio, aba **Cores** (até 28/12, categoria Paleta de cores), para quem pode editar o Pátio. Salva em `settings.palette`, em todos os modos do Pátio (local, online ao vivo, tela dividida e Modo editor) e nos padrões do jogo ("Salvar no game" / "Reverter para o padrão"). **Sem filtro** é a primeira opção e o padrão: a chave não fica gravada e nada é desenhado.
- **Paletas:** Índigo, Gravura, Neon, Algodão-doce, Musgo, Abismo, Foto antiga, Noir e Portátil. Cada opção mostra um Pátio em miniatura, na hora do dia atual, visto por aquela paleta. Escolher outra paleta começa com os valores dela.
- **Quatro cores:** **Sombras**, **Cores frias**, **Cores quentes** e **Luzes**. Cada cor da cena é redesenhada entre elas, pela claridade e por ser quente (vermelho, laranja, amarelo) ou fria (azul). Duplo clique numa cor volta à da paleta.
- **Ajustes:** **Intensidade** (5 a 100%: quanto do filtro cobre as cores originais), **Contraste** (50 a 200%), **Claridade** (−50 a +50%) e **Força das cores** (0 a 200%; 0 deixa só sombras e luzes).
- **Desenho:** camada em z 205, logo abaixo da [Visão Matrix](matrix-vision.md). Com paleta, o HUD do canvas do mundo vai para o canvas de HUD em z 206, como na Visão Matrix. Em Chrome, Edge e outros navegadores Chromium é um `backdrop-filter` com duas matrizes de cor SVG. Safari (e todo navegador do iPhone) e Firefox não recebem esse filtro: usam camadas de mistura com as mesmas sombras e luzes, em que as cores quentes e frias só tingem de leve.

## Popup ao entrar (24/12, v2.39.0)

- **Gatilho:** criar um Pátio, abrir um (link, Playgrounds, recarregar) ou chegar por portal, quando você pode editá-lo (criador, admin ou liberado pelo dono). Uma vez por entrada. Uma permissão que chega mais de 10 s depois da entrada não abre o popup no meio do jogo.
- **Conteúdo:** as paletas e o slider **Hora do dia** (o mesmo de Céu e luz; no céu clássico, mexer nele começa o céu próprio do Pátio). Com **Tempo correndo** ligado, a chave dele aparece no lugar do slider; desligá-la devolve o slider.
- **Efeito:** cada mudança vale na hora, atrás do popup, para todos no Pátio, e é salva como qualquer edição. Sair sem mexer não muda nada.
- **Fechar:** **Jogar**, Esc, B no gamepad ou clique fora (que não vira tiro). O jogo não pausa.
- **Perguntar ao entrar no Pátio:** ligado por padrão; no popup e na aba Cores. Vale só neste navegador.
