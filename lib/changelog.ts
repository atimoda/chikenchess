export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.41.1',
    date: '28/12/2026',
    title: 'Configurações do Pátio em abas',
    groups: [
      { title: 'Pátio · Configurações do Pátio', items: [
        'Os títulos amarelos agora ficam lado a lado no topo, como abas: o escolhido aceso, os outros apagadinhos. O painel mostra um assunto por vez.',
        'O que ficava solto no começo do painel (limites, zoom, brilho dos itens, vagalumes) está na aba Geral, a primeira.',
        'Paleta de cores agora se chama Cores, e Neve caindo, Neve.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
