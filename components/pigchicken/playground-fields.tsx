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
import {
  STARFLYER_DEFAULTS, STARFLYER_MODES, STARFLYER_RANGES, STARFLYER_THEMES,
  type StarFlyerMode, type StarFlyerNumber, type StarFlyerParams, type StarFlyerTheme,
} from "@/lib/pigchicken/starflyer"
import {
  FERRIS_DEFAULTS, FERRIS_MODES, FERRIS_RANGES, FERRIS_THEMES,
  type FerrisMode, type FerrisNumber, type FerrisParams, type FerrisTheme,
} from "@/lib/pigchicken/ferriswheel"
import {
  COASTER_DEFAULTS, COASTER_LOOP_SHAPES, COASTER_MIN, COASTER_MODES, COASTER_PRESETS, COASTER_RANGES,
  COASTER_SEG_COLORS, COASTER_SEG_KINDS, COASTER_STYLES, coasterPreset, coasterWorldNodes, fitCoaster,
  reshapeCoasterLoops, stampCoasterPiece,
  type CoasterLoopShape, type CoasterMode, type CoasterNumber, type CoasterParams, type CoasterPieceId,
  type CoasterPresetId, type CoasterSegKind, type CoasterStyle,
} from "@/lib/pigchicken/rollercoaster"
import type { Box } from "@/lib/pigchicken/playground"
import { msg, useT } from "@/lib/i18n"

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

export function StarFlyerFields({
  flyer, onChange, onEnd,
}: {
  flyer: StarFlyerParams
  onChange: (flyer: StarFlyerParams, step?: string) => void
  onEnd?: () => void
}) {
  const t = useT()
  const range = (k: StarFlyerNumber, label: string, hint: string, fmt: (v: number) => string) => {
    const r = STARFLYER_RANGES[k], v = flyer[k]
    return (
      <PatioRange
        key={k}
        label={label}
        hint={hint}
        min={r.min}
        max={r.max}
        step={r.step}
        value={v}
        display={fmt(v)}
        changed={v !== STARFLYER_DEFAULTS[k]}
        onEnd={onEnd}
        onReset={() => onChange({ ...flyer, [k]: STARFLYER_DEFAULTS[k] })}
        onChange={x => onChange({ ...flyer, [k]: x }, `starflyer-${k}`)}
      />
    )
  }
  return (
    <div className="grid gap-field">
      <label className="grid gap-1">
        <span>{t("Modo")}</span>
        <StepSelect
          aria-label={t("Modo")}
          value={flyer.mode}
          onChange={e => onChange({ ...flyer, mode: e.target.value as StarFlyerMode })}
          className={SELECT}
        >
          {(Object.keys(STARFLYER_MODES) as StarFlyerMode[]).map(k => (
            <option key={k} value={k}>{t(STARFLYER_MODES[k])}</option>
          ))}
        </StepSelect>
      </label>
      <label className="grid gap-1">
        <span>{t("Tema")}</span>
        <StepSelect
          aria-label={t("Tema")}
          value={flyer.theme}
          onChange={e => onChange({ ...flyer, theme: e.target.value as StarFlyerTheme })}
          className={SELECT}
        >
          {(Object.keys(STARFLYER_THEMES) as StarFlyerTheme[]).map(k => (
            <option key={k} value={k}>{t(STARFLYER_THEMES[k])}</option>
          ))}
        </StepSelect>
      </label>
      {range("pairs", t("Cadeiras duplas"), t("Quantidade de balanços duplos ao redor da coroa (2 lugares cada)."), v => `${v} (${v * 2})`)}
      {range("chainLength", t("Altura das cordas"), t("Comprimento das correntes que suspendem as cadeiras a partir da coroa."), v => `${v} px`)}
      {range("spinSpeed", t("Velocidade do giro"), t("Velocidade angular do passeio (no Manual, Shift acelera 1,65×)."), v => `${v} °/s`)}
      {range("climbSpeed", t("Velocidade de subida"), t("Rapidez com que a coroa sobe e desce pela torre."), v => `${v} px/s`)}
      {flyer.mode === "auto" && range("boardDelay", t("Espera de embarque"), t("Segundos aguardando mais jogadores após o primeiro sentar."), v => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s`)}
      {flyer.mode !== "manual" && range("topTime", t("Tempo no topo"), t("Quanto tempo a coroa gira no alto antes de descer."), v => `${v} s`)}
      {flyer.mode !== "manual" && range("riderInfluence", t("Influência dos passageiros"), t("Percentual de boost/freio que cada passageiro exerce no giro segurando esquerda/direita ou Shift."), v => `${v}%`)}
      {flyer.mode === "manual" && range("manualResponse", t("Resposta manual"), t("Quão rápida ou brusca é a aceleração, frenagem e inversão de sentido no modo Manual."), v => `${v}%`)}
      <label className="flex items-center justify-between gap-3">
        <span>{t("Inverter lado do boneco nas viradas")}</span>
        <input
          type="checkbox"
          checked={flyer.flipOnTurn}
          onChange={e => onChange({ ...flyer, flipOnTurn: e.target.checked })}
          className="h-5 w-5 accent-[var(--primary)]"
        />
      </label>
      <div className="mt-1 border-t border-white/10 pt-2 text-[11px] font-medium uppercase tracking-wider text-white/55">
        {t("Câmera no brinquedo")}
      </div>
      {range("cameraZoomOut", t("Zoom-out na altura"), t("Quanto a câmera afasta suavemente conforme a coroa sobe."), v => `${v}%`)}
      {range("cameraFollowChair", t("Acompanhar a cadeira"), t("0% mantém a câmera centrada na torre; 100% acompanha todo o giro lateral."), v => `${v}%`)}
      {range("cameraLookDown", t("Vista panorâmica"), t("Desloca a câmera para baixo no topo para mostrar mais do Pátio lá embaixo."), v => `${v} px`)}
      {range("cameraSmooth", t("Suavidade da câmera"), t("Tempo de transição do efeito de câmera ao subir, descer ou sair."), v => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s`)}
    </div>
  )
}

export function StarFlyerThumb() {
  return (
    <svg aria-hidden="true" viewBox="0 0 44 52" className="h-10 w-10">
      <circle cx="22" cy="5.5" r="3" fill="#fff0a6" />
      <polygon points="19.5,10 24.5,10 26.5,46 17.5,46" fill="#f3efe6" stroke="#a9a295" strokeWidth="1" />
      <polygon points="10,19 34,19 25,13 19,13" fill="#a81c28" stroke="#f2c14e" strokeWidth="1" />
      <line x1="12" y1="19" x2="4" y2="31" stroke="#d5dde6" strokeWidth="1.2" />
      <line x1="16" y1="19" x2="12" y2="33" stroke="#d5dde6" strokeWidth="1.2" />
      <line x1="28" y1="19" x2="32" y2="33" stroke="#d5dde6" strokeWidth="1.2" />
      <line x1="32" y1="19" x2="40" y2="31" stroke="#d5dde6" strokeWidth="1.2" />
      <rect x="2" y="30" width="5" height="3" rx="1" fill="#b92230" />
      <rect x="10" y="32" width="5" height="3" rx="1" fill="#b92230" />
      <rect x="29" y="32" width="5" height="3" rx="1" fill="#b92230" />
      <rect x="37" y="30" width="5" height="3" rx="1" fill="#b92230" />
      <rect x="10" y="45" width="24" height="5" rx="1" fill="#a81c28" stroke="#f2c14e" strokeWidth="1" />
    </svg>
  )
}

export function FerrisFields({
  ferris, onChange, onEnd,
}: {
  ferris: FerrisParams
  onChange: (ferris: FerrisParams, step?: string) => void
  onEnd?: () => void
}) {
  const t = useT()
  const range = (k: FerrisNumber, label: string, hint: string, fmt: (v: number) => string) => {
    const r = FERRIS_RANGES[k], v = ferris[k]
    return (
      <PatioRange
        key={k}
        label={label}
        hint={hint}
        min={r.min}
        max={r.max}
        step={r.step}
        value={v}
        display={fmt(v)}
        changed={v !== FERRIS_DEFAULTS[k]}
        onEnd={onEnd}
        onReset={() => onChange({ ...ferris, [k]: FERRIS_DEFAULTS[k] })}
        onChange={x => onChange({ ...ferris, [k]: x }, `ferris-${k}`)}
      />
    )
  }
  return (
    <div className="grid gap-field">
      <label className="grid gap-1">
        <span>{t("Modo")}</span>
        <StepSelect
          aria-label={t("Modo")}
          value={ferris.mode}
          onChange={e => onChange({ ...ferris, mode: e.target.value as FerrisMode })}
          className={SELECT}
        >
          {(Object.keys(FERRIS_MODES) as FerrisMode[]).map(k => (
            <option key={k} value={k}>{t(FERRIS_MODES[k])}</option>
          ))}
        </StepSelect>
      </label>
      <label className="grid gap-1">
        <span>{t("Tema")}</span>
        <StepSelect
          aria-label={t("Tema")}
          value={ferris.theme}
          onChange={e => onChange({ ...ferris, theme: e.target.value as FerrisTheme })}
          className={SELECT}
        >
          {(Object.keys(FERRIS_THEMES) as FerrisTheme[]).map(k => (
            <option key={k} value={k}>{t(FERRIS_THEMES[k])}</option>
          ))}
        </StepSelect>
      </label>
      {range("cabins", t("Cabines duplas"), t("Quantidade de cabines suspensas ao redor da roda (2 lugares cada)."), v => `${v} (${v * 2})`)}
      {range("spinSpeed", t("Velocidade do giro"), t("Velocidade angular da roda (no Manual, Shift acelera 2×)."), v => `${v} °/s`)}
      {ferris.mode === "auto" && range("turns", t("Voltas por ciclo"), t("Quantas voltas completas a roda dá antes de estacionar na base."), v => `${v}`)}
      {ferris.mode === "auto" && range("boardDelay", t("Espera de embarque"), t("Segundos aguardando mais jogadores após o primeiro sentar."), v => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s`)}
      {ferris.mode !== "manual" && range("riderInfluence", t("Influência dos passageiros"), t("Percentual de aceleração/freio que cada passageiro exerce no giro."), v => `${v}%`)}
      {ferris.mode === "manual" && range("manualResponse", t("Resposta manual"), t("Quão rápida ou brusca é a aceleração, frenagem e inversão de sentido no modo Manual."), v => `${v}%`)}
      {range("cabinSwing", t("Balanço das cabines"), t("Quanto as cabines penduram e balançam com o movimento da roda e dos passageiros."), v => `${v}%`)}
      <label className="flex items-center justify-between gap-3">
        <span>{t("Inverter lado do boneco nas viradas")}</span>
        <input
          type="checkbox"
          checked={ferris.flipOnTurn}
          onChange={e => onChange({ ...ferris, flipOnTurn: e.target.checked })}
          className="h-5 w-5 accent-[var(--primary)]"
        />
      </label>
      <div className="mt-1 border-t border-white/10 pt-2 text-[11px] font-medium uppercase tracking-wider text-white/55">
        {t("Câmera no brinquedo")}
      </div>
      {range("cameraZoomOut", t("Zoom-out na altura"), t("Quanto a câmera afasta suavemente conforme a cabine sobe ao topo."), v => `${v}%`)}
      {range("cameraFollowCabin", t("Acompanhar a cabine"), t("0% mantém a câmera centrada na roda; 100% acompanha todo o movimento lateral."), v => `${v}%`)}
      {range("cameraLookDown", t("Vista panorâmica"), t("Desloca a câmera para baixo no topo para mostrar mais do Pátio lá embaixo."), v => `${v} px`)}
      {range("cameraSmooth", t("Suavidade da câmera"), t("Tempo de transição do efeito de câmera ao subir, descer ou sair."), v => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s`)}
    </div>
  )
}

export function FerrisThumb() {
  const spokes = 8
  const cx = 24, cy = 22, r = 16
  return (
    <svg aria-hidden="true" viewBox="0 0 48 52" className="h-10 w-10">
      <line x1={cx} y1={cy} x2={10} y2={48} stroke="#f3efe6" strokeWidth="2.4" strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={38} y2={48} stroke="#f3efe6" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f3efe6" strokeWidth="2" />
      <circle cx={cx} cy={cy} r={r * 0.78} fill="none" stroke="#f2c14e" strokeWidth="0.9" />
      {Array.from({ length: spokes }, (_, i) => {
        const a = (i / spokes) * Math.PI * 2
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r
        return (
          <g key={i}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="#d8d2c6" strokeWidth="1" />
            <rect x={x - 2.3} y={y + 0.5} width="4.6" height="3.6" rx="1" fill={i % 2 === 0 ? "#b92230" : "#1f6a4a"} stroke="#f5cb5c" strokeWidth="0.6" />
          </g>
        )
      })}
      <circle cx={cx} cy={cy} r="3.2" fill="#a81c28" stroke="#f2c14e" strokeWidth="1" />
      <rect x="13" y="45" width="22" height="4.5" rx="1" fill="#a81c28" stroke="#f2c14e" strokeWidth="0.9" />
    </svg>
  )
}

const COASTER_PIECE_BUTTONS: readonly { id: CoasterPieceId; label: string }[] = [
  { id: "lift", label: msg("+ Subida") },
  { id: "drop", label: msg("+ Queda") },
  { id: "hill", label: msg("+ Morro") },
  { id: "loop", label: msg("+ Looping 360°") },
  { id: "boost", label: msg("+ Acelerador") },
  { id: "brake", label: msg("+ Freio") },
]

export function CoasterFields({
  box,
  coaster,
  selectedNode,
  onSelectNode,
  onChange,
  onRefit,
  onEnd,
}: {
  box: Box
  coaster: CoasterParams
  selectedNode: number
  onSelectNode: (index: number) => void
  onChange: (coaster: CoasterParams, step?: string) => void
  onRefit: (nextBox: Box, coaster: CoasterParams) => void
  onEnd?: () => void
}) {
  const t = useT()
  const activeIdx = Math.max(0, Math.min(coaster.nodes.length - 1, selectedNode))
  const activeNode = coaster.nodes[activeIdx]

  const range = (k: CoasterNumber, label: string, hint: string, fmt: (v: number) => string) => {
    const r = COASTER_RANGES[k], v = coaster[k]
    return (
      <PatioRange
        key={k}
        label={label}
        hint={hint}
        min={r.min}
        max={r.max}
        step={r.step}
        value={v}
        display={fmt(v)}
        changed={v !== COASTER_DEFAULTS[k]}
        onEnd={onEnd}
        onReset={() => onChange({ ...coaster, [k]: COASTER_DEFAULTS[k] })}
        onChange={x => onChange({ ...coaster, [k]: x }, `coaster-${k}`)}
      />
    )
  }

  const applyPreset = (id: CoasterPresetId) => {
    const pre = coasterPreset(id, coaster.loopShape)
    const botY = box.y + box.h
    const cx = box.x + box.w / 2
    onRefit(
      { x: Math.round(cx - pre.w / 2), y: Math.round(botY - pre.h), w: pre.w, h: pre.h },
      { ...coaster, closed: pre.params.closed, nodes: pre.params.nodes },
    )
    onSelectNode(pre.params.nodes.length - 1)
  }

  const stamp = (piece: CoasterPieceId) => {
    const world = coasterWorldNodes(box, coaster.nodes)
    const res = stampCoasterPiece(world, activeIdx, piece, coaster.loopShape)
    if (!res) return
    const fit = fitCoaster(res.nodes, COASTER_MIN.w, COASTER_MIN.h)
    onRefit({ x: fit.x, y: fit.y, w: fit.w, h: fit.h }, { ...coaster, nodes: fit.nodes })
    onSelectNode(res.focusIndex)
  }

  const setLoopShape = (loopShape: CoasterLoopShape) => {
    const world = coasterWorldNodes(box, coaster.nodes)
    const morphed = reshapeCoasterLoops(world, loopShape)
    const fit = fitCoaster(morphed, COASTER_MIN.w, COASTER_MIN.h)
    onRefit({ x: fit.x, y: fit.y, w: fit.w, h: fit.h }, { ...coaster, loopShape, nodes: fit.nodes })
  }

  const setSeg = (seg: CoasterSegKind) => {
    const next = coaster.nodes.map((n, i) => (i === activeIdx ? { ...n, seg } : n))
    onChange({ ...coaster, nodes: next })
  }

  return (
    <div className="grid gap-field">
      <label className="grid gap-1">
        <span>{t("Estilo")}</span>
        <StepSelect
          aria-label={t("Estilo")}
          value={coaster.style}
          onChange={e => onChange({ ...coaster, style: e.target.value as CoasterStyle })}
          className={SELECT}
        >
          {(Object.keys(COASTER_STYLES) as CoasterStyle[]).map(k => (
            <option key={k} value={k}>{t(COASTER_STYLES[k])}</option>
          ))}
        </StepSelect>
      </label>
      <label className="grid gap-1">
        <span>{t("Modo")}</span>
        <StepSelect
          aria-label={t("Modo")}
          value={coaster.mode}
          onChange={e => onChange({ ...coaster, mode: e.target.value as CoasterMode })}
          className={SELECT}
        >
          {(Object.keys(COASTER_MODES) as CoasterMode[]).map(k => (
            <option key={k} value={k}>{t(COASTER_MODES[k])}</option>
          ))}
        </StepSelect>
      </label>
      <label className="flex items-center justify-between gap-3">
        <span>{t("Circuito fechado")}</span>
        <input
          type="checkbox"
          checked={coaster.closed}
          onChange={e => onChange({ ...coaster, closed: e.target.checked })}
          className="h-5 w-5 accent-[var(--primary)]"
        />
      </label>

      <div className="mt-1 border-t border-white/10 pt-2 text-[11px] font-medium uppercase tracking-wider text-white/55">
        {t("Montar pista")}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {(Object.keys(COASTER_PRESETS) as CoasterPresetId[]).map(id => (
          <button
            key={id}
            type="button"
            onClick={() => applyPreset(id)}
            className="rounded-md border border-white/15 bg-white/5 px-2 py-1.5 text-[11px] text-white/85 hover:border-primary/60 hover:bg-primary/15"
          >
            {t(COASTER_PRESETS[id])}
          </button>
        ))}
      </div>
      <label className="grid gap-1">
        <span>{t("Formato do looping 360°")}</span>
        <StepSelect
          aria-label={t("Formato do looping 360°")}
          value={coaster.loopShape}
          onChange={e => setLoopShape(e.target.value as CoasterLoopShape)}
          className={SELECT}
        >
          {(Object.keys(COASTER_LOOP_SHAPES) as CoasterLoopShape[]).map(k => (
            <option key={k} value={k}>{t(COASTER_LOOP_SHAPES[k])}</option>
          ))}
        </StepSelect>
      </label>
      {activeNode && (
        <label className="grid gap-1">
          <span className="flex items-center justify-between text-xs">
            <span>{t("Trecho do nó {n}", { n: activeIdx + 1 })}</span>
            <span className="inline-block size-2.5 rounded-full" style={{ background: COASTER_SEG_COLORS[activeNode.seg] }} />
          </span>
          <StepSelect
            aria-label={t("Tipo de trecho")}
            value={activeNode.seg}
            onChange={e => setSeg(e.target.value as CoasterSegKind)}
            className={SELECT}
          >
            {(Object.keys(COASTER_SEG_KINDS) as CoasterSegKind[]).map(k => (
              <option key={k} value={k}>{t(COASTER_SEG_KINDS[k])}</option>
            ))}
          </StepSelect>
        </label>
      )}
      <div className="grid grid-cols-2 gap-1.5">
        {COASTER_PIECE_BUTTONS.map(b => (
          <button
            key={b.id}
            type="button"
            onClick={() => stamp(b.id)}
            className="rounded-md border border-white/15 bg-white/5 px-2 py-1.5 text-left text-xs text-white/90 hover:border-primary/60 hover:bg-primary/15"
          >
            {t(b.label)}
          </button>
        ))}
      </div>

      <div className="mt-1 border-t border-white/10 pt-2 text-[11px] font-medium uppercase tracking-wider text-white/55">
        {t("Trem e física")}
      </div>
      {range("cars", t("Vagões"), t("Quantas cadeirinhas enfileiradas formam o trem (1 a 6)."), v => `${v}`)}
      {range("liftSpeed", t("Velocidade da corrente"), t("Velocidade mínima nos trechos de Corrente de subida."), v => `${v} px/s`)}
      {range("boostSpeed", t("Força do acelerador"), t("Velocidade alvo nos trechos de Acelerador."), v => `${v} px/s`)}
      {range("gravity", t("Gravidade na pista"), t("Quanto o trem acelera nas descidas e perde embalo nas subidas."), v => `${v} px/s²`)}
      {coaster.mode === "auto" && range("laps", t("Voltas por ciclo"), t("Quantas voltas completas o trem dá antes de estacionar."), v => `${v}`)}
      {coaster.mode === "auto" && range("boardDelay", t("Espera de embarque"), t("Segundos aguardando mais jogadores após o primeiro sentar."), v => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s`)}
      {coaster.mode !== "manual" && range("riderInfluence", t("Influência dos passageiros"), t("Percentual de impulso/freio que cada passageiro exerce no percurso."), v => `${v}%`)}
      {coaster.mode === "manual" && range("manualResponse", t("Resposta manual"), t("Quão rápida ou brusca é a aceleração, frenagem e ré no modo Manual."), v => `${v}%`)}

      <div className="mt-1 border-t border-white/10 pt-2 text-[11px] font-medium uppercase tracking-wider text-white/55">
        {t("Câmera no brinquedo")}
      </div>
      {range("cameraZoomOut", t("Zoom-out na altura"), t("Quanto a câmera afasta suavemente na velocidade e nas subidas."), v => `${v}%`)}
      {range("cameraFollowCar", t("Acompanhar o vagão"), t("0% mantém a câmera centrada na pista; 100% acompanha todo o percurso."), v => `${v}%`)}
      {range("cameraLookAhead", t("Olhar à frente"), t("Antecipa a câmera na direção do movimento para enxergar as próximas curvas."), v => `${v} px`)}
      {range("cameraSmooth", t("Suavidade da câmera"), t("Tempo de transição do efeito de câmera durante o passeio e ao sair."), v => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s`)}
    </div>
  )
}

export function CoasterThumb() {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 44" className="h-9 w-12">
      <line x1="12" y1="32" x2="12" y2="41" stroke="#c68b53" strokeWidth="2" />
      <line x1="26" y1="12" x2="26" y2="41" stroke="#c68b53" strokeWidth="2" />
      <line x1="42" y1="30" x2="42" y2="41" stroke="#c68b53" strokeWidth="2" />
      <line x1="54" y1="22" x2="54" y2="41" stroke="#c68b53" strokeWidth="2" />
      <path d="M4 34 Q14 34 22 14 Q27 6 33 18 Q39 33 48 26 Q54 18 60 32" fill="none" stroke="#8d99ae" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M4 34 Q14 34 22 14 Q27 6 33 18 Q39 33 48 26 Q54 18 60 32" fill="none" stroke="#edf2f4" strokeWidth="1.2" strokeLinecap="round" />
      <rect x="20" y="7" width="8" height="4.5" rx="1.5" transform="rotate(-12 24 9)" fill="#c92a2a" stroke="#f8e6b8" strokeWidth="0.7" />
      <rect x="12" y="13" width="7.5" height="4.5" rx="1.5" transform="rotate(-52 16 15)" fill="#c92a2a" stroke="#f8e6b8" strokeWidth="0.7" />
    </svg>
  )
}
