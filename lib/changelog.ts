export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the most recent versions live here: edit the top entry. Older ones are in changelog-archive.ts.
const RECENT = [
  {
    version: '2.23.0',
    date: '03/12/2026',
    title: 'Teclas e botões desenhados no painel Controles e nas lousas; Dinâmica pelo estado do boneco: o volume das notas de todo instrumento muda de Pianississimo a Fortississimo conforme ela choca, agacha, anda, corre, pula, voa, plana ou desliza, com tabela editável por instrumento; Partida no Pátio: Gerenciador de partida com times, Ninho de almas para depositar e placar, tudo editável, e lobbies e bases prontos para arrastar, e o Pátio de exemplo Avenida das Almas; Beija-flor-dourado: um pássaro fujão para o Modo editor, com IA de fuga editável, que capturado vale por várias almas e caça almas para o dono; Mesa de chickenchess pode dar a Chave de ouro a quem perde, e Baú que só abre com ela; ícone de conexão no botão Lobby/Local do Pátio, com ping, jitter e perda de pacotes ao passar o mouse; segurar Correr com o boneco parado agacha; lista de amigos ocultados e bolinha de online/offline na frente do nick; voltar de Local para Online cria um lobby novo; quatro raças novas de galinha no Vestiário: Sedosa, Polonesa, Sebright e Ayam Cemani; sopros: Trompete e Trompa com Ligadura, Fôlego e Slide máximo, e a Trompa gravada em três camadas (pp, mf e ff)',
    groups: [
      { title: 'Teclas e botões desenhados', items: [
        'O painel Controles mostra cada tecla e cada botão do gamepad como um desenho, no lugar do nome; passe o mouse no desenho para ver o nome. Vale também para a Harpa, a Bateria, o mouse (botões e roda) e a Câmera do Pátio. Com um gamepad PlayStation, os botões são os dele.',
        'Quadro de lousa: o texto aceita marcas como [A], [SPACE], [pad:A] ou [mouse:L], que aparecem desenhadas em giz. No Editar da lousa, uma paleta de teclas, botões e mouse escreve a marca no lugar do cursor.',
        'As lousas dos movimentos e as do Training room trocaram as palavras (“ESPAÇO”, “Controle: LT + A”) pelos desenhos, em todos os idiomas. Lousas já salvas com o texto antigo, sem edição, mudam sozinhas.',
        'Os desenhos são da fonte PromptFont, de Shinmera (About → Credits).',
      ] },
      { title: 'Amigos', items: [
        'Nova seção “Amigos ocultados” no fim da lista de amigos (no globo, no Pátio e na partida): clique no título para abrir e em Mostrar para o amigo voltar à lista. Digitar o código ou o e-mail dele em Adicionar continua funcionando.',
        'Bolinha na frente do nick de cada amigo: verde quando ele está com o jogo aberto, cinza quando não. Atualiza a cada minuto; quem fecha ou esconde a aba fica cinza em até 2 minutos e meio.',
      ] },
      { title: 'Pátio: lobby', items: [
        'Corrigido: depois de entrar num lobby por convite (ou pelas setas de lobby), passar para Local e voltar para Online mostrava “Esse lobby não existe mais” e ficava preso no Local. Agora, se aquele lobby fechou, o Online entra no lobby do Pátio, criando um novo quando não há nenhum.',
        'Quem abre um link de convite de um lobby que já fechou também entra no lobby do Pátio, com o aviso de que aquele não existe mais.',
        'No painel Players, “Convidar dos meus amigos” e “Copiar link de convite” viraram linhas próprias abaixo de “Adicionar player local”, cada uma com o “+” na frente.',
      ] },
      { title: 'Pátio: dinâmica pelo estado do boneco', items: [
        'O que o boneco está fazendo agora muda o volume das notas de todo instrumento que ele carrega (antes só valia na escala Estrela do Piano de cauda): Chocando Pianississimo, Agachado Pianissimo, Agachado andando Mezzo-piano, Agachado correndo Pianissimo, Planando Piano, Parado e Andando Mezzo-piano, Correndo Mezzo-forte, Pulando Forte, Voando Fortissimo e Slide Fortississimo.',
        'Voando é Pular segurado enquanto ele sobe; Planando é Pular segurado enquanto desce devagar; Pulando é estar no ar sem segurar Pular.',
        'Forte é o volume que os instrumentos tinham até aqui: parado ou andando as notas ficam mais baixas que antes, e voando ou em slide ficam mais altas.',
        'A dinâmica soma com o Volume pela distância da mira (e com a posição na corda, a profundidade do gatilho e a força na Bateria), sem substituir nenhum deles.',
        'Nota segurada (Trompete, Trompa e o arco do violino): o volume acompanha o corpo enquanto a nota soa. Pular no meio da nota faz crescendo; agachar, diminuendo.',
        'Em volta da mira, o disco de volume agora mostra o volume final e aparece em todo instrumento, com a marca da dinâmica atual (ppp a fff) embaixo.',
        'Itens → nova seção “Dinâmica pelo estado” em cada instrumento: escolha a dinâmica de cada estado e, no +, acrescente parâmetros que mudam só naquele estado (notas simultâneas, rasgueado, duração da nota, oitava, velocidade do arpejo, vibrato, tremolo, velocidade da nota, harmonia, entre outros).',
        'Violão: Chocando toca 4 notas simultâneas e Agachado 3 (nos outros estados, 2), como exemplo editável.',
        'Piano de cauda: sentado, as binds continuam valendo como estados, agora pela tabela do próprio piano; Agachar passou de Piano para Pianissimo e existe o Fortississimo.',
      ] },
      { title: 'Vestiário: quatro raças novas de galinha', items: [
        'Sedosa (Silkie): branquinha e fofa como pelúcia, com pompom na cabeça, rosto escuro, brinco turquesa e pernas cinza-azuladas. Raridade Incomum.',
        'Polonesa: preta brilhante com um grande topete branco cobrindo a cabeça e a crista em V vermelha. Raridade Rara.',
        'Sebright: galinha anã dourada com cada pena contornada de preto, crista rosa e cauda em leque. Raridade Épica.',
        'Ayam Cemani: galo todo preto, da crista às pernas, com reflexos verdes e roxos nas penas e cauda de foices. Raridade Lendária.',
        'Cada raça tem as nove peças próprias (crista, rosto, bico, barbela, pescoço, asas, cauda, corpo e pernas), que aparecem nas abas do Vestiário para misturar com as das outras galinhas. São conquista (a Ayam Cemani, loja): aparecem meio apagadas, mas dá para testar no Vestiário. Movem-se como as outras galinhas.',
        'Virando Kids, cada uma começa no pintinho mais parecido: Sedosa creme, Polonesa e Ayam Cemani preto e creme, Sebright caramelo.',
      ] },
      { title: 'Movimento: Correr parado agacha', items: [
        'Segurar Correr com o boneco parado no chão agora o deixa agachado, em vez de em pé. Ao apertar uma direção ele levanta e sai correndo como antes; com Agachar segurado junto, anda/corre agachado.',
        'Soltar a direção com Correr segurado: ele agacha assim que parar. Chocando, em slide, no ar ou agarrado nada muda, e o pulo a partir dali é o pulo comum.',
        'Vale para todos os bonecos, no globo e no Pátio. Na escala Estrela, tocar parado com Correr segurado passa a soar na dinâmica de agachado (pp).',
      ] },
      { title: 'Pátio: partida com times', items: [
        'Novo grupo Partida na paleta do Modo editor, com quatro elementos: Gerenciador de partida, Botão de partida, Placa de time e Ninho de almas. Um Pátio com um Gerenciador passa a ter partida; sem ele, nada muda.',
        'A partida tem quatro fases: espera, contagem regressiva, valendo e resultado. No topo da tela aparecem o relógio e os pontos de cada time (ou os três melhores, em Cada um por si).',
        'Pontua quem deposita: parado no Ninho de almas do seu time, as almas saem das Gaiolas uma a uma e viram pontos. O Beija-flor-dourado vale os pontos do “Vale por” dele.',
        'O Editar do Gerenciador tem todas as regras: times ou cada um por si, 2 a 4 times, times escolhidos nas Placas, pelo portal de nascimento ou sorteados, times equilibrados, começar sozinha ou por botão, jogadores necessários, contagem, duração, meta de pontos, morte súbita no empate, Beija-flor-dourado depositado encerra a partida, tempo do resultado, o que acontece com quem chega no meio e dano entre jogadores só com a partida valendo.',
        'Portal de nascimento ganhou o campo Time. Quem chega nasce nos portais sem time (o lobby); ao começar, cada jogador pode ser levado ao portal do time dele e, depois do resultado, de volta ao lobby.',
        'Colegas de time não se machucam (dá para ligar o dano entre colegas) e as almas caçadoras não roubam as almas de colegas. Uma flâmula da cor do time aparece sobre cada galinha.',
        'Botão de partida: Usar nele começa a partida, cancela a contagem, encerra ou fecha o resultado, conforme a Ação escolhida. Ele acende em verde ou vermelho quando faz alguma coisa.',
        'No Pátio online o dono do lobby decide a partida e todos veem o mesmo placar.',
      ] },
      { title: 'Pátio: lobbies e bases prontos', items: [
        'Novo grupo “Lobbies e bases prontos” na paleta: um arraste põe vários elementos de uma vez, já nos lugares e com as regras certas.',
        'Sete lobbies, um por tipo de jogo: Caça às Almas (2 times, 5 minutos), Corrida de almas (primeiro time a 30), Beija-flor-dourado (o dourado depositado encerra), Quatro times, Cada um por si, Partida rápida (começa sozinha com 2 jogadores e recomeça) e Contra o relógio (para jogar só).',
        'Cada lobby é uma sala fechada de pedra com o Portal de nascimento, o Gerenciador já regulado, o Botão de partida e as Placas de time que aquele jogo usa. Quem chega ao Pátio passa a nascer dentro do lobby.',
        'Quatro bases, uma por time: o Portal de nascimento do time, o Ninho de almas dele e uma Gaiola. Ponha uma base de cada time na arena.',
      ] },
      { title: 'Pátio: Avenida das Almas', items: [
        'Novo Pátio de exemplo em Destaques: Avenida das Almas, uma arena de Caça às Almas para dois times no formato dos jogos de faixas, inspirada em Deadlock e toda editável no Modo editor.',
        'Quem chega nasce num lobby fechado no céu. Usar numa Placa escolhe o time (Azul ou Vermelho) e o Botão de partida começa: cada um vai para a base do seu time e, depois do resultado, todos voltam ao lobby. A partida dura 10 minutos e um jogador já basta para testar.',
        'Cada base tem três portais do time (chão, Telhados e Fios), o Ninho de almas, Gaiolas, Passaguá, as primeiras armas e uma loja de três Baús que abrem pelas almas que você carrega (3, 8 e 20).',
        'Três avenidas ligam as bases, uma sobre a outra: a Rua, os Telhados e os Fios. Os fios dos postes e das torres são as tirolesas. Em cada avenida há um Guardião de palha e botões de Aliens, que abatidos viram os pássaros para capturar. Entre elas, ilhotas com trampolins, Gaiolas maiores e Baús livres.',
        'No centro: a Mesa de chickenchess com o Baú da Chave de ouro na Praça do Relógio, a flor do Beija-flor-dourado no Jardim e, no Coreto, uma Jukebox que dá a chave do Baú lendário.',
      ] },
      { title: 'Pátio: Beija-flor-dourado', items: [
        'Novo elemento no Modo editor, no grupo Almas da paleta: a flor do Beija-flor-dourado. O pássaro nasce sobre a flor e passeia pelo Pátio pairando de ponto em ponto.',
        'Ele é dificílimo de pegar: quando um player chega perto, foge bem mais rápido do que a galinha corre, escolhendo a saída mais longe de todos, por cima se for preciso. Só o Passaguá, com lugar numa Gaiola, o captura.',
        'Depois de fugir sem parar por um tempo ele cansa e fica alguns instantes quase parado, sem fugir: é a hora de pegá-lo. Cercar com dois players também funciona.',
        'Tudo isso se regula no Editar da flor, em “Solto no Pátio”: velocidade de passeio e de fuga, distância de alerta, tempo de reação, pausa pairando, raio de passeio (ou o Pátio inteiro), fôlego, descanso, altura mínima e depois de quanto tempo outro nasce na flor.',
        'Capturado, ele é uma alma lendária nova da Biblioteca e vale por várias almas no Merecimento dos Baús (“Vale por”, 25 por padrão), ocupando um lugar só na gaiola.',
        'No Pátio online, todos veem o mesmo pássaro e o primeiro Passaguá que o alcança leva.',
      ] },
      { title: 'Pátio: almas caçadoras', items: [
        'Solto da gaiola, o Beija-flor-dourado caça almas para o dono: voa até a presa, e ela vai para a Gaiola de quem o soltou.',
        'O que ele caça se escolhe no Editar da flor, em “Capturado”: Captura almas livres (os pássaros soltos no Pátio); Captura almas capturadas (as dos outros players, voando com eles ou dentro das gaiolas deles); Liberta almas capturadas, sem capturar (elas voltam a ser pássaros soltos); Captura almas capturadas e depois as livres; ou Captura almas livres e depois as capturadas.',
        'Também se regulam a Velocidade da caça, o Intervalo entre capturas e o Alcance da caça. Para capturar, o dono precisa ter lugar numa Gaiola; para libertar, não.',
        'A mesma ajuda, “Caçar almas”, com as mesmas opções, está no editor de fichas da Biblioteca de almas, para qualquer outra alma.',
      ] },
      { title: 'Pátio: Chave de ouro', items: [
        'Mesa de chickenchess: novo campo “Chave de ouro para” no Editar, com “Quem vence” (como era) ou “Quem perde”. Com “Quem perde”, a chave vai para quem toma o xeque-mate, e a mesa mostra uma etiqueta dourada avisando. Desistir ou sair não dá chave a ninguém.',
        'Baú: nova opção “Chave de ouro” em “Abre com”. Só a Chave de ouro abre esse baú (e ela é gasta); a Chave comum não. O cadeado dele é dourado, com uma coroa.',
      ] },
      { title: 'Pátio online: conexão com o servidor', items: [
        'Novo ícone de sinal no lado esquerdo do botão Lobby/Local do cabeçalho. Online, acendem 3 arcos com a conexão boa (ping até 100 ms), 2 instável (até 200 ms) e 1 ruim (acima disso), em verde, amarelo e vermelho; perder pings também apaga arcos. Conectando, os arcos pulsam.',
        'No modo Local (ou quando o servidor não responde), o ícone aparece cortado por uma barra.',
        'Passe o mouse sobre o ícone para ver a qualidade, o Ping, o Jitter, a Perda de pacotes e quantas atualizações de posição dos outros chegam por segundo.',
      ] },
      { title: 'Pátio: som de equipar dos instrumentos', items: [
        'Equipar um instrumento não toca mais uma nota dele: toca o barulho da arma correspondente sendo preparada, um pouco mais baixo e mais abafado que o das armas. Flauta, Hangdrum, Flauta tripla e Marimbula soam como a Pistola; Sax, a Submetralhadora; Trompete e Trompa, o Rifle; Violão, a Escopeta; Violino, o Sniper; Teclado, o Lança-foguetes; Pandeiro, a Granada; Harpa, o Arco.',
        'Sentar na Harpa de pedal, no Piano de cauda ou na Bateria continua com o som suave do próprio instrumento.',
      ] },
      { title: 'Pátio: sopros (Trompete e Trompa)', items: [
        'Trompa gravada em três camadas: além da gravação forte (ff), ganhou a média (mf) e a suave (pp). A força da nota (distância da mira × dinâmica do estado do boneco) escolhe a camada, misturando as duas vizinhas no meio: tocada baixo ela soa escura e macia, forte fica brilhante e metálica. Do Si♭2 ao Si3 só existe a gravação forte, que escurece nas notas fracas como antes.',
        'Na nota segurada, crescer a dinâmica no meio da nota (pular, voar) também abre o som da Trompa, e diminuir fecha.',
        'Ligadura (Itens → Música, checkbox abaixo de Nota sustentada no clique): com Atirar segurado, passar a mira para outra célula emenda a nota nova sem ataque, no mesmo sopro. Soltar e apertar de novo dá o ataque. Ligada no Trompete e na Trompa.',
        'Fôlego (Itens → Música, em segundos; 0 desliga): o pente vira segundos de sopro. Começar a nota não gasta; segurar gasta, e quanto mais forte a dinâmica do estado, mais rápido (Fortississimo gasta o dobro de Mezzo-piano, Pianississimo um quarto). Sem ar a nota morre e o boneco respira, com som de inspirar; é preciso apertar Atirar de novo. Entre as notas o ar volta aos poucos. Trompete 6 s, Trompa 7 s.',
        'Slide máximo (Itens → Música, de 0 a 3 semitons): até quanto a nota segurada sobe ou desce levando a mira para fora ou para dentro da célula. Antes era fixo em 1 tom; Trompete e Trompa continuam em 1 tom (2 semitons).',
        'Ligadura, Fôlego e Slide máximo só aparecem com a Nota sustentada no clique ligada e valem em qualquer instrumento que a use, para todos os players, no Parquinho, Templo e Vila.',
      ] },
      { title: 'Point and click: boneco agarrado na parede', items: [
        'Corrigido: com o boneco agarrado numa parede (ou pendurado num teto), clicar no cenário não fazia nada. Agora o clique vale também ali.',
        'Clique na parede em que ele está, ou bem ao lado dela: ele sobe ou desce pela parede até a altura do clique e fica ali, agarrado.',
        'Clique no chão ou abaixo dele: ele desce pela parede e anda até o ponto. Clique do outro lado da parede e acima: ele sobe, passa por cima e segue.',
        'Clique acima e longe, do lado em que ele está: ele solta a parede e vai até o ponto. Pendurado num teto, solta e anda.',
        'Caindo a caminho do ponto, ele freia no ar e pousa em cima do ponto, em vez de passar dele.',
        'Corrigido: às vezes a caminhada terminava com ele agarrado numa parede logo depois do ponto clicado.',
        'Vale no Pátio (inclusive no andar do clique direito do Golpe) e no globo.',
      ] },
    ],
  },
  {
    version: '2.22.0',
    date: '02/12/2026',
    title: 'Novos instrumentos: Marimbula, de madeirinhas em volta do boneco e som percussivo de madeira, e Trompa, com trompa gravada e nota sustentada no clique; Mesa de chickenchess online: dois players de navegadores diferentes jogam, quem passa assiste e pode entrar no lugar do bot; 4 músicas de Exemplo com banda de aliens; Gongo, Jukebox e Vitrola só com golpe, e um X para encerrar a música; itens e portais dentro das casas; point and click que escala ou desce conforme a altura do clique',
    groups: [
      { title: 'Pátio: Mesa de chickenchess online', items: [
        'Corrigido: dois players em navegadores diferentes davam “Entrar na fila” e nada acontecia. Agora a fila e a partida passam pelo lobby online: quando os dois banquinhos têm alguém, a contagem começa para os dois, e cada um joga o seu lado na própria tela.',
        'Corrigido: em pé em cima do assento do banquinho, a opção de Usar (entrar na fila, iniciar contra o bot) não aparecia; só funcionava no chão junto dele.',
        'Quem passa perto da mesa vê o tabuleiro da partida aberto, também contra o bot, e qualquer player pode entrar no banquinho do bot e apertar Usar em “Entrar no jogo no lugar do bot”: a partida segue do mesmo lance contra ele.',
        'Contra o bot, quem joga fica sempre com as brancas, no banquinho da esquerda.',
        'Quem joga de pretas na mesa vê o tabuleiro virado, com as suas peças embaixo.',
        'Na partida da mesa saíram o dropdown do bot (ele se escolhe no avatar), o botão do globo e o Maximizar. No lugar do globo ficam “Encerrar partida” (X) e, para quem joga contra outra pessoa ou só assiste, “Minimizar partida”.',
        'Minimizar partida: o tabuleiro encolhe para dentro do tampo da mesa, num funil parecido com uma janela indo para o Dock, e a música para, só na sua tela; Usar no banquinho ou junto da mesa abre de novo. Quando a partida começa, o tabuleiro sai de dentro da mesa do mesmo jeito.',
        'Encerrar partida contra outra pessoa é desistir: quem encerra não ganha nada e o adversário vence e leva a Chave de ouro. Quem sai do lobby no meio da partida também perde.',
        'Arraste o título da partida (o nome da cidade) para mudar onde ela fica na sua tela; o tamanho do tabuleiro muda pelas alças dele. Cada player ajusta a sua tela, sem mudar a dos outros.',
        'Quando a partida começa, a câmera centraliza a mesa e os dois bonecos são arrastados até os banquinhos, onde ficam sentados enquanto o tabuleiro está aberto.',
        'As peças em cima da mesa agora seguem o jogo, vistas de lado: bagunçadas sem partida, o lado de quem senta se arruma, e durante a partida cada peça fica na casa do jogo, com as capturadas deitadas ao lado do tabuleiro.',
      ] },
      { title: 'Pátio: Gongo, Jukebox e Vitrola toca-discos', items: [
        'Gongo, Jukebox e Vitrola toca-discos (também os do Templo) agora só respondem a golpe corpo a corpo: Golpe, golpes dos bastões e Bicada. Tiros, notas, arremessos, explosões e o feixe do violino não os ativam mais.',
        'Enquanto uma música toca na zona deles, eles não começam outra: a Jukebox e a Vitrola tremem com um som abafado em vez de abrir o painel, e o Gongo soa abafado sem contar batidas. Vale também durante a campanha do Templo.',
        'Novo X ao lado do painel da música (e da pista da campanha do Templo) para encerrar a música atual. O Gongo perdeu “Batidas para parar a música” no Editar.',
      ] },
      { title: 'Pátio: Marimbula', items: [
        'Novo instrumento: a Marimbula, uma caixa de madeira com teclas de madeira tocadas com o polegar, parente da kalimba. O som é curto e seco, de madeira, com a batida da caixa por baixo.',
        'Escala própria (Marimbula): as madeirinhas ficam em volta do boneco, uma por nota da escala da zona a partir da tônica. A mais grave e mais longa aponta para baixo; as seguintes vão alternando de um lado e do outro, cada vez mais curtas e agudas, até a mais curta no alto, como numa kalimba.',
        'Só a direção da mira conta: ela escolhe a madeirinha para onde aponta. A camada Escalas mostra as madeirinhas, com a nota e o grau na ponta de cada uma, e acende a que está na mira.',
        'No painel Escalas, “Madeirinhas” escolhe quantas são (de 5 a 17, padrão 9) e “Tamanho da mais curta” o comprimento da mais aguda em relação à mais grave.',
        'Nova voz Marimbula (madeira), escolhível em qualquer instrumento, e qualquer instrumento pode ligar a escala Marimbula em Itens → Música → Escalas.',
        'Ela não fica na prateleira do Pátio padrão: entra por Suporte, Baú ou Item solto no Modo editor.',
      ] },
      { title: 'Pátio: itens e portais dentro das casas', items: [
        'Suportes, Itens soltos, Baús e portais (Par de portais, Portal para outro Pátio, Portal de entrada e Portais de nascimento) colocados inteiros entre as paredes de uma casa em que se entra ficam dentro dela: só aparecem com a casa aberta e só quem entrou pega, abre ou usa.',
        'Quem está dentro não pega nem usa o que ficou do lado de fora.',
        'O que cai dentro da casa (o item do Suporte, o que sai do Baú, o que alguém lá dentro solta ou arremessa) fica no cômodo, pousando nos pisos dos andares ou no térreo.',
        'Sair de um portal que está dentro de uma casa já deixa o boneco lá dentro; sair de um portal do lado de fora o deixa fora.',
        'No Modo editor tudo continua visível, por cima das fachadas.',
      ] },
      { title: 'Pátio online: correção', items: [
        'As sombras dos bonecos e pintinhos dos outros players não flutuam mais no ar com o zoom-out amplo (nem quando a câmera sobe): ficam no chão, embaixo deles.',
      ] },
      { title: 'Point and click: escalar e descer', items: [
        'Clicar acima da linha dos pés do boneco faz ele andar até o ponto segurando Cima: escala as paredes e caixas que encontrar no caminho, passa por cima delas e segue até lá.',
        'Clicar na linha dos pés ou abaixo dela faz ele andar agachado, como segurando Agachar: ao chegar à beira de uma caixa ou de um chão, desce pela parede em vez de cair e segue até o ponto.',
        'Vale no Pátio (clique esquerdo de mãos vazias e o andar do clique direito) e no globo. Direção, Cima ou Pulo do jogador continuam cancelando a caminhada.',
      ] },
      { title: 'Pátio: músicas de Exemplo e banda de aliens', items: [
        'A jukebox e a vitrola ganharam 4 músicas de Exemplo, depois do Teste das Notas: Disco da Galinha, Samba no Pátio, Rock das Ilhas e Café Jazz, cada uma com cerca de um minuto e meio a dois minutos.',
        'Cada música de Exemplo toca a batida e o baixo do seu estilo por baixo, no lugar do arranjo do Templo, e cada alien é um instrumento da banda: baixo, violão, teclado, trompete, flauta, violino, sax, piano, pizzicato e tambores.',
        'Rebatida com arma, taco ou asa, a nota toca o instrumento do alien que a atirou. Segurando um instrumento, ela continua tocando o som do seu instrumento.',
        'Os aliens de frases curtas passam voando e não encostam em você; os de frases longas vêm até você, como antes.',
        'Catálogo de aliens: novo campo Timbre do rebate e novas variações Sax, Trompete, Violino, Violão, Teclado, Piano, Pizzicato, Platinela, Chimbal e Prato. Baixo, Flauta e Papel passam a tocar o próprio instrumento quando rebatidos com arma, taco ou asa.',
        'Editor de músicas: novo campo Fundo, para escolher entre o arranjo do Templo e a batida e o baixo de qualquer estilo das zonas. A jukebox mostra o fundo de cada música.',
      ] },
      { title: 'Pátio: Trompete ao soltar a nota', items: [
        'Ao soltar a nota segurada do Trompete não sai mais uma segunda nota: o som da nota segurada só se apaga e o projétil voa para longe. Online, quem assiste vê a nota sair sem tocá-la de novo.',
      ] },
      { title: 'Pátio: Trompa', items: [
        'Novo instrumento: a Trompa, o metal redondo e escuro da orquestra, desenhada de lado com a volta do tubo, as três válvulas e a campana larga. O boneco a segura pela boca, com a asa nas alavancas das válvulas.',
        'O som é de uma trompa de verdade: gravações de trompa nota a nota, afinadas para cada nota do jogo. Notas mais fracas saem mais baixas e mais escuras, como a trompa tocada piano. Na primeira nota, enquanto as gravações carregam, toca uma trompa sintetizada.',
        'Nota sustentada no clique vem ligada: segurando Atirar, a nota continua soando pelo tempo que for, sai devagar com rastro e voa ao soltar. Sem a opção, cada aperto toca uma nota.',
        'Toca no registro em que a trompa canta (de Mi3 a Lá4) com as cinco escalas dos instrumentos, e a nova voz Trompa pode ser escolhida em qualquer instrumento.',
        'Ela não fica na prateleira do Pátio padrão: entra por Suporte, Baú ou Item solto no Modo editor. O limite do inventário passou de 32 para 34 itens, para caber todos os itens.',
      ] },
    ],
  },
  {
    version: '2.21.0',
    date: '01/12/2026',
    title: 'Bots com tipo e dificuldade separados: Xadrez Puro (ganso) e ChickenBot (peru) em Fácil, Médio, Difícil, Especialista e Jedi; avatares em pixel art nos contadores de ovos, com painel do bot e do perfil; Trompete com nota sustentada no clique; Pátio: Flauta tripla, três flautas sopradas juntas, com escala própria',
    groups: [
      { title: 'Partida: tipo e dificuldade do bot', items: [
        'O bot agora se escolhe em duas partes: o tipo (Xadrez Puro ou ChickenBot) e a dificuldade (Fácil, Médio, Difícil, Especialista ou Jedi). O botão do cabeçalho mostra os dois, por exemplo “ChickenBot · Fácil”, e o menu tem um grupo para cada.',
        'O ChickenBot ganhou as dificuldades Médio e Difícil, entre o Fácil e o Especialista: usa mais poderes e escolhe lances melhores a cada nível.',
      ] },
      { title: 'Partida: avatares nos contadores de ovos', items: [
        'Cada bot tem um avatar em pixel art: o Xadrez Puro é um ganso e o ChickenBot é um peru. Cada dificuldade pinta o avatar com cores próprias, do natural no Fácil ao verde brilhante no Jedi.',
        'Os contadores de ovos mostram o avatar de cada jogador: no de cima, à esquerda do ovo; no de baixo, à direita. O seu é a cabeça da sua galinha; online, o adversário aparece com a inicial do nome.',
        'Os contadores agora mostram “ovo × número”.',
        'Contra o Xadrez Puro, que não usa ovos, o contador de cima mostra só o avatar.',
        'Clicar no seu avatar abre o seu perfil. Clicar no avatar do bot abre o painel dele, com o nome, a dificuldade e dois dropdowns para trocar o tipo e a dificuldade no meio da partida, também no celular. Online, o avatar do adversário abre o cartão dele.',
      ] },
      { title: 'Pátio: Flauta tripla', items: [
        'Novo instrumento: a Flauta tripla, três tubos de madeira lado a lado no estilo das flautas nativas: um bordão, a melodia e um tubo de harmonia, que tocam ao mesmo tempo.',
        'Escala própria (Flauta tripla): a altura da mira escolhe o furo da melodia, na pentatônica da tônica da zona (menor numa zona menor, maior numa zona maior); o alcance da mira escolhe quantos tubos soam: perto, só a melodia; no meio, com o bordão; longe (analógico esticado ou teclas), os três.',
        'O tubo de harmonia acompanha a melodia: fica na tônica com as notas graves e sobe para a terça e a quinta conforme a melodia sobe.',
        'Cada toque solta uma nota por tubo, voando lado a lado: a da melodia no meio, as do bordão e da harmonia dos lados, com metade do dano cada.',
        'Nova voz Flauta nativa, com o sopro do bloco e a nota entrando um pouco abaixo, escolhível em qualquer instrumento.',
        'A camada Escalas mostra o leque das notas da melodia dividido nas três faixas de alcance, com a nota da harmonia na faixa de fora; no painel Escalas, “Bordão entra a partir de” e “Harmonia entra a partir de” ajustam as faixas.',
        'Ela não fica na prateleira do Pátio padrão: entra por Suporte, Baú ou Item solto no Modo editor. Qualquer instrumento pode ligar a escala Flauta tripla em Itens → Música → Escalas.',
        'O limite do inventário passou de 30 para 32 itens, para caber todos os itens que dá para carregar.',
      ] },
      { title: 'Pátio: Trompete com nota sustentada', items: [
        'No Trompete, apertar Atirar começa uma nota que não termina enquanto o botão estiver apertado: ela sai devagar da boca do trompete deixando um rastro na cor dela. Ao soltar, o rastro para, o som some e a nota voa rápido para fora.',
        'O volume vem de onde a nota começou: perto da galinha, baixo; na borda da escala, alto. Ele não muda depois.',
        'Com a nota soando, levar a mira para fora na mesma célula sobe a nota até 1 tom ao chegar na borda da escala, e para perto da galinha desce até 1 tom.',
        'Arrastar a mira para outra célula solta a nota atual e começa a nota da nova célula.',
        'A opção é o checkbox Nota sustentada no clique em Itens → Música, e qualquer instrumento pode ligá-la. Desligada, o Trompete volta à frase de 3 notas.',
        'Online, os outros veem a nota a partir do momento em que ela é solta.',
      ] },
      { title: 'Pátio: célula da escala sob a mira', items: [
        'O Trompete (e qualquer item que mira pela linha da boca) agora toca a célula da escala que está exatamente sob o centro da mira, como a Flauta. Antes ele acendia e tocava a célula vizinha.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
