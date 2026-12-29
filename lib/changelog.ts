export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.42.1',
    date: '29/12/2026',
    title: 'Habilidades em degraus, todo clique toca e o tamanho de cada item no boneco',
    groups: [
      { title: 'Escolha de personagem', items: [
        'As habilidades grudam nos degraus dos níveis, de Desastre a Virtuoso. Cada nível que uma sobe, outra desce, e vice-versa.',
        'A soma ficou menor: quem tem uma habilidade em Virtuoso fica com duas em Iniciante, e não mais em Avançado. A Especialidade de todos os personagens foi recalculada, mantendo a mais forte de cada um.',
        'Os nomes e os níveis das habilidades só aparecem com um personagem escolhido, e somem aos poucos quando nenhum está.',
        'As habilidades voltaram ao losango, o mesmo formato dos personagens.',
        'O painel não muda mais de altura quando a linha de personagens da classe aparece.',
      ] },
      { title: 'Pátio · Instrumentos', items: [
        'Todo clique em Atirar toca a nota. Antes, um personagem com pouca habilidade no instrumento falhava alguns cliques e travava por um instante. Ele continua desafinando e com a nota mais fraca.',
        'Tamanho no boneco: no Modo editor, em Config de Itens → Desenho, cada instrumento e arma tem o seu tamanho na mão, de 0,4 a 3 vezes. A saída do tiro e as mãos acompanham.',
        'O Synth de mão ficou 60% maior na mão do boneco.',
        'Níveis de habilidade: no Modo editor, ao lado do Config de Itens, uma aba nova ajusta o que cada nível, de Desastre a Virtuoso, faz com os instrumentos: cadência, velocidade, alcance, dano, espalhamento, recarga, desafinação e golpe. Vale para todos os instrumentos e dá para salvar no Pátio ou no game.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
