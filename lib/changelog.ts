export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.41.0',
    date: '27/12/2026',
    title: 'Düsseldorf 1970, sítio e quadra de futebol na Praça dos Portais, almas de beija-flor, Clavemusicum, Violão horizontal, Baixo elétrico e Galo dos ventos',
    groups: [
      { title: 'Pátio · Praça dos Portais', items: [
        'O Pátio agora começa num sítio brasileiro, à esquerda, com casa, milharal, horta, bananeiras e ipês. Você nasce no galinheiro, e a pracinha dos portais fica depois de uma caminhada para a direita.',
        'Quatro galinhas (Carijó, Pescoço-pelado, Canela-preta e D\'Angola) e um galo Índio Gigante saem do galinheiro e seguem você de longe. Se você chega perto demais, elas se afastam.',
        'Depois da pracinha há uma quadra de futebol fechada por grade. Entra-se e sai-se só pelo portãozinho, com Usar, e dentro dá para andar nas paredes e no teto.',
      ] },
      { title: 'Pátio · Futebol', items: [
        'Bola de futebol: encostar empurra um pouco; bicada, golpe ou tiro manda a bola na direção da batida. Batida para baixo faz ela quicar e subir.',
        'Toda bola que passa na altura do gol conta no placar, no alto da quadra. Bater no placar mostra a vida dele; quando ela acaba, a contagem volta para 0 × 0.',
        'No Modo editor, os grupos Futebol e Sítio têm a quadra, a bola, o galinheiro, a cerca, o milharal, a bananeira e a horta.',
      ] },
      { title: 'Campanha · Düsseldorf 1970', items: [
        'A segunda fase da campanha abriu, ainda com desenho provisório: uma fábrica de mostarda com três esteiras e oito máquinas, e Pig amarrado a caminho da prensa. O botão Playground no cartão da cidade leva até lá, com a mesa de xadrez da fase no pátio de entrada.',
        'Cada máquina abre a escotilha nos tempos dela. Quatro notas certas a põem no ritmo: ela toca a sua parte da música e puxa Pig de volta. Com as oito juntas, a fábrica inteira anda ao contrário.',
        'Zumbis chegam pelas esteiras e desligam as máquinas. Curados com música, viram gente, dançam como robôs e tomam conta delas.',
        'A prensa esmaga repolhos, zumbis e quem passar por baixo.',
      ] },
      { title: 'Pátio · Filhote', items: [
        'Quem vira pintinho (ou leitão, raposinha, criança) vê as notas que perdeu flutuando em volta. Encostar nelas enche a barra de música e traz o adulto de volta. Se ninguém as pegar, elas voltam sozinhas depois de alguns segundos.',
        'A mordida de zumbi solta menos penas.',
      ] },
      { title: 'Pátio · Beija-flores', items: [
        'Novo desenho do Beija-flor-dourado, em pixel art feita a partir de um desenho em papel quadriculado, com a asa batendo em quatro posições.',
        'Sete almas novas para capturar, cada uma com a sua receita: Beija-flor-de-papel, Beija-flor-brilho-de-fogo, Beija-flor-tesoura, Estrelinha-ametista, Besourinho-de-bico-vermelho, Beija-flor-de-papo-branco e Beija-flor-preto. Cada uma canta o canto real da sua espécie.',
        'Os beija-flores são as almas mais rápidas: pairam parados no ar, disparam de um ponto a outro sem dar as costas para você e chegam antes de todas quando você sai correndo.',
        'As sete ajudam em tudo, o mais urgente primeiro: seguram a sua queda, avisam do inimigo pelas costas, buscam itens e cantam para os inimigos. O Beija-flor-dourado continua sendo o único que caça almas.',
        'No Modo editor, a flor do beija-flor tem o campo Espécie: a flor ganha as cores do beija-flor que nasce nela, e ele pode ser capturado ali com o Passaguá. O padrão é o dourado.',
        'Sete beija-flores do Brasil no Guia de pássaros, com 28 gravações.',
      ] },
      { title: 'Pátio · Clavemusicum', items: [
        'Instrumento fixo novo: um cravo italiano com banqueta e 31 teclas por oitava, em vez de 12. Fica no Modo editor, em Elementos → Música.',
        'As teclas dão a volta no boneco: brancas inteiras perto dele e as pretas divididas em fileiras, com C♯ e D♭ em teclas separadas. As da escala da zona têm borda dourada.',
        'Cada posição toca um acorde a partir da tecla clicada: maior pulando, sétima harmônica correndo, menor agachado, neutro voando, nona harmônica chocando e outros. Parado e andando sai uma nota só.',
        'Arrastar com Atirar segurado toca cada tecla por onde passa. Correndo, o acorde sai junto, no sentido do arraste.',
        'Olhar pra cima troca o registro: médio, agudo e grave. Golpe ou Usar levanta; Pular não.',
        'O acorde de cada posição muda em Itens → Dinâmica pelo estado → Acorde, com 25 opções.',
        'Som novo, Cravo, gravado de um cravo de verdade. Dá para escolher em qualquer instrumento.',
      ] },
      { title: 'Pátio · Violão', items: [
        'O Violão tem uma segunda escala, a Violão horizontal: as 6 cordas dão a volta no boneco, a mais grave por fora e a mais aguda perto dele. A de antes continua, agora com o nome Violão vertical. Troque com Próxima variação.',
        'Na horizontal, cada posição do boneco toca um acorde a partir da nota clicada: 7 correndo, maior pulando, 7M planando, m7 voando, menor agachado e diminuto no slide. Parado e andando sai uma nota só. As notas saem uma por semínima; correndo, todas juntas. A casa de cada nota pisca quando ela soa.',
        'As notas do acorde ficam na corda clicada, separadas pelos trastes de cada intervalo: no maior, 4 e depois 3 casas adiante. Correndo, elas voam abertas na mesma proporção.',
        'O arpejador segue o acorde da posição: Subindo, Descendo, Aleatório e os outros padrões tocam só as notas dele.',
        'O acorde de cada posição muda em Itens → Dinâmica pelo estado → Acorde, com 15 opções.',
        'Com o arpejador em Nota única, arrastar a mira com Atirar segurado toca uma nota nova a cada casa ou corda, nas duas escalas do Violão.',
        'Na horizontal, correndo, o sentido do arraste vira a batida: em direção ao boneco (ou no sentido do relógio) as cordas soam da grave para a aguda; ao contrário, da aguda para a grave.',
      ] },
      { title: 'Pátio · Instrumentos', items: [
        'O arpejador Repetir (a linha de 4 pontinhos) toca sempre uma nota só, a da mira, várias vezes. Antes, em algumas posições, ele repetia o acorde.',
        'No ar, só os instrumentos de sopro empurram o boneco para trás. Violão, violino, teclado, harpa, percussão e os demais não empurram mais.',
        'Com o pente vazio, a mira do Violão, da Balalaika e da Vuvuzela recarrega nota por nota, sem piscar o anel inteiro a cada uma.',
      ] },
      { title: 'Pátio · Galo dos ventos', items: [
        'Novo elemento no Modo editor, em Cenário: o Galo dos ventos, uma placa de galo com um cata-vento embaixo. O galo vira para encarar o vento e o cata-vento gira para o lado em que ele sopra, mais rápido quanto mais forte.',
        'Ele se mexe com o Vendaval e o Furacão de Tempo e clima; sem vento, fica parado.',
        'No Editar dá para escolher o metal do galo, esconder o cata-vento e mudar as cores e o número de pás. A altura estica só o poste, então serve no chão ou em cima de um telhado.',
      ] },
      { title: 'Pátio · Tempo e clima', items: [
        'O botão Testar de um evento natural não interrompe mais os outros testes: dá para testar chuva e vendaval ao mesmo tempo.',
        'Testar fica apertado enquanto o evento dura. Aperte de novo para interromper na hora.',
        'Online, todos os jogadores do Pátio veem o teste.',
      ] },
      { title: 'Pátio · Correções', items: [
        'Inimigos não aparecem mais dentro de uma casa quando estão na rua. Com você dentro, eles vão até a porta e entram um de cada vez, e saem do mesmo jeito atrás de você. Vale em todas as casas e no Domo geodésico, também online.',
        'Mordidas, golpes, tiros e explosões não atravessam mais a parede de uma casa: só acertam quem está do mesmo lado.',
        'O que está dentro do Domo geodésico (Vitrola, Jukebox, Gongo, Alvo de treino, botões, plataformas) não para mais notas, tiros nem bonecos do lado de fora.',
        'Acertar um zumbi ou alien com a nota desafinada de um instrumento em nível baixo não trava mais o som.',
      ] },
      { title: 'Pátio · Baixo elétrico', items: [
        'Novo instrumento: o Baixo elétrico, com 4 cordas e as duas escalas do Violão, Baixo vertical e Baixo horizontal. Dá para passar para 5 ou 6 cordas em Escalas.',
        'As notas do baixo têm um campo de força, como o ar de um subwoofer: as notas que passam perto são empurradas na direção do tiro. As que vinham na direção do boneco voltam ou desviam, e as de outros instrumentos vão mais rápido e mais longe. Nota mais grave, campo maior.',
        'Agachado, o baixo toca slap e pop. As cordas graves são batidas com o polegar: a nota vai menos longe, com um campo largo e forte, para abrir espaço de perto. As duas mais agudas são puxadas, uma oitava acima, e jogam para cima as notas e os inimigos por onde passam.',
        'Chocando, o baixo toca abafado com a palma: uma nota curta e surda, com um campo de força em volta do boneco que empurra notas e inimigos para longe dele.',
        'Correndo com Atirar segurado, o baixo toca em galope, uma colcheia e duas semicolcheias por tempo, junto com a música. O Galope pode ser ligado em qualquer instrumento, em Itens → Música.',
        'Slap e pop liga ou desliga em cada posição do boneco, em Itens → Dinâmica pelo estado.',
        'O campo de força também empurra os inimigos na direção do tiro, mesmo quando a nota só passa perto. Tocar sem parar segura a horda longe.',
        'Em Itens → Projétil, qualquer instrumento pode ter campo de força: escolha o tamanho, o empurrão e o que ele empurra (notas e inimigos, só notas ou só inimigos).',
        'O limite do inventário subiu de 50 para 52 itens.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
