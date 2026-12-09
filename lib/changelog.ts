export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the most recent versions live here: edit the top entry. Older ones are in changelog-archive.ts.
const RECENT = [
  {
    version: '2.26.0',
    date: '09/12/2026',
    title: 'Pátio: as bolinhas musicais dos aliens se fundem quando uma rebatida bate em outra, viram bolas de geleia que crescem e guardam as notas, e um tiro de arma as estoura soltando tudo',
    groups: [
      { title: 'Pátio: bolas de notas', items: [
        'Uma nota rebatida que bate em outra bolinha musical (uma que ainda vem do alien, outra rebatida ou uma bola já formada) gruda nela: as duas viram uma bola maior, com um efeito de geleia enquanto uma afunda na outra.',
        'A bola passa a vagar devagar na direção da soma dos dois movimentos. De frente uma para a outra, ela quase para.',
        'É cumulativo: cada nota rebatida na bola aumenta o tamanho dela, muda o rumo e fica guardada lá dentro, à vista, na cor da nota. Quanto maior, mais devagar. Duas bolas que se encontram também viram uma.',
        'A bola flutua sem afundar no chão e some 12 s depois da última nota que recebeu; nos últimos instantes ela treme e desbota.',
        'Tiros de armas de dano físico e explosões estouram a bola: as notas guardadas tocam uma depois da outra e saem voando em roda, a primeira na direção do tiro. Cada uma vale como uma nota rebatida (enche metade da harmonia do alien ou zumbi que acertar, afina a voz da Entidade).',
        'O mesmo tiro estoura a bolinha que o alien acabou de atirar: ela é anulada e a nota dela segue voando para onde o tiro ia.',
        'As notas soltas por um estouro não grudam de novo. Notas de instrumentos não estouram nada.',
        'Nas fases de notas, a bolinha que foi engolida por uma bola ou estourada por um tiro conta como anulada: sem pontos e sem perder o combo.',
        'Vale em todos os modos do Pátio (nas fases de notas, inclusive as do Templo, nas Entidades e nas notas dos pássaros) e para todos os players locais. No Pátio online, os outros veem a bola da fase crescer.',
      ] },
    ],
  },
  {
    version: '2.25.0',
    date: '08/12/2026',
    title: 'Primeira Entidade no Pátio: A Vigia, um rosto gigante de 35 partes soltas que dorme em pixel sobre a Fogueira da Miração e, acordada, é afinada com as próprias notas rebatidas de volta; Modo editor do Pátio: no computador, o painel já abre fixo à direita',
    groups: [
      { title: 'Pátio: Entidades', items: [
        'Novo elemento Fogueira da Miração (Modo editor → Música): sobre ela flutua A Vigia na forma pixel, pequena, balançando no tempo da música.',
        'Três golpes na forma pixel a acordam: na Expansão os pixels se espalham e as 35 partes do rosto chegam voando até montarem o rosto gigante, feito a partir da ilustração da artista.',
        'Cada parte tem vida própria: flutua no seu ritmo, pulsa na batida, as folhas balançam como pêndulos, os olhos piscam e as faixas do capuz giram em volta da cabeça.',
        'A Vigia não morre, é afinada. Sete partes são vozes (olhos, boca, nariz, bochechas e o terceiro olho): elas se revezam atirando notas que chegam em você no tempo da música.',
        'Rebata as notas com qualquer golpe e mire na parte que canta: cada nota dela que volta enche o anel de harmonia da parte. Anel cheio, a parte fica afinada, brilha e para de atirar. Só as notas da própria Entidade contam.',
        'A cada parte afinada o compasso fica mais cheio de notas. O terceiro olho só abre quando as outras seis vozes estão afinadas.',
        'Ecos: três cópias pequenas em pixel circulam o rosto e engolem a nota rebatida que encontram. O eco atingido some e volta dois compassos depois.',
        'Nota perdida: a voz que atirou perde metade de uma nota de harmonia e o rosto se abre por um instante, mostrando o vazio atrás das partes.',
        'Todas as vozes afinadas: fogos, o rosto se desmancha e volta à forma pixel, agora com brilho dourado. Dá para acordá-la de novo.',
        'Se ninguém ficar por perto por 5 s, ela se recolhe na forma pixel e perde a afinação.',
        'Vale em todos os modos do Pátio e para todos os players locais. No online, por enquanto, cada navegador vê e joga a sua própria Vigia.',
      ] },
      { title: 'Pátio: Modo editor', items: [
        'No computador, o painel do Modo editor agora abre fixo à direita da tela por padrão, com o Pátio ocupando o espaço ao lado. No celular e no tablet ele continua abrindo flutuante.',
        'Quem já escolheu fixar ou soltar o painel neste navegador continua com a sua escolha; os botões de Fixar no título do painel seguem valendo.',
      ] },
    ],
  },
  {
    version: '2.24.1',
    date: '05/12/2026',
    title: 'Pátio no celular: o inventário movido não esconde mais os instrumentos fora da tela, e o botão de Usar aparece na porta das casas e nos portais',
    groups: [
      { title: 'Pátio: controles de toque', items: [
        'Inventário: uma barra ou fileira que você arrastou no modo de edição dos controles de toque nunca mais sai da tela. No alinhamento Separado, os instrumentos param na borda esquerda e as armas e os utilitários ficam onde você os deixou; antes, ao pegar um instrumento, ele ia parar fora da tela.',
        'Quando as duas metades se encontrariam, a barra volta a ser uma fileira só, inteira dentro da tela. Tocar e arrastar as casas continua valendo no lugar em que elas aparecem.',
        'Em frente à porta de uma casa, o botão de Usar aparece na tela com o rótulo Porta: um toque entra, e de dentro, sai.',
        'Dentro do anel de um portal, o mesmo botão aparece com o rótulo Portal e leva o boneco pelo portal. O aviso sobre o anel continua valendo.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
