// How much a musical note does (docs/mechanics/patio/note-force.md). Every barra de música is the same size, whoever it
// belongs to: an alien's, a zombie's, a fallen robot's and the players'. Every note takes or gives the same amount,
// whatever plays it: one number for the notas de ataque and one for the notas de defesa, both of the Pátio.
export const MUSIC_BAR = 100
// (three notes leave it a hair short: the fourth one fills it)
export const NOTE_FORCE = { min: 0, max: MUSIC_BAR, step: 1, default: 33 } as const
export type NoteForces = { attack: number; defense: number }
export const NOTE_FORCES: NoteForces = { attack: NOTE_FORCE.default, defense: NOTE_FORCE.default }

/** what a rebated note becomes, by the item that sent it back (Itens → Rebate → Nota rebatida vira) */
export const REBATE_KINDS = ['attack', 'defense'] as const
export type RebateKind = (typeof REBATE_KINDS)[number]
export const isRebateKind = (v: unknown): v is RebateKind => REBATE_KINDS.includes(v as RebateKind)
