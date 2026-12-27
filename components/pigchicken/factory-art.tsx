// What stands still in the Fábrica de mostarda (lib/pigchicken/factory.ts), in plain blocks for now: the wall behind it
// all, the belts' frames, the pipes and the press's posts. What moves is on the canvas, components/pigchicken/draw/factory.ts.
import { memo } from "react"
import { BELT_THICK, FACTORY_BELTS, FACTORY_CABIN, FACTORY_CHUTE, FACTORY_FEED, FACTORY_LID, FACTORY_LIFT, FACTORY_MACHINES, FACTORY_SIZE, FACTORY_STEP, factoryPipe } from "@/lib/pigchicken/factory-building"

const { w: W, h: H } = FACTORY_SIZE, TOP = H - FACTORY_BELTS[2].high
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
      {/* the pipes to the wheel that moves Pig's belt, empty */}
      {FACTORY_MACHINES.map((m, i) => <polyline key={m.id} points={factoryPipe(i).map(([x, high]) => `${x},${H - high}`).join(" ")} fill="none" stroke="#8d959d" strokeWidth="11" strokeLinejoin="round" />)}
      {/* the posts of the press, the hopper before it and the chute after it, out through the wall */}
      <path d={`M${FACTORY_LID - 104} ${TOP}v-344h208v344h-22v-318h-164v318z`} fill="#59626b" />
      <path d={`M${FACTORY_FEED - 90} 24h180l-34 60h-112z`} fill="#59626b" />
      <path d={`M${FACTORY_CHUTE.l} ${H - FACTORY_CHUTE.high}L${FACTORY_CHUTE.r} ${H - FACTORY_CHUTE.high + FACTORY_CHUTE.drop}`} stroke="#59626b" strokeWidth="14" /><rect x={W - 44} y={H - FACTORY_CHUTE.high + FACTORY_CHUTE.drop - 84} width="44" height="96" fill="#3a3f45" />
      <rect x={FACTORY_CABIN.x - 110} y={H - FACTORY_CABIN.high - 90} width="220" height="170" fill="#3a3f45" />
    </svg>
  )
})
