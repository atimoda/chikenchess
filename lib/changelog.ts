export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the most recent versions live here: edit the top entry. Older ones are in changelog-archive.ts.
const RECENT = [
  {
    version: '2.35.0',
    date: '19/12/2026',
    title: 'Star Flyer gigante de Edimburgo no Parquinho, seleção de personagem no portal do globo, loja do Vestiário com carteira, Cofre de Piks e ovos no globo, ovos de ouro e cesto de ovos no Pátio, golpe em tempo real com o novo Bastão Jedi, Arpejador no andamento com os modos Nota única, Slide e Repetir, braço de violão de verdade no Violão, Harpejji fiel ao U12, recarga do Violão e escolher o que gravar no Salvar no game',
    groups: [
      { title: 'Partida · Partitura e FX', items: [
        'O painel Música e instrumentos agora se chama Partitura (sem o ícone musical no título), e os títulos de todos os painéis da partida (Partitura, FX, Mixer, Debug, Spectrogram, Piece Debug e Bot Control) ficam alinhados da mesma forma abertos e recolhidos, centralizados no espaço à direita dos botões de ligar/minimizar.',
        'Na Partitura, o botão midi fica oculto por enquanto. Na lista de instrumentos, o botão de Mute (M) foi para a esquerda do S (no lugar da bolinha), o link Params virou FX, o nome fica verde enquanto toca e não exibe mais o texto Inativo quando mutado. Clique simples no nome liga/desliga a peça e clique duplo abre o painel FX.',
        'No painel FX da peça, a imagem e o título da peça agora aparecem abaixo das seções da música com os botões de Mute (M) e Solo (S) alinhados à direita dessa linha; o botão Voltar foi para o lado direito da linha das abas das variações; a duração sob o sequenciador MIDI aparece em duas linhas (X compassos / Y tempos); e o submenu Filtros e afinação / Modulação fica alinhado à direita na mesma linha das abas Tudo/Seção/Nota, mais próximo do bloco acima.',
        'Com o crossfader ao lado do tabuleiro, a linha de conexão do painel Mixer vai direto até o botão Play/Pause; ao arrastar o Mixer para a direita do tabuleiro, a barra lateral do crossfader (com o espectrograma) acompanha para o lado direito, e a barra de chance fica centralizada na barra do mixer, acima do espectrograma/trilho e atrás do botão Play/Pause.',
        'Corrigido o controle de Volume geral do Mixer: em 0%, a música agora silencia completamente (vozes com bus próprio/sidechain não contornam mais o Mixer e o ducking não restaura o volume acima do master).',
        'No popup de Vitória/Empate do chickenchess (campanha e online), o cesto passou a usar o mesmo cesto dourado de arame e o mesmo padrão visual de ovos guardados do Pátio.',
      ] },
      { title: 'Pátio · Parquinho', items: [
        'Novo brinquedo Star Flyer (réplica do Around the World Star Flyer de Edimburgo) no grupo Parquinho do Modo editor: torre treliçada gigante iluminada com luzes de Natal, estrela giratória no topo, plataforma de embarque com escadas, coroa que sobe e desce e cadeiras duplas (4 a 12 duplas, padrão 8 = 16 lugares) com Altura das cordas regulável (60 a 500 px) que abrem por força centrífuga em projeção 2.5D (padrão 760 × 1800 px, redimensionável).',
        'Aperte Usar (E) perto de qualquer cadeira dupla com vaga livre para sentar lado a lado com outros jogadores locais ou online; Pular arremessa em projeção usando o embalo e o giro do brinquedo, e Usar (E) também lança no embalo, um pouco mais suave. Com Hit-boxes ativado, as áreas de embarque do Star Flyer e do Balanço agora aparecem destacadas.',
        'Três modos de operação: Automático ao embarcar (com espera de embarque e tempo no topo), Sempre rodando e Manual (o piloto sobe/desce com Cima/Baixo, gira e inverte com Esquerda/Direita e usa Shift para boost, com Resposta manual ajustável). Esquerda e Direita acompanham o sentido horizontal da cadeira na tela: indo da esquerda para a direita, Direita acelera e Esquerda freia; na volta da direita para a esquerda, Esquerda acelera e Direita freia.',
        'Nos modos automáticos, o parâmetro Influência dos passageiros (padrão 15%) define o quanto cada passageiro acelera ou freia o giro; em Câmera no brinquedo, ajuste Zoom-out na altura, Acompanhar a cadeira, Vista panorâmica e Suavidade da câmera.',
        'Os brinquedos do Parquinho continuam rodando e interativos com o Modo editor aberto, para ajustar parâmetros e ver o resultado em tempo real.',
        'No Escorregador, caminhar na direção da calha segurando Cima permite subir pelo próprio escorrega, com resistência contrária proporcional à inclinação desacelerando a subida.',
      ] },
      { title: 'Globo · Movimentação', items: [
        'Agachar e Slide invertidos: pendurado de cabeça para baixo num teto, fio ou parte de baixo de plataforma, segurar Cima (W ou analógico para cima) agacha de cabeça para baixo tanto parado quanto andando, e apertar Cima correndo (ou agarrando o teto em velocidade) dispara o slide invertido pelo teto.',
        'No globo, o colisor invisível acima de Lobbies públicos foi corrigido: o texto Lobbies públicos, os botões Criar lobby, Modo Criativo e cartões de salas agora têm colisor exato por cima e por baixo como plataformas, e cada título e cidade da lista de campanhas também virou plataforma escalável que solta o boneco em queda suave quando a lista rola.',
        'O botão de voltar ao globo voltou ao início do cabeçalho do Pátio (abrindo a confirmação antes de sair), e a aba Vestiário no globo agora informa que fica disponível somente dentro do playground.',
        'Toque duplo na bind de Edição (Alt/Option ou Cmd) agora também abre ou fecha o painel do Modo editor (docked), mantendo o toque simples para alternar a edição e o segurar como alternativa.',
        'A animação de entrada do globo agora começa já em movimento de zoom-out desde o primeiro instante, partindo mais perto da superfície ao longo de 6,5 s contínuos até a distância inicial.',
        'No globo, o boneco agora pode Bicar (Atirar / clique esquerdo sem arrastar) e dar Golpe melee com o botão direito (clique ou arraste), e os painéis/popups abertos (Lobbies, Amigos, Perfil, Vestiário, Sobre, Controles, popups de cidades e seus botões internos) também funcionam como plataformas escaláveis.',
        'O globo sempre inicia no modo neon (sem trocar sozinho para realista), o cursor de arraste aparece apenas enquanto o globo está sendo arrastado e o botão do portal no globo agora mostra “Playground”.',
      ] },
      { title: 'Globo · Portal', items: [
        'Ao entrar no portal do globo, abre a seleção de personagem antes do Pátio, centralizada na tela: Classe (Chi, Pig, Ken, Muié ou Homi), Raça e Especialidade. Jogar segue para o Pátio com o boneco escolhido; fechar solta a galinha de novo do alto da tela.',
        'A seleção abre vazia, com um Chi cinza transparente e o botão de baixo dizendo “Selecione um personagem”. Clicar numa classe já escolhe a skin básica dela e abre as raças e os diagramas, que saem de trás da raça; clicar de novo desmarca a classe. A raça dá cores ao boneco e vira o título. As raças desbloqueadas vêm primeiro, à esquerda, e os diagramas ficam mais perto delas. O painel cresce e encolhe aos poucos.',
        'Passar o mouse numa raça mostra o boneco e o nome dela no topo, transparentes. Na seleção, as pessoas zumbis adultas se chamam só Zumbi, e as crianças Minina-zumbi e Minino-zumbi.',
        'Os bonecos ainda não desbloqueados aparecem cinzas; na prévia grande eles mostram um cadeado, e clicar num deles faz o boneco grande tremer, dizendo que não.',
        'Em Especialidade, arraste cada categoria de instrumentos, armas e habilidades em direção ao centro para dar a ela mais Destreza. Cada diagrama divide 100%: no centro a categoria fica Virtuoso (50%) e as outras perdem em proporção. Com duas no centro, todas as demais ficam em Desastre.',
        'As habilidades mudam o boneco a partir da classe: um Tank fica maior, com mais vida e mais pesado, porém mais lento; um Healer tem menos vida e se recupera mais rápido; um Fragger é mais rápido e mais frágil; um Crowd Control é mais difícil de empurrar e tem pulos e investidas mais fortes. Vale no globo, no Pátio e no online.',
        'Classes e raças ficam cada uma numa linha só, que se arrasta com o mouse ou o dedo quando não cabe. Ao trocar de classe, as raças voltam para dentro do losango da classe antiga e as da nova saem de trás do losango dela, crescendo até o lugar.',
        'Losangos maiores e sem títulos de seção nem nos diagramas; ao passar o mouse, uma luz corre pela borda. As categorias dos diagramas têm o mesmo tamanho dos personagens, com ícones e textos maiores. Leves agora se chama Armas Leves.',
        'Cada classe tem a sua Especialidade de fábrica (Chi Healer e Fragger, Pig Crowd Control e Tank, Ken Fragger), e clicar na classe volta a ela.',
        'A Destreza do instrumento na mão muda como ele toca. Em Avançado ele toca como está configurado. Abaixo disso as notas saem mais devagar, mais fracas e espalhadas, e o golpe demora mais; em Desastre e Iniciante as notas também desafinam e às vezes falham. Acima de Avançado tudo melhora, até Virtuoso.',
      ] },
      { title: 'Globo · Cofre', items: [
        'Novo Cofre no canto esquerdo do chão do globo, com o saldo da sua carteira de Piks na plaquinha. A galinha pode subir nele.',
        'Os Piks do saco só vão para a carteira quando você volta do Pátio para o globo: o boneco chega, a porta do Cofre abre e as notas saem voando dele para dentro, somando na placa nota por nota, até a porta fechar com um baque.',
        'Indo de um Pátio para outro, o saco continua com você, como antes. Voltando ao globo, o próximo Pátio começa com o saco vazio.',
        'Os ovos de ouro do cesto voam junto com as notas para o Cofre e entram nos seus ovos de ouro. A plaquinha mostra os Piks em verde e os ovos em dourado.',
        'No computador, o Cofre fica à direita da lista de cidades, sem ficar embaixo dela.',
      ] },
      { title: 'Pátio · Ovos de ouro', items: [
        'Novo item Ovo de ouro, o mesmo das partidas de chickenchess: no Modo editor, aba Itens, grupo Dinheiro. Pegue com Golpe ou Usar, como os Piks.',
        'Os ovos que você ganha numa partida na Mesa de chickenchess agora voam para você no fim da partida.',
        'Novo cesto de ovos dourado, pendurado por uma corda abaixo do saco de dinheiro, com os ovos aparecendo dentro dele. Morrer não faz perder os ovos.',
        'Os números do saco, do cesto e das Gaiolas só aparecem por alguns segundos quando você ganha ou perde Piks, ovos ou almas, ou quando passa o mouse, clica ou toca neles.',
      ] },
      { title: 'Vestiário', items: [
        'Os cartões mostram só a foto e o nome: a cor do fundo já indica a raridade, e o cadeado indica o que está bloqueado.',
        'Skins e peças bloqueadas até Épica têm um $ no canto. Clique para ver o preço em Piks e desbloquear; uma raça custa a soma das peças que faltam. As Lendárias virão de missões e conquistas.',
        'Abaixo do preço aparece quanto você tem na carteira. Desbloquear desconta da carteira; sem saldo suficiente, o saldo fica vermelho e o botão não compra.',
        'As pessoas agora se chamam Muié, Homi, Minina e Minino (e Muié zumbi, Homi zumbi, Minina zumbi e Minino zumbi), com o mesmo nome em todos os idiomas.',
      ] },
      { title: 'Pátio · Golpe', items: [
        'Segurando o clique direito (ou arrastando o dedo ou o botão Punch), a lâmina segue o mouse em tempo real, como uma espada de luz: devagar quando você move devagar, rápida no flick, e rebate tudo que encosta nela enquanto se move, como cortar frutas no ar.',
        'Cada movimento deixa um triângulo do caminho varrido, que é a própria área de rebate (um pouco maior que o desenho). Ao inverter o sentido, a lâmina pode acertar de novo; parada, ela não rebate.',
        'O som do golpe é um sopro de ar contínuo que cresce com a velocidade do movimento.',
        'Novo item Bastão Jedi (Esportivos): um bastão de luz azul, mais longo que o Taco e o melhor para rebater, com brilho próprio e o zumbido ao ligar. Os outros itens deixam a mesma cunha de golpe, sem brilho.',
        'O Taco não tem mais limite de golpes nem recarga.',
        'Nova opção Arraste do golpe em Itens → Golpe, em todos os itens e mãos vazias. O novo “Aplica golpes seguindo o arraste do clique” é o padrão; “Repete à risca o movimento do golpe após o clique soltar” mantém o comportamento anterior.',
      ] },
      { title: 'Pátio · Salvar no game', items: [
        'Na confirmação do Salvar no game, cada alteração tem uma caixa para marcar se entra agora. A primeira linha marca ou desmarca todas, e todas começam marcadas.',
        'O botão Salvar mostra quantas alterações marcadas vão ser gravadas. As desmarcadas continuam no painel, ainda sem salvar. Vale também para Versões e para o Personagem.',
      ] },
      { title: 'Pátio · Instrumentos', items: [
        'Com um instrumento na mão, Recarregar (R) troca o Arpejador, o mesmo que clicar no desenho do arpejo sobre a casa dele. No Didgeridoo com Respiração circular e a nota soando, R continua tomando fôlego.',
        'Os instrumentos recarregam sozinhos ao esvaziar.',
        'O Arpejador segue o andamento da música da zona: a Velocidade do arpejo agora é em notas por tempo (de Semínima a Fusa; padrão Semicolcheia), e segurar Correr dobra.',
        'Segurando Atirar, qualquer arpejo toca sem parar, em qualquer instrumento e modo de disparo, sem depender do feixe nem do Tremolo de rasgueado. Com mais de uma nota simultânea, o arpejo passa pelas notas do acorde uma de cada vez.',
        'Novos modos do Arpejador: Nota única (um quadradinho: uma nota por clique, o padrão do Violão), Slide (um tracinho: a nota vira um feixe de luz que acompanha a mira sem trastes, o padrão do violino) e Repetir (a fileira de quadradinhos: a mesma nota repetida). O checkbox Nota sustentada em feixe virou o modo Slide.',
        'No violino, fora do Slide, o arpejo é pizzicato: Repetir na mesma nota, os outros em notas diferentes, e a Nota única um pizzicato por clique.',
        'O Tremolo de rasgueado também segue o andamento, na Velocidade do arpejo (na Balalaika, sextinas; Voando e no Slide, fusas).',
        'O Violão virou um braço de violão de verdade: com Notas cromáticas (o padrão), cada casa sobe um semitom e as cordas soltas são as notas reais da afinação (Mi Lá Ré Sol Si Mi na padrão), em qualquer zona; as notas da escala da zona aparecem coloridas e as outras apagadas. Sem Notas cromáticas, cada casa continua sendo um grau da escala da zona.',
        'No Violão, o lado esquerdo do braço ficou invertido (a corda mais grave em cima, a mais aguda embaixo), cada casa voltou a ser uma nota só (sem as duas metades) e o padrão passou a 12 casas (até 19, em Escalas → Violão → Trastes). Novo Cordas, de 4 a 8: menos de 6 tiram as mais agudas, a 7ª fica uma quarta abaixo da mais grave e a 8ª uma quarta acima da mais aguda.',
        'No Violão, a nota soa enquanto Atirar está segurado e para ao soltar. Mexer a mira de lado na mesma casa (atravessando a corda) faz um tremolo de até 1 semitom, para cima na direção da corda mais aguda e para baixo na da mais grave; outra casa na mesma corda sai ligada, outra corda é um ataque novo.',
        'No Violão, o Slide funciona como um bottleneck: a nota acompanha a mira ao longo da corda sem trastes e só troca de nota ao passar para a corda vizinha.',
        'Nova opção Notas da escala ressaltadas (Itens → Música, com Notas cromáticas ligadas; padrão ligada) no Violão, Harpejji, Piano de cauda e Cordas soltas: destaca as notas da escala da zona no desenho do instrumento, sem mudar nenhuma nota. Desligada, todas as notas aparecem iguais.',
        'O Harpejji agora segue o modelo U12: 12 cordas de cada lado saindo do personagem em leques do chão ao céu (o lado esquerdo invertido), com as notas reais a partir de Dó2, um tom entre cordas e um semitom por traste, 15 trastes até Dó5 e as casas brancas e pretas translúcidas. Toca todas as notas em todos os estados, e a nota soa enquanto Atirar está segurado, com tremolo para cima e para baixo atravessando a corda, como no Violão. Em Escalas → Harpejji: Cordas (8 a 24 de cada lado) e Trastes (4 a 24).',
        'O Violão agora soa como um violão de nylon gravado de verdade (todas as notas, com o decaimento natural da corda), no lugar do som sintetizado.',
        'O Violão recarrega com batidas nas cordas abafadas no ritmo da música, gravadas de um violão de verdade, no lugar da mesma nota repetida.',
        'O som de tomar fôlego dos instrumentos de sopro ficou 70% mais baixo.',
        'O sopro que sai junto com as notas das flautas e dos outros sopros sintetizados também ficou 70% mais baixo.',
      ] },
      { title: 'Pátio · Online', items: [
        'Corrigido: no Pátio online, os itens dos suportes deixavam de surgir quando o dono do lobby era uma aba escondida (outra aba ou aparelho da mesma conta, por exemplo). Uma aba escondida por mais de 5 s, ou que para de mandar sinal, passa a posse do lobby para quem está jogando, e quem volta não a toma de volta; o criador do Pátio retoma ao voltar.',
        'No Pátio padrão online, a conta admin passa a ser a dona do lobby, como o criador num Pátio dele, e pode editar o mapa em qualquer lobby sem o aviso “O dono do lobby não liberou a edição para você.”.',
        'Quem não é dono do lobby não vê mais o contador parado no suporte vazio: o item aparece quando chega do dono.',
      ] },
    ],
  },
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
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
