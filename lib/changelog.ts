export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the most recent versions live here: edit the top entry. Older ones are in changelog-archive.ts.
const RECENT = [
  {
    version: '2.26.0',
    date: '09/12/2026',
    title: 'Novo instrumento de cordas no Pátio: o Harpejji, tocado por toque num braço em volta dela (a direção da mira é a corda, a distância é o traste); Notas cromáticas: cada instrumento escolhe, por estado, se toca as notas de fora da escala da zona',
    groups: [
      { title: 'Pátio: Harpejji', items: [
        'Novo instrumento de Cordas, o Harpejji, com som próprio de corda elétrica tocada por toque.',
        'Escala nova, Harpejji: um braço de cordas em volta dela. A direção da mira escolhe a corda (cada corda um tom inteiro acima da vizinha, no sentido horário a partir de baixo) e a distância da mira escolhe o traste (cada anel para fora, um semitom acima). São 12 cordas e 4 trastes, com todas as 12 notas; as casas da escala da zona aparecem coloridas pelo grau.',
        'Segurar Atirar deixa a nota soando. Mudar de traste na mesma corda emenda a nota sem ataque (ligadura); passar para outra corda é um toque novo.',
        'Bend: com a nota segurada, girar a mira para o lado, sem sair da corda, sobe a nota até um semitom.',
        'Acordes pelo estado: Chocando toca três notas e Agachado duas, num desenho de acorde montado a partir da casa da mira, dentro do tom da zona.',
        'Parada, andando, correndo ou pulando, ela só toca notas da escala da zona: a casa de fora toca a nota da escala mais próxima. Chocando ou Planando (no ar segurando o pulo), todas as notas cromáticas ficam liberadas.',
        'O Harpejji entra por Suporte (Modo editor → Instrumentos), Baú ou Item solto, e já está na Sala de armas e instrumentos. Cordas e Trastes do braço ficam em Escalas → Harpejji → Forma. O limite do inventário passou de 43 para 44 itens.',
      ] },
      { title: 'Pátio: Notas cromáticas', items: [
        'Novo ajuste em Itens → Música, para qualquer instrumento: Notas cromáticas. Desligado, uma nota fora da escala da zona toca a nota da escala mais próxima. Ligado, o instrumento toca tudo o que a escala dele tem, como antes.',
        'O ajuste também pode mudar por estado em Itens → Dinâmica pelo estado (por exemplo, ligado só Chocando).',
        'Piano de cauda: as notas de fora da escala agora só tocam com Chocar apertado. Nos outros estados, a casa de fora toca a nota da escala mais próxima e aparece mais apagada na estrela.',
        'Os outros instrumentos continuam como estavam, com as Notas cromáticas ligadas.',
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
