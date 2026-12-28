// The tables whose ChickenChess this browser's player opened with a Chave (lib/pigchicken/chess-table.ts): kept here, so
// one Chave opens each table for good.
const KEY = 'chickenchess:chess-open:v1'
const MAX = 200
let known: string[] | null = null

function read(): string[] {
  if (known) return known
  try {
    const v: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]')
    known = Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(-MAX) : []
  } catch { known = [] }
  return known
}
const idOf = (patio: string | null | undefined, table: string) => `${patio?.toLowerCase() ?? 'default'}/${table}`

export const isRememberedOpen = (patio: string | null | undefined, table: string) => read().includes(idOf(patio, table))
export function rememberOpen(patio: string | null | undefined, table: string) {
  const id = idOf(patio, table), list = read()
  if (list.includes(id)) return
  known = [...list, id].slice(-MAX)
  try { window.localStorage.setItem(KEY, JSON.stringify(known)) } catch { /* no storage here: this visit has it */ }
}
