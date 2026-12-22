// What waits for a horde button (Modo editor → Editar → Trancar até outro botão): another horde button or a Baú, locked
// until its mission is done: that button pressed, every creature it called gone (brought down or turned by music), or a
// number of notes rebated or cancelled since it was pressed. What was done lives in the combat, starts over when the
// Pátio opens again and, online, is everyone's (lib/pigchicken/net-world-sync.ts): each browser counts its own notes
// and the browsers only ever add to what they know, so the lists are joined.
// (drawn in components/pigchicken/draw/mission.ts, docs/mechanics/patio/button-chain.md)
import { msg } from '../i18n'

export type NeedBy = 'press' | 'win' | 'rebate' | 'cancel'
export const NEED_BY: { value: NeedBy; label: string }[] = [
  { value: 'press', label: msg('Apertar o outro botão') },
  { value: 'win', label: msg('Vencer a horda dele') },
  { value: 'rebate', label: msg('Rebater notas') },
  { value: 'cancel', label: msg('Anular notas') },
]
export const isNeedBy = (v: unknown): v is NeedBy => NEED_BY.some(o => o.value === v)
export const NEED_COUNT = { min: 1, max: 50, def: 5 }

// id: the button waited for; self: the element that waits; n: how many notes
export type ButtonNeed = { id: string; by: NeedBy; n: number; self: string }
export type Progress = { done: number; total: number }
type ChainElement = { id: string; kind: string; params: { action?: string; needs?: string; needsBy?: NeedBy; needsCount?: number } }

const calls = (b: ChainElement) => b.params.action === 'aliens' || b.params.action === 'zombies'
const buttonById = (id: string | undefined, elements: readonly ChainElement[]) => id ? elements.find(e => e.id === id && e.kind === 'button') : undefined

/** whether `el` waits, directly or down the chain, for the button `id` (or is it) */
export function waitsFor(el: ChainElement, id: string, elements: readonly ChainElement[]): boolean {
  const seen = new Set<string>()
  for (let b: ChainElement | undefined = el; b && !seen.has(b.id); b = buttonById(b.params.needs, elements)) {
    if (b.id === id) return true
    seen.add(b.id)
  }
  return false
}

/** what the element waits for; none when the button is gone, or waits for this one (nothing could ever free them) */
export function buttonNeed(el: ChainElement, elements: readonly ChainElement[]): ButtonNeed | undefined {
  const other = buttonById(el.params.needs, elements)
  if (!other || waitsFor(other, el.id, elements)) return undefined
  const by = el.params.needsBy ?? 'press'
  // a button that calls nobody has nothing to beat
  return { id: other.id, by: by === 'win' && !calls(other) ? 'press' : by, n: el.params.needsCount ?? NEED_COUNT.def, self: el.id }
}

// p: pressed; w: beaten; a: the hordes in the world, brought down and called; c: notes, by who waits and browser
export type ChainMsg = { p: string[]; w: string[]; a?: Record<string, [number, number]>; c?: Record<string, Record<string, number>> }
const CHAIN_MAX = 400, BROWSERS_MAX = 32
const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 80
const ids = (v: unknown) => Array.isArray(v) ? v.filter(isId).slice(0, CHAIN_MAX) : []
const entries = (v: unknown) => v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v).filter(([k]) => isId(k)).slice(0, CHAIN_MAX) : []
const count = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(9999, Math.floor(v))) : 0
const newBrowser = () => Math.random().toString(36).slice(2, 8) || 'me'

export function createButtonChain() {
  const pressed = new Set<string>(), beaten = new Set<string>()
  // the hordes still in the world, by their button: how many it called and how many are left; far: the ones another
  // browser runs, as it tells them
  const waves = new Map<string, { total: number; left: number }>(), far = new Map<string, [number, number]>()
  const notes = new Map<string, Map<string, number>>()
  let version = 0, me = newBrowser()
  const add = (set: Set<string>, id: string) => { if (set.has(id) || set.size >= CHAIN_MAX) return false; set.add(id); version++; return true }
  const tally = (self: string, who: string, n: number) => {
    let by = notes.get(self)
    if (!by) { if (notes.size >= CHAIN_MAX) return; notes.set(self, by = new Map()) }
    if (n <= (by.get(who) ?? 0) || (!by.has(who) && by.size >= BROWSERS_MAX)) return
    by.set(who, n); version++
  }
  const played = (self: string) => { let n = 0; notes.get(self)?.forEach(v => { n += v }); return n }
  const progress = (need: ButtonNeed): Progress => {
    if (need.by === 'press') return { done: pressed.has(need.id) ? 1 : 0, total: 1 }
    if (need.by !== 'win') return { done: Math.min(need.n, played(need.self)), total: need.n }
    const w = waves.get(need.id), f = far.get(need.id), total = w?.total ?? f?.[1] ?? 1
    return { done: beaten.has(need.id) ? total : w ? w.total - w.left : f?.[0] ?? 0, total }
  }
  const done = (need: ButtonNeed) => {
    if (need.by === 'win') return beaten.has(need.id)
    const p = progress(need)
    return p.done >= p.total
  }
  return {
    /** grows with every new thing done: what the online sync sends when it changes */
    get version() { return version },
    press(id: string) { add(pressed, id) },
    /** `n` creatures of this button came into the world */
    wave(id: string, n: number) {
      const w = waves.get(id)
      if (w) { w.total += n; w.left += n } else waves.set(id, { total: n, left: n })
      far.delete(id); version++
    },
    /** once a step, how many of each called horde are alive: with nobody left it was beaten */
    step(alive: (id: string) => number) {
      for (const [id, w] of waves) {
        const left = Math.min(w.left, alive(id))
        if (left !== w.left) { w.left = left; version++ }
        if (!left) { far.set(id, [w.total, w.total]); waves.delete(id); add(beaten, id) }
      }
    },
    /** the creatures were taken away, not beaten */
    dropWaves() { if (waves.size) version++; waves.clear(); far.clear() },
    get waiting() { return waves.size > 0 },
    /** a note was rebated or cancelled here: it counts for `need` once the button it waits for was pressed */
    note(need: ButtonNeed, by: NeedBy) {
      if (need.by !== by || !pressed.has(need.id) || done(need)) return false
      tally(need.self, me, (notes.get(need.self)?.get(me) ?? 0) + 1)
      return true
    },
    /** whether its mission has begun: the button it waits for was pressed */
    begun: (need: ButtonNeed) => pressed.has(need.id),
    progress, done,
    export: (): ChainMsg => ({
      p: [...pressed], w: [...beaten],
      ...(waves.size ? { a: Object.fromEntries([...waves].map(([id, w]) => [id, [w.total - w.left, w.total] as [number, number]])) } : {}),
      ...(notes.size ? { c: Object.fromEntries([...notes].map(([id, by]) => [id, Object.fromEntries(by)])) } : {}),
    }),
    /** what another browser says was done, joined to what is known here */
    join(raw: unknown) {
      const m = raw as { p?: unknown; w?: unknown; a?: unknown; c?: unknown } | null
      if (!m || typeof m !== 'object') return
      ids(m.p).forEach(id => add(pressed, id)); ids(m.w).forEach(id => add(beaten, id))
      for (const [id, v] of entries(m.a)) if (Array.isArray(v) && !waves.has(id) && count(v[1])) far.set(id, [Math.min(count(v[0]), count(v[1])), count(v[1])])
      for (const [id, by] of entries(m.c)) for (const [who, n] of entries(by)) tally(id, who, count(n))
    },
    reset() { pressed.clear(); beaten.clear(); waves.clear(); far.clear(); notes.clear(); version = 0; me = newBrowser() },
  }
}
