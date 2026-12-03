"use client"

// The make of the connected gamepad (Xbox / PlayStation): its buttons are named and drawn after it. One reader for
// every component that shows them; a gamepad shows up to the browser after its first press.
import { useSyncExternalStore } from "react"
import { padStyleAt, type PadStyle } from "@/lib/chicken/controls"

let style: PadStyle = "xbox"
const listeners = new Set<() => void>()
let timer = 0
const read = () => {
  const next = padStyleAt()
  if (next === style) return
  style = next
  listeners.forEach(f => f())
}
function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) {
    read()
    timer = window.setInterval(read, 1000)
    window.addEventListener("gamepadconnected", read)
    window.addEventListener("gamepaddisconnected", read)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size) return
    window.clearInterval(timer)
    window.removeEventListener("gamepadconnected", read)
    window.removeEventListener("gamepaddisconnected", read)
  }
}
const idle = () => () => {}

// `active` false: nothing is read (a closed panel)
export function usePadStyle(active = true): PadStyle {
  return useSyncExternalStore(active ? subscribe : idle, () => style, () => "xbox")
}
