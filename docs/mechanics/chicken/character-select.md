# Seleção de personagem no portal do globo

Desde 19/12/2026 (v2.35.0). Código: `components/chicken/character-select.tsx` (tela), `lib/chicken/character-pick.ts` (classes, raças, diagramas e armazenamento), `lib/chicken/dexterity.ts` (regras da Destreza), `lib/chicken/roles.ts` (influência das Habilidades), `lib/chicken/unlocks.ts` (o que está desbloqueado). Testes: `tests/chicken-character-select.cases.cjs`.

Pelo controle: o foco começa na primeira classe, o losango em foco acende como no hover, A pega uma categoria do diagrama (↑↓ um nível, LT/RT dois, analógico esquerdo puxa) e Start é Jogar. Regras em [gamepad-ui.md](../gamepad-ui.md#escolha-de-personagem).

## Quando aparece

- Só no portal do globo que leva ao Pátio (`ChickenPortal` com `characterSelect`, em `components/world-map.tsx`). Os portais do Pátio (volta ao globo, pares de portais) não mostram a tela.
- O boneco entra no anel como antes (botão, Usar ou caminhada até o portal). Quando a animação de entrada termina (950 ms), ele continua dentro do anel, o clarão azul fica na tela e a seleção abre por cima dele, vazia (veja Etapas).
- **Jogar** guarda a escolha, marca a chegada pelo portal (a marca de 8 s começa agora, não na entrada) e vai para `/patio`.
- **Voltar** (×, ou Esc) descarta as mudanças, apaga o clarão e tira o boneco do anel: ele cai de novo do alto da tela, num ponto da parte esquerda (12% a 62% da largura), longe do portal (`dropAt` do engine).
- O seletor online/local do botão do portal continua valendo.

## Etapas

- O painel fica centralizado na vertical; quando não cabe na altura, rola. A altura dele não muda ao escolher ou desmarcar um personagem (desde 29/12, v2.42.1): o lugar da linha de raças, e o dos botões do admin, já fica guardado, invisível. Se outra coisa mudar o conteúdo, a altura acompanha aos poucos (0,32 s).
- Abre vazio: sem título, um Chi Caipira cinza e transparente no lugar do boneco grande, a linha das cinco classes e, embaixo dela, o boneco e os três diagramas da Especialidade com todas as categorias à mesma distância do centro. Os nomes e os níveis das categorias ficam escondidos: aparecem aos poucos (0,3 s) quando um personagem é escolhido e somem aos poucos quando não há mais nenhum; trocar de personagem não os esconde (desde 29/12, v2.42.1). Sem classe os diagramas ficam cinzas e apagados (círculos, ícones e textos, 40% de opacidade) e não se movem (nem arraste, nem teclado, nem brilho); ao escolher uma classe voltam às cores (0,3 s). O botão **Jogar** fica 40 px à direita do boneco grande, centralizado verticalmente com ele (em telas estreitas `< 640 px`, abaixo dele), mantendo o boneco centralizado no painel; enquanto vazio, fica apagado, não responde, sem fundo nem borda (só o texto), e diz “Selecione um personagem”.
- O losango da classe é a raça base dela (Chi Caipira, Pig, Ken, Muié, Homi; desde 20/12, v2.36.0). Clicar numa classe escolhe essa raça base (se o jogador não a tiver, a primeira raça desbloqueada da classe) e abre embaixo, encaixada, a linha das outras raças dela (a base não se repete ali); as raças ocupam o lugar já guardado, sem mover os diagramas, e as categorias deslizam até a Especialidade de fábrica daquela raça (0,3 s; na raça base é a da classe, veja [Especialidade de cada raça](#especialidade-de-cada-raça)). O boneco grande ganha cores, o título vira o nome da raça (“Chi Caipira”, “Pig”…) e o botão passa a dizer **Jogar**, liberado. Os diagramas ficam um pouco mais perto da linha de raças (28 px a menos de espaço). Com outra raça da classe escolhida, o losango da classe fica com a borda verde mais escura e clicar nele volta à raça base. Clicar de novo na classe com a raça base escolhida a desmarca: as raças voltam para dentro do losango dela, os diagramas voltam ao equilíbrio, e a tela volta ao estado vazio.
- Escolher outra raça troca o boneco grande e o título, e as categorias deslizam até a Especialidade de fábrica dela (desde 20/12, v2.36.0; o que tinha sido arrastado nos diagramas é substituído). Clicar numa raça bloqueada não muda os diagramas.
- Passar o mouse numa raça mostra aquele boneco transparente no lugar do boneco grande e o nome dela no título, também transparente; ao sair, voltam o boneco e o título anteriores. Numa classe é o mesmo, com a raça base dela. Os losangos não têm dica de texto (o nome já aparece no título). No toque não há prévia.
- Nomes na seleção: dentro de Muié e Homi, a pessoa zumbi adulta se chama só “Zumbi”; as crianças zumbis, “Minina-zumbi” e “Minino-zumbi”. No Vestiário os nomes continuam os de lá.
- Sem títulos de seção nem nos diagramas: a tela mostra direto a linha de classes, a linha de raças e os diagramas. Botões mostram a mãozinha do cursor.

## Classe e Raça

- Classes: **Chi**, **Pig**, **Ken**, **Muié** e **Homi**, uma de cada vez. Cada losango (77 px) mostra o boneco da raça base da classe.
- Classes e raças ficam cada uma numa linha só, sem quebra, encaixadas como uma colmeia (desde 20/12, v2.36.0): cada raça fica entre dois losangos da linha das classes, com a mesma distância de borda a borda (10 px) que os losangos das classes têm entre si. A linha das raças se põe embaixo da classe escolhida, tão perto quanto o encaixe deixa, sem passar mais de meio losango além das pontas da linha das classes (com duas opções iguais, a mais perto do meio); a que é mais larga que a das classes fica no meio (`raceRowShift`). As duas linhas rolam juntas: quando cabem, ficam centralizadas; quando não cabem, rolam para o lado: arrastando com o mouse (um arraste de mais de 5 px não conta como clique) ou com o dedo (rolagem do navegador). A barra de rolagem fica escondida.
- Ao passar o mouse (ou focar pelo teclado) num losango desbloqueado, uma luz corre pela borda com um brilho que a acompanha. Bonecos bloqueados não brilham.
- A primeira classe escolhida tira as suas raças de dentro do losango dela: saem de trás do losango, pequenas, e crescem até o seu lugar (0,34 s, uma depois da outra). Trocar de uma classe para outra não fecha nada (desde 20/12, v2.36.0): a fileira de raças troca na hora, sem animação, e continua visível, então o painel não muda de altura; os três diagramas ficam no mesmo lugar e só as categorias deslizam até a Especialidade de fábrica da nova classe (0,3 s). Desmarcar a classe faz as raças voltarem para dentro do losango dela, encolhendo e sumindo (0,23 s, com um pequeno atraso entre elas), e os diagramas voltam ao equilíbrio. Durante as animações a linha não corta os losangos. Com “reduzir movimento” no sistema, tudo é imediato.
- Escolher uma classe começa a Especialidade pela de fábrica da raça escolhida nela (a base, quando desbloqueada: a da própria classe). A de fábrica das classes, em níveis (0 Desastre a 6 Virtuoso, soma 8), é `CODE_CLASS_DEX` enquanto o admin não salvar outra:

| Classe | Instrumentos (Sopros, Cordas, Teclas, Percussão) | Armas (Armas Leves, Pesadas, Utilitárias) | Habilidades (Healer, Crowd Control, Tank, Fragger) |
| --- | --- | --- | --- |
| Chi | 0, 3, 0, 5 | 5, 0, 3 | 4, 0, 0, 4 |
| Pig | 5, 0, 2, 1 | 0, 6, 2 | 0, 4, 4, 0 |
| Ken | 4, 4, 0, 0 | 2, 1, 5 | 1, 0, 3, 4 |
| Muié | 0, 1, 6, 1 | 3, 3, 2 | 2, 2, 2, 2 |
| Homi | 0, 2, 0, 6 | 3, 3, 2 | 2, 2, 2, 2 |

- As raças são as do Vestiário daquela classe (galinhas e galos para Chi; os porcos; as raposas; Muié, Minina e as zumbis delas para Muié; Homi, Minino e os zumbis deles para Homi), cada uma desenhada no seu losango: primeiro as que o jogador tem desbloqueadas, depois as bloqueadas, cada grupo na ordem da classe (a base fica no losango da classe).
- Bonecos que o jogador ainda não desbloqueou ficam cinzas e não podem ser escolhidos. A prévia de um deles no boneco grande (mouse em cima, ou o clique, por 0,9 s) fica cinza com um cadeado no canto; clicar faz o boneco grande tremer de lado, em “não” (0,38 s; sem tremer com “reduzir movimento”). Uma classe só fica bloqueada se nenhuma raça dela estiver desbloqueada. A regra é a do Vestiário (`lib/chicken/unlocks.ts`): Chi Caipira e as skins Chi, Pig, Ken e as pessoas vêm com o jogador; “Tudo liberado (dev)” do Vestiário libera tudo neste navegador. Desbloqueio por missões, conquistas e compra ainda não existe.
- De cima para baixo (desde 20/12, v2.36.0): o título (nome da raça), as linhas de classes e raças, o boneco em tamanho grande e os três diagramas; título e boneco conforme as Etapas.
- Ao entrar no Pátio, a raça confirmada vira o visual do Player 1 uma única vez, como se escolhida no Vestiário (vai para os ajustes locais do navegador e para o online). Mantém os [acessórios](breeds.md#acessórios) escolhidos no Vestiário. Um Filhote continua Filhote até encher a barra de música.

## Especialidade: diagramas de Destreza

Três diagramas, cada um com seus próprios níveis de Destreza:

| Diagrama | Categorias |
| --- | --- |
| Instrumentos | Sopros, Cordas, Teclas, Percussão |
| Armas | Armas Leves, Pesadas, Utilitárias |
| Habilidades | Healer, Crowd Control, Tank, Fragger |

- Cada categoria é um losango com ícone, o mesmo formato dos personagens (desde 29/12, v2.42.1; antes, um círculo), sobre o seu raio a partir do centro. A distância ao centro é o nível: há um anel para cada um, com a mesma distância entre eles, de Desastre (a borda, a 150 px do centro) a Virtuoso (58 px), e a categoria sempre para num anel. O tamanho acompanha o nível: em Virtuoso o dos losangos dos personagens (77 px), diminuindo em linha reta até a metade (38,5 px) em Desastre; o ícone diminui junto, e o nome e o nível mantêm o tamanho do texto. Diagrama de 360 px. Quatro categorias ficam nas diagonais; três, uma em cima e duas embaixo. Nome com 13 px e nível com 12 px.
- Embaixo (ou em cima, nos losangos que apontam para cima) aparecem o nome e o nível, centralizados no losango: “Avançado”.
- Ícones: Sopros um trompete, Cordas um violão, Teclas um teclado simples (cinco teclas brancas e três pretas), Percussão um tambor; Armas Leves uma pistola, Pesadas uma bazuca, Utilitárias uma carta de baralho (`components/chicken/dex-icons.tsx`); Healer, Crowd Control, Tank e Fragger seguem com coração, ímã, escudo e mira.
- Níveis, do menor ao maior: Desastre (0), Iniciante (1), Intermediário (2), Avançado (3), Especialista (4), Mestre (5), Virtuoso (6). O losango e o texto mudam de cor do cinza (Desastre) ao dourado (Virtuoso).
- **Soma fixa** (desde 29/12, v2.42.1; antes eram percentuais que somavam 100, até 50 cada): os níveis de um diagrama somam sempre 8, o de um Virtuoso com dois Iniciantes (`DEX_TOTAL`). Por igual: quatro Intermediários, ou Avançado, Avançado e Intermediário nas Armas.
- **Nível por nível:** a categoria arrastada pula de anel em anel. Cada nível que ela sobe tira um nível de uma das outras, e cada nível que ela desce dá um a uma das outras (`setLevel`). Quem dá ou recebe é escolhido para que as outras mantenham a proporção que tinham no início do arraste; um Virtuoso só perde quando ninguém mais tem o que dar, e quem está em Desastre só ganha quando as demais estão cheias. O arraste é calculado a partir dos níveis do início dele: voltar ao ponto de partida restaura todos.
- Teclado: cada losango é um controle deslizante (só com uma classe escolhida); setas sobem ou descem um nível, Page Up/Down dois, Home Desastre, End Virtuoso.
- **O que foi salvo em percentuais** (a parte `classDex` do game, a escolha guardada no navegador e o visual que chega de um navegador ainda não atualizado) é lido como níveis (`levelsOfShares`): as diferenças aumentam até caber na soma (50/25/25, um Virtuoso e dois Avançados, vira um Virtuoso e dois Iniciantes), a categoria mais forte continua sendo a mais forte e nenhuma passa do nível que tinha. Não precisa de migração: o primeiro Salvar no game grava a parte inteira em níveis.
- Os diagramas começam sempre na Especialidade de fábrica da raça escolhida; o que foi confirmado antes continua valendo no jogo até uma nova confirmação.
- **Salvar no game (admin, desde 20/12, v2.36.0):** com uma classe escolhida e a conta admin logada, o canto inferior direito do painel (abaixo de 1024 px de largura, embaixo do Jogar) mostra, pequenos, **Reverter para o padrão**, **Versões** e **Salvar no game**. Salvar no game grava os três diagramas como a nova Especialidade de fábrica da raça escolhida, depois da confirmação com o que muda, e mantém as outras classes e raças como o game as tem. Na raça base grava a da classe (“Pig › Habilidades › Tank”); nas outras raças grava o ajuste dela sobre a classe (“Chi D'Angola › Instrumentos › Sopros”), que continua relativo: se a classe mudar depois, a raça acompanha. Reverter para o padrão volta os diagramas à de fábrica da raça escolhida (apagado quando já estão nela). Fica na parte `classDex` dos padrões do game (`saveDefaultClassDex`, migração `202612200001_game_defaults_class_dex.sql`); sem nada salvo valem os níveis da tabela acima (`CODE_CLASS_DEX`). A tela relê os padrões do game ao abrir; quem já tinha confirmado uma escolha continua com ela. Quem não é admin não vê esses botões.
- Armas por enquanto só ficam guardadas e aparecem na tela; ainda não mudam o jogo.

## Especialidade de cada raça

Desde 20/12 (v2.36.0); em níveis desde 29/12 (v2.42.1). Código: `lib/chicken/race-dex.ts` (`CODE_RACE_NUDGES`, `raceDex`). Cada raça que não é a base da classe tem um ajuste: níveis somados ou tirados de cada categoria da Especialidade de fábrica da classe, com soma 0 em cada diagrama. A raça base (Chi Caipira, Pig, Ken, Muié, Homi) usa a da classe. O resultado fica entre Desastre e Virtuoso por categoria e soma 8. Por ser um ajuste e não níveis fixos, a raça acompanha a classe quando o admin muda a classe. O admin pode gravar o ajuste de uma raça (Salvar no game com ela escolhida); fica na parte `classDex`, na chave `races`, só para as raças que diferem do código.

Os ajustes do código saíram dos percentuais que o game tinha em 28/12, inclusive os que o admin tinha salvado para as pessoas. A Especialidade de fábrica de cada raça, com as classes da tabela acima, na ordem Instrumentos (Sopros, Cordas, Teclas, Percussão) · Armas (Leves, Pesadas, Utilitárias) · Habilidades (Healer, Crowd Control, Tank, Fragger):

| Raça | Instrumentos | Armas | Habilidades | Por quê |
| --- | --- | --- | --- | --- |
| Chi D'Angola | 1, 3, 0, 4 | 5, 0, 3 | 3, 0, 0, 5 | galinha-d'angola: o grito de alarme mais alto do terreiro, corre e voa bem, caça carrapato e cobra em bando; mãe descuidada |
| Onagadori | 0, 4, 0, 4 | 4, 0, 4 | 5, 0, 0, 3 | galo japonês de cauda longa: dócil e parado (a cauda quase não o deixa voar), o alcance da cauda; koto e shamisen |
| Chic Sedosa | 0, 3, 1, 4 | 5, 0, 3 | 5, 0, 0, 3 | a galinha mais choca que existe (adota qualquer ovo), dócil, não voa |
| Chic Polonesa | 0, 3, 1, 4 | 5, 0, 3 | 4, 0, 0, 4 | o topete tapa a visão (assustadiça, mira pior) e chama atenção; a polonaise de Chopin |
| Chic Sebright | 0, 4, 0, 4 | 5, 0, 3 | 3, 0, 0, 5 | garnisé de verdade: miúda, agitada e boa voadora; choca pouco; penas rendadas |
| Ayam Cemani | 0, 2, 1, 5 | 5, 0, 3 | 3, 0, 0, 5 | toda preta, ave ritual de Java, alerta e arisca; gamelão (gongos e metalofones) |
| Chisograph | 0, 2, 1, 5 | 5, 0, 3 | 4, 0, 0, 4 | a Caipira impressa em risografia: o compasso da prensa, tintas sobrepostas |
| Chi Tech | 0, 3, 1, 4 | 5, 0, 3 | 5, 0, 0, 3 | tecnologia orgânica (folhas e circuitos): sintetizadores e engenhocas, cultiva mais do que caça |
| Chiridescense | 0, 3, 1, 4 | 5, 0, 3 | 4, 0, 0, 4 | brilho holográfico que ofusca; pads de sintetizador |
| Chy Gradients | 0, 3, 0, 5 | 6, 0, 2 | 3, 0, 0, 5 | suja, granulada e ácida: bateria grunge e cordas distorcidas, golpes mais pesados |
| Asian Chic | 0, 4, 1, 3 | 5, 0, 3 | 4, 0, 0, 4 | alta-costura oriental: guzheng, erhu e dizi; o leque |
| Chigzhel | 0, 4, 0, 4 | 5, 0, 3 | 5, 0, 0, 3 | porcelana Gzhel russa: balalaika, domra e zhaleika; graciosa, não é de briga |
| Chi Estreia | 0, 4, 0, 4 | 5, 0, 3 | 4, 0, 0, 4 | a noite de estreia, de casaca: cordas de arco e a batuta |
| Chi Valsa | 0, 4, 0, 4 | 5, 0, 3 | 4, 0, 0, 4 | vestido de baile e três tempos: cordas e sopros, leve |
| Pig Hampshire | 5, 0, 2, 1 | 1, 6, 1 | 0, 4, 4, 0 | magro e musculoso, ativo, rústico e bom de pasto; bateria do rock americano |
| Pig Mangalica | 5, 0, 2, 1 | 0, 6, 2 | 0, 3, 5, 0 | o porco-lã húngaro de banha, gordo, aguenta frio, calmo; címbalo e violino cigano |
| Porco capitalista | 5, 0, 3, 0 | 0, 5, 3 | 0, 5, 3, 0 | o cofrinho: dinheiro e cartas, controla o mercado; as teclas da caixa registradora |
| Ken prateada | 4, 4, 0, 0 | 2, 1, 5 | 1, 1, 3, 3 | raposa-vermelha preta e prata (as raposas mansas da fazenda de Belyaev): um pouco mais amigável |
| Ken marmorizada | 4, 4, 0, 0 | 2, 1, 5 | 1, 1, 3, 3 | cor de criação da raposa-vermelha, chama atenção |
| Ken do-ártico | 4, 3, 0, 1 | 2, 1, 5 | 1, 0, 4, 3 | o pelo mais quente de todos (−50 °C), anda milhares de km, as maiores ninhadas, pai e mãe criam; tambor inuíte |
| Ken cinzenta | 4, 4, 0, 0 | 2, 1, 5 | 1, 1, 2, 4 | sobe em árvore, ágil e onívora |
| Ken corsac | 4, 4, 0, 0 | 2, 1, 5 | 1, 1, 3, 3 | raposa da estepe, social (divide toca, caça em grupinhos no inverno), corre mal mas escala bem, aguenta muito sem comer e beber; dombra |
| Ken tibetana | 5, 3, 0, 0 | 3, 1, 4 | 0, 1, 4, 3 | cara quadrada, baixa e firme no planalto, caça pikas em par e atrás dos ursos-pardos; trompas dungchen |
| Ken Feneco | 3, 4, 0, 1 | 3, 0, 5 | 1, 1, 2, 4 | o menor canídeo, orelhas enormes que ouvem a presa debaixo da areia, salta longe e alto |
| Ken do-deserto | 5, 3, 0, 0 | 3, 0, 5 | 0, 1, 3, 4 | esguia e rápida, aguenta calor e sede; a flauta ney |
| Ken orelhas-de-morcego | 4, 4, 0, 0 | 2, 1, 5 | 1, 1, 3, 3 | come cupins (ouve-os debaixo da terra), muito social, o macho cria os filhotes |
| Muié zumbi | 0, 1, 6, 1 | 0, 6, 2 | 1, 6, 1, 0 | ajustada pelo admin |
| Minina | 3, 0, 5, 0 | 1, 1, 6 | 2, 2, 1, 3 | ajustada pelo admin |
| Minina-zumbi | 6, 0, 2, 0 | 0, 2, 6 | 0, 1, 1, 6 | ajustada pelo admin |
| Homi zumbi | 0, 4, 0, 4 | 1, 1, 6 | 5, 0, 3, 0 | ajustada pelo admin |
| Minino | 1, 2, 0, 5 | 4, 2, 2 | 2, 2, 1, 3 | idem |
| Minino-zumbi | 0, 6, 0, 2 | 6, 1, 1 | 6, 1, 0, 1 | ajustada pelo admin |

As skins artísticas da Chi (Chisograph, Chi Tech, Chiridescense, Chy Gradients, Asian Chic, Chigzhel) e o Porco capitalista não são raças reais: o ajuste segue o tema delas. Ao confirmar, os diagramas da raça (como estão na tela) valem no jogo como qualquer escolha: Instrumentos na Destreza dos instrumentos e Habilidades na influência sobre o boneco, abaixo.

## Destreza nos instrumentos

`lib/pigchicken/instrument-skill.ts`; aplicada em `lib/pigchicken/combat.ts` (`setInstrumentDex`, `def()`, `detuneNow`). A categoria do instrumento na mão (pela tabela de `shotClass` em `souls.ts`: sopros, cordas, teclas, percussão) dá o nível dele. Em **Avançado** o instrumento toca exatamente como está configurado; antes da primeira escolha confirmada, também. Os números são multiplicadores sobre os do instrumento (com a postura de dinâmica já aplicada). Os de fábrica:

| Nível | Notas por segundo | Velocidade | Alcance | Dano (e explosão) | Espalhamento | Recarga e carga | Espera do golpe | Duração do golpe | Dano do golpe | Desafinação |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Desastre | 0,6 | 0,75 | 0,7 | 0,55 | 2,5 | 1,6 | 1,8 | 1,5 | 0,6 | até 0,7 semitom |
| Iniciante | 0,75 | 0,85 | 0,82 | 0,72 | 1,7 | 1,3 | 1,4 | 1,25 | 0,78 | até 0,3 |
| Intermediário | 0,9 | 0,93 | 0,92 | 0,88 | 1,25 | 1,12 | 1,15 | 1,1 | 0,9 | até 0,1 |
| Avançado | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | — |
| Especialista | 1,08 | 1,05 | 1,05 | 1,1 | 0,9 | 0,92 | 0,92 | 0,95 | 1,08 | — |
| Mestre | 1,16 | 1,1 | 1,1 | 1,2 | 0,8 | 0,85 | 0,85 | 0,9 | 1,16 | — |
| Virtuoso | 1,25 | 1,15 | 1,15 | 1,3 | 0,65 | 0,75 | 0,75 | 0,85 | 1,25 | — |

- **Editor, aba Habilidade do Modo editor** (Níveis de habilidade, ao lado do Config de Itens; desde 29/12, v2.42.1; `components/pigchicken/skills-panel.tsx`): a lista no alto escolhe o nível e cada coluna da tabela é um slider (recarga e carga separadas). Uma tabela só para todos os instrumentos; o que é de um instrumento só fica no Config de Itens. Avançado também muda. A mudança vale no próximo toque, neste navegador; **Salvar no Pátio** guarda em `settings.tuning.skills` e **Salvar no game** (admin) grava a parte `skills` dos padrões do game (migração `202612290003_game_defaults_skills.sql`). Valor fora do padrão fica amarelo com a setinha; **Reverter para o padrão** volta todos os níveis. Com o Lock, só mexe quem edita o Pátio. Leitura em `lib/pigchicken/skill-params.ts`.
- **Desafinação**: as notas vagueiam devagar para cima e para baixo, até o máximo do nível, numa curva própria de cada player (soma de três senos). Vale para todas as notas do instrumento, inclusive as sustentadas, somada à desafinação de fábrica e à das almas.
- **Todo aperto toca** (desde 29/12, v2.42.1): nenhum nível falha a nota. Antes, Desastre falhava 25% dos apertos de Atirar e Iniciante 8%, e o instrumento travava por 0,35 s.
- Vale para o Player 1 (`p1`) no Pátio, local e online (cada navegador simula os próprios tiros). Os outros players locais e os bots tocam como configurado. Notas rebatidas (`rebate`) não têm categoria e não mudam.

## Influência das Habilidades no boneco

O boneco usa Chi base × fator da classe (Pig, Ken; Muié e Homi usam o das pessoas; `lib/chicken/species.ts`) e depois as Habilidades. Cada habilidade tem um perfil em percentuais e pesa pelo seu nível: Virtuoso aplica o perfil inteiro, Avançado metade, Desastre nada (um sexto por nível). Os pesos somam: fator = 1 + Σ(peso × percentual) / 100, nunca abaixo de 0,1. A vida é arredondada para pontos inteiros e a Guarda do Pig nunca bloqueia mais de 95%.

| Habilidade | Perfil em Virtuoso |
| --- | --- |
| Healer | vida −20%, recuperação de vida +60%, espera para recuperar −40%, tamanho −5%, peso −15%, empurrão recebido +10%, caminhada +5%, controle no ar +10% |
| Crowd Control | empurrão recebido −15%, peso +5%, controle no ar +20%, pulo +10%, super pulo +15%, investida (Chocar + Pular, parado e correndo) +20%, aceleração +5% |
| Tank | vida +50%, tamanho +15%, peso +40%, empurrão recebido −40%, Guarda +40%, caminhada −15%, aceleração −15%, corrida −8%, pulo −10%, controle no ar −10%, recuperação de vida −10% |
| Fragger | caminhada +12%, corrida +8%, aceleração +20%, frenagem +20%, arrancada da corrida +20%, pulo +8%, vida −20%, tamanho −8%, peso −20%, empurrão recebido +20%, recuperação de vida −30%, espera para recuperar +20% |

Os perfis quase se anulam na divisão por igual (vida, tamanho, caminhada e peso ficam a até 10% da classe). Exemplo: Pig com Tank em Virtuoso e Healer e Fragger em Iniciante fica com cerca de 43% a mais de vida que o Pig base.

Escopo: vale para o boneco do jogador (o Player 1, `ChickenLayer`) no globo e no Pátio, local e online. No online a escolha vai junto do visual (chave `netRoles`, “healer-control-tank-fragger”, em níveis), e os outros navegadores desenham o tamanho e a vida dele com a mesma influência. Antes da primeira escolha confirmada, nada muda. Kids (Filhote e pintinhos) não recebem a influência. Os outros players locais e os bots continuam com a classe pura. Os percentuais dos perfis ficam no código (`ROLE_INFLUENCE`); ainda não há colunas para editá-los em Personagem.
