export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.40.2',
    date: '27/12/2026',
    title: 'Quem está dentro, quem está fora',
    groups: [
      { title: 'Pátio · Correções', items: [
        'Inimigos não aparecem mais dentro de uma casa quando estão na rua. Com você dentro, eles vão até a porta e entram um de cada vez, e saem do mesmo jeito atrás de você. Vale em todas as casas e no Domo geodésico, também online.',
        'Mordidas, golpes, tiros e explosões não atravessam mais a parede de uma casa: só acertam quem está do mesmo lado.',
        'O que está dentro do Domo geodésico (Vitrola, Jukebox, Gongo, Alvo de treino, botões, plataformas) não para mais notas, tiros nem bonecos do lado de fora.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
