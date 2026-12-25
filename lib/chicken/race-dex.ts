// Each race (skin) of the character selection has its own Especialidade: its class's (CLASS_DEX, the base race's)
// with a light nudge, a few points moved between the categories of a diagram after what the real animal (or the
// skin's theme) does better or worse than the class's base race. Kept as nudges, not whole numbers, so a race follows
// its class when the class is tuned. The code's nudges are below; the admin's "Salvar no game" on a race saves its own
// (part 'classDex', key `races`, only the races that differ from the code's), which RACE_NUDGES follows.
import { liveDefault } from '../game-defaults'
import { apportion, DEX_MAX, DEX_TOTAL } from './dexterity'
import { CHAR_CLASSES, CODE_CLASS_DEX, SPECIALTIES, charClass, classDex, classDexOver, classOfBreed, type ClassDex, type SpecialtyId } from './character-pick'

export type RaceNudge = Partial<Record<SpecialtyId, number[]>>
type FullNudge = Record<SpecialtyId, number[]>

// points added to (or taken from) each category of the class's diagrams, each diagram adding up to 0.
// Instrumentos: Sopros, Cordas, Teclas, Percussão · Armas: Leves, Pesadas, Utilitárias · Habilidades: Healer, Crowd
// Control, Tank, Fragger. Where a category is already at Virtuoso (50%) what it would gain stays with the others.
export const CODE_RACE_NUDGES: Record<string, RaceNudge> = {
  // ---------- Chi (base: Chi Caipira, the hardy free-range hen, a good mother) ----------
  // guinea fowl: the loudest alarm call of the yard, a fast runner and flier that hunts ticks and snakes and mobs
  // them with the flock; a careless mother
  angola: { instruments: [6, -3, 0, -3], roles: [-6, 3, 0, 3] },
  // Japanese long-tailed rooster: docile and sedentary (the tail keeps him on the perch, hardly flies); the tail's
  // reach; koto and shamisen
  onagadori: { instruments: [0, 4, 0, -4], weapons: [-5, 0, 5], roles: [0, 4, 2, -6] },
  // Silkie: the broodiest hen there is (adopts any egg), docile, cannot fly; soft as a pad
  sedosa: { instruments: [0, 0, 4, -4], weapons: [-4, 0, 4], roles: [3, 2, 1, -6] },
  // Polish: the crest hides the view (skittish, worse aim) and draws every eye; Chopin's polonaise
  polonesa: { instruments: [-3, 0, 6, -3], weapons: [-5, 3, 2], roles: [-3, 4, 2, -3] },
  // Sebright: a true bantam, tiny, flighty and a strong flier; a poor brooder; delicate laced feathers
  sebright: { instruments: [2, 3, 0, -5], weapons: [0, -3, 3], roles: [-4, 1, 0, 3] },
  // Ayam Cemani: all black, the ritual bird of Java, alert and flighty; gamelan (gongs and metallophones)
  cemani: { instruments: [-3, -4, 2, 5], weapons: [-2, -3, 5], roles: [-5, 2, 0, 3] },
  // Chisograph: the Caipira printed in risograph: the press's beat, layered inks
  riso: { instruments: [0, -3, 0, 3], weapons: [0, -3, 3], roles: [-2, 2, 0, 0] },
  // Chi Tech: organic tech (leaves and circuits): synths and gadgets, a grower more than a hunter
  'chi-tech': { instruments: [0, -3, 6, -3], weapons: [-3, -2, 5], roles: [3, 0, 0, -3] },
  // Chiridescense: holographic shimmer that dazzles; glassy synth pads
  chiridescense: { instruments: [2, 0, 4, -6], weapons: [0, -3, 3], roles: [-2, 4, 0, -2] },
  // Chy Gradients: dirty, grainy, acid: grunge drums and distorted strings, heavier hits
  'chy-gradients': { instruments: [-3, 2, -3, 4], weapons: [0, 4, -4], roles: [-4, 0, 1, 3] },
  // Asian Chic: oriental couture: guzheng, erhu and dizi; the fan
  'asian-chic': { instruments: [2, 6, 0, -8], weapons: [0, -5, 5], roles: [-1, 3, 0, -2] },
  // Chigzhel: Russian Gzhel porcelain: balalaika, domra and zhaleika; graceful, not a fighter
  chigzhel: { instruments: [2, 6, -3, -5], weapons: [-3, 0, 3], roles: [3, 1, 0, -4] },
  // Chi Estreia: the opening night, in tails: bowed strings and the baton; composed, not a fighter
  'chi-estreia': { instruments: [0, 5, -3, -2], weapons: [-3, 0, 3], roles: [-2, 4, 0, -2] },
  // Chi Valsa: a ball gown and three beats: strings and winds, light on her feet, no digger
  'chi-valsa': { instruments: [5, 2, -4, -3], weapons: [-3, -1, 4], roles: [1, 2, -3, 0] },

  // ---------- Pig (base: the pink domestic pig) ----------
  // Hampshire: lean and muscular, active, hardy forager; American rock drums
  'porco-hampshire': { instruments: [-4, 0, 0, 4], weapons: [4, 0, -4], roles: [0, 0, -4, 4] },
  // Mangalica: the woolly Hungarian lard pig, fat, cold-hardy and calm; cimbalom and gypsy violin
  'porco-mangalica': { instruments: [-3, 6, -3, 0], weapons: [-4, 0, 4], roles: [0, -3, 3, 0] },
  // Porco capitalista: the piggy bank: money and cards, controls the market; the cash register's keys
  'porco-capitalista': { instruments: [-3, -2, 5, 0], weapons: [-4, -2, 6], roles: [0, 3, -3, 0] },

  // ---------- Ken (base: the red fox) ----------
  // silver fox: a red fox in black and silver (the tame foxes of Belyaev's farm): a little friendlier
  'raposa-prateada': { instruments: [-2, 2, 0, 0], roles: [3, 0, 0, -3] },
  // marble fox: a bred colour of the red fox, striking to see
  'raposa-marmorizada': { weapons: [-2, 0, 2], roles: [0, 3, 0, -3] },
  // Arctic fox: the warmest coat of all (−50 °C), walks thousands of km, the biggest litters, both parents raise
  // them; Inuit drum dance
  'raposa-artico': { instruments: [0, -4, 0, 4], weapons: [-3, 3, 0], roles: [4, -2, 3, -5] },
  // grey fox: climbs trees, agile and omnivorous
  'raposa-cinzenta': { instruments: [0, 2, -2, 0], weapons: [0, -4, 4], roles: [0, 1, -4, 3] },
  // corsac: the steppe fox, social (shares dens, hunts in small packs in winter), a slow runner but a good climber,
  // goes long without food or water; the dombra
  'raposa-corsac': { instruments: [0, 4, -2, -2], weapons: [-3, 0, 3], roles: [2, 3, -1, -4] },
  // Tibetan fox: square-faced, low and solid on the high plateau, hunts pikas in pairs and behind the brown bears;
  // the dungchen horns
  'raposa-tibetana': { instruments: [4, -2, -2, 0], weapons: [0, 3, -3], roles: [-3, 2, 3, -2] },
  // fennec: the smallest canid, huge ears that hear prey under the sand, leaps far and high
  'raposa-feneco': { instruments: [-4, 0, 0, 4], weapons: [5, -5, 0], roles: [0, 1, -6, 5] },
  // desert fox: slim and quick, bears the heat and long thirst; the ney flute
  'raposa-deserto': { instruments: [3, 0, -3, 0], weapons: [3, -3, 0], roles: [-2, 2, -3, 3] },
  // bat-eared fox: eats termites (hears them under the ground), very social, the males raise the pups
  'raposa-morcego': { instruments: [-3, 0, 0, 3], weapons: [-3, 0, 3], roles: [6, 2, -2, -6] },

  // ---------- Muié and Homi (base: the grown-up woman and man) ----------
  // zombies: slow, hard to put down, come in hordes, no breath to blow; thumping drums, the horror organ
  'humano-mulher-zumbi': { instruments: [0, -4, 0, 4], weapons: [-4, 4, 0], roles: [-5, 4, 6, -5] },
  'humano-homem-zumbi': { instruments: [-4, 0, 4, 0], weapons: [-4, 4, 0], roles: [-5, 4, 6, -5] },
  // children: small, quick and restless; the school recorder
  'humano-menina': { instruments: [4, -2, 0, -2], weapons: [5, -5, 0], roles: [0, 0, -5, 5] },
  'humano-menino': { instruments: [4, 0, 0, -4], weapons: [5, -5, 0], roles: [0, 0, -5, 5] },
  // the children's zombies: a little of both
  'humano-menina-zumbi': { instruments: [0, -3, 0, 3], weapons: [2, 2, -4], roles: [-5, 3, 2, 0] },
  'humano-menino-zumbi': { instruments: [-3, 0, 3, 0], weapons: [2, 2, -4], roles: [-5, 3, 2, 0] },
}

const isBase = (breed: string) => charClass(classOfBreed(breed)).base === breed
// a nudge as saved: whole numbers, one per category (a missing or broken diagram: none)
function nudgeOver(raw: unknown, fallback: RaceNudge = {}): FullNudge {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return Object.fromEntries(SPECIALTIES.map(s => {
    const v = r[s.id] ?? fallback[s.id]
    return [s.id, Array.isArray(v) && v.length === s.cats.length && v.every(x => typeof x === 'number' && Number.isFinite(x))
      ? v.map(x => Math.round(Math.max(-DEX_MAX, Math.min(DEX_MAX, x)))) : new Array(s.cats.length).fill(0)]
  })) as FullNudge
}

/** The races' nudges as the part 'classDex' reads (key `races`): the saved ones, else the code's. */
export function raceNudgesOver(raw: unknown): Record<string, FullNudge> {
  const saved = ((raw && typeof raw === 'object' ? (raw as { races?: unknown }).races : null) ?? {}) as Record<string, unknown>
  const ids = new Set([...Object.keys(CODE_RACE_NUDGES), ...Object.keys(saved)])
  return Object.fromEntries([...ids].filter(id => CHAR_CLASSES.some(c => c.id === classOfBreed(id)) && !isBase(id))
    .map(id => [id, saved[id] && typeof saved[id] === 'object' ? nudgeOver(saved[id], CODE_RACE_NUDGES[id]) : nudgeOver(CODE_RACE_NUDGES[id])]))
}
/** The game's nudge of each race: the saved one, else the code's (kept current in place). */
export const RACE_NUDGES: Record<string, FullNudge> = liveDefault('classDex', CODE_CLASS_DEX, raceNudgesOver)

/** A class's diagram with a nudge: each category moved (kept from 0 to 50), then made to add up to 100 again. */
export function nudged(base: number[], nudge: number[]): number[] {
  return apportion(base.map((x, i) => Math.max(0, Math.min(DEX_MAX, x + (nudge[i] ?? 0)))), DEX_TOTAL)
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
