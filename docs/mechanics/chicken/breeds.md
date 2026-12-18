# Raças de galinha do Vestiário

Comportamento atual (15/12, v2.31.0). Vale no globo e em todos os modos do Pátio (local, online, Modo editor), para cada player local.

## Quais são

Treze raças/skins da classe Galinha (nomes de exibição renomeados em 18/12; os ids não mudam), todas com o mesmo movimento (o da galinha configurada; ver [Personagens](characters.md)). A raça muda só o visual.

| Raça | Id | Categoria | Raridade | Origem | Visual |
| --- | --- | --- | --- | --- | --- |
| Chi Caipira | `caipira` | Galinhas | Comum | liberada | Dourada com detalhes vermelhos (a Chi) |
| Chi D'Angola | `angola` | Galinhas | Rara | conquista | Cinza-chumbo com pintas peroladas, cabeça pelada azulada |
| Onagadori | `onagadori` | Galos | Lendária | loja | Peito preto, dorso branco e cauda longuíssima |
| Chic Sedosa (Silkie) | `sedosa` | Galinhas | Incomum | conquista | Branca e fofa, pompom na cabeça, rosto escuro, brinco turquesa, pernas ardósia |
| Chic Polonesa | `polonesa` | Galinhas | Rara | conquista | Preta brilhante, grande topete branco, crista em V vermelha |
| Chic Sebright | `sebright` | Galinhas | Épica | conquista | Dourada com cada pena contornada de preto, crista rosa, cauda em leque |
| Ayam Cemani | `cemani` | Galos | Lendária | loja | Toda preta (crista, rosto, bico e pernas), reflexos verdes e roxos, cauda de foices |
| Chisograph | `riso` | Galinhas | Épica | liberada | Releitura gráfica da Caipira em impressão risograph de 3 tintas (amarelo girassol, rosa fluorescente e azul cobalto sobre papel creme), com sobreposição de tintas (coral, verde-azulado e violeta), retículas em 45°, chapas levemente desalinhadas, olho índigo sobre papel e pernas bicolor |
| Chi Tech | `chi-tech` | Galinhas | Épica | liberada | Estilo *organic tech* em jade e marfim, crista de folhas, nervuras de circuito e núcleo verde-limão na asa |
| Chiridescense | `chiridescense` | Galinhas | Épica | liberada | Iridescência holográfica com degradês perolados, reflexos em ciano, lilás e rosa e uma única estrela na bochecha |
| Chy Gradients | `chy-gradients` | Galinhas | Épica | liberada | Estilo *dirty gradients*: degradês granulados e sombrios em verde-ácido, tangerina queimada, rosa-carmim, ameixa e azul-petróleo oxidado com grão analógico |
| Asian Chic | `asian-chic` | Galinhas | Épica | liberada | Alta-costura oriental em seda preta obsidiana, laca vermelha imperial, rosto de porcelana com delineado e brinco de jade, gola mandarim, grampo e leque dourado com flor de ameixeira |
| Chigzhel | `chigzhel` | Galinhas | Épica | liberada | Porcelana russa Gzhel branca esmaltada pintada à mão só em azul-cobalto, com rosa de cinco pétalas (*agashka*) na asa, colar de gotas, folhas sombreadas e brilhos de esmalte |

## Como funcionam

- Em **Raças → Galinhas** ou **Galos**, escolher uma raça veste suas nove peças. Nas abas Cabeça, Penas, Corpo e Pernas, escolher uma peça troca apenas aquele espaço. O Vestiário oferece combinações dentro da classe atual. No caso da Chi, são crista, rosto, bico, barbela, pescoço, asas, cauda, corpo e pernas.
- A prévia, o avatar e a galinha em jogo acompanham a escolha. **Desfazer** restaura o visual salvo. Para o primeiro jogador, a escolha entra no rascunho da configuração central e o admin pode gravá-la com **Salvar no game** em Personagem. Os demais jogadores locais têm visual próprio.
- As skins usam o esqueleto e as coordenadas da Caipira. Mudam as cores das pernas e dos olhos, mas mantêm as animações, o ponto da boca e o movimento das asas da Chi. Cada peça das skins artísticas (`chi-skins.ts`) inclui os próprios degradês e recortes, funcionando sozinha em miniaturas, avatares e combinações.
- A Caipira, a Chisograph, a Chi Tech, a Chiridescense, a Chy Gradients, a Asian Chic e a Chigzhel vêm liberadas. As demais aparecem esmaecidas e podem ser testadas no Vestiário.
- Ao virar **Kid**, o corpo escolhido determina o pintinho inicial. A Sedosa, a Chi Tech e a Chigzhel usam Creme, a Chiridescense usa Prata, a Polonesa, a Ayam Cemani e a Asian Chic usam Preto e creme, a Sebright e a Chy Gradients usam Caramelo e as outras usam Amarelo-claro.
- **Voz:** só a Chi D'Angola tem cacarejos próprios ([Movimento](movement.md)); as outras usam os da galinha.
