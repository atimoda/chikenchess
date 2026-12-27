# Mapa: tempo e clima do Pátio

Mecânica em [weather.md](../mechanics/patio/weather.md).

| Assunto | Onde |
| --- | --- |
| Parâmetros, sorteio dos eventos, hora do dia, camadas e ângulo da chuva, rajadas, pesos, furacão, raios, ovos (puro) | `lib/pigchicken/weather.ts` |
| O clima do Pátio aberto agora, eventos chamados pelo jogo (`callWeather`), vento num ponto (`windAt`), testes do painel e a lista deles online (`toggleWeatherTest`, `weatherNetOut`, `receiveWeatherNet`, ligados em `net-world-sync.ts`) | `lib/pigchicken/weather-live.ts` |
| Passo no frame do Parquinho: vento nos bonecos, raios, dano, granizo, notas e ovos | `components/pigchicken/weather-play.ts` |
| Vento nos projéteis e inimigos | `setAir`/`inAir` em `lib/pigchicken/combat.ts`; no boneco, `setWeather` em `lib/chicken/engine.ts` |
| Desenho: planos da chuva no parallax, frente da tela, dia correndo (`useDaySky`) | `components/pigchicken/weather-layers.tsx`, `components/pigchicken/draw/weather.ts` |
| Som da chuva, do vento e do trovão | `lib/pigchicken/weather-audio.ts`, `weather-noise.ts` |
| Efeitos sobre todo o áudio do jogo | `lib/audio-bus.ts` (instalado por `lib/audio-focus.ts`) |
| Painel Tempo e clima | `components/pigchicken/weather-fields.tsx` |
| Galo dos ventos: parâmetros, paletas e o passo com o vento (`vaneStep`) em `lib/pigchicken/wind-vane.ts`; regras em [wind-vane.md](../mechanics/patio/wind-vane.md) | `components/pigchicken/wind-vane-art.tsx` (SVG), `wind-vane-motion.ts` (um laço para todos, lido também pelo WebGL em `draw/gl/scenery-motion.ts`) |
| Testes | `tests/pigchicken-weather.cases.cjs` |
