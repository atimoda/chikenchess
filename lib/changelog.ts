export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.43.0',
    date: '29/12/2026',
    title: 'A fábrica de mostarda de Düsseldorf ganha o desenho final',
    groups: [
      { title: 'Campanha · Düsseldorf 1970', items: [
        'A fábrica agora é um prédio de tijolo com telhado de serra, luminárias, chaminés, o letreiro Senffabrik e o retrato do porco em néon.',
        'As oito máquinas têm desenho próprio: cinza e tortas fora do tempo, amarelas e acesas no tempo.',
        'Pig é embrulhado aos poucos: um braço desce do teto em cada parada e deixa guardanapo, mostarda, salsinha, laço e rótulo. Na volta, os braços tiram tudo.',
        'A cara de Pig muda com a esteira: medo a caminho da prensa, alegria na volta.',
        'A linha se joga como antes.',
      ] },
      { title: 'Campanha · Pátios', items: [
        'O título dos Pátios da campanha agora traz o ano e a cidade: 1913 Paris - Duelo de esgrima, 1960 Rio de Janeiro - Violão na calçada, 1966 Dortmund - Noite na Ópera e 1970 Düsseldorf - A linha.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
