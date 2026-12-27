// What stands still in the Fábrica de mostarda (lib/pigchicken/factory.ts), in plain blocks for now: the wall behind it
// all, the belts' frames and the machines' bodies. What moves is on the canvas, components/pigchicken/draw/factory.ts.
import { memo } from "react"
import { BELT_THICK, FACTORY_BELTS, FACTORY_CABIN, FACTORY_LID, FACTORY_LIFT, FACTORY_MACHINES, FACTORY_SIZE, FACTORY_STEP, MACHINE } from "@/lib/pigchicken/factory-building"

const { w: W, h: H } = FACTORY_SIZE
export const FactoryArt = memo(function FactoryArt() {
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full overflow-visible">
      <rect width={W} height={H} fill="#7d858d" /><rect x="24" y="24" width={W - 48} height={H - 24} fill="#b4bcc4" />
      <rect x="0" y={H - 250} width="24" height="250" fill="#b4bcc4" /><rect x={W - 24} y={H - 250} width="24" height="250" fill="#b4bcc4" />
      <rect x={FACTORY_LIFT.l - 8} y={H - FACTORY_LIFT.top - 60} width={FACTORY_LIFT.r - FACTORY_LIFT.l + 16} height={FACTORY_LIFT.top + 60} fill="#8d959d" />
      <rect x={FACTORY_STEP.l} y={H - FACTORY_STEP.high} width={FACTORY_STEP.r - FACTORY_STEP.l} height={FACTORY_STEP.high} fill="#9aa2aa" />
      {FACTORY_BELTS.map((b, i) => <g key={i}>
        {Array.from({ length: 8 }, (_, k) => <rect key={k} x={b.l + 40 + k * (b.r - b.l - 100) / 7} y={H - b.high + BELT_THICK} width="20" height={i ? 44 : b.high - BELT_THICK} fill="#8d959d" />)}
      </g>)}
      {FACTORY_MACHINES.map(m => { const y = H - FACTORY_BELTS[m.floor].high; return <rect key={m.id} x={m.x - MACHINE.half} y={y - MACHINE.high} width={MACHINE.half * 2} height={MACHINE.high} rx="10" fill="#c3cad1" /> })}
      <rect x={FACTORY_LID - 74} y={H - FACTORY_BELTS[2].high - 300} width="18" height="300" fill="#8d959d" /><rect x={FACTORY_LID + 56} y={H - FACTORY_BELTS[2].high - 300} width="18" height="300" fill="#8d959d" />
      <rect x={FACTORY_CABIN.x - 110} y={H - FACTORY_CABIN.high - 90} width="220" height="170" fill="#3a3f45" />
    </svg>
  )
})
