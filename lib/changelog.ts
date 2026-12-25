export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.39.0',
    date: '24/12/2026',
    title: 'Espada de esgrima, paletas de cores e postes de luz no Pátio, golpe a cada flick, aberturas em quatro frases, expressão por estado, acordes e mira dos instrumentos, início suave, primeiro clique e ajustes no Pátio e na partida',
    groups: [
      { title: 'Pátio · Espada de esgrima', items: [
        'Nova Espada de esgrima, nos Esportivos: painel Itens, suportes do Modo editor e Baús. Todos os personagens usam, no Pátio online também.',
        'Golpe faz uma sequência de estocadas retas: direta, com passe (a ponta dá a volta na lâmina do outro e fura a defesa), uma batida curta e uma longa. De longe, com a ponta, o dano é maior.',
        'Apertar Atirar faz a parada: a lâmina cruza na frente por um instante e desvia notas, balas, golpes e mordidas que vêm de frente. Se der certo, o próximo golpe é a resposta, bem mais forte.',
        'Segurar Atirar deixa em guarda, com passos curtos; soltar dispara o afundo, com o corpo avançando atrás da lâmina. Correndo, vira a flecha e vai mais longe.',
        'Os ajustes ficam em Itens → Esgrima. As direções Estocada e Estocada com passe também podem entrar no combo de qualquer item.',
      ] },
      { title: 'Vestiário · Humanos', items: [
        'Cabelo loiro para as pessoas, em Cabeça → Cabelo e chapéu: Cabelo curto loiro, Cabelo longo loiro, Rabo de cavalo loiro e Coques loiros, cada um também na versão zumbi. Entram no Sortear e nos zumbis das hordas.',
      ] },
      { title: 'Pátio · Postes de luz', items: [
        'Novo Poste de luz no Modo editor (Elementos → Iluminação), com quatro coberturas: Globo aberto ilumina para todos os lados, Globo com tampa deixa escapar luz para cima, Meia cúpula ilumina para os lados e para baixo, e Cúpula fechada joga um cone de luz só no chão.',
        'No Editar do poste: cobertura, Intensidade, Alcance, Abertura e Cor da luz.',
        'Os postes de energia ganharam a caixa Luminária, com braço e lâmpada de rua: escolha o lado e ajuste a luz como no Poste de luz. Vale também para os postes que já estão nos seus Pátios.',
        'As luzes se apagam sozinhas de dia, das 8h às 18h na hora do céu do Pátio. Mude os horários ou desligue em Apagar durante o dia.',
      ] },
      { title: 'Pátio · Paleta de cores', items: [
        'Nova categoria Paleta de cores nas Configurações do Pátio: um filtro que redesenha a cena inteira em quatro cores, sem mexer nos botões e painéis. São nove paletas (Índigo, Gravura, Neon, Algodão-doce, Musgo, Abismo, Foto antiga, Noir e Portátil), além de Sem filtro.',
        'Embaixo da paleta escolhida ficam os ajustes: as quatro cores (Sombras, Cores frias, Cores quentes e Luzes), Intensidade, Contraste, Claridade e Força das cores.',
        'Ao criar um Pátio ou entrar num que você pode editar, um popup pergunta a paleta, com uma miniatura de cada uma, e a hora do dia. As mudanças aparecem na hora. Para não perguntar mais neste navegador, desmarque “Perguntar ao entrar no Pátio”.',
        'No Safari, no iPhone e no Firefox as paletas aparecem mais suaves: as sombras e luzes mudam, mas as cores quentes e frias só tingem de leve.',
      ] },
      { title: 'Pátio · Refrão', items: [
        'O campo que rebate as notas no Refrão agora aparece em volta do boneco, como uma bolha magnética violeta. Ele encolhe aos poucos durante os 10 segundos, até apagar bem perto do corpo, e a borda acende onde uma nota bateu. O rebate acompanha o tamanho do campo.',
      ] },
      { title: 'Pátio · Golpe', items: [
        'Segurando o clique direito (ou arrastando o dedo ou o botão Punch), cada flick, um movimento mais rápido numa direção, já solta um golpe sem esperar soltar. O golpe repete o trajeto desenhado desde o começo do arraste, ou desde o último flick, e termina na direção do flick. Flick maior, golpe maior.',
        'Continuando a segurar, o desenho recomeça dali: a linha mostra só o trecho novo, e o próximo flick golpeia esse trecho. Ao soltar, o que sobrou vira o último golpe.',
        'Enquanto você segura, a asa fica onde o último golpe terminou, e o próximo golpe parte dali. Ao soltar, ela volta à posição normal.',
        'Itens mais pesados golpeiam mais devagar no flick: o Lança-foguetes demora 40% mais que o Taco. Ajuste em Itens → Golpe → Peso no flick, separado do Peso (velocidade), que é o andar.',
        'A linha do trajeto ficou bem mais transparente, e o rastro do golpe, mais forte.',
        'A área que acerta e rebate é 20% maior que o movimento no flick. Ajuste em Itens → Golpe → Área de acerto extra no flick.',
        'O golpe forte dos bastões, do Passaguá e das mãos vazias também tem a opção Arraste do golpe, em Itens → Golpe forte. No Passaguá, cada flick com o Ataque segurado já solta um golpe forte com a carga acumulada, e a carga recomeça. No Bastão Jedi, a lâmina segue o arraste e cresce com a carga. Os outros continuam golpeando ao soltar.',
        'O Bastão Jedi faz o som da lâmina passando no golpe rápido e no forte, mais grave no forte.',
        'A mira encolhe enquanto o botão do golpe está apertado e volta ao tamanho normal ao soltar.',
        'O golpe a cada flick também vale no globo.',
        'Nova opção “Aplica um golpe a cada flick do arraste” em Itens → Golpe → Arraste do golpe, agora o padrão dos itens e das mãos vazias. O Bastão Jedi fica em “Repete à risca”, com o rastro brilhando. Com ela aparecem Duração mínima do golpe no flick (0,08 s) e Duração máxima (0,5 s). A lâmina seguindo o arraste e o golpe só ao soltar continuam como opções.',
      ] },
      { title: 'Pátio · Expressão por estado', items: [
        'O estado do boneco não muda mais o volume dos instrumentos: todos os estados tocam no mesmo volume, e parado ou andando o som fica mais forte que antes. O que muda agora é o que se toca.',
        'Agachado, Harpa de lira, Teclado, Hangdrum, Marimbula e Balalaika ganham uma segunda nota, com um intervalo parado, outro andando e outro correndo, como já era no Violão. O Harpejji também passa a ter três.',
        'Chocando, Harpa de lira e Teclado tocam o baixo junto (oitava abaixo e quinta), a Balalaika toca o acorde sobre a corda solta, e Sax, Clarinete, Oboé, Fagote, Trompete, Trompa e Cimbasso descem uma oitava.',
        'Planando, flautas, palhetas e violino ficam com um vibrato largo e lento, inclusive no meio de uma nota segurada; Teclado, Hangdrum e Marimbula deixam a nota soar mais.',
        'Pulando, a Harpa de lira e o Harpejji tocam um acorde de quatro notas; Voando e Planando, o Harpejji soma a oitava de baixo.',
        'Tudo continua ajustável em Itens → Dinâmica pelo estado. O que você já tinha mudado ali fica como estava.',
        'Com Ajustes → Debug ligado, uma linha discreta no alto, ao centro, mostra o estado do boneco e o que ele está mudando no instrumento.',
      ] },
      { title: 'Pátio · Acordes e munição dos instrumentos', items: [
        'Agachando ou chocando, o Violão e o Harpejji tocam intervalos escolhidos, sempre no tom da zona. Violão: décima agachado, sexta agachado andando, quinta agachado correndo, quinta e décima chocando. Harpejji: sexta agachado, terça e sétima chocando.',
        'As notas tocadas juntas saem afastadas umas das outras, e cada uma voa quando soa, em vez de saírem uma por cima da outra.',
        'Em Itens → Música e em Dinâmica pelo estado: o intervalo da 2ª, da 3ª e da 4ª nota, o Afastamento entre as notas (ângulo) e o Delay entre as notas.',
        'Violão: a recarga soa uma vez só, no início, e não mais a cada nota que volta.',
        'Violão: a Nota única (o quadradinho sozinho no arpejador) é uma nota simples, com o mesmo timbre das outras. A nota contínua continua disponível em Itens → Música → Nota sustentada no clique.',
        'O Harpejji agora toca gravações de uma guitarra elétrica limpa, com o dedo batendo a corda no traste, no lugar do som sintetizado.',
        'Todos os instrumentos têm o dobro de notas no pente, e os de sopro, o dobro de fôlego.',
      ] },
      { title: 'Pátio · Mira dos instrumentos', items: [
        'Correção: com o mouse ou o toque na tela, a Flauta, a Flauta tripla, a Vuvuzela, o Oboé, o Clarinete, a Harmônica e o Didgeridoo atiravam sempre ao lado da mira, mais longe dela quanto mais perto do boneco. Agora a nota passa pelo ponto da mira em qualquer altura e distância.',
        'Sax e tubas, com a campana longe da boca, não giram mais demais quando a mira está quase em cima do boneco.',
        'A nota segurada não entorta mais sozinha com a mira parada perto da borda da escala; ela só curva quando você mexe a mira para dobrar a nota.',
        'No Violão, a nota sozinha sai reta na mira; o leque aberto fica só para os acordes, centrado na mira.',
        'Trombone: trocar de parcial com a nota ligada não deixa mais a nota presa um pouco desafinada nem trava o jogo.',
      ] },
      { title: 'Pátio · Trombone', items: [
        'Mirando do lado esquerdo do boneco, a escala Vara fica espelhada: o pedal (a nota mais grave) em cima e a 8ª parcial embaixo; do lado direito continua o grave embaixo.',
        'Correção: a nota do Trombone e do Trombone baixo às vezes saía alguns graus abaixo ou acima da mira, sempre do mesmo tanto, quando a vara parava entre duas posições afinadas. Agora ela sai sempre na direção da mira; só a afinação acompanha a vara.',
      ] },
      { title: 'Pátio · Gaita e sopros', items: [
        'Mirando do lado esquerdo do boneco, a escala Gaita da Harmônica também fica espelhada, como o leque: o furo 1 (o mais grave) em cima e o 10 embaixo.',
        'O som de sopro que sai junto com as notas dos instrumentos de sopro está 30% mais baixo, inclusive nos gravados, como a Tuba Iberian. Ajuste cada instrumento em Itens → Música → Sopro junto com a nota.',
        'As respiradas dos instrumentos de sopro, quando o fôlego acaba ou na Respiração circular, tocam 25% mais baixas.',
      ] },
      { title: 'Pátio · Instrumentos de toque contínuo', items: [
        'Quanto mais perto do boneco a mira estiver ao clicar, dentro da célula da nota, mais suave a nota começa. No lado mais longe da célula, ela já entra com força total.',
        'No Slide, o feixe de luz sai do boneco aos poucos em vez de aparecer inteiro na hora: devagar no início suave, rápido no início brusco. Ele só acerta quando chega.',
        'Em Itens → Música: a caixa Início suave perto do boneco (ligada em todos os instrumentos), a duração dele e o tempo de Saída do feixe.',
      ] },
      { title: 'Mapa · Cidades', items: [
        'As descrições de 43 cidades ficaram mais curtas e diretas, em todos os idiomas.',
      ] },
      { title: 'Campanha', items: [
        'Toda fase da campanha agora abre com quatro frases em vez de cinco. Quase todas foram reescritas, nos oito idiomas.',
        'O botão com a última frase aparece bem mais cedo: 2 segundos depois da frase anterior (antes, 4,5).',
      ] },
      { title: 'Pátio · NPCs', items: [
        'Os NPCs agora conversam: no Editar do NPC, em Conversa, escreva as falas em ordem (do NPC ou do Player), escolha para onde cada uma leva (próxima, outra fala ou fim) e acrescente até 4 respostas para o player escolher. Dá para começar a primeira conversa numa fala diferente e testar tudo na hora com Testar conversa.',
        'No Pátio, chegue perto de um NPC com falas: a tecla Usar aparece acima dele. Usar abre o balão e passa as falas; nas respostas, Cima e Agachar escolhem e Usar confirma (ou clique). Pular ou se afastar fecha a conversa.',
        'Frases soltas: o NPC diz de vez em quando, num balão, uma das frases que você escreveu, enquanto alguém está por perto.',
      ] },
      { title: 'Pátio · Parquinho', items: [
        'Ao arrastar uma Montanha-russa para o Pátio, ela já nasce com o novo circuito Completa (2800 × 820 px): estação, subida com corrente, grande queda, acelerador, looping 360° redondo, dois morros de airtime e freio.',
        'Nova opção Formato do looping 360° no Editar da Montanha-russa: escolha entre Redondo (círculo perfeito, padrão) e Gota (clássico), remodelando ao vivo os loopings da pista e os novos carimbos + Looping 360°. O modelo Looping virou Looping Duplo.',
        'Novo parâmetro Inverter lado do boneco nas viradas (desligado por padrão) na Roda-gigante e no Star Flyer: desligado, o boneco mantém o lado em que embarcou durante toda a volta; ligado, vira de lado automaticamente nas viradas.',
      ] },
      { title: 'Pátio · Torres de transmissão', items: [
        'Nova caixa Torre como plataforma no Editar da torre (desligada por padrão): o boneco sobe e desce pelas laterais como numa escada, e anda ou se pendura nas barras horizontais e nos braços. Vale para cada torre, nos três modelos.',
      ] },
      { title: 'Globo · Portal', items: [
        'Na tela de seleção de personagem e habilidades, enquanto o botão mostra “Selecione um personagem”, ele fica sem fundo e sem borda, exibindo apenas o texto.',
        'As descrições dos popups das cidades no globo foram encurtadas para até 20 palavras (nos oito idiomas); em New Orleans 1953 ficou só a parte após os dois-pontos.',
        'Corrigidas as fotos que não abriam de Chicago 1958 (agora com apresentação no Chicago Blues Festival) e Manchester 1999 (skyline). Honolulu 1935 e Papeete 1960 agora mostram danças culturais no Merrie Monarch Festival e no Heiva.',
      ] },
      { title: 'Pátio · Domo geodésico', items: [
        'Corrigido: projéteis de armas, itens arremessados, feixes e explosões disparados do lado de fora de um Domo geodésico agora passam visíveis à frente da cobertura do domo em vez de sumirem atrás dela (mantendo o comportamento dentro do domo).',
      ] },
      { title: 'Pátio · Cenário', items: [
        'O Catavento ganhou a opção Colisor (subir nele) (desligada por padrão): ligada, libera pisos na passarela, base, cintas e topo do cubo, além das laterais escaláveis da torre.',
      ] },
      { title: 'Criativo', items: [
        'Salvar no BD funciona de qualquer lugar: o kit oficial da fase vai direto para o banco e vale para todo mundo a partir da próxima partida, sem deploy. Só para admin.',
        'As regras globais de Estados e Eventos também são salvas direto no banco pelo Salvar no game, com a lista do que muda para confirmar e as versões anteriores para voltar. Só para admin.',
        'O Salvar no BD pede confirmação antes de trocar o kit oficial e avisa se outra versão foi salva enquanto isso.',
      ] },
      { title: 'Partida', items: [
        'O primeiro clique numa peça sempre toca o som dela. Antes, em várias peças, só o segundo clique soava.',
        'Se o som ainda estiver carregando, ele toca assim que ficar pronto, mesmo que você já tenha soltado a peça.',
        'As peças com sons que crescem do silêncio, como o Riser de ruído de Goa, agora são ouvidas no clique.',
        'Vale na campanha, no online, no Criativo e na prévia dos kits no lobby.',
        'No hover ou foco das cartas de super-poderes, as demais abrem em onda com leve giro gradual, pequena descida no arco e resposta mais orgânica; a carta em foco também se endireita levemente.',
        'Na Partitura, clique simples apenas seleciona/desmarca a peça e clique duplo ativa/desativa o loop; a peça selecionada troca a borda branca pelo nome e conector da linha em branco sem transparência (linha e conectores de hover mantêm a transparência atual).',
        'No painel FX, o botão Voltar para a Partitura foi para o canto superior direito, no mesmo estilo redondo de On/Off e Minimizar.',
        'No editor MIDI, Accent (opacidade), Ratchet (divisórias internas) e Chance (contorno tracejado) passam a aparecer visualmente nas notas; o botão Arpeggiator agora abre/fecha seu painel com clique simples e inclui o botão Apply.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
