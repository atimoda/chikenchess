export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.41.1',
    date: '28/12/2026',
    title: 'Globo e portais mais limpos',
    groups: [
      { title: 'Globo e portais', items: [
        'Em todos os portais, o título aparece só como texto: o fundo e a borda surgem ao passar o mouse ou clicar. O online / local fica sem moldura, só com as palavras e o botão no meio.',
        'No globo, os botões Gravar, Preferências e Sobre brilham ao passar o mouse, como os outros do cabeçalho.',
        'A lista de lobbies do globo não tem mais o título Lobbies públicos. A lista completa continua na aba Lobbies, pelo botão Amigos.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
