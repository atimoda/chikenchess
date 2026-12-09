export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the most recent versions live here: edit the top entry. Older ones are in changelog-archive.ts.
const RECENT = [
  {
    version: '2.26.0',
    date: '09/12/2026',
    title: 'Pátio: Synth de mão, um sintetizador de bolso em que o estado do boneco muda o som (filtro, ressonância, LFO, desafinação, sub, distorção e eco) em vez do volume',
    groups: [
      { title: 'Pátio: Synth de mão', items: [
        'Instrumento novo, da família Sintetizadores: um synth de bolso segurado nas duas asas. Segurar Atirar segura a nota, com Ligadura ao passar para outra célula da escala.',
        'Nele o que o boneco está fazendo muda o timbre, não o volume: todos os estados tocam no mesmo volume.',
        'Chocando o filtro fica quase fechado sobre o sub-grave; agachado o som é escuro e ressonante; andando ou correndo agachado o LFO abre e fecha o filtro no tempo da música (o wah).',
        'Parado é o som do próprio instrumento; andando e correndo o filtro abre e o LFO entra; pulando cada nota estala; planando e voando os osciladores se abrem e a nota vai para o eco; no slide tudo aberto com distorção.',
        'Uma nota segurada acompanha o boneco: segure a nota e pule, agache ou deslize para ouvir o som se transformar sem tocar de novo.',
        'O LFO e o eco seguem o andamento da zona: o LFO em ciclos por tempo e o eco a cada três quartos de tempo.',
        'Itens → Synth tem os nove números do som (corte, ressonância e envelope do filtro, profundidade e velocidade do LFO, desafinação dos osciladores, sub-oscilador, distorção e eco). Em Dinâmica pelo estado, o + de cada estado oferece esses números. Tudo entra no Salvar no game, no Salvar no Pátio e no Reverter para o padrão.',
        'Qualquer instrumento pode usar esse som: escolha Synth em Itens → Música → Som e os mesmos números aparecem para ele.',
        'Na mira, o disco em volta da retícula mostra o quanto o filtro está aberto no lugar do volume.',
        'O Synth de mão entra por Suporte (Modo editor → Instrumentos), Baú ou Item solto, e já está na estante da Sala de armas e instrumentos. O limite do inventário sobe para 44.',
        'Vale para todos os players locais no Parquinho, Templo e Vila. No online, os outros ouvem as notas com o som padrão do Synth.',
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
