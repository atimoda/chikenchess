export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.42.1',
    date: '29/12/2026',
    title: 'As fases da campanha ganham um bloco próprio nos Playgrounds',
    groups: [
      { title: 'Pátio · Playgrounds', items: [
        'Bloco novo, Campanha, logo abaixo de Destaques: as fases das cidades ficam juntas nele, da mais antiga para a mais nova, e deixam de se misturar em Destaques e Salvos.',
      ] },
      { title: 'Pátio · Modo editor', items: [
        'No Destino de um portal, as fases da campanha ficam num grupo Campanha, no fim da lista de Pátios.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
