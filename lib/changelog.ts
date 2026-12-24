export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.39.0',
    date: '24/12/2026',
    title: 'Aberturas das fases mais curtas e poéticas',
    groups: [
      { title: 'Campanha', items: [
        'Toda fase da campanha agora abre com quatro frases em vez de cinco. Quase todas foram reescritas, nos oito idiomas.',
        'O botão com a última frase aparece bem mais cedo: 2 segundos depois da frase anterior (antes, 4,5).',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
