// The background music gives way: while anything holds it (the lobby, where the kits' notes are heard), it goes on in
// silence, and comes back when the last one lets go. Apart from the player so that who holds it loads no sound code.
let holds = 0
const listeners = new Set<() => void>()
const changed = () => listeners.forEach(l => l())

/** Silences the scores until the returned function is called. */
export function holdScores() {
  let on = true
  holds++; changed()
  return () => { if (on) { on = false; holds--; changed() } }
}
export const scoresHeld = () => holds > 0
export const subscribeHold = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
