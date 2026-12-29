export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.42.1',
    date: '29/12/2026',
    title: 'Violão do Rio: o brilho volta a cada nota certa',
    groups: [
      { title: 'Campanha · Rio de Janeiro 1960', items: [
        'No braço do violão, cada nota certa faz o brilho correr de novo nas que ainda faltam, para achar as próximas.',
        'No Modo editor, o Braço do violão ganhou a opção Brilho a cada acerto, em Ajuda.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
