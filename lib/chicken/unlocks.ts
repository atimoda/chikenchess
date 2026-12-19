// What this player has unlocked of the Vestiário: the three protagonists come with the player (Chi as the Caipira
// and the Chi skins, Pig and Ken), and the people with all their parts for now; the others are earned (missions,
// accomplishments) or bought. "Tudo liberado (dev)" in the Vestiário unlocks everything in this browser.
import { variantClass } from './beast-art'
import type { ChickenLook, ChickenSlot } from './look-art'
import { getBought, shopKey } from './skin-shop'

export const UNLOCK_ALL_KEY = "chickenchess:chicken-vest-unlock-all:v1"
export const OWNED_VARIANTS = new Set(["caipira", "none", "riso", "chi-tech", "chiridescense", "chy-gradients", "asian-chic", "chigzhel", "porco-rosa", "raposa-vermelha"])

/** "Tudo liberado (dev)" as saved in this browser. */
export function unlockAllSaved(): boolean {
  try { return typeof window !== "undefined" && window.localStorage.getItem(UNLOCK_ALL_KEY) === "1" } catch { return false }
}
/** A part variant (or breed id) this player has. */
export const variantOwned = (id: string, unlockAll: boolean) => unlockAll || OWNED_VARIANTS.has(id) || variantClass(id) === "humano"
/** Every part of a look is this player's (a breed's whole look: the breed is unlocked, including parts bought in the shop). */
export const lookOwned = (look: ChickenLook, unlockAll: boolean, bought = getBought()) =>
  (Object.entries(look) as [ChickenSlot, string][]).every(([slot, v]) => variantOwned(v, unlockAll) || bought.has(shopKey(slot, v)))
