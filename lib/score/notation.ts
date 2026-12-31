import { secondsAt, type Score, type PlayedNote } from './score'

// LilyPond coordinates in staff spaces, including the continuation heads of tied notes.
type Head = [beat: number, midi: number, x: number, y: number]
export type Engraving = { width: number; height: number; notes: Head[] }

export function followScore(score: Score, sheet: Engraving) {
  const columns: { time: number; x: number }[] = []
  const byPitch = new Map<number, { time: number; head: Head }[]>()
  for (const head of sheet.notes) {
    const [beat, midi, x] = head, time = secondsAt(score, beat)
    if (columns[columns.length - 1]?.time !== time) columns.push({ time, x })
    const list = byPitch.get(midi) ?? []
    list.push({ time, head })
    byPitch.set(midi, list)
  }
  columns.push({ time: secondsAt(score, score.beats), x: sheet.width - 1 })
  let index = 0
  return {
    x(seconds: number) {
      while (index && columns[index].time > seconds) index--
      while (index < columns.length - 2 && columns[index + 1].time <= seconds) index++
      const a = columns[index], b = columns[index + 1]
      return a.x + (b.x - a.x) * Math.min(1, Math.max(0, (seconds - a.time) / (b.time - a.time)))
    },
    // A trill oscillates between two pitches under a single written sign.
    head(note: PlayedNote, seconds: number) {
      const [beat, , midi] = note.written
      const list = byPitch.get(midi)
      if (!list) return
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].time <= seconds && list[i].head[0] >= beat) return list[i].head
      }
    },
  }
}
