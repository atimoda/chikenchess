// Each race (skin) of the character selection has its own Especialidade: its class's (CLASS_DEX, the base race's)
// with a light nudge, a few levels moved between the categories of a diagram after what the real animal (or the
// skin's theme) does better or worse than the class's base race. Kept as nudges, not whole numbers, so a race follows
// its class when the class is tuned. The code's nudges are below; the admin's "Salvar no game" on a race saves its own
// (part 'classDex', key `races`, only the races that differ from the code's), which RACE_NUDGES follows.
import { liveDefault } from '../game-defaults'
import { apportion, DEX_MAX, isLevels, levelsOfShares, oldShares } from './dexterity'
import { CHAR_CLASSES, CODE_CLASS_DEX, SPECIALTIES, charClass, classDex, classDexOver, classOfBreed, type CharClassId, type ClassDex, type SpecialtyId } from './character-pick'

export type RaceNudge = Partial<Record<SpecialtyId, number[]>>
type FullNudge = Record<SpecialtyId, number[]>

// levels added to (or taken from) each category of the class's diagrams, each diagram adding up to 0.
// Instrumentos: Sopros, Cordas, Teclas, Percussão · Armas: Leves, Pesadas, Utilitárias · Habilidades: Healer, Crowd
// Control, Tank, Fragger. Where a category is already at Virtuoso what it would gain stays with the others. A diagram
// left out is the class's.
// (29/12/2026: worked out from the percentages the game had, with the ones the admin had saved for the people)
export const CODE_RACE_NUDGES: Record<string, RaceNudge> = {
  // ---------- Chi (base: Chi Caipira, the hardy free-range hen, a good mother) ----------
  // guinea fowl: the loudest alarm call of the yard, a fast runner and flier that hunts ticks and snakes and mobs
  // them with the flock; a careless mother
  angola: { instruments: [1, 0, 0, -1], roles: [-1, 0, 0, 1] },
  // Japanese long-tailed rooster: docile and sedentary (the tail keeps him on the perch, hardly flies); the tail's
  // reach; koto and shamisen
  onagadori: { instruments: [0, 1, 0, -1], weapons: [-1, 0, 1], roles: [1, 0, 0, -1] },
  // Silkie: the broodiest hen there is (adopts any egg), docile, cannot fly; soft as a pad
  sedosa: { instruments: [0, 0, 1, -1], roles: [1, 0, 0, -1] },
  // Polish: the crest hides the view (skittish, worse aim) and draws every eye; Chopin's polonaise
  polonesa: { instruments: [0, 0, 1, -1] },
  // Sebright: a true bantam, tiny, flighty and a strong flier; a poor brooder; delicate laced feathers
  sebright: { instruments: [0, 1, 0, -1], roles: [-1, 0, 0, 1] },
  // Ayam Cemani: all black, the ritual bird of Java, alert and flighty; gamelan (gongs and metallophones)
  cemani: { instruments: [0, -1, 1, 0], roles: [-1, 0, 0, 1] },
  // Chisograph: the Caipira printed in risograph: the press's beat, layered inks
  riso: { instruments: [0, -1, 1, 0] },
  // Chi Tech: organic tech (leaves and circuits): synths and gadgets, a grower more than a hunter
  'chi-tech': { instruments: [0, 0, 1, -1], roles: [1, 0, 0, -1] },
  // Chiridescense: holographic shimmer that dazzles; glassy synth pads
  chiridescense: { instruments: [0, 0, 1, -1] },
  // Chy Gradients: dirty, grainy, acid: grunge drums and distorted strings, heavier hits
  'chy-gradients': { weapons: [1, 0, -1], roles: [-1, 0, 0, 1] },
  // Asian Chic: oriental couture: guzheng, erhu and dizi; the fan
  'asian-chic': { instruments: [0, 1, 1, -2] },
  // Chigzhel: Russian Gzhel porcelain: balalaika, domra and zhaleika; graceful, not a fighter
  chigzhel: { instruments: [0, 1, 0, -1], roles: [1, 0, 0, -1] },
  // Chi Estreia: the opening night, in tails: bowed strings and the baton; composed, not a fighter
  'chi-estreia': { instruments: [0, 1, 0, -1] },
  // Chi Valsa: a ball gown and three beats: strings and winds, light on her feet, no digger
  'chi-valsa': { instruments: [0, 1, 0, -1] },

  // ---------- Pig (base: the pink domestic pig) ----------
  // Hampshire: lean and muscular, active, hardy forager; American rock drums
  'porco-hampshire': { weapons: [1, 0, -1] },
  // Mangalica: the woolly Hungarian lard pig, fat, cold-hardy and calm; cimbalom and gypsy violin
  'porco-mangalica': { roles: [0, -1, 1, 0] },
  // Porco capitalista: the piggy bank: money and cards, controls the market; the cash register's keys
  'porco-capitalista': { instruments: [0, 0, 1, -1], weapons: [0, -1, 1], roles: [0, 1, -1, 0] },

  // ---------- Ken (base: the red fox) ----------
  // silver fox: a red fox in black and silver (the tame foxes of Belyaev's farm): a little friendlier
  'raposa-prateada': { roles: [0, 1, 0, -1] },
  // marble fox: a bred colour of the red fox, striking to see
  'raposa-marmorizada': { roles: [0, 1, 0, -1] },
  // Arctic fox: the warmest coat of all (−50 °C), walks thousands of km, the biggest litters, both parents raise
  // them; Inuit drum dance
  'raposa-artico': { instruments: [0, -1, 0, 1], roles: [0, 0, 1, -1] },
  // grey fox: climbs trees, agile and omnivorous
  'raposa-cinzenta': { roles: [0, 1, -1, 0] },
  // corsac: the steppe fox, social (shares dens, hunts in small packs in winter), a slow runner but a good climber,
  // goes long without food or water; the dombra
  'raposa-corsac': { roles: [0, 1, 0, -1] },
  // Tibetan fox: square-faced, low and solid on the high plateau, hunts pikas in pairs and behind the brown bears;
  // the dungchen horns
  'raposa-tibetana': { instruments: [1, -1, 0, 0], weapons: [1, 0, -1], roles: [-1, 1, 1, -1] },
  // fennec: the smallest canid, huge ears that hear prey under the sand, leaps far and high
  'raposa-feneco': { instruments: [-1, 0, 0, 1], weapons: [1, -1, 0], roles: [0, 1, -1, 0] },
  // desert fox: slim and quick, bears the heat and long thirst; the ney flute
  'raposa-deserto': { instruments: [1, -1, 0, 0], weapons: [1, -1, 0], roles: [-1, 1, 0, 0] },
  // bat-eared fox: eats termites (hears them under the ground), very social, the males raise the pups
  'raposa-morcego': { roles: [0, 1, 0, -1] },

  // ---------- Muié and Homi (base: the grown-up woman and man) ----------
  // zombies: slow, hard to put down, come in hordes, no breath to blow; thumping drums, the horror organ
  'humano-mulher-zumbi': { weapons: [-3, 3, 0], roles: [-1, 4, -1, -2] },
  'humano-homem-zumbi': { instruments: [0, 2, 0, -2], weapons: [-2, -2, 4], roles: [3, -2, 1, -2] },
  // children: small, quick and restless; the school recorder
  'humano-menina': { instruments: [3, -1, -1, -1], weapons: [-2, -2, 4], roles: [0, 0, -1, 1] },
  'humano-menino': { instruments: [1, 0, 0, -1], weapons: [1, -1, 0], roles: [0, 0, -1, 1] },
  // the children's zombies: a little of both
  'humano-menina-zumbi': { instruments: [6, -1, -4, -1], weapons: [-3, -1, 4], roles: [-2, -1, -1, 4] },
  'humano-menino-zumbi': { instruments: [0, 4, 0, -4], weapons: [3, -2, -1], roles: [4, -1, -2, -1] },
}

const isBase = (breed: string) => charClass(classOfBreed(breed)).base === breed
// a nudge as saved: whole numbers, one per category (a missing or broken diagram: none)
function nudgeOver(raw: unknown, fallback: RaceNudge = {}): FullNudge {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return Object.fromEntries(SPECIALTIES.map(s => {
    const v = r[s.id] ?? fallback[s.id]
    return [s.id, Array.isArray(v) && v.length === s.cats.length && v.every(x => typeof x === 'number' && Number.isFinite(x))
      ? v.map(x => Math.round(x)) : new Array(s.cats.length).fill(0)]
  })) as FullNudge
}

// a part saved in percentages (before 29/12/2026): its races' nudges, points over the class's percentages, as levels
// over the class's levels; null: the part is already in levels
function oldNudges(raw: unknown, races: Record<string, unknown>): Record<string, unknown> | null {
  const part = (raw && typeof raw === 'object' ? raw : {}) as Record<string, Record<string, unknown> | undefined>
  const shares = (id: CharClassId, s: SpecialtyId, n: number) => {
    const v = part[id]?.[s]
    return Array.isArray(v) && v.length === n && !isLevels(v, n) ? oldShares(v) : null
  }
  if (!CHAR_CLASSES.some(c => SPECIALTIES.some(s => shares(c.id, s.id, s.cats.length)))) return null
  const classes = classDexOver(raw)
  return Object.fromEntries(Object.entries(races).filter(([, n]) => n && typeof n === 'object').map(([breed, n]) => {
    const id = classOfBreed(breed), points = nudgeOver(n)
    return [breed, Object.fromEntries(SPECIALTIES.flatMap(s => {
      const base = shares(id, s.id, s.cats.length)
      if (!base || !Array.isArray((n as Record<string, unknown>)[s.id])) return []
      const levels = levelsOfShares(base.map((x, i) => Math.max(0, Math.min(50, x + points[s.id][i]))))
      return [[s.id, levels.map((x, i) => x - classes[id][s.id][i])]]
    }))]
  }))
}

/** The races' nudges as the part 'classDex' reads (key `races`): the saved ones, else the code's. */
export function raceNudgesOver(raw: unknown): Record<string, FullNudge> {
  const file = ((raw && typeof raw === 'object' ? (raw as { races?: unknown }).races : null) ?? {}) as Record<string, unknown>
  const saved = oldNudges(raw, file) ?? file
  const ids = new Set([...Object.keys(CODE_RACE_NUDGES), ...Object.keys(saved)])
  return Object.fromEntries([...ids].filter(id => CHAR_CLASSES.some(c => c.id === classOfBreed(id)) && !isBase(id))
    .map(id => [id, saved[id] && typeof saved[id] === 'object' ? nudgeOver(saved[id], CODE_RACE_NUDGES[id]) : nudgeOver(CODE_RACE_NUDGES[id])]))
}
/** The game's nudge of each race: the saved one, else the code's (kept current in place). */
export const RACE_NUDGES: Record<string, FullNudge> = liveDefault('classDex', CODE_CLASS_DEX, raceNudgesOver)

/** A class's diagram with a nudge: each category moved (kept from Desastre to Virtuoso), then made to add up again. */
export function nudged(base: number[], nudge: number[]): number[] {
  return apportion(base.map((x, i) => Math.max(0, Math.min(DEX_MAX, x + (nudge[i] ?? 0)))))
}
/** A race's Especialidade de fábrica: its class's (the base race's own) with the race's nudge (a copy). */
export function raceDex(breed: string): Record<SpecialtyId, number[]> {
  const base = classDex(classOfBreed(breed))
  const n = RACE_NUDGES[breed]
  if (!n || isBase(breed)) return base
  return Object.fromEntries(SPECIALTIES.map(s => [s.id, nudged(base[s.id], n[s.id])])) as Record<SpecialtyId, number[]>
}
/** The nudge that turns the race's class diagrams into these (what "Salvar no game" keeps for a race). */
export const nudgeOf = (breed: string, dex: Record<SpecialtyId, number[]>): FullNudge => {
  const base = classDex(classOfBreed(breed))
  return Object.fromEntries(SPECIALTIES.map(s => [s.id, s.cats.map((_, i) => (dex[s.id]?.[i] ?? 0) - base[s.id][i])])) as FullNudge
}

const sameNudge = (a: FullNudge, b: FullNudge) => SPECIALTIES.every(s => a[s.id].every((v, i) => v === b[s.id][i]))
/** The part 'classDex' as saved: the classes whole and, under `races`, only the races whose nudge differs from the
 *  code's. */
export function classDexFile(classes: unknown, races: Record<string, FullNudge>): ClassDex & { races?: Record<string, FullNudge> } {
  const code = raceNudgesOver(null)
  const diff = Object.fromEntries(Object.entries(races).filter(([id, n]) => !code[id] || !sameNudge(code[id], n)))
  return Object.keys(diff).length ? { ...classDexOver(classes), races: diff } : classDexOver(classes)
}
/** How the part reads for its changes: the classes and every race's nudge. */
export const classDexRead = (raw: unknown) => ({ ...classDexOver(raw), races: raceNudgesOver(raw) })
/** The part with this race's nudge in place of its own (the classes as they are). */
export const classDexWithRace = (raw: unknown, breed: string, dex: Record<SpecialtyId, number[]>) =>
  classDexFile(raw, { ...raceNudgesOver(raw), [breed]: nudgeOf(breed, dex) })
/** Whether a race is its class's base (its Especialidade is the class's). */
export const isBaseRace = isBase
