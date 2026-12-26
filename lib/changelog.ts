export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.40.0',
    date: '25/12/2026',
    title: 'Dortmund e Paris, os primeiros playgrounds de campanha',
    groups: [
      { title: 'Campanha · Playgrounds', items: [
        'Novo playground de Paris 1913, Duelo em Paris: um parque ao amanhecer com a torre ao fundo, espadas de esgrima, uma pista de duelo e um mestre de armas que ensina os golpes. O botão ZUMBIS chama adversários para quem veio sozinho.',
        'No fim da avenida, a mesa já vem pronta com a partida da fase. Vencer o bot ali conquista a cidade no mapa.',
        'Novo playground de Dortmund 1966, Noite na Ópera: da rua tomada por zumbis em roupa de gala até a praça da mesa e a Ópera, onde dá para entrar e subir ao palco.',
        'Pegue a Batuta no palco e o concerto começa: os aliens atiram a valsa dos camarotes, cada nota devolvida ajuda a salvar um zumbi, e quem é salvo procura um lugar na plateia. Alguns zumbis vão atrás de quem já sentou.',
        'A Ópera tem foyer com bilheteria e escadaria, plateia, palco com a orquestra e bastidores. Dá para escalar as paredes, os telhados e os camarotes, e na linha dourada da plateia os zumbis não alcançam.',
        'Com a casa cheia, a orquestra inteira toca o final, com dança, fogos, placar e Piks.',
        'Prêmios de Dortmund: vencer a partida dá uma skin da noite de gala, encher a plateia dá um acessório da Ópera e, sem dar nenhum tiro, ovos de ouro. Com os dois feitos vem o kit da cidade, com cerimônia própria.',
        'Vestiário: skins Chi Estreia e Chi Valsa, chapéu Lanterninha, Binóculo de ópera e Polainas. Os acessórios ficam com cadeado até você ganhar.',
        'Os popups de Dortmund 1966 e Paris 1913 ganharam o botão Playground. As outras cidades ganham o seu aos poucos.',
      ] },
      { title: 'Campanha · Classical', items: [
        'Nova cidade: Dortmund 1966, com uma valsa vienense original para orquestra inteira. Os violinos cantam o tema, os violoncelos têm um trio só deles e os metais fecham a noite.',
      ] },
      { title: 'Campanha · Cutscenes', items: [
        'Primeira cutscene da campanha, “A entrega”: numa noite de chuva, a casa do Chicken’s Delivery aluga suas galinhas, e a última entrega vai para Dortmund. Pig, Chi e Ken, sem nenhuma palavra.',
        'Trilha própria: a valsa de Dortmund tocada pela orquestra do começo ao fim, com chuva, trator, passos, vozes e tudo o mais que se mexe.',
        'O último quadro da história vira o jogo, sem tela preta, e os pintinhos que nascem nela ficam com você na fase.',
        'Ela passa toda vez que a fase começa. Dá para pausar (Backspace, X do controle ou o botão), pular e pôr em tela cheia a qualquer momento.',
      ] },
      { title: 'Pátio · Mesa de chickenchess', items: [
        'O Mulligan agora funciona nas partidas contra o bot em qualquer mesa, como na campanha: 2 ovos, pela carta ou pelo histórico de jogadas. O xeque-mate na mesa continua final.',
      ] },
      { title: 'Pátio · Aliens e zumbis', items: [
        'As notas dos aliens só causam dano musical: gastam a barra de música e não tiram mais vida quando ela acaba.',
        'A nota de um alien que passa por um zumbi o deixa mais zumbi: tira a harmonia que você já tinha dado a ele. Só a nota rebatida ou a de um instrumento salva.',
        'Golpes com mais peso: galinhas perdem penas das próprias cores quando se machucam, os outros personagens sangram, sempre na medida do dano, e a mordida do zumbi dá um pequeno empurrão. Penas, sangue e poça têm ajuste no Vestiário.',
      ] },
      { title: 'Pátio · Headshot', items: [
        'Acertar a cabeça agora machuca mais: o dobro nos zumbis e nos bonecos de treino (no alvo pintado) e uma vez e meia entre jogadores, com Dano entre jogadores ligado. Vale para Chi, Pig, Ken, humanos e Kids.',
        'Contam tiros, itens arremessados, Boomerang e Martelo de Thor, estocadas e a Bicada. Golpes em arco e explosões continuam com o dano normal.',
        'A camada Hit-boxes mostra as cabeças em círculos cor-de-rosa.',
        'Headshot tem som próprio, seco e agudo, joga a cabeça de quem levou para trás e mostra o dano maior e em rosa. Matar com um solta um clarão na cabeça.',
        'Tiro na cabeça tira mais sangue ou mais penas que no corpo, e mais ainda quando mata. Se o capacete ou o chapéu segura o dano todo, não sai nada.',
        'Micropausa: o tempo quase para por 60 ms quando você acerta uma cabeça, só na sua tela. Cada arma e instrumento tem a sua em Itens → Impacto, e outra para qualquer acerto (começa desligada).',
        'Capacetes aguentam 3 tiros na cabeça, com mais rachaduras a cada um, e seguram o dano. Chapéus e bonés aguentam 1. Óculos caem no primeiro e não protegem. Vale também para os zumbis de chapéu, boné e gorro.',
        'O que cai voa girando, se espatifa, arrasta um pouco e fica quebrado no chão por 20 segundos. O dos jogadores volta para a cabeça em 30 segundos ou na troca de acessório.',
        'Vestiário → Boneco → Acessórios ajusta tiros, proteção, tempo no chão, tempo para voltar e o lado do voo.',
      ] },
      { title: 'Pátio · Notas de defesa e de ataque', items: [
        'Rebater a nota de um alien com um instrumento a transforma em nota de ataque: ela sai com a voz do instrumento, no tom em que a mira dele estava. Rebatida com uma arma, só muda de direção.',
        'A nota de um instrumento que encosta na nota de um alien entra nela, e várias vão se acumulando. O limite fica em Configurações do Pátio → Notas dentro da nota de defesa, de 0 a 24 (padrão 5).',
        'Um tiro de arma de fogo e a nota do alien se anulam: o tiro some com um rastro de fumacinha e a nota estoura. Vazia, vira pó; com notas dentro, elas voam ao redor.',
        'Toda barra de música agora vai até 100, e toda nota vale o mesmo: 33. Quatro notas transformam um alien em alma ou um zumbi em gente. Configurações do Pátio ajusta a força da nota de ataque e a da nota de defesa.',
        'Itens → Rebate → Nota rebatida vira: cada arma e instrumento escolhe se devolve uma nota de ataque ou de defesa.',
        'Nova Batuta: a nota que encosta nela volta na direção da mira como nota de ataque, com o som do alien. Quase não faz barulho.',
      ] },
      { title: 'Pátio · Modo editor', items: [
        'Profundidade: o cenário distante não fica mais transparente. Quanto mais fundo, menos contraste e menos luz, e mais atrás ele fica no mesmo layer. Céu e luz ganhou Contraste ao longe e Luz ao longe para ajustar isso.',
        'Novo modelo em Energia → Torres: Torre de ferro.',
        'Novo elemento em Cenário: Casa de ópera, com o concerto da Batuta. Dá para ajustar os lugares, a rua, a praça e os Piks do final.',
        'Suporte de item: Exibir nome liga e desliga o nome escrito em cima dele.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
