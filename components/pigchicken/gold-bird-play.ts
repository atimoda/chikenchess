// The Beija-flores-dourados in the Parquinho's frame (lib/pigchicken/gold-bird-store.ts flies them): where the
// players are, the air the birds keep inside and what a Passaguá may catch. A bird this browser flies is caught here
// and now; one the lobby's owner flies is asked of the owner, like another browser's chick.
import type { Catchable, Combat } from "@/lib/pigchicken/combat"
import { GOLD_BIRD_R, goldSoulAct, type GoldBox } from "@/lib/pigchicken/gold-bird"
import { GOLD_NET_BASE, catchGoldBird, goldBirdsSeen, goldNestsSeen, goldRole, scareGoldBird, stepGoldBirds, takeGoldPuffs } from "@/lib/pigchicken/gold-bird-store"
import { netIdFor } from "@/lib/pigchicken/net-world"
import { hummerSoul } from "@/lib/pigchicken/soul-library"

export function bindGoldBirdPlay(combat: Combat, o: { ownerPid: () => number | null }) {
  return {
    /** once a frame: the birds fly (threats: every chicken's middle, this screen's and the other browsers') and the
     * ones loose are offered to the Passaguás. Returns what joins the frame's list of things to catch */
    step(dt: number, box: GoldBox, threats: { x: number; y: number }[]): Catchable[] {
      stepGoldBirds(dt, { box, threats })
      for (const p of takeGoldPuffs()) combat.puff(p.x, p.y)
      const follower = goldRole() === "follower", owner = o.ownerPid()
      const params = new Map(goldNestsSeen().map(n => [n.id, n.params]))
      return goldBirdsSeen().flatMap((b): Catchable[] => {
        const p = params.get(b.id)
        if (!p) return []
        const base = { x: b.x, y: b.y, r: GOLD_BIRD_R, catch: () => catchGoldBird(b.id), push: () => scareGoldBird(b.id) }
        if (follower) return owner === null ? [] : [{ ...base, net: { pid: owner, id: netIdFor(owner, GOLD_NET_BASE + b.n) } }]
        return [{ ...base, id: GOLD_NET_BASE + b.n, soul: id => hummerSoul(id, p.kind, p.worth, goldSoulAct(p)) }]
      })
    },
  }
}
