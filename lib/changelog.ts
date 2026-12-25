export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.40.0',
    date: '25/12/2026',
    title: 'Aliens do botão atiram nos players',
    groups: [
      { title: 'Pátio · Aliens', items: [
        'Os aliens chamados pelo botão Aliens agora atiram: 2 notas a cada 4 batidas, também nos Pátios que já existem. Para mudar ou desligar, use Notas por compasso no Editar do botão.',
        'Hordas com a Altura muito grande também alcançam os players com as suas notas.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
