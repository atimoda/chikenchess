export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.36.1',
    date: '21/12/2026',
    title: 'Cores e percussão na abertura da campanha',
    groups: [
      { title: 'Entrada na cidade', items: [
        'A tela de frases começa na cor do pin da cidade e escurece aos poucos até chegar ao preto em 5 segundos.',
        'Ao tirar o mouse ou deslizar o dedo para fora do botão sem clicar, você ouve um bumbo grave e continua na tela de frases.',
      ] },
      { title: 'Globo · Portal', items: [
        'Na tela de escolha de personagem e habilidades, o botão Jogar foi para o lado direito do boneco grande, centralizado verticalmente com ele (com 40 px de espaço), deixando o boneco no centro do painel.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
