export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.42.0',
    date: '28/12/2026',
    title: 'Bach ao órgão na tela do globo',
    groups: [
      { title: 'Globo', items: [
        'À direita do Cofre, uma Chic Polonesa toca ao órgão o Prelúdio em mi bemol menor de Bach (BWV 853), com as notas originais. As asas vão às teclas e os tubos acendem com as notas que soam.',
        'Clicar no órgão para a música, e outro clique continua de onde parou. O volume é o Ambiente do mixer.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
