export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.42.1',
    date: '29/12/2026',
    title: 'Uma Chi D’Angola ao órgão no globo',
    groups: [
      { title: 'Globo', items: [
        'Quem toca o Prelúdio de Bach ao órgão agora é uma Chi D’Angola.',
        'Em cima do órgão, o boneco pisa na madeira e sobe pela diagonal dela, em vez de flutuar.',
        'O logo, o cabeçalho, os números do Cofre e os textos do portal não ficam mais selecionados ao arrastar o mouse. No portal, vale também no Pátio.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
