export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the most recent versions live here: edit the top entry. Older ones are in changelog-archive.ts.
const RECENT = [
  {
    version: '2.30.0',
    date: '14/12/2026',
    title: 'Nova configuração de Pátio para Vagalumes (0 a 100) com raio de iluminação gradual em volta de cada vagalume, novo elemento Farol no Modo editor com controle de intensidade e velocidade do giro da luz, novo estilo artístico Guache para o cenário do Pátio (céu pincelado, sol pintado à mão, nuvens esponjadas, textura nas montanhas, gaivotas animadas voando em bando e três novos biomas de chão Guache), e câmera vertical sem trava no teto com Altura limite liberada para mapas verticais',
    groups: [
      { title: 'Pátio: Vagalumes', items: [
        'Novos controles Vagalumes (0 a 100, padrão Desligado) e Raio da luz (0 a 300 px, padrão 90 px) em Configurações do Pátio, salvos em cada Pátio e nos padrões do jogo.',
        'Os vagalumes flutuam suavemente pelo Pátio com brilho pulsante em tons quentes e iluminam suavemente o cenário e os personagens ao redor com degradê radial gradual (vale em todos os Pátios e modos, local e online).',
      ] },
      { title: 'Pátio: Farol', items: [
        'Novo elemento “Farol” no grupo Cenário do Modo editor: torre cônica listrada em vermelho e creme sobre base escura, varanda com grade, lanterna iluminada, cúpula azul-marinho e feixe de luz volumétrico que gira com clarão frontal sincronizado e brilha com clareza mesmo à noite e sob contraluz.',
        'Configurações no Editar para regular a Intensidade da luz (0 a 200%, com 0 apagado) e a Velocidade do giro (−180 a +180 °/s, com 0 parado e sentido reversível), funcionando também em camadas de profundidade/parallax (em todos os Pátios e modos, local e online).',
      ] },
      { title: 'Pátio: estilo Guache, chãos pintados e Gaivotas', items: [
        'Novo estilo artístico Guache configurável em Configurações do Pátio: textura de pinceladas curvas e batidinhas no céu (com botão rápido “Guache” em Céu e luz), Estilo do sol “Guache” com borda orgânica e impasto, Tipo de nuvem “Guache” com batidinhas esponjadas (ajustáveis por Batidinhas e Esponjado) e slider “Textura guache” nas Montanhas.',
        'Nova categoria “Gaivotas” em Configurações do Pátio: bandos de gaivotas cruzando o céu com animação contínua de abrir e fechar as asas (estilos Guache de pincelada grossa ou Suave, com controles de Quantidade, Tamanho, Velocidade, Altura no céu, Bando e Cor).',
        'Três novos biomas de chão no Modo editor (Chãos e paredes): “Guache rosa”, “Guache pêssego” e “Guache laranja”, com contorno ondulado editável, textura de tinta esponjada, transição úmida-sobre-úmida na crista e borda orgânica pintada à mão (vale em todos os Pátios e modos, local e online).',
      ] },
      { title: 'Pátio: câmera vertical e Altura limite', items: [
        'A câmera vertical agora mantém o boneco sempre centralizado na altura visível em qualquer tamanho de tela e zoom (corrigindo o caso em que, em telas mais baixas, ela parava em y = 0 e prendia o boneco no topo da tela), e continua subindo sem travar quando o teto encosta no cabeçalho.',
        'No zoom-out total (quando a altura inteira do Pátio cabe na tela), o Pátio permanece encaixado na tela; no panorama manual, o deslocamento para cima vai até o teto passar pelo centro da tela sem se perder no preto.',
        'Liberado o limite máximo de “Altura limite” em Configurações do Pátio (antes travado em 8.000 u): a barra vai até 20.000 u e o campo numérico ao lado aceita qualquer valor a partir de 400 u (vale em todos os Pátios e modos, local e online).',
      ] },
    ],
  },
  {
    version: '2.29.0',
    date: '12/12/2026',
    title: 'Novo elemento Texto no Modo editor (igual ao Quadro de lousa, só que sem moldura), e tanto o Quadro de lousa quanto o Texto agora podem ser inseridos dentro das casas; movimento de point-and-click nos golpes melee agora dispara no aperto (mouse/touch down); botões de horda de aliens agora vêm com Aleatório (a cada geração) por padrão para padrão, formação e movimentação, e com altura configurável relativa ao próprio botão; opção “Exibir mesa” nos Suportes de item (desligada por padrão); novo bioma de chão Ilha flutuante (estilo Avatar, com cachoeira, flâmulas e pedras flutuantes) e novo elemento Catavento solar no Modo editor; e melhorias cinematográficas de visual, áudio estéreo e limites de até 60s / 60 foguetes nos Fireworks',
    groups: [
      { title: 'Pátio: elemento Texto e lousas dentro das casas', items: [
        'Novo elemento Texto no grupo Treino do Modo editor: funciona como o Quadro de lousa (mesmo texto em giz com símbolos de teclas e botões, ajuste automático de tamanho e fantasma de treino opcional), mas sem a moldura nem a lousa atrás.',
        'Tanto o Quadro de lousa quanto o Texto agora podem ser colocados dentro das casas (inteiros entre as paredes e abaixo do teto do cômodo): ficam escondidos com a casa fechada, aparecem sobre o interior quando alguém entra na casa (e sempre no Modo editor), e o fantasma de treino respeita o cômodo.',
      ] },
      { title: 'Pátio: point-and-click nos golpes melee', items: [
        'O movimento de point-and-click dos golpes melee (botão direito do mouse com “Clique direito: point and click”, clique esquerdo de mãos vazias e toque na tela fora do anel de Golpe desenhado com mãos vazias ou item só de golpe melee) agora começa imediatamente ao apertar/tocar (mouse/touch down) e continua andando em direção ao ponteiro/dedo enquanto o clique ou toque permanecer segurado.',
        'O golpe em si (Golpe do combo ou Golpe desenhado) continua saindo ao soltar, como antes. Vale em todos os Pátios e modos, local e online.',
      ] },
      { title: 'Pátio: botão de horda de aliens', items: [
        'Padrão de aliens, Formação e Movimentação dos botões de horda de aliens agora vêm configurados como “Aleatório (a cada geração)” por padrão, variando a cada chamada tanto no aperto normal quanto no Modo switch (em todos os Pátios e modos, local e online).',
        'Para fixar um padrão, seguir o botão Padrão dos aliens ou usar grade/marcha clássicas, basta escolher a opção desejada no Editar do botão Aliens.',
        'Nova opção Altura (100 a 2000 px, padrão 750 px) no Editar do botão Aliens: a horda nasce e se movimenta numa altura relativa ao próprio botão gerador, funcionando também em plataformas elevadas e ilhas no céu (local e online).',
      ] },
      { title: 'Pátio: Suportes de item', items: [
        'Novo checkbox “Exibir mesa” na configuração do Suporte de item no Modo editor, desligado por padrão.',
        'A opção esconde ou mostra somente o gráfico da mesa em si; o nome do item, o item e o contador de tempo da próxima geração continuam aparecendo normalmente (em todos os Pátios e modos, local e online).',
      ] },
      { title: 'Pátio: Ilha flutuante e Catavento', items: [
        'Novo bioma de chão “Ilha flutuante” (Chãos e paredes, inspirado nas ilhas de Avatar): contorno editável em forma de penhasco cônico, grama iluminada com florzinhas douradas e opções configuráveis de Cachoeira animada, Flâmulas balançando e Pedras flutuantes ao redor.',
        'Novo elemento “Catavento” (grupo Cenário): torre cônica com cintas metálicas e pás em formato de folha translúcida nervurada que giram no vento, com opções de cor das pás, material da torre, número de pás (2 a 6) e velocidade/sentido de giro (funciona também em camadas de profundidade/parallax).',
      ] },
      { title: 'Pátio: Fireworks aprimorados', items: [
        'Efeitos visuais de fogos reformulados com bloom óptico suave, transição de cor durante o voo, brilho ambiente no céu, caudas duplas com glitter de carvão, fumaça iluminada por estouros vizinhos e coreografia com leques sincronizados e Grand Finale.',
        'Áudio estéreo dos fogos aprimorado com thump de morteiro, ruído marrom/rosa, reverberação procedural de céu aberto, assobio helicoidal, pops de Crossette e crepitação espacializada.',
        'Sliders de Fireworks ampliados para até 60 foguetes e até 60 segundos de duração.',
      ] },
    ],
  },
  {
    version: '2.28.0',
    date: '11/12/2026',
    title: 'Controles mobile estilo fightstick: botões físicos com borda fina e efeito de afundar ao apertar, manetes de movimentação e de Atirar (à direita, ligada por padrão) com base compacta e haste metálica visível, e opção “Transluscent buttons”; cabeçalho do Pátio mais limpo: botão do globo dentro de Playgrounds, botão Online/Local com texto branco, setas de trocar lobby ocultas por enquanto e Escalas agora como aba do Modo editor junto de Camadas, Grade, Pátio e Câmera; escala primária invertida verticalmente do lado esquerdo (graves no alto, agudas embaixo); bend de notas seguradas agora também curva a trajetória do projétil; fogos de artifício realistas configuráveis em eventos do Pátio; e novas configurações no botão de horda de aliens (padrões de espécies, formações, movimentações, velocidade, vida, quantidade e modos aleatórios a cada geração)',
    groups: [
      { title: 'Controles de toque', items: [
        'Novo visual padrão dos controles na tela (globo e todas as cenas do Pátio), inspirado em controle arcade de luta: botões coloridos com aro escuro fino, rótulo textual (Correr, Sentar, Pular, Punch, Throw, Roda, Pegar) e tampa abaulada que afunda para dentro enquanto apertados.',
        'Manete de movimentação à esquerda com base compacta, anel deslizante e haste metálica cromada visível que inclina e acompanha o arraste da bola vermelha.',
        'Manete de mira/Atirar à direita ligada por padrão no Pátio, no mesmo estilo fightstick com bola dourada e anel de disparo (pode ser ocultada em Controles → Touch Controls → Exibir analógico touch de mira).',
        'Nova opção “Transluscent buttons” em Controles → Touch Controls (desligada por padrão, salva no navegador e nos padrões do jogo) para voltar instantaneamente à aparência translúcida anterior.',
      ] },
      { title: 'Pátio: cabeçalho e Modo editor', items: [
        'Botão Voltar ao globo saiu do cabeçalho e foi para o topo do painel Playgrounds, à esquerda do botão de fechar, com ícone do globo branco.',
        'Botão do lobby (Online/Local) agora usa fonte branca sem transparência e fica na primeira posição (à esquerda de Playgrounds); os botões de Editar e Chat passam para a direita do título do Pátio, e as setas de Lobby anterior e Próximo lobby ficam ocultas por enquanto.',
        'Os botões de Camadas, Grade, Configurações do Pátio, Câmera de Mira e Escalas saíram do cabeçalho; Escalas passou a fazer parte das abas do painel Modo editor, no mesmo formato dos demais painéis.',
        'Em Configurações do Pátio → Piks, o controle “Zumbis e aliens que deixam Piks” agora varia de 1 em 1% (antes era de 5 em 5%) e vem com padrão de 3% (antes era 20%).',
      ] },
      { title: 'Pátio: Escala primária e bend', items: [
        'O lado esquerdo do leque da Escala primária agora é invertido verticalmente: notas mais graves no alto e mais agudas embaixo. O lado direito continua igual (graves embaixo, agudas em cima).',
        'O bend de uma nota segurada (que altera o pitch) agora também curva a trajetória do projétil dela enquanto a mira permanece na mesma célula (subir o pitch curva para cima, descer curva para baixo). Ao passar para outra célula, a nota anterior segue na direção em que estava e o bend passa a guiar a nova nota disparada.',
      ] },
      { title: 'Pátio: Fogos de artifício', items: [
        'Novo sistema de fogos de artifício realistas com foguetes que sobem soltando faíscas, estouros em 3D com sete estilos (Crisântemo, Peônia, Salgueiro, Palmeira, Anel duplo, Estalo e Crossette), caudas brilhantes, flash, fumaça iluminada e som sintetizado.',
        'Configurável diretamente no Editar de Baús (abertura), Fogueira da Miração (completude da Entidade/Boss), Jukebox e Vitrola (vitória nas fases de notas), Gerenciador de partida (vitória) e Mesa de chickenchess, com botão Testar para prévia ao vivo no Pátio; também dispara na Campanha do Templo e no fim do Campo minado.',
        'Novo elemento Lançador de fogos no Modo editor (grupo Efeitos) para posicionar morteiros pelo cenário e disparar shows coreografados com espera em qualquer evento do Pátio ou ao ser acertado.',
      ] },
      { title: 'Pátio: botão de horda de aliens', items: [
        'Novas configurações no Editar do botão Aliens (Modo editor), funcionando tanto no aperto normal quanto no Modo switch, para personalizar cada botão de horda separadamente.',
        'Padrão de aliens: Do botão Padrão, Aleatório (sorteia um padrão diferente a cada geração), Misturado (sorteia espécies e cores por alien), Catálogo (sorteia variações do Catálogo), além dos padrões fixos (Fileira, Despertar, Lanternas, Couraça, Gêmeos, Tambores, Enxame de Minis, Muralha de Cascos, Dragões e Todas as espécies).',
        'Formação geométrica: Grade, Em V, Losango, Círculo, Espalhado ou Aleatório (a cada geração).',
        'Movimentação: Marcha, Onda, Mergulho (aliens mergulham periodicamente em direção à galinha), Órbita, Perseguir, Quicar, Parado ou Aleatório (a cada geração).',
        'Ajustes de Velocidade (0,5× a 2,5×), Vida (0,5× a 3×) e Quantidade por aperto (fora do Modo switch, 1 a 24 ou Padrão). Vale em todos os Pátios e modos, local e online.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
