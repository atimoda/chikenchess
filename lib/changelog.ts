export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.40.0',
    date: '25/12/2026',
    title: 'Visão Matrix no Pátio com as pílulas vermelha e azul',
    groups: [
      { title: 'Pátio · Visão Matrix', items: [
        'Nova Visão Matrix: o Pátio inteiro passa a ser visto como código verde neon caindo, como o Neo enxerga a Matrix. Galinhas, bichos e itens ficam como o código mais claro, o céu e o cenário escurecem, e a interface (cabeçalho, inventários, controles) continua normal. Entra e sai esmaecendo.',
        'Novas Pílulas no grupo Efeitos do Modo editor: tocar na pílula vermelha liga a Visão Matrix pela Duração escolhida (ou sem fim), tocar na azul desliga. A pílula some ao ser pega e volta depois do tempo de Volta depois de (ou não volta). Cada navegador tem a sua visão e as suas pílulas.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
