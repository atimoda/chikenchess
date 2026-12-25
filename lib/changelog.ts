export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.39.1',
    date: '25/12/2026',
    title: 'Atalhos de edição ao lado do lápis no Pátio',
    groups: [
      { title: 'Pátio · Atalhos de edição', items: [
        'Quem pode editar o Pátio vê três atalhos à direita do lápis: Zonas, Configurações do Pátio e Config de Itens (armas, golpes e instrumentos). Com o painel do Modo editor aberto, cada um abre a aba dele ali; com o painel fechado, abre num popup. Apertar de novo fecha.',
        'Zonas ganhou um popup próprio, com o nível da camada e os cartões de Música para arrastar até o Pátio.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
