"use client"

// Editor fields and minimalist SVG palette thumbnails for the Parquinho toys:
// Balanço (swing), Gangorra (seesaw), Escorregador (slide) and Trepa-trepa (monkeybars).
import { PatioRange } from "@/components/ui/patio-range"
import { StepSelect } from "@/components/ui/step-select"
import {
  MONKEY_BARS_STYLES, PLAYGROUND_COLORS, PLAYGROUND_STIFFNESS_DEFAULT, SWING_DEFAULT_COUNT, SWING_MAX_COUNT, SWING_MIN_COUNT,
  type MonkeyBarsParams, type MonkeyBarsStyle, type PlaygroundColor, type SeesawParams, type SlideParams,
  type SwingParams,
} from "@/lib/pigchicken/playground"
import { useT } from "@/lib/i18n"

const SELECT = "h-9 rounded-md border border-white/15 bg-[#0b110e] px-2"

function ColorSelect({ value, onChange }: { value: PlaygroundColor; onChange: (c: PlaygroundColor) => void }) {
  const t = useT()
  return (
    <label className="grid gap-1">
      <span>{t("Cor")}</span>
      <StepSelect aria-label={t("Cor")} value={value} onChange={e => onChange(e.target.value as PlaygroundColor)} className={SELECT}>
        {(Object.keys(PLAYGROUND_COLORS) as PlaygroundColor[]).map(k => (
          <option key={k} value={k}>{t(PLAYGROUND_COLORS[k])}</option>
        ))}
      </StepSelect>
    </label>
  )
}

export function SwingFields({
  swing, onChange, onEnd,
}: {
  swing: SwingParams
  onChange: (swing: SwingParams, step?: string) => void
  onEnd?: () => void
}) {
  const t = useT()
  return (
    <div className="grid gap-field">
      <PatioRange
        label={t("Balanços")}
        hint={t("Quantos balanços ficam pendurados na mesma estrutura (1 a 4).")}
        min={SWING_MIN_COUNT}
        max={SWING_MAX_COUNT}
        step={1}
        value={swing.count}
        display={String(swing.count)}
        changed={swing.count !== SWING_DEFAULT_COUNT}
        onEnd={onEnd}
        onReset={() => onChange({ ...swing, count: SWING_DEFAULT_COUNT })}
        onChange={count => onChange({ ...swing, count }, "swing-count")}
      />
      <PatioRange
        label={t("Dureza")}
        hint={t("Quanto mais duro, mais devagar o balanço ganha embalo e mais tempo leva para dar um giro de 360°.")}
        min={0}
        max={100}
        step={5}
        value={swing.stiffness}
        display={`${swing.stiffness}%`}
        changed={swing.stiffness !== PLAYGROUND_STIFFNESS_DEFAULT}
        onEnd={onEnd}
        onReset={() => onChange({ ...swing, stiffness: PLAYGROUND_STIFFNESS_DEFAULT })}
        onChange={stiffness => onChange({ ...swing, stiffness }, "swing-stiffness")}
      />
      <ColorSelect value={swing.color} onChange={color => onChange({ ...swing, color })} />
    </div>
  )
}

export function SeesawFields({
  seesaw, onChange, onEnd,
}: {
  seesaw: SeesawParams
  onChange: (seesaw: SeesawParams, step?: string) => void
  onEnd?: () => void
}) {
  const t = useT()
  return (
    <div className="grid gap-field">
      <PatioRange
        label={t("Dureza")}
        hint={t("Quanto mais dura, mais resistência a gangorra oferece para inclinar e virar.")}
        min={0}
        max={100}
        step={5}
        value={seesaw.stiffness}
        display={`${seesaw.stiffness}%`}
        changed={seesaw.stiffness !== PLAYGROUND_STIFFNESS_DEFAULT}
        onEnd={onEnd}
        onReset={() => onChange({ ...seesaw, stiffness: PLAYGROUND_STIFFNESS_DEFAULT })}
        onChange={stiffness => onChange({ ...seesaw, stiffness }, "seesaw-stiffness")}
      />
      <ColorSelect value={seesaw.color} onChange={color => onChange({ ...seesaw, color })} />
    </div>
  )
}

export function SlideFields({ slide, onChange }: { slide: SlideParams; onChange: (slide: SlideParams) => void }) {
  const t = useT()
  return (
    <div className="grid gap-field">
      <ColorSelect value={slide.color} onChange={color => onChange({ ...slide, color })} />
      <label className="flex items-center justify-between gap-3">
        <span>{t("Virado para a esquerda")}</span>
        <input
          type="checkbox"
          checked={slide.flip}
          onChange={e => onChange({ ...slide, flip: e.target.checked })}
          className="h-5 w-5 accent-[var(--primary)]"
        />
      </label>
    </div>
  )
}

export function MonkeyBarsFields({ monkeybars, onChange }: { monkeybars: MonkeyBarsParams; onChange: (m: MonkeyBarsParams) => void }) {
  const t = useT()
  return (
    <div className="grid gap-field">
      <label className="grid gap-1">
        <span>{t("Formato")}</span>
        <StepSelect
          aria-label={t("Formato")}
          value={monkeybars.style}
          onChange={e => onChange({ ...monkeybars, style: e.target.value as MonkeyBarsStyle })}
          className={SELECT}
        >
          {(Object.keys(MONKEY_BARS_STYLES) as MonkeyBarsStyle[]).map(k => (
            <option key={k} value={k}>{t(MONKEY_BARS_STYLES[k])}</option>
          ))}
        </StepSelect>
      </label>
      <ColorSelect value={monkeybars.color} onChange={color => onChange({ ...monkeybars, color })} />
    </div>
  )
}

export function SwingThumb() {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 46" className="h-9 w-12">
      <line x1="12" y1="6" x2="52" y2="6" stroke="#d6453a" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="13" y1="6" x2="5" y2="43" stroke="#d6453a" strokeWidth="3" strokeLinecap="round" />
      <line x1="51" y1="6" x2="59" y2="43" stroke="#d6453a" strokeWidth="3" strokeLinecap="round" />
      <line x1="24" y1="7" x2="21" y2="30" stroke="#c5ccd4" strokeWidth="1.5" />
      <line x1="27" y1="7" x2="29" y2="30" stroke="#c5ccd4" strokeWidth="1.5" />
      <rect x="18" y="29" width="14" height="3.5" rx="1.5" fill="#c8874b" />
      <line x1="40" y1="7" x2="43" y2="28" stroke="#c5ccd4" strokeWidth="1.5" />
      <line x1="43" y1="7" x2="49" y2="27" stroke="#c5ccd4" strokeWidth="1.5" />
      <rect x="39" y="26" width="14" height="3.5" rx="1.5" transform="rotate(-14 46 28)" fill="#c8874b" />
    </svg>
  )
}

export function SeesawThumb() {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 36" className="h-8 w-12">
      <path d="M24 33 L32 18 L40 33 Z" fill="none" stroke="#d6453a" strokeWidth="3" strokeLinejoin="round" />
      <line x1="6" y1="26" x2="58" y2="12" stroke="#c8874b" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="14" y1="22" x2="13" y2="16" stroke="#c5ccd4" strokeWidth="2" strokeLinecap="round" />
      <line x1="50" y1="12" x2="49" y2="6" stroke="#c5ccd4" strokeWidth="2" strokeLinecap="round" />
      <circle cx="32" cy="19" r="3" fill="#f0b429" />
    </svg>
  )
}

export function SlideThumb() {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 42" className="h-9 w-12">
      <line x1="8" y1="38" x2="20" y2="10" stroke="#d6453a" strokeWidth="3" strokeLinecap="round" />
      <line x1="20" y1="10" x2="20" y2="38" stroke="#9d2b23" strokeWidth="2.5" />
      <line x1="28" y1="10" x2="28" y2="38" stroke="#d6453a" strokeWidth="2.5" />
      <line x1="18" y1="10" x2="29" y2="10" stroke="#f0b429" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M28 10 Q40 35 58 36" fill="none" stroke="#f0b429" strokeWidth="5" strokeLinecap="round" />
      <path d="M28 10 Q40 35 58 36" fill="none" stroke="#c5ccd4" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function MonkeyBarsThumb() {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 42" className="h-9 w-12">
      <line x1="8" y1="8" x2="56" y2="8" stroke="#d6453a" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="8" y1="8" x2="8" y2="38" stroke="#d6453a" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="15" y1="8" x2="15" y2="38" stroke="#d6453a" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="49" y1="8" x2="49" y2="38" stroke="#d6453a" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="56" y1="8" x2="56" y2="38" stroke="#d6453a" strokeWidth="2.8" strokeLinecap="round" />
      {[16, 24, 32].map(y => (
        <g key={y}>
          <line x1="8" y1={y} x2="15" y2={y} stroke="#f0b429" strokeWidth="2" />
          <line x1="49" y1={y} x2="56" y2={y} stroke="#f0b429" strokeWidth="2" />
        </g>
      ))}
      <line x1="20" y1="23" x2="44" y2="23" stroke="#d6453a" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}
