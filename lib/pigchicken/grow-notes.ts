// The notes a Filhote gets back to be an adult again (docs/mechanics/patio/grow-notes.md): what is left of its music
// bar flies out of it, one note for each share, and floats around. Touching one takes it in; left alone for a while
// they come to it by themselves, so nobody is ever stuck as a Filhote. Pure: the Pátio says where it is and how many
// are missing, and gets each note taken.
export type GrowNote = { id: number; i: number; x: number; y: number; fromX: number; fromY: number; toX: number; toY: number; t: number; color: string }
export type GrowNotesIO = {
  on: boolean; missing: number // a Filhote now, and how many notes its bar still wants
  x: number; y: number; scale: number // its feet
  l: number; r: number // how far the map goes
  color: (i: number) => string
  take: (n: GrowNote) => void
}

/** s they take to fly out · s they float before they come back (each one a little later) · px/s they come at first */
export const GROW_OUT = 0.8, GROW_WAIT = 9, GROW_NEXT = 1.1, GROW_BACK = 150
const REACH = 58, MIDDLE = 34, FIRST = 170, NEXT = 95, EDGE = 60

export function createGrowNotes() {
  let notes: GrowNote[] = [], nextId = 1
  return {
    get notes(): readonly GrowNote[] { return notes },
    step(dt: number, io: GrowNotesIO) {
      const want = io.on ? Math.max(1, io.missing) : 0
      // (the bar filled in some other way: a note sent back, a friend's instrument)
      if (notes.length > want) notes = notes.slice(0, want)
      const cx = io.x, cy = io.y - MIDDLE * io.scale
      while (notes.length < want) {
        const i = notes.length, side = i % 2 ? -1 : 1, away = FIRST + i * NEXT
        // (against the end of the map, they go to the other side)
        const to = io.x + side * away, toX = to < io.l + EDGE || to > io.r - EDGE ? io.x - side * (away + NEXT / 2) : to
        notes.push({ id: nextId++, i, x: cx, y: cy, fromX: cx, fromY: cy, toX: Math.max(io.l + EDGE, Math.min(io.r - EDGE, toX)), toY: cy - (i % 3) * 34, t: 0, color: io.color(i) })
      }
      for (const n of [...notes]) {
        n.t += dt
        if (n.t < GROW_OUT) {
          const u = n.t / GROW_OUT, e = 1 - (1 - u) ** 2
          n.x = n.fromX + (n.toX - n.fromX) * e; n.y = n.fromY + (n.toY - n.fromY) * e - Math.sin(Math.PI * u) * 120
          continue
        }
        const dx = cx - n.x, dy = cy - n.y, d = Math.hypot(dx, dy) || 1, home = n.t - GROW_WAIT - n.i * GROW_NEXT
        if (d < REACH) { notes.splice(notes.indexOf(n), 1); io.take(n); return }
        if (home > 0) { const go = Math.min(d, (GROW_BACK + home * 260) * dt); n.x += dx / d * go; n.y += dy / d * go }
      }
    },
  }
}
export type GrowNotes = ReturnType<typeof createGrowNotes>
