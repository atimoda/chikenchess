# Seleção de personagem no portal do globo

Desde 19/12/2026 (v2.35.0). Código: `components/chicken/character-select.tsx` (tela), `lib/chicken/character-pick.ts` (classes, raças, diagramas e armazenamento), `lib/chicken/dexterity.ts` (regras da Destreza), `lib/chicken/roles.ts` (influência das Habilidades), `lib/chicken/unlocks.ts` (o que está desbloqueado). Testes: `tests/chicken-character-select.cases.cjs`.

Pelo controle: o foco começa na primeira classe, o losango em foco acende como no hover, A pega uma categoria do diagrama (↑↓ ±1, LT/RT ±5, analógico esquerdo puxa) e Start é Jogar. Regras em [gamepad-ui.md](../gamepad-ui.md#escolha-de-personagem).

## Quando aparece

- Só no portal do globo que leva ao Pátio (`ChickenPortal` com `characterSelect`, em `components/world-map.tsx`). Os portais do Pátio (volta ao globo, pares de portais) não mostram a tela.
- O boneco entra no anel como antes (botão, Usar ou caminhada até o portal). Quando a animação de entrada termina (950 ms), ele continua dentro do anel, o clarão azul fica na tela e a seleção abre por cima dele, vazia (veja Etapas).
- **Jogar** guarda a escolha, marca a chegada pelo portal (a marca de 8 s começa agora, não na entrada) e vai para `/patio`.
- **Voltar** (×, ou Esc) descarta as mudanças, apaga o clarão e tira o boneco do anel: ele cai de novo do alto da tela, num ponto da parte esquerda (12% a 62% da largura), longe do portal (`dropAt` do engine).
- O seletor online/local do botão do portal continua valendo.

## Etapas

- O painel fica centralizado na vertical; quando não cabe na altura, rola. A altura dele acompanha o conteúdo aos poucos (0,32 s) quando linhas e diagramas abrem ou fecham.
- Abre vazio: sem título, um Chi Caipira cinza e transparente no lugar do boneco grande, a linha das cinco classes e, embaixo dela, o boneco e os três diagramas da Especialidade equilibrados (25% em cada categoria de quatro; 34/33/33 nas Armas). Sem classe os diagramas ficam cinzas e apagados (círculos, ícones e textos, 40% de opacidade) e não se movem (nem arraste, nem teclado, nem brilho); ao escolher uma classe voltam às cores (0,3 s). O botão **Jogar** fica 40 px à direita do boneco grande, centralizado verticalmente com ele (em telas estreitas `< 640 px`, abaixo dele), mantendo o boneco centralizado no painel; enquanto vazio, fica apagado, não responde, sem fundo nem borda (só o texto), e diz “Selecione um personagem”.
- O losango da classe é a raça base dela (Chi Caipira, Pig, Ken, Muié, Homi; desde 20/12, v2.36.0). Clicar numa classe escolhe essa raça base (se o jogador não a tiver, a primeira raça desbloqueada da classe) e abre embaixo, encaixada, a linha das outras raças dela (a base não se repete ali); os diagramas, que já estavam na tela, deslizam para baixo abrindo espaço para a linha (0,32 s) e as categorias deslizam até a Especialidade de fábrica daquela raça (0,3 s; na raça base é a da classe, veja [Especialidade de cada raça](#especialidade-de-cada-raça)). O boneco grande ganha cores, o título vira o nome da raça (“Chi Caipira”, “Pig”…) e o botão passa a dizer **Jogar**, liberado. Os diagramas ficam um pouco mais perto da linha de raças (28 px a menos de espaço). Com outra raça da classe escolhida, o losango da classe fica com a borda verde mais escura e clicar nele volta à raça base. Clicar de novo na classe com a raça base escolhida a desmarca: as raças voltam para dentro do losango dela, os diagramas voltam ao equilíbrio e sobem para o lugar da linha, e a tela volta ao estado vazio.
- Escolher outra raça troca o boneco grande e o título, e as categorias deslizam até a Especialidade de fábrica dela (desde 20/12, v2.36.0; o que tinha sido arrastado nos diagramas é substituído). Clicar numa raça bloqueada não muda os diagramas.
- Passar o mouse numa raça mostra aquele boneco transparente no lugar do boneco grande e o nome dela no título, também transparente; ao sair, voltam o boneco e o título anteriores. Numa classe é o mesmo, com a raça base dela. Os losangos não têm dica de texto (o nome já aparece no título). No toque não há prévia.
- Nomes na seleção: dentro de Muié e Homi, a pessoa zumbi adulta se chama só “Zumbi”; as crianças zumbis, “Minina-zumbi” e “Minino-zumbi”. No Vestiário os nomes continuam os de lá.
- Sem títulos de seção nem nos diagramas: a tela mostra direto a linha de classes, a linha de raças e os diagramas. Botões mostram a mãozinha do cursor.

## Classe e Raça

- Classes: **Chi**, **Pig**, **Ken**, **Muié** e **Homi**, uma de cada vez. Cada losango (77 px) mostra o boneco da raça base da classe.
- Classes e raças ficam cada uma numa linha só, sem quebra, encaixadas como uma colmeia (desde 20/12, v2.36.0): cada raça fica entre dois losangos da linha das classes, com a mesma distância de borda a borda (10 px) que os losangos das classes têm entre si. A linha das raças se põe embaixo da classe escolhida, tão perto quanto o encaixe deixa, sem passar mais de meio losango além das pontas da linha das classes (com duas opções iguais, a mais perto do meio); a que é mais larga que a das classes fica no meio (`raceRowShift`). As duas linhas rolam juntas: quando cabem, ficam centralizadas; quando não cabem, rolam para o lado: arrastando com o mouse (um arraste de mais de 5 px não conta como clique) ou com o dedo (rolagem do navegador). A barra de rolagem fica escondida.
- Ao passar o mouse (ou focar pelo teclado) num losango desbloqueado, uma luz corre pela borda com um brilho que a acompanha. Bonecos bloqueados não brilham.
- A primeira classe escolhida tira as suas raças de dentro do losango dela: saem de trás do losango, pequenas, e crescem até o seu lugar (0,34 s, uma depois da outra). Trocar de uma classe para outra não fecha nada (desde 20/12, v2.36.0): a fileira de raças troca na hora, sem animação, e continua visível, então o painel não muda de altura; os três diagramas ficam no mesmo lugar e só as categorias deslizam até a Especialidade de fábrica da nova classe (0,3 s). Desmarcar a classe faz as raças voltarem para dentro do losango dela, encolhendo e sumindo (0,23 s, com um pequeno atraso entre elas), e os diagramas voltam ao equilíbrio. Durante as animações a linha não corta os losangos. Com “reduzir movimento” no sistema, tudo é imediato.
- Escolher uma classe começa a Especialidade pela de fábrica da raça escolhida nela (a base, quando desbloqueada: a da própria classe). A de fábrica das classes, como estava no game em 20/12 (rev. 9 do `classDex`; sem nada salvo valem os números do código, `CODE_CLASS_DEX`, na tabela abaixo):

| Classe | Instrumentos | Armas | Habilidades |
| --- | --- | --- | --- |
| Chi | 10, 33, 16, 41 | 50, 13, 37 | 47, 3, 3, 47 |
| Pig | 46, 6, 31, 17 | 20, 50, 30 | 3, 47, 47, 3 |
| Ken | 38, 37, 14, 11 | 33, 23, 44 | 17, 16, 32, 35 |
| Muié | 0, 25, 50, 25 | 34, 33, 33 | 25, 25, 25, 25 |
| Homi | 17, 30, 3, 50 | 34, 33, 33 | 25, 25, 25, 25 |

Os números do código:

| Classe | Instrumentos (Sopros, Cordas, Teclas, Percussão) | Armas (Armas Leves, Pesadas, Utilitárias) | Habilidades (Healer, Crowd Control, Tank, Fragger) |
| --- | --- | --- | --- |
| Chi (healer e assassina) | 40, 25, 20, 15 | 50, 15, 35 | 47, 3, 3, 47 |
| Pig (tank e crowd control) | 20, 15, 25, 40 | 15, 50, 35 | 3, 47, 47, 3 |
| Ken (fragger) | 25, 40, 20, 15 | 50, 20, 30 | 15, 20, 15, 50 |
| Muié e Homi | 25, 25, 25, 25 | 34, 33, 33 | 25, 25, 25, 25 |

- As raças são as do Vestiário daquela classe (galinhas e galos para Chi; os porcos; as raposas; Muié, Minina e as zumbis delas para Muié; Homi, Minino e os zumbis deles para Homi), cada uma desenhada no seu losango: primeiro as que o jogador tem desbloqueadas, depois as bloqueadas, cada grupo na ordem da classe (a base fica no losango da classe).
- Bonecos que o jogador ainda não desbloqueou ficam cinzas e não podem ser escolhidos. A prévia de um deles no boneco grande (mouse em cima, ou o clique, por 0,9 s) fica cinza com um cadeado no canto; clicar faz o boneco grande tremer de lado, em “não” (0,38 s; sem tremer com “reduzir movimento”). Uma classe só fica bloqueada se nenhuma raça dela estiver desbloqueada. A regra é a do Vestiário (`lib/chicken/unlocks.ts`): Chi Caipira e as skins Chi, Pig, Ken e as pessoas vêm com o jogador; “Tudo liberado (dev)” do Vestiário libera tudo neste navegador. Desbloqueio por missões, conquistas e compra ainda não existe.
- De cima para baixo (desde 20/12, v2.36.0): o título (nome da raça), as linhas de classes e raças, o boneco em tamanho grande e os três diagramas; título e boneco conforme as Etapas.
- Ao entrar no Pátio, a raça confirmada vira o visual do Player 1 uma única vez, como se escolhida no Vestiário (vai para os ajustes locais do navegador e para o online). Mantém os [acessórios](breeds.md#acessórios) escolhidos no Vestiário. Um Filhote continua Filhote até encher a barra de música.

## Especialidade: diagramas de Destreza

Três diagramas, cada um com seus próprios 100% de Destreza:

| Diagrama | Categorias |
| --- | --- |
| Instrumentos | Sopros, Cordas, Teclas, Percussão |
| Armas | Armas Leves, Pesadas, Utilitárias |
| Habilidades | Healer, Crowd Control, Tank, Fragger |

- Cada categoria é um círculo com ícone sobre o seu raio a partir do centro. O tamanho acompanha a posição (desde 20/12, v2.36.0): no anel do centro (50%) tem o tamanho dos losangos dos personagens (77 px) e diminui em linha reta até a metade (38,5 px) na borda (0%); o ícone diminui junto, e o nome e o nível mantêm o tamanho do texto. O tamanho desliza junto com a posição (a categoria arrastada muda na hora). Diagrama de 360 px ( 0% a 150 px do centro, Virtuoso a 58 px). Quatro categorias ficam nas diagonais; três, uma em cima e duas embaixo. Nome com 13 px e nível com 12 px. A distância ao centro é o percentual: na borda 0%, no anel em volta do centro 50%. Os últimos 2% encaixam no centro.
- Embaixo (ou em cima, nos círculos que apontam para cima) aparecem o nome e o nível, centralizados no círculo: “Avançado”. O percentual não aparece na tela (desde 20/12, v2.36.0); fica só no leitor de tela (“Avançado (25%)”).
- Ícones: Sopros um trompete, Cordas um violão, Teclas um teclado simples (cinco teclas brancas e três pretas), Percussão um tambor; Armas Leves uma pistola, Pesadas uma bazuca, Utilitárias uma carta de baralho (`components/chicken/dex-icons.tsx`); Healer, Crowd Control, Tank e Fragger seguem com coração, ímã, escudo e mira.
- Níveis: Desastre abaixo de 3%, Iniciante a partir de 3%, Intermediário 12%, Avançado 22%, Especialista 31%, Mestre 41%, Virtuoso 50%. O losango e o texto mudam de cor do cinza (Desastre) ao dourado (Virtuoso). Os anéis do fundo marcam onde cada nível começa.
- Os percentuais são inteiros e sempre somam 100. Nenhuma categoria passa de 50%.
- Arrastar uma categoria para o centro tira dos outros em proporção ao que cada um tem, poupando quem já está em Virtuoso enquanto houver de onde tirar. Assim, levar duas categorias ao centro deixa as duas em Virtuoso e todas as demais em Desastre. Afastar uma categoria devolve o que ela perde aos outros, em proporção, sem passar de 50% (o que sobra vai por igual para quem tem 0%). O arraste é calculado a partir dos valores do início do arraste: voltar ao ponto de partida restaura todos.
- Teclado: cada círculo é um controle deslizante (só com uma classe escolhida); setas sobem ou descem 1%, Page Up/Down 5%, Home 0%, End 50%.
- Os diagramas começam sempre na Especialidade de fábrica da raça escolhida; o que foi confirmado antes continua valendo no jogo até uma nova confirmação.
- **Salvar no game (admin, desde 20/12, v2.36.0):** com uma classe escolhida e a conta admin logada, o canto inferior direito do painel (abaixo de 1024 px de largura, embaixo do Jogar) mostra, pequenos, **Reverter para o padrão**, **Versões** e **Salvar no game**. Salvar no game grava os três diagramas como a nova Especialidade de fábrica da raça escolhida, depois da confirmação com o que muda, e mantém as outras classes e raças como o game as tem. Na raça base grava a da classe (“Pig › Habilidades › Tank”); nas outras raças grava o ajuste dela sobre a classe (“Chi D'Angola › Instrumentos › Sopros”), que continua relativo: se a classe mudar depois, a raça acompanha. Reverter para o padrão volta os diagramas à de fábrica da raça escolhida (apagado quando já estão nela). Fica na parte `classDex` dos padrões do game (`saveDefaultClassDex`, migração `202612200001_game_defaults_class_dex.sql`); sem nada salvo valem os números da tabela acima (`CODE_CLASS_DEX`). A tela relê os padrões do game ao abrir; quem já tinha confirmado uma escolha continua com ela. Quem não é admin não vê esses botões.
- Armas por enquanto só ficam guardadas e aparecem na tela; ainda não mudam o jogo.

## Especialidade de cada raça

Desde 20/12 (v2.36.0). Código: `lib/chicken/race-dex.ts` (`CODE_RACE_NUDGES`, `raceDex`). Cada raça que não é a base da classe tem um ajuste: pontos somados ou tirados de cada categoria da Especialidade de fábrica da classe, com soma 0 em cada diagrama e no máximo 8 pontos por categoria. A raça base (Chi Caipira, Pig, Ken, Muié, Homi) usa a da classe. O resultado fica entre 0% e 50% por categoria e soma 100 (o que uma categoria em Virtuoso ganharia fica com as outras, em proporção). Por ser um ajuste e não números fixos, a raça acompanha a classe quando o admin muda a classe. O admin pode gravar o ajuste de uma raça (Salvar no game com ela escolhida); fica na parte `classDex`, na chave `races`, só para as raças que diferem do código.

Ajustes do código, na ordem Instrumentos (Sopros, Cordas, Teclas, Percussão) · Armas (Leves, Pesadas, Utilitárias) · Habilidades (Healer, Crowd Control, Tank, Fragger); “—” é sem ajuste:

| Raça | Instrumentos | Armas | Habilidades | Por quê |
| --- | --- | --- | --- | --- |
| Chi D'Angola | +6, −3, 0, −3 | — | −6, +3, 0, +3 | galinha-d'angola: o grito de alarme mais alto do terreiro, corre e voa bem, caça carrapato e cobra em bando; mãe descuidada |
| Onagadori | 0, +4, 0, −4 | −5, 0, +5 | 0, +4, +2, −6 | galo japonês de cauda longa: dócil e parado (a cauda quase não o deixa voar), o alcance da cauda; koto e shamisen |
| Chic Sedosa | 0, 0, +4, −4 | −4, 0, +4 | +3, +2, +1, −6 | a galinha mais choca que existe (adota qualquer ovo), dócil, não voa |
| Chic Polonesa | −3, 0, +6, −3 | −5, +3, +2 | −3, +4, +2, −3 | o topete tapa a visão (assustadiça, mira pior) e chama atenção; a polonaise de Chopin |
| Chic Sebright | +2, +3, 0, −5 | 0, −3, +3 | −4, +1, 0, +3 | garnisé de verdade: miúda, agitada e boa voadora; choca pouco; penas rendadas |
| Ayam Cemani | −3, −4, +2, +5 | −2, −3, +5 | −5, +2, 0, +3 | toda preta, ave ritual de Java, alerta e arisca; gamelão (gongos e metalofones) |
| Chisograph | 0, −3, 0, +3 | 0, −3, +3 | −2, +2, 0, 0 | a Caipira impressa em risografia: o compasso da prensa, tintas sobrepostas |
| Chi Tech | 0, −3, +6, −3 | −3, −2, +5 | +3, 0, 0, −3 | tecnologia orgânica (folhas e circuitos): sintetizadores e engenhocas, cultiva mais do que caça |
| Chiridescense | +2, 0, +4, −6 | 0, −3, +3 | −2, +4, 0, −2 | brilho holográfico que ofusca; pads de sintetizador |
| Chy Gradients | −3, +2, −3, +4 | 0, +4, −4 | −4, 0, +1, +3 | suja, granulada e ácida: bateria grunge e cordas distorcidas, golpes mais pesados |
| Asian Chic | +2, +6, 0, −8 | 0, −5, +5 | −1, +3, 0, −2 | alta-costura oriental: guzheng, erhu e dizi; o leque |
| Chigzhel | +2, +6, −3, −5 | −3, 0, +3 | +3, +1, 0, −4 | porcelana Gzhel russa: balalaika, domra e zhaleika; graciosa, não é de briga |
| Pig Hampshire | −4, 0, 0, +4 | +4, 0, −4 | 0, 0, −4, +4 | magro e musculoso, ativo, rústico e bom de pasto; bateria do rock americano |
| Pig Mangalica | −3, +6, −3, 0 | −4, 0, +4 | 0, −3, +3, 0 | o porco-lã húngaro de banha, gordo, aguenta frio, calmo; címbalo e violino cigano |
| Porco capitalista | −3, −2, +5, 0 | −4, −2, +6 | 0, +3, −3, 0 | o cofrinho: dinheiro e cartas, controla o mercado; as teclas da caixa registradora |
| Ken prateada | −2, +2, 0, 0 | — | +3, 0, 0, −3 | raposa-vermelha preta e prata (as raposas mansas da fazenda de Belyaev): um pouco mais amigável |
| Ken marmorizada | — | −2, 0, +2 | 0, +3, 0, −3 | cor de criação da raposa-vermelha, chama atenção |
| Ken do-ártico | 0, −4, 0, +4 | −3, +3, 0 | +4, −2, +3, −5 | o pelo mais quente de todos (−50 °C), anda milhares de km, as maiores ninhadas, pai e mãe criam; tambor inuíte |
| Ken cinzenta | 0, +2, −2, 0 | 0, −4, +4 | 0, +1, −4, +3 | sobe em árvore, ágil e onívora |
| Ken corsac | 0, +4, −2, −2 | −3, 0, +3 | +2, +3, −1, −4 | raposa da estepe, social (divide toca, caça em grupinhos no inverno), corre mal mas escala bem, aguenta muito sem comer e beber; dombra |
| Ken tibetana | +4, −2, −2, 0 | 0, +3, −3 | −3, +2, +3, −2 | cara quadrada, baixa e firme no planalto, caça pikas em par e atrás dos ursos-pardos; trompas dungchen |
| Ken Feneco | −4, 0, 0, +4 | +5, −5, 0 | 0, +1, −6, +5 | o menor canídeo, orelhas enormes que ouvem a presa debaixo da areia, salta longe e alto |
| Ken do-deserto | +3, 0, −3, 0 | +3, −3, 0 | −2, +2, −3, +3 | esguia e rápida, aguenta calor e sede; a flauta ney |
| Ken orelhas-de-morcego | −3, 0, 0, +3 | −3, 0, +3 | +6, +2, −2, −6 | come cupins (ouve-os debaixo da terra), muito social, o macho cria os filhotes |
| Muié zumbi | 0, −4, 0, +4 | −4, +4, 0 | −5, +4, +6, −5 | lenta, difícil de derrubar, vem em bando, sem fôlego para soprar; tambor batido |
| Homi zumbi | −4, 0, +4, 0 | −4, +4, 0 | −5, +4, +6, −5 | idem; o órgão de terror |
| Minina | +4, −2, 0, −2 | +5, −5, 0 | 0, 0, −5, +5 | pequena, rápida e inquieta; a flauta doce da escola |
| Minino | +4, 0, 0, −4 | +5, −5, 0 | 0, 0, −5, +5 | idem |
| Minina-zumbi | 0, −3, 0, +3 | +2, +2, −4 | −5, +3, +2, 0 | um pouco de cada |
| Minino-zumbi | −3, 0, +3, 0 | +2, +2, −4 | −5, +3, +2, 0 | idem |

As skins artísticas da Chi (Chisograph, Chi Tech, Chiridescense, Chy Gradients, Asian Chic, Chigzhel) e o Porco capitalista não são raças reais: o ajuste segue o tema delas. Ao confirmar, os diagramas da raça (como estão na tela) valem no jogo como qualquer escolha: Instrumentos na Destreza dos instrumentos e Habilidades na influência sobre o boneco, abaixo.

## Destreza nos instrumentos

`lib/pigchicken/instrument-skill.ts`; aplicada em `lib/pigchicken/combat.ts` (`setInstrumentDex`, `def()`, `detuneNow`, o teste de Atirar). A categoria do instrumento na mão (pela tabela de `shotClass` em `souls.ts`: sopros, cordas, teclas, percussão) dá o nível dele. Em **Avançado** o instrumento toca exatamente como está configurado; antes da primeira escolha confirmada, também. Os números são multiplicadores sobre os do instrumento (com a postura de dinâmica já aplicada):

| Nível | Notas por segundo | Velocidade | Alcance | Dano (e explosão) | Espalhamento | Recarga e carga | Espera do golpe | Duração do golpe | Dano do golpe | Desafinação | Falha |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Desastre | 0,6 | 0,75 | 0,7 | 0,55 | 2,5 | 1,6 | 1,8 | 1,5 | 0,6 | até 0,7 semitom | 25% |
| Iniciante | 0,75 | 0,85 | 0,82 | 0,72 | 1,7 | 1,3 | 1,4 | 1,25 | 0,78 | até 0,3 | 8% |
| Intermediário | 0,9 | 0,93 | 0,92 | 0,88 | 1,25 | 1,12 | 1,15 | 1,1 | 0,9 | até 0,1 | — |
| Avançado | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | — | — |
| Especialista | 1,08 | 1,05 | 1,05 | 1,1 | 0,9 | 0,92 | 0,92 | 0,95 | 1,08 | — | — |
| Mestre | 1,16 | 1,1 | 1,1 | 1,2 | 0,8 | 0,85 | 0,85 | 0,9 | 1,16 | — | — |
| Virtuoso | 1,25 | 1,15 | 1,15 | 1,3 | 0,65 | 0,75 | 0,75 | 0,85 | 1,25 | — | — |

- **Desafinação**: as notas vagueiam devagar para cima e para baixo, até o máximo do nível, numa curva própria de cada player (soma de três senos). Vale para todas as notas do instrumento, inclusive as sustentadas, somada à desafinação de fábrica e à das almas.
- **Falha**: cada aperto de Atirar tem essa chance de não sair. O instrumento solta um guincho seco e não responde por 0,35 s (como a bicada de uma alma).
- Vale para o Player 1 (`p1`) no Pátio, local e online (cada navegador simula os próprios tiros). Os outros players locais e os bots tocam como configurado. Notas rebatidas (`rebate`) não têm categoria e não mudam.

## Influência das Habilidades no boneco

O boneco usa Chi base × fator da classe (Pig, Ken; Muié e Homi usam o das pessoas; `lib/chicken/species.ts`) e depois as Habilidades. Cada habilidade tem um perfil em percentuais e pesa pela sua Destreza: Virtuoso (50%) aplica o perfil inteiro, 25% aplica metade, 0% nada. Os pesos somam: fator = 1 + Σ(peso × percentual) / 100, nunca abaixo de 0,1. A vida é arredondada para pontos inteiros e a Guarda do Pig nunca bloqueia mais de 95%.

| Habilidade | Perfil em Virtuoso |
| --- | --- |
| Healer | vida −20%, recuperação de vida +60%, espera para recuperar −40%, tamanho −5%, peso −15%, empurrão recebido +10%, caminhada +5%, controle no ar +10% |
| Crowd Control | empurrão recebido −15%, peso +5%, controle no ar +20%, pulo +10%, super pulo +15%, investida (Chocar + Pular, parado e correndo) +20%, aceleração +5% |
| Tank | vida +50%, tamanho +15%, peso +40%, empurrão recebido −40%, Guarda +40%, caminhada −15%, aceleração −15%, corrida −8%, pulo −10%, controle no ar −10%, recuperação de vida −10% |
| Fragger | caminhada +12%, corrida +8%, aceleração +20%, frenagem +20%, arrancada da corrida +20%, pulo +8%, vida −20%, tamanho −8%, peso −20%, empurrão recebido +20%, recuperação de vida −30%, espera para recuperar +20% |

Os perfis quase se anulam na divisão por igual (vida, tamanho, caminhada e peso ficam a até 10% da classe). Exemplo: Pig com Tank em Virtuoso e o resto dividido (17/17/16) fica com cerca de 37% a mais de vida que o Pig base.

Escopo: vale para o boneco do jogador (o Player 1, `ChickenLayer`) no globo e no Pátio, local e online. No online a escolha vai junto do visual (chave `netRoles`, “healer-control-tank-fragger”), e os outros navegadores desenham o tamanho e a vida dele com a mesma influência. Antes da primeira escolha confirmada, nada muda. Kids (Filhote e pintinhos) não recebem a influência. Os outros players locais e os bots continuam com a classe pura. Os percentuais dos perfis ficam no código (`ROLE_INFLUENCE`); ainda não há colunas para editá-los em Personagem.
