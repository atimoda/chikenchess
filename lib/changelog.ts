export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.44.0',
    date: '30/12/2026',
    title: 'Prelúdios no globo e partitura em movimento',
    groups: [
      { title: 'Globo · Música', items: [
        'A Chi D’Angola agora alterna entre o órgão de Bach e o piano de Scriabin. Toque nela para escolher um prelúdio ou deixar no aleatório.',
        'Ative Mostrar partitura para acompanhar as duas pautas acima dela. As notas acendem enquanto soam. Tocar no instrumento pausa ou continua a música.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
