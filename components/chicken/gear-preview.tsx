"use client"

import { useEffect, useRef } from "react"
import { gearHits, type GearKind, type HeadGearSettings } from "@/lib/chicken/head-gear"
import { gearSize, lookWithWear } from "@/lib/chicken/accessories"
import { marksOf } from "@/lib/chicken/gear-wear"
import { HUMAN_SKEL, humanIdle, humanSolve } from "@/lib/chicken/humanoid"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { Headgear } from "@/lib/pigchicken/headgear"
import { drawHumanFigure } from "@/components/pigchicken/draw/human-figure"
import { drawHeadgear } from "@/components/pigchicken/draw/headgear"

const FLOOR = 184, SCALE = 0.56, GAP = 0.55
const PIECES: { kind: GearKind; slot: "hat" | "glasses"; id: string }[] = [
  { kind: "helmet", slot: "hat", id: "helmet" }, { kind: "hat", slot: "hat", id: "cowboy" }, { kind: "glasses", slot: "glasses", id: "gold" },
]
const visible = () => true

// A person shot in the head over and over: a helmet, then a hat, then glasses, each with the numbers being edited.
export default function GearPreview({ settings }: { settings: HeadGearSettings }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const current = useRef(settings)
  useEffect(() => { current.current = settings }, [settings])
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d")
    if (!ctx) return
    const fx = new Headgear(), look = LOOK_ART.breedLook("humano-homem")
    let n = 0, hits = 0, off = false, t = 0, snap = 9, last = performance.now(), raf = 0
    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000)
      last = now; t += dt; snap += dt
      // (what lies on the ground is shown for a few seconds only)
      fx.settings = { ...current.current, groundSeconds: Math.min(4, current.current.groundSeconds) }
      // (room on the side it flies to)
      const x = current.current.flyWith ? 205 : 55
      const piece = PIECES[n], max = gearHits(current.current, piece.kind), dressed = { ...look, [piece.slot]: piece.id }
      const at = (wear: { hat: number; glasses: number }) => LOOK_ART.person(lookWithWear(dressed, wear as never), wear as never)
      const marks = off ? -1 : marksOf(hits, max), wear = { hat: 0, glasses: 0, [piece.slot]: marks }
      const spec = at(wear)
      if (!spec) return
      const sway = snap < 0.4 ? -34 * Math.exp(-6 * snap) * Math.cos(9 * snap) : 0
      const idle = humanIdle(spec, now / 1000), pose = { ...idle, head: idle.head + sway, lean: idle.lean + sway * 0.3 }
      if (t > GAP && !off) {
        t = 0; snap = 0; hits++
        if (max && hits >= max) {
          off = true
          const sk = HUMAN_SKEL[spec.skel], [hx, hy] = humanSolve(sk, pose).head, r = sk.headR * SCALE
          fx.fly({ id: `${piece.slot}:${piece.id}`, x: x + hx * SCALE + (piece.slot === "glasses" ? r * 0.5 : 0), y: FLOOR + hy * SCALE - (piece.slot === "hat" ? r * 0.95 : 0), k: gearSize(dressed, piece.slot) * r, face: 1, dir: -1 })
        }
      }
      if ((off && t > 2) || (!max && hits > 2)) { n = (n + 1) % PIECES.length; hits = 0; off = false; t = 0 }
      fx.step(dt, [], FLOOR)
      ctx.setTransform(2, 0, 0, 2, 0, 0)
      ctx.clearRect(0, 0, 260, 205)
      ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(8, FLOOR, 244, 1)
      drawHumanFigure(ctx, `gear|${piece.id}|${marks}`, spec, pose, { mood: snap < 0.4 ? "shocked" : "neutral" }, x, FLOOR, 1, SCALE)
      drawHeadgear(ctx, fx, 0, visible)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas aria-hidden ref={canvas} width={520} height={410} className="h-full w-full object-contain" />
}
