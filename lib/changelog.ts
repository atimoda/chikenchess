export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the most recent versions live here: edit the top entry. Older ones are in changelog-archive.ts.
const RECENT = [
  {
    version: '2.29.0',
    date: '12/12/2026',
    title: 'Novo elemento Texto no Modo editor (igual ao Quadro de lousa, só que sem moldura), e tanto o Quadro de lousa quanto o Texto agora podem ser inseridos dentro das casas; movimento de point-and-click nos golpes melee agora dispara no aperto (mouse/touch down); botões de horda de aliens agora vêm com Aleatório (a cada geração) por padrão para padrão, formação e movimentação, e com altura configurável relativa ao próprio botão; opção “Exibir mesa” nos Suportes de item (desligada por padrão); novo bioma de chão Ilha flutuante (estilo Avatar, com cachoeira, flâmulas e pedras flutuantes) e novo elemento Catavento solar no Modo editor; e melhorias cinematográficas de visual, áudio estéreo e limites de até 60s / 60 foguetes nos Fireworks',
    groups: [
      { title: 'Pátio: elemento Texto e lousas dentro das casas', items: [
        'Novo elemento Texto no grupo Treino do Modo editor: funciona como o Quadro de lousa (mesmo texto em giz com símbolos de teclas e botões, ajuste automático de tamanho e fantasma de treino opcional), mas sem a moldura nem a lousa atrás.',
        'Tanto o Quadro de lousa quanto o Texto agora podem ser colocados dentro das casas (inteiros entre as paredes e abaixo do teto do cômodo): ficam escondidos com a casa fechada, aparecem sobre o interior quando alguém entra na casa (e sempre no Modo editor), e o fantasma de treino respeita o cômodo.',
      ] },
      { title: 'Pátio: point-and-click nos golpes melee', items: [
        'O movimento de point-and-click dos golpes melee (botão direito do mouse com “Clique direito: point and click”, clique esquerdo de mãos vazias e toque na tela fora do anel de Golpe desenhado com mãos vazias ou item só de golpe melee) agora começa imediatamente ao apertar/tocar (mouse/touch down) e continua andando em direção ao ponteiro/dedo enquanto o clique ou toque permanecer segurado.',
        'O golpe em si (Golpe do combo ou Golpe desenhado) continua saindo ao soltar, como antes. Vale em todos os Pátios e modos, local e online.',
      ] },
      { title: 'Pátio: botão de horda de aliens', items: [
        'Padrão de aliens, Formação e Movimentação dos botões de horda de aliens agora vêm configurados como “Aleatório (a cada geração)” por padrão, variando a cada chamada tanto no aperto normal quanto no Modo switch (em todos os Pátios e modos, local e online).',
        'Para fixar um padrão, seguir o botão Padrão dos aliens ou usar grade/marcha clássicas, basta escolher a opção desejada no Editar do botão Aliens.',
        'Nova opção Altura (100 a 2000 px, padrão 750 px) no Editar do botão Aliens: a horda nasce e se movimenta numa altura relativa ao próprio botão gerador, funcionando também em plataformas elevadas e ilhas no céu (local e online).',
      ] },
      { title: 'Pátio: Suportes de item', items: [
        'Novo checkbox “Exibir mesa” na configuração do Suporte de item no Modo editor, desligado por padrão.',
        'A opção esconde ou mostra somente o gráfico da mesa em si; o nome do item, o item e o contador de tempo da próxima geração continuam aparecendo normalmente (em todos os Pátios e modos, local e online).',
      ] },
      { title: 'Pátio: Ilha flutuante e Catavento', items: [
        'Novo bioma de chão “Ilha flutuante” (Chãos e paredes, inspirado nas ilhas de Avatar): contorno editável em forma de penhasco cônico, grama iluminada com florzinhas douradas e opções configuráveis de Cachoeira animada, Flâmulas balançando e Pedras flutuantes ao redor.',
        'Novo elemento “Catavento” (grupo Cenário): torre cônica com cintas metálicas e pás em formato de folha translúcida nervurada que giram no vento, com opções de cor das pás, material da torre, número de pás (2 a 6) e velocidade/sentido de giro (funciona também em camadas de profundidade/parallax).',
      ] },
      { title: 'Pátio: Fireworks aprimorados', items: [
        'Efeitos visuais de fogos reformulados com bloom óptico suave, transição de cor durante o voo, brilho ambiente no céu, caudas duplas com glitter de carvão, fumaça iluminada por estouros vizinhos e coreografia com leques sincronizados e Grand Finale.',
        'Áudio estéreo dos fogos aprimorado com thump de morteiro, ruído marrom/rosa, reverberação procedural de céu aberto, assobio helicoidal, pops de Crossette e crepitação espacializada.',
        'Sliders de Fireworks ampliados para até 60 foguetes e até 60 segundos de duração.',
      ] },
    ],
  },
  {
    version: '2.28.0',
    date: '11/12/2026',
    title: 'Controles mobile estilo fightstick: botões físicos com borda fina e efeito de afundar ao apertar, manetes de movimentação e de Atirar (à direita, ligada por padrão) com base compacta e haste metálica visível, e opção “Transluscent buttons”; cabeçalho do Pátio mais limpo: botão do globo dentro de Playgrounds, botão Online/Local com texto branco, setas de trocar lobby ocultas por enquanto e Escalas agora como aba do Modo editor junto de Camadas, Grade, Pátio e Câmera; escala primária invertida verticalmente do lado esquerdo (graves no alto, agudas embaixo); bend de notas seguradas agora também curva a trajetória do projétil; fogos de artifício realistas configuráveis em eventos do Pátio; e novas configurações no botão de horda de aliens (padrões de espécies, formações, movimentações, velocidade, vida, quantidade e modos aleatórios a cada geração)',
    groups: [
      { title: 'Controles de toque', items: [
        'Novo visual padrão dos controles na tela (globo e todas as cenas do Pátio), inspirado em controle arcade de luta: botões coloridos com aro escuro fino, rótulo textual (Correr, Sentar, Pular, Punch, Throw, Roda, Pegar) e tampa abaulada que afunda para dentro enquanto apertados.',
        'Manete de movimentação à esquerda com base compacta, anel deslizante e haste metálica cromada visível que inclina e acompanha o arraste da bola vermelha.',
        'Manete de mira/Atirar à direita ligada por padrão no Pátio, no mesmo estilo fightstick com bola dourada e anel de disparo (pode ser ocultada em Controles → Touch Controls → Exibir analógico touch de mira).',
        'Nova opção “Transluscent buttons” em Controles → Touch Controls (desligada por padrão, salva no navegador e nos padrões do jogo) para voltar instantaneamente à aparência translúcida anterior.',
      ] },
      { title: 'Pátio: cabeçalho e Modo editor', items: [
        'Botão Voltar ao globo saiu do cabeçalho e foi para o topo do painel Playgrounds, à esquerda do botão de fechar, com ícone do globo branco.',
        'Botão do lobby (Online/Local) agora usa fonte branca sem transparência e fica na primeira posição (à esquerda de Playgrounds); os botões de Editar e Chat passam para a direita do título do Pátio, e as setas de Lobby anterior e Próximo lobby ficam ocultas por enquanto.',
        'Os botões de Camadas, Grade, Configurações do Pátio, Câmera de Mira e Escalas saíram do cabeçalho; Escalas passou a fazer parte das abas do painel Modo editor, no mesmo formato dos demais painéis.',
        'Em Configurações do Pátio → Piks, o controle “Zumbis e aliens que deixam Piks” agora varia de 1 em 1% (antes era de 5 em 5%) e vem com padrão de 3% (antes era 20%).',
      ] },
      { title: 'Pátio: Escala primária e bend', items: [
        'O lado esquerdo do leque da Escala primária agora é invertido verticalmente: notas mais graves no alto e mais agudas embaixo. O lado direito continua igual (graves embaixo, agudas em cima).',
        'O bend de uma nota segurada (que altera o pitch) agora também curva a trajetória do projétil dela enquanto a mira permanece na mesma célula (subir o pitch curva para cima, descer curva para baixo). Ao passar para outra célula, a nota anterior segue na direção em que estava e o bend passa a guiar a nova nota disparada.',
      ] },
      { title: 'Pátio: Fogos de artifício', items: [
        'Novo sistema de fogos de artifício realistas com foguetes que sobem soltando faíscas, estouros em 3D com sete estilos (Crisântemo, Peônia, Salgueiro, Palmeira, Anel duplo, Estalo e Crossette), caudas brilhantes, flash, fumaça iluminada e som sintetizado.',
        'Configurável diretamente no Editar de Baús (abertura), Fogueira da Miração (completude da Entidade/Boss), Jukebox e Vitrola (vitória nas fases de notas), Gerenciador de partida (vitória) e Mesa de chickenchess, com botão Testar para prévia ao vivo no Pátio; também dispara na Campanha do Templo e no fim do Campo minado.',
        'Novo elemento Lançador de fogos no Modo editor (grupo Efeitos) para posicionar morteiros pelo cenário e disparar shows coreografados com espera em qualquer evento do Pátio ou ao ser acertado.',
      ] },
      { title: 'Pátio: botão de horda de aliens', items: [
        'Novas configurações no Editar do botão Aliens (Modo editor), funcionando tanto no aperto normal quanto no Modo switch, para personalizar cada botão de horda separadamente.',
        'Padrão de aliens: Do botão Padrão, Aleatório (sorteia um padrão diferente a cada geração), Misturado (sorteia espécies e cores por alien), Catálogo (sorteia variações do Catálogo), além dos padrões fixos (Fileira, Despertar, Lanternas, Couraça, Gêmeos, Tambores, Enxame de Minis, Muralha de Cascos, Dragões e Todas as espécies).',
        'Formação geométrica: Grade, Em V, Losango, Círculo, Espalhado ou Aleatório (a cada geração).',
        'Movimentação: Marcha, Onda, Mergulho (aliens mergulham periodicamente em direção à galinha), Órbita, Perseguir, Quicar, Parado ou Aleatório (a cada geração).',
        'Ajustes de Velocidade (0,5× a 2,5×), Vida (0,5× a 3×) e Quantidade por aperto (fora do Modo switch, 1 a 24 ou Padrão). Vale em todos os Pátios e modos, local e online.',
      ] },
    ],
  },
  {
    version: '2.27.0',
    date: '10/12/2026',
    title: 'Pátio: o Violão ganha a sua escala (seis leques de cada lado, um por corda, com 7 degraus de trastes), afinações alternativas e dedilhado no ar; Piks, o dinheiro do jogo: notas verdes com o Porco, um saco de dinheiro pendurado abaixo das gaiolas, notas que saem voando quando o boneco morre e recompensas em Piks configuráveis; raça nova no Vestiário, o Porco capitalista, que já vem de cartola, monóculo, charuto e terno, com peças que servem em qualquer porco; dentro de uma casa, a tela mostra só quem está dentro; o avatar fica no canto enquanto qualquer parte do boneco aparece na tela, e os avatares do canto ficam juntos, sem buraco, quando um deles vai para a borda; os botões Aliens e Zumbis ganham o Modo switch, que liga e desliga com golpe e chama a horda sozinho; e o Trator com caçamba, que leva os players na caçamba, anda sozinho por evento do Pátio e pode ser dirigido',
    groups: [
      { title: 'Pátio: Violão', items: [
        'Escala nova, só dele: seis leques de cada lado dela, um para cada corda do violão. A altura para onde a mira aponta escolhe a corda (a mais grave para baixo, a mais aguda para cima) e os dois lados são iguais.',
        'Dentro de cada leque há 7 degraus, os trastes, escolhidos pela distância da mira: o mais perto é a corda solta e cada degrau para fora sobe uma nota da escala da música da zona. Toda nota do braço é do tom.',
        'De uma corda para a seguinte sobe o mesmo intervalo que as cordas do violão têm entre si. Numa zona em Mi menor, a afinação padrão dá as cordas de verdade: Mi, Lá, Ré, Sol, Si, Mi.',
        'Afinação: em Itens → Música dá para trocar a afinação do instrumento entre Padrão, Drop D, Double drop D, DADGAD, Open D / Open E, Open G / Open A, Open C e Quartas. A relação entre os leques muda junto. Também pode mudar por estado do boneco, em Dinâmica pelo estado.',
        'Notas por estado: de pé toca 1 nota; agachado, 2; chocando, 3; pulando, voando ou planando, 4 notas dedilhadas; no Slide, 4 notas ao mesmo tempo. O volume é o mesmo em todos os estados e não muda mais com a distância da mira.',
        'Dedilhado: no ar as 4 notas saem uma depois da outra, com uma semicolcheia entre elas no andamento da música da zona. Segurar Correr deixa o intervalo pela metade.',
        'Com mais de uma nota, elas formam o acorde da nota mirada dentro do tom, com o baixo primeiro (fundamental, quinta, oitava e terça acima), como num violão.',
        'O Dedilhado é uma opção de qualquer instrumento (Itens → Música → Dedilhado, ou por estado): Fusa, Semicolcheia, Colcheia ou Semínima.',
        'Em Escalas → Violão → Forma dá para mudar quantos degraus cada corda tem (4 a 12). Qualquer instrumento pode usar a escala Violão, e o Violão ainda pode ligar as outras escalas em Itens → Música → Escalas.',
        'Um Violão com a ficha salva antes passa sozinho para a escala e os estados novos; os outros números dele ficam como estavam.',
        'Vale em todos os Pátios, nos modos local e online.',
      ] },
      { title: 'Pátio: Piks, o dinheiro', items: [
        'Item novo de pegar: Piks, o dinheiro do Pátio. São notas verdes com o Porco, “o Capitalista”, desenhado como presidente; na nota pequena do jogo, o símbolo do meio é um focinho de porco com o cifrão.',
        'Uma nota solta vale 1 Pik. Valores maiores ficam no chão como um bolo de notas, mais grosso quanto mais vale.',
        'Pega-se como qualquer item: Usar/Pegar, Golpe ou Bicada. Os Piks não ocupam o inventário.',
        'Com os primeiros Piks o player ganha um saco de dinheiro, pendurado por um fio no canto superior esquerdo, abaixo das gaiolas. Ele balança com a câmera, é translúcido (dá para ver as notas bagunçadas enchendo o saco) e mostra o valor embaixo. Os outros players locais mostram um saquinho com o valor ao lado do avatar.',
        'Quando o boneco morre (vira Filhote), o saco rasga e todos os Piks saem voando por trás dele para o alto e caem devagar para todo lado: uma nota por Pik, até 60 notas.',
        'No ar, qualquer outro boneco pega as notas com Golpe ou Usar. No chão elas ficam paradas e qualquer um pega, inclusive quem morreu; notas que pousam juntas viram um bolo só.',
        'Recompensas em Piks, com valor padrão e ajustável: Baú (25 no simples, 150 no lendário), música vencida na Jukebox ou Vitrola (100), Entidade afinada (500), Mesa de chickenchess (200), cada título do Campo minado (50) e vitória na Partida (300 para cada player do time vencedor). Zero desliga.',
        'No Modo editor: grupo Dinheiro na aba Itens (bolo solto), “Piks” como item de cavalete e de item solto com o valor do bolo, e o campo Piks no Baú, na Jukebox, na Vitrola, na Fogueira da Miração, na Mesa de chickenchess e no Gerenciador de partida. Zumbi, alien e Campo minado ficam em Configurações do Pátio → Piks.',
        'Zumbis e aliens: por padrão 20% deles deixam Piks ao serem derrubados, de 1 a 10 por vez. Configurações do Pátio → Piks ajusta a chance, o mínimo e o máximo sorteados e se os que viram almas musicais (zumbi curado, alien harmonizado) também deixam; por padrão, só os derrubados por dano.',
        'O painel Itens ganhou a entrada Piks, com a nota em detalhe, os bolos e o saco.',
        'Os Piks só acumulam por enquanto (não há loja) e duram a sessão, como as gaiolas. Vale em todos os Pátios e modos, local e online.',
      ] },
      { title: 'Pátio: Trator com caçamba', items: [
        'Elemento novo no Modo editor, grupo Veículos: um trator amarelo puxando uma caçamba verde aberta em cima, com laterais de ripas. Solto da paleta, cai no chão; dá para virar para a esquerda.',
        'Os bonecos sobem na caçamba e andam junto com o trator. As laterais seguram quem está dentro: para sair, é pular por cima delas. O capô e o teto da cabine também são pisos.',
        'Modos: Desligado (parado e quieto), Ligado (fumacinha saindo do escapamento e uma leve tremidinha), Andando automático (acelera, anda e freia sozinho, com mais fumaça e as rodas girando) e Dirigido.',
        'Andar automático por evento do Pátio, escolhido no Editar: Ao abrir o Pátio, No início da partida (quando a partida do Gerenciador fica valendo) ou Quando alguém sobe na caçamba. Também no Editar: espera antes de andar, velocidade, distância do percurso (ou até o fim do Pátio) e o que faz no fim (para ligado, para e desliga ou volta ao lugar).',
        'Estilo battle royale: com “Põe os jogadores na caçamba”, quando a partida começa os jogadores dela vão para dentro da caçamba, o trator sai andando no Valendo! e cada um pula onde quiser.',
        'Dirigido: parado junto da cabine, Usar entra e senta na direção (aparece pelo vidro e a câmera acompanha). Esquerda e direita dirigem; Usar ou Pular sai por cima da cabine. O trator fica ligado onde parou.',
        'Vale em todos os Pátios e modos, local e online: online o dono do lobby move o trator, e quem está dirigindo move o que dirige.',
      ] },
      { title: 'Pátio: Modo editor', items: [
        'Aba nova Itens, à direita de Elementos, com todos os itens que se pegam no Pátio: Esportivos, Armas, Instrumentos, Habilidades especiais, Magia, Chaves, os itens da Grade de blocos (Chave dourada e Bomba), Gaiolas e Dinheiro (Piks). A aba Elementos fica só com o resto e ficou bem mais curta.',
        'Os cartões da aba Itens funcionam como antes: arrastar para o Pátio põe o item num cavalete (os Piks como bolo solto) e arrastar sobre um Baú põe o item dentro dele.',
        'Com a edição desligada, Elementos e Itens continuam alternando os cartões à mostra.',
        'Vale em todos os Pátios, nos modos local e online.',
      ] },
      { title: 'Vestiário: Porco capitalista', items: [
        'Raça nova de porco, o Porco capitalista (o banqueiro da nota de Piks): um porco rosa-claro de cara fechada que já vem vestido de cartola com fita dourada, monóculo de ouro, charuto, terno risca de giz com gravata verde, mangas com abotoaduras e calça social com sapatos de verniz. Lendária, da loja; fica na seção Porcos da aba Raças e se move como os outros porcos.',
        'No lugar da corrente das algemas, ele segura um relógio de bolso de ouro pela corrente; a Correntada sai com ele.',
        'As roupas não mostram pele, então servem em qualquer porco: com Pig, Pig Hampshire ou Pig Mangalica, escolha o terno em Corpo, as mangas em Braços e rabo e a calça em Pernas.',
        'Na aba Cabeça, os porcos ganham três seções: Chapéu (Sem chapéu ou Cartola), Óculos (Sem óculos ou Monóculo de ouro) e Boca (Sem charuto ou Charuto). Dá para tirar ou pôr cada um em qualquer porco.',
        'Com um porco ou uma raposa, a aba Penas passa a se chamar Braços e rabo, e as seções Asas e Cauda, Braços e Rabo.',
        'Correção: as miniaturas das peças de porco e de raposa no Vestiário e os avatares deles (no Pátio, na lista de players e na partida) mostravam só um pedaço da cabeça; agora enquadram a cabeça inteira, com o chapéu.',
        'Vale no globo e em todos os modos do Pátio (local, online, Modo editor), para cada player local.',
      ] },
      { title: 'Pátio: casas', items: [
        'Enquanto o 1º player (o que a câmera segue) está dentro de uma casa, os bonecos que estão do lado de fora deixam de ser desenhados: os outros players locais, os bots e os players de outros navegadores. Antes eles continuavam à vista, por cima do interior.',
        'Continuam aparecendo os bonecos que estão dentro da mesma casa ou de outra casa aberta nesta tela. Ao sair pela porta, todos voltam a aparecer na hora.',
        'Some junto o que é desenhado em volta de quem está escondido: nome, avatar sobre a cabeça ou na borda da tela (players de outros navegadores), mira, leque da escala, pente da arma e o arco do Golpe.',
        'Com o 1º player fora, nada muda: a casa em que outro player local entrou continua aberta e todos os bonecos aparecem.',
        'Vale em todos os Pátios, nos modos local e online.',
      ] },
      { title: 'Pátio: botões da horda', items: [
        'Os botões Aliens e Zumbis ganharam o Modo switch (Modo editor → Editar do botão). Ligado, o botão vira um interruptor: só golpes corpo a corpo (Golpe, golpes de cajado, Bicada) o ligam e desligam; tiros e arremessos não fazem nada.',
        'Ligado, ele fica afundado na base e azul brilhante; desligado, fica para fora e branquinho.',
        'Enquanto está ligado, chama a horda sozinho: a Quantidade de bichos (1 a 24, padrão 6) a cada X tempo (de 1 s a 5 min, padrão 10 s), os primeiros assim que é ligado. Eles aparecem na cena onde o player está, como num aperto.',
        'Limite na tela (1 a 60 ou sem limite, padrão 24): com essa quantidade de aliens e zumbis vivos, ele não chama nenhum; com espaço para menos, chama só os que cabem.',
        'No Aliens, a Quantidade é de aliens: a formação do padrão escolhido vem só com esse número, fileira por fileira de cima para baixo.',
        'Sem o Modo switch, os botões continuam como antes. Vale em todos os Pátios, nos modos local e online.',
      ] },
      { title: 'Pátio: avatares', items: [
        'Qualquer parte do boneco aparecendo na tela já conta como na tela, e o avatar dele fica no canto superior direito. Antes contava o meio do corpo, e um boneco no alto da tela, atrás dos botões do cabeçalho, ficava com o avatar flutuando embaixo dele como se estivesse fora.',
        'O avatar só vai para a borda quando o boneco inteiro saiu da tela, e volta ao canto assim que a primeira parte dele reaparece.',
        'Os avatares do canto ficam sempre juntos: quando um vai para a borda, os de baixo sobem para o lugar dele, cada um com a sua fileira de inventário e os contadores das gaiolas. A fileira de quem saiu continua aparecendo, embaixo das outras, e volta ao lugar junto com o avatar.',
        'No celular em pé, a fileira do primeiro player continua no alto mesmo quando o avatar dele vai para a borda.',
        'Vale em todos os Pátios e modos (local, online, Templo, Campo minado) e para os bots.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
