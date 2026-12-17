"use client"

import { useLayoutEffect, useRef, type ReactNode } from "react"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"
import { worldTransform } from "@/lib/pigchicken/live-camera"
import type { CameraPoint } from "@/lib/pigchicken/split-camera"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { stageHeight, stageWidth } from "@/lib/stage-size"

type ViewNodes = {
  clip: HTMLDivElement
  world: HTMLDivElement
  actors: SVGGElement
  back: HTMLCanvasElement
  front: HTMLCanvasElement
}

export class SplitView {
  nodes: ViewNodes | null = null
  private rigs = new Map<string, SVGUseElement>()
  private previousPane: ViewRect | null = null
  private portals = new Map<HTMLCanvasElement, HTMLCanvasElement>()
  private masked = new Set<Element>()

  private mask(source: Element, hidden: boolean) {
    source.toggleAttribute("data-patio-hidden", hidden)
    if (hidden) this.masked.add(source)
    else this.masked.delete(source)
  }

  hide() {
    if (this.nodes) this.nodes.clip.style.visibility = "hidden"
    for (const el of this.masked) el.removeAttribute("data-patio-hidden")
    this.masked.clear()
  }

  paint(pane: ViewRect, camera: CameraPoint, main: CameraPoint, player: string, sourceWorld: HTMLDivElement | null) {
    if (!this.nodes) return
    const { clip, world, actors } = this.nodes
    const W = stageWidth(), H = stageHeight()
    const old = this.previousPane
    if (!old || old.x !== pane.x || old.y !== pane.y || old.w !== pane.w || old.h !== pane.h) {
      clip.style.clipPath = `inset(${pane.y}px 0 0 ${pane.x}px)`
      clip.style.setProperty("--split-left", `${pane.x}px`)
      clip.style.setProperty("--split-top", `${pane.y}px`)
      clip.style.setProperty("--split-border-x", pane.x ? "2px" : "0")
      clip.style.setProperty("--split-border-y", pane.y ? "2px" : "0")
      this.previousPane = pane
    }
    clip.style.visibility = "visible"
    world.style.transform = worldTransform(camera.x, camera.y, camera.zoom)
    const z = camera.zoom
    // The live rig uses the main camera's unzoomed coordinates. Project it through this pane without another engine.
    actors.setAttribute("transform", `translate(${W / 2 * (1 - z) + (main.x - camera.x) * z} ${H / 2 * (1 - z) + (camera.y - main.y) * z}) scale(${z})`)
    const stage = clip.parentElement
    if (!stage) return
    const live = new Set<string>()
    const hosts = Array.from(stage.children).filter(el => el.hasAttribute("data-patio-actors"))
    const sources = hosts.flatMap(host => [...host.querySelectorAll<SVGSVGElement>("svg[data-chicken-rig]")])
    for (const source of sources) {
      const id = source.dataset.chickenRig!
      live.add(id)
      let mirror = this.rigs.get(id)
      if (!mirror) {
        mirror = document.createElementNS("http://www.w3.org/2000/svg", "use")
        mirror.setAttribute("href", `#${id}`)
        this.rigs.set(id, mirror)
        actors.appendChild(mirror)
      }
      const host = source.parentElement
      const owner = host?.dataset.patioPlayer
      const pid = host?.dataset.patioPid, slot = host?.dataset.patioSlot
      let show = source.style.visibility !== "hidden" && host?.style.visibility !== "hidden"
      if (owner) {
        show = houseRoomsStore.sameRoom(player, owner)
        this.mask(source, !houseRoomsStore.sameRoom("p1", owner))
      } else if (host?.dataset.trainingGhost) {
        const room = host.dataset.patioGhostRoom ?? null
        show = houseRoomsStore.roomOf(player) === room
        this.mask(source, houseRoomsStore.roomOf("p1") !== room)
        mirror.style.opacity = host.style.opacity
        mirror.style.filter = host.style.filter
      } else if (pid && slot) {
        show = host!.hasAttribute("data-patio-ready") && houseRoomsStore.sameNetRoom(player, Number(pid), Number(slot))
        this.mask(source, !houseRoomsStore.sameNetRoom("p1", Number(pid), Number(slot)))
      }
      mirror.style.display = show ? "" : "none"
    }
    for (const tag of hosts.flatMap(host => [...host.querySelectorAll<HTMLElement>("[data-patio-net-tag][data-patio-ready]")])) {
      this.mask(tag, !houseRoomsStore.sameNetRoom("p1", Number(tag.dataset.patioPid), Number(tag.dataset.patioSlot)))
    }
    this.rigs.forEach((mirror, id) => { if (!live.has(id)) { mirror.remove(); this.rigs.delete(id) } })
    const portals = new Set(sourceWorld?.querySelectorAll<HTMLCanvasElement>(":scope > canvas[data-chicken-portal]"))
    for (const portal of portals) {
      const room = portal.dataset.patioPortalRoom
      this.mask(portal, !houseRoomsStore.showsFrom("p1", room))
      if (!houseRoomsStore.showsFrom(player, room)) {
        this.portals.get(portal)?.remove()
        this.portals.delete(portal)
        continue
      }
      let copy = this.portals.get(portal)
      if (!copy) {
        copy = document.createElement("canvas")
        copy.className = portal.className
        this.portals.set(portal, copy)
        world.appendChild(copy)
      }
      if (copy.style.cssText !== portal.style.cssText) copy.style.cssText = portal.style.cssText
      if (copy.width !== portal.width || copy.height !== portal.height) {
        copy.width = portal.width
        copy.height = portal.height
      }
      const ctx = copy.getContext("2d")
      if (ctx && portal.width && portal.height) {
        ctx.clearRect(0, 0, copy.width, copy.height)
        ctx.drawImage(portal, 0, 0)
      }
    }
    this.portals.forEach((copy, portal) => { if (!portals.has(portal)) { copy.remove(); this.portals.delete(portal) } })
    this.masked.forEach(el => { if (!el.isConnected) this.masked.delete(el) })
  }

  attach(nodes: ViewNodes | null) {
    this.hide()
    this.nodes = nodes
    for (const copy of this.portals.values()) copy.remove()
    this.portals.clear()
    this.rigs.clear()
    this.previousPane = null
  }
}

export function PatioSplitView({ view, world, children }: {
  view: SplitView; world: React.RefObject<HTMLDivElement | null>; children: ReactNode
}) {
  const clip = useRef<HTMLDivElement>(null)
  const actors = useRef<SVGGElement>(null)
  const back = useRef<HTMLCanvasElement>(null)
  const front = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    if (!clip.current || !world.current || !actors.current || !back.current || !front.current) return
    view.attach({ clip: clip.current, world: world.current, actors: actors.current, back: back.current, front: front.current })
    return () => view.attach(null)
  }, [view, world])

  return (
    <div ref={clip} data-patio-secondary aria-hidden="true" inert className="pointer-events-none fixed inset-0 z-[204] bg-[#05060c]" style={{ visibility: "hidden", contain: "layout" }}>
      {children}
      <canvas ref={back} className="absolute z-[195]" />
      <svg className="absolute inset-0 z-[200] h-full w-full overflow-visible"><g ref={actors} /></svg>
      <canvas ref={front} className="absolute z-[205]" />
      <div className="absolute z-[206]" style={{ left: "var(--split-left)", top: "var(--split-top)", right: 0, bottom: 0, borderLeft: "var(--split-border-x, 0) solid", borderTop: "var(--split-border-y, 0) solid", borderColor: "rgb(0 0 0 / 75%)" }} />
    </div>
  )
}

// Size the two small buffers to the pane. Callers still draw in stage coordinates.
export function paneCanvas(canvas: HTMLCanvasElement | null | undefined, pane: ViewRect, dpr: number) {
  if (!canvas) return null
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  const w = Math.round(pane.w * dpr), h = Math.round(pane.h * dpr)
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
  const left = `${pane.x}px`, top = `${pane.y}px`, width = `${pane.w}px`, height = `${pane.h}px`
  if (canvas.style.left !== left || canvas.style.top !== top || canvas.style.width !== width || canvas.style.height !== height) {
    canvas.style.left = left; canvas.style.top = top
    canvas.style.width = width; canvas.style.height = height
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, pane.w, pane.h)
  ctx.translate(-pane.x, -pane.y)
  return ctx
}

export function projectPane(ctx: CanvasRenderingContext2D, camera: CameraPoint, source: CameraPoint, pane: ViewRect) {
  ctx.beginPath()
  ctx.rect(pane.x, pane.y, pane.w, pane.h)
  ctx.clip()
  const z = camera.zoom, x = stageWidth() / 2, y = stageHeight() / 2
  ctx.translate(x * (1 - z) + (source.x - camera.x) * z, y * (1 - z) + (camera.y - source.y) * z)
  if (z !== 1) ctx.scale(z, z)
}
