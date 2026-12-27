"use client"

import { useLayoutEffect, useRef, type ReactNode } from "react"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"
import { worldTransform } from "@/lib/pigchicken/live-camera"
import type { CameraPane, CameraPoint } from "@/lib/pigchicken/split-camera"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { stageHeight, stageWidth } from "@/lib/stage-size"

type ViewNodes = {
  clip: HTMLDivElement
  world: HTMLDivElement
  actors: SVGGElement
  back: HTMLCanvasElement
  aim: HTMLCanvasElement
  front: HTMLCanvasElement
}

// All the views project the same rigs. Resolve the primary page's visibility
// once, so removing a secondary pane cannot unmask actors in another room.
function actorInView(source: SVGSVGElement, viewer: string) {
  const host = source.parentElement
  const owner = host?.dataset.patioPlayer
  if (owner) return houseRoomsStore.sameRoom(viewer, owner)
  if (host?.dataset.trainingGhost) return houseRoomsStore.roomOf(viewer) === (host.dataset.patioGhostRoom ?? null)
  if (host?.dataset.patioPid) return !!host.hasAttribute("data-patio-ready") && houseRoomsStore.sameNetRoom(viewer, Number(host.dataset.patioPid), Number(host.dataset.patioSlot))
  return source.style.visibility !== "hidden" && host?.style.visibility !== "hidden"
}

export class SplitViews {
  private views = new Map<string, SplitView>()
  private masked = new Set<Element>()

  attach(viewer: string, nodes: ViewNodes) {
    const view = new SplitView(nodes)
    this.views.set(viewer, view)
    return () => { if (this.views.get(viewer) === view) this.views.delete(viewer) }
  }

  canvas(viewer: string, layer: "back" | "aim" | "front") {
    return this.views.get(viewer)?.nodes[layer]
  }

  hide() {
    for (const view of this.views.values()) view.hide()
    this.mask([])
  }

  private mask(hidden: Iterable<Element>) {
    const next = new Set(hidden)
    for (const el of this.masked) if (!next.has(el)) el.removeAttribute("data-patio-hidden")
    for (const el of next) if (!this.masked.has(el)) el.setAttribute("data-patio-hidden", "")
    this.masked = next
  }

  paint(views: readonly CameraPane[], main: CameraPoint, world: HTMLDivElement | null) {
    const stage = world?.parentElement
    if (!views.length || !stage || !world) { this.hide(); return }
    for (const [viewer, view] of this.views) if (!views.some(v => v.viewer === viewer)) view.hide()
    const hosts = Array.from(stage.children).filter(el => el.hasAttribute("data-patio-actors"))
    const sources = hosts.flatMap(host => [...host.querySelectorAll<SVGSVGElement>("svg[data-chicken-rig]")])
    const tags = hosts.flatMap(host => [...host.querySelectorAll<HTMLElement>("[data-patio-net-tag][data-patio-ready]")])
    const portals = [...world.querySelectorAll<HTMLCanvasElement>(":scope > canvas[data-chicken-portal]")]
    this.mask([
      ...sources.filter(source => !actorInView(source, "p1")),
      ...tags.filter(tag => !houseRoomsStore.sameNetRoom("p1", Number(tag.dataset.patioPid), Number(tag.dataset.patioSlot))),
      ...portals.filter(portal => !houseRoomsStore.showsFrom("p1", portal.dataset.patioPortalRoom)),
    ])
    for (const v of views) this.views.get(v.viewer)?.paint(v, main, sources, portals)
  }
}

class SplitView {
  private rigs = new Map<string, SVGUseElement>()
  private portals = new Map<HTMLCanvasElement, HTMLCanvasElement>()

  constructor(readonly nodes: ViewNodes) {}

  hide() { this.nodes.clip.style.visibility = "hidden" }

  paint({ pane, camera, viewer }: CameraPane, main: CameraPoint, sources: SVGSVGElement[], portals: HTMLCanvasElement[]) {
    const { clip, world, actors } = this.nodes
    const W = stageWidth(), H = stageHeight()
    const crop = `inset(${pane.y}px ${W - pane.x - pane.w}px ${H - pane.y - pane.h}px ${pane.x}px)`
    if (clip.style.clipPath !== crop) {
      clip.style.clipPath = crop
      clip.style.setProperty("--split-left", `${pane.x}px`)
      clip.style.setProperty("--split-top", `${pane.y}px`)
      clip.style.setProperty("--split-border-x", pane.x ? "2px" : "0")
      clip.style.setProperty("--split-border-y", pane.y ? "2px" : "0")
    }
    clip.style.visibility = "visible"
    world.style.transform = worldTransform(camera.x, camera.y, camera.zoom)
    const z = camera.zoom
    actors.setAttribute("transform", `translate(${W / 2 * (1 - z) + (main.x - camera.x) * z} ${H / 2 * (1 - z) + (camera.y - main.y) * z}) scale(${z})`)
    const live = new Set<string>()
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
      if (host?.dataset.trainingGhost) {
        mirror.style.opacity = host.style.opacity
        mirror.style.filter = host.style.filter
      }
      mirror.style.display = actorInView(source, viewer) ? "" : "none"
    }
    this.rigs.forEach((mirror, id) => { if (!live.has(id)) { mirror.remove(); this.rigs.delete(id) } })
    const visible = new Set(portals.filter(portal => houseRoomsStore.showsFrom(viewer, portal.dataset.patioPortalRoom)))
    for (const portal of visible) {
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
    this.portals.forEach((copy, portal) => { if (!visible.has(portal)) { copy.remove(); this.portals.delete(portal) } })
  }
}

export function PatioSplitView({ views, viewer, children }: {
  views: SplitViews; viewer: string; children: (world: React.RefObject<HTMLDivElement | null>) => ReactNode
}) {
  const world = useRef<HTMLDivElement>(null)
  const clip = useRef<HTMLDivElement>(null)
  const actors = useRef<SVGGElement>(null)
  const back = useRef<HTMLCanvasElement>(null)
  const aim = useRef<HTMLCanvasElement>(null)
  const front = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    if (!clip.current || !world.current || !actors.current || !back.current || !aim.current || !front.current) return
    return views.attach(viewer, { clip: clip.current, world: world.current, actors: actors.current, back: back.current, aim: aim.current, front: front.current })
  }, [views, viewer])

  return (
    <div ref={clip} data-patio-secondary={viewer} aria-hidden="true" inert className="pointer-events-none fixed inset-0 z-[204] bg-[#05060c]" style={{ visibility: "hidden", contain: "layout" }}>
      {children(world)}
      <canvas ref={back} className="absolute z-[195]" />
      <canvas ref={aim} className="absolute z-[198]" style={{ display: "none" }} width={1} height={1} />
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
