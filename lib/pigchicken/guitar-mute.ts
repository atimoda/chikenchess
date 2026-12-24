// The Violão's reload: one slap on muted strings (the hand falling on them), once, as the reload starts, however many
// shots it brings back. lib/pigchicken/sfx.ts plays the recordings (accent-1 … in
// public/samples/chicken-guitar-mute-v1, cut by scripts/prepare-guitar-mute-recordings.py).

/** How many recordings of the slap the bank has. */
export const MUTE_TAKES = 6
/** Its loudness (the recordings are all brought to the same peak). */
export const MUTE_GAIN = 0.32
