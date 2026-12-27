# Pátio: biblioteca de almas

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). A identidade das almas, as Gaiolas ([cages.md](cages.md)), a abdução e o voo das almas soltas ficam em [souls.md](souls.md).

Código: `lib/pigchicken/soul-library.ts` (catálogo, receitas das raras, aparência, fichas editáveis, coleção; puro, mais as cópias deste navegador), fichas publicadas em `data/pigchicken/default-souls.json` (registro no Admin em `lib/admin/catalog.ts`, `validation.ts` e `game-defaults-client.ts`), desenho em `components/pigchicken/draw/soul-art.ts`, painel em `components/pigchicken/soul-library-panel.tsx`, botão no cabeçalho em `components/chicken/chicken-patio.tsx`, aviso de captura em `combat.soulNews` (`lib/pigchicken/combat.ts`), lido por `components/pigchicken/parquinho.tsx`. Testes: `tests/pigchicken-soul-library.cases.cjs`, `tests/pigchicken-soul-sync.cases.cjs` (coleção na conta), os dois últimos casos de `tests/pigchicken-souls.cases.cjs` e, para o banco, o caso das almas em `supabase/tests/database.test.cjs`.

## Catálogo (10/11, v2.7.0)

O catálogo é fixo, não sorteado: a mesma combinação dá sempre a mesma alma. O catálogo do game (`SOUL_ENTRIES`) é o do código (`CODE_SOUL_ENTRIES`) com as fichas de `data/pigchicken/default-souls.json` por cima; com o arquivo vazio, são as 96 entradas abaixo (89 até 26/12).

| Grupo | Quantas | Regra |
| --- | --- | --- |
| Vivas | 40 | 8 espécies de alien × 5 famílias de instrumento |
| Mortas | 35 | 7 espécies × 5 famílias (o Dragão não deixa morto-vivo) |
| Beija-flor-dourado | 1 | A espécie própria dele (03/12, v2.23.0; lendária, classe Beija-flor, sem marcas; [gold-bird.md](gold-bird.md)) |
| Pintinho | 1 | A espécie Pintinho |
| Raras | 19 | Receita própria (tabela abaixo) |

- **Qual entrada é uma alma (`entryOf`):** a primeira rara cuja receita ela cumpre, na ordem da lista; senão, a da sua espécie, estado e família. Alma sem família conhecida conta como Sopro. Pintinho é sempre Pintinho.
- **Nome:** o da família mais a espécie. Vivas: Assobio (Sopro), Acorde (Cordas), Tecla (Teclas), Batuque (Percussão), Eco (Rebate). Mortas: Suspiro, Lamento, Réquiem, Chocalho, Assombro. Exemplos: “Assobio de Lanterna”, “Réquiem de Água-viva”, “Eco da Horda”.
- **Raridade da entrada:** a da espécie e do estado, sem contar a nota (`soulRarity`). As raras têm a sua.
- **Tipo de nota e arma da morte não criam entradas:** são marcas (estrelas) dentro de cada entrada. As marcas possíveis de cada uma são calculadas (`entryTraits`) descontando o que as receitas raras levam, então nenhuma estrela é impossível. O Pintinho não tem marcas; só as mortas têm marcas de arma.

Raras (`RARE_SOULS`; eixo que a receita não cita vale qualquer):

| Alma | Raridade | Receita | Voo |
| --- | --- | --- | --- |
| Fênix | Lendária | Dragão, viva, nota Tônica | Patrulheira |
| Dragão Desafinado | Lendária | Dragão, viva, nota Fora da escala | Preguiçosa |
| Vaga-lume | Rara | Lanterna, viva, Sopro, nota Tensão | Sentinela |
| Metrônomo | Rara | Tambor, viva, Percussão, nota Tônica | Ritmada |
| Gêmea Má | Rara | Gêmeos, morta por Impacto, nota Fora da escala ou Sensível | Escolta |
| Alma Blue | Rara | Viva, Cordas, nota Fora da escala | Patrulheira |
| Quase Lá | Rara | Viva, Teclas, nota Sensível | Escolta |
| Bumerangue | Rara | Viva, Rebate, nota Tônica | Preguiçosa |
| Desafinada | Rara | Viva, Sopro, nota Fora da escala | Sentinela |
| Flechada | Rara | Morta por Flecha, nota Tônica | Patrulheira |
| Estilhaço | Lendária | Morta por Explosão, nota Fora da escala | Ritmada |
| Bala Perdida | Rara | Morta por Bala, nota Sensível | Preguiçosa |

As outras sete são os beija-flores (27/12, v2.41.0), com receitas e números em [gold-bird.md](gold-bird.md#beija-flores-2712-v2410).

## Aparência (10/11, v2.7.0)

- **Forma pela família** (os beija-flores têm um desenho maior, em `hummingbird-art.ts`; `SOUL_FRAMES`, pixel art de 13 × 8 em duas batidas de asa, mais um quadro de descanso por forma em `SOUL_REST`, com a asa recolhida junto ao corpo, usado na gaiola e nas almas pousadas; tamanho do pixel e batidas por segundo em `SOUL_SHAPES`): Sopro tem rabo comprido e claro (3 px, 12/s); Cordas, topete (4 px, 7/s); Teclas, barriga de teclas de piano (4 px, 8/s); Percussão é gorducha e de bico curto (4 px, 9/s); Rebate é coruja, com dois tufos e dois olhos (5 px, 5/s); o Pintinho tem asas curtas (3 px, 10/s).
- **Cores:** a viva usa a cor da espécie, com asas mais escuras e barriga clara; a morta é cinza com o olho brilhando na cor da espécie; a rara tem cores próprias (algumas com olho brilhante) e pode ter outra forma e tamanho.
- **No mundo** (voando para a gaiola ou solta): a forma é a da entrada. A viva aparece na cor do alien que ela era; a morta, cinza com o olho na cor da nota que a ressuscitou; a rara, nas cores da entrada. O brilho em volta segue a cor da alma. Antes de capturado, o pássaro continua com o desenho do seu tipo de pássaro. Numa alma da regra, a cor que a ficha pintou por cima da do código vale no lugar da cor do alien ou da nota (`entryLookFor`).

## Voo (10/11, v2.7.0)

A classe de voo da alma solta vem da entrada (`entryFollowParams`): a da família do instrumento, ou a própria da rara (tabela acima). Uma entrada pode ter números próprios por cima dos da classe (`follow`); o editor de fichas grava esses números. As classes estão em [souls.md](souls.md).

As ações da alma solta (ajuda e atrapalho) saem da entrada do mesmo jeito (`entryActParams`): os números da classe, a chance de atrapalhar da Morta pela raridade da entrada e os próprios da entrada por cima (`act`). As regras estão em [souls.md](souls.md).

## Coleção (10/11, v2.7.0)

- **Gatilho:** o Passaguá captura um pássaro vivo, um pássaro morto-vivo ou um pintinho que estava no mundo. Alma solta recapturada, tomada de outro player ou chamada pelo Callback não conta de novo.
- **Efeito:** a entrada daquela alma soma uma captura; a primeira guarda a data; os tipos de nota e as armas vistos ficam marcados.
- **Aviso:** na primeira captura de uma entrada, o nome dela sobe no ponto da captura, na cor da raridade. Nota ou arma nova numa entrada já conhecida mostra uma ★. Captura repetida não mostra nada.
- **Onde fica:** neste navegador (`localStorage`, chave `pigchicken-souls-v1`), uma coleção só para todos os players locais. Ela só cresce; não há como apagar pelo jogo. Com conta, vai também para a conta (abaixo).
- **Escopo:** Pátio e Templo, todos os players locais. No Pátio online, cada navegador registra só as próprias capturas.

## Coleção na conta (11/11, v2.8.0)

Banco em `supabase/migrations/202611110001_pigchicken_souls.sql` (uma linha por conta em `online_private.pigchicken_souls` e a função `pigchicken_souls_merge`); sincronização em `lib/pigchicken/soul-online.ts`, ligada em `components/chicken/chicken-patio.tsx` junto com a das músicas. A migração precisa estar aplicada no Supabase; sem ela, a coleção continua só no navegador e o painel avisa.

- **Quem:** jogador com conta (não visitante), em qualquer Pátio e no Templo. Visitante, ou jogo sem o online configurado, fica só com a cópia do navegador.
- **Gatilho:** ao abrir o Pátio com a conta; alguns segundos depois de uma captura (as seguidas vão juntas, e no máximo uma ida a cada 30 s); e ao voltar para a aba depois de 5 minutos, para trazer o que outro navegador capturou.
- **Efeito:** o navegador manda a coleção dele e recebe a da conta já com ela dentro. Cada lado fica com o que o outro encontrou: por alma, a maior contagem, a data mais antiga conhecida e todas as notas e armas vistas. Como a coleção só cresce, não há conflito entre aparelhos e a ordem dos envios não muda o resultado. A junção é a mesma no navegador (`mergeCollections`) e no servidor.
- **Contagem:** vale a maior das duas, não a soma. Capturas da mesma alma feitas em dois aparelhos antes de sincronizar não se somam.
- **Troca de conta:** a cópia do navegador não é apagada ao sair. Quem entrar com outra conta no mesmo navegador leva para ela o que estava ali.
- **Falhas:** sem conexão, a coleção fica no navegador, e a próxima captura ou a volta à aba tenta de novo. Servidor sem a migração não é chamado de novo até a página recarregar.
- **Limites do servidor:** até 400 entradas por conta; id de entrada só com minúsculas, números, ponto e hífen; o que não é uma entrada válida é ignorado.
- **Painel:** no alto da lista, uma linha diz onde a coleção está: “Neste navegador. Entre com sua conta para guardar as almas nela.”, “Sincronizando com a sua conta…”, “Na sua conta.” ou o erro. Ela some enquanto o admin edita as fichas.

## Painel (10/11, v2.7.0)

- **Gatilho:** a aba **Almas** do painel **Catálogo** (`components/pigchicken/catalog-panel.tsx`, 25/11, v2.18.0). O Catálogo junta numa janela só o Catálogo de aliens, a Biblioteca de almas e o Guia de pássaros, que antes tinham um botão e um painel cada. Um único botão no cabeçalho, com ícone de livro (“Catálogo”), abre e fecha; abrir fecha Itens, Escalas e Câmera de Mira; Esc ou o X fecha. As abas ficam no título, cada uma com o ícone antes do nome: **Aliens** (fantasma), **Almas** (pássaro) e **Pássaros** (pena). O painel sempre abre em Aliens; só a aba aberta fica montada, de modo que trocar de aba volta a lista daquela aba ao começo. O nome de cada seção não se repete abaixo das abas: só aparece uma linha extra quando há algo dela (a ficha aberta com o botão de voltar, ou, em Almas, a contagem e o lápis do admin).
- **Lista:** uma seção por espécie, depois Pintinho e Raras, cada uma com quantas já foram encontradas. No cabeçalho, almas encontradas de 96 e estrelas ganhas do total.
- **Nunca capturada:** só a silhueta preta e “???”; não abre. Nas entradas da regra, parar o mouse em cima diz o estado e a família; as raras não dão dica.
- **Capturada:** o desenho com brilho, o nome, a raridade na sua cor e as estrelas (ganhas de possíveis). Só o cartão sob o ponteiro ou em foco bate as asas.
- **Ficha (clique no cartão):** desenho maior, raridade, espécie, estado, instrumento, voo, a ajuda que ela dá solta e, se a chance não for zero, o atrapalho (“Pela arma que a matou” quando é o da própria alma), quantas capturadas, data da primeira captura e as marcas de Notas e Armas: as já vistas com ★ e nome, as que faltam como “?”. Nas raras, o eixo que a receita não fixa aparece como “Qualquer”.
- **Escopo:** todos os Pátios e o Templo. Edição só para admin (abaixo).

## Editor de fichas (admin) (11/11, v2.8.0)

Só para contas admin (`useIsAdmin`); para as outras o painel não muda.

- **Gatilho:** o lápis no cabeçalho do painel liga e desliga a edição. Ligada, todas as almas aparecem desenhadas e abrem, capturadas ou não.
- **Ficha aberta:** o nome vira campo de texto (até 40 letras; vazio, a alma fica com o último nome). Grupos: **Ficha** (raridade e classe de voo), **Aparência** (forma, tamanho do pixel de 2 a 8, cores de corpo, asa, barriga, bico e olho, na forma Beija-flor também cabeça, garganta, cauda e bochecha, olho brilhante), **Voo** (lado, o que faz no lugar, os dez números e, no fim, Susto e Fuga, que regem a fuga dos outros players; cada um vale por cima do da classe e pode voltar ao dela), **Exploração** (15/11: Explorar, Alcance, Tempo pousada e o gosto por Fios, Árvores, Plataformas e Objetos; com Explorar em 0 só ele aparece; [regras](birds-explore.md#almas-soltas-que-exploram)), **Ações** (ajuda, intervalo, alcance e força da ajuda; atrapalho, chance e força do atrapalho; desde 15/11, Cagar a cada, Dano do cagado e Poupar o dono, [regras](birds-explore.md#cagar); também por cima dos da classe) e, só nas raras, **Receita** (espécies, estado, instrumentos, notas e armas; eixo sem nada marcado vale qualquer; marcar uma arma fixa o estado em Morta; receita que nenhuma alma cumpre mostra um aviso).
- **Raras:** “Nova rara”, no cabeçalho da seção, cria uma no começo da lista. “Duplicar como rara” copia a alma aberta; a cópia de uma alma da regra pede a espécie, o estado e a família dela. As setas mudam a ordem (a primeira receita que serve leva a alma) e “Excluir” apaga. Cabem até 40 raras. As 76 almas da regra não se criam nem se apagam, e a espécie, o estado e a família delas não mudam.
- **Padrão:** na ficha, volta aquela alma para a do game; no fim da lista, volta todas.
- **Efeito imediato:** cada mudança vale na hora neste navegador: a biblioteca, qual entrada cada alma é, o desenho das almas no mundo, e o voo e as ações das que já estão soltas (`setSoulEntries`, `combat.refreshSouls`). Fica como rascunho do navegador (`localStorage`, chave `pigchicken-soul-sheets-v1`); rascunho igual ao catálogo do game é apagado.
- **Salvar no game:** grava `data/pigchicken/default-souls.json` pelo Admin local (`npm run admin:dev`; no Admin, a entrada “Almas (fichas da biblioteca)”). Publicar para todos é commit e deploy. O arquivo guarda só o que difere do código: `sheets` (por alma da regra: nome, raridade, classe, o que mudou na aparência, os números de voo em `follow` e os de ações em `act`) e `rares` (a lista inteira das raras, quando difere, com `gone`, os beija-flores excluídos). A validação (`soulsFileProblem`) recusa alma ou campo desconhecido e valor que o jogo mudaria (fora dos limites, cor inválida, id repetido).
- **Coleção dos jogadores:** é guardada pelo id da entrada. Excluir uma rara ou mudar uma receita não apaga o que já foi capturado: a entrada some da biblioteca e volta com as capturas se o id voltar.
- **Escopo:** todos os Pátios e o Templo.

## Receita, Inspiration e som (17/11, v2.13.0)

- **Receita:** a ficha aberta de uma alma capturada mostra uma frase que diz como conseguir uma alma igual (`recipeText`): qual alien, se enchendo a harmonia (viva) ou matando e ressuscitando (morta, com a arma quando a receita pede), com qual família de instrumento e, nas raras, qual tem de ser a última nota. O pintinho: capturar um pintinho com o Passaguá.
- **Inspiration:** a ficha mostra a ave real que inspira a alma, com o nome científico e o popular. Um clique passa o Catálogo para a aba Pássaros, já naquela ave ([bird-guide.md](bird-guide.md)). A aba Almas também abre já numa alma quando o clique vem da lista “Almas inspiradas” do guia.
- **Som:** clicar no cartão de uma alma capturada, ou no desenho da alma aberta, toca o som dela: três notas na voz da ave que a inspira, acorde maior para a viva e menor para a morta. Desde 18/12 (v2.34.0), passar o mouse ou a caneta sobre o cartão de uma alma à mostra (capturada, ou qualquer uma com o editor ligado) também toca o som, uma vez a cada entrada no cartão; no toque, só o clique toca.
- **Editor:** a aba Ficha tem o campo Inspiration (lista das aves do guia) e a aba Ações tem “Canto real” (a chance do canto gravado). A ficha publicada guarda `bird` só quando difere da regra do código.

## Ainda não implementado

Som próprio de cada alma.
