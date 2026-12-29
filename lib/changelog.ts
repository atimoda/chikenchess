export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.43.0',
    date: '29/12/2026',
    title: 'Treze jogos musicais na campanha, a fábrica de mostarda pronta, portais em Ovo e Níveis de habilidade',
    groups: [
      { title: 'Pátio · Plaquinhas de Usar', items: [
        'Os avisos com a tecla de Usar agora são botões: clicar ou tocar neles faz o que está escrito. Vale para entrar e sair das casas, falar com NPCs, pegar itens, abrir baús, sentar nos instrumentos, no balanço e no trator, usar a mesa de xadrez e o jukebox e jogar os jogos musicais.',
        'No toque, a área em volta da plaquinha também conta. Na tela dividida, a plaquinha de cada jogador age por ele.',
      ] },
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
        'Quem sai da conversa antes do fim também recebe as Baquetas: o NPC joga o item na saída.',
        'Clicar com as Baquetas na mão não faz mais o jogo e os casais piscarem.',
        'Quando a clave muda de velocidade, “BPM” aparece dentro do círculo e o número corre até o novo valor.',
      ] },
      { title: 'Pátio · Modo editor', items: [
        'Grupo novo Jogos musicais nos Elementos, com os treze jogos para qualquer Pátio.',
        'Rodadas, erros, velocidade, notas, ajuda visual, o que acontece ao completar uma rodada e ao vencer: tudo se muda em Editar.',
        'Na conversa de um NPC, cada fala pode entregar um item.',
        'No Destino de um portal, as fases da campanha ficam num grupo Campanha, no fim da lista de Pátios.',
      ] },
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
      { title: 'Campanha · Rio de Janeiro 1960', items: [
        'No braço do violão, cada nota certa faz o brilho correr de novo nas que ainda faltam, para achar as próximas.',
        'No Modo editor, o Braço do violão ganhou a opção Brilho a cada acerto, em Ajuda.',
      ] },
      { title: 'Pátio e globo · Portais', items: [
        'Os portais agora têm formato de Ovo, no globo e em todos os Pátios. Os que já existiam mudam sozinhos.',
        'No Modo editor, o Editar de cada portal mostra miniaturas: dois formatos, Ovo e Redondo, e dez estilos. Um clique aplica.',
        'Os estilos: Eletricidade, Cristal, Galáxia, Estrelas, Vórtice, Faíscas, Fogo, Buraco negro, Gelo e fogo e Feixes de luz.',
        'Intensidade e Matiz mudam a força e a cor de qualquer estilo, e as miniaturas acompanham.',
        'O Portal de entrada também pode ser editado.',
      ] },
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
      { title: 'Globo', items: [
        'O Placar da semana pode ser arrastado para qualquer lugar da tela, com o mouse ou o dedo, e fica onde você o deixar.',
        'Botão de som no cabeçalho: um clique desliga e outro religa. Vale junto com o Mute do Pátio, então quem muta lá pode ligar o som de novo no globo.',
        'Com o som desligado, os pins, a lista de cidades e os cartões do globo também ficam mudos.',
        'Quem toca o Prelúdio de Bach ao órgão agora é uma Chi D’Angola.',
        'Em cima do órgão, o boneco pisa na madeira e sobe pela diagonal dela, em vez de flutuar.',
        'O logo, o cabeçalho, os números do Cofre e os textos do portal não ficam mais selecionados ao arrastar o mouse. No portal, vale também no Pátio.',
      ] },
      { title: 'Pátio · Playgrounds', items: [
        'Bloco novo, Campanha, logo abaixo de Destaques: as fases das cidades ficam juntas nele, da mais antiga para a mais nova, e deixam de se misturar em Destaques e Salvos.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
