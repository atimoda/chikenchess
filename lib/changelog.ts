export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.40.0',
    date: '25/12/2026',
    title: 'Mais espaço entre os bonecos e o inventário no Pátio',
    groups: [
      { title: 'Pátio · Espaço abaixo do chão', items: [
        'Em computador e tablet, o chão fica 30 px mais alto na tela, com mais espaço entre os bonecos e os itens do inventário. No celular nada muda.',
        'Cada Pátio pode ter o seu espaço: quem edita o Pátio ajusta em Configurações do Pátio → Espaço abaixo do chão (o padrão passou de 100 para 130 px).',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
