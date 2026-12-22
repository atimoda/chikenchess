# Pátio: botões encadeados e a fase Subida das Ilhas

Desde 22/12 (v2.38.0). Regras puras em `lib/pigchicken/button-chain.ts`; estado em `combat.chain`; testes em `tests/pigchicken-button-chain.cases.cjs`. Vale em qualquer Pátio, local e online.

## Trancar até outro botão

- **Ligar:** no Editar de um Botão da horda, com mais de um botão no Pátio, **Trancar até outro botão** e depois um clique no outro botão. Clicar de novo no mesmo solta; Esc cancela. Guardado em `needs` (id do outro botão).
- **Só depois de vencer** (`needsWin`, padrão desligado): em vez de bastar apertar o outro botão, a horda que ele chamou precisa acabar. Conta alien ou zumbi derrotado ou transformado em música. Um botão que não chama ninguém não tem o que vencer: basta apertá-lo.
- **Trancado:** o botão fica cinza com um cadeado. Um golpe nele só o faz tremer, com som de trancado: não chama nada nem gasta o limite de apertos. O Modo switch também espera.
- **Abrir:** o cadeado some com um clarão e um acorde de sinos. Continua aberto até o Pátio ser reaberto.
- **Sem saída, sem tranca:** se o outro botão foi apagado, ou se a corrente volta ao próprio botão, a tranca é ignorada. Copiar botões ligados juntos liga as cópias entre si.
- **Limpar inimigos** não conta como vitória: é preciso apertar o botão de novo.
- **Online:** apertados e vencidos valem para todos no Pátio (`bc` na mensagem do mundo, juntando o que cada navegador sabe). Se o dono do mundo troca no meio de uma horda, essa horda não conta como vencida e o botão precisa ser apertado outra vez.

## Notas por compasso

- No Editar do botão Aliens, 0 a 8 (padrão 0): quantas notas a horda inteira atira a cada 4 batidas (`AlienHordeConfig.notes`).
- A cada vez, um alien da horda a até 1100 unidades de um player atira uma nota do acorde que está tocando; ela chega numa colcheia. Alien atordoado, convertido ou morto não atira.
- Rebate-se com um golpe e anula-se com a Bicada, como as outras notas. Elas **não tiram vida**.
- Online, cada navegador atira nos seus próprios players.

## Subida das Ilhas

Pátio de exemplo (`lib/pigchicken/example-climb.ts`): 1 cena, oito botões, um a cada 460 unidades de altura, com quatro plataformas pequenas entre uma ilha e outra. Cada botão aceita um aperto a cada 15 s.

| Botão | Aliens | Abre quando o de baixo foi | Item na ilha |
| --- | --- | --- | --- |
| 1 (chão) | 1 | sempre aberto | Taco |
| 2 | 2 | apertado | |
| 3 | 10 | apertado | |
| 4 | 8 | vencido | Pistola |
| 5 | 6 | vencido | Flauta |
| 6 | 8 | vencido | Arco |
| 7 | 12 | vencido | Guitarra |
| 8 (topo) | 20 | vencido | Fuzil e Sax |

As notas por compasso vão de 1 a 6. São três Zonas sonoras; a do topo tem gravidade da Lua. No topo há um Baú lendário e um portal de volta à Praça dos Portais.
