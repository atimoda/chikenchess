export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.40.0',
    date: '25/12/2026',
    title: 'Duelo em Paris, o primeiro playground de campanha',
    groups: [
      { title: 'Campanha · Playgrounds', items: [
        'Novo playground de Paris 1913, Duelo em Paris: um parque ao amanhecer com a torre ao fundo, espadas de esgrima, uma pista de duelo e um mestre de armas que ensina os golpes. O botão ZUMBIS chama adversários para quem veio sozinho.',
        'No fim da avenida, a mesa já vem pronta com a partida da fase. Vencer o bot ali conquista a cidade no mapa.',
        'O popup de Paris 1913 ganhou o botão Playground. As outras cidades ganham o seu aos poucos.',
      ] },
      { title: 'Pátio · Modo editor', items: [
        'Novo modelo em Energia → Torres: Torre de ferro.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
