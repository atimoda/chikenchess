# Pátio: o que acontece ao vencer um jogo

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md).

Código: `lib/pigchicken/win-event.ts` (`WinEvent`: valor salvo, padrões, limpeza e disparo) e `components/pigchicken/win-event-fields.tsx` (os campos no Editar). Teste: `tests/pigchicken-fretboard.cases.cjs`.

Vale em todos os modos do Pátio. Quem usa são o [Braço do violão](fretboard.md) e os [Jogos musicais](lessons.md). Todo jogo ou boss novo usa este evento, em vez de um prêmio fixo no código, e deixa as suas regras editáveis no Modo editor.

## O evento (28/12, v2.42.0)

`{ fireworks, prize, piks }`, um para cada momento do jogo (uma rodada completa, a vitória):

- **Fogos:** a mesma configuração dos outros fogos ([fireworks.md](fireworks.md)), com **Testar**. Os foguetes saem do chão, dos dois lados do jogo.
- **Prêmio:** até 12 itens ou grupos sorteados, cada um com a sua chance, como num Baú.
- **Piks:** de 0 ao máximo de um bolo.

Os itens são jogados para cima e para o lado, para o voo aparecer. O segundo item vai para o lado oposto. Um item jogado para o lado para ao encontrar uma parede. Online, os fogos aparecem para todos, e quem decide o jogo solta os itens uma vez só.

Ao vencer o jogo inteiro, os Lançadores de fogos com **Quando dispara: Ao vencer um jogo** disparam também.

## Usar num jogo novo

1. Guardar um `WinEvent` nos parâmetros, com `winEventWith(['key'])` (fogos e uma Chave) ou `noWinEvent()` como padrão, e limpar com `normalizeWinEvent`.
2. No momento certo, `fireWinEvent(combat, evento, onde, daOPremio)`. `daOPremio` é falso no navegador que só segue o dono do lobby. Na vitória, chamar também `announceWin`.
3. No Editar, um `WinEventFields` por momento. Campos próprios do jogo para aquele momento entram como `children`.
