export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.40.1',
    date: '26/12/2026',
    title: 'Golpes em zumbis mais leves no celular',
    groups: [
      { title: 'Pátio · Desempenho', items: [
        'O clarão branco do zumbi que leva um golpe ficou muito mais leve de desenhar, com a mesma aparência. Brigas com vários zumbis devem travar menos, principalmente no celular.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
