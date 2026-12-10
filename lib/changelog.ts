export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the most recent versions live here: edit the top entry. Older ones are in changelog-archive.ts.
const RECENT = [
  {
    version: '2.26.1',
    date: '10/12/2026',
    title: 'Pátio: dentro de uma casa, a tela mostra só quem está dentro; o avatar fica no canto enquanto qualquer parte do boneco aparece na tela, e os avatares do canto ficam juntos, sem buraco, quando um deles vai para a borda',
    groups: [
      { title: 'Pátio: casas', items: [
        'Enquanto o 1º player (o que a câmera segue) está dentro de uma casa, os bonecos que estão do lado de fora deixam de ser desenhados: os outros players locais, os bots e os players de outros navegadores. Antes eles continuavam à vista, por cima do interior.',
        'Continuam aparecendo os bonecos que estão dentro da mesma casa ou de outra casa aberta nesta tela. Ao sair pela porta, todos voltam a aparecer na hora.',
        'Some junto o que é desenhado em volta de quem está escondido: nome, avatar sobre a cabeça ou na borda da tela (players de outros navegadores), mira, leque da escala, pente da arma e o arco do Golpe.',
        'Com o 1º player fora, nada muda: a casa em que outro player local entrou continua aberta e todos os bonecos aparecem.',
        'Vale em todos os Pátios, nos modos local e online.',
      ] },
      { title: 'Pátio: avatares', items: [
        'Qualquer parte do boneco aparecendo na tela já conta como na tela, e o avatar dele fica no canto superior direito. Antes contava o meio do corpo, e um boneco no alto da tela, atrás dos botões do cabeçalho, ficava com o avatar flutuando embaixo dele como se estivesse fora.',
        'O avatar só vai para a borda quando o boneco inteiro saiu da tela, e volta ao canto assim que a primeira parte dele reaparece.',
        'Os avatares do canto ficam sempre juntos: quando um vai para a borda, os de baixo sobem para o lugar dele, cada um com a sua fileira de inventário e os contadores das gaiolas. A fileira de quem saiu continua aparecendo, embaixo das outras, e volta ao lugar junto com o avatar.',
        'No celular em pé, a fileira do primeiro player continua no alto mesmo quando o avatar dele vai para a borda.',
        'Vale em todos os Pátios e modos (local, online, Templo, Campo minado) e para os bots.',
      ] },
    ],
  },
  {
    version: '2.26.0',
    date: '09/12/2026',
    title: 'Pátio: três instrumentos novos, o Didgeridoo (um drone contínuo moldado pela boca e pela voz), o Harpejji (cordas tocadas por toque num braço em volta dela) e o Synth de mão (o estado do boneco muda o timbre em vez do volume); Notas cromáticas por estado em qualquer instrumento; as bolinhas musicais dos aliens se fundem em bolas de geleia que um tiro de arma estoura; bots com IA no lobby (seguir, musical e danoso, do nível 1 ao 5); e o Modo editor não tira mais ninguém de dentro das casas',
    groups: [
      { title: 'Pátio: bolas de notas', items: [
        'Uma nota rebatida que bate em outra bolinha musical (uma que ainda vem do alien, outra rebatida ou uma bola já formada) gruda nela: as duas viram uma bola maior, com um efeito de geleia enquanto uma afunda na outra.',
        'A bola passa a vagar devagar na direção da soma dos dois movimentos. De frente uma para a outra, ela quase para.',
        'É cumulativo: cada nota rebatida na bola aumenta o tamanho dela, muda o rumo e fica guardada lá dentro, à vista, na cor da nota. Quanto maior, mais devagar. Duas bolas que se encontram também viram uma.',
        'A bola flutua sem afundar no chão e some 12 s depois da última nota que recebeu; nos últimos instantes ela treme e desbota.',
        'Tiros de armas de dano físico e explosões estouram a bola: as notas guardadas tocam uma depois da outra e saem voando em roda, a primeira na direção do tiro. Cada uma vale como uma nota rebatida (enche metade da harmonia do alien ou zumbi que acertar, afina a voz da Entidade).',
        'O mesmo tiro estoura a bolinha que o alien acabou de atirar: ela é anulada e a nota dela segue voando para onde o tiro ia.',
        'As notas soltas por um estouro não grudam de novo. Notas de instrumentos não estouram nada.',
        'Nas fases de notas, a bolinha que foi engolida por uma bola ou estourada por um tiro conta como anulada: sem pontos e sem perder o combo.',
        'Vale em todos os modos do Pátio (nas fases de notas, inclusive as do Templo, nas Entidades e nas notas dos pássaros) e para todos os players locais. No Pátio online, os outros veem a bola da fase crescer.',
      ] },
      { title: 'Pátio: cabeçalho e entrada', items: [
        'No celular e no tablet, os botões do cabeçalho ficam mais juntos: 4 px entre eles (antes 8) e os mesmos 4 px até as bordas da tela, dos lados e em cima.',
        'O Pátio agora abre no modo Online por padrão. Quem já escolheu Local no switch do portal do globo continua entrando em Local.',
        'O botão do globo pergunta “Voltar ao globo?” antes de sair do Pátio, com Sim e Não.',
        'Vale em todos os Pátios, nos modos local e online.',
      ] },
      { title: 'Pátio: Didgeridoo', items: [
        'Novo Didgeridoo, o tubo australiano de eucalipto, com som de didgeridoo de verdade gravado (três intensidades). Ele tem uma nota só, o drone: a tônica da zona, bem grave (de Lá1 a Sol♯2).',
        'Segurar Atirar mantém o drone, e nada que a mira faça ataca a nota de novo: a mira só muda o timbre. Nova escala Didgeridoo, com o drone no meio e dois anéis: longe, a Boca realça um harmônico do drone (só os que são notas da escala da zona); perto, a Voz canta dentro do tubo uma nota do acorde da tônica, que bate contra o drone.',
        'Cada célula em que a mira entra solta uma nota pequena e rápida daquela altura, no máximo 8 por segundo. Girar a mira pelo anel vira ritmo.',
        'Respiração circular: inspirar não para o drone. Recarregar com a nota soando inspira (o som fica mais baixo e fechado por um instante): no tempo, o fôlego volta inteiro; fora do tempo, 60%. Sem ar ela inspira sozinha e recupera só um terço.',
        'A cada inspiração a nota grande do drone é solta e outra começa. Quanto mais tempo ela soou, mais harmoniza (de 40% a 100% em um fôlego de 6 s), e solta no tempo ganha o bônus do tempo.',
        'Toot: segurar Correr com a nota soando troca o drone pela nota soprada mais forte, uma décima acima, fina e veloz. Soltar Correr devolve o drone, ligado. Pulo e mira não mudam a nota, e o toot nunca soa abaixo de Forte.',
        'O Golpe com o Didgeridoo late (gravação de um latido no tubo).',
        'Itens → Música ganhou Respiração circular (para qualquer nota sustentada com Fôlego) e Toot; Escalas → Didgeridoo ganhou Voz até, onde termina o anel da voz.',
        'Fora da prateleira do Pátio padrão: entra por Suporte no Modo editor (Instrumentos), Baú (Um instrumento) ou Item solto, e fica na estante dos metais da Sala de armas e instrumentos. O limite do inventário passou de 43 para 46 itens, com o Didgeridoo, o Harpejji e o Synth de mão.',
        'Vale em todos os modos do Pátio e para todos os players locais.',
      ] },
      { title: 'Pátio: Harpejji', items: [
        'Novo instrumento de Cordas, o Harpejji, com som próprio de corda elétrica tocada por toque.',
        'Escala nova, Harpejji: um braço de cordas em volta dela. A direção da mira escolhe a corda (cada corda um tom inteiro acima da vizinha, no sentido horário a partir de baixo) e a distância da mira escolhe o traste (cada anel para fora, um semitom acima). São 12 cordas e 4 trastes, com todas as 12 notas; as casas da escala da zona aparecem coloridas pelo grau.',
        'Segurar Atirar deixa a nota soando. Mudar de traste na mesma corda emenda a nota sem ataque (ligadura); passar para outra corda é um toque novo.',
        'Bend: com a nota segurada, girar a mira para o lado, sem sair da corda, sobe a nota até um semitom.',
        'Acordes pelo estado: Chocando toca três notas e Agachado duas, num desenho de acorde montado a partir da casa da mira, dentro do tom da zona.',
        'Parada, andando, correndo ou pulando, ela só toca notas da escala da zona: a casa de fora toca a nota da escala mais próxima. Chocando ou Planando (no ar segurando o pulo), todas as notas cromáticas ficam liberadas.',
        'O Harpejji entra por Suporte (Modo editor → Instrumentos), Baú ou Item solto, e já está na Sala de armas e instrumentos. Cordas e Trastes do braço ficam em Escalas → Harpejji → Forma.',
      ] },
      { title: 'Pátio: avatares', items: [
        'Cada boneco tem um avatar só na tela. Quando o boneco de um player local sai da tela, o avatar dele desliza do canto superior direito até a borda da tela do lado onde o boneco está, com uma seta apontando para ele, e acompanha o boneco ao longo da borda.',
        'Quando o boneco volta para a tela, o avatar desliza de volta ao canto. Antes aparecia um segundo avatar na borda enquanto o do canto continuava lá.',
        'Vale também para o primeiro player, quando a câmera é levada para longe dele. O inventário e os contadores das gaiolas continuam no canto.',
        'Vale em todos os Pátios e modos (local, online, Templo, Campo minado). Os players de outros navegadores continuam com o avatar sobre a cabeça ou na borda, um de cada vez.',
      ] },
      { title: 'Pátio: painel do Modo editor', items: [
        'O painel do Modo editor agora abre fixo em qualquer aparelho: embaixo nas telas em pé (celular e tablet na vertical, janela estreita) e à direita nas telas largas (desktop, celular e tablet deitados). Antes, no celular e no tablet ele abria flutuante.',
        'Girar o aparelho com o painel aberto leva o painel para o lado da nova orientação. Escolher outro lado nos botões do título vale só para a orientação em que você está; soltar o painel (flutuante) vale nas duas.',
        'Quem já fixou, soltou ou redimensionou o painel neste navegador continua com o que escolheu. Vale nos modos local e online.',
      ] },
      { title: 'Pátio: Notas cromáticas', items: [
        'Novo ajuste em Itens → Música, para qualquer instrumento: Notas cromáticas. Desligado, uma nota fora da escala da zona toca a nota da escala mais próxima. Ligado, o instrumento toca tudo o que a escala dele tem, como antes.',
        'O ajuste também pode mudar por estado em Itens → Dinâmica pelo estado (por exemplo, ligado só Chocando).',
        'Piano de cauda: as notas de fora da escala agora só tocam com Chocar apertado. Nos outros estados, a casa de fora toca a nota da escala mais próxima e aparece mais apagada na estrela.',
        'Os outros instrumentos continuam como estavam, com as Notas cromáticas ligadas.',
      ] },
      { title: 'Pátio: Synth de mão', items: [
        'Instrumento novo, da família Sintetizadores: um synth de bolso segurado nas duas asas. Segurar Atirar segura a nota, com Ligadura ao passar para outra célula da escala.',
        'Nele o que o boneco está fazendo muda o timbre, não o volume: todos os estados tocam no mesmo volume.',
        'Chocando o filtro fica quase fechado sobre o sub-grave; agachado o som é escuro e ressonante; andando ou correndo agachado o LFO abre e fecha o filtro no tempo da música (o wah).',
        'Parado é o som do próprio instrumento; andando e correndo o filtro abre e o LFO entra; pulando cada nota estala; planando e voando os osciladores se abrem e a nota vai para o eco; no slide tudo aberto com distorção.',
        'Uma nota segurada acompanha o boneco: segure a nota e pule, agache ou deslize para ouvir o som se transformar sem tocar de novo.',
        'O LFO e o eco seguem o andamento da zona: o LFO em ciclos por tempo e o eco a cada três quartos de tempo.',
        'Itens → Synth tem os nove números do som (corte, ressonância e envelope do filtro, profundidade e velocidade do LFO, desafinação dos osciladores, sub-oscilador, distorção e eco). Em Dinâmica pelo estado, o + de cada estado oferece esses números. Tudo entra no Salvar no game, no Salvar no Pátio e no Reverter para o padrão.',
        'Qualquer instrumento pode usar esse som: escolha Synth em Itens → Música → Som e os mesmos números aparecem para ele.',
        'Na mira, o disco em volta da retícula mostra o quanto o filtro está aberto no lugar do volume.',
        'O Synth de mão entra por Suporte (Modo editor → Instrumentos), Baú ou Item solto, e já está na estante da Sala de armas e instrumentos.',
        'Vale para todos os players locais no Parquinho, Templo e Vila. No online, os outros ouvem as notas com o som padrão do Synth.',
      ] },
      { title: 'Pátio: bots com IA no lobby', items: [
        'O painel do lobby ganhou a linha “Adicionar bot”: chega um player local que a IA controla, com a própria galinha, o próprio inventário e os próprios itens. Conta entre os até 4 players locais do computador.',
        'Nova coluna Bot / Level, à esquerda de Primary keyboard, em cada player local depois do primeiro. O checkbox liga o bot; ligado, vira o ícone do modo, e cada clique passa ao próximo: seguir (perninhas), musical (nota), danoso (pistola) e desligado.',
        'O número ao lado do ícone é o nível, de 1 a 5: cada clique sobe um e, depois do 5, volta ao 1. No 1 o bot faz tudo com calma e dá poucos tiros; do 2 ao 4 fica mais ligeiro e atira mais; no 5 reage quase na hora, corre sempre e atira rápido e com mira certeira.',
        'Enquanto é bot, os inputs daquela linha ficam desativados (os que ele tinha voltam para o Player 1) e ele não recebe Edit mode.',
        'Seguir: fica por perto do Player 1 como os pintinhos, mas com mais distância e mais acaso (passos sozinho, um pulinho à toa), e pula e bate asas para chegar onde ele está, descendo pelos pisos quando ele está embaixo.',
        'Musical: além de seguir, vai até os instrumentos que encontra por perto, pega, equipa e toca frases de notas; com um alien ou zumbi à vista, as notas vão nele.',
        'Danoso: além de seguir, vai até as armas de fogo por perto (Pistola, Submetralhadora, Rifle, Escopeta, Sniper, Lança-foguetes), pega, equipa e atira em aliens, zumbis e mortos-vivos que ele vê; recarrega sozinho.',
        'Vale em qualquer Pátio, no Local e no Online (lá os outros veem o bot como uma das galinhas deste computador).',
      ] },
      { title: 'Pátio: Modo editor dentro das casas', items: [
        'Ligar o Modo editor não tira mais ninguém de dentro da casa: quem está no interior continua lá, com a casa aberta, e dá para arrastar um Suporte, Item solto, Baú ou portal direto para dentro dela.',
        'Com o Modo editor ligado, a porta continua funcionando: Usar em frente a ela entra e sai da casa.',
        'Vale em todos os Pátios, para todos os players locais e no online.',
      ] },
      { title: 'Pátio: painel do lobby', items: [
        'No celular, o botão de fechar (X) do painel do lobby aparece sempre, no canto direito; antes ficava cortado para fora do painel.',
        'O título “Players” saiu do topo do painel. Em telas ainda mais estreitas, os controles do topo (Local / Online, Amigos e o contador) passam para a linha de baixo, e o X continua no canto.',
        'Amigos agora é uma aba dentro do painel do lobby: o botão “Amigos”, ao lado de Local / Online, troca a lista de players pela de amigos (adicionar, aceitar e chamar para o lobby) e volta com outro clique. O botão de amigos do cabeçalho do Pátio e o painel separado saíram.',
        '“Público” passou para o fim da lista do painel, depois de “Copiar link de convite” (só no online, e só o dono do lobby muda).',
        'No online, o botão do lobby no cabeçalho mostra “Online (X)”, com X sendo o número de players no lobby. No local, o ícone do botão “Local” é uma bolinha cinza, no lugar do símbolo de wifi riscado.',
      ] },
      { title: 'Pátio: Modo editor', items: [
        'No celular e no tablet, os cartões do painel do Modo editor (casas, árvores e todos os elementos) só são arrastados pela miniatura. Tocar no nome ou no resto do cartão e deslizar rola a lista, que antes só rolava pelo espaço estreito entre os cartões.',
        'Um toque em qualquer parte do cartão de uma casa ou árvore continua abrindo o criador. Com o mouse, o cartão inteiro continua arrastando.',
      ] },
    ],
  },
  {
    version: '2.25.0',
    date: '08/12/2026',
    title: 'Primeira Entidade no Pátio: A Vigia, um rosto gigante de 35 partes soltas que dorme em pixel sobre a Fogueira da Miração e, acordada, é afinada com as próprias notas rebatidas de volta; Modo editor do Pátio: no computador, o painel já abre fixo à direita',
    groups: [
      { title: 'Pátio: Entidades', items: [
        'Novo elemento Fogueira da Miração (Modo editor → Música): sobre ela flutua A Vigia na forma pixel, pequena, balançando no tempo da música.',
        'Três golpes na forma pixel a acordam: na Expansão os pixels se espalham e as 35 partes do rosto chegam voando até montarem o rosto gigante, feito a partir da ilustração da artista.',
        'Cada parte tem vida própria: flutua no seu ritmo, pulsa na batida, as folhas balançam como pêndulos, os olhos piscam e as faixas do capuz giram em volta da cabeça.',
        'A Vigia não morre, é afinada. Sete partes são vozes (olhos, boca, nariz, bochechas e o terceiro olho): elas se revezam atirando notas que chegam em você no tempo da música.',
        'Rebata as notas com qualquer golpe e mire na parte que canta: cada nota dela que volta enche o anel de harmonia da parte. Anel cheio, a parte fica afinada, brilha e para de atirar. Só as notas da própria Entidade contam.',
        'A cada parte afinada o compasso fica mais cheio de notas. O terceiro olho só abre quando as outras seis vozes estão afinadas.',
        'Ecos: três cópias pequenas em pixel circulam o rosto e engolem a nota rebatida que encontram. O eco atingido some e volta dois compassos depois.',
        'Nota perdida: a voz que atirou perde metade de uma nota de harmonia e o rosto se abre por um instante, mostrando o vazio atrás das partes.',
        'Todas as vozes afinadas: fogos, o rosto se desmancha e volta à forma pixel, agora com brilho dourado. Dá para acordá-la de novo.',
        'Se ninguém ficar por perto por 5 s, ela se recolhe na forma pixel e perde a afinação.',
        'Vale em todos os modos do Pátio e para todos os players locais. No online, por enquanto, cada navegador vê e joga a sua própria Vigia.',
      ] },
      { title: 'Pátio: Modo editor', items: [
        'No computador, o painel do Modo editor agora abre fixo à direita da tela por padrão, com o Pátio ocupando o espaço ao lado. No celular e no tablet ele continua abrindo flutuante.',
        'Quem já escolheu fixar ou soltar o painel neste navegador continua com a sua escolha; os botões de Fixar no título do painel seguem valendo.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
