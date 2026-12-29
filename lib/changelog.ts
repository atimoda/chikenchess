export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.43.0',
    date: '29/12/2026',
    title: 'Treze jogos musicais, cada um na sua cidade da campanha',
    groups: [
      { title: 'Campanha · Treze fases novas', items: [
        'Havana 1950: a roda gira e você bate nas cinco lâmpadas da clave. Uma contagem mostra a hora de entrar, a lâmpada pisca verde no acerto e vermelha no erro, e cada erro irrita um casal, que sai correndo do salão.',
        'Nova York 1961: um piano na calçada. Escute o acorde e pise nas teclas dele até as quatro vozes fecharem.',
        'Leipzig 1723: as ovelhas pulam numa cerca de cinco arames, que é uma pauta. Leia a altura de cada uma e toque nos sinos ou na flauta.',
        'Chicago 1958: o trem do blues passa por doze compassos. Vire a chave para 1, 4 ou 5 antes de cada desvio.',
        'Tóquio 1991: vários sons tocam juntos e um some. Diga qual vidro ficou mudo.',
        'Santiago del Estero 1960: uma roda da carreta conta dois, a outra conta três, e você bate nas duas.',
        'Lagos 1982: o tambor que fala diz uma frase. Repita se a voz subiu, desceu ou ficou.',
        'Nova Orleans 1953: mova a vara do trombone até o rio parar de tremer. Água parada é nota afinada.',
        'Veneza 1725: escute duas notas e escolha a pedra que fecha a ponte entre elas. O violino também responde.',
        'Copenhague 1869: cada lampião pede uma força. Forte demais, a neve desce o morro.',
        'Kalamata 1930: a dança de sete tempos, um passo comprido e dois curtos.',
        'Cairo 1960: monte a escada de cada escala com pedras de meio tom, um tom e um tom e meio.',
        'Ubud 1935: cada um toca metade da melodia. Sozinho, o Pátio toca a outra parte; em dois, cada jogador fica com um lado.',
        'Todas soltam uma Chave na vitória, e ela abre o ChickenChess da mesa da fase. Errar demais quebra o cenário, e Tentar de novo conserta.',
        'O nome de cada uma traz o ano, a cidade e a brincadeira.',
      ] },
      { title: 'Pátio · Baquetas', items: [
        'Item novo: Atirar bate uma na outra, como o baterista que conta o tempo, sem espera entre os cliques. Golpe acerta de verdade.',
        'Em Havana, o NPC entrega as Baquetas no fim da conversa. Com elas na mão, dá para tocar a clave clicando em qualquer lugar.',
      ] },
      { title: 'Pátio · Modo editor', items: [
        'Grupo novo Jogos musicais nos Elementos, com os treze jogos para qualquer Pátio.',
        'Rodadas, erros, velocidade, notas, ajuda visual, o que acontece ao completar uma rodada e ao vencer: tudo se muda em Editar.',
        'Na conversa de um NPC, cada fala pode entregar um item.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
