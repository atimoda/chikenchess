# Navegação da interface pelo gamepad

Comportamento atual da navegação de menus, painéis e telas pelo controle (layout padrão do navegador, `mapping: "standard"`). Os binds de jogo da galinha ficam em [controls.md](chicken/controls.md); este arquivo cobre só a Interface.

Código: a parte pura (repetição, toque de Select, analógico como direção, escolha espacial, quem está em Interface) em `lib/ui-pad-nav.ts`; o driver que lê os controles a cada quadro e move o foco da página em `components/pad-nav.tsx` (`PadNav`, montado uma vez em `app/layout.tsx`). Testes em `tests/ui-pad-nav.cases.cjs`.

## Estados: Jogo e Interface

- Cada controle está em **Jogo** (o jogo lê o controle como sempre) ou **Interface** (ele move o foco e o jogo não recebe nada dele). Quem está em Interface fica "capturado": `gamepadAt`/`firstGamepad` de `lib/chicken/input-devices.ts` passam por `padForGame`, que devolve `null`, e a galinha fica parada.
- Ao voltar para Jogo, o que o controle ainda segurava (por exemplo o B que fechou o painel) continua escondido do jogo até ser solto.
- Telas sem galinha do jogador (partida de xadrez, Criativo, páginas sem boneco): todos os controles estão sempre em Interface.
- Telas com galinha (globo com o boneco, Pátio) registram-se com `registerPadGame`. Lá só o controle do **Player 1** entra em Interface (no Pátio, o primeiro controle dos dispositivos do P1; no globo, o primeiro controle conectado). Ele entra quando:
  - abre um popup (diálogo, painel flutuante, popup de cidade, Mesa no Pátio); ao fechar o último, volta a Jogo;
  - ou com um **toque curto em Select** (b8, até 0,5 s, sem mexer o analógico direito nem apertar R3 enquanto segura). O toque alterna a Interface e põe o foco no começo do cabeçalho (`data-pad-zone="header"`). Outro toque, ou B sem popup aberto, volta a Jogo.
- Select segurado continua sendo o modificador da câmera, e Start continua sendo Recarregar no Jogo.
- Os painéis do Modo editor do Pátio têm `data-pad-game`: não contam como popup, e o controle segue em Jogo.
- Enquanto o painel Controles escuta um bind, ou a página está oculta, o driver não processa os apertos.
- Teclado e mouse sintéticos que o driver envia (`isTrusted` falso) são ignorados pelo engine da galinha e pelas teclas da bateria do Pátio.

## Anel de foco

- O anel (contorno azul `#7cc4ff`; âmbar enquanto se escolhe um select) só aparece enquanto o controle é o último dispositivo usado (`html[data-pad-nav]`). Um toque, clique, tecla real ou movimento do mouse acima de 2 px apaga o anel.
- `data-pad-ring="none"` tira o contorno de quem tem a própria luz de foco (os losangos da escolha de personagem, a abertura da partida).
- Não há texto de instrução na tela.

## Botões na Interface

| Botão | Efeito |
| --- | --- |
| D-pad / analógico esquerdo | Move o foco para o controle mais próximo naquela direção, sempre dentro do popup do topo. O analógico vale como direção a partir de 0,5 e solta abaixo de 0,35. Sem nada naquela direção, a área que rola mostra mais um terço. |
| Segurar direção | Repete: a primeira repetição sai 0,35 s depois do aperto e as seguintes a cada 0,08 s. |
| A | Ativa (clique). Num select, abre a escolha; num campo de texto, entra no campo; numa checkbox, alterna. |
| B | Fecha o popup do topo (`data-pad-close` ou Escape). Dentro de um campo de texto, só sai dele. Sem popup, numa tela com galinha, volta a Jogo. |
| Y | Limpa o campo de texto, ou envia Delete (em uma célula de bind, apaga o bind). |
| LB / RB | Aba anterior/próxima da lista de abas em que está o foco, ou a primeira da mesma zona. Sem abas, vai para a zona anterior/próxima (`data-pad-zone`), voltando onde o foco esteve nela. |
| LT / RT | Num slider ou campo numérico, passo grande (um décimo da faixa). Fora deles, rola uma página (0,85 da altura). |
| Analógico direito | Rola livremente a área em foco (até 1400 px/s); num popup cujo foco não está numa área que rola (um diálogo de texto com o foco no botão de fechar), rola a primeira área dele. Vale também para LT/RT. |
| Start | Aperta o botão principal da tela (`data-pad-start`), se estiver visível e habilitado. |

Ordem e regras:

- **Ordem do foco inicial:** ao abrir um popup com o controle em uso, o foco vai para o lugar onde estava nele, senão para o marcado `data-pad-autofocus`, senão para o primeiro controle em ordem de leitura. Os botões de fechar ("Fechar…", "Voltar") não recebem o foco inicial. Sem nada em foco, a primeira direção ou A só põe o foco no começo do lugar. Ao fechar um popup, o foco volta para onde estava antes dele (em geral o botão que o abriu); numa tela com galinha, fechar o último volta a Jogo.
- **Sliders e campos numéricos:** ←→ mudam o valor; ↑↓ saem do controle.
- **Selects:** A abre; ↑↓ trocam a opção; A ou Start confirma; B desfaz e fecha.
- **Linhas:** dentro de `data-pad-row`, ←→ andam só pela linha e param nas pontas.
- **`data-pad-down`:** ↓ salta para a zona indicada (no globo, do cabeçalho para a lista de cidades).
- **Itens ignorados:** `data-pad-skip` tira um item do foco. As alças de redimensionar o tabuleiro e as cartas ficam com mouse, toque e teclado.

## Por tela

### Globo
- Cabeçalho → ↓ → lista de cidades. Focar uma cidade gira o globo até ela; A abre o popup da cidade com o foco em CAMPAIGN (também `data-pad-start`), e B fecha o popup.
- Com o foco fora de listas, popups e sliders, o analógico direito gira o globo e LT/RT afastam/aproximam o zoom.

### Pátio
- Painéis flutuantes são popups.
- **Mesa no Pátio:** a partida aberta é um popup; a partida minimizada não conta.

### Controles
- A numa célula começa a escutar o bind. Durante a escuta:
  - nas colunas de gamepad, um toque em B grava B; B segurado por 1 s cancela e mantém o bind anterior;
  - nas colunas de teclado e na bateria, B só cancela.
- Y apaga o bind da célula.
- Na Roda, A pega o chip, ↑↓ escolhem a ação, A solta e B cancela.

### Escolha de personagem
- O foco começa na primeira classe. ←→ andam pela fileira; ↓ vai às raças e depois aos diagramas.
- O losango em foco acende como no hover e mostra a prévia.
- **Diagrama:** A pega uma categoria. Então:
  - ↑↓ sobem ou descem um nível e LT/RT dois;
  - o analógico esquerdo puxa a categoria para o centro ou para fora, de nível em nível (até 5 por segundo);
  - A solta mantendo o valor; B solta e restaura o valor anterior.
- Start é Jogar.

### Partida de xadrez (campanha, online, Mesa no Pátio)
- **Abertura:** é um popup. O foco começa no botão de continuar; no título, A ou Start começam a partida.
- **Tabuleiro:** quando ele entra, o foco vai para a casa do rei do jogador e o D-pad anda casa a casa.
  - A numa peça a seleciona e mostra os lances; A num destino joga; B desfaz a seleção.
  - A promoção continua automática (dama).
- **Cartas:** LB/RB passam pelas zonas: cabeçalho, tabuleiro, mão de cartas (ou fileira de ações) e widgets. Na mão, ←→ escolhem a carta e A a usa.
  - Com Congelar ou Escudo armado, o cursor vai ao tabuleiro; A aplica o poder na casa.
  - B desarma e devolve o foco à carta.

### Criativo
- Zonas: cabeçalho, tabuleiro, mão e cada widget; knobs e sliders seguem a regra geral.
- **Tabuleiro livre:** pega e solta.
  - A numa peça a pega (e toca a peça); A em outra casa a move para lá.
  - A de novo na mesma casa liga ou desliga a peça; B solta sem mover.

### Diálogos (Sobre, notas da versão, Preferências, Online, login)
- O foco começa no primeiro botão (que não seja o de fechar), e B fecha.

## Fora do escopo

Modo editor do Pátio, editor do mapa, admin, editores do Vestiário e teclado na tela.
