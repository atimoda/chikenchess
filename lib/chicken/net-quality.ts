// The connection to the online Pátio's game server, as the header's signal icon shows it. The browser pings the
// server once a second (Colyseus answers its PING itself) and counts the world snapshots ('w', 20 a second while
// there is someone else in the lobby). Pure: the probes and the arrival times come in, the numbers and the bars go
// out; online-room.ts keeps the meter running while a room is joined.

/** one ping: when it was sent and its round trip in ms, or null when no answer came in time (lost) */
export type NetProbe = { at: number; rtt: number | null }

export type NetQuality = {
  // round trip in ms: the mean of the last answered pings (null before the first answer)
  ping: number | null
  // how much the round trip varies: the mean difference between consecutive answers, in ms
  jitter: number | null
  // share of the recent pings with no answer, 0 to 1 (null before the first ping is settled)
  loss: number | null
  // world snapshots received per second (null while nobody else is in the lobby to send them)
  rate: number | null
  // 1 to 3 arcs of the icon (0 while nothing is measured yet)
  bars: 0 | 1 | 2 | 3
}

export const PING_EVERY_MS = 1000
// a ping with no answer after this long counts as lost
export const PING_LOST_MS = 3000
// how many probes the loss counts over; ping and jitter use the last answered ones
export const PROBES_KEPT = 30
const PING_MEAN_OF = 5
const JITTER_OF = 10
// snapshots are counted over this window
export const RATE_WINDOW_MS = 2000

/** the arcs for a round trip and a loss: 3 up to 100 ms, 2 up to 200 ms, 1 above; losing 5% or more of the pings
 * takes one arc away, 15% or more leaves one */
export function signalBars(ping: number, loss: number): 1 | 2 | 3 {
  let bars: 1 | 2 | 3 = ping <= 100 ? 3 : ping <= 200 ? 2 : 1
  if (loss >= 0.15) bars = 1
  else if (loss >= 0.05 && bars > 1) bars = (bars - 1) as 1 | 2
  return bars
}

/** the numbers of the latest probes (oldest first) and snapshot arrivals (ms, same clock as now) */
export function netQuality(probes: readonly NetProbe[], snapshots: readonly number[], now: number): NetQuality {
  const settled = probes.slice(-PROBES_KEPT)
  const answered = settled.flatMap(p => (p.rtt === null ? [] : [p.rtt]))
  const recent = answered.slice(-PING_MEAN_OF)
  const ping = recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : null
  const span = answered.slice(-(JITTER_OF + 1))
  let jitter: number | null = null
  if (span.length >= 2) {
    let sum = 0
    for (let i = 1; i < span.length; i++) sum += Math.abs(span[i] - span[i - 1])
    jitter = Math.round(sum / (span.length - 1))
  }
  const loss = settled.length ? settled.filter(p => p.rtt === null).length / settled.length : null
  const inWindow = snapshots.filter(at => at > now - RATE_WINDOW_MS && at <= now).length
  const rate = inWindow ? Math.round(inWindow / (RATE_WINDOW_MS / 1000)) : null
  let bars: NetQuality['bars'] = ping === null ? 0 : signalBars(ping, loss ?? 0)
  // the latest ping went unanswered: the connection is stalling now, whatever the mean says
  if (settled.length && settled[settled.length - 1].rtt === null) bars = 1
  return { ping, jitter, loss, rate, bars }
}

export type NetMeter = {
  start: (ping: (answer: (ms: number) => void) => void) => void
  stop: () => void
  snapshot: (at?: number) => void
  read: () => NetQuality
  subscribe: (fn: () => void) => () => void
}

const EMPTY: NetQuality = { ping: null, jitter: null, loss: null, rate: null, bars: 0 }

/** pings once a second through `ping` (one at a time: the Colyseus client keeps a single answer callback) and keeps
 * the numbers for the icon, telling the subscribers after every ping */
export function createNetMeter(clock: () => number = () => performance.now()): NetMeter {
  let probes: NetProbe[] = []
  let arrivals: number[] = []
  let quality = EMPTY
  let timer: ReturnType<typeof setInterval> | null = null
  let pending: { at: number } | null = null
  const listeners = new Set<() => void>()
  const publish = () => {
    quality = netQuality(probes, arrivals, clock())
    listeners.forEach(fn => fn())
  }
  const settle = (p: NetProbe) => {
    probes.push(p)
    if (probes.length > PROBES_KEPT) probes = probes.slice(-PROBES_KEPT)
    publish()
  }
  const stop = () => {
    if (timer) clearInterval(timer)
    timer = null; pending = null; probes = []; arrivals = []
    quality = EMPTY
    listeners.forEach(fn => fn())
  }
  return {
    start(ping) {
      stop()
      const tick = () => {
        const now = clock()
        if (pending) {
          if (now - pending.at < PING_LOST_MS) { publish(); return }
          settle({ at: pending.at, rtt: null })
          pending = null
        }
        const mine = { at: now }
        pending = mine
        ping(ms => {
          if (pending !== mine) return
          pending = null
          settle({ at: mine.at, rtt: Math.max(0, ms) })
        })
      }
      tick()
      timer = setInterval(tick, PING_EVERY_MS)
    },
    stop,
    snapshot(at = clock()) {
      arrivals.push(at)
      const old = at - RATE_WINDOW_MS
      if (arrivals.length > 64 || arrivals[0] <= old) arrivals = arrivals.filter(t => t > old)
    },
    read: () => quality,
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn) } },
  }
}
