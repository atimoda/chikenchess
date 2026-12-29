"use client"

// The Editar panel of a Braço do violão (lib/pigchicken/fretboard.ts): the game's own rules, what helps the player, and
// what a round done and the win do.
import { useState, type ReactNode } from "react"
import { PatioDisclosure } from "@/components/ui/patio-disclosure"
import { PatioRange } from "@/components/ui/patio-range"
import { PatioSelect } from "@/components/ui/patio-select"
import { useT } from "@/lib/i18n"
import { FRETBOARD_LIMITS, boardOf, defaultFretboard, roundsOf, type FretboardLabel, type FretboardParams } from "@/lib/pigchicken/fretboard"
import { NOTE_NAMES, SCALES, type ScaleId } from "@/lib/pigchicken/music"
import type { WinEvent } from "@/lib/pigchicken/win-event"
import { WinEventFields } from "./win-event-fields"

const TONICS = Object.fromEntries(NOTE_NAMES.map((name, i) => [String(i), name]))

export function FretboardFields({ fretboard, onChange, onEnd, onTest }: {
  fretboard: FretboardParams; onChange: (fretboard: FretboardParams, step: string) => void; onEnd?: () => void; onTest?: (event: WinEvent) => void
}) {
  const t = useT(), standard = defaultFretboard(), [open, setOpen] = useState("")
  const set = (patch: Partial<FretboardParams>, step: string) => onChange({ ...fretboard, ...patch }, `fretboard-${step}`)
  const range = (key: keyof typeof FRETBOARD_LIMITS, label: string, hint?: string, o: { step?: number; max?: number; value?: number; display?: string } = {}) =>
    <PatioRange label={label} hint={hint} min={FRETBOARD_LIMITS[key][0]} max={o.max ?? FRETBOARD_LIMITS[key][1]} step={o.step} value={o.value ?? fretboard[key]} display={o.display} changed={fretboard[key] !== standard[key]}
      onEnd={onEnd} onReset={() => set({ [key]: standard[key] }, key)} onChange={v => set({ [key]: v }, key)} />
  const check = (key: "intro" | "glint" | "glintHit" | "replay", label: string, hint?: string) => <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3" title={hint}>
    <span>{label}</span>
    <input type="checkbox" checked={fretboard[key]} onChange={e => set({ [key]: e.target.checked }, key)} className="h-5 w-5 accent-[var(--primary)]" />
  </label>
  const group = (id: string, title: string, children: ReactNode) => <PatioDisclosure title={title} open={open === id} onToggle={on => setOpen(was => on ? id : was === id ? "" : was)}>
    {open === id && <div className="grid gap-field px-1 pb-2">{children}</div>}
  </PatioDisclosure>
  const seconds = (v: number) => `${v.toLocaleString(undefined, { maximumFractionDigits: 2 })} s`
  return <div className="grid min-w-0 gap-field">
    {range("rounds", t("Rodadas"), t("Quantas notas é preciso achar no braço inteiro para vencer. Cada rodada é um grau diferente do tom."), { max: boardOf(fretboard).degrees, value: roundsOf(fretboard) })}
    {range("misses", t("Erros até quebrar"), t("Quantas notas erradas o braço aguenta. Na última, ele quebra."), fretboard.misses ? {} : { display: t("Nunca") })}
    {fretboard.misses > 0 && <PatioSelect<FretboardParams["missesIn"]> label={t("Erros somam")} value={fretboard.missesIn} options={{ game: t("No jogo inteiro"), round: t("Em cada rodada") }} onChange={missesIn => set({ missesIn }, "missesIn")} />}
    {group("notes", t("Notas"), <>
      <PatioSelect label={t("Tom")} value={String(fretboard.tonic)} options={TONICS} onChange={v => set({ tonic: Number(v) }, "tonic")} />
      <PatioSelect<ScaleId> label={t("Escala")} value={fretboard.scale} options={Object.fromEntries((Object.keys(SCALES) as ScaleId[]).map(k => [k, t(SCALES[k].label)])) as Record<ScaleId, string>} onChange={scale => set({ scale }, "scale")} />
      {range("frets", t("Última casa com notas"))}
      <PatioSelect<FretboardLabel> label={t("Escrito nelas")} value={fretboard.label} options={{ degree: t("Grau"), name: t("Nome da nota"), none: t("Nada") }} onChange={label => set({ label }, "label")} />
    </>)}
    {group("help", t("Ajuda"), <>
      {check("intro", t("Apresentar as notas antes"), t("Quando alguém chega, as notas aparecem tocadas uma a uma, um bloco por vez."))}
      {fretboard.intro && range("introGap", t("Tempo entre as notas"), undefined, { step: 0.01, display: seconds(fretboard.introGap) })}
      {check("glint", t("Brilho nas notas a achar"), t("Desligado, é preciso achar as notas só de ouvido ou de cor."))}
      {fretboard.glint && check("glintHit", t("Brilho a cada acerto"), t("Cada nota certa faz o brilho correr de novo nas que ainda faltam."))}
      {range("again", t("Repetir a nota a cada"), t("Tempo sem ninguém tocar até a nota da rodada soar de novo."), { display: fretboard.again ? seconds(fretboard.again) : t("Nunca") })}
    </>)}
    <WinEventFields title={t("Ao completar uma rodada")} name="clear" value={fretboard.clear} onEnd={onEnd} onTest={onTest && (() => onTest(fretboard.clear))} onChange={(clear, step) => set({ clear }, step)}>
      {check("replay", t("Tocar as notas em sequência"), t("As notas achadas tocam uma a uma, da mais grave à mais aguda, antes da próxima rodada."))}
      {fretboard.replay && range("replayGap", t("Tempo entre as notas"), undefined, { step: 0.01, display: seconds(fretboard.replayGap) })}
    </WinEventFields>
    <WinEventFields title={t("Ao vencer")} name="win" value={fretboard.win} onEnd={onEnd} onTest={onTest && (() => onTest(fretboard.win))} onChange={(win, step) => set({ win }, step)} />
  </div>
}
