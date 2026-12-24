# Pátio: Poste de luz e Luminária

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). Desde 24/12, v2.39.0. `lib/pigchicken/street-lamp.ts` (parâmetros, formas, direção da luz, `lampOn`), `components/pigchicken/street-lamp-art.tsx` (desenho e brilho), `lightOf`/`LightGlowLayer` em `components/pigchicken/patio-layout.tsx`.

- **Poste de luz:** elemento `streetlamp`, grupo **Iluminação** da paleta (90 × 360, a partir de 24 × 60; a largura dimensiona a cabeça, a altura só estica o poste). Ao soltar, fica em pé no piso abaixo. Só cenário por padrão, sem colisão; aceita camadas, rotação e profundidade.
- **Cobertura:** Globo aberto (luz para todos os lados), Globo com tampa (dois raios escapam para cima), Meia cúpula (lados e baixo), Cúpula fechada (cone para o chão, cortado no pé do poste, com mancha de luz no piso).
- **Luminária:** a mesma luz num braço dos Postes de energia; ver [power-lines.md](power-lines.md).
- **Luz:** Intensidade (0 a 200%; 0 apaga), Alcance (50 a 200%), Abertura (50 a 200%; não aparece no Globo aberto) e Cor. O brilho é desenhado fora do escurecimento da noite. É só visual: não ilumina bonecos nem muda regras.
- **Apagar durante o dia:** ligado por padrão. Apaga às 08:00 e acende às 18:00, ajustáveis de meia em meia hora, na **hora do céu do Pátio** (Céu e luz → Hora do dia, ou o dia correndo de Tempo e clima), não no relógio do aparelho. O intervalo pode passar da meia-noite; horários iguais nunca apagam. Pátio sem céu próprio conta como 18:12, então fica aceso.
- **Escopo:** todos os Pátios, local e online (viaja com o layout). O Farol não segue esse horário.
