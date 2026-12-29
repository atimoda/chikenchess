export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.42.1',
    date: '29/12/2026',
    title: 'Todo clique toca, e o tamanho de cada item no boneco',
    groups: [
      { title: 'Pátio · Instrumentos', items: [
        'Todo clique em Atirar toca a nota. Antes, um personagem com pouca habilidade no instrumento falhava alguns cliques e travava por um instante. Ele continua desafinando e com a nota mais fraca.',
        'Tamanho no boneco: em Itens → Desenho, cada instrumento e arma tem o seu tamanho na mão, de 0,4 a 3 vezes. A saída do tiro e as mãos acompanham.',
        'O Synth de mão ficou 60% maior na mão do boneco.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
