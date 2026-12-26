# Raças de galinha e acessórios do Vestiário

Comportamento atual (19/12, v2.35.0). Vale no globo e em todos os modos do Pátio (local, online, Modo editor), para cada player local.

## Quais são

Treze raças/skins da classe Galinha (nomes de exibição renomeados em 18/12; os ids não mudam), todas com o mesmo movimento (o da galinha configurada; ver [Personagens](characters.md)). A raça muda só o visual.

| Raça | Id | Categoria | Raridade | Como vem | Visual |
| --- | --- | --- | --- | --- | --- |
| Chi Caipira | `caipira` | Galinhas | Comum | liberada | Dourada com detalhes vermelhos (a Chi) |
| Chi D'Angola | `angola` | Galinhas | Rara | loja | Cinza-chumbo com pintas peroladas, cabeça pelada azulada |
| Onagadori | `onagadori` | Galos | Lendária | conquista | Peito preto, dorso branco e cauda longuíssima |
| Chic Sedosa (Silkie) | `sedosa` | Galinhas | Incomum | loja | Branca e fofa, pompom na cabeça, rosto escuro, brinco turquesa, pernas ardósia |
| Chic Polonesa | `polonesa` | Galinhas | Rara | loja | Preta brilhante, grande topete branco, crista em V vermelha |
| Chic Sebright | `sebright` | Galinhas | Épica | loja | Dourada com cada pena contornada de preto, crista rosa, cauda em leque |
| Ayam Cemani | `cemani` | Galos | Lendária | conquista | Toda preta (crista, rosto, bico e pernas), reflexos verdes e roxos, cauda de foices |
| Chisograph | `riso` | Galinhas | Épica | liberada | Releitura gráfica da Caipira em impressão risograph de 3 tintas (amarelo girassol, rosa fluorescente e azul cobalto sobre papel creme), com sobreposição de tintas (coral, verde-azulado e violeta), retículas em 45°, chapas levemente desalinhadas, olho índigo sobre papel e pernas bicolor |
| Chi Tech | `chi-tech` | Galinhas | Épica | liberada | Estilo *organic tech* em jade e marfim, crista de folhas, nervuras de circuito e núcleo verde-limão na asa |
| Chiridescense | `chiridescense` | Galinhas | Épica | liberada | Iridescência holográfica com degradês perolados, reflexos em ciano, lilás e rosa e uma única estrela na bochecha |
| Chy Gradients | `chy-gradients` | Galinhas | Épica | liberada | Estilo *dirty gradients*: degradês granulados e sombrios em verde-ácido, tangerina queimada, rosa-carmim, ameixa e azul-petróleo oxidado com grão analógico |
| Asian Chic | `asian-chic` | Galinhas | Épica | liberada | Alta-costura oriental em seda preta obsidiana, laca vermelha imperial, rosto de porcelana com delineado e brinco de jade, gola mandarim, grampo e leque dourado com flor de ameixeira |
| Chigzhel | `chigzhel` | Galinhas | Épica | liberada | Porcelana russa Gzhel branca esmaltada pintada à mão só em azul-cobalto, com rosa de cinco pétalas (*agashka*) na asa, colar de gotas, folhas sombreadas e brilhos de esmalte |
| Chi Estreia | `chi-estreia` | Galinhas | Lendária | prêmio de Dortmund | Penas douradas, fraque azul-noite de lapela de seda, gravata branca, luva branca e crista penteada |
| Chi Valsa | `chi-valsa` | Galinhas | Lendária | prêmio de Dortmund | Vestido de baile, diadema, brinco e colar de pérolas, luva longa e cauda de babados |

## Como funcionam

- Em **Raças → Galinhas** ou **Galos**, escolher uma raça veste suas nove peças. Nas abas Cabeça, Penas, Corpo e Pernas, escolher uma peça troca apenas aquele espaço. O Vestiário oferece combinações dentro da classe atual. No caso da Chi, são crista, rosto, bico, barbela, pescoço, asas, cauda, corpo e pernas.
- A prévia, o avatar e a galinha em jogo acompanham a escolha. **Desfazer** restaura o visual salvo. Para o primeiro jogador, a escolha entra no rascunho da configuração central e o admin pode gravá-la com **Salvar no game** em Personagem. Os demais jogadores locais têm visual próprio.
- As skins usam o esqueleto e as coordenadas da Caipira. Mudam as cores das pernas e dos olhos, mas mantêm as animações, o ponto da boca e o movimento das asas da Chi. Cada peça das skins artísticas (`chi-skins.ts`) inclui os próprios degradês e recortes, funcionando sozinha em miniaturas, avatares e combinações.
- A Caipira, a Chisograph, a Chi Tech, a Chiridescense, a Chy Gradients, a Asian Chic e a Chigzhel vêm liberadas. As demais aparecem esmaecidas, com o cadeado; as de raridade até Épica são compradas na loja (ver [Loja do Vestiário](#loja-do-vestiário)) e as Lendárias virão de missões e conquistas (por enquanto só se testam no Vestiário).

## Acessórios

- Em **Vestiário → Acessórios**, cada jogador local pode combinar um dos dez chapéus, um dos oito óculos e um dos seis calçados. Clique para vestir ou substituir a peça daquela seção. Clique outra vez na selecionada para tirá-la. As peças só mudam o visual. As de Dortmund (Lanterninha, Quepe do Zelador, Binóculo de ópera e Polainas) têm cadeado até serem ganhas na [fase de Dortmund](../patio/campaign-rewards.md); as outras são livres. A mão, a bicada, o inventário, as colisões e as habilidades continuam iguais.
- A prévia e o personagem mudam juntos. As escolhas fazem parte do visual, inclusive no online e nos demais modos. Trocar de raça no Vestiário ou entrar pelo portal conserva as escolhas explícitas. Kids podem trocar acessórios sem crescer. **Desfazer** recupera o visual salvo do primeiro jogador e **Reverter para o padrão** em Personagem também repõe os acessórios. Visuais antigos começam sem escolha extra.
- Um chapéu cobre a crista ou o boné do cabelo. Escolher uma crista, cabelo ou chapéu em Cabeça tira o chapéu extra. A cartola e o monóculo de fábrica do [Pig capitalista](pig-banker.md) já aparecem selecionados no adulto. Trocar um deles substitui só aquela peça. Tirar o acessório também retira a peça equivalente do banqueiro. Escolher óculos em Cabeça do Pig tem prioridade sobre os óculos de Acessórios.
- Chapéus e óculos seguem a cabeça, com encaixes próprios por espécie e idade. A sola acompanha o pé e o cano gira com a canela. A **bota de obra** e a **galocha** têm cano 25% mais alto em Chi, Ken e humanos, inclusive nos Kids dessas classes. O Pig e o leitão mantêm o cano original. O tamanho do personagem escala o conjunto inteiro.

## Cartões do Vestiário

- O fundo da foto do cartão mostra a raridade (cinza Comum, verde Incomum, azul Rara, roxo Épica, laranja Lendária; a legenda das cores fica no fim da lista). O cartão mostra só a foto e o nome: não há rótulo de raridade nem de origem (liberado, conquista, loja).
- **Cadeado** no canto superior esquerdo: falta ao menos uma peça. **$** no canto superior direito: a peça (ou a raça inteira) que falta está à venda. **✓** no mesmo canto: é o visual atual (tem prioridade sobre o $).
- Vale para todas as classes (Chi, Pig, Ken, pessoas) e para cada player local, no globo e em todos os modos do Pátio.

## Loja do Vestiário

- Código: `lib/chicken/skin-shop.ts` (preços, `shopPrice`, o que foi comprado) e o popup em `components/chicken/chicken-vestiario.tsx`.
- **Clicar** num cartão com $ abre uma telinha por cima do Vestiário com a foto, o nome, o preço em Piks, logo abaixo dele o saldo da carteira (“Na carteira: N Piks”, em vermelho quando não dá para pagar) e os botões **Cancelar** e **Desbloquear**. Cancelar, Esc ou um clique fora fecham sem mudar nada. Cartões bloqueados sem $ (Lendárias) continuam sendo vestidos ao clicar, para testar.
- **Preço por peça:** Comum 50, Incomum 120, Rara 250, Épica 500 Piks. Lendária não se vende. Uma raça custa a soma das peças que ainda faltam (as já compradas não entram); se faltar uma peça Lendária, a raça não tem $.
- **Desbloquear** libera as peças que faltavam e veste o item (a peça no visual atual, ou a raça inteira). A compra é por espaço: comprar as Pernas da Chi D'Angola não libera a Crista dela. Desde 19/12 (v2.35.0) desconta o preço da [carteira](../patio/piks.md#carteira-e-cofre-1912-v2350); sem saldo suficiente o botão fica apagado e não compra (antes liberava sem cobrar nada).
- **Onde fica:** neste navegador (`localStorage`, `chickenchess:chicken-vest-bought:v1`), para todos os players locais. A carteira também é deste navegador; os Piks do saco do Pátio só entram nela ao voltar ao globo, então no Pátio a loja vende pelo que já está no Cofre.
- **Tudo liberado (dev)** no rodapé continua liberando tudo sem comprar.
- Ao virar **Kid**, o corpo escolhido determina o pintinho inicial. A Sedosa, a Chi Tech e a Chigzhel usam Creme, a Chiridescense usa Prata, a Polonesa, a Ayam Cemani, a Asian Chic e a Chi Estreia usam Preto e creme, a Sebright, a Chy Gradients e a Chi Valsa usam Caramelo e as outras usam Amarelo-claro.
- **Voz:** só a Chi D'Angola tem cacarejos próprios ([Movimento](movement.md)); as outras usam os da galinha.
