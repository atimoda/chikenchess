# Pátio: Casa de ópera e o concerto

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). A fase que usa isto está em [campaign-playgrounds.md](campaign-playgrounds.md); a Batuta em [baton.md](baton.md); zumbis em [enemies.md](enemies.md).

Código: `lib/pigchicken/opera.ts` (tudo que acontece, sem desenho nem som), `components/pigchicken/opera-play.ts` (relógio, zumbis, sons, fogos, Piks e câmera), `components/pigchicken/opera-art.tsx` (o prédio), `components/pigchicken/draw/opera.ts` (portas, poltronas, plateia, instrumentos, luz e placar). A valsa vem de `lib/pigchicken/opera-score.ts`, gerado do kit de Dortmund por `node scripts/classical/opera-score.cjs` (rode de novo se o kit mudar). Teste: `tests/pigchicken-opera.cases.cjs`.

## O elemento (25/12, v2.40.0)

- **Casa de ópera** (Modo editor → Cenário): um prédio cortado ao meio, de tamanho fixo (3600 × 1160), onde se entra andando: foyer, plateia com quatro fileiras, quatro camarotes e o palco (84 px acima do chão, com degraus). Degraus e palco são um bloco sólido; itens que caem no palco ficam nele.
- **Ajustes:** Lugares por fileira (2 a 6, padrão 6), Rua com zumbis e Praça sem zumbis (0 a 6000 e 0 a 4000 px à esquerda do prédio; rua em 0 não traz zumbis), Piks no final (0 a 100.000, padrão 1000).

## O concerto

1. **Começa** quando alguém em pé dentro do prédio segura a Batuta. Um player pintinho ou sem Batuta não começa. A sala escurece, uma luz acompanha o player e quatro aliens aparecem nos camarotes (4,2 s).
2. **Notas:** os aliens atiram a melodia da valsa, uma nota de defesa por compasso. A nota leva 1,75 s até o player e chega no tempo. Com uma e duas fileiras cheias vêm mais notas; com três, a melodia inteira.
3. **Zumbis** em roupa de gala entram pelas portas e andam até o player. Nota rebatida que acerta o zumbi enche a barra dele; cheia, vira gente. Rebatida no tempo, a nota alcança também o zumbi mais perto dele (até 170 px).
4. **Plateia:** quem foi salvo procura o lugar vago mais perto e senta. Fileira cheia devolve um naipe à música: violinos, madeiras, metais e trompas, percussão.
5. **Caçadores:** com três pessoas sentadas, parte dos zumbis (28%) vai atrás delas. A pessoa mordida grita e aguenta 5 s; se o zumbi que a segura não virar gente antes, os dois viram zumbis e a cadeira volta a ficar vaga.
6. **Final:** com todos os lugares ocupados, notas saem do palco para todos os lados, quem ainda era zumbi vira gente e dança, não entra mais ninguém, a plateia levanta, o maestro sobe ao palco, há fogos de artifício e a orquestra inteira toca o fim da valsa (13 s). Depois o pano mostra o placar (pessoas salvas, notas rebatidas, no tempo da música, maior sequência, pessoas perdidas) e os Piks caem no palco.
7. **Volta à estaca zero:** se todos lá dentro viraram pintinho, ou se ninguém fica no prédio por 5 s, a plateia foge e o concerto recomeça vazio. Depois do placar, sair do prédio por 5 s também o esvazia.

- **Prêmio:** depois do final vêm o acessório da cidade e, sem nenhum tiro de arma no concerto, os ovos de ouro ([campaign-rewards.md](campaign-rewards.md)).
- **Rua:** zumbis em roupa de gala chegam fora da vista, até quatro por vez, e param no limite da praça. Quem fica muito para trás some.
- **Câmera:** durante o concerto ela se afasta para mostrar plateia e palco (2000 px de largura, ou o prédio inteiro se couber); no final e no placar mostra o prédio inteiro. O zoom do player continua valendo por cima.
- **Online:** o concerto roda só no navegador que controla os zumbis da sala; quem segue outro navegador ainda não vê plateia, placar nem luz.
