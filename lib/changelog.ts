export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the most recent versions live here: edit the top entry. Older ones are in changelog-archive.ts.
const RECENT = [
  {
    version: '2.34.0',
    date: '18/12/2026',
    title: 'Baião Relâmpago, zonas de música e defesa com instrumentos',
    groups: [
      { title: 'Pátio · Texto e Lousa', items: [
        'A lista de Fantasmas no Texto e na Lousa fica em ordem alfabética pelo nome exibido.',
      ] },
      { title: 'Pátio · Fases de notas', items: [
        'Baião Relâmpago chega à Jukebox e à Vitrola com violão, flauta, palmas e um solo de violino depois da pausa.',
        'O baixo acompanha os acordes da faixa desde o primeiro compasso, inclusive ao começar no meio pelo editor.',
        'Ouvir reproduz a faixa com todos os rebates no tempo, sem começar uma partida. O disco da campanha toca um trecho de cada fase.',
        'Em Zona da música, ajuste o tamanho de uma vez ou leve o controle até Infinito para jogar em qualquer ponto do mesmo Pátio.',
        'Abra Zona da música para ver e ajustar os limites da partida. Ao sair, o contorno muda de cor e uma contagem mostra quanto tempo resta para voltar.',
        'Na seleção de música, escolha o que reduz a afinação. Por padrão, só contam notas que atingem um jogador do lobby. Também dá para jogar com a regra de desperdício.',
        'O golpe de instrumento faz só o som do ar até rebater uma nota. Ele também devolve bolhas inteiras, mais devagar quanto maiores forem.',
        'Tiros de arma de fogo anulam notas avulsas dos aliens. Rebater uma bala com o instrumento desgasta o instrumento e pode quebrá-lo.',
        'Na Flauta, segure Atirar e arraste para tocar outra nota a cada célula. Dentro da célula, o bend chega a um tom.',
        'O inventário vem alinhado à direita, com os instrumentos à esquerda das armas.',
        'Nos instrumentos de sopro, quando o ar acaba, ela toma fôlego de verdade: uma de cinco inspirações gravadas, sorteada a cada vez e com a altura um pouco diferente.',
        'A recarga do fôlego enche como uma inspiração: espera um instante, enche rápido e desacelera no fim.',
      ] },
      { title: 'Pátio · Modo editor', items: [
        'Alvo de treino, Quadro de lousa, Texto, Casa e Prédio agora giram pelas alças redondas dos 4 cantos, como as plataformas. Segurando Shift durante o giro, o ângulo encaixa nos retos e nas diagonais (a cada 45°). Uma Casa girada fica só de cenário: não dá para entrar nela.',
      ] },
      { title: 'Pátio · Catálogo', items: [
        'As notas que os aliens e os passarinhos atiram, e as bombas e o fogo do Templo, voam um terço mais devagar. Elas continuam chegando no tempo da música.',
        'O Catálogo de aliens termina com Reverter para o padrão, Salvar no Pátio e Salvar no game (admin). As variações ficam no Pátio para todos que entram nele, e o Lock do Pátio também as trava.',
        'Quem pode editar o Pátio (o dono, quem ele liberou e o admin) arrasta um cartão do Catálogo de aliens para o Pátio e aquele alien aparece onde foi solto.',
        'Na variação aberta, escolher um som numa lista toca o som escolhido: disparo, timbre do rebate, batida, morte física e morte musical. Mexer nos volumes e na oitava dos sons também toca.',
        'Na aba Almas, passar o mouse sobre uma alma capturada toca o som dela.',
      ] },
      { title: 'Pátio · Treino', items: [
        'Quadro de lousa e Texto viraram um elemento só: marque ou desmarque Exibir quadro no Editar para trocar um pelo outro depois de inserido. Na paleta, Texto insere o quadro já sem o quadro à mostra. Os Textos dos Pátios já salvos continuam iguais.',
      ] },
      { title: 'Vestiário', items: [
        'As galinhas foram renomeadas: Chi Caipira, Chi D\'Angola, Chic Sedosa, Chic Polonesa e Chic Sebright.',
        'Os cartões de Raças não mostram mais “classe Galinha”, “classe Humano” e afins: os títulos das seções já dizem o tipo.',
      ] },
      { title: 'Pátio · Configurações', items: [
        'Brilho dos itens agora tem mínimo e máximo. O item brilha no máximo com o boneco em cima dele e vai apagando até o mínimo conforme ele se afasta.',
        'A nova Distância do brilho define onde o brilho chega ao mínimo. Mais longe que isso, fica no mínimo. Pátios salvos antes mantêm o mesmo brilho em qualquer distância.',
      ] },
    ],
  },
  {
    version: '2.33.0',
    date: '17/12/2026',
    title: 'Campo minado em colmeia, Editor de Fantasma e atalhos do Modo editor',
    groups: [
      { title: 'Pátio · Grade de blocos', items: [
        'Ative Grade hexagonal em Blocos para jogar num tabuleiro hexagonal feito de células em colmeia.',
        'Cada célula conta as bombas dos até seis vizinhos com um lado em comum. A detonação e a instalação de bombas seguem a mesma vizinhança.',
      ] },
      { title: 'Pátio · Modo editor', items: [
        'Segure Option (Alt) e arraste um elemento para duplicá-lo no ponto em que soltar. O original fica no lugar e a cópia fica selecionada.',
        'Clique com Shift para acrescentar elementos à seleção e use a barra para apagar, duplicar, trancar, mudar a gravidade ou girar todos de uma vez.',
        'Arraste um elemento da seleção para mover o grupo junto. Tranque um elemento da frente para selecionar o primeiro destrancado atrás dele.',
        'Arraste as alças redondas por fora dos cantos para girar de 1° em 1°. Use Cmd+C e Cmd+V (ou Ctrl+C e Ctrl+V) para copiar e colar elementos com um pequeno deslocamento.',
      ] },
      { title: 'Movimento da galinha', items: [
        'Na parede, o pulo chocando sai ao soltar Pular, inclusive ao apontar para cima ou para baixo. Ao apontar para fora, ajuste o impulso horizontal extra em Personagem → Combinações. O padrão é 300 px/s.',
      ] },
      { title: 'Pátio · Treino', items: [
        'A paleta do Texto e da Lousa tem atalhos para inserir as quatro direções dos analógicos esquerdo e direito do gamepad.',
        'No Texto e na Lousa, use o lápis ao lado de Fantasma para editar um movimento ou escolha Criar um novo no fim da lista. Dê um nome, escolha a raça e monte uma sequência de apertos, solturas e cliques. Os fantasmas ficam disponíveis nas placas do mesmo Pátio.',
        'Use Gravar no Editor de Fantasma, controle o boneco no mapa e termine com Esc. A sequência volta escrita no painel. Escolha Item equipado para gravar e repetir uma demonstração de arma, instrumento ou utilitário.',
        'Use Testar ao lado de Gravar para ver o fantasma repetir o rascunho com o item equipado. Esc volta à ficha. Gravar passa os controles direto para o boneco, e Cima no pulo chocando agora aparece no próprio roteiro.',
        'No Texto e na Lousa, o fantasma agora demonstra o pulo chocando neutro, com Chocar mantido depois de soltar Pular. A altura acompanha os ajustes de movimento e a gravidade do local.',
      ] },
    ],
  },
  {
    version: '2.32.0',
    date: '16/12/2026',
    title: 'Lobbies com observadores, partidas online contra bot, domos e tela dividida no Pátio, e gravação de vídeo local',
    groups: [
      { title: 'Lobby de ChickenChess', items: [
        'Mais pessoas podem entrar no lobby. O anfitrião escolhe Brancas, Pretas ou Observador na lista e pode remover pessoas ou o bot.',
        'Quem chega encontra uma vaga de jogo ou entra como observador. Se estiverem só o anfitrião e um bot, a primeira pessoa toma a vaga do bot.',
        'Observadores acompanham o tabuleiro e podem ouvir a música da partida ao vivo, inclusive quando uma das vagas é do bot.',
        'Na coluna do dado, o check verde indica quem está pronto. O anfitrião pode usar o X ali para remover o bot ou confirmar a remoção de outro jogador.',
        'O anfitrião pode escolher o kit do bot. As primeiras opções são Aleatório e Igual ao seu, que vem selecionada ao inserir o bot.',
      ] },
      { title: 'Pátio · Câmera', items: [
        'Até quatro jogadores locais compartilham a câmera quando estão próximos no mesmo ambiente. A tela separa os grupos quando se afastam ou ficam em interiores e exteriores diferentes, e volta a reuni-los quando podem compartilhar a vista. Desligue Tela dividida dinâmica em Ajustes para usar só a câmera do jogador 1.',
        'O jogador que fica parado na sua parte da tela deixa de tremer quando o jogador 1 anda.',
      ] },
      { title: 'Pátio · Modo editor', items: [
        'Monte domos geodésicos com uma ou duas portas redondas ou arredondadas em posições ajustáveis. Na prévia da frente, selecione as janelas para aplicar a segunda cor e transparência ou ajuste os ângulos pelos vértices.',
        'Passe pela frente ou escale a borda do domo por fora. Use uma porta para entrar: a frente some, a câmera aplica o zoom definido no editor e a borda interna bloqueia a passagem sem virar o boneco de lado. Para sair, use uma das portas. Você pode mudar o zoom lá dentro ou travá-lo no valor do domo.',
        'Os botões do submenu do Modo editor agora mostram apenas ícones (com ícone próprio de piano para Escalas) e o título do painel aberto aparece logo abaixo da barra de ícones; os cartões de Elementos e Itens ficam com fundo e borda transparentes e só aparecem no hover.',
      ] },
      { title: 'Movimento da galinha', items: [
        'No pulo chocando, a galinha dobra as pernas na preparação e volta a abri-las bem esticadas por um instante no salto, no globo e no Pátio local ou online.',
      ] },
      { title: 'Pátio · Controles', items: [
        'Dentro de um domo, a Jukebox e a Vitrola toca-discos mostram a tecla de Usar e abrem a biblioteca ao acioná-la.',
        'Golpes desenhados curtos abrem pelo menos 60° por padrão. Ajuste o arco mínimo em Itens → Golpe.',
        'A galinha mantém o lado para o qual estava olhando quando o mouse fica parado no centro do corpo.',
        'Arremessar item agora também pode ser feito apertando o botão do scroll (botão do meio do mouse), listado na coluna Mouse do painel Controles junto das binds padrão existentes.',
        'Corrigido o fantasma de Super pulo (Quadro de lousa e Texto), que agora prepara agachado e solta Pular mantendo Agachar para executar o super pulo.',
        'No painel Personagem, Arremesso e Agarrar agora têm o checkbox “Habilidade ativada” por espécie (Chi, Pig, Ken, Hum e Kids), substituindo “Não arremessa” de Kids. Por padrão, Kids passam a arremessar e apenas o Pig começa com Agarrar desligado.',
        'A força mínima padrão do arremesso aumentou ~20% (330 px/s) e a força inicial da carga em itens/instrumentos de lançamento (Granada, Pandeiro, Arco e Harpa de Lira) foi ajustada para a projeção já sair claramente na direção da mira e ir mais longe ao segurar.',
      ] },
      { title: 'Pátio · Parquinho', items: [
        'Escorregador agora tem colisor completo na escadinha (rampa + cada degrau + hastes escaláveis) e no corrimão (pisável por cima e escalável/pendurável por baixo).',
        'Cair do ar fazendo super-queda (segurando Chocar) sobre qualquer ponto da Gangorra ou do Balanço agora pousa sem atravessar e aumenta o peso/força proporcionalmente à altura da queda em relação ao centro e ao efeito alavanca — permitindo que bonecos leves derrubem e catapultem bonecos mais pesados.',
        'Novo controle deslizante “Dureza” (0% a 100%, padrão 50%) no Editar do Balanço e da Gangorra para ajustar a resistência e a velocidade de aceleração — deixando o balanço mais solto ou exigindo mais embalos até dar um giro completo de 360°.',
      ] },
      { title: 'Pátio · Instrumentos e escalas', items: [
        'Escalas Harpejji e Violão: cada célula dividida pela linha da corda agora tem duas notas iniciáveis (a base de um lado e +1 semitom — ou o próximo grau da escala com Notas cromáticas desligadas — do outro), com cada metade exibindo sua nota e contorno próprio. Com Nota sustentada no clique, arrastar de uma metade para a outra dentro da mesma célula faz slide contínuo nos dois sentidos (subindo ou descendo) sem disparar outra nota.',
      ] },
      { title: 'Gravação de vídeo', items: [
        'Botão de gravar e parar (Rec/Stop com tempo decorrido) no cabeçalho de todos os modos (globo, partida, online, Criativo e Pátio), baixando o vídeo diretamente para o dispositivo ao encerrar.',
        'No Pátio, as opções de gravação ficam em Ajustes → Gravação de vídeo. Nos demais modos, ficam em Preferências. Escolha qualidade, FPS, formato, áudio do jogo e microfone.',
        'Qualidade Baixa também limita a resolução capturada a 1280 × 720, e Média, a 1920 × 1080.',
        'A gravação em formato Automático prioriza WebM, com MP4 como alternativa. Se um formato falhar ao iniciar, o navegador tenta o próximo disponível e salva o vídeo com a extensão correta.',
        'No Chrome, a imagem gravada em MP4 continua em movimento quando a resolução da aba muda durante a captura.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
