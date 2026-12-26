// The name of the hen rental on its neon sign, in the player's language: always two words (two circuits of the neon),
// drawn as single strokes like every writing of the story, so that no language depends on the fonts of the machine.
import type { Locale } from '@/lib/i18n'

export type Letters = Record<string, readonly [wide: number, d: string]>
/** A neon tube's hand: 90 up, 40 for the small ones, baseline at 0. */
const LATIN: Letters = {
  A: [68, 'M2 0L33 -90L64 0M14 -32L53 -32'], C: [62, 'M56 -72C46 -96 4 -94 4 -44C4 4 42 8 58 -18'], D: [66, 'M8 0L8 -88C74 -96 76 6 8 0'], F: [54, 'M8 0L8 -88L52 -88M8 -46L42 -46'],
  G: [74, 'M58 -72C48 -96 4 -94 4 -44C4 8 60 10 62 -38L38 -38'], R: [66, 'M8 0L8 -88C66 -98 66 -42 8 -44M30 -45L58 0'], T: [52, 'M2 -88L60 -88M31 -88L31 0'],
  a: [42, 'M34 -30C28 -48 4 -44 4 -20C4 5 28 5 34 -14M34 -40L34 0'], c: [38, 'M33 -31C24 -48 4 -42 4 -20C4 4 24 6 34 -9'], e: [40, 'M5 -21L33 -21C34 -48 4 -48 4 -20C4 5 24 6 34 -8'],
  g: [42, 'M34 -30C28 -48 4 -44 4 -20C4 5 28 5 34 -14M34 -40L34 10C34 30 12 32 4 20'], i: [16, 'M6 -40L6 0M6 -58L6 -57'], k: [38, 'M4 0L4 -92M31 -40L5 -17M13 -23L33 0'], l: [16, 'M6 0L6 -92'],
  n: [40, 'M4 0L4 -40M4 -22C8 -46 34 -48 34 -22L34 0'], o: [42, 'M20 -42C-2 -42 -2 2 20 2C41 2 41 -42 20 -42Z'], 'ô': [42, 'M20 -42C-2 -42 -2 2 20 2C41 2 41 -42 20 -42ZM8 -58L20 -72L32 -58'],
  q: [43, 'M34 -30C28 -48 4 -44 4 -20C4 5 28 5 34 -14M34 -40L34 28'], r: [29, 'M4 0L4 -40M4 -19C6 -37 16 -44 27 -37'], s: [33, 'M27 -33C20 -44 4 -42 5 -31C6 -19 28 -22 28 -10C28 3 8 4 3 -8'],
  t: [29, 'M11 -68L11 -14C11 3 19 4 27 -2M1 -40L25 -40'], u: [41, 'M4 -40L4 -18C4 7 30 7 34 -14M34 -40L34 0'], '-': [34, 'M5 -22L27 -22'],
}
const CYRILLIC: Letters = {
  'К': [60, 'M8 0L8 -88M54 -88L12 -42M22 -53L56 0'], 'у': [41, 'M3 -40L18 -4M32 -40L16 14C12 26 4 28 -3 25'], 'р': [45, 'M4 -40L4 27M4 -26C8 -48 36 -46 36 -20C36 5 10 5 4 -12'], 'и': [43, 'M4 -40L4 -1L35 -39L35 0'],
  'ц': [46, 'M4 -40L4 0L41 0L41 15M34 -40L34 0'], 'а': LATIN.a, 'н': [42, 'M4 -40L4 0M34 -40L34 0M4 -20L34 -20'], 'ч': [41, 'M4 -40L4 -28C4 -12 24 -12 34 -20M34 -40L34 0'], 'с': LATIN.c, ' ': [24, ''],
}
const KANA: Letters = {
  'レ': [84, 'M20 -84L20 -5C44 -12 64 -28 76 -52'], 'ン': [86, 'M10 -74L32 -58M10 -5C44 -9 68 -32 78 -66'], 'タ': [84, 'M36 -90C30 -70 20 -54 7 -44M32 -72L74 -72C70 -36 50 -10 18 2M30 -50L58 -28'],
  'コ': [84, 'M12 -76L72 -76L72 2M8 -7L72 -7'], 'ッ': [66, 'M5 -44L12 -28M26 -49L32 -33M58 -46C56 -20 42 -4 20 4'],
}
const HAN: Letters = {
  '咯': [102, 'M4 -68L4 -24M4 -68L27 -68L27 -28L4 -28M58 -92C54 -78 46 -66 36 -58M54 -79L82 -79C74 -58 58 -44 34 -36M49 -68C60 -54 76 -42 94 -36M46 -26L46 4M46 -26L82 -26L82 4M46 -1L82 -1'],
  '到': [100, 'M3 -84L55 -84M27 -84C23 -72 16 -63 9 -58L48 -61M40 -72L54 -52M7 -34L51 -34M29 -52L29 -7M2 -3L55 -10M68 -78L68 -24M87 -92L87 -6C87 5 78 3 70 -2'],
  '家': [98, 'M46 -96L46 -83M9 -64L9 -81L84 -81L84 -64M22 -65L71 -65M47 -65C40 -52 26 -42 11 -36M37 -51C62 -38 58 6 42 5L33 0M46 -38C37 -27 24 -19 9 -13M52 -24C42 -10 26 0 8 6M78 -52C73 -45 65 -39 56 -35M54 -36C62 -20 76 -6 92 2'],
}
/** Letters hang from one tube that runs above them; "मु" and "र्गी" are drawn as they are read, whole. */
const DEVANAGARI: Letters = {
  'ड': [54, 'M0 -70L54 -70M30 -70L30 -57C6 -60 4 -35 26 -36C52 -36 48 -3 26 -3C15 -3 10 -10 10 -17'], 'ा': [26, 'M0 -70L26 -70M13 -70L13 0'], 'य': [60, 'M0 -70L60 -70M8 -56C24 -58 24 -42 13 -36C4 -14 34 -12 47 -26M47 -70L47 0'],
  'ल': [66, 'M0 -70L66 -70M17 -6C-2 -20 6 -48 21 -45C34 -42 32 -26 27 -16M31 -34C36 -46 46 -44 53 -38M53 -70L53 0'], '-': [32, 'M7 -34L25 -34'], 'ए': [56, 'M0 -70L56 -70M44 -70L44 -34C36 -24 24 -28 17 -34M12 -70L12 -48C14 -26 30 -16 44 2'],
  'मु': [62, 'M0 -70L62 -70M16 -70L16 -26M49 -70L49 0M49 -24L15 -24C4 -26 0 -8 11 -8C20 -8 20 -18 15 -26M49 0C34 2 32 20 46 22C56 22 60 16 63 10'],
  'र्गी': [86, 'M0 -70L86 -70M18 -70L18 -30C18 -14 2 -14 4 -28M44 -70L44 0M72 -70L72 0M44 -70C44 -98 72 -98 72 -70C66 -84 76 -98 90 -90'],
}
type Name = {
  /** The two words, letter by letter. */
  words: readonly [readonly string[], readonly string[]]; letters: Letters
  /** Space between the words, the slant of the hand and the thickness of the tube. */
  gap: number; slant: number; tube: number
  /** The line of the letters that sits at the middle of the board, and the biggest they get. */
  middle: number; max: number
}
const hand = (first: string, second: string, gap: number, middle = -34, letters = LATIN, max = 1.3): Name => ({ words: [[...first], [...second]], letters, gap, slant: -.14, tube: 9, middle, max })
export const NAMES: Record<Locale, Name> = {
  pt: hand('Disque-', 'Frango', 8, -31, LATIN, 1.2),
  en: hand('Rent-a-', 'Cluck', 8),
  es: hand('Tele', 'Gallina', 26),
  fr: hand('Allô', 'Cocotte', 26),
  ru: hand('Курица', 'на час', 26, -31, CYRILLIC, 1.2),
  ja: { words: [['レ', 'ン', 'タ'], ['コ', 'ッ', 'コ']], letters: KANA, gap: 14, slant: -.06, tube: 9, middle: -43, max: 1.4 },
  zh: { words: [['咯', '咯'], ['到', '家']], letters: HAN, gap: 26, slant: 0, tube: 6, middle: -44, max: 1.45 },
  hi: { words: [['ड', 'ा', 'य', 'ल', '-', 'ए', '-'], ['मु', 'र्गी']], letters: DEVANAGARI, gap: 4, slant: 0, tube: 8, middle: -38, max: 1.3 },
}
