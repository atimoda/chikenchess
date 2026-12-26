export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.40.0',
    date: '25/12/2026',
    title: 'Dortmund e Paris, os primeiros playgrounds de campanha, headshot, Visão Matrix com as pílulas, atalhos de edição e ajustes no Pátio',
    groups: [
      { title: 'Campanha · Playgrounds', items: [
        'Novo playground de Paris 1913, Duelo em Paris: um parque ao amanhecer com a torre ao fundo, espadas de esgrima, uma pista de duelo e um mestre de armas que ensina os golpes. O botão ZUMBIS chama adversários para quem veio sozinho.',
        'No fim da avenida, a mesa já vem pronta com a partida da fase. Vencer o bot ali conquista a cidade no mapa.',
        'Novo playground de Dortmund 1966, Noite na Ópera: da rua tomada por zumbis em roupa de gala até a praça da mesa e a Ópera, onde dá para entrar e subir ao palco.',
        'Pegue a Batuta no palco e o concerto começa: os aliens atiram a valsa dos camarotes, cada nota devolvida ajuda a salvar um zumbi, e quem é salvo procura um lugar na plateia. Alguns zumbis vão atrás de quem já sentou.',
        'A Ópera tem foyer com bilheteria e escadaria, plateia, palco com a orquestra e bastidores. Dá para escalar as paredes, os telhados e os camarotes, e na linha dourada da plateia os zumbis não alcançam.',
        'Com a casa cheia, a orquestra inteira toca o final, com dança, fogos, placar e Piks.',
        'Prêmios de Dortmund: vencer a partida dá uma skin da noite de gala, encher a plateia dá um acessório da Ópera e, sem dar nenhum tiro, ovos de ouro. Com os dois feitos vem o kit da cidade, com cerimônia própria.',
        'Vestiário: skins Chi Estreia e Chi Valsa, chapéus Lanterninha e Quepe do Zelador, Binóculo de ópera e Polainas. Os acessórios ficam com cadeado até você ganhar.',
        'Os popups de Dortmund 1966 e Paris 1913 ganharam o botão Playground. As outras cidades ganham o seu aos poucos.',
      ] },
      { title: 'Campanha · Classical', items: [
        'Nova cidade: Dortmund 1966, com uma valsa vienense original para orquestra inteira. Os violinos cantam o tema, os violoncelos têm um trio só deles e os metais fecham a noite.',
      ] },
      { title: 'Campanha · Cutscenes', items: [
        'Primeira cutscene da campanha, “A entrega”: numa noite de chuva, a casa do Disque-Frango aluga suas galinhas, e a última entrega vai para Dortmund. Pig, Chi e Ken, sem nenhuma palavra. O nome no letreiro de neon muda com o idioma do jogo.',
        'Trilha própria: a valsa de Dortmund tocada pela orquestra do começo ao fim, com chuva, trator, passos, vozes e tudo o mais que se mexe.',
        'O último quadro da história vira o jogo, sem tela preta, e os pintinhos que nascem nela ficam com você na fase.',
        'Ela passa toda vez que a fase começa. Dá para pausar (Backspace, X do controle ou o botão), pular e pôr em tela cheia a qualquer momento.',
      ] },
      { title: 'Pátio · Cenário', items: [
        'Dortmund redesenhada: ruas de 1966 com janelas acesas, gente atrás das cortinas, letreiros de cinema, chapelaria e casa de música, paralelepípedo molhado com trilhos de bonde e a cidade ao fundo, com as torres, a siderúrgica e o U da cervejaria.',
        'Zumbis de gala com casaca, smoking, vestido longo, luvas, colmeia e cartola, cada um com o seu rosto. O Zelador e a Bilheteira ganharam visual próprio, e os dois podem ser usados em qualquer NPC.',
        'Modo editor: novo estilo de casa Rua alemã, com lojas, letreiro, sacada e porta entreaberta; chãos Paralelepípedo e Calçada; árvore Plátano no inverno; e Cidade ao fundo em Configurações do Pátio → Prédios.',
      ] },
      { title: 'Pátio · Mesa de chickenchess', items: [
        'As peças bagunçadas antes da partida não flutuam mais: todas ficam em pé ou deitadas em cima da mesa.',
        'Usar também funciona em cima da mesa: dá para entrar na fila, sair dela ou chamar o bot sem descer para o banquinho.',
        'Modo editor: a mesa ganhou “Mostrar foto da cidade” e “Opções alteráveis na mesa”. Com as opções desligadas, o pulo não muda mais a cidade nem o som, e quem chega à mesa lê o ano, a cidade e o estilo acima dela.',
        'Nas fases de campanha, a mesa fica sem a foto e sem as opções alteráveis.',
        'O Mulligan agora funciona nas partidas contra o bot em qualquer mesa, como na campanha: 2 ovos, pela carta ou pelo histórico de jogadas. O xeque-mate na mesa continua final.',
      ] },
      { title: 'Pátio · NPCs', items: [
        'O Zelador de Dortmund agora desafia você: dê pronto na mesa da praça e ele vem oferecer o quepe dele a quem conseguir vencê-lo. Aceite e ele senta na sua frente, com as cartas na mão.',
        'Dá para chamá-lo para jogar conversando com ele. Se alguém já espera na mesa, ele manda você jogar com essa pessoa; se a mesa está ocupada, ele espera com você.',
        'Modo editor → NPC: nova rotina Desafiar no chickenchess, com a área em que ele vê as mesas, o tempo mínimo e máximo até ir ao player e todas as falas. Uma resposta da conversa pode levar a Jogar chickenchess com ele.',
      ] },
      { title: 'Personagens · Movimentos', items: [
        'Ken e Pig ganharam pernas e braços de verdade: o joelho dobra para a frente, a pata não escorrega no chão, os braços balançam ao andar e a corrida tem impulso e inclinação.',
        'Os dois também têm poses próprias para pular, cair, pousar, deslizar, ficar em guarda, frear depois da corrida e pôr o peso nos golpes.',
        'Humanos com passada que acompanha a velocidade, pouso que dobra os joelhos, freada e um deslizar mais esticado. O zumbi dá um passo à frente ao morder.',
        'Todo personagem que leva dano sente o golpe: o corpo cede para longe dele e volta.',
      ] },
      { title: 'Pátio · Aliens e zumbis', items: [
        'As notas dos aliens só causam dano musical: gastam a barra de música e não tiram mais vida quando ela acaba.',
        'A nota de um alien que passa por um zumbi o deixa mais zumbi: tira a harmonia que você já tinha dado a ele. Só a nota rebatida ou a de um instrumento salva.',
        'Golpes com mais peso: galinhas perdem penas das próprias cores quando se machucam, os outros personagens sangram, sempre na medida do dano, e a mordida do zumbi dá um pequeno empurrão. Penas, sangue e poça têm ajuste no Vestiário.',
        'Itens → Golpes → Mordida do zumbi: dano, empurrão, alcance e tempos do ataque dos zumbis agora são ajustáveis.',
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
      { title: 'Pátio · Atalhos de edição', items: [
        'Quem pode editar o Pátio vê três atalhos à direita do lápis: Zonas, Configurações do Pátio e Config de Itens (armas, golpes e instrumentos). Com o painel do Modo editor aberto, cada um abre a aba dele ali; com o painel fechado, abre num popup. Apertar de novo fecha.',
        'Zonas ganhou um popup próprio, com o nível da camada e os cartões de Música para arrastar até o Pátio.',
      ] },
      { title: 'Pátio · Golpe', items: [
        'Com o golpe segurado no clique direito, apertar Atirar interrompe o golpe na hora e o tiro sai. Quando o tiro termina e você solta Atirar, o golpe volta se o clique direito continua segurado. Vale para armas e instrumentos, e também no toque, no teclado e no gamepad.',
      ] },
      { title: 'Pátio · Aliens', items: [
        'Os aliens chamados pelo botão Aliens agora atiram: 2 notas a cada 4 batidas, também nos Pátios que já existem. Para mudar ou desligar, use Notas por compasso no Editar do botão.',
        'Hordas com a Altura muito grande também alcançam os players com as suas notas.',
      ] },
      { title: 'Pátio · Espaço abaixo do chão', items: [
        'Em computador e tablet, o chão fica 30 px mais alto na tela, com mais espaço entre os bonecos e os itens do inventário. No celular nada muda.',
        'Cada Pátio pode ter o seu espaço: quem edita o Pátio ajusta em Configurações do Pátio → Espaço abaixo do chão (o padrão passou de 100 para 130 px).',
      ] },
      { title: 'Pátio · Visão Matrix', items: [
        'Nova Visão Matrix: o Pátio inteiro passa a ser visto como código verde neon caindo, como o Neo enxerga a Matrix. Galinhas, bichos e itens ficam como o código mais claro, o céu e o cenário escurecem, e a interface (cabeçalho, inventários, controles) continua normal. Entra e sai esmaecendo.',
        'Novas Pílulas no grupo Efeitos do Modo editor: tocar na pílula vermelha liga a Visão Matrix pela Duração escolhida (ou sem fim), tocar na azul desliga. A pílula some ao ser pega e volta depois do tempo de Volta depois de (ou não volta). Cada navegador tem a sua visão e as suas pílulas.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
