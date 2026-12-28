export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.42.0',
    date: '28/12/2026',
    title: 'Xadrez normal nas mesas do Pátio e ChickenChess liberado com a Chave',
    groups: [
      { title: 'Pátio · Mesa de xadrez', items: [
        'As mesas agora começam uma partida de xadrez normal: só o tabuleiro e as peças capturadas, sem cartas, ovos, painéis nem música.',
        'O ChickenChess fica trancado (o cadeado embaixo do tampo) até alguém usar uma Chave na mesa. Depois de aberta, um slam no meio do tampo troca o jogo da próxima partida.',
        'Toda partida em andamento aparece num tabuleiro em cima da mesa, para quem estiver no Pátio. Usar perto da mesa abre o tabuleiro grande para assistir.',
        'Ganhar, empatar e perder dão Piks: mais contra um bot do que contra um amigo, e mais em ChickenChess. A Chave de ouro e os ovos de ouro só saem de ChickenChess.',
        'No computador, o ChickenChess abre com o tabuleiro acima dos bonecos, o Mixer à esquerda, a Partitura à direita e as cartas do lado em que você está sentado. Os dois contadores de ovos ficam embaixo, com o rosto de quem está em cada banquinho.',
        'No Modo editor, cada mesa escolhe se o ChickenChess começa trancado e a dificuldade do bot.',
      ] },
      { title: 'Campanha', items: [
        'O Zelador de Dortmund convida para um xadrez normal, fácil, valendo a boina dele. Vencer essa partida conquista a cidade.',
        'Vencer o desafio de uma fase solta uma Chave.',
        'Cada NPC que desafia tem o seu jogo e a sua dificuldade, no Modo editor. Um deles pode pedir a Chave para jogar ChickenChess e, sem ela, oferecer um xadrez normal.',
      ] },
      { title: 'Partidas', items: [
        'A animação da peça capturada foi refeita para não derrubar os quadros por segundo, em todos os modos.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
