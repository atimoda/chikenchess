"use client"

import { useEffect, useRef } from "react"
import type { EnemyVisuals } from "@/lib/chicken/enemy-visuals"
import type { Target } from "@/lib/pigchicken/combat"
import { EnemyEffects } from "@/lib/pigchicken/enemy-effects"
import { ZOMBIE_TIMES } from "@/lib/pigchicken/enemies"
import { newUndead, UNDEAD_DEFAULTS } from "@/lib/pigchicken/undead"
import { drawRemains, drawUndead, drawZombie } from "@/components/pigchicken/draw/creatures"
import { drawPieces, drawSpray } from "@/components/pigchicken/draw/enemy-effects"

const floor = 174
const visible = () => true

// A short, repeating sample of both effects, isolated from the Pátio and its clocks.
export default function EnemyPreview({ settings }: { settings: EnemyVisuals }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const current = useRef(settings)
  useEffect(() => { current.current = settings }, [settings])
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d")
    if (!ctx) return
    const robot: Target = {
      id: 1, kind: "undead", x: 48, y: floor, w: 48, h: 40, home: 0, hp: 100, maxHp: 100, face: 1,
      state: "undead", animT: 0.7, deadT: 0, flash: 0, wobble: 0, vx: 0,
      data: { ...newUndead({ kind: "alien", color: "#b1b8c4" }, 0, 0, UNDEAD_DEFAULTS, 0, () => 0.5), angle: -Math.PI / 2, phase: "down" },
    }
    const zombie: Target = { ...robot, id: 2, kind: "zombie", x: 174, w: 50, h: 134, state: "idle", data: { kind: "zombie", look: 358, speed: 60 } }
    let fx = new EnemyEffects(), t = 0, last = performance.now(), raf = 0
    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000)
      last = now
      if (t >= 5.8) { t = 0; fx = new EnemyEffects() }
      fx.settings = current.current
      const before = t
      t += dt
      const crossed = (at: number) => before < at && t >= at
      const hit = Math.min(4, Math.floor(t / 0.55))
      robot.hp = 100 - hit * 25
      if (crossed(2.2)) fx.shatter(robot)
      const death = 2.2, rest = death + ZOMBIE_TIMES.dead
      zombie.state = t >= death ? "dead" : t >= 1.1 && t < 1.1 + ZOMBIE_TIMES.hurt ? "hurt" : "idle"
      zombie.animT = t >= death ? t - death : t >= 1.1 ? t - 1.1 : t
      if (crossed(1.1) || crossed(death)) fx.bleed(zombie)
      if (crossed(rest)) fx.rest(zombie)
      fx.step(dt, [], floor)
      ctx.setTransform(2, 0, 0, 2, 0, 0)
      ctx.clearRect(0, 0, 260, 205)
      ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(8, floor, 244, 1)
      drawPieces(ctx, fx, 0, visible)
      drawRemains(ctx, fx, 0, visible)
      if (robot.hp > 0) drawUndead(ctx, robot, robot.x, 0.5, 0)
      if (t < rest) drawZombie(ctx, zombie, zombie.x)
      drawSpray(ctx, fx, 0, visible)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas aria-hidden ref={canvas} width={520} height={410} className="h-full w-full object-contain" />
}
