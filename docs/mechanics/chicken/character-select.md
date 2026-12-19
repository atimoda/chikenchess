# Seleção de personagem no portal do globo

Desde 19/12/2026 (v2.35.0). Código: `components/chicken/character-select.tsx` (tela), `lib/chicken/character-pick.ts` (classes, raças, diagramas e armazenamento), `lib/chicken/dexterity.ts` (regras da Destreza), `lib/chicken/roles.ts` (influência das Habilidades), `lib/chicken/unlocks.ts` (o que está desbloqueado). Testes: `tests/chicken-character-select.cases.cjs`.

## Quando aparece

- Só no portal do globo que leva ao Pátio (`ChickenPortal` com `characterSelect`, em `components/world-map.tsx`). Os portais do Pátio (volta ao globo, pares de portais) não mostram a tela.
- O boneco entra no anel como antes (botão, Usar ou caminhada até o portal). Quando a animação de entrada termina (950 ms), ele continua dentro do anel, o clarão azul fica na tela e a seleção abre por cima dele, já com a última escolha confirmada.
- **Jogar** guarda a escolha, marca a chegada pelo portal (a marca de 8 s começa agora, não na entrada) e vai para `/patio`.
- **Voltar** (×, ou Esc) descarta as mudanças, apaga o clarão e devolve o boneco ao anel; o bloqueio do portal segue até ele sair por inteiro, como em qualquer viagem cancelada.
- O seletor online/local do botão do portal continua valendo.

## Classe e Raça

- Classes: **Chi**, **Pig**, **Ken** e **Humano**, uma de cada vez. Cada losango mostra o boneco da raça base da classe.
- Escolher uma classe troca a fileira de raças e seleciona a primeira, a raça base: Chi Caipira, Pig, Ken e Mulher.
- As raças são as do Vestiário daquela classe (galinhas e galos para Chi; os porcos; as raposas; adultos, zumbis e crianças para Humano), cada uma desenhada no seu losango.
- Bonecos que o jogador ainda não desbloqueou ficam cinzas e não podem ser escolhidos. A regra é a do Vestiário (`lib/chicken/unlocks.ts`): Chi Caipira e as skins Chi, Pig, Ken e as pessoas vêm com o jogador; “Tudo liberado (dev)” do Vestiário libera tudo neste navegador. Desbloqueio por missões, conquistas e compra ainda não existe.
- No topo, o boneco escolhido em tamanho grande, o título “classe + habilidade mais forte” (por exemplo, “Pig Tank”; dois Virtuosos: “Pig Tank / Fragger”; divisão por igual em três ou mais: só a classe) e o nome da raça quando ele difere da classe.
- Ao entrar no Pátio, a raça confirmada vira o visual do Player 1 uma única vez, como se escolhida no Vestiário (vai para os ajustes locais do navegador e para o online). Depois disso o Vestiário continua trocando peças normalmente. Um Filhote continua Filhote até encher a barra de música.

## Especialidade: diagramas de Destreza

Três diagramas, cada um com seus próprios 100% de Destreza:

| Diagrama | Categorias |
| --- | --- |
| Instrumentos | Sopros, Cordas, Teclas, Percussão |
| Armas | Leves, Pesadas, Utilitárias |
| Habilidades | Healer, Crowd Control, Tank, Fragger |

- Cada categoria é um losango com ícone, sobre o seu raio a partir do centro. A distância ao centro é o percentual: na borda 0%, no anel em volta do centro 50%. Os últimos 2% encaixam no centro.
- Embaixo (ou em cima, nos losangos que apontam para cima) aparecem o nome e o nível com o percentual: “Avançado (25%)”.
- Níveis: Desastre abaixo de 3%, Iniciante a partir de 3%, Intermediário 12%, Avançado 22%, Especialista 31%, Mestre 41%, Virtuoso 50%. O losango e o texto mudam de cor do cinza (Desastre) ao dourado (Virtuoso). Os anéis do fundo marcam onde cada nível começa.
- Os percentuais são inteiros e sempre somam 100. Nenhuma categoria passa de 50%.
- Arrastar uma categoria para o centro tira dos outros em proporção ao que cada um tem, poupando quem já está em Virtuoso enquanto houver de onde tirar. Assim, levar duas categorias ao centro deixa as duas em Virtuoso e todas as demais em Desastre. Afastar uma categoria devolve o que ela perde aos outros, em proporção, sem passar de 50% (o que sobra vai por igual para quem tem 0%). O arraste é calculado a partir dos valores do início do arraste: voltar ao ponto de partida restaura todos.
- Teclado: cada losango é um controle deslizante; setas sobem ou descem 1%, Page Up/Down 5%, Home 0%, End 50%.
- A primeira vez começa dividido por igual (25% em quatro; 34/33/33 em três), com a raça do visual atual.
- Instrumentos e Armas por enquanto só ficam guardados e aparecem na tela; ainda não mudam o jogo.

## Influência das Habilidades no boneco

O boneco usa Chi base × fator da classe (Pig, Ken, Humano; `lib/chicken/species.ts`) e depois as Habilidades. Cada habilidade tem um perfil em percentuais e pesa pela sua Destreza: Virtuoso (50%) aplica o perfil inteiro, 25% aplica metade, 0% nada. Os pesos somam: fator = 1 + Σ(peso × percentual) / 100, nunca abaixo de 0,1. A vida é arredondada para pontos inteiros e a Guarda do Pig nunca bloqueia mais de 95%.

| Habilidade | Perfil em Virtuoso |
| --- | --- |
| Healer | vida −20%, recuperação de vida +60%, espera para recuperar −40%, tamanho −5%, peso −15%, empurrão recebido +10%, caminhada +5%, controle no ar +10% |
| Crowd Control | empurrão recebido −15%, peso +5%, controle no ar +20%, pulo +10%, super pulo +15%, investida (Chocar + Pular, parado e correndo) +20%, aceleração +5% |
| Tank | vida +50%, tamanho +15%, peso +40%, empurrão recebido −40%, Guarda +40%, caminhada −15%, aceleração −15%, corrida −8%, pulo −10%, controle no ar −10%, recuperação de vida −10% |
| Fragger | caminhada +12%, corrida +8%, aceleração +20%, frenagem +20%, arrancada da corrida +20%, pulo +8%, vida −20%, tamanho −8%, peso −20%, empurrão recebido +20%, recuperação de vida −30%, espera para recuperar +20% |

Os perfis quase se anulam na divisão por igual (vida, tamanho, caminhada e peso ficam a até 10% da classe). Exemplo: Pig com Tank em Virtuoso e o resto dividido (17/17/16) fica com cerca de 37% a mais de vida que o Pig base.

Escopo: vale para o boneco do jogador (o Player 1, `ChickenLayer`) no globo e no Pátio, local e online. No online a escolha vai junto do visual (chave `netRoles`, “healer-control-tank-fragger”), e os outros navegadores desenham o tamanho e a vida dele com a mesma influência. Antes da primeira escolha confirmada, nada muda. Kids (Filhote e pintinhos) não recebem a influência. Os outros players locais e os bots continuam com a classe pura. Os percentuais dos perfis ficam no código (`ROLE_INFLUENCE`); ainda não há colunas para editá-los em Personagem.
