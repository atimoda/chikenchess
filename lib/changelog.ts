export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the most recent versions live here: edit the top entry. Older ones are in changelog-archive.ts.
const RECENT = [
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
  {
    version: '2.24.0',
    date: '04/12/2026',
    title: 'Boneco humanoide: mulher, homem, menina, menino e o zumbi de cada um no Vestiário, com esqueleto próprio, caminhadas de pessoa, pulo correndo, soco, expressões, editor Humanoide, mais peças, sorteio e zumbis humanoides nas hordas; nova Harmônica, gravada, com a escala Gaita: mirar longe sopra, mirar perto puxa; pássaros que vão embora só somem ao sair do Pátio; Modo chickenchess nas partidas da Mesa do Pátio: fundo escurecido, inventário escondido, cartas de super-poderes e leque de cartas na mão de quem joga; botão Minimizar em todos os widgets da partida; volume das partidas do Pátio pelo painel Volume',
    groups: [
      { title: 'Boneco humanoide', items: [
        'Vestiário → Raças ganhou as seções Humanos, Zumbis e Crianças, com oito bonecos da nova classe Humano, todos liberados: Mulher, Homem, Menina e Menino, e o zumbi de cada um.',
        'São desenhados num esqueleto próprio de 15 ossos, com cabeça redonda grande, corpo de túnica e braços e pernas soltos. O adulto fica cerca de 25% mais alto que a galinha; a criança é menor.',
        'Movimentos de pessoa: parado respirando, caminhada, corrida com fase de voo, agachado andando e o andar de pernas abertas ao Chocar andando. O pé não escorrega: o passo acompanha a distância percorrida.',
        'Zumbi: a mesma pessoa com a roupa desbotada e rasgada, pele esverdeada e o porte curvado com os braços estendidos. Anda mancando, arrastando uma perna.',
        'Pulo para a frente correndo: pular no meio da corrida vira um salto com a perna da frente chutada, as pernas abertas no alto e o pouso agachando para amortecer.',
        'Os demais estados (pular parado, cair, deslizar, sentar, agarrar na parede, olhar para cima) têm poses fixas por enquanto.',
        'Itens: a mão da frente segura o item e acompanha a mira, a outra pega o segundo ponto quando o item tem. Humanos não batem asas (um pulo no ar) e ainda não têm voz.',
        'Soco: de mão vazia, Golpe dá o soco rápido, no combo, e Atirar segurado carrega o soco forte, que sai ao soltar. Editável em Itens → Soco (Humano sem item).',
        'Expressões: o rosto muda conforme a situação. Chocado ao levar dano, assustado numa queda longa ou arremessado por explosão, bravo no golpe (de boca aberta no golpe forte), determinado correndo, carregando ou atirando, feliz no pulo correndo, comendo ou sentado tocando, triste com a vida baixa e convencido andando agachado ou chocando. Zumbis só ficam bravos, determinados ou chocados.',
        'Ao enviar uma mensagem no chat, a boca da pessoa mexe enquanto ela fala, e o balão fica acima da cabeça dela.',
        'Editor Humanoide (admin): novo botão Humanoide no cabeçalho do Vestiário, com as abas Esqueleto (medidas do adulto e da criança), Movimentos (os valores de cada caminhada, com a pessoa andando na prévia) e Expressões (o humor, a boca e a permanência de cada situação). Termina com Reverter para o padrão e Salvar no game.',
        'Mais peças para as pessoas, todas liberadas: Careca, Black power, Cabelo longo ruivo, Moicano rosa, Chapéu de palha e Gorro verde; seis roupas novas (três de adulto, três de criança); Sem mangas, mangas compridas brancas e curtas escuras; calça azul, bermuda vermelha e botas. Cada uma tem a versão zumbi.',
        'Vestiário: com visual de pessoa, o botão Sortear troca as peças por outras do mesmo tipo (adulto ou criança, zumbi ou não). São 9.800 combinações de cada tipo, a base para as hordas de zumbis variados.',
        'Hordas de zumbis: os zumbis do Pátio agora são bonecos humanoides sorteados, cada um com cabelo, rosto, roupa, mangas e pernas próprios, adultos e crianças (as crianças são menores e mais lentas). Os zumbis antigos, de sprite, saíram.',
        'Os zumbis andam mancando, levantam os braços e se jogam de boca aberta para morder, são jogados para trás ao levar dano e caem de costas ao morrer. Curado pela música, cada um vira a pessoa que era, com as mesmas roupas, e sai correndo feliz. No online todos veem os mesmos zumbis.',
        'Itens → Pontos ganhou a aba Hum: cada item pode ter os pontos de mão próprios da classe Humano. Sem eles, valem os do Chi.',
        'Cabeça, Braços, Corpo e Pernas misturam as peças entre as pessoas: cabelo e chapéu, rosto e pele, mangas, roupa, pernas e sapatos. A roupa define se é adulto ou criança e o porte de zumbi.',
        'Kids: uma pessoa que vira Kid vira a criança do mesmo tipo (a zumbi, a criança zumbi).',
        'Personagem ganhou a coluna Hum, com os fatores da classe Humano, e o editor Hit-area do Vestiário ganhou a classe Hum.',
        'Vale no globo e em todos os modos do Pátio, também para os players online.',
      ] },
      { title: 'Pátio: Harmônica', items: [
        'Nova Harmônica, uma gaita de dez furos afinada na tônica da zona, com som de gaita de verdade gravada (soprando suave e normal). Segurar Atirar segura a nota, com Ligadura.',
        'Nova escala Gaita: os dez furos num leque pela altura da mira e dois anéis pelo alcance. Mirar longe sopra (a tônica, a terça e a quinta da zona); mirar perto puxa (as outras notas da escala), como numa gaita de verdade.',
        'A nota puxada segurada só entorta para baixo, até um tom, mexendo a mira ao longo do furo; a soprada não entorta.',
        'Soprar gasta o fôlego (5 s) e empurra para trás no ar; puxar devolve o fôlego e puxa para a frente. Alternando os dois ela não fica sem ar, e sem ar ainda dá para puxar.',
        'Chocando, três furos vizinhos soam juntos; agachada, dois: o acorde ritmado de trem. Nos outros estados, um furo. Tudo isso fica na tabela Dinâmica pelo estado.',
        'Escalas → Gaita: onde começa o anel do sopro. Fora da prateleira do Pátio padrão: entra por Suporte no Modo editor (Instrumentos), Baú (Um instrumento) ou Item solto. O limite do inventário passou de 42 para 43.',
      ] },
      { title: 'Pátio: pássaros', items: [
        'Os pássaros que vão embora (aliens convertidos, almas libertadas e pássaros mortos-vivos) não somem mais de repente: continuam voando e só desaparecem ao sair do Pátio, pelo teto ou pelas laterais.',
        'Antes sumiam poucos segundos depois de partir ou ao se afastar da cena do player, mesmo ainda à vista com a câmera no alto, com zoom afastado ou ao trocar de cena.',
      ] },
      { title: 'Pátio: Modo chickenchess', items: [
        'Ao começar uma partida na Mesa de chickenchess, a tela de quem joga entra no Modo chickenchess: o fundo atrás do tabuleiro escurece 50%, na tela inteira (inclusive atrás do cabeçalho do Pátio, que continua com os botões acesos), e a barra de inventário some. Quando a partida termina (ou é encerrada ou minimizada), o fundo volta ao normal e o inventário reaparece.',
        'As partidas da Mesa mostram sempre as cartas de super-poderes, no lugar dos botões.',
        'Quem está sentado no banquinho jogando segura um leque de cinco cartinhas de super-poderes na mão, visto por todos no Pátio.',
        'O kit, o tom, a escala e a harmonia ficam logo acima do tabuleiro, e os botões Encerrar partida e Minimizar partida passaram para a direita do seletor de Harmonia.',
        'Saíram das partidas da Mesa os botões Ver código / Debug, Preferências e Desligar música.',
        'O Volume geral do Pátio agora vale também para o som das partidas da Mesa, e o painel Volume ganhou o slider Partidas de ChickenChess, logo abaixo dele, só para elas.',
      ] },
      { title: 'Widgets da partida', items: [
        'Todo widget ganhou o botão Minimizar, à direita do botão de ligar/desligar: recolhe o widget e deixa só a faixa do título; clicar de novo o restaura. Vale na campanha, no online e nas partidas do Pátio.',
        'Nas partidas da Mesa de chickenchess do Pátio os widgets começam minimizados.',
      ] },
      { title: 'Pátio: Gaiolas', items: [
        'As cordinhas das Gaiolas penduradas no canto superior esquerdo agora sobem até o topo da tela, por trás do cabeçalho.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
