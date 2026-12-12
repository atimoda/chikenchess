"use client"

// Reusable editor fields for fireworks (lib/pigchicken/fireworks.ts): attached to event elements (Baú, Fogueira da
// Miração, Jukebox/Vitrola, Gerenciador de partida, Mesa de chickenchess) and to the Lançador de fogos element itself.
import { StepSelect } from "@/components/ui/step-select"
import { PatioRange } from "@/components/ui/patio-range"
import {
  FIREWORK_LIMITS, FIREWORK_PALETTES, FIREWORK_STYLES, FIREWORK_TRIGGERS,
  type FireworkConfig, type FireworkLauncherParams, type FireworkPalette, type FireworkStyle, type FireworkTrigger,
} from "@/lib/pigchicken/fireworks"
import { useT } from "@/lib/i18n"

const FIELD = "h-9 rounded-md border border-white/15 bg-[#0b110e] px-2"

export function FireworkFields({
  value,
  onChange,
  onEnd,
  onTest,
  label = "Fogos",
  hideOff = false,
}: {
  value: FireworkConfig
  onChange: (next: FireworkConfig, step?: string) => void
  onEnd?: () => void
  onTest?: () => void
  label?: string
  hideOff?: boolean
}) {
  const t = useT()
  const set = (patch: Partial<FireworkConfig>, step?: string) => onChange({ ...value, ...patch }, step)
  const styles = hideOff ? FIREWORK_STYLES.filter(s => s.value !== "off") : FIREWORK_STYLES
  return (
    <div className="grid gap-field">
      <div className="flex items-end gap-1.5">
        <label className="grid min-w-0 flex-1 gap-1">
          <span>{t(label)}</span>
          <StepSelect
            aria-label={t(label)}
            value={value.style}
            onChange={e => set({ style: e.target.value as FireworkStyle })}
            className={FIELD}
          >
            {styles.map(s => <option key={s.value} value={s.value}>{t(s.label)}</option>)}
          </StepSelect>
        </label>
        {onTest && value.style !== "off" && (
          <button
            type="button"
            onClick={onTest}
            className="h-9 shrink-0 rounded-md border border-white/15 bg-[#0b110e] px-2.5 text-xs hover:border-primary hover:text-white"
          >
            {t("Testar")}
          </button>
        )}
      </div>
      {value.style !== "off" && (
        <>
          <label className="grid gap-1">
            <span>{t("Cores dos fogos")}</span>
            <StepSelect
              aria-label={t("Cores dos fogos")}
              value={value.palette}
              onChange={e => set({ palette: e.target.value as FireworkPalette })}
              className={FIELD}
            >
              {FIREWORK_PALETTES.map(p => <option key={p.value} value={p.value}>{t(p.label)}</option>)}
            </StepSelect>
          </label>
          <PatioRange
            label={t("Foguetes")}
            min={FIREWORK_LIMITS.shots.min}
            max={FIREWORK_LIMITS.shots.max}
            step={FIREWORK_LIMITS.shots.step}
            value={value.shots}
            onChange={shots => set({ shots }, "fw-shots")}
            onEnd={onEnd}
          />
          <PatioRange
            label={t("Duração")}
            min={FIREWORK_LIMITS.duration.min}
            max={FIREWORK_LIMITS.duration.max}
            step={FIREWORK_LIMITS.duration.step}
            value={value.duration}
            display={value.duration === 0 ? t("Juntos") : `${Number.isInteger(value.duration) ? value.duration : value.duration.toFixed(1)} s`}
            onChange={duration => set({ duration }, "fw-dur")}
            onEnd={onEnd}
          />
          <PatioRange
            label={t("Altura")}
            min={FIREWORK_LIMITS.height.min}
            max={FIREWORK_LIMITS.height.max}
            step={FIREWORK_LIMITS.height.step}
            value={value.height}
            display={`${value.height} px`}
            onChange={height => set({ height }, "fw-height")}
            onEnd={onEnd}
          />
          <PatioRange
            label={t("Tamanho")}
            min={FIREWORK_LIMITS.scale.min}
            max={FIREWORK_LIMITS.scale.max}
            step={FIREWORK_LIMITS.scale.step}
            value={value.scale}
            display={`${Math.round(value.scale * 100)}%`}
            onChange={scale => set({ scale }, "fw-scale")}
            onEnd={onEnd}
          />
          <label className="flex items-center justify-between gap-3">
            <span>{t("Som dos fogos")}</span>
            <input
              type="checkbox"
              checked={value.sound}
              onChange={e => set({ sound: e.target.checked })}
              className="h-5 w-5 accent-[var(--primary)]"
            />
          </label>
        </>
      )}
    </div>
  )
}

export function FireworkLauncherFields({
  launcher,
  onChange,
  onEnd,
  onTest,
}: {
  launcher: FireworkLauncherParams
  onChange: (next: FireworkLauncherParams, step?: string) => void
  onEnd?: () => void
  onTest?: () => void
}) {
  const t = useT()
  const set = (patch: Partial<FireworkLauncherParams>, step?: string) => onChange({ ...launcher, ...patch }, step)
  return (
    <div className="grid gap-field">
      <label className="grid gap-1">
        <span>{t("Quando dispara")}</span>
        <StepSelect
          aria-label={t("Quando dispara")}
          value={launcher.trigger}
          onChange={e => set({ trigger: e.target.value as FireworkTrigger })}
          className={FIELD}
        >
          {FIREWORK_TRIGGERS.map(tr => <option key={tr.value} value={tr.value}>{t(tr.label)}</option>)}
        </StepSelect>
      </label>
      <PatioRange
        label={t("Espera")}
        min={FIREWORK_LIMITS.delay.min}
        max={FIREWORK_LIMITS.delay.max}
        step={FIREWORK_LIMITS.delay.step}
        value={launcher.delay}
        display={launcher.delay === 0 ? t("Na hora") : `${launcher.delay.toFixed(1)} s`}
        onChange={delay => set({ delay }, "fw-delay")}
        onEnd={onEnd}
      />
      <FireworkFields
        value={launcher}
        onChange={(cfg, step) => set(cfg, step)}
        onEnd={onEnd}
        onTest={onTest}
        label="Estilo"
        hideOff
      />
    </div>
  )
}

export function FireworkThumb() {
  return (
    <span aria-hidden="true" className="relative block h-9 w-7">
      <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,#fff,#ffd166_45%,transparent_72%)]" />
      <span className="absolute bottom-1.5 left-1/2 h-6 w-3.5 -translate-x-1/2 rounded-sm border border-[#1f0a10] bg-gradient-to-r from-[#4a1925] via-[#9e2a3b] to-[#321019]">
        <span className="absolute inset-x-0 top-1 h-0.5 bg-[#e6b84c]" />
        <span className="absolute inset-x-0 bottom-1 h-0.5 bg-[#e6b84c]" />
      </span>
      <span className="absolute inset-x-0.5 bottom-0 h-1.5 rounded-sm bg-[#3a271c]" />
    </span>
  )
}
