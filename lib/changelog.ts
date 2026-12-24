export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.38.1',
    date: '24/12/2026',
    title: 'Trombone com a escala espelhada à esquerda e a nota saindo na direção da mira',
    groups: [
      { title: 'Pátio · Trombone', items: [
        'Mirando do lado esquerdo do boneco, a escala Vara fica espelhada: o pedal (a nota mais grave) em cima e a 8ª parcial embaixo; do lado direito continua o grave embaixo.',
        'Correção: a nota do Trombone e do Trombone baixo às vezes saía alguns graus abaixo ou acima da mira, sempre do mesmo tanto, quando a vara parava entre duas posições afinadas. Agora ela sai sempre na direção da mira; só a afinação acompanha a vara.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
