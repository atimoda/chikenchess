"use client"

// Bare-hand Peck (Atirar / left-click tap) and Melee (Golpe de perto / right-click & drag) for the chicken on the globe.
// Uses the same combat engine, item tuning, rig poses (setPeck/setSwing/setBareCharge), and canvas swing renderer as
// the Pátio, while leaving globe rotation, UI buttons, and city-card context menus untouched.
import { useEffect, useRef } from "react"
import { getBaby } from "@/lib/chicken/baby"
import { getChickenConfig } from "@/lib/chicken/config"
import { isChickenControlsListening } from "@/lib/chicken/controls"
import type { ChickenEngine } from "@/lib/chicken/engine"
import { createCombat } from "@/lib/pigchicken/combat"
import { subscribeItems } from "@/lib/pigchicken/items"
import { createFlickDrag } from "@/lib/pigchicken/flick-drag"
import { drawnPath, flickTimes, liveTarget, sketchPath, type DrawnTime, type SwingPath } from "@/lib/pigchicken/swing"
import { drawDrawing, drawSwing, rigSwing } from "@/components/pigchicken/draw/effects"

const UI_SEL = "header, aside, [role='dialog'], [data-popup-surface], button, input, select, textarea, a, label, summary, [data-chicken-ignore]"
const isUiTarget = (t: EventTarget | null) => !!(t as Element | null)?.closest?.(UI_SEL)

export function GlobeCombat({ engine }: { engine: ChickenEngine | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!engine) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    const combat = createCombat()
    const unsubItems = subscribeItems(next => combat.setItems(next))

    let mouse: { x: number; y: number } | null = null
    let lDown: { x: number; y: number; moved: boolean } | null = null
    let mouseFire = false
    let cancelPeck = false
    let rDown: { at: { x: number; y: number } } | null = null
    let rUp: { x: number; y: number } | null = null
    let suppressMenu = false
    let drawing: { t: number; a: number; x: number; y: number }[] = []
    let drawFrom = { x: 0, y: 0 }
    let liveOn = false
    const flicks = createFlickDrag()
    let prev = { fire: false, melee: false }
    let dirtyCanvas = false
    let raf = 0
    let last = performance.now()

    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.round(window.innerWidth * dpr))
      canvas.height = Math.max(1, Math.round(window.innerHeight * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    fit()
    window.addEventListener("resize", fit)

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || isChickenControlsListening()) return
      if (isUiTarget(e.target)) return
      mouse = { x: e.clientX, y: e.clientY }
      if (e.button === 0) {
        lDown = { x: e.clientX, y: e.clientY, moved: false }
        mouseFire = true
      } else if (e.button === 2) {
        rDown = { at: { x: e.clientX, y: e.clientY } }
        rUp = null
        suppressMenu = true
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      mouse = { x: e.clientX, y: e.clientY }
      if (lDown && !lDown.moved && Math.hypot(e.clientX - lDown.x, e.clientY - lDown.y) > 6) {
        // Dragging the globe (or dragging the chicken) cancels the armed peck cleanly
        lDown.moved = true
        mouseFire = false
        cancelPeck = true
      }
    }

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      if (e.button === 0) {
        lDown = null
        mouseFire = false
      } else if (e.button === 2 && rDown) {
        rUp = { x: e.clientX, y: e.clientY }
      }
    }

    const onContextMenu = (e: MouseEvent) => {
      if (suppressMenu || (!isUiTarget(e.target) && !isChickenControlsListening())) {
        e.preventDefault()
      }
      suppressMenu = false
    }

    const onBlur = () => {
      lDown = null; mouseFire = false; cancelPeck = true
      rDown = null; rUp = null; drawing = []; liveOn = false; flicks.clear(); suppressMenu = false
    }

    window.addEventListener("pointerdown", onPointerDown)
    window.addEventListener("pointermove", onPointerMove)
    window.addEventListener("pointerup", onPointerUp)
    window.addEventListener("pointercancel", onBlur)
    window.addEventListener("contextmenu", onContextMenu)
    window.addEventListener("blur", onBlur)

    const frame = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now

      const st = engine.getMotionState()
      const es = engine.getState()
      const act = engine.peekActions()
      const origin = es.shoulder
      const d = combat.def()
      const live = d.drawnMode === "live", flick = d.drawnMode === "flick", flickTime = flickTimes(d)
      const blocked = document.hidden || st.held || st.state.startsWith("portal") || isChickenControlsListening()

      let aimAngle = mouse ? Math.atan2(mouse.y - origin.y, mouse.x - origin.x) : (st.face < 0 ? Math.PI : 0)

      let meleePath: SwingPath | null = null
      let meleeLive: { a: number; r: number } | null = null
      let clickStrike = false, meleeOut = false

      const playDrawing = (samples: typeof drawing, time?: DrawnTime) => {
        const p = d.drawnFollow ? sketchPath(samples, combat.drawnReach(st.scale), false, d.drawnMinArc, time) : drawnPath(samples, undefined, d.drawnMinArc, time)
        return p && flick ? { ...p, flick: true } : p
      }
      // (as in the Parquinho: after a flick, what is left since the last one waits in line)
      const finishDrawing = () => {
        if (live) return null
        if (!flick) return playDrawing(drawing)
        if (!flicks.gave) return playDrawing(drawing, flickTime.rest)
        flicks.finish(drawing, flickTime.rest)
        return null
      }

      if (!drawing.length) { liveOn = false; flicks.start() }
      const record = (p: { x: number; y: number }) => {
        if (!drawing.length) drawFrom = { x: origin.x, y: origin.y }
        drawing.push({ t: now / 1000, a: Math.atan2(p.y - origin.y, p.x - origin.x), x: p.x - drawFrom.x, y: p.y - drawFrom.y })
      }
      if (rDown && mouse) {
        if (!drawing.length) record(rDown.at)
        record(rUp ?? mouse)
      }
      if (rDown && rUp) {
        const up = rUp
        const path = blocked ? null : finishDrawing()
        const gave = (live && liveOn) || (flick && flicks.gave)
        rDown = null; rUp = null; drawing = []
        if (path) meleePath = path
        else if (!blocked && !gave) {
          clickStrike = true
          aimAngle = Math.atan2(up.y - origin.y, up.x - origin.x)
        }
      } else if (!rDown) {
        drawing = []
      } else if (live && !blocked && drawing.length > 1) {
        meleeLive = liveTarget(drawing, combat.drawnReach(st.scale), false, d.drawnFollow)
        if (meleeLive) liveOn = true
      } else if (flick && !blocked && drawing.length > 1) flicks.hold(drawing, flickTime.flick)
      if (blocked || !flick) flicks.clear()
      else {
        meleeOut = flicks.out(drawing.length > 0)
        const next = meleePath ? null : flicks.next(combat.drawnReady)
        if (next) meleePath = playDrawing(next.samples, next.time)
      }

      const fire = !blocked && (act.fire || mouseFire)
      const melee = !blocked && (act.melee || clickStrike || !!meleePath)

      const babyOn = getBaby().on
      const bp = getChickenConfig().params
      combat.setBaby("p1", babyOn)
      combat.setBabyRules({ noStaffs: bp.babyNoStaffs, oneCage: bp.babyOneCage, noMelee: bp.babyNoMelee, piu: bp.babyPiu })

      const body = {
        x: st.x,
        y: st.y,
        face: st.face,
        scale: st.scale,
        grounded: st.grounded,
        state: st.state,
        vx: st.vx,
        vy: st.vy,
        angle: st.angle,
        species: st.species,
        invLimits: engine.inventoryLimits(),
      }

      combat.step(
        dt,
        body,
        origin,
        origin,
        aimAngle,
        {
          fire,
          firePressed: fire && !prev.fire,
          cancelFire: cancelPeck || blocked,
          melee: melee && !prev.melee,
          meleePath,
          meleeLive,
          meleeOut,
          throwHeld: false,
          throwReleased: false,
          reload: false,
          grab: false,
          grabReleased: false,
          pick: 0,
          slot: 0,
        },
        [],
        st.groundY,
        (vx, vy) => engine.impulse(vx, vy),
        {
          peckOrigin: engine.rigPoint("neck"),
          hand: engine.rigPoint("hand"),
          throwOrigin: engine.heldPoint(aimAngle, 0, 0),
        },
      )

      cancelPeck = false
      prev = { fire, melee }

      engine.setPeck(combat.peck)
      engine.setSwing(rigSwing(combat.swing))
      engine.setBareCharge(!combat.held && combat.heavyCharging ? combat.heavyCharge : null)

      const drawn = flick ? flicks.rest(drawing) : drawing
      const showDraw = !live && drawn.length > 1
      const hasVisual = !!combat.swing || showDraw
      if (hasVisual || dirtyCanvas) {
        const w = window.innerWidth, h = window.innerHeight
        ctx.clearRect(0, 0, w, h)
        if (hasVisual) {
          const view = { x: 0, y: 0, w, h }
          drawSwing(ctx, combat, origin, "back", view)
          if (showDraw) drawDrawing(ctx, origin, drawn, combat.drawnReach(st.scale), d.drawnSimple, false, d.drawnFollow, d.drawnMinArc, flick)
          drawSwing(ctx, combat, origin, "front", view)
          dirtyCanvas = true
        } else {
          dirtyCanvas = false
        }
      }

      raf = requestAnimationFrame(frame)
    }

    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      unsubItems()
      window.removeEventListener("resize", fit)
      window.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
      window.removeEventListener("pointercancel", onBlur)
      window.removeEventListener("contextmenu", onContextMenu)
      window.removeEventListener("blur", onBlur)
      engine.setPeck(null)
      engine.setSwing(null)
      engine.setBareCharge(null)
    }
  }, [engine])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[201]" />
}
