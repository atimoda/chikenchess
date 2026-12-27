"use client"

// The Editar panel of a Quadra de futebol (lib/pigchicken/football.ts) and the palette's drawings of it and of its ball.
import { PatioRange } from "@/components/ui/patio-range"
import { useT } from "@/lib/i18n"
import { COURT_GATE, COURT_LIFE, COURT_SIZE, defaultCourt, type CourtParams } from "@/lib/pigchicken/football"
import { CourtArt } from "./court-art"

export function CourtFields({ court, onChange, onEnd }: { court: CourtParams; onChange: (court: CourtParams, step?: string) => void; onEnd?: () => void }) {
  const t = useT()
  return <div className="grid gap-field">
    <PatioRange label={t("Lugar do portão")} hint={t("Onde o portãozinho fica, da esquerda para a direita da quadra.")} min={COURT_GATE.min} max={COURT_GATE.max} value={court.gate} display={`${court.gate}%`} changed={court.gate !== COURT_GATE.default}
      onEnd={onEnd} onReset={() => onChange({ ...court, gate: COURT_GATE.default })} onChange={gate => onChange({ ...court, gate }, "court-gate")} />
    <PatioRange label={t("Vida do placar")} hint={t("Quanto o placar aguenta. Quando a vida acaba, a contagem volta para 0 × 0 e a vida enche de novo.")} min={COURT_LIFE.min} max={COURT_LIFE.max} step={10} value={court.life} changed={court.life !== COURT_LIFE.default}
      onEnd={onEnd} onReset={() => onChange({ ...court, life: COURT_LIFE.default })} onChange={life => onChange({ ...court, life }, "court-life")} />
  </div>
}

export function CourtThumb() {
  return <span aria-hidden="true" className="relative block h-5 w-14"><CourtArt court={defaultCourt()} w={COURT_SIZE.w} h={COURT_SIZE.h} /></span>
}
export function BallThumb() {
  return <svg aria-hidden="true" viewBox="-21 -21 42 42" className="h-8 w-8">
    <circle r="20" fill="#f7f7f4" stroke="#20242a" strokeWidth="2" />
    <path d="M0 -8 L7.6 -2.5 L4.7 6.5 H-4.7 L-7.6 -2.5 Z M0 -20 l6 3 -6 4 -6 -4 Z M19 -6 l-3 7 -4 -5 2 -7 Z M-19 -6 l3 7 4 -5 -2 -7 Z M12 16 l-7 1 2 -6 6 -1 Z M-12 16 l7 1 -2 -6 -6 -1 Z" fill="#20242a" />
    <path d="M0 -8 V-13 M7.6 -2.5 L12 -4 M4.7 6.5 L7 11 M-4.7 6.5 L-7 11 M-7.6 -2.5 L-12 -4" stroke="#20242a" strokeWidth="1.4" />
  </svg>
}
