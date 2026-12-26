"use client"

import dynamic from "next/dynamic"
import { Fragment, useMemo, useRef, useState } from "react"
import { RevertToDefaultButton } from "@/components/admin/save-to-game-button"
import { PatioRange } from "@/components/ui/patio-range"
import { babyArt } from "@/lib/chicken/baby"
import { variantClass } from "@/lib/chicken/beast-art"
import { FRAME_LABEL, frameFor, withFrame, type FrameClass, type FramePose } from "@/lib/chicken/body-frame"
import type { ChickenConfig } from "@/lib/chicken/config"
import { ENEMY_VISUALS, type EnemyVisuals } from "@/lib/chicken/enemy-visuals"
import { GEAR_KIND_LABEL, HEAD_GEAR, type GearKind, type HeadGearSettings } from "@/lib/chicken/head-gear"
import { HUMAN_GAIT_LABEL, humanIdle, humanSolve, humanSpec, type HumanGaitId } from "@/lib/chicken/humanoid"
import { LOOK_ART, type ChickenArtSet, type ChickenLook } from "@/lib/chicken/look-art"
import { LOOK_UP_LIMIT, lookUpPivot, type LookUp } from "@/lib/chicken/look-up"
import { MOVE_IDS, MOVEMENT_SPECIES, type BodyMove } from "@/lib/chicken/movement-editor"
import { speciesParams } from "@/lib/chicken/species"
import { msg, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { FrameControls, PosePreview } from "./frame-editor"
import { HUMANOID_VIEW, HumanoidControls, HumanoidPreview } from "./humanoid-editor"
import { MovementControls, MovementPicker, MovementPreview, movementChanged } from "./movement-editor"
import { RigPreview } from "./rig-preview"

const GearPreview = dynamic(() => import("./gear-preview"), { ssr: false })
const EnemyPreview = dynamic(() => import("./enemy-preview"), { ssr: false })

export type BodyEdit = {
  value: ChickenConfig; saved: ChickenConfig; dirty: boolean; saving: boolean; note: string | null
  update: (fn: (c: ChickenConfig) => void, key: string) => void
  onRevert: () => void; onSave: () => void
}

const CLASSES: FrameClass[] = ["hum", "pig", "chi", "ken", "baby"]
const BREED = { hum: "humano-mulher", pig: "porco-rosa", chi: "caipira", ken: "raposa-vermelha" }
const CLASS = { humano: "hum", porco: "pig", galinha: "chi", raposa: "ken" }
const TABS = [
  ["skel", msg("Esqueleto")], ["moves", msg("Movimentos")], ["faces", msg("Expressões")], ["frames", msg("Hit-area")],
] as const
const GAITS = Object.keys(HUMAN_GAIT_LABEL) as HumanGaitId[]
const different = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b)
const seg = (on: boolean, changed: boolean) => cn("h-8 flex-1 whitespace-nowrap rounded-md px-1 text-[11px] font-semibold @md:px-2 @md:text-xs text-[#93a79a] hover:text-white disabled:opacity-35",
  on && "bg-[#22302a] text-white shadow-[inset_0_0_0_1px_rgba(31,211,154,0.6)]", changed && "text-amber-300")

function LookUpPreview({ cls, look, art, config, onChange }: {
  cls: FrameClass; look: ChickenLook; art: ChickenArtSet | null; config: ChickenConfig; onChange: (v: LookUp) => void
}) {
  const t = useT()
  const current = config.lookUp[cls]
  const person = art ? humanSpec(art) : LOOK_ART.person(look)
  const neck = person ? humanSolve(config.humanoid.skel[person.skel], humanIdle(person, 0)).neck : undefined
  const [x, y] = lookUpPivot(cls, current, neck)
  const species = cls === "hum" ? "human" : MOVEMENT_SPECIES[cls]
  const shift = person ? 0 : speciesParams(species, config.params, config.classes).legBend - 2
  const drag = useRef<{ start: DOMPoint; value: LookUp } | null>(null)
  const at = (e: React.PointerEvent<SVGGElement>) => new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.ownerSVGElement!.getScreenCTM()!.inverse())
  const move = (e: React.PointerEvent<SVGGElement>) => {
    const d = drag.current
    if (!d) return
    const p = at(e)
    const limit = (n: number) => Math.round(Math.max(-LOOK_UP_LIMIT, Math.min(LOOK_UP_LIMIT, n)))
    onChange({ ...d.value, x: limit(d.value.x + p.x - d.start.x), y: limit(d.value.y - p.y + d.start.y) })
  }
  const end = () => { drag.current = null }
  return <RigPreview look={look} art={art} state="lookUp" width={232} height={280}>
    {zoom => <svg className="absolute inset-0 h-full w-full touch-none overflow-visible">
      <g transform={`translate(${x} ${y + shift}) scale(${1 / zoom})`} className="cursor-move"
        onPointerDown={e => {
          e.preventDefault(); e.stopPropagation()
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { start: at(e), value: current }
        }} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
        <title>{t("Eixo de giro da cabeça")}</title>
        <circle r={14} fill="transparent" />
        <circle r={7} stroke="#081814" strokeWidth={2} fill="#4cc9f0" />
        <circle r={2} fill="#081814" />
      </g>
    </svg>}
  </RigPreview>
}

function EnemyControls({ edit }: { edit: BodyEdit }) {
  const t = useT()
  const slider = (key: keyof EnemyVisuals) => {
    const { label, max } = ENEMY_VISUALS[key]
    const value = edit.value.enemyVisuals[key], saved = edit.saved.enemyVisuals[key]
    const change = (n: number) => edit.update(c => { c.enemyVisuals[key] = n }, "enemyVisuals:" + key)
    const display = key === "spray" || key === "feathers" || key === "pool" ? value + "%"
      : value === 0 ? (key === "debrisSeconds" ? t("Ao parar") : t("Ao cair"))
      : value < 60 ? value + " s" : Math.floor(value / 60) + " min" + (value % 60 ? " " + value % 60 + " s" : "")
    return <PatioRange label={t(label)} min={0} max={max} value={value} display={display}
      changed={value !== saved} onChange={change} onReset={() => change(saved)} />
  }
  return <div className="grid gap-1.5 px-4 py-3.5">
    <h3 className="text-xs font-semibold text-[#93a79a]">{t("Aliens")}</h3>
    {slider("debrisSeconds")}
    <h3 className="mt-2 text-xs font-semibold text-[#93a79a]">{t("Zumbis")}</h3>
    {slider("bodySeconds")}
    <h3 className="mt-2 text-xs font-semibold text-[#93a79a]">{t("Dano")}</h3>
    {slider("feathers")}
    {slider("spray")}
    {slider("pool")}
  </div>
}

const seconds = (n: number) => n < 60 ? n + " s" : Math.floor(n / 60) + " min" + (n % 60 ? " " + n % 60 + " s" : "")
// what the hats, helmets and glasses do in a headshot (lib/chicken/head-gear.ts)
function GearControls({ edit }: { edit: BodyEdit }) {
  const t = useT()
  const now = edit.value.headGear, saved = edit.saved.headGear
  const change = (key: keyof HeadGearSettings, n: number) => edit.update(c => { c.headGear[key] = n }, "headGear:" + key)
  const slider = (key: keyof HeadGearSettings) => {
    const { label, max } = HEAD_GEAR[key], value = now[key]
    const display = key.endsWith("Hits") ? (value ? String(value) : t("0 (não cai)")) : key.endsWith("Shield") ? value + "%" : key === "backSeconds" && !value ? t("Só ao trocar") : seconds(value)
    return <PatioRange key={key} label={t(label)} min={0} max={max} step={key.endsWith("Shield") ? 5 : 1} value={value} display={display}
      changed={value !== saved[key]} onChange={n => change(key, n)} onReset={() => change(key, saved[key])} />
  }
  return <div className="grid gap-1.5 px-4 py-3.5">
    {(["helmet", "hat", "glasses"] as GearKind[]).map((kind, i) => <Fragment key={kind}>
      <h3 className={(i ? "mt-2 " : "") + "text-xs font-semibold text-[#93a79a]"}>{t(GEAR_KIND_LABEL[kind])}</h3>
      {slider(`${kind}Hits`)}
      {now[`${kind}Hits`] > 0 && slider(`${kind}Shield`)}
    </Fragment>)}
    <h3 className="mt-2 text-xs font-semibold text-[#93a79a]">{t("Depois de cair")}</h3>
    {slider("groundSeconds")}
    {slider("backSeconds")}
    <label className="flex items-center justify-between gap-3 text-xs">
      <span className={now.flyWith !== saved.flyWith ? "text-[#ffd166]" : undefined}>{t(HEAD_GEAR.flyWith.label)}</span>
      <input type="checkbox" checked={!!now.flyWith} onChange={e => change("flyWith", e.target.checked ? 1 : 0)} className="h-4 w-4 accent-[#ffd166]" />
    </label>
  </div>
}

export function BodyEditor({ edit, look, skin }: { edit: BodyEdit; look: ChickenLook; skin: string }) {
  const t = useT()
  const [cls, setCls] = useState<FrameClass>("hum")
  // what is not a class's body: the enemies' effects, the headwear
  const [extra, setExtra] = useState<"enemies" | "gear" | null>(null)
  const [view, setView] = useState(HUMANOID_VIEW)
  const [pose, setPose] = useState<FramePose>("stand")
  const [up, setUp] = useState(false)
  const [move, setMove] = useState<BodyMove>("walk")
  const human = cls === "hum", frames = view.tab === "frames", moving = view.tab === "moves"
  const showUp = moving && (human ? up : move === "lookUp")
  const { value, saved, update } = edit
  const h = value.humanoid, old = saved.humanoid
  const shown = useMemo(() => cls === "baby" || CLASS[variantClass(look.torso)] === cls ? look : LOOK_ART.breedLook(BREED[cls]), [look, cls])
  const art = useMemo(() => cls === "baby" ? babyArt(look, skin) : null, [look, cls, skin])
  const setting = value.lookUp[cls], original = saved.lookUp[cls]
  const setUpValue = (v: LookUp) => update(c => { c.lookUp[cls] = v }, "lookUp:" + cls)
  const changeFrames = (f: ChickenConfig["frames"]) => update(c => {
    // Restoring all sliders of a previously inherited pose must restore inheritance too.
    const inherit = pose !== "stand" && !saved.frames[cls].poses?.[pose] && !different(frameFor(f, cls, pose), frameFor(f, cls, "stand"))
    c.frames = inherit ? withFrame(f, cls, pose, null) : f
  }, "frames:" + cls + ":" + pose)
  const movesChanged = (c: FrameClass) => c === "hum"
    ? different(value.lookUp.hum, saved.lookUp.hum) || different([h.gaits, h.feel.mix, h.feel.landMix], [old.gaits, old.feel.mix, old.feel.landMix])
    : MOVE_IDS.some(id => movementChanged(edit, c, id))
  const changed = {
    skel: human && different(h.skel, old.skel),
    moves: movesChanged(cls),
    faces: human && different([h.faces, h.feel.fallScare, h.feel.weakHp], [old.faces, old.feel.fallScare, old.feel.weakHp]),
    frames: different(value.frames[cls], saved.frames[cls]),
  }
  return <div className="@container flex min-h-0 flex-1 flex-col">
    <div className="flex min-h-0 flex-1 flex-col @xl:flex-row">
      <div className="relative h-[32%] shrink-0 border-b border-primary/30 @xl:h-auto @xl:w-[260px] @xl:border-b-0 @xl:border-r">
        {extra === "enemies" ? <EnemyPreview settings={value.enemyVisuals} look={look} /> : extra === "gear" ? <GearPreview settings={value.headGear} /> : frames ? <PosePreview key={cls} cls={cls} pose={pose} look={shown} art={art} frames={value.frames} onChange={changeFrames} />
          : showUp ? <LookUpPreview key={cls} cls={cls} look={shown} art={art} config={value} onChange={setUpValue} />
          : !human ? <MovementPreview key={cls} edit={edit} cls={cls} move={move} look={shown} art={art} />
          : <HumanoidPreview look={shown} view={view} tuning={h} />}
      </div>
      <div className="@container flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div role="radiogroup" aria-label={t("Classe")} className="flex gap-1 overflow-x-auto px-2.5 pt-2">
            {CLASSES.map(c => <button key={c} type="button" role="radio" aria-checked={!extra && cls === c}
              className={seg(!extra && cls === c, different(value.frames[c], saved.frames[c]) || movesChanged(c) || (c === "hum" && different(h, old)))}
              onClick={() => {
                setExtra(null)
                if (c === cls) return
                setCls(c)
                if (!frames) {
                  setView({ ...view, tab: "moves" })
                  if (c === "hum") setUp(move === "lookUp")
                  else if (human && showUp) setMove("lookUp")
                }
              }}>{c === "hum" ? t("Humanoide") : t(FRAME_LABEL[c])}</button>)}
            <button type="button" role="radio" aria-checked={extra === "gear"} onClick={() => setExtra("gear")}
              className={seg(extra === "gear", different(value.headGear, saved.headGear))}>{t("Acessórios")}</button>
            <button type="button" role="radio" aria-checked={extra === "enemies"} onClick={() => setExtra("enemies")}
              className={seg(extra === "enemies", different(value.enemyVisuals, saved.enemyVisuals))}>{t("Inimigos")}</button>
          </div>
          {extra === "enemies" ? <EnemyControls edit={edit} /> : extra === "gear" ? <GearControls edit={edit} /> : <>
            <nav role="tablist" aria-label={t("Boneco")} className="flex gap-1 overflow-x-auto border-b border-white/10 px-1 py-2 @md:px-2.5">
              {TABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={view.tab === id} disabled={!human && (id === "skel" || id === "faces")}
                onClick={() => setView({ ...view, tab: id })} className={seg(view.tab === id, changed[id])}>{t(label)}</button>)}
            </nav>
            {moving && !human && <MovementPicker edit={edit} cls={cls} move={move} onPick={setMove} />}
            {moving && human && <div role="radiogroup" aria-label={t("Movimento")} className="grid grid-cols-2 gap-1 px-4 pt-3 @lg:grid-cols-3">
              {GAITS.map(id => <button type="button" role="radio" key={id} aria-checked={!up && view.gait === id}
                className={seg(!up && view.gait === id, different(h.gaits[id], old.gaits[id]))} onClick={() => { setView({ ...view, gait: id }); setUp(false) }}>{t(HUMAN_GAIT_LABEL[id])}</button>)}
              <button type="button" role="radio" aria-checked={showUp} onClick={() => setUp(true)} className={seg(showUp, different(setting, original))}>{t("Olhar para cima")}</button>
            </div>}
            {frames ? <FrameControls cls={cls} pose={pose} onPose={setPose} frames={value.frames} saved={saved.frames} onChange={changeFrames} />
              : showUp ? <section className="grid gap-1.5 px-4 py-3.5">
                <PatioRange label={t("Ângulo")} min={0} max={LOOK_UP_LIMIT} value={setting.angle} display={setting.angle + "°"}
                  changed={setting.angle !== original.angle} onChange={angle => setUpValue({ ...setting, angle })} onReset={() => setUpValue({ ...setting, angle: original.angle })} />
                <div className="grid gap-1.5 @md:grid-cols-2">
                  {(["x", "y"] as const).map(k => <PatioRange key={k} label={t("Eixo") + " " + k.toUpperCase()} min={-LOOK_UP_LIMIT} max={LOOK_UP_LIMIT} value={setting[k]}
                    changed={setting[k] !== original[k]} onChange={n => setUpValue({ ...setting, [k]: n })} onReset={() => setUpValue({ ...setting, [k]: original[k] })} />)}
                </div>
              </section>
              : !human ? <MovementControls edit={edit} cls={cls} move={move} />
              : <HumanoidControls edit={{ value: h, saved: old, onChange: n => update(c => { c.humanoid = n }, "humanoid") }} view={view} onView={setView} look={shown} />}
          </>}
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-white/10 px-2 py-2.5 @md:px-4 @max-md:[&>button]:px-2">
          {edit.note && <span role="status" className="min-w-0 flex-1 text-[11px] text-[#8a9a8a]">{edit.note}</span>}
          <RevertToDefaultButton onRevert={edit.onRevert} disabled={!edit.dirty || edit.saving} />
          <button type="button" disabled={!edit.dirty || edit.saving} onClick={edit.onSave} className="h-8 rounded border border-primary/60 bg-primary/10 px-3 hover:bg-primary/25 disabled:opacity-50">{edit.saving ? t("Salvando…") : t("Salvar no game")}</button>
        </footer>
      </div>
    </div>
  </div>
}
