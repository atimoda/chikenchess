# Pátio: Avenida das Almas (Pátio de exemplo com partida)

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). A partida do Pátio (Gerenciador, Botão, Placas, Ninho de almas, lobbies prontos) fica em [soul-match.md](soul-match.md); os Pátios de exemplo em geral em [lobbies.md](lobbies.md); o outro Pátio de faixas, sem partida, em [arquipelago.md](arquipelago.md).

Código: `lib/pigchicken/example-avenues.ts` (`avenuesLayout`, `avenuesRules`), entrada em `lib/pigchicken/example-seed.ts` (id `5e7a0c11-0009-4e5a-9c0d-ec5a3b1e0009`), migração `supabase/migrations/202612030001_example_patios.sql` gerada por `scripts/example-patios-migration.cjs`. Teste: `tests/pigchicken-match-kits.cases.cjs`.

## O que é (03/12, v2.23.0)

Uma arena de Caça às Almas para dois times, no formato dos jogos de faixas (a inspiração é o Deadlock: bases nas pontas, três faixas, selva entre elas, objetivos no centro, tirolesas), adaptada ao que o PigChicKen tem. Não copia nomes, personagens nem o desenho do mapa de lá. É feita só com o que o Modo editor oferece, então tudo nela se edita. Como os outros exemplos, é um Pátio da conta admin, em Destaque.

- **Tamanho:** 4 cenas mais as duas finais (11 520 de largura), teto a 2760 acima do chão, sem Templo. Céu de fim de tarde (18h36), duas cordilheiras e nuvens.
- **Espelhado:** a metade leste repete as posições da oeste em espelho, com outros biomas, casas, árvores, músicas e itens.

## A partida

- **Regras** (no Gerenciador, editáveis): as do lobby pronto “Caça às Almas” (dois times escolhidos nas Placas, troca de time permitida, começa pelo Botão, contagem de 5 s, morte súbita no empate, cada um vai à base no começo e volta ao lobby depois do resultado, dano entre jogadores só com a partida valendo), com **10 minutos** e **1 jogador** já bastando para começar (dá para testar só).
- **Lobby da Avenida:** a sala fechada de pedra do lobby pronto, no céu sobre o centro, com o Portal de nascimento sem time, o Gerenciador, o Botão de partida e as Placas Azul e Vermelha. Quem chega ao Pátio nasce nela: o portal do lobby tem toda a chance dos portais sem time (40%) e o Portal de entrada, 0%. Não há caminho a pé entre o lobby e a arena: é a partida que leva e traz.
- **Portal de entrada** (a volta ao globo): no chão da Praça do Relógio.
- **Times:** Azul a oeste (Galinheiro Azul) e Vermelho a leste (Chiqueiro Vermelho). Cada time tem três Portais de nascimento (o chão, os Telhados e os Fios da base, 10% cada) e um Ninho de almas no chão da base. Ao começar, cada jogador aparece num dos três portais do time.

## As bases

No chão, da ponta para o centro: o portal do time, o Ninho de almas, suportes com Gaiola clássica, Passaguá, pistola, taco e flauta (voltam em 5 s), a **loja** de três Baús de Merecimento que fecham de novo em 60 s (3 almas: um consumível e 25% de chave; 8 almas: uma arma e 50% de instrumento; 20 almas, lendário: um item de magia e uma Chave) e um par de portais do chão para a ilha alta. Uma escada de plataformas sobe do chão à ilha do meio (outro portal do time, casa, Gaiola de arame e Passaguá) e dela à ilha alta (terceiro portal, uma torre de vigia e a sniper).

As almas nas Gaiolas são o dinheiro: abrem os Baús da loja sem serem gastas, e só viram ponto quando depositadas no Ninho.

## As três avenidas

| Avenida | Onde | Como se anda | O que tem em cada metade |
|---|---|---|---|
| **Rua** (do Mercado a oeste, da Forja a leste) | o chão | sete postes de rua ligados, com os fios correndo por cima e seguindo sobre a praça; degraus sob os fios | um Guardião de palha (boneco com 400 de vida), duas casas, quatro suportes (rifle, metralhadora, guitarra e granada; escopeta, lança-foguetes, teclado e granada), botões de Aliens, de Padrão dos aliens e de Zumbis |
| **Telhados** (do Oeste e do Leste) | ilhas 640 acima do chão | torres Treliça ligadas da ilha da base até o Jardim do Dourado | um Guardião na primeira ilha, botões de Aliens e de Padrão dos aliens na segunda, quatro suportes (arco, violino, gancho, bumerangue; sniper, hang drum, gancho, bumerangue) |
| **Fios** (do Oeste e do Leste) | ilhas 1280 acima do chão | torres Cabeça de gato ligadas da ilha da base até o Coreto | um Guardião na primeira ilha, botão de Aliens na segunda, quatro suportes (harpa, sax, Cok, Maryjane; trompete, guitarra, Cok, Maryjane) |

Os fios são pisos (andar por cima, pendurar por baixo): são as tirolesas. Os aliens dos botões são as tropas: abatidos viram pássaros, e é o Passaguá que os põe na Gaiola. Os Guardiões são bonecos de treino: marcam a entrada de cada avenida e não atacam.

**Selva**, entre as avenidas de cada metade: uma ilhota entre a Rua e os Telhados (trampolim do chão até ela e dela aos Telhados, Gaiola de madeira e um Baú livre que fecha de novo em 90 s) e outra entre os Telhados e os Fios (trampolins, Gaiola Concorde e um Baú livre de 120 s).

## O centro

- **Praça do Relógio** (chão): a Mesa de chickenchess; a Chave de ouro que ela dá abre o Baú lendário ao lado (magia, uma arma e uma Chave; fecha de novo em 180 s). Os dois baralhos nas pontas e o Portal de entrada.
- **Jardim do Dourado** (ilha do meio): a flor do Beija-flor-dourado, que depositado vale muitas almas ([gold-bird.md](gold-bird.md)), com um Passaguá e um Gaiolão arqueado.
- **Coreto** (ilha alta): uma Jukebox (precisão mínima 50%, 3 corações) cujo prêmio é uma Chave, e o Baú lendário que ela abre (magia e um instrumento).
- Escadas de plataformas ligam a praça ao Jardim e o Jardim ao Coreto.

## Música

Uma Zona sonora por lugar: as duas bases, as três avenidas de cada metade, a Praça, o Jardim, o Coreto e o Lobby (prioridade 2, calmo, por cima das zonas que ele atravessa).

## Conferido no navegador (03/12)

Abrindo o Pátio: nasce dentro do lobby; Usar na Placa põe no time; Usar no Botão começa a contagem e leva à base do time (conferido nos dois times), com o relógio em 10:00 e o placar dos dois times. Não conferido no navegador: depósito no Ninho até o resultado, a volta ao lobby e a partida online com dois navegadores.

## Escopo e o que não existe

É um layout como qualquer outro: vale nos modos local e online. Tropas que andam pelas faixas, Guardiões que atacam ou caem, objetivos a destruir e compra de itens gastando almas não existem no jogo; aqui fazem esse papel os botões de Aliens, os bonecos, o Ninho de almas e os Baús de Merecimento.
