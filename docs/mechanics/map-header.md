# Cabeçalho do globo

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../GAME_MECHANICS.md). O globo fica em [map.md](map.md).

Código: `components/world-map.tsx` e `lib/pigchicken/mixer.ts` (`isSilent`, `toggleSilence`). Teste: `tests/globe-ranking.cases.cjs`.

- **Hover dos botões do cabeçalho do globo** (28/12, v2.41.1): Sobre, Lobby, Amigos, Controles, tipo de globo, Tela cheia, Gravar, Preferências e ovos dourados têm o mesmo hover: brilho na cor primária, fundo preto a 80% e conteúdo branco. Sobre continua sem fundo nem borda em repouso; gravando, o botão Gravar mantém o vermelho.
- **Som no cabeçalho do globo** (29/12, v2.42.1): o alto-falante, à esquerda da tela cheia, desliga e religa o som com um clique, e o ícone mostra o estado. É o mesmo Mute do painel Volume do Pátio ([world.md](patio/world.md)): quem muta num lugar encontra mudo no outro, e fica salvo no navegador. Se o silêncio veio do Master em 0, o clique devolve o Master ao padrão. Mudo cala o órgão, a galinha, o portal, os disparos e os sons da interface do globo (pins, lista e popups); o aviso sonoro de convite e de vez no online continua tocando. Até 430 px de largura, os botões do cabeçalho ficam menores para caber numa linha.
