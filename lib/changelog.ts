export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.39.1',
    date: '25/12/2026',
    title: 'Atirar interrompe o golpe segurado',
    groups: [
      { title: 'Pátio · Golpe', items: [
        'Com o golpe segurado no clique direito, apertar Atirar interrompe o golpe na hora e o tiro sai. Quando o tiro termina e você solta Atirar, o golpe volta se o clique direito continua segurado. Vale para armas e instrumentos, e também no toque, no teclado e no gamepad.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
