# Seleção de personagem no portal do globo

Desde 19/12/2026 (v2.35.0). Código: `components/chicken/character-select.tsx` (tela), `lib/chicken/character-pick.ts` (classes, raças, diagramas e armazenamento), `lib/chicken/dexterity.ts` (regras da Destreza), `lib/chicken/roles.ts` (influência das Habilidades), `lib/chicken/unlocks.ts` (o que está desbloqueado). Testes: `tests/chicken-character-select.cases.cjs`.

## Quando aparece

- Só no portal do globo que leva ao Pátio (`ChickenPortal` com `characterSelect`, em `components/world-map.tsx`). Os portais do Pátio (volta ao globo, pares de portais) não mostram a tela.
- O boneco entra no anel como antes (botão, Usar ou caminhada até o portal). Quando a animação de entrada termina (950 ms), ele continua dentro do anel, o clarão azul fica na tela e a seleção abre por cima dele, vazia (veja Etapas).
- **Jogar** guarda a escolha, marca a chegada pelo portal (a marca de 8 s começa agora, não na entrada) e vai para `/patio`.
- **Voltar** (×, ou Esc) descarta as mudanças, apaga o clarão e tira o boneco do anel: ele cai de novo do alto da tela, num ponto da parte esquerda (12% a 62% da largura), longe do portal (`dropAt` do engine).
- O seletor online/local do botão do portal continua valendo.

## Etapas

- O painel fica centralizado na vertical; quando não cabe na altura, rola. A altura dele acompanha o conteúdo aos poucos (0,32 s) quando linhas e diagramas abrem ou fecham.
- Abre vazio: sem título, um Chi Caipira cinza e transparente no lugar do boneco grande, a linha das cinco classes e, embaixo dela, os três diagramas da Especialidade equilibrados (25% em cada categoria de quatro; 34/33/33 nas Armas). Sem classe os diagramas ficam cinzas e apagados (círculos, ícones e textos, 40% de opacidade) e não se movem (nem arraste, nem teclado, nem brilho); ao escolher uma classe voltam às cores (0,3 s). O botão de baixo fica apagado, não responde e diz “Selecione um personagem”.
- Clicar numa classe abre embaixo a linha das raças dela já com a primeira desbloqueada escolhida (a raça base, quando o jogador a tem); os diagramas, que já estavam na tela, deslizam para baixo abrindo espaço para a linha (0,32 s) e as categorias deslizam até a Especialidade de fábrica da classe (0,3 s). O boneco grande ganha cores, o título vira o nome da raça (“Chi Caipira”, “Pig”…) e o botão passa a dizer **Jogar**, liberado. Os diagramas ficam um pouco mais perto da linha de raças (28 px a menos de espaço). Clicar de novo na classe escolhida a desmarca: as raças voltam para dentro do losango dela, os diagramas voltam ao equilíbrio e sobem para o lugar da linha, e a tela volta ao estado vazio.
- Escolher outra raça troca o boneco grande e o título; os diagramas continuam abertos.
- Passar o mouse numa raça mostra aquele boneco transparente no lugar do boneco grande e o nome dela no título, também transparente; ao sair, voltam o boneco e o título anteriores. Numa classe, só o nome dela aparece no título. Os losangos não têm dica de texto (o nome já aparece no título). No toque não há prévia.
- Nomes na seleção: dentro de Muié e Homi, a pessoa zumbi adulta se chama só “Zumbi”; as crianças zumbis, “Minina-zumbi” e “Minino-zumbi”. No Vestiário os nomes continuam os de lá.
- Sem títulos de seção nem nos diagramas: a tela mostra direto a linha de classes, a linha de raças e os diagramas. Botões mostram a mãozinha do cursor.

## Classe e Raça

- Classes: **Chi**, **Pig**, **Ken**, **Muié** e **Homi**, uma de cada vez. Cada losango (77 px) mostra o boneco da raça base da classe.
- Classes e raças ficam cada uma numa linha só, sem quebra. Quando a linha cabe, fica centralizada; quando não cabe, rola para o lado: arrastando com o mouse (um arraste de mais de 5 px não conta como clique) ou com o dedo (rolagem do navegador). A barra de rolagem fica escondida.
- Ao passar o mouse (ou focar pelo teclado) num losango desbloqueado, uma luz corre pela borda com um brilho que a acompanha. Bonecos bloqueados não brilham.
- A primeira classe escolhida tira as suas raças de dentro do losango dela: saem de trás do losango, pequenas, e crescem até o seu lugar (0,34 s, uma depois da outra). Trocar de uma classe para outra não fecha nada (desde 20/12, v2.36.0): a fileira de raças troca na hora, sem animação, e continua visível, então o painel não muda de altura; os três diagramas ficam no mesmo lugar e só as categorias deslizam até a Especialidade de fábrica da nova classe (0,3 s). Desmarcar a classe faz as raças voltarem para dentro do losango dela, encolhendo e sumindo (0,23 s, com um pequeno atraso entre elas), e os diagramas voltam ao equilíbrio. Durante as animações a linha não corta os losangos. Com “reduzir movimento” no sistema, tudo é imediato.
- Escolher uma classe começa a Especialidade pela de fábrica daquela classe:

| Classe | Instrumentos (Sopros, Cordas, Teclas, Percussão) | Armas (Armas Leves, Pesadas, Utilitárias) | Habilidades (Healer, Crowd Control, Tank, Fragger) |
| --- | --- | --- | --- |
| Chi (healer e assassina) | 40, 25, 20, 15 | 50, 15, 35 | 47, 3, 3, 47 |
| Pig (tank e crowd control) | 20, 15, 25, 40 | 15, 50, 35 | 3, 47, 47, 3 |
| Ken (fragger) | 25, 40, 20, 15 | 50, 20, 30 | 15, 20, 15, 50 |
| Muié e Homi | 25, 25, 25, 25 | 34, 33, 33 | 25, 25, 25, 25 |
- As raças são as do Vestiário daquela classe (galinhas e galos para Chi; os porcos; as raposas; Muié, Minina e as zumbis delas para Muié; Homi, Minino e os zumbis deles para Homi), cada uma desenhada no seu losango: primeiro as que o jogador tem desbloqueadas, depois as bloqueadas, cada grupo na ordem da classe (a base primeiro).
- Bonecos que o jogador ainda não desbloqueou ficam cinzas e não podem ser escolhidos. A prévia de um deles no boneco grande (mouse em cima, ou o clique, por 0,9 s) fica cinza com um cadeado no canto; clicar faz o boneco grande tremer de lado, em “não” (0,38 s; sem tremer com “reduzir movimento”). Uma classe só fica bloqueada se nenhuma raça dela estiver desbloqueada. A regra é a do Vestiário (`lib/chicken/unlocks.ts`): Chi Caipira e as skins Chi, Pig, Ken e as pessoas vêm com o jogador; “Tudo liberado (dev)” do Vestiário libera tudo neste navegador. Desbloqueio por missões, conquistas e compra ainda não existe.
- No topo, o boneco em tamanho grande e o título, conforme as Etapas.
- Ao entrar no Pátio, a raça confirmada vira o visual do Player 1 uma única vez, como se escolhida no Vestiário (vai para os ajustes locais do navegador e para o online). Depois disso o Vestiário continua trocando peças normalmente. Um Filhote continua Filhote até encher a barra de música.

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
- Os diagramas começam sempre na Especialidade de fábrica da classe; o que foi confirmado antes continua valendo no jogo até uma nova confirmação.
- **Salvar no game (admin, desde 20/12, v2.36.0):** com uma classe escolhida e a conta admin logada, o canto inferior direito do painel (abaixo de 1024 px de largura, embaixo do Jogar) mostra, pequenos, **Reverter para o padrão**, **Versões** e **Salvar no game**. Salvar no game grava os três diagramas como a nova Especialidade de fábrica daquela classe, depois da confirmação com o que muda (“Pig › Habilidades › Tank”), e mantém as outras classes como o game as tem. Reverter para o padrão volta os diagramas à de fábrica da classe (apagado quando já estão nela). Fica na parte `classDex` dos padrões do game (`saveDefaultClassDex`, migração `202612200001_game_defaults_class_dex.sql`); sem nada salvo valem os números da tabela acima (`CODE_CLASS_DEX`). A tela relê os padrões do game ao abrir; quem já tinha confirmado uma escolha continua com ela. Quem não é admin não vê esses botões.
- Armas por enquanto só ficam guardadas e aparecem na tela; ainda não mudam o jogo.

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
