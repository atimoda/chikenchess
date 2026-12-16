export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the most recent versions live here: edit the top entry. Older ones are in changelog-archive.ts.
const RECENT = [
  {
    version: '2.31.0',
    date: '15/12/2026',
    title: 'Partidas de estudo no Criativo, cartas Freeze e Shield arrastáveis com prévia segurada e voo até a casa escolhida, Crossfader vertical ao lado do tabuleiro por padrão (com opção Posição do Crossfader nas Preferências), seis novas skins artísticas da Chi no Vestiário, novo impulso nos saltos, novos brinquedos dinâmicos de Parquinho com Peso por boneco e borda preta uniforme nos limites do Pátio',
    groups: [
      { title: 'Lobby · Kits', items: [
        'As fotos e os títulos dos kits ficam alinhados entre jogadores e bot. Kits em Aleatório mostram uma foto com “?” e o dado de sorteio mantém o mesmo tamanho após a escolha.',
        'O bot mostra a foto e os instrumentos do kit que vai usar na campanha, com a mesma prévia dos jogadores.',
      ] },
      { title: 'Amigos', items: [
        'Quem recebe um pedido de amizade vê um aviso com o nome de quem enviou e pode aceitar ali mesmo, sem fechar o lobby.',
      ] },
      { title: 'Criativo · Partida', items: [
        'O áudio volta na próxima nota disponível quando a interface demora a responder. Play e o toque no tabuleiro também ajudam a liberar o som no navegador.',
        'Monte uma posição, escolha de quem é a vez e ligue o bot para jogar. Dá para trocar o tipo e a dificuldade, desligá-lo para voltar à edição ou convidar um amigo por link.',
        'Escolha de 3 a 8 linhas e colunas de forma independente. Inverter lado gira o tabuleiro e troca as equipes. Redefinir traz de volta o tabuleiro 8×8 com as 32 peças nas casas iniciais.',
      ] },
      { title: 'Partida: cartas Freeze e Shield', items: [
        'Clicar e segurar uma carta de Freeze ou Shield já levanta e encolhe a cartinha imediatamente para a posição de arraste acima do clique/toque, mesmo sem mover o ponteiro, deixando claro que ela é arrastável.',
        'Arrastar Freeze ou Shield leva a cartinha junto acima do clique/toque mantendo o efeito do cursor e a prévia nas casas, e soltar em uma casa aplica o poder direto; clicar na carta também mantém a cartinha menor acima do cursor do mouse junto do efeito atual.',
        'Ao aplicar Freeze ou Shield em uma casa do tabuleiro (campanha, Mesa do Pátio e 1v1 online), a carta voa rapidamente até o centro da casa escolhida e os 3 ovos gastos voam do contador até o centro dessa mesma casa.',
      ] },
      { title: 'Partida: Posição do Crossfader', items: [
        'Nova opção Posição do Crossfader nas Preferências da partida (campanha, online e Mesa de chickenchess no Pátio), escolhendo entre Ao lado do tabuleiro (padrão) e Mixer.',
        'Em Ao lado do tabuleiro, o crossfader aparece na vertical imediatamente à esquerda da barra de chance ocupando toda a altura do tabuleiro (com espectrograma vertical ao fundo, clique para Play/Pause, duplo clique para centralizar e sincronização pela chance) e deixa de ser exibido dentro do widget Mixer.',
      ] },
      { title: 'Pátio · Golpes', items: [
        'Ao arrastar e soltar, a ponta do item acompanha o desenho, inclusive nos golpes carregados. A opção “Golpe acompanha trajetória desenhada” vem ligada em Itens.',
        'Configure separadamente o combo de golpes rápidos e o de golpes fortes. Um clique sem arraste usa a sequência do item.',
      ] },
      { title: 'Pátio · Robôs e zumbis', items: [
        'Os robôs que ficam depois da queda dos aliens mostram três níveis de estrago. Ao perder a última vida, se desfazem em pixels que quicam, se espalham e ficam no chão por 30 segundos.',
        'Os zumbis soltam um jorro de sangue a cada dano. Depois da queda, a poça se espalha sob o corpo e ambos ficam no cenário por 15 segundos.',
        'Em Vestiário → Boneco → Inimigos, o admin pode pré-visualizar os efeitos, ajustar os dois tempos de 0 a 5 minutos e regular ou desligar o jorro e a poça separadamente.',
      ] },
      { title: 'Boneco no Vestiário', items: [
        'Em Movimentos, Chi, Pig, Ken e Kids têm 21 opções com prévia animada. Dá para ajustar passos, saltos, voo, escalada e outros movimentos pelos mesmos valores do painel Personagem e comparar o resultado entre as classes.',
        'O painel Boneco reúne os ajustes de Humanoide, Pig, Chi, Ken e Kids. A Hit-area agora tem controles deslizantes e a prévia continua funcionando ao trocar de classe e pose.',
        'Em Movimentos → Olhar para cima, ajuste o ângulo da cabeça e arraste o ponto azul para mudar o eixo de giro. Pig e Ken ganharam giros próprios.',
      ] },
      { title: 'Super pulo e pulo chocando', items: [
        'No chão, segure Agachar e aperte Pular para abaixar um pouco mais. Dá para continuar andando. Solte Pular para saltar, sempre com a mesma força. No ar, o super pulo sai assim que você aperta.',
        'Nos dois saltos, o boneco dobra as pernas rapidamente, estica bem os joelhos no impulso e volta à pose normal no ar.',
      ] },
      { title: 'Chi Tech e Chiridescense', items: [
        'A Chi Tech tem placas de marfim sobre verde-jade, crista de folhas e circuitos luminosos que seguem as nervuras das penas.',
        'A Chiridescense tem penas peroladas com reflexos holográficos em ciano, lilás e rosa e uma única estrela na bochecha.',
        'As duas skins épicas já vêm liberadas em Raças → Galinhas. Você pode vestir cada uma inteira ou combinar suas nove peças com as de outras galinhas.',
      ] },
      { title: 'Vestiário: Chisograph, Chy Gradients, Asian Chic e Chigzhel', items: [
        'Chisograph: releitura gráfica da Caipira em impressão risograph de 3 tintas (amarelo girassol, rosa fluorescente e azul cobalto sobre papel creme), com sobreposição de tintas, retículas em 45°, desalinhamento sutil de chapas, olho índigo e pernas bicolor.',
        'Chy Gradients: inspirada em dirty gradients, misturando verde-ácido, tangerina queimada, rosa-carmim, ameixa e azul-petróleo oxidado com granulação analógica.',
        'Asian Chic: alta-costura oriental em seda preta obsidiana, laca vermelha imperial, rosto de porcelana com delineado e brinco de jade, gola mandarim, grampo e leque dourado com flor de ameixeira.',
        'Chigzhel: porcelana russa Gzhel branca esmaltada pintada à mão só em azul-cobalto, com rosa de cinco pétalas na asa, colar de gotas, folhas sombreadas e brilhos de esmalte.',
        'Todas vêm liberadas (raridade Épica) em Raças → Galinhas, com as nove peças avulsas para combinar livremente no globo e em todos os modos do Pátio (local, online, Modo editor e avatares).',
      ] },
      { title: 'Pátio: borda preta, cabeçalho, Modo editor e Catálogo de Pássaros', items: [
        'No teto e nas laterais do Pátio, a câmera agora limita a faixa preta visível à mesma largura configurada em Configurações do Pátio → Espaço abaixo do chão (em qualquer zoom, inclusive no acompanhamento, na luneta e no panorama manual; vale em todos os Pátios e modos, local e online).',
        'No cabeçalho do Pátio, o botão Editar (Modo editor) passou para o lado direito do botão Salvar (antes do título) e seu estado visual ativado agora acompanha o estado do Modo editor (e não a visibilidade do painel); o botão Chat passou para o grupo da direita, imediatamente à esquerda do botão Catálogo (em todos os Pátios e modos, local e online).',
        'Os botões do cabeçalho do Pátio agora têm uma sombra preta chapada de 1 px (30% de opacidade) nas bordas e nos ícones, melhorando o contraste sobre fundos claros ou variados do cenário (local, online e Modo editor).',
        'Os painéis de Personagem e de golpes/armas/instrumentos (“Config de Itens”) passaram para dentro das abas do painel do Modo editor, saindo do cabeçalho.',
        'Em Config de Itens, admins podem equipar o item selecionado no próprio boneco. Se o item ainda não está no inventário, vale a mesma regra de espaço e troca de Pegar.',
        'No painel do Modo editor: os três botões de encaixe (em cima, embaixo e à direita) foram agrupados num controle segmentado com divisórias; a barra de rolagem ficou oculta nos painéis do editor; o botão de ligar da Grade agora mostra “Ligado” quando ativo; as linhas divisórias entre títulos recolhíveis foram removidas e uma divisória foi adicionada abaixo do submenu de abas e acima dos botões finais (“Reverter para o padrão” / “Salvar no game”) em todos os painéis.',
        'No Catálogo de Pássaros, passar o mouse sobre um pássaro agora anima o desenho dele e toca um canto real sorteado da ave durante o hover.',
        'O painel de Lobby (Players) ganhou o botão Voltar ao globo ao lado esquerdo do botão Fechar, igual ao do painel Playgrounds (nos modos local e online).',
        'Os painéis de Lobby/Amigos e de Vestiário/Perfil/Amigos foram unificados em um único painel com as abas Local/Online, Amigos, Perfil e Vestiário (em todos os Pátios e modos, local e online): cada aba troca o conteúdo do mesmo painel, e quando outra aba está aberta o switch Local/Online fica mais apagadinho, ganha o mesmo destaque no hover das demais abas e, ao ser clicado, fecha a aba aberta e volta ao lobby.',
        'No painel Playgrounds, o botão de criação foi renomeado para “Criar novo Playground” com largura ajustada ao rótulo; os filtros das divisórias (Destaques, Favoritos e Salvos) passaram para a mesma linha do título, visíveis apenas quando expandidas e sem o botão verde de próximo item; e a listagem dos Pátios virou uma lista limpa sem caixas/bordas, separada por linhas divisórias.',
      ] },
      { title: 'Pátio: Parquinho e Peso dos bonecos', items: [
        'Novo grupo Parquinho no Modo editor com quatro brinquedos dinâmicos e redimensionáveis: Balanço (configurável de 1 a 4 assentos, padrão 2), Gangorra, Escorregador e Trepa-trepa (formatos Ponte reta, Arco e Escada em pirâmide), todos com escolha de cor e sincronizados em todos os modos do Pátio (local, tela dividida e online).',
        'No Balanço, subir em pé empurra o assento na direção da caminhada; apertar Usar (E) senta e fixa o boneco para embalar com esquerda e direita — acumulando inércia gradualmente até conseguir dar giros completos de 360° em torno da barra e pular lançado com o embalo.',
        'Novo parâmetro Peso (kg) por classe de boneco em Ajustes → Movimento (Pintinho/Kids 5 kg, Galinha 20 kg, Raposa 24 kg, Humano 50 kg e Porco 80 kg): na Gangorra, o lado mais pesado desce mais rápido, pode catapultar bonecos mais leves na ponta oposta e permanece caído do lado em que parou quando vazia; no Balanço, altera a inércia e a força do passo.',
        'No Escorregador, qualquer boneco sobe pela escada e acelera automaticamente pela calha curva em pose de escorregão (com freio ao segurar contra e boost ao agachar/chocar); no Trepa-trepa, dá para subir pelas escadas laterais, andar sobre as barras e se pendurar por baixo delas.',
      ] },
    ],
  },
  {
    version: '2.30.0',
    date: '14/12/2026',
    title: 'Nova configuração de Pátio para Vagalumes (0 a 100) com raio de iluminação gradual em volta de cada vagalume, novo elemento Farol no Modo editor com controle de intensidade e velocidade do giro da luz, novo estilo artístico Guache para o cenário do Pátio (céu pincelado, sol pintado à mão, nuvens esponjadas, textura nas montanhas, gaivotas animadas voando em bando e três novos biomas de chão Guache), e câmera vertical sem trava no teto com Altura limite liberada para mapas verticais',
    groups: [
      { title: 'Pátio: Vagalumes', items: [
        'Novos controles Vagalumes (0 a 100, padrão Desligado) e Raio da luz (0 a 300 px, padrão 90 px) em Configurações do Pátio, salvos em cada Pátio e nos padrões do jogo.',
        'Os vagalumes flutuam suavemente pelo Pátio com brilho pulsante em tons quentes e iluminam suavemente o cenário e os personagens ao redor com degradê radial gradual (vale em todos os Pátios e modos, local e online).',
      ] },
      { title: 'Pátio: Farol', items: [
        'Novo elemento “Farol” no grupo Cenário do Modo editor: torre cônica listrada em vermelho e creme sobre base escura, varanda com grade, lanterna iluminada, cúpula azul-marinho e feixe de luz volumétrico que gira com clarão frontal sincronizado e brilha com clareza mesmo à noite e sob contraluz.',
        'Configurações no Editar para regular a Intensidade da luz (0 a 200%, com 0 apagado) e a Velocidade do giro (−180 a +180 °/s, com 0 parado e sentido reversível), funcionando também em camadas de profundidade/parallax (em todos os Pátios e modos, local e online).',
      ] },
      { title: 'Pátio: estilo Guache, chãos pintados e Gaivotas', items: [
        'Novo estilo artístico Guache configurável em Configurações do Pátio: textura de pinceladas curvas e batidinhas no céu (com botão rápido “Guache” em Céu e luz), Estilo do sol “Guache” com borda orgânica e impasto, Tipo de nuvem “Guache” com batidinhas esponjadas (ajustáveis por Batidinhas e Esponjado) e slider “Textura guache” nas Montanhas.',
        'Nova categoria “Gaivotas” em Configurações do Pátio: bandos de gaivotas cruzando o céu com animação contínua de abrir e fechar as asas (estilos Guache de pincelada grossa ou Suave, com controles de Quantidade, Tamanho, Velocidade, Altura no céu, Bando e Cor).',
        'Três novos biomas de chão no Modo editor (Chãos e paredes): “Guache rosa”, “Guache pêssego” e “Guache laranja”, com contorno ondulado editável, textura de tinta esponjada, transição úmida-sobre-úmida na crista e borda orgânica pintada à mão (vale em todos os Pátios e modos, local e online).',
      ] },
      { title: 'Pátio: câmera vertical e Altura limite', items: [
        'A câmera vertical agora mantém o boneco sempre centralizado na altura visível em qualquer tamanho de tela e zoom (corrigindo o caso em que, em telas mais baixas, ela parava em y = 0 e prendia o boneco no topo da tela), e continua subindo sem travar quando o teto encosta no cabeçalho.',
        'No zoom-out total (quando a altura inteira do Pátio cabe na tela), o Pátio permanece encaixado na tela; no panorama manual, o deslocamento para cima vai até o teto passar pelo centro da tela sem se perder no preto.',
        'Liberado o limite máximo de “Altura limite” em Configurações do Pátio (antes travado em 8.000 u): a barra vai até 20.000 u e o campo numérico ao lado aceita qualquer valor a partir de 400 u (vale em todos os Pátios e modos, local e online).',
      ] },
      { title: 'Pátio: Suportes de item', items: [
        'Quando “Exibir mesa” está desligado no Suporte de item, a mesa agora é removida por completo — inclusive o colisor de plataforma/escalada, o tampo para pouso de itens e o apoio de gravidade no Modo editor (em todos os Pátios e modos, local e online).',
      ] },
    ],
  },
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
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
