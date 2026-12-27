# Pátio: tempo e clima

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O céu parado (hora, sol, nuvens, neve) fica em [sky-and-power.md](sky-and-power.md); os raios das armas elétricas, em [lightning.md](lightning.md).

## Onde e quando (23/12, v2.38.0)

- **Painel:** Configurações do Pátio (botão Sol) → **Tempo e clima**, para quem pode editar o Pátio. Salvo em `settings.weather`, em todos os modos do Pátio, e no arquivo de padrões do jogo ("Salvar no game"); entra no Reverter para o padrão. Tudo vem desligado: um Pátio salvo antes continua igual.
- **Tempo correndo** (desligado por padrão) e **Duração de 1 dia** (1 a 120 min, padrão 15): a hora do céu segue o relógio e as cores seguem a hora, mesmo que o céu salvo tenha cores próprias. A hora salva não muda. O cenário é repintado a cada ~8 s (~15 s na qualidade Baixa), ou antes em dias curtos, para a luz nunca pular mais de meia hora.
- **Eventos naturais:** Chuva, Chuva torrencial, Vendaval e Furacão, cada um com caixa de seleção, **Chance** (40, 20, 25 e 5%) e **Testar** (começa na hora e dura 40 s, mesmo com o evento desligado). O botão fica apertado enquanto o teste dura; apertar de novo interrompe na hora. Cada evento tem o seu teste e um não interrompe o outro, mas entre as duas chuvas, e entre vendaval e furacão, só aparece o mais forte. Online, todos no Pátio veem o teste, inclusive quem entra no meio, e qualquer um que possa editar o interrompe.
- **Sorteio:** a cada **Intervalo** (padrão 4 min) cada evento ligado é sorteado pela sua chance. **Duração** (75 s) e **Aleatoriedade** (50%: varia início, duração, força, lado e trajeto; 0: sempre iguais). Saindo as duas chuvas, vale a torrencial; saindo vendaval e furacão, vale o furacão.
- **Boss:** a Entidade traz um evento enquanto está acordada, escolhido em **Clima do boss** na Fogueira da Miração (`params.weather`, padrão Chuva; Nenhum desliga). Ao dormir, o evento vai embora em 12 s. Qualquer outro gatilho pode usar `callWeather(id, evento)`.
- **Online:** tudo é função dos parâmetros, do id do Pátio e do relógio, então todos veem o mesmo clima sem nada enviado. Exceção: o clima do boss só existe no navegador em que aconteceu. Os testes ficam com o dono do lobby (`we` na mensagem `share`): os outros navegadores pedem a ele para começar ou parar, mostram na hora e seguem a lista dele. Cada navegador empurra e fere os próprios bonecos e inimigos.

## Chuva

- **Camadas:** cinco planos, de trás das montanhas até a frente da tela (`RAIN_PLANES`). Começam um a um do fundo, **Avanço das camadas** segundos entre eles (padrão 4), e na saída a frente some primeiro. O som abre junto.
- **Ângulo** (padrão 8°), **Ângulo aleatório** (30%) e **Vento na chuva** (100%): o ângulo escolhido, mais o sorteio de cada chuva, mais o vento no centro da tela, até 75°. **Quantidade** e **Velocidade da queda** em %.
- **Tipos:**
  - **Água:** só imagem e som.
  - **Ácida:** a cada segundo tira **Dano da chuva** (padrão 2) de players e inimigos sem teto.
  - **De notas:** gotas tocam nas semicolcheias, na escala da zona, e dão um pouco de harmonia a um inimigo à vista sem teto.
  - **Granizo:** quebra notas no ar (de aliens e de instrumentos) fora de teto e fere às vezes, metade dos segundos.
  - **De ovos:** opcional, nunca sai na Sorteada. Ovos quebram no primeiro piso e deixam uma poça escorregadia por 9 s; 1 em 250 é de ouro e fica no chão.
  - **Sorteada:** água, ácida, notas ou granizo, com o efeito de som de cada uma.
- A torrencial multiplica o dano por 1,6. Teto é qualquer sólido acima da cabeça; dentro de casa ninguém é atingido.

## Som

- A chuva passa **todo** o áudio do jogo por um barramento (`lib/audio-bus.ts`): **Abafamento**, **Eco**, **Reverberação**, **Distorção** e **Ondulação** (0 a 100%). **Efeito no som do jogo** traz combinações prontas; mexer num ajuste vira Personalizado. Escolher o tipo de chuva aplica o efeito dele: água abafado, ácida corroído, notas catedral, granizo gelado, ovos debaixo d'água.
- Os efeitos entram conforme as camadas chegam. Sem chuva o som passa direto, sem alteração. Os nós só são criados na primeira chuva.
- **Volume da chuva e do vento** multiplica o volume de Efeitos. Dentro de casa, chuva e vento ficam a 40%. Chuva, vento e trovão não passam pelo próprio efeito.

## Vento

- Um vendaval tem uma brisa constante e **rajadas**: manchas de ar que cruzam o mundo, mais fortes no centro. **Força das rajadas**, **Tempo entre rajadas** (4 s) e **Duração da rajada** (4 s). Sopram em geral para o mesmo lado, com sorteio de lado, altura, inclinação e força pela Aleatoriedade.
- **Peso** (`WIND_GRIP`, por segundo): foguete 0,18; item arremessado 0,3; tiro 0,45; nota de alien 1,3; nota de instrumento 2,6. O vento leva a coisa até a velocidade dele, nunca além. Um ajuste em % para cada grupo: notas dos instrumentos, notas dos aliens, tiros e arremessos, bonecos.
- **Bonecos** (players, pintinhos, NPCs, inimigos): arrastados a 30% do vento no chão e 50% no ar; agachados ou chocando, menos da metade. Quem está agarrado, sentado ou dentro de casa não é levado. As árvores balançam com as rajadas.

## Furacão

- Um funil anda pelo mundo (**Força do giro**, **Raio do furacão**, **Velocidade do furacão**). Em volta, o ar puxa para ele. O que entra (bonecos, inimigos, projéteis, notas, itens no ar) gira em torno do eixo e sobe; depois de 2 a 4 s é arremessado e fica 1,8 s livre.

## Raios

- **Raios na tempestade** (ligado): caem na torrencial e no furacão, **Raios por minuto** (10). **Chance de atingir bonecos** (3%, 0 a 100): o raio cai no boneco sem teto mais próximo do ponto sorteado (players e inimigos), tira **Dano do raio** (35) e mostra os ossos por 1,4 s. Os outros caem atrás das montanhas. O trovão chega depois quanto mais longe.
- O clarão é um só e suave. Com movimento reduzido no sistema não há clarão, e chuva e rajadas ficam paradas.

## Desenho e custo

- Cada camada só existe enquanto chove. Os planos do fundo são pintados a 60% dos pixels; na qualidade Baixa há metade das gotas. Medido em Chromium sem GPU (1280 × 720): sem clima ~55 FPS, torrencial ~37, furacão ~54. Não é medição em aparelho físico.
- Testes: `tests/pigchicken-weather.cases.cjs`.
