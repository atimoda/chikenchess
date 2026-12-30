// The instruments a performer sits at, as furniture: sizes in the chickens' own units (1 at size 1), from the left end
// of the bench at the ground. Whoever plays faces right. The drawing: components/chicken/score-fixtures.tsx.
export type Fixture = {
  // the whole set (bench and instrument)
  w: number; h: number
  // where the player's feet are, along it
  seat: number
  // the instrument alone (what is clicked): its left end, its width and the height of its highest part
  from: number; body: number; deck: number
  // its outline, clockwise, as drawn (from the set's top left corner): what the chickens stand on and climb
  outline: [number, number][]
  // each wing over the keys, from the shoulder; how far it goes down on a key and along the keyboard
  hands: { front: { x: number; y: number }; back: { x: number; y: number }; dip: number; sway: number }
}
export type FixtureId = 'organ' | 'piano'
const keyboard = {
  w: 206, h: 196, seat: 32, from: 92, body: 114,
  hands: { front: { x: 58, y: 42 }, back: { x: 66, y: 36 }, dip: 5, sway: 5 },
}
export const FIXTURES: Record<FixtureId, Fixture> = {
  organ: {
    ...keyboard, deck: 184,
    // the crown goes down from the longest pipe to the shortest
    outline: [[96, 17], [105, 12], [110, 13], [198, 58], [205, 65], [206, 196], [96, 196]],
  },
  piano: {
    ...keyboard, deck: 126,
    outline: [[94, 70], [204, 107], [206, 136], [195, 140], [195, 196], [184, 196], [182, 140], [115, 140], [114, 196], [102, 196], [100, 140], [92, 136]],
  },
}

/** The outline in the pixels of the instrument's own box (from `from`, `deck` high) at a size: `data-chicken-shape`. */
export const outlineShape = ({ h, from, deck, outline }: Fixture, size: number) =>
  outline.map(([x, y]) => `${((x - from) * size).toFixed(2)},${((y - (h - deck)) * size).toFixed(2)}`).join(' ')

/** The pipe that sounds for a note, among `count` from the lowest to the highest of the part. */
export const pipeOf = (midi: number, low: number, high: number, count: number) => Math.max(0, Math.min(count - 1, Math.round((midi - low) / Math.max(1, high - low) * (count - 1))))

/** The two hands of a chord: below and above the middle of the keyboard (one note alone is one hand's). */
export function handsOf(keys: number[], middle: number): { left: number[]; right: number[] } {
  return { left: keys.filter(k => k < middle), right: keys.filter(k => k >= middle) }
}
