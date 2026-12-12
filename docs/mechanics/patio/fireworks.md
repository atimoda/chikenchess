# Pátio: Fogos de artifício (Fireworks)

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O Modo editor fica em [editor.md](editor.md).

Código: simulação pura, estilos, paletas, normalização e presets em `lib/pigchicken/fireworks.ts`; fila efêmera de prévias e eventos em `lib/pigchicken/firework-bus.ts`; renderizador Canvas 2D aditivo e desenho do morteiro em `components/pigchicken/draw/fireworks.ts`; síntese de áudio (`playFireworkSound`) em `lib/pigchicken/sfx.ts`; campos de edição reutilizáveis em `components/pigchicken/firework-fields.tsx`; ligação no laço e eventos em `components/pigchicken/parquinho.tsx`, `lib/pigchicken/combat.ts`, `components/pigchicken/soul-match-play.ts`, `components/pigchicken/chess-table-play.ts` e `components/pigchicken/mine-grid-play.ts`. Teste: `tests/pigchicken-fireworks.cases.cjs`.

Vale em todos os modos do Pátio (offline, tela dividida e online).

## Efeitos e física (11/12, v2.28.0)

- **Subida:** disparo com clarão na boca do morteiro e cone de faíscas; cada foguete sobe até a altura configurada com oscilação ou hélice orgânica, desacelerando pela gravidade até quase pausar no ápice, deixando rastro quente em duas camadas e chuva de faíscas de pólvora.
- **Explosão e renderização:** sprites offscreen de bloom óptico em blending aditivo (`lighter`), brilho ambiente que ilumina o céu ao redor, starburst de difração no instante do estouro, nuvens de fumaça multi-tufo iluminadas tanto pelo próprio estouro quanto por estouros vizinhos, transição térmica/química de cor ao longo do voo, caudas duplas com glitter de carvão e cintilação/estroboscópio no fim da vida.
- **Coreografia e Grand finale:** em salvas mais longas, alterna foguetes solo, pares e trios sincronizados em leque, fechando com um *grand finale* crescente nos últimos ~14% da duração.
- **Estilos:**
  - **Desligado:** não dispara.
  - **Show variado (`auto`):** alterna entre os sete estilos abaixo em coreografia de solos, leques e finale.
  - **Crisântemo (`chrysanthemum`):** casca dupla 3D (pistil interno + esfera externa) com transição de cor no voo, caudas longas e glitter dourado.
  - **Peônia (`peony`):** esfera 3D densa em três camadas concêntricas com pontas estroboscópicas no terço final.
  - **Salgueiro (`willow`):** estilo *Kamuro* dourado com caudas muito longas, queda lenta, miolo colorido e cortina de micro-faíscas cintilantes.
  - **Palmeira (`palm`):** subida com cauda pesada dourada e ramos grossos em arco soltando brasas e pequenos estalos nas pontas, com miolo central.
  - **Anel duplo (`ring`):** casca estilo Saturno em 3D (globo central + dois anéis inclinados em perspectiva real).
  - **Estalo (`crackle`):** coroa brocada que explode em cascata de micro-estalos cintilantes com crepitação estéreo.
  - **Crossette (`crossette`):** estrelas grossas que se partem em 4 sub-estrelas perpendiculares no meio do trajeto com mini-flash e estalo seco (`pop`).
- **Paletas:** Festivo, Dourado e prata, Neon, Pôr do sol, Gelo e safira, Arco-íris e **Cor do evento** (usa a cor da raridade do Baú, a cor do time vencedor na Partida, o dourado na Mesa de chickenchess ou as cores dos graus da escala no Boss e nas músicas).
- **Áudio:** síntese estéreo (`StereoPannerNode`) com ruído rosa/marrom, saturação suave de onda de choque, reverberação procedural de céu aberto (`ConvolverNode`) e compressor no bus de fogos: *thump* oco de morteiro + chiado de propelente + assobio helicoidal opcional no lançamento, estalo + sub-grave + trovão de pólvora + chiado de ignição no estouro, *pops* no Crossette e chuva estéreo de estalos na crepitação. Segue o volume de Efeitos com atenuação pela distância horizontal da câmera e pode ser desligado por configuração (**Som dos fogos**).
- **Qualidade gráfica:** acompanha a qualidade configurada em Camadas (`Alta`, `Média`, `Baixa`, `Baixíssima`), reduzindo densidade, comprimento da cauda e limite simultâneo de estrelas e faíscas para manter fluidez.

## Eventos configuráveis

Os campos de Fogos (**Estilo**, **Cores dos fogos**, **Foguetes** 1–60, **Duração** 0–60 s, **Altura** 120–900 px, **Tamanho** 50%–200%, **Som dos fogos** e botão **Testar**) aparecem diretamente no Editar de:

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
