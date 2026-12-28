export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.41.1',
    date: '28/12/2026',
    title: 'Largar um item arrastando do inventário',
    groups: [
      { title: 'Pátio · Inventário', items: [
        'Arraste um item para fora da barra do inventário e solte: ele é arremessado com a força mínima, na direção do ponto em que você soltou. Dá para pegar de volta no chão.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
