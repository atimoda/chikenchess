# Pátio: Visão Matrix

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md).

### Visão Matrix — 20/12, v2.36.0 (pílulas em 25/12, v2.40.0)

- **O que é:** o Pátio passa a ser visto como o Neo enxerga o código em Matrix: toda a cena (céu, cenário, galinhas, bichos, itens, efeitos) vira algarismos verde neon (katakana meia-largura, a maioria espelhada, dígitos e alguns sinais), com colunas de código caindo e uma cabeça branca brilhante em cada corrente. As galinhas, criaturas e itens ficam como o código mais claro; o céu e o cenário ao longe escurecem.
- **Interface fora do efeito:** cabeçalho, inventários, barra de munição, roleta de itens, controles de toque e diálogos continuam normais. Enquanto a visão aparece (e durante o esmaecimento), o HUD que normalmente vai no canvas do mundo é desenhado no canvas de HUD da tela dividida (`splitHudRef`, z 206), acima do efeito.
- **Gatilho:** eventos do jogo chamam `matrixVision.on(fonte, segundos?)` (`lib/pigchicken/matrix-vision.ts`). Com `segundos` > 0 dura esse tempo (no máximo 1 hora); sem segundos (ou 0) fica sem fim. Cada evento segura a visão pelo próprio nome: ligar de novo o mesmo nome recomeça o tempo dele; a visão fica enquanto algum nome a segurar.
- **Desligar:** `matrixVision.off(fonte)` tira só a fonte; `matrixVision.off()` tira todas. `matrixVision.toggle(fonte, segundos?)` alterna. Sair do Pátio (ou trocar de Pátio) desliga tudo.
- **Entrada e saída:** esmaece em 0,9 s (`MATRIX_FADE_MS`), ao ligar e ao terminar.
- **Eventos ligados hoje:** as Pílulas da Visão Matrix (abaixo). Para experimentar em desenvolvimento, também dá pelo console do navegador: `__matrixVision.on("teste", 10)` (10 s), `__matrixVision.on("teste")` (sem fim) e `__matrixVision.off()`.
- **Escopo:** local de cada navegador; vale para todos os Pátios e para o Pátio online (cada navegador liga a própria visão quando o evento acontece nele). Os modos fora do Pátio não têm a visão.

#### Pílulas da Visão Matrix — 25/12, v2.40.0

- **Onde:** Modo editor → Elementos → Efeitos, cartões **Pílula vermelha** e **Pílula azul** (elemento `matrixpill`, `lib/pigchicken/matrix-pill.ts`). Ficam flutuando onde foram soltas (caixa fixa de 70 × 70), não caem no chão, não colidem nem levam tiro.
- **Gatilho:** um player desta tela (o 1º e os locais) cujo corpo encosta na cápsula a pega. Fora do Modo editor; no editor elas não são pegas.
- **Efeito:** vermelha liga a visão pela fonte `pilula` com a **Duração** dela (0 a 600 s, padrão 30; 0 = **Sem fim**); pegar outra vermelha recomeça o tempo. Azul desliga a visão inteira (`matrixVision.off()`, todas as fontes).
- **Volta:** a pílula pega some com um anel da cor dela e volta depois de **Volta depois de** (0 a 300 s, padrão 20; 0 = **Não volta** enquanto o Pátio estiver aberto), aparecendo aos poucos. Sair do Pátio devolve todas.
- **Editar:** Cor (Vermelha: liga / Azul: desliga), Duração (só na vermelha) e Volta depois de; duplo clique numa barra volta ao padrão.
- **Desenho:** cápsula brilhante em duas metades, inclinada, subindo e descendo devagar, com brilho da cor (`components/pigchicken/draw/matrix-pill.ts`, no canvas do mundo, junto das flores do Beija-flor).
- **Escopo:** local de cada navegador, também no Pátio online: a pílula some só para quem a pegou e só ele vê a visão.

#### Como é desenhado

O Pátio é feito de várias camadas DOM e canvas; não dá para ler a cena pixel a pixel, então o "shader" é uma composição que o próprio navegador faz (`components/pigchicken/matrix-vision.tsx`, montado em `ParquinhoPlay`):

1. **Véu** (z 188): preto a 58% entre o fundo/cenário do layout e os personagens/canvas do mundo, para eles se destacarem.
2. **Código** (z 205, `mix-blend-mode: multiply`): fundo cinza escuro (a cena aparece a ~25% entre os algarismos) com uma grade de algarismos brancos fracos que trocam aos poucos e as correntes que caem (7 a 24 linhas por segundo, rastro de ~1,25 s). A cena só aparece através dos algarismos.
3. **Tinta** (z 205, `backdrop-filter`): transforma tudo atrás (a cena já multiplicada pelo código) em verde neon e clareia de novo.
4. **Chuva** (z 205, `mix-blend-mode: screen`, 55%): as mesmas correntes em verde com a cabeça branca e brilho, que acendem também sobre o escuro.

Cada canvas tem o tamanho da janela, em até 1,5× de densidade (1× nas qualidades Baixa e Baixíssima, que também usam algarismos maiores). O laço de quadros só roda enquanto a visão aparece; ao terminar as camadas saem da página.
