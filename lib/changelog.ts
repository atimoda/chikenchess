export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.45.1',
    date: '02/01/2027',
    title: 'Revisão dos últimos jogos',
    groups: [
      { title: 'Campanha · Jogos musicais', items: [
        '1958 Chicago: errar a chave do último compasso não trava mais a rodada.',
        '1960 Cairo: cada degrau certo volta a tocar a própria nota, e não a seguinte.',
        '1723 Leipzig: na flauta, uma nota que não está na pauta não conta mais como certa.',
        '1935 Ubud: a última batida de cada rodada toca a nota certa.',
        '1930 Kalamata e 1935 Ubud, online: o vermelho aparece na batida perdida, e não na seguinte.',
      ] },
      { title: 'Pátio', items: [
        'Clicar ou tocar num alvo de um jogo musical ou numa nota do violão vale sempre para ele, mesmo com a plaquinha da tecla de Usar por cima. Antes, apertava outro.',
        'Some a linha vertical fina que aparecia no céu e no chão.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
