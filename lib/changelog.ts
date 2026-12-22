export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.38.0',
    date: '22/12/2026',
    title: 'Chuva, vento, furacão e raios no Pátio, e capturas animadas',
    groups: [
      { title: 'Tempo e clima no Pátio', items: [
        'O dia do Pátio pode correr sozinho, com a duração que você escolher (15 minutos por padrão). Fica em Configurações do Pátio, Tempo e clima.',
        'Chuva, chuva torrencial, vendaval e furacão acontecem de tempos em tempos, cada um com a sua chance. O botão Testar mostra na hora.',
        'A chuva chega camada por camada, do fundo do cenário até a frente, e abafa todo o som do jogo. O ângulo muda com o vento.',
        'Tipos de chuva: água, ácida (queima), de notas (toca na escala da zona), granizo (quebra notas e machuca um pouco) e de ovos (escorrega). Cada uma muda o som do jogo do seu jeito.',
        'As rajadas empurram bonecos e projéteis conforme o peso: tiros pouco, notas dos aliens mais, notas dos instrumentos muito mais.',
        'O furacão faz bonecos e projéteis girarem em torno dele até serem arremessados.',
        'Raios caem nas tempestades e têm 3% de chance de atingir um boneco sem teto. A chance vai de 0 a 100%.',
        'A Entidade da Fogueira da Miração traz chuva enquanto está acordada. Dá para trocar ou desligar em cada Fogueira.',
      ] },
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
