// The player's wallet (docs/mechanics/patio/piks.md, "Carteira e Cofre"): the Piks kept at home, in the Cofre on the
// globe. The money bag of the Pátio lasts the session; what the player still has in it when she goes back to the
// globe comes home here (`stashHomecoming` when the Pátio closes, `takeHomecoming` on the globe), and so do the ovos
// de ouro of her cesto (they go to the profile's golden eggs: lib/game-progression.ts → depositGoldenEggs). The
// Vestiário's shop spends from here. Kept in this browser, for all its local players.

export const WALLET_MAX = 99_999_999

const KEY = 'chickenchess:piks-wallet:v1'
const HOME_KEY = 'chickenchess:piks-homecoming:v1'

const clean = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(0, Math.min(WALLET_MAX, v))) : 0)
const storage = () => {
  try { return typeof window !== 'undefined' ? window.localStorage : null } catch { return null }
}

let wallet: number | null = null
const subs = new Set<() => void>()

const load = () => clean(Number(storage()?.getItem(KEY) ?? 0))
export const getWallet = (): number => (wallet ??= load())
export const getWalletServer = (): number => 0
// Another tab of the game spends and deposits in the same wallet: its balance is read again before each change here, and
// shown when it changes there. (kept: what this tab wrote is in the storage; if it could not be, this tab's own counts)
let kept = true
function reread() {
  if (!kept || !storage()) return
  try { wallet = load() } catch { /* storage unavailable */ }
}
const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { reread(); subs.forEach(fn => fn()) } }
export function subscribeWallet(fn: () => void) {
  if (!subs.size && typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  subs.add(fn)
  return () => { subs.delete(fn); if (!subs.size && typeof window !== 'undefined') window.removeEventListener('storage', onStorage) }
}

function setWallet(n: number) {
  wallet = clean(n)
  try { storage()?.setItem(KEY, String(wallet)); kept = true } catch { kept = false /* storage unavailable */ }
  subs.forEach(fn => fn())
}

/** puts `amount` in the wallet; returns what went in (nothing past WALLET_MAX) */
export function depositPiks(amount: number): number {
  reread()
  const before = getWallet(), add = Math.max(0, Math.min(WALLET_MAX - before, Math.floor(clean(amount))))
  if (add) setWallet(before + add)
  return add
}

/** takes `price` out of the wallet; false (and nothing taken) when there is not enough */
export function spendPiks(price: number): boolean {
  reread()
  const p = Math.max(0, Math.floor(clean(price))), have = getWallet()
  if (p > have) return false
  if (p) setWallet(have - p)
  return true
}

// ---------- coming home from the Pátio ----------
/** the Pátio closed (for the globe, or for another Pátio): what its local players still had in their bags and
 *  cestos. Written over the last one: a Pátio that opens next takes them along and clears it (`clearHomecoming`). */
export function stashHomecoming(piks: number, eggs = 0) {
  const p = clean(piks), e = clean(eggs)
  try { if (p || e) storage()?.setItem(HOME_KEY, JSON.stringify({ piks: p, eggs: e })); else storage()?.removeItem(HOME_KEY) } catch { /* storage unavailable */ }
}
export function clearHomecoming() {
  try { storage()?.removeItem(HOME_KEY) } catch { /* storage unavailable */ }
}
export type Homecoming = { piks: number; eggs: number }
/** on the globe: what came home, taken once. The Piks go into the wallet at once (before any animation, so nothing is
 *  lost); the eggs are returned for the caller to put in the profile. Both are returned for the Cofre to show coming
 *  in; zeros when nothing came */
export function takeHomecoming(): Homecoming {
  const s = storage(), none = { piks: 0, eggs: 0 }
  if (!s) return none
  let v: Partial<Homecoming> = {}
  try {
    const raw = s.getItem(HOME_KEY)
    s.removeItem(HOME_KEY)
    if (!raw) return none
    const parsed: unknown = JSON.parse(raw)
    // (a plain number: what an earlier version wrote, Piks only)
    v = typeof parsed === 'number' ? { piks: parsed } : parsed && typeof parsed === 'object' ? parsed as Partial<Homecoming> : {}
  } catch { return none }
  const piks = clean(v.piks), eggs = clean(v.eggs)
  return { piks: piks ? depositPiks(piks) : 0, eggs }
}
