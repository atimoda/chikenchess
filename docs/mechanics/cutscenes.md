# Cutscenes da campanha

Desde 25/12 (v2.40.0). Histórias curtas que abrem as fases, contadas só por figuras, movimento, música e ruídos: nenhum texto, narrador ou balão na tela.

## Tocador

- Ocupa a tela inteira, em 16:9, com faixas pretas quando sobra espaço (`components/cutscene/cutscene-player.tsx`).
- O relógio do áudio marca o passo da imagem. Fora da aba, som e imagem param juntos e continuam de onde estavam.
- **Pular:** Esc, Start do controle ou o botão pequeno do canto, que só aparece por 2,2 s quando o ponteiro se move ou a tela é tocada.
- No fim, ou se algum arquivo não carregar, a cutscene termina sozinha.

## “A entrega” (Dortmund 1966)

103 s, oito cenas: três janelas, a carona, a estrada, a campainha, a pistola, os olhos, Ken dirige, o jogo começa. O roteiro e a história ficam no documento de lore do projeto.

- **Página:** `/cutscene` mostra um botão de tocar (o navegador só libera som depois de um clique) e volta a ele no fim. Serve para rever.
- **Antes da fase:** o botão Playground do popup de Dortmund toca a cutscene e depois abre o Pátio, só na primeira vez em cada navegador (`lib/cutscene/phases.ts`, `components/cutscene/phase-opening.tsx`). A tela fica preta enquanto ela carrega e enquanto o Pátio abre.
- **Música:** a valsa de Dortmund em quatro naipes, com som de rádio distante. Na estrada, madeiras, metais, violinos e cordas se calam um por vez, até sobrar o motor. Com Ken na direção, o refrão volta rápido e desafinado e é cortado pela batida.
- **Ruídos:** chuva, motor, campainha, passos, metal e vapor são feitos na hora, sem arquivos.

## Código

- `lib/cutscene/timeline.ts`: palco de 1600 × 900, cenas, cortes e curvas de movimento. Cada cena é função pura do próprio tempo: qualquer instante pode ser desenhado sozinho.
- `lib/cutscene/sprites.ts`: transforma os personagens do jogo em imagens prontas. O trator é o do Pátio (`drawTractorBack` e `drawTractorFront` de `components/pigchicken/draw/tractor.ts`).
- `lib/cutscene/delivery/`: arte (`art.ts`), cenas (`scenes.ts`) e som (`sound.ts`) de “A entrega”. Os instantes que o som acompanha são constantes exportadas pelas cenas.
- Testes: `tests/cutscene.cases.cjs`.
