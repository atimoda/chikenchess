export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.42.0',
    date: '28/12/2026',
    title: 'Clavemusicum, baixo abafado e em galope, Configurações do Pátio em abas',
    groups: [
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
      { title: 'Pátio · Configurações do Pátio', items: [
        'Os títulos amarelos agora ficam lado a lado no topo, como abas: o escolhido aceso, os outros apagadinhos. O painel mostra um assunto por vez.',
        'O que ficava solto no começo do painel (limites, zoom, brilho dos itens, vagalumes) está na aba Geral, a primeira.',
        'Paleta de cores agora se chama Cores, e Neve caindo, Neve.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
