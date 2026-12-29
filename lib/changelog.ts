export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.42.1',
    date: '29/12/2026',
    title: 'Placar da semana arrastável e botão de som no globo',
    groups: [
      { title: 'Globo', items: [
        'O Placar da semana pode ser arrastado para qualquer lugar da tela, com o mouse ou o dedo, e fica onde você o deixar.',
        'Botão de som no cabeçalho: um clique desliga e outro religa. Vale junto com o Mute do Pátio, então quem muta lá pode ligar o som de novo no globo.',
        'Com o som desligado, os pins, a lista de cidades e os cartões do globo também ficam mudos.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
