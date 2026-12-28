// The instruments a performer sits at, as furniture: sizes in the chickens' own units (1 at size 1), from the left end
// of the bench at the ground. Whoever plays faces right. The drawing: components/chicken/score-fixtures.tsx.
export type Fixture = {
  // the whole set (bench and instrument)
  w: number; h: number
  // where the player's feet are, along it
  seat: number
  // the instrument alone (what is clicked, and a platform to stand on): its left end, its width and the height of the part to stand on
  from: number; body: number; deck: number
  // each wing over the keys, from the shoulder; how far it goes down on a key and along the keyboard
  hands: { front: { x: number; y: number }; back: { x: number; y: number }; dip: number; sway: number }
}
export type FixtureId = 'organ'
export const FIXTURES: Record<FixtureId, Fixture> = {
  organ: { w: 206, h: 196, seat: 32, from: 92, body: 114, deck: 184, hands: { front: { x: 58, y: 42 }, back: { x: 66, y: 36 }, dip: 5, sway: 5 } },
}

/** The pipe that sounds for a note, among `count` from the lowest to the highest of the part. */
export const pipeOf = (midi: number, low: number, high: number, count: number) => Math.max(0, Math.min(count - 1, Math.round((midi - low) / Math.max(1, high - low) * (count - 1))))

/** The two hands of a chord: below and above the middle of the keyboard (one note alone is one hand's). */
export function handsOf(keys: number[], middle: number): { left: number[]; right: number[] } {
  return { left: keys.filter(k => k < middle), right: keys.filter(k => k >= middle) }
}
