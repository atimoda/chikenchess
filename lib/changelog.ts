export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.44.0',
    date: '30/12/2026',
    title: 'Repertório no globo e partitura em movimento',
    groups: [
      { title: 'Globo · Música', items: [
        'A Chi D’Angola toca Bach no órgão e seis solos de piano de Scriabin, Chopin, Burgmüller, Schumann e Tchaikovsky. Toque nela para escolher uma obra ou deixar no aleatório. A bolinha verde marca a opção escolhida.',
        'Ative Mostrar partitura para acompanhar as duas pautas em bege claro, sem fundo. A partitura continua visível ao abrir as opções. As notas acendem enquanto soam. Tocar no instrumento pausa ou continua a música.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
