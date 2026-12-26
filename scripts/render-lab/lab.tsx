// Laboratório de desenho: the same situations of the game drawn as it is today (Canvas 2D, HTML and SVG) and in WebGL.
// Built into one page by scripts/render-lab/build.mjs. What it is for and how to read it: docs/codebase/render-lab.md.
import { useEffect, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import css from "./lab.module.css"
import { SCENES, sceneDef, type SceneId } from "./scenes"
import { Stage, type Limit, type Sample, type Tech } from "./stage"
import { Street } from "./street"

type Row = { scene: SceneId; load: number; at: Partial<Record<Tech, Sample>>; limit: Partial<Record<Tech, Limit>> }
const TECHS: { id: Tech; name: string; short: string }[] = [{ id: "today", name: "Como é hoje", short: "hoje" }, { id: "tuned", name: "Hoje, ajustado", short: "ajustado" }, { id: "game", name: "Jogo agora", short: "jogo" }, { id: "planes", name: "WebGL por camada", short: "por camada" }, { id: "back", name: "Fundo em WebGL", short: "fundo" }, { id: "webgl", name: "WebGL", short: "WebGL" }]
const techsOf = (id: SceneId) => TECHS.filter(t => (t.id !== "planes" || id === "rain") && (t.id !== "back" || id === "street" || id === "zoom") && (t.id !== "tuned" || sceneDef(id).tuned) && (t.id !== "game" || !["rain", "street", "zoom", "dolls"].includes(id)))
const n1 = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })
const limitText = (l?: Limit) => l ? l.load ? `${l.more ? "mais de " : ""}${l.load.toLocaleString("pt-BR")}` : "não segura 60" : ""

function machine(stage: Stage) {
  const gl = stage.gl?.gl, info = gl?.getExtension("WEBGL_debug_renderer_info")
  return [`Tela ${window.innerWidth}×${window.innerHeight}, DPR ${n1(window.devicePixelRatio)}, nitidez ${n1(stage.density)}×`, gl ? `Vídeo: ${gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)}` : "Sem WebGL", navigator.userAgent]
}
const mb = (n?: number) => n ? `${Math.round(n / 1e6)} MB` : "não medido"
function report(rows: Row[], stage: Stage) {
  const side = (s?: Sample) => s ? `${n1(s.fps)} fps, 5% piores ${n1(s.slow)} ms, cálculo ${n1(s.sim)} ms, desenho ${n1(s.draw)} ms` : "não medido"
  return ["Laboratório de desenho", ...machine(stage), "", ...rows.flatMap(r => {
    const d = sceneDef(r.scene)
    return [`${d.name}${d.load ? ` (${r.load} ${d.load.unit})` : ""}`, ...techsOf(r.scene).map(t => `  ${t.name}: ${side(r.at[t.id])}${r.limit[t.id] ? `; limite a 60 fps: ${limitText(r.limit[t.id])}` : ""}`)]
  }), `Imagens do WebGL: ${Math.round((stage.gl?.textureBytes ?? 0) / 1e6)} MB. Da rua: toda ${mb(stage.weights.webgl)}, só o fundo ${mb(stage.weights.back)}`].join("\n")
}

function Lab() {
  const box = useRef<HTMLDivElement>(null), street = useRef<HTMLDivElement>(null), floor = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), halt = useRef(false)
  const [scene, setScene] = useState<SceneId>("horde"), [tech, setTech] = useState<Tech>("today"), [load, setLoad] = useState(40), [density, setDensity] = useState(1)
  const [live, setLive] = useState<Sample | null>(null), [note, setNote] = useState(""), [error, setError] = useState(""), [running, setRunning] = useState(""), [rows, setRows] = useState<Row[] | null>(null), [copied, setCopied] = useState("")
  const def = sceneDef(scene)

  useEffect(() => {
    const s = new Stage(box.current!, street.current!, floor.current!)
    stage.current = s
    Object.assign(window, { lab: s }) // (scripts/render-lab/compare.cjs)
    setDensity(s.density)
    void s.show("horde", "today", 40); s.start()
    const id = window.setInterval(() => { setLive(s.live); setNote(s.busy); setError(s.error) }, 300)
    let t = 0
    const onSize = () => { clearTimeout(t); t = window.setTimeout(() => { halt.current = true; void s.show(s.scene, s.tech, s.load) }, 250) }
    window.addEventListener("resize", onSize)
    const onHide = () => { if (document.hidden) halt.current = true }
    document.addEventListener("visibilitychange", onHide)
    return () => { clearInterval(id); clearTimeout(t); window.removeEventListener("resize", onSize); document.removeEventListener("visibilitychange", onHide); s.stop() }
  }, [])

  const go = (to: SceneId, as: Tech, n = sceneDef(to).load?.start ?? 0) => { const t = techsOf(to).some(o => o.id === as) ? as : "today"; setScene(to); setTech(t); setLoad(n); return stage.current!.show(to, t, n) }
  async function measure(list: SceneId[]) {
    const s = stage.current!, out: Row[] = [], from = { scene, tech, load }, stop = () => halt.current
    halt.current = false; setRows(null)
    let first = true
    for (const id of list) {
      const d = sceneDef(id), n = list.length === 1 && d.load ? load : d.load?.start ?? 0, row: Row = { scene: id, load: n, at: {}, limit: {} }, got: Record<Tech, Sample[]> = { today: [], tuned: [], game: [], planes: [], back: [], webgl: [] }, techs = techsOf(id)
      const where = `${d.name} (${out.length + 1} de ${list.length})`
      // there and back: what the machine heats up along the way falls on both
      for (const { id: t } of [...techs, ...[...techs].reverse()]) {
        if (stop()) break
        setRunning(where); await go(id, t, n)
        const r = await s.sample(1.8, first ? 2 : 0.8); first = false
        if (r) got[t].push(r)
      }
      for (const t of TECHS) if (got[t.id].length) { const m = (k: keyof Sample) => got[t.id].reduce((a, r) => a + r[k], 0) / got[t.id].length; row.at[t.id] = { fps: m("fps"), slow: m("slow"), sim: m("sim"), draw: m("draw") } }
      if (d.load) for (const t of techs) {
        if (stop()) break
        await go(id, t.id, d.load.min)
        row.limit[t.id] = await s.limit(d.load.min * 2, d.load.top, k => { setLoad(k); setRunning(`${where}: limite, ${k} ${d.load!.unit}`) }, stop) ?? undefined
      }
      if (stop()) break
      out.push(row)
    }
    setRunning("")
    if (out.length) setRows(out)
    if (halt.current && !out.length) setNote("Medição interrompida.")
    await go(from.scene, from.tech, from.load)
  }
  async function copy(text: string) { try { await navigator.clipboard.writeText(text); setCopied("Copiado") } catch { setCopied("Selecione o texto abaixo e copie") } }

  const text = rows && stage.current ? report(rows, stage.current) : ""
  return <div className={css.lab}>
    <div ref={floor} className={css.floor} />
    <div ref={street} hidden><Street /></div>
    <div ref={box} />
    <div className={css.panel}>
      <select aria-label="Cena" value={scene} disabled={!!running} onChange={e => void go(e.target.value as SceneId, tech)}>{SCENES.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <p>{running || note || def.note}</p>
      <div className={css.row}>{techsOf(scene).map(t => <button key={t.id} aria-pressed={tech === t.id} disabled={!!running} onClick={() => void go(scene, t.id, load)}>{t.name}</button>)}</div>
      {def.load && <label className={css.load}><span>{load.toLocaleString("pt-BR")} {def.load.unit}</span>
        <input type="range" min={def.load.min} max={def.load.max} value={Math.min(load, def.load.max)} disabled={!!running} onChange={e => { const n = Number(e.target.value); setLoad(n); stage.current!.setLoad(n) }} /></label>}
      <div className={css.live}><b>{live ? Math.round(live.fps) : "–"}</b><span>quadros/s</span>{live && <><span>cálculo {n1(live.sim)} ms</span><span>desenho {n1(live.draw)} ms</span></>}</div>
      {error && <p className={css.error}>{error}</p>}
      {running ? <button onClick={() => { halt.current = true }}>Parar</button> : <>
        <div className={css.row}>{[1, 2].map(d => <button key={d} aria-pressed={density === d} onClick={() => { setDensity(d); stage.current!.density = d; void go(scene, tech, load) }}>Nitidez {d}×</button>)}</div>
        <div className={css.row}><button onClick={() => void measure([scene])}>Medir esta cena</button><button onClick={() => void measure(SCENES.map(s => s.id))}>Medir tudo</button></div>
      </>}
    </div>
    {rows && <div className={css.sheet}>
      <h1>Resultado neste aparelho</h1>
      <p>Limite é a maior carga que ainda segura 60 quadros por segundo. Desenho é o tempo do processador por quadro; em 60 quadros cabem 16,7 ms ao todo.</p>
      <div className={css.scroll}><table>
        <thead><tr><th>Cena</th>{["Quadros/s", "Desenho", "Limite"].map(k => TECHS.map(t => <th key={k + t.id}>{k} {t.short}</th>))}</tr></thead>
        <tbody>{rows.map(r => { const d = sceneDef(r.scene); return <tr key={r.scene}>
          <td>{d.name}{d.load && <small>{r.load} {d.load.unit}</small>}</td>
          {TECHS.map(t => <td key={t.id}>{r.at[t.id] ? Math.round(r.at[t.id]!.fps) : "–"}</td>)}
          {TECHS.map(t => <td key={t.id}>{r.at[t.id] ? `${n1(r.at[t.id]!.draw)} ms` : "–"}</td>)}
          {TECHS.map(t => <td key={t.id}>{limitText(r.limit[t.id]) || "–"}</td>)}
        </tr> })}</tbody>
      </table></div>
      <button onClick={() => void copy(text)}>Copiar resultado</button><button onClick={() => { setRows(null); setCopied("") }}>Voltar às cenas</button><p role="status">{copied}</p>
      <textarea readOnly aria-label="Resultado em texto" value={text} />
    </div>}
  </div>
}
createRoot(document.getElementById("lab")!).render(<Lab />)
