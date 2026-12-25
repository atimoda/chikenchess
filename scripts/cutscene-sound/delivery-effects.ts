// What is heard of everything that moves in "A entrega", at the instant it moves (beats.ts and the scenes), from the
// side of the picture it is on. The hens speak with the game's own voices; nobody says a word.
import type { Desk } from './desk'
import { above, chase, dawn } from './delivery-chase'
import { doorstep, glass, pistol } from './delivery-doorstep'
import { ride, street, windows } from './delivery-evening'

export function effects(d: Desk) { windows(d); ride(d); street(d); doorstep(d); pistol(d); glass(d); chase(d); above(d); dawn(d) }
