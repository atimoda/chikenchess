# Pátio: Fogos de artifício (Fireworks)

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O Modo editor fica em [editor.md](editor.md).

Código: simulação pura, estilos, paletas, normalização e presets em `lib/pigchicken/fireworks.ts`; fila efêmera de prévias e eventos em `lib/pigchicken/firework-bus.ts`; renderizador Canvas 2D aditivo e desenho do morteiro em `components/pigchicken/draw/fireworks.ts`; síntese de áudio (`playFireworkSound`) em `lib/pigchicken/sfx.ts`; campos de edição reutilizáveis em `components/pigchicken/firework-fields.tsx`; ligação no laço e eventos em `components/pigchicken/parquinho.tsx`, `lib/pigchicken/combat.ts`, `components/pigchicken/soul-match-play.ts`, `components/pigchicken/chess-table-play.ts` e `components/pigchicken/mine-grid-play.ts`. Teste: `tests/pigchicken-fireworks.cases.cjs`.

Vale em todos os modos do Pátio (offline, tela dividida e online).

## Efeitos e física (11/12, v2.28.0)

- **Subida:** cada foguete sobe do ponto de lançamento até a altura configurada com leve oscilação lateral, desacelerando pela gravidade e soltando rastro de faíscas douradas de pólvora.
- **Explosão:** flash radial aditivo, fumaça sutil iluminada pela cor do estouro e estrelas com arrasto aerodinâmico exponencial, queda por gravidade, caudas que afinam e desbotam, núcleo branco incandescente e cintilação no fim da vida.
- **Grand finale:** em salvas com 4 ou mais foguetes e duração de pelo menos 0,6 s, os últimos foguetes sobem quase juntos e um pouco maiores.
- **Estilos:**
  - **Desligado:** não dispara.
  - **Show variado (`auto`):** alterna entre os sete estilos abaixo.
  - **Crisântemo (`chrysanthemum`):** esfera 3D simétrica com caudas longas e miolo interno de cor contrastante.
  - **Peônia (`peony`):** esfera 3D densa e vibrante com caudas curtas.
  - **Salgueiro (`willow`):** caudas muito longas, queda lenta e cintilação suave.
  - **Palmeira (`palm`):** ramos grossos em arco que soltam faíscas ao cair, com núcleo central.
  - **Anel duplo (`ring`):** dois anéis concêntricos projetados em 3D com inclinação aleatória.
  - **Estalo (`crackle`):** estrelas que se partem em micro-estalos cintilantes com som de crepitação ao apagar.
  - **Crossette (`crossette`):** estrelas grossas que se dividem em 4 sub-estrelas perpendiculares no meio do trajeto.
- **Paletas:** Festivo, Dourado e prata, Neon, Pôr do sol, Gelo e safira, Arco-íris e **Cor do evento** (usa a cor da raridade do Baú, a cor do time vencedor na Partida, o dourado na Mesa de chickenchess ou as cores dos graus da escala no Boss e nas músicas).
- **Áudio:** lançamento (chiado filtrado ascendente), estouro (estalo + grave + eco no céu) e crepitação, seguindo o volume de Efeitos com atenuação pela distância horizontal da câmera. Pode ser desligado por configuração (**Som dos fogos**).
- **Qualidade gráfica:** acompanha a qualidade configurada em Camadas (`Alta`, `Média`, `Baixa`, `Baixíssima`), reduzindo densidade, comprimento da cauda e limite simultâneo de estrelas para manter fluidez.

## Eventos configuráveis

Os campos de Fogos (**Estilo**, **Cores dos fogos**, **Foguetes** 1–20, **Duração** 0–10 s, **Altura** 120–900 px, **Tamanho** 50%–200%, **Som dos fogos** e botão **Testar**) aparecem diretamente no Editar de:

| Elemento | Evento | Padrão |
| --- | --- | --- |
| **Baú** (`chest`) | Ao abrir o Baú (offline e online) | Simples: Desligado; Lendário: Show variado (Cor do evento, 6 foguetes) |
| **Fogueira da Miração** (`miracao`) | Ao afinar todas as vozes da Entidade (Boss) | Show variado (Cor do evento, 10 foguetes) |
| **Jukebox / Vitrola** (`jukebox`, `vitrola`) | Ao vencer uma música (fase de notas / guitar-hero) | Show variado (Festivo, 8 foguetes) |
| **Gerenciador de partida** (`matchmanager`) | Ao vencer a Partida (não dispara em empate) | Show variado (Cor do evento / time vencedor, 12 foguetes) |
| **Mesa de chickenchess** (`chesstable`) | Ao vencer na mesa (entrega da Chave de ouro) | Salgueiro (Dourado e prata, 5 foguetes) |

Além disso, a **Campanha do Templo do Gongo** (ao passar de fase ou vencer) e o fim de rodada do **Campo minado** também disparam salvas realistas de fogos automaticamente.

## Lançador de fogos (`firework`)

- Elemento **Lançador de fogos** no grupo **Efeitos** da paleta do Modo editor (46 × 64 px, cai no chão ao soltar, sem colisão).
- Permite posicionar morteiros em qualquer ponto do cenário e coreografar shows ligados a eventos globais do Pátio:
  - **Quando dispara:** Ao acertar (qualquer golpe ou tiro no morteiro), Ao abrir o Pátio (e ao sair do Modo editor), Ao abrir um Baú, Ao afinar uma Entidade, Ao vencer uma música, No início da partida, Ao vencer a partida, Ao vencer o Campo minado ou Ao vencer no chickenchess.
  - **Espera:** 0 a 15 s antes de iniciar a salva, para disparar lançadores em cascata.
  - **Testar:** dispara uma prévia imediata no Pátio a partir da posição do elemento.
