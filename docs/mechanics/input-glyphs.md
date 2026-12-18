# Símbolos de teclas e botões (03/12, v2.23.0)

Teclas, botões do gamepad e o mouse podem aparecer como desenhos em vez de nomes. Os desenhos são caracteres da fonte **PromptFont** (Shinmera / Yukari Hafner, SIL Open Font License 1.1), guardada em `lib/fonts/promptfont/` com a licença. Atribuição em About → Credits e em `THIRD_PARTY_NOTICES.md`.

## Peças

- `lib/input-glyphs.ts` (puro): tabela de cada bind (`Key:KeyA`, `Pad:b0`, `Pad:a1+`) para o caractere da fonte (`bindGlyph`, `keyGlyph`, `padGlyph`, `keycapGlyph`), os desenhos fixos (`INPUT_GLYPHS`: mouse, roda, analógicos inteiros, direcional, aparelhos) e as marcas de texto (`markGlyph`, `glyphParts`, `MARK_PALETTE`).
- `components/ui/input-glyph.tsx`: carrega a fonte (`next/font/local`, sem preload: o arquivo de 77 KB só é baixado quando um símbolo aparece) e desenha com `InputGlyph` (um símbolo, com o nome para leitores de tela) e `GlyphText` (um texto com marcas). `PROMPT_FONT_FAMILY` serve para texto em canvas.
- `hooks/use-pad-style.ts`: `usePadStyle()` diz se o gamepad conectado é Xbox ou PlayStation (um leitor só para todos os componentes).
- `chickenBindGlyph(token, estilo)` em `lib/chicken/controls.ts`: o desenho de uma bind; numa tecla de pontuação usa o que o layout deste teclado imprime ali (ABNT2: ç), como o nome.

A PromptFont usa códigos que outros textos também usam (as teclas ficam nas formas de largura total, FF01–FF5E, comuns em chinês e japonês; o gamepad, nos blocos de setas e de matemática, onde está o sinal −). Por isso ela **nunca** entra como fonte de reserva de um texto inteiro: só o `span` de cada símbolo a usa.

## Onde aparecem

- **Painel Controles** (todas as telas): cada bind da grade mostra o desenho da tecla ou do botão (26 px); passar o mouse no desenho mostra o nome. Vale para as ações, a Harpa, a Bateria, a coluna Mouse (botão esquerdo, direito e do meio, roda ↑ e ↓) e a Câmera do Pátio (fixos). Uma bind sem desenho (botão além dos padrão do gamepad, tecla desconhecida) continua com o nome; vazio continua “—”. “aperte…” e “no controle…” seguem em texto. Com um gamepad PlayStation conectado, os botões são os dele (✕ ○ □ △, L1 R1 L2 R2, Create, Options, L3 R3).
- **Texto e Quadro de lousa** (todos os modos do Pátio): o texto aceita marcas entre colchetes, desenhadas em giz branco no tamanho de 1,3× a letra. A paleta dos dois editores inclui as quatro direções de cada analógico, esquerdo (`LS`) e direito (`RS`). Clicar num símbolo insere a marca no cursor ou substitui o texto selecionado. Detalhes abaixo e em [Treino](patio/training.md).

Os avisos desenhados no canvas do Pátio (“E: pegar”, teclas na barra do inventário, mesa de xadrez, Baú, Harpa) continuam com o nome da bind em texto.

## Marcas de texto

Escritas no texto da lousa, em maiúsculas ou minúsculas. O que não for um nome conhecido fica como foi escrito, com os colchetes.

| Marca | Desenho |
| --- | --- |
| `[A]` … `[Z]`, `[0]` … `[9]`, um sinal (`[;]`, `[/]`) | A tecla com esse caractere |
| `[SPACE]` (ou `[ESPAÇO]`), `[SHIFT]`, `[CTRL]`, `[ALT]`, `[TAB]`, `[ENTER]`, `[ESC]`, `[CAPS]`, `[BKSP]`, `[DEL]`, `[INS]`, `[HOME]`, `[END]`, `[PGUP]`, `[PGDN]`, `[CMD]`, `[F1]` … `[F12]` | A tecla |
| `[←]` `[↑]` `[→]` `[↓]`, `[WASD]`, `[ARROWS]` (ou `[SETAS]`) | Setas do teclado; os grupos de quatro teclas |
| `[pad]` | O gamepad |
| `[pad:A]` `[pad:B]` `[pad:X]` `[pad:Y]`, `[pad:LB]` `[pad:RB]` `[pad:LT]` `[pad:RT]` (ou `L1` `R1` `L2` `R2`), `[pad:SELECT]` `[pad:START]` `[pad:HOME]`, `[pad:L3]` `[pad:R3]` | Botão do gamepad, pelo nome de Xbox. Com um gamepad PlayStation conectado, aparece o botão equivalente dele |
| `[pad:←]` `[pad:↑]` `[pad:→]` `[pad:↓]`, `[pad:DPAD]` | Direcional |
| `[pad:LS]` `[pad:RS]`, `[pad:LS←]` `[pad:LS→]` `[pad:LS↑]` `[pad:LS↓]` (e `RS`), `[pad:LS↔]` `[pad:LS↕]` (e `RS`) | Analógico inteiro, numa direção, ou num eixo |
| `[mouse]`, `[mouse:L]` `[mouse:R]` `[mouse:M]`, `[mouse:↑]` `[mouse:↓]` `[mouse:↕]`, `[mouse:MOVE]` | O mouse, seus botões, a roda e o movimento |

As marcas são fixas: mostram a tecla escrita, não a bind atual de quem joga.

## Testes

`node --test tests/input-glyphs.cases.cjs tests/pigchicken-chalkboard.cases.cjs` (em `npm run test:pigchicken`).
