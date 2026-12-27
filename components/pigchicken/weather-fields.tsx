"use client"

// Configurações do Pátio → Tempo e clima: the day that runs, the natural events (each with its chance and a Testar),
// the rain, the gusts, the hurricane and the lightning. Saved with the Pátio (settings.weather); only what the
// chosen events use shows. The rules: lib/pigchicken/weather.ts.
import { useSyncExternalStore } from "react"
import { PatioRange } from "@/components/ui/patio-range"
import { PatioSelect } from "@/components/ui/patio-select"
import { liveCamera } from "@/lib/pigchicken/live-camera"
import { TEST_SECONDS, subscribeWeather, toggleWeatherTest, weatherTests } from "@/lib/pigchicken/weather-live"
import { KIND_FX, RAIN_FX, RAIN_KINDS, RAIN_LABELS, WEATHER_DEFAULT, WEATHER_EVENTS, WEATHER_RANGE, fxIdOf, normalizeWeather, type RainChoice, type RainFxId, type WeatherParams } from "@/lib/pigchicken/weather"
import { stageWidth } from "@/lib/stage-size"
import { msg, useT } from "@/lib/i18n"

type NumKey = keyof typeof WEATHER_RANGE

export function WeatherFields({ weather, base, onChange }: { weather: WeatherParams | undefined; base: WeatherParams | undefined; onChange: (w: WeatherParams | undefined) => void }) {
  const t = useT(), testing = useSyncExternalStore(subscribeWeather, weatherTests, () => "").split(",")
  const w = weather ?? WEATHER_DEFAULT, d = base ?? WEATHER_DEFAULT
  const set = (p: Partial<WeatherParams>) => onChange(normalizeWeather({ ...w, ...p }))
  const range = (label: string, key: NumKey, unit: string, hint?: string) => (
    <PatioRange key={key} label={t(label)} {...WEATHER_RANGE[key]} value={w[key]} display={`${w[key].toLocaleString("pt-BR")}${unit}`}
      changed={w[key] !== d[key]} onReset={() => set({ [key]: d[key] })} onChange={v => set({ [key]: v })} hint={hint && t(hint)} />
  )
  const check = (label: string, key: "clock" | "bolts", hint: string) => (
    <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3" title={t(hint)}>
      <span>{t(label)}</span>
      <input type="checkbox" checked={w[key]} onChange={e => set({ [key]: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
    </label>
  )
  const title = (text: string) => <h3 className="pt-2 text-[#b9c7b9]">{t(text)}</h3>
  const rainFx = fxIdOf(w)
  const kinds = Object.fromEntries([...RAIN_KINDS, "random" as const].map(k => [k, t(RAIN_LABELS[k])])) as Record<RainChoice, string>
  const effects = { ...Object.fromEntries(Object.entries(RAIN_FX).map(([id, e]) => [id, t(e.label)])), ...(rainFx ? {} : { custom: t("Personalizado") }) } as Record<RainFxId | "custom", string>
  return (
    <div className="grid gap-field px-4 pb-4">
      {check(msg("Tempo correndo"), "clock", msg("O dia passa sozinho: a hora, as cores do céu e a luz mudam aos poucos, iguais para todos no Pátio."))}
      {w.clock && range(msg("Duração de 1 dia"), "day", " min")}

      {title(msg("Eventos naturais"))}
      {WEATHER_EVENTS.map(e => (
        <div key={e.id} className="grid gap-1">
          <div className="flex gap-1" title={t(e.hint)}>
            <label className="flex h-10 min-w-0 flex-1 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3">
              <span className="truncate">{t(e.label)}</span>
              <input type="checkbox" checked={w[e.id]} onChange={ev => set({ [e.id]: ev.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
            </label>
            <button type="button" aria-label={t("Testar {name}", { name: t(e.label) })} aria-pressed={testing.includes(e.id)} title={testing.includes(e.id) ? t("Parar") : t("Começa agora e dura {n} s", { n: TEST_SECONDS })}
              onClick={() => toggleWeatherTest(e.id, liveCamera.x + stageWidth() / 2)}
              className="h-10 shrink-0 rounded-md border border-white/20 px-3 hover:border-[#ffd166] aria-pressed:border-[#ffd166] aria-pressed:bg-[#ffd166] aria-pressed:text-[#101713]">{t("Testar")}</button>
          </div>
          {w[e.id] && range(msg("Chance"), `${e.id}Chance`, "%", msg("A cada intervalo, a chance de este evento acontecer."))}
        </div>
      ))}
      {range(msg("Intervalo"), "every", " min", msg("De quanto em quanto tempo os eventos são sorteados."))}
      {range(msg("Duração"), "lasts", " s", msg("Quanto dura cada evento."))}
      {range(msg("Aleatoriedade"), "random", "%", msg("Quanto variam o momento, a duração, a força e o movimento de cada evento. 0: sempre iguais."))}

      {title(msg("Chuva"))}
      <PatioSelect label={t("Tipo de chuva")} options={kinds} value={w.kind} onChange={kind => set({ kind, ...(kind === "random" ? {} : RAIN_FX[KIND_FX[kind]].fx) })} />
      {w.kind !== "random" && <>
        <PatioSelect label={t("Efeito no som do jogo")} options={effects} value={rainFx ?? "custom"} onChange={id => { if (id !== "custom") set(RAIN_FX[id].fx) }} />
        {range(msg("Abafamento"), "muffle", "%", msg("Quanto a chuva abafa todo o som do jogo."))}
        {range(msg("Eco"), "echo", "%")}
        {range(msg("Reverberação"), "reverb", "%")}
        {range(msg("Distorção"), "drive", "%")}
        {range(msg("Ondulação"), "wobble", "%", msg("O som balança, como debaixo d’água."))}
      </>}
      {range(msg("Volume da chuva e do vento"), "volume", "%")}
      {range(msg("Quantidade"), "amount", "%")}
      {range(msg("Velocidade da queda"), "fall", "%")}
      {range(msg("Avanço das camadas"), "advance", " s", msg("Quanto a chuva demora de uma camada do cenário até a próxima, do fundo para a frente."))}
      {range(msg("Ângulo"), "angle", "°", msg("Para a esquerda (negativo) ou para a direita."))}
      {range(msg("Ângulo aleatório"), "angleRandom", "%", msg("Quanto o ângulo muda sozinho a cada chuva e durante ela."))}
      {range(msg("Vento na chuva"), "angleWind", "%", msg("Quanto o vento inclina a chuva."))}
      {(w.kind === "acid" || w.kind === "hail" || w.kind === "random") && range(msg("Dano da chuva"), "rainDamage", "", msg("Vida que a chuva ácida e o granizo tiram, de pouco em pouco, de quem está sem teto. 0: nenhum."))}

      {title(msg("Vento"))}
      {range(msg("Força das rajadas"), "gust", "%")}
      {range(msg("Tempo entre rajadas"), "gustEvery", " s")}
      {range(msg("Duração da rajada"), "gustLasts", " s")}
      {range(msg("Empurra notas dos instrumentos"), "pushNotes", "%")}
      {range(msg("Empurra notas dos aliens"), "pushAliens", "%")}
      {range(msg("Empurra tiros e arremessos"), "pushShots", "%")}
      {range(msg("Empurra bonecos"), "pushBodies", "%")}

      {title(msg("Furacão"))}
      {range(msg("Força do giro"), "spinForce", "%")}
      {range(msg("Raio do furacão"), "spinRadius", " u")}
      {range(msg("Velocidade do furacão"), "spinSpeed", "%")}

      {title(msg("Relâmpagos"))}
      {check(msg("Raios na tempestade"), "bolts", msg("Caem na chuva torrencial e no furacão."))}
      {w.bolts && <>
        {range(msg("Raios por minuto"), "boltRate", "")}
        {range(msg("Chance de atingir bonecos"), "boltHit", "%", msg("De cada 100 raios, quantos caem em um boneco sem teto. Os outros caem ao fundo."))}
        {w.boltHit > 0 && range(msg("Dano do raio"), "boltDamage", "")}
      </>}
    </div>
  )
}
