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
      { title: 'Campanha · Classical', items: [
        'Nova cidade: Dortmund 1966, com uma valsa vienense original para orquestra inteira. Os violinos cantam o tema, os violoncelos têm um trio só deles e os metais fecham a noite.',
      ] },
      { title: 'Campanha · Cutscenes', items: [
        'Primeira cutscene da campanha, “A entrega”: Pig, Chi e Ken numa noite de chuva a caminho de Dortmund. Por enquanto ela toca na página /cutscene.',
      ] },
      { title: 'Pátio · Aliens e zumbis', items: [
        'As notas dos aliens só causam dano musical: gastam a barra de música e não tiram mais vida quando ela acaba.',
        'A nota de um alien que passa por um zumbi o deixa mais zumbi: tira a harmonia que você já tinha dado a ele. Só a nota rebatida ou a de um instrumento salva.',
      ] },
      { title: 'Pátio · Notas de defesa e de ataque', items: [
        'Rebater a nota de um alien com um instrumento a transforma em nota de ataque: ela sai com a voz do instrumento, no tom em que a mira dele estava. Rebatida com uma arma, só muda de direção.',
        'A nota de um instrumento que encosta na nota de um alien entra nela, e várias vão se acumulando. O limite fica em Configurações do Pátio → Notas dentro da nota de defesa, de 0 a 24 (padrão 5).',
        'Um tiro de arma de fogo estoura a nota do alien: vazia, vira pó; com notas dentro, elas voam ao redor.',
      ] },
      { title: 'Pátio · Modo editor', items: [
        'Novo modelo em Energia → Torres: Torre de ferro.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
