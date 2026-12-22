// The horde buttons in a chain (Modo editor → Editar do botão → Libera depois de): a button may wait for another one,
// locked until that one is pressed or, with "Só depois de vencer", until every creature it called is gone (brought
// down or turned by music). What was done lives in the combat, starts over when the Pátio opens again and, online, is
// everyone's (lib/pigchicken/net-world-sync.ts): the browsers only ever add to it, so the lists are joined.
// (drawn in components/pigchicken/draw/creatures.ts, docs/mechanics/patio/button-chain.md)

export type ButtonNeed = { id: string; win: boolean }
type ChainButton = { id: string; kind: string; params: { action?: string; needs?: string; needsWin?: boolean } }

const calls = (b: ChainButton) => b.params.action === 'aliens' || b.params.action === 'zombies'
const buttonById = (id: string | undefined, elements: readonly ChainButton[]) => id ? elements.find(e => e.id === id && e.kind === 'button') : undefined

/** whether `el` waits, directly or down the chain, for the button `id` (or is it) */
export function waitsFor(el: ChainButton, id: string, elements: readonly ChainButton[]): boolean {
  const seen = new Set<string>()
  for (let b: ChainButton | undefined = el; b && !seen.has(b.id); b = buttonById(b.params.needs, elements)) {
    if (b.id === id) return true
    seen.add(b.id)
  }
  return false
}

/** what the button waits for; none when the other one is gone, or waits for this one (nothing could ever free them) */
export function buttonNeed(el: ChainButton, elements: readonly ChainButton[]): ButtonNeed | undefined {
  const other = buttonById(el.params.needs, elements)
  if (!other || waitsFor(other, el.id, elements)) return undefined
  // a button that calls nobody has nothing to beat
  return { id: other.id, win: !!el.params.needsWin && calls(other) }
}

export type ChainMsg = { p: string[]; w: string[] }
const CHAIN_MAX = 400
const ids = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 80).slice(0, CHAIN_MAX) : []

export function createButtonChain() {
  const pressed = new Set<string>(), beaten = new Set<string>()
  // the buttons whose creatures are still in the world
  const waves = new Set<string>()
  let version = 0
  const add = (set: Set<string>, id: string) => { if (set.has(id) || set.size >= CHAIN_MAX) return false; set.add(id); version++; return true }
  return {
    /** grows with every new thing done: what the online sync sends when it changes */
    get version() { return version },
    press(id: string) { add(pressed, id) },
    /** creatures of this button came into the world */
    wave(id: string) { waves.add(id) },
    /** once a step: a called horde with nobody left alive was beaten */
    step(alive: (id: string) => boolean) { for (const id of waves) if (!alive(id)) { waves.delete(id); add(beaten, id) } },
    /** the creatures were taken away, not beaten */
    dropWaves() { waves.clear() },
    get waiting() { return waves.size > 0 },
    done: (need: ButtonNeed) => (need.win ? beaten : pressed).has(need.id),
    export: (): ChainMsg => ({ p: [...pressed], w: [...beaten] }),
    /** what another browser says was done, joined to what is known here */
    join(raw: unknown) {
      const m = raw as { p?: unknown; w?: unknown } | null
      if (!m || typeof m !== 'object') return
      ids(m.p).forEach(id => add(pressed, id)); ids(m.w).forEach(id => add(beaten, id))
    },
    reset() { pressed.clear(); beaten.clear(); waves.clear(); version = 0 },
  }
}
