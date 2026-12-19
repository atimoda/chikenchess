# Pátio online: itens no chão e bonecos de treino compartilhados

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). Vale desde 27/11 (v2.20.0) em todo modo do Pátio online (Parquinho, Templo, Vila, Campo minado, cômodos das casas) e para cada player local. Fora do online, ou com um servidor que não diz `share` em `hello.caps`, tudo continua local como antes.

Código: pacotes e cópias em `lib/pigchicken/net-items.ts` (itens) e `lib/pigchicken/net-share.ts` (mensagem e bonecos); ganchos em `lib/pigchicken/combat.ts` (`setShareRole`, `dropItem`, `askItem`, `importNetItems`, `takeNetItem`, `giveNetItem`, `addNetDrops`, `exportDummies`, `importNetDummies`, `addNetDummyDeltas`); envio e leitura em `lib/pigchicken/net-world-sync.ts`; `sendNetShare` em `lib/chicken/online-room.ts`; repasse em `server/src/patio-room.mjs` (`onShare`). Testes em `tests/pigchicken-net-share.cases.cjs` e `server/test/room.test.mjs` (“share”).

## Mensagem `share`

- **Servidor:** só repassa, conferindo quem manda. A do dono do lobby vai para todos os outros, ou só para o navegador que ela nomeia (`to`, a resposta de um pedido); a de qualquer outro vai só para o dono, com o `pid` de quem mandou. Até 60 000 caracteres por mensagem e 30 por segundo por navegador (rajada de 60). O navegador confere o que chega (ids, posições até 1 000 000, item conhecido, números na faixa).
- **Papéis:** o navegador do dono guarda os itens e a vida dos bonecos para todos; os outros mostram os dele. Os papéis seguem o dono do lobby: quando ele sai, o próximo dono assume as cópias como itens dele (cada suporte volta a segurar o item dele que está no seu lugar) e continua de onde estavam.

## Dono do lobby e aba escondida

19/12, v2.35.0 (`ownerOf` em `server/src/rules.mjs`, `settleOwner` em `server/src/patio-room.mjs`, `watchVisibility` em `lib/chicken/online-room.ts`).

- **Por quê:** o mundo compartilhado (itens, suportes, inimigos, bonecos) roda no navegador do dono. Uma aba escondida para de rodar, e antes os suportes de todos ficavam vazios enquanto ela fosse a dona (por exemplo, outra aba ou aparelho da mesma conta, que como criador ou mais antigo levava a posse).
- **Gatilho:** o navegador manda `profile { away: true }` quando a aba fica escondida e `{ away: false }` quando volta (`visibilitychange`; ao entrar já escondida, também). O servidor conta como ausente quem está escondido há 5 s ou mais (`AWAY_GRACE_MS`) ou não manda o estado das galinhas há 15 s (`SILENT_MS`, aba estrangulada pelo navegador, celular dormindo, cliente antigo). Confere a cada segundo de snapshot (com 2 navegadores ou mais) e a cada mudança de aba; o `away` não passa pelo limite de `profile`.
- **Efeito:** a posse vai para um navegador ativo: o criador ativo (no Pátio padrão, qualquer conta admin ativa conta como criador), senão o dono atual se continua ativo, senão o ativo mais antigo. Sem ninguém ativo, vale a mesma regra entre todos. Quando o dono muda, as permissões de Edit mode são zeradas, como antes, e os papéis de `share` trocam (as cópias viram itens do novo dono).
- **Retorno:** quem volta à aba não retoma a posse de outro navegador ativo; só o criador retoma ao voltar. Uma olhada rápida em outra aba (menos de 5 s) não muda nada.
- **Admin:** a conta admin (`app_metadata.access_level = 'admin'` no token, conferido pelo servidor) pode mandar o layout ao vivo em qualquer lobby, como o site já permitia; quem grava no banco continua sendo o dono.

## Itens no chão

- **O que vale:** todo item no chão: os do layout (Item solto), os dos suportes, o que sai de um Baú e do prêmio de uma música, o que um player larga, troca, arremessa ou deixa cair (a Gaiola trocada, o inventário de quem vira Filhote, o bastão ou gancho que volta sem mão para pegar, as Gaiolas de um player local que sai).
- **No dono:** os itens são dele, com a física dele. Ele manda a lista inteira (até 200 itens: id, item, munição, desgaste, tamanho, a Gaiola com o limite e as almas, posição, se está parado, o tempo em que ninguém pega e a velocidade de queda) quando ela muda, no máximo 10 vezes por segundo, a cada 2 s e quando alguém entra.
- **Nos outros:** os itens próprios e os do layout saem do chão; ficam as cópias do dono, que seguem a lista (o mesmo item continua o mesmo objeto, então o item oferecido continua oferecido) e caem com a velocidade dita entre uma lista e outra. Os suportes não repõem nada (os do dono repõem para todos). As almas soltas não buscam as cópias.
- **Pegar:** Pegar, Correr, Golpe, Bicada e Pegar segurado andando sobre uma cópia fazem o mesmo pedido: a cópia some desta tela e o dono é chamado (até 16 pedidos a cada 50 ms). O dono dá o item a quem pediu primeiro, se ainda está lá e já pode ser pego; quem pediu recebe como o aperto teria feito (equipar, guardar sem trocar o da asa, trocar com o da asa quando não há lugar, a Gaiola na frente ou atrás das outras). Para quem pediu depois, o dono diz que o item já foi e ele não volta. Sem resposta em 1,5 s, a cópia volta a aparecer se o dono ainda a tem; uma resposta que chega depois de 10 s cai de novo no chão, junto de quem pediu.
- **Largar:** o que cai num navegador que não é o dono vai para o dono (até 32 itens a cada 50 ms, com posição, velocidade e o tempo em que ninguém pega) e aparece no chão de todos pela lista dele. Sobra de um monte que não coube na asa volta ao chão do mesmo jeito.

- **Piks (10/12, v2.27.0):** bolos e notas são itens como os outros. Uma nota no ar leva o seu voo no fim do item e da entrega (`NetFly`: velocidade lateral, tempo, semente), e o valor de um bolo viaja inteiro (até 999.999). A fila de entregas de quem não é o dono cresceu para 160, por causa do saco rasgado (até 60 notas de uma vez). Ver [piks.md](piks.md).

## Bonecos de treino

- **Quem é quem:** cada boneco do layout é reconhecido em todos os navegadores pelo id do elemento.
- **Acertos:** o dano e o conserto com notas valem na hora em quem acertou (número, lascas, som). Um navegador que não é o dono manda ao dono quanto de vida tirou ou deu de cada boneco desde o último lote (a cada 50 ms); o dono aplica como se fosse dele.
- **Vida para todos:** o dono manda a vida de cada boneco quando muda (no máximo 10 vezes por segundo), a cada 2 s e quando alguém entra. Os outros quebram ou consertam o boneco até ela, com os mesmos estágios, lascas, sons e “novinho!”. Por 0,6 s depois de um acerto próprio, um boneco não segue a vida do dono (o acerto ainda está a caminho), para não piscar.
