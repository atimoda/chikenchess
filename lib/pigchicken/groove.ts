// The barra de música of the players' bonecos, in any Pátio (docs/mechanics/patio/music-bar.md): rebating and
// cancelling notes and playing at the enemies fill it, their notes and bites take from it. Full, she is in the Refrão:
// for a while the notes that come near go back by themselves and she runs faster, while the bar runs out. A Filhote has
// its own bar (lib/chicken/baby.ts). Pure: combat.ts feeds it, the engine draws it over her head.
export type GrooveRules = {
  hit: number // % it loses with each bite or blow that reaches her (a note takes the Pátio's own force: note-force.ts)
  rebate: number; cancel: number; play: number // % each one gives
  time: number // s the Refrão lasts
  speed: number // × her speed in it
}
export type GrooveGain = 'rebate' | 'cancel' | 'play'
export const GROOVE_RULES: GrooveRules = { hit: 15, rebate: 10, cancel: 7, play: 2, time: 10, speed: 1.35 }
export const GROOVE_START = 0.5
export type Groove = { bar: number; chorus: boolean }

// The Refrão's field: the circle round the middle of her body where the notes go back, the same one that is drawn
// (components/pigchicken/draw/chorus-field.ts). It shrinks with the bar, from FIELD_REACH down to close round her body.
export const FIELD_REACH = 200
const FIELD_MARGIN = 8, FIELD_FADE = 0.15
export type ChorusField = { x: number; y: number; r: number; alpha: number }
export function chorusField(bar: number, box: { l: number; r: number; t: number; b: number }): ChorusField {
  const near = Math.hypot(box.r - box.l, box.b - box.t) / 2 + FIELD_MARGIN, k = Math.max(0, Math.min(1, bar))
  // (a big body keeps a field that still shrinks)
  return { x: (box.l + box.r) / 2, y: (box.t + box.b) / 2, r: near + (Math.max(FIELD_REACH, near * 1.5) - near) * k, alpha: Math.min(1, k / FIELD_FADE) }
}

export function createGroove() {
  const players = new Map<string, Groove>()
  let rules = GROOVE_RULES
  const of = (id: string) => {
    let g = players.get(id)
    if (!g) players.set(id, g = { bar: GROOVE_START, chorus: false })
    return g
  }
  return {
    of,
    set rules(r: GrooveRules) { rules = r },
    get rules() { return rules },
    /** true: it is full now and the Refrão begins (in it nothing more is added) */
    gain(id: string, by: GrooveGain) {
      const g = of(id)
      if (g.chorus) return false
      g.bar = Math.min(1, g.bar + rules[by] / 100)
      if (g.bar < 0.9999) return false
      g.bar = 1; g.chorus = true
      return true
    },
    /** what reached her: 'chorus' (nothing happens), 'bar' (it took from the bar) or 'empty' (there was none left) */
    hit(id: string, amount = rules.hit): 'chorus' | 'bar' | 'empty' {
      const g = of(id)
      if (g.chorus) return 'chorus'
      if (g.bar <= 0) return 'empty'
      const left = g.bar - amount / 100
      g.bar = left < 0.0001 ? 0 : left
      return 'bar'
    },
    /** the ids whose Refrão ended in this step */
    step(dt: number) {
      const over: string[] = []
      players.forEach((g, id) => {
        if (!g.chorus) return
        g.bar = Math.max(0, g.bar - dt / Math.max(0.1, rules.time))
        if (g.bar <= 0) { g.chorus = false; over.push(id) }
      })
      return over
    },
  }
}

// Online, each chicken's look carries her bar in tenths ('c' first: in the Refrão), like a Filhote's (lib/chicken/net-baby.ts:
// the game server keeps any short word keys of a look), so the others see it over her head
const NET_KEY = 'netGroove'
const said = new Map<string, string>(), listeners = new Set<() => void>()
let saidAll = ''
/** the bar of a player here, for the others: they hear of it only when it changes by a tenth */
export function sayGroove(id: string, g: Groove) {
  const now = (g.chorus ? 'c' : '') + Math.round(g.bar * 10)
  if (said.get(id) === now) return
  said.set(id, now); saidAll = [...said].join('|')
  listeners.forEach(f => f())
}
export const subscribeGroove = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
export const grooveSaid = () => saidAll
export function withNetGroove<T extends Record<string, string>>(look: T, id: string): T {
  const v = said.get(id)
  return v === undefined ? look : { ...look, [NET_KEY]: v }
}
export function readNetGroove(look: Record<string, string> | null): { look: Record<string, string> | null; groove: Groove | null } {
  if (!look || !(NET_KEY in look)) return { look, groove: null }
  // (a bare 'c', from a browser on an older version: the Refrão without how much is left)
  const { [NET_KEY]: v, ...rest } = look, chorus = v.startsWith('c'), n = v === 'c' ? 10 : Number(chorus ? v.slice(1) : v)
  // (a player without a look of her own)
  return { look: Object.keys(rest).length ? rest : null, groove: Number.isFinite(n) ? { bar: Math.max(0, Math.min(1, n / 10)), chorus } : null }
}
