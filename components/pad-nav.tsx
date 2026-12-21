"use client"

// Gamepad navigation of the interface (rules in docs/mechanics/gamepad-ui.md; the pure part in lib/ui-pad-nav.ts).
// Mounted once in the root layout: while a gamepad is connected it reads it every frame and turns its presses into the
// keyboard's semantics the page already has. The D-pad (or the left stick) moves the focus to the nearest control in
// that direction inside the topmost popup (a dialog, a floating panel, a menu, an element marked data-pad-scope), A
// activates, B closes (Esc), LB/RB change tab (or zone, data-pad-zone), Start presses the screen's main button
// (data-pad-start), Y clears, the triggers take a slider's big step or scroll a page, the right stick scrolls.
// A control can take a press for itself: every press goes first, as a `padpress` event, to the focused element (it
// bubbles; preventDefault keeps the default away), and the sticks go as `padstick` each frame (usePadEvents).
import { useEffect, useRef } from "react"
import { isChickenControlsListening } from "@/lib/chicken/controls"
import {
  PAD_BUTTONS, PAD_R3, PAD_SELECT, REPEATS, bigStep, cycle, padGame, readingFirst, repeatStep, repeater, selectTap,
  selectTapStep, setPadCaptured, spatialPick, stickDir, stickVector,
  type Box, type PadAction, type PadDir, type PadGame, type Repeater, type SelectTap,
} from "@/lib/ui-pad-nav"

export type PadPressDetail = { action: PadAction; repeat: boolean; pad: number; source: "button" | "stick" }
export type PadStickDetail = { stick: "l" | "r"; x: number; y: number; mag: number; dt: number; pad: number }
export const PAD_PRESS = "padpress"
export const PAD_STICK = "padstick"

/** Whether `el` holds the gamepad's focus (so a focus can show what a hover shows). */
export const isPadFocus = (el: Element | null | undefined) => !!el?.hasAttribute("data-pad-focus")

/**
 * A component's own use of the gamepad on `ref` and what is inside it: `press` and `stick` get the presses and the
 * sticks while the focus is in there; returning true takes the press (nothing else happens with it).
 */
export function usePadEvents(ref: React.RefObject<HTMLElement | null>, on: { press?: (d: PadPressDetail, target: HTMLElement) => boolean | void; stick?: (d: PadStickDetail, target: HTMLElement) => boolean | void }) {
  const cb = useRef(on)
  cb.current = on
  useEffect(() => {
    // (listened on the document: the element may come and go, as a panel's content)
    const inside = (e: Event) => { const el = ref.current; return !!el && !e.defaultPrevented && el.contains(e.target as Node) }
    const press = (e: Event) => { if (inside(e) && cb.current.press?.((e as CustomEvent<PadPressDetail>).detail, e.target as HTMLElement)) e.preventDefault() }
    const stick = (e: Event) => { if (inside(e) && cb.current.stick?.((e as CustomEvent<PadStickDetail>).detail, e.target as HTMLElement)) e.preventDefault() }
    document.addEventListener(PAD_PRESS, press)
    document.addEventListener(PAD_STICK, stick)
    return () => { document.removeEventListener(PAD_PRESS, press); document.removeEventListener(PAD_STICK, stick) }
  }, [ref])
}

// ---------- the DOM: popups, controls, places ----------
const SCOPE = '[role="dialog"]:not([data-state="closed"]), [role="alertdialog"], [data-pad-scope], [data-radix-popper-content-wrapper]'
const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [role="slider"], [role="tab"], [role="checkbox"], [role="switch"], [role="radio"], [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], [role="button"], [tabindex]:not([tabindex="-1"]), [contenteditable="true"]'
// roles that keep their place with tabindex -1 while another one of the group is the tab stop (tabs, radios, menus)
const ROVING = new Set(["tab", "radio", "menuitem", "menuitemradio", "menuitemcheckbox", "option"])
const TABLIST = '[role="tablist"], [data-pad-tabs]'
const TAB = '[role="tab"], [data-pad-tab]'
const CLOSE = 'button[aria-label^="Fechar"], button[aria-label^="Close"], button[aria-label="Voltar"], [data-pad-close]'
const NOT_TEXT = new Set(["range", "checkbox", "radio", "button", "submit", "reset", "color", "file", "image"])
const KEY_CODES: Record<string, string> = { " ": "Space" }

const isTextField = (el: Element | null): boolean =>
  !!el && ((el instanceof HTMLInputElement && !NOT_TEXT.has(el.type)) || el instanceof HTMLTextAreaElement || (el as HTMLElement).isContentEditable)
const isRange = (el: Element | null): el is HTMLInputElement => el instanceof HTMLInputElement && el.type === "range"
const isNumber = (el: Element | null): el is HTMLInputElement => el instanceof HTMLInputElement && el.type === "number"
// (data-pad-grab: a slider that moves only once grabbed with A, its own handling; until then it is a place like any other)
const isSlider = (el: Element | null) => el?.getAttribute("role") === "slider" && !el.hasAttribute("data-pad-grab")
const boxOf = (el: Element): Box => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } }

function shown(el: Element) {
  const r = el.getBoundingClientRect()
  if (r.width < 1 && r.height < 1) return false
  const check = (el as { checkVisibility?: (o: object) => boolean }).checkVisibility
  return check ? check.call(el, { visibilityProperty: true }) : true
}
function usable(el: HTMLElement) {
  if (el.getAttribute("tabindex") === "-1" && !ROVING.has(el.getAttribute("role") ?? "")) return false
  if (el.closest('[data-pad-skip], [inert], [aria-hidden="true"], [data-pad-game], [data-radix-focus-guard]')) return false
  return shown(el)
}
function controlsIn(root: Element | null) {
  return [...(root ?? document.body).querySelectorAll<HTMLElement>(FOCUSABLE)].filter(usable)
}
// how high a popup is drawn: the z-indexes of its positioned ancestors, outermost first (compared in that order: two
// popups in the same layer go by their own z-index)
function depth(el: Element) {
  const zs: number[] = []
  for (let p: Element | null = el; p && p !== document.body; p = p.parentElement) {
    const cs = window.getComputedStyle(p)
    if (cs.position !== "static" && cs.zIndex !== "auto") zs.unshift(Number(cs.zIndex) || 0)
  }
  return zs
}
function higher(a: number[], b: number[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] ?? 0, y = b[i] ?? 0; if (x !== y) return x > y ? 1 : -1 }
  return 0
}
/** The topmost open popup that has something to focus (null: the page itself). */
function topScope(): Element | null {
  let best: Element | null = null, bestZ: number[] = []
  document.querySelectorAll(SCOPE).forEach(el => {
    if (el.closest("[data-pad-game]") || !shown(el)) return
    // (a tooltip has nothing to focus: it is no popup)
    if (el.matches("[data-radix-popper-content-wrapper]") && !controlsIn(el).length) return
    const z = depth(el), h = best ? higher(z, bestZ) : 1
    if (h > 0 || (h === 0 && best && (best.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING))) { best = el; bestZ = z }
  })
  return best
}

function scroller(el: Element | null, axis: "x" | "y" | "any" = "any"): Element | null {
  for (let p = el; p; p = p.parentElement) {
    const cs = window.getComputedStyle(p)
    const y = /auto|scroll/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1
    const x = /auto|scroll/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1
    if (axis === "y" ? y : axis === "x" ? x : x || y) return p
  }
  const doc = document.scrollingElement
  return doc && doc.scrollHeight > doc.clientHeight + 1 && axis !== "x" ? doc : null
}
// what scrolls for the focus in a popup: its own scrolling box, else the popup's first one (a dialog of text whose focus is
// on its close button still pages with the triggers and the right stick)
function scrollerAt(el: Element | null, scope: Element | null, axis: "x" | "y" | "any" = "any"): Element | null {
  const sp = scroller(el, axis)
  if (!scope || (sp && scope.contains(sp))) return sp
  for (const d of scope.querySelectorAll("*")) {
    const cs = window.getComputedStyle(d)
    const y = /auto|scroll/.test(cs.overflowY) && d.scrollHeight > d.clientHeight + 1
    const x = /auto|scroll/.test(cs.overflowX) && d.scrollWidth > d.clientWidth + 1
    if (axis === "y" ? y : axis === "x" ? x : x || y) return d
  }
  return sp
}
// brings `el` into its scrolling boxes (only those that really scroll: a box with overflow hidden is left as it is)
function reveal(el: Element) {
  const m = 8
  for (let p = el.parentElement; p; p = p.parentElement) {
    const cs = window.getComputedStyle(p)
    const sy = /auto|scroll/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1
    const sx = /auto|scroll/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1
    if (!sx && !sy) continue
    const r = el.getBoundingClientRect(), pr = p.getBoundingClientRect()
    if (sy) {
      if (r.top < pr.top + m) p.scrollTop -= pr.top + m - r.top
      else if (r.bottom > pr.bottom - m) p.scrollTop += Math.min(r.bottom - pr.bottom + m, r.top - pr.top - m)
    }
    if (sx) {
      if (r.left < pr.left + m) p.scrollLeft -= pr.left + m - r.left
      else if (r.right > pr.right - m) p.scrollLeft += Math.min(r.right - pr.right + m, r.left - pr.left - m)
    }
  }
}

function sendKey(el: Element, key: string, shiftKey = false) {
  const init = { key, code: KEY_CODES[key] ?? key, bubbles: true, cancelable: true, shiftKey }
  const down = new KeyboardEvent("keydown", init)
  el.dispatchEvent(down)
  el.dispatchEvent(new KeyboardEvent("keyup", init))
  return down.defaultPrevented
}
// a value written as the user would (React sees the change)
function setValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, value)
  el.dispatchEvent(new Event("input", { bubbles: true }))
  el.dispatchEvent(new Event("change", { bubbles: true }))
}
function stepInput(el: HTMLInputElement, sign: number, big: boolean) {
  const min = el.min === "" ? (isRange(el) ? 0 : -Infinity) : Number(el.min)
  const max = el.max === "" ? (isRange(el) ? 100 : Infinity) : Number(el.max)
  const step = el.step === "any" || el.step === "" ? (isRange(el) ? 1 : 1) : Number(el.step) || 1
  const d = big && Number.isFinite(min) && Number.isFinite(max) ? bigStep(min, max, step) : big ? step * 10 : step
  const base = Number.isFinite(min) ? min : 0
  let v = (Number(el.value) || 0) + sign * d
  v = base + Math.round((v - base) / step) * step
  v = Math.min(max, Math.max(min, Number(v.toFixed(6))))
  if (String(v) !== el.value) setValue(el, String(v))
}
const tabOn = (t: Element) => t.getAttribute("aria-selected") === "true" || t.getAttribute("data-state") === "active" || t.getAttribute("aria-pressed") === "true" || (t.hasAttribute("aria-current") && t.getAttribute("aria-current") !== "false")

// ---------- the driver ----------
type PadState = { reps: Map<PadAction, Repeater>; ls: PadDir | null; sel: SelectTap }

export function PadNav() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.getGamepads) return
    const pads = new Map<number, PadState>()
    const stateOf = (i: number) => { let s = pads.get(i); if (!s) { s = { reps: new Map(), ls: null, sel: selectTap() }; pads.set(i, s) } return s }
    const rep = (s: PadState, a: PadAction) => { let r = s.reps.get(a); if (!r) { r = repeater(); s.reps.set(a, r) } return r }

    let raf = 0, last = 0
    // the gamepad was the last input (the ring shows); the element that carries the ring; where the focus was last
    let padMode = false
    let ringed: HTMLElement | null = null
    let anchor: HTMLElement | null = null
    // a <select> being chosen with ↑↓ (A opened it): its option when it opened, for B
    let choosing: { el: HTMLSelectElement; from: number } | null = null
    // on a screen with a chicken: Interface after a Select tap (with no popup open)
    let manual = false
    let game: PadGame | null = null
    let p1On = false
    let scope: Element | null = null, scopeAt = -1
    const kept = new WeakMap<Element, HTMLElement>()
    const zoneKept = new WeakMap<Element, HTMLElement>()
    const scrollRest = new WeakMap<Element, { x: number; y: number }>()

    const ring = (el: HTMLElement | null) => {
      if (ringed && ringed !== el) ringed.removeAttribute("data-pad-focus")
      ringed = el
      if (el && padMode) el.setAttribute("data-pad-focus", "")
    }
    const setPadMode = (on: boolean) => {
      if (padMode === on) return
      padMode = on
      if (on) { document.documentElement.setAttribute("data-pad-nav", ""); if (ringed?.isConnected) ringed.setAttribute("data-pad-focus", "") }
      else { document.documentElement.removeAttribute("data-pad-nav"); ringed?.removeAttribute("data-pad-focus") }
    }
    const focusEl = (el: HTMLElement) => {
      ring(el)
      anchor = el
      el.focus({ preventScroll: true })
      reveal(el)
      kept.set(scope ?? document.body, el)
      const zone = el.closest("[data-pad-zone]")
      if (zone) zoneKept.set(zone, el)
    }
    const inScope = (el: Element) => (scope ? scope.contains(el) : !el.closest(SCOPE))
    const current = (): HTMLElement | null => {
      const a = document.activeElement as HTMLElement | null
      if (a && a !== document.body && inScope(a) && a.matches(FOCUSABLE) && usable(a)) return a
      if (anchor?.isConnected && inScope(anchor) && usable(anchor)) return anchor
      return null
    }
    const first = (root: Element | null, within?: Element | null): HTMLElement | null => {
      const list = controlsIn(within ?? root)
      const auto = list.find(el => el.matches("[data-pad-autofocus]"))
      if (auto) return auto
      const plain = list.filter(el => !el.matches(CLOSE))
      const pool = plain.length ? plain : list
      return pool[readingFirst(pool.map(boxOf))] ?? null
    }
    // the start of a place: the control kept there, else the one marked to start, else the first one
    const startOf = (root: Element | null) => {
      const k = kept.get(root ?? document.body)
      if (k?.isConnected && usable(k) && (root ? root.contains(k) : true)) return k
      if (!root && manual) {
        const header = document.querySelector("[data-pad-zone='header']")
        if (header) { const h = first(null, header); if (h) return h }
      }
      return first(root)
    }
    // where the focus goes in a zone: where it was there last, else the start of the zone
    const zoneStart = (z: Element) => {
      const k = zoneKept.get(z)
      return k?.isConnected && z.contains(k) && usable(k) ? k : first(null, z)
    }
    const leave = () => {
      choosing = null
      const a = document.activeElement as HTMLElement | null
      if (a && a !== document.body && !a.closest(SCOPE)) a.blur()
      ring(null)
      anchor = null
    }
    const refreshScope = (now: number) => {
      const next = topScope()
      scopeAt = now
      if (next === scope) return
      const prev = scope
      scope = next
      // the last popup closed on a screen with a chicken: back to the game (also after a Select tap)
      if (prev && !next && game) manual = false
      // a popup opened or closed with the gamepad in use: the focus goes into the new top (where it was, if it was there)
      if (padMode && (game ? p1On || !!next : true)) {
        const a = document.activeElement
        if (!(a && a !== document.body && inScope(a) && usable(a as HTMLElement))) {
          const el = startOf(next)
          if (el) focusEl(el)
          else if (prev) ring(null)
        }
      }
    }

    const emitPress = (target: Element, d: PadPressDetail) => {
      const e = new CustomEvent<PadPressDetail>(PAD_PRESS, { bubbles: true, cancelable: true, detail: d })
      target.dispatchEvent(e)
      return !e.defaultPrevented
    }
    const emitStick = (target: Element, d: PadStickDetail) => {
      const e = new CustomEvent<PadStickDetail>(PAD_STICK, { bubbles: true, cancelable: true, detail: d })
      target.dispatchEvent(e)
      return !e.defaultPrevented
    }

    const move = (dir: PadDir, from: HTMLElement) => {
      // in a row (data-pad-row) ←→ go to the previous / next control of the row, and stop at its ends
      const row = dir === "left" || dir === "right" ? from.closest("[data-pad-row]") : null
      if (row) {
        const items = controlsIn(row).filter(el => el.closest("[data-pad-row]") === row)
        const k = items.indexOf(from) + (dir === "left" ? -1 : 1)
        if (items[k]) focusEl(items[k])
        return
      }
      // ↓ out of a place that leads to another (data-pad-down: the name of a data-pad-zone), as the globe's header to the
      // list of cities
      const lead = dir === "down" ? from.closest("[data-pad-down]") : null
      const to = lead ? (scope ?? document).querySelector(`[data-pad-zone="${lead.getAttribute("data-pad-down")}"]`) : null
      if (to) { const el = zoneStart(to); if (el) { focusEl(el); return } }
      const list = controlsIn(scope).filter(el => el !== from)
      const i = spatialPick(boxOf(from), list.map(boxOf), dir)
      if (i >= 0) { focusEl(list[i]); return }
      // nothing further that way: what scrolls there shows a bit more
      const sp = scroller(from, dir === "up" || dir === "down" ? "y" : "x")
      if (sp) sp.scrollBy({ top: dir === "up" ? -sp.clientHeight / 3 : dir === "down" ? sp.clientHeight / 3 : 0, left: dir === "left" ? -sp.clientWidth / 3 : dir === "right" ? sp.clientWidth / 3 : 0, behavior: "smooth" })
    }
    const tabStep = (cur: HTMLElement | null, delta: number) => {
      const lists = [...(scope ?? document.body).querySelectorAll<HTMLElement>(TABLIST)].filter(l => shown(l) && !l.closest("[data-pad-skip], [data-pad-game]"))
      // the tabs of where the focus is: those it is on, else the first ones of its zone (a zone's own tabs are not the
      // page's: on the board LB/RB go to the next zone)
      const zoneOf = (el: Element | null | undefined) => el?.closest("[data-pad-zone]") ?? null
      const list = (cur?.closest(TABLIST) as HTMLElement | null) ?? lists.find(l => zoneOf(l) === zoneOf(cur))
      if (list && lists.includes(list)) {
        const tabs = [...list.querySelectorAll<HTMLElement>(TAB)].filter(t => t.closest(TABLIST) === list && shown(t) && !(t as HTMLButtonElement).disabled && t.getAttribute("aria-disabled") !== "true")
        if (tabs.length) {
          const t = tabs[cycle(tabs.findIndex(tabOn), tabs.length, delta)]
          t.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 }))
          t.click()
          focusEl(t)
          return true
        }
      }
      const zones = [...(scope ?? document.body).querySelectorAll<HTMLElement>("[data-pad-zone]")].filter(z => shown(z) && controlsIn(z).length)
      if (!zones.length) return false
      const el = zoneStart(zones[cycle(zones.indexOf(cur?.closest("[data-pad-zone]") as HTMLElement), zones.length, delta)])
      if (el) focusEl(el)
      return true
    }

    const press = (action: PadAction, repeat: boolean, pad: number, source: "button" | "stick") => {
      let cur = current()
      const dir = action === "up" || action === "down" || action === "left" || action === "right" ? action : null
      // nothing focused here yet: the first direction or A only puts the focus on the start of the place
      if (!cur && (dir || action === "a")) {
        if (repeat) return
        const el = startOf(scope)
        if (el) { focusEl(el); return }
      }
      if (!emitPress(cur ?? scope ?? document.body, { action, repeat, pad, source })) return
      cur = current()
      // a dropdown being chosen
      if (choosing) {
        const { el, from } = choosing
        if (dir === "up" || dir === "down") {
          const n = el.options.length
          for (let k = 1; k < n; k++) {
            const i = el.selectedIndex + (dir === "down" ? k : -k)
            if (i < 0 || i >= n) break
            const o = el.options[i]
            if (o.disabled || o.hasAttribute("data-skip")) continue
            el.selectedIndex = i
            el.dispatchEvent(new Event("change", { bubbles: true }))
            break
          }
          return
        }
        if (action === "a" || action === "b" || action === "start") {
          if (action === "b" && el.selectedIndex !== from) { el.selectedIndex = from; el.dispatchEvent(new Event("change", { bubbles: true })) }
          el.removeAttribute("data-pad-active")
          choosing = null
          return
        }
        if (dir) return
      }
      if (dir) {
        if (!cur) return
        const side = dir === "left" ? -1 : dir === "right" ? 1 : 0
        if (side && (isRange(cur) || isNumber(cur))) { stepInput(cur, side, false); return }
        if (side && isSlider(cur)) { sendKey(cur, side < 0 ? "ArrowLeft" : "ArrowRight"); return }
        move(dir, cur)
        return
      }
      switch (action) {
        case "a": {
          if (!cur || isTextField(cur) || isSlider(cur) || isRange(cur)) return
          if (cur instanceof HTMLSelectElement) { choosing = { el: cur, from: cur.selectedIndex }; cur.setAttribute("data-pad-active", ""); return }
          const role = cur.getAttribute("role")
          // (a menu or a list opens on its keys; a popover / dialog trigger opens on its click, below)
          if ((cur.hasAttribute("aria-haspopup") && cur.getAttribute("aria-haspopup") !== "dialog") || role === "combobox" || (role === "option" && cur.closest("[data-radix-select-viewport]"))) { sendKey(cur, "Enter"); return }
          if (role === "tab" || cur.matches("[data-pad-tab]")) cur.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 }))
          cur.click()
          return
        }
        case "b": {
          // out of a text field (the focus stays there for the gamepad)
          if (cur && isTextField(cur) && document.activeElement === cur) { cur.blur(); anchor = cur; ring(cur); return }
          // the page itself after a Select tap: back to the game
          if (!scope && game && manual) { manual = false; return }
          const close = scope ? [...scope.querySelectorAll<HTMLElement>("[data-pad-close]")].find(shown) : null
          if (close) { close.click(); return }
          sendKey(cur && !isTextField(cur) ? cur : scope ?? document.body, "Escape")
          return
        }
        case "y": {
          if (cur && (cur instanceof HTMLInputElement || cur instanceof HTMLTextAreaElement) && isTextField(cur)) { setValue(cur, ""); return }
          if (cur) sendKey(cur, "Delete")
          return
        }
        case "lb": case "rb": tabStep(cur, action === "lb" ? -1 : 1); return
        case "lt": case "rt": {
          const sign = action === "lt" ? -1 : 1
          if (cur && (isRange(cur) || isNumber(cur))) { stepInput(cur, sign, true); return }
          if (cur && isSlider(cur)) { if (!sendKey(cur, sign < 0 ? "PageDown" : "PageUp")) sendKey(cur, sign < 0 ? "ArrowLeft" : "ArrowRight", true); return }
          const sp = scrollerAt(cur ?? scope, scope, "y")
          if (sp) sp.scrollBy({ top: sign * sp.clientHeight * 0.85, behavior: "smooth" })
          return
        }
        case "start": {
          const main = [...(scope ?? document.body).querySelectorAll<HTMLElement>("[data-pad-start]")].find(el => shown(el) && !(el as HTMLButtonElement).disabled && !el.closest("[data-pad-skip]"))
          main?.click()
          return
        }
      }
    }

    const scrollBy = (sp: Element, dx: number, dy: number) => {
      // (a slow push still moves: the fractions add up)
      const rest = scrollRest.get(sp) ?? { x: 0, y: 0 }
      rest.x += dx; rest.y += dy
      const ix = Math.trunc(rest.x), iy = Math.trunc(rest.y)
      rest.x -= ix; rest.y -= iy
      scrollRest.set(sp, rest)
      if (ix || iy) sp.scrollBy(ix, iy)
    }

    const pressedAt = (gp: Gamepad, i: number) => { const b = gp.buttons[i]; return !!b && (b.pressed || b.value > 0.5) }

    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame)
      const now = ms / 1000, dt = Math.min(0.1, last ? now - last : 0)
      last = now
      const all = Array.from(navigator.getGamepads())
      const list = all.filter((g): g is Gamepad => !!g && g.connected)
      if (!list.length) { setPadCaptured([], all); return }
      const g = padGame()
      if (g !== game) { game = g; manual = false }
      if (now - scopeAt > 0.12) refreshScope(now)
      // Player 1's gamepad on a screen with a chicken
      const p1Pads = game?.pads()
      const p1 = game ? (p1Pads ? list.find(gp => p1Pads.includes(gp.index)) : list[0])?.index ?? null : null
      const listening = isChickenControlsListening()
      // a Select tap of Player 1's gamepad: Interface on (the focus on the header) or off
      if (p1 !== null && !listening) {
        const gp = list.find(x => x.index === p1)!
        const rs = Math.hypot(gp.axes[2] ?? 0, gp.axes[3] ?? 0) > 0.4
        if (selectTapStep(stateOf(p1).sel, pressedAt(gp, PAD_SELECT), rs || pressedAt(gp, PAD_R3), now)) {
          manual = !manual
          setPadMode(true)
          if (manual && !scope) { const el = startOf(null); if (el) focusEl(el) }
        }
      }
      const iface = !game ? list.map(gp => gp.index) : (scope || manual) && p1 !== null ? [p1] : []
      const on = p1 !== null && iface.includes(p1)
      if (game && p1On && !on) leave()
      p1On = on
      setPadCaptured(game ? iface : [], all)

      for (const gp of list) {
        const s = stateOf(gp.index)
        const inUi = iface.includes(gp.index)
        s.ls = stickDir(gp.axes[0] ?? 0, gp.axes[1] ?? 0, s.ls)
        const fired: [PadAction, boolean, "button" | "stick"][] = []
        let any = false
        for (const [b, action] of PAD_BUTTONS) {
          const button = pressedAt(gp, b)
          const viaStick = s.ls === action
          const r = repeatStep(rep(s, action), button || viaStick, now, REPEATS.has(action))
          if (r) { fired.push([action, r === "repeat", button ? "button" : "stick"]); if (r === "press") any = true }
        }
        // Select off a screen with a chicken: a press like the others (on such a screen it is the tap above)
        if (!game && selectTapStep(s.sel, pressedAt(gp, PAD_SELECT), false, now)) { fired.push(["select", false, "button"]); any = true }
        // (a press in Jogo counts too: a popup that opens next, as the portal's character select, takes the focus)
        if (any) setPadMode(true)
        if (!inUi || listening || document.hidden) continue
        if (fired.length) refreshScope(now)
        fired.forEach(([a, r, src]) => press(a, r, gp.index, src))
        // the sticks: whoever wants them (a drag), else the right one scrolls what the focus is in
        const target = current() ?? scope ?? document.body
        const ls = stickVector(gp.axes[0] ?? 0, gp.axes[1] ?? 0, 0.2), rs = stickVector(gp.axes[2] ?? 0, gp.axes[3] ?? 0, 0.2)
        if (ls) emitStick(target, { stick: "l", x: ls.x, y: ls.y, mag: ls.mag, dt, pad: gp.index })
        if (rs && emitStick(target, { stick: "r", x: rs.x, y: rs.y, mag: rs.mag, dt, pad: gp.index })) {
          const sp = scrollerAt(target, scope)
          if (sp) scrollBy(sp, rs.x * rs.mag * 1400 * dt, rs.y * rs.mag * 1400 * dt)
        }
      }
    }

    // ---------- the other inputs: the ring goes away until the next press of a gamepad ----------
    const offPad = (e: Event) => { if (e.isTrusted) setPadMode(false) }
    const onMove = (e: PointerEvent) => { if (e.isTrusted && Math.abs(e.movementX) + Math.abs(e.movementY) > 2) setPadMode(false) }
    // the focus moved by the page while the gamepad is in use (a popup focusing its field): the ring follows it
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target as HTMLElement
      if (padMode && t !== ringed && t.matches?.(FOCUSABLE) && usable(t)) {
        ring(t)
        anchor = t
        // (focus that a popup or the page moved itself counts as where the gamepad was there)
        kept.set(t.closest(SCOPE) ?? document.body, t)
      }
    }
    const onFocusOut = (e: FocusEvent) => {
      if (choosing && e.target === choosing.el) { choosing.el.removeAttribute("data-pad-active"); choosing = null }
    }
    let running = false
    const start = () => { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame) }
    const stop = () => {
      if (Array.from(navigator.getGamepads()).some(g => g && g.connected)) return
      running = false
      cancelAnimationFrame(raf)
      setPadCaptured([])
      setPadMode(false)
    }
    window.addEventListener("gamepadconnected", start)
    window.addEventListener("gamepaddisconnected", stop)
    window.addEventListener("pointerdown", offPad, true)
    window.addEventListener("keydown", offPad, true)
    window.addEventListener("touchstart", offPad, true)
    window.addEventListener("pointermove", onMove, true)
    document.addEventListener("focusin", onFocusIn)
    document.addEventListener("focusout", onFocusOut)
    if (Array.from(navigator.getGamepads()).some(g => g && g.connected)) start()
    return () => {
      running = false
      cancelAnimationFrame(raf)
      window.removeEventListener("gamepadconnected", start)
      window.removeEventListener("gamepaddisconnected", stop)
      window.removeEventListener("pointerdown", offPad, true)
      window.removeEventListener("keydown", offPad, true)
      window.removeEventListener("touchstart", offPad, true)
      window.removeEventListener("pointermove", onMove, true)
      document.removeEventListener("focusin", onFocusIn)
      document.removeEventListener("focusout", onFocusOut)
      setPadCaptured([])
    }
  }, [])
  return null
}
