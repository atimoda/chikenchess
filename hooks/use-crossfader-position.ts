"use client"

import { useEffect, useState } from "react"

export type CrossfaderPosition = "board" | "mixer"
const KEY = "chickenchess:crossfader-position:v1"
const EVENT = "chickenchess:crossfader-position"

export function useCrossfaderPosition() {
  const [position, setPosition] = useState<CrossfaderPosition>("board")
  useEffect(() => {
    const read = () => {
      try {
        const stored = localStorage.getItem(KEY)
        setPosition(stored === "mixer" ? "mixer" : "board")
      } catch {
        /* Keep the session default when storage is unavailable. */
      }
    }
    read()
    window.addEventListener("storage", read)
    window.addEventListener(EVENT, read)
    return () => {
      window.removeEventListener("storage", read)
      window.removeEventListener(EVENT, read)
    }
  }, [])
  const update = (value: CrossfaderPosition) => {
    setPosition(value)
    try {
      localStorage.setItem(KEY, value)
      window.dispatchEvent(new window.Event(EVENT))
    } catch {
      /* The choice still works for this session. */
    }
  }
  return [position, update] as const
}
