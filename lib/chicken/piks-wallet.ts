// The player's wallet (docs/mechanics/patio/piks.md, "Carteira e Cofre"): the Piks kept at home, in the Cofre on the
// globe. The money bag of the Pátio lasts the session; what the player still has in it when she goes back to the
// globe comes home here (`stashHomecoming` when the Pátio closes, `takeHomecoming` on the globe). The Vestiário's
// shop spends from here. Kept in this browser, for all its local players.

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
export function subscribeWallet(fn: () => void) { subs.add(fn); return () => { subs.delete(fn) } }

function setWallet(n: number) {
  wallet = clean(n)
  try { storage()?.setItem(KEY, String(wallet)) } catch { /* storage unavailable */ }
  subs.forEach(fn => fn())
}

/** puts `amount` in the wallet; returns what went in (nothing past WALLET_MAX) */
export function depositPiks(amount: number): number {
  const before = getWallet(), add = Math.max(0, Math.min(WALLET_MAX - before, Math.floor(clean(amount))))
  if (add) setWallet(before + add)
  return add
}

/** takes `price` out of the wallet; false (and nothing taken) when there is not enough */
export function spendPiks(price: number): boolean {
  const p = Math.max(0, Math.floor(clean(price))), have = getWallet()
  if (p > have) return false
  if (p) setWallet(have - p)
  return true
}

// ---------- coming home from the Pátio ----------
/** the Pátio closed (for the globe, or for another Pátio): what its local players still had in their bags. Written
 *  over the last one: a Pátio that opens next takes the bags along and clears it (`clearHomecoming`). */
export function stashHomecoming(piks: number) {
  const n = clean(piks)
  try { if (n) storage()?.setItem(HOME_KEY, String(n)); else storage()?.removeItem(HOME_KEY) } catch { /* storage unavailable */ }
}
export function clearHomecoming() {
  try { storage()?.removeItem(HOME_KEY) } catch { /* storage unavailable */ }
}
/** on the globe: the Piks brought home go into the wallet at once (before any animation, so nothing is lost) and the
 *  amount is returned for the Cofre to show coming in; 0 when nothing came */
export function takeHomecoming(): number {
  const s = storage()
  if (!s) return 0
  let n = 0
  try { n = clean(Number(s.getItem(HOME_KEY) ?? 0)); s.removeItem(HOME_KEY) } catch { return 0 }
  return n ? depositPiks(n) : 0
}
