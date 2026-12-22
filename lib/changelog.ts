export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.37.1',
    date: '22/12/2026',
    title: 'Capturas animadas, seleção na Partitura e brilho azul no LAB',
    groups: [
      { title: 'Partida e Partitura', items: [
        'A peça capturada sai da sua casa e encolhe até chegar ao lugar dela na fileira de capturas.',
        'Selecionar pelo tabuleiro ou pelo nome marca a faixa com uma borda branca e liga a casa diretamente ao instrumento na Partitura.',
        'Um clique no nome seleciona a peça, toca a amostra e liga a faixa se preciso. Outro clique desmarca. Um duplo clique silencia.',
        'O alto-falante substitui o M na lista. Passe o mouse sobre ele para ouvir a amostra ou clique para ligar e desligar a faixa. O hover no nome mostra só a conexão.',
      ] },
      { title: 'ChckChss LAB', items: [
        'O popup de abertura do ChckChss LAB agora tem um brilho em feixes azuis girando lentamente atrás do painel, inspirado no clarão do portal da seleção de personagem.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
