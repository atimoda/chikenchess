export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.38.1',
    date: '24/12/2026',
    title: 'Toda peça toca no primeiro clique',
    groups: [
      { title: 'Partida', items: [
        'O primeiro clique numa peça sempre toca o som dela. Antes, em várias peças, só o segundo clique soava.',
        'Se o som ainda estiver carregando, ele toca assim que ficar pronto, mesmo que você já tenha soltado a peça.',
        'As peças com sons que crescem do silêncio, como o Riser de ruído de Goa, agora são ouvidas no clique.',
        'Vale na campanha, no online, no Criativo e na prévia dos kits no lobby.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
