'use client'

import { useSyncExternalStore } from 'react'
import type { MusicPulseMonitor } from '@/lib/music/monitor'

export function MusicPulseOverlay({ monitor, variant = 'game', orientation = 'white', files = 8, ranks = 8 }: { monitor: MusicPulseMonitor; files?: number; ranks?: number; variant?: 'game' | 'creative'; orientation?: 'white' | 'black' }) {
  const pulses = useSyncExternalStore(monitor.subscribe, monitor.getSnapshot, monitor.getServerSnapshot)
  return pulses.map(pulse => {
    const file = pulse.square.charCodeAt(0) - 97
    const rank = Number(pulse.square[1])
    if (file >= files || rank > ranks) return null
    return <span
      key={pulse.square}
      data-musical-pulse={pulse.square}
      aria-hidden="true"
      className="absolute pointer-events-none"
      style={{
        left: `${(orientation === "black" ? files - 1 - file : file) * 100 / files}%`, top: `${(orientation === "black" ? rank - 1 : ranks - rank) * 100 / ranks}%`, width: `${100 / files}%`, height: `${100 / ranks}%`, zIndex: 30,
        ...(variant === 'creative'
          ? { background: 'rgba(174, 189, 101, .72)', boxShadow: 'inset 0 0 0 2px #d9ef9e' }
          : { border: '2px solid rgb(165 243 252)', background: 'rgb(165 243 252 / .2)', borderRadius: '.25rem', transform: 'scale(.86)' }),
      }}
    />
  })
}
