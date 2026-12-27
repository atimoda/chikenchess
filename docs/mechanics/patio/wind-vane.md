# Pátio: Galo dos ventos

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). Desde 27/12, v2.41.0. O vento em si fica em [weather.md](weather.md#vento).

- **Elemento:** `windvane`, grupo **Cenário** da paleta (130 × 300, a partir de 40 × 64). Um galo de metal sobre uma seta, com um cata-vento no mesmo poste, embaixo dele. A largura dimensiona o galo e o cata-vento; a altura que sobra só estica o poste. Ao soltar, fica em pé no piso abaixo, inclusive telhado. Só cenário, sem colisão; aceita camadas e profundidade.
- **Galo:** gira em torno do poste até **encarar o vento**, como um galo de verdade: vento soprando para a direita, galo olhando para a esquerda. Com vento forte vira mais depressa, passa um pouco do ponto e balança.
- **Cata-vento:** gira para o lado em que o vento sopra (para a direita, sentido do relógio), mais depressa quanto mais forte (0,9° por segundo a cada px/s de vento, até 600°/s). Quando o vento acaba, desacelera aos poucos.
- **Vento:** o do ponto do mundo em que o galo está (`windAt`): brisa e rajadas do Vendaval, e o ar puxado pelo Furacão. Dois galos afastados podem apontar para lados diferentes. Abaixo de 12 px/s conta como parado: o galo fica no lado em que estava e o cata-vento para. Num Pátio sem Vendaval nem Furacão ligados ele não se mexe.
- **Editar:** **Metal do galo** (Cobre, Cobre envelhecido, Ferro preto, Dourado), **Exibir cata-vento** (ligado; desligado, fica só o galo no poste, a altura mínima da cabeça diminui e as duas opções seguintes somem), **Cor das pás** (Vermelho e creme, Azul e amarelo, Colorido, Zinco) e **Pás** (4, 6 ou 8; padrão 6). A prévia tem um vento próprio, que sopra para um lado e para o outro.
- **Escopo:** todos os Pátios, local e online (viaja com o layout; o vento já é o mesmo para todos). Mesma aparência em WebGL e no modo Clássico. Com movimento reduzido no sistema, o galo só aponta e o cata-vento fica parado.
