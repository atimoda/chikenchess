export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.39.0',
    date: '23/12/2026',
    title: 'Barra de música e Refrão',
    groups: [
      { title: 'Pátio', items: [
        'Todo boneco adulto tem uma barra de música, em qualquer Pátio. Ela sobe quando ele rebate ou anula notas e quando as notas que ele toca acertam inimigos. Desce quando uma nota ou uma mordida o acerta, e pode chegar a zero.',
        'Enquanto há barra, as notas das hordas gastam só a barra. Em zero, passam a tirar vida.',
        'Com a barra cheia começa o Refrão: por 10 segundos as notas que chegam perto voltam sozinhas para os inimigos e o boneco corre mais.',
        'No online, a barra aparece também sobre os bonecos dos outros players.',
        'No painel Personagem, o grupo Barra de música ajusta quanto ela sobe e desce, a duração do Refrão e a velocidade nele.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
