# Pátio: Clavemusicum (31 teclas por oitava, acorde por estado)

Parte do [índice de mecânica](../../../GAME_MECHANICS.md), dos [instrumentos fixos](fixed-instruments.md) e das [escalas dos instrumentos](instrument-scales.md). Código: teclas, afinação, toque e registros em `lib/pigchicken/clave.ts` (puro); escala `ClaveScale` em `instrument-scales.ts`; tipos de acorde em `guitar-ring.ts` (`CHORD_TYPES`, os mesmos do Violão horizontal); teclado em `components/pigchicken/draw/clave-ring.ts`; móvel em `draw/clavemusicum.ts`. Testes em `tests/pigchicken-clave.cases.cjs`.

## 27/12, v2.41.0

Um cravo italiano com banqueta, parado no Pátio, inspirado no *Clavemusicum Omnitonum* (Vito Trasuntino, 1606; réplica de Basileia), com 31 teclas por oitava em vez de 12. Vale em todos os modos do Pátio, no local e no online, e para cada player local.

### O objeto

- Modo editor → Elementos → Música → **Clavemusicum** (`clavemusicum`): 280 × 172, banqueta a 120 px do meio, tamanho fixo, cai no piso, sem colisão; Editar → Virar para o outro lado.
- **Sentar e levantar**, pose, câmera e online: como no Piano de cauda. Sentar com Usar / pegar; levantar com Usar / pegar ou Golpe. Pular não levanta (é um estado do acorde).
- Nenhum Pátio de exemplo tem o Clavemusicum; ele entra pela paleta.

### Afinação

- 31 passos iguais por oitava, de 38,7 centésimos (um semitom tem 100). A terça maior e a sétima harmônica saem quase puras, a menos de 6 centésimos.
- A **tônica da zona** é exatamente a mesma nota dos outros instrumentos; as outras 30 são contadas a partir dela. Por isso ele toca com a música do Pátio em qualquer tom.
- Nomes: as sete brancas; as pretas com ♯ e ♭ separados (C♯ e D♭ são teclas diferentes); as das fileiras de fora com um ponto em cima (Ċ, Ḋ♭).

### As teclas em volta do boneco

- 63 teclas (duas oitavas e um C final) num anel, no sentido do relógio a partir de baixo. As brancas são inteiras perto dela e estreitas por fora; entre elas, as pretas em fileiras, da mais escura (perto) à mais clara (fora).
- O anel aparece inteiro, sem standby, ajustado à tela. As teclas da escala da zona têm borda dourada (**Notas da escala ressaltadas**). Todas tocam; com **Notas cromáticas** desligadas, as de fora da escala recuam e tocam a nota da escala mais próxima.
- **Mira:** mouse e dedo valem o lugar exato (além da borda, a tecla mais perto dela); analógico direito, direção e quanto está empurrado. Só com teclas, sem distância: as brancas.
- A tecla da mira leva o nome do acorde do estado (G7h) e as outras notas dele ficam tingidas. Cada tecla pisca na hora em que a nota soa.
- O desenho do teclado parado é uma imagem guardada; por quadro só entram as teclas acesas.

### Acorde por estado

As binds de movimento valem como se ela se movesse (`bindStance` com `all`): as do Piano de cauda e mais duas, Agachar com Correr, sem andar, é **Slide**; Pular segurado (0,3 s) com Esquerda ou Direita é **Planando**.

| Estado | Acorde (passos de 31) | Como soa |
| --- | --- | --- |
| Parado, Andando | uma nota | |
| Pulando | Maior (0 10 18) | maior com a terça pura |
| Correndo | Sétima harmônica, 7h (0 10 18 25) | uma sétima que repousa em vez de pedir resolução |
| Agachado | Menor (0 8 18) | menor doce |
| Agachado correndo | Submenor, m↓ (0 7 18) | menor mais escuro que o comum |
| Agachado andando | Submenor com sétima, m7↓ (0 7 18 25) | o mesmo, mais cheio |
| Voando | Neutro com sétima, n7 (0 9 18 27) | nem maior nem menor |
| Planando | Com sétima maior, 7M (0 10 18 28) | aberto |
| Chocando | Nona harmônica, 9h (0 10 18 25 36) | o 7h com mais uma nota |
| Slide | Diminuto de 31, °31 (0 7 14 21) | tenso e simétrico |

- **Trocar:** Itens → Clavemusicum → Dinâmica pelo estado → **Acorde**. Além desses há Supermaior, Neutro, Diminuto suave, Seis harmônicos e todos os do Violão. Salvar no game e Reverter para o padrão valem para eles. O Violão só lista os seus; se um dos novos for escolhido nele, toca os semitons mais próximos.
- **Ritmo:** uma nota por semínima, da fundamental para cima; Correndo, Agachado correndo e Slide (ou com Correr apertado), todas juntas. Soltar Atirar não corta o que falta; um toque novo corta.
- **Arrastar** com Atirar segurado toca cada tecla em que entra e recomeça o acorde. Com todas juntas, o sentido do arraste é a batida: no sentido do relógio, da grave para a aguda; ao contrário, da aguda para a grave.
- Uma nota que passaria da última tecla acende a mesma letra na oitava do teclado; o som continua subindo.
- Volume igual em todos os estados (Forte). Nunca descarrega.

### Registros

**Olhar pra cima** passa ao próximo registro: médio, agudo, grave (uma oitava cada). O nome aparece por 0,9 s sobre as teclas. Sentar começa no médio.

### Celular

Sentada, ficam o analógico de movimento, Correr, Sentar e Pular (são os estados), e somem mira, Golpe, Arremesso e roda. O dedo toca direto nas teclas. Em pé, **Sair** vai para o lugar do Golpe, fora do anel.

### Som

Voz **Cravo** (`harpsichord`), escolhível em qualquer instrumento: 29 gravações de um cravo italiano (VCSL, CC0), de B1 a B5, cada uma levada até a nota pedida (`harpsichord-samples.ts`); enquanto não carregam, um pinçado sintetizado. Conta como teclas para as almas.

### Limite

Uma nota rebatida pelo inimigo volta arredondada para o semitom mais próximo.
