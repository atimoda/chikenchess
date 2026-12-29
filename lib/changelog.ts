export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.42.0',
    date: '28/12/2026',
    title: 'Rio de Janeiro 1960, xadrez normal nas mesas do Pátio, Clavemusicum e Bach ao órgão no globo',
    groups: [
      { title: 'Campanha · Rio de Janeiro 1960', items: [
        'Uma fase nova na calçada da praia: um violão gigante com todas as notas de Fá maior no braço. Elas aparecem dedilhadas, da sexta corda à primeira, um bloco de cor por vez.',
        'Depois uma nota toca, um brilho corre pela borda das notas iguais e você toca todas elas, com clique, toque ou Usar em cima do braço. São sete rodadas, uma para cada grau.',
        'Nota errada soa, treme e racha o braço. Na décima ele cai em pedaços, e Tentar de novo encaixa tudo no lugar.',
        'Quem acha todas ganha uma Chave, que sai da boca do violão.',
      ] },
      { title: 'Pátio · Mesa de xadrez', items: [
        'As mesas agora começam uma partida de xadrez normal: só o tabuleiro e as peças capturadas, sem cartas, ovos, painéis nem música.',
        'O ChickenChess fica trancado (o cadeado embaixo do tampo) até alguém usar uma Chave na mesa. Depois de aberta, um slam no meio do tampo troca o jogo da próxima partida.',
        'Toda partida em andamento aparece num tabuleiro em cima da mesa, para quem estiver no Pátio. Usar perto da mesa abre o tabuleiro grande para assistir.',
        'Ganhar, empatar e perder dão Piks: mais contra um bot do que contra um amigo, e mais em ChickenChess. A Chave de ouro e os ovos de ouro só saem de ChickenChess.',
        'Ganhar e perder também dão uma peça de roupa cada, uma vez. Contra um bot: Coroa de rei e Rei tombado no xadrez normal, Coroa de ovo e Ovo frito no ChickenChess. Contra um amigo: Óculos xadrez e Tênis xadrez.',
        'No computador, o ChickenChess abre com o tabuleiro acima dos bonecos, o Mixer à esquerda, a Partitura à direita e as cartas do lado em que você está sentado. Os dois contadores de ovos ficam embaixo, com o rosto de quem está em cada banquinho.',
        'No Modo editor, cada mesa escolhe se o ChickenChess começa trancado e a dificuldade do bot.',
      ] },
      { title: 'Campanha · Düsseldorf 1970', items: [
        'O Baterista espera na mesa da fase e pede a Chave para jogar ChickenChess, dificuldade média. Quem salva Pig na fábrica ganha uma. Sem a Chave, ele aceita um xadrez normal.',
        'Só a vitória no ChickenChess conquista Düsseldorf.',
      ] },
      { title: 'Campanha', items: [
        'O Zelador de Dortmund convida para um xadrez normal, fácil, valendo a boina dele. Vencer essa partida conquista a cidade.',
        'Vencer o desafio de uma fase solta uma Chave.',
        'Cada NPC que desafia tem o seu jogo e a sua dificuldade, no Modo editor. Um deles pode pedir a Chave para jogar ChickenChess e, sem ela, oferecer um xadrez normal.',
      ] },
      { title: 'Partidas', items: [
        'A animação da peça capturada foi refeita para não derrubar os quadros por segundo, em todos os modos.',
      ] },
      { title: 'Pátio · Clavemusicum', items: [
        'Instrumento fixo novo: um cravo italiano com banqueta e 31 teclas por oitava, em vez de 12. Fica no Modo editor, em Elementos → Música.',
        'As teclas dão a volta no boneco: brancas inteiras perto dele e as pretas divididas em fileiras, com C♯ e D♭ em teclas separadas. As da escala da zona têm borda dourada.',
        'Cada posição toca um acorde a partir da tecla clicada: maior pulando, sétima harmônica correndo, menor agachado, neutro voando, nona harmônica chocando e outros. Parado e andando sai uma nota só.',
        'Arrastar com Atirar segurado toca cada tecla por onde passa. Correndo, o acorde sai junto, no sentido do arraste.',
        'Olhar pra cima troca o registro: médio, agudo e grave. Golpe ou Usar levanta; Pular não.',
        'O acorde de cada posição muda em Itens → Dinâmica pelo estado → Acorde, com 25 opções.',
        'Som novo, Cravo, gravado de um cravo de verdade. Dá para escolher em qualquer instrumento.',
      ] },
      { title: 'Pátio · Baixo elétrico', items: [
        'Chocando, o baixo toca abafado com a palma: uma nota curta e surda, com um campo de força em volta do boneco que empurra notas e inimigos para longe dele.',
        'Correndo com Atirar segurado, o baixo toca em galope, uma colcheia e duas semicolcheias por tempo, junto com a música. O Galope pode ser ligado em qualquer instrumento, em Itens → Música.',
      ] },
      { title: 'Globo', items: [
        'Em cima do portal, uma lousa mostra o Placar da semana: os cinco players com mais pontos nas mesas de xadrez. Partidas online entre dois players com conta valem 10 pontos na vitória, 5 no empate e 3 na derrota.',
        'À direita do Cofre, uma Chic Polonesa toca ao órgão o Prelúdio em mi bemol menor de Bach (BWV 853), com as notas originais. As asas vão às teclas e os tubos acendem com as notas que soam.',
        'Clicar no órgão para a música, e outro clique continua de onde parou. O volume é o Ambiente do mixer.',
      ] },
      { title: 'Globo e portais', items: [
        'Em todos os portais, o título aparece só como texto: o fundo e a borda surgem ao passar o mouse ou clicar. O online / local fica sem moldura, só com as palavras e o botão no meio.',
        'No globo, os botões Gravar, Preferências e Sobre brilham ao passar o mouse, como os outros do cabeçalho.',
        'A lista de lobbies do globo não tem mais o título Lobbies públicos. A lista completa continua na aba Lobbies, pelo botão Amigos.',
      ] },
      { title: 'Pátio · Inventário', items: [
        'Arraste um item para fora da barra do inventário e solte: ele é arremessado com a força mínima, na direção do ponto em que você soltou. Dá para pegar de volta no chão.',
      ] },
      { title: 'Pátio · Configurações do Pátio', items: [
        'Os títulos amarelos agora ficam lado a lado no topo, como abas: o escolhido aceso, os outros apagadinhos. O painel mostra um assunto por vez.',
        'O que ficava solto no começo do painel (limites, zoom, brilho dos itens, vagalumes) está na aba Geral, a primeira.',
        'Paleta de cores agora se chama Cores, e Neve caindo, Neve.',
      ] },
      { title: 'Pátio · Modo editor', items: [
        'O Braço do violão está no grupo Cenário, com o número de rodadas e de erros até quebrar.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
