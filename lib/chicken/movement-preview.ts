// Drive a private copy of the game engine with short, repeating input sequences.
// Its floor and wall have no connection to the platforms under the Vestiário.
import type { ChickenAction } from './controls'
import type { ChickenEngine } from './engine'
import type { BodyMove } from './movement-editor'
import type { ChickenParams } from './params'

const ball = { svg: '<circle r="12" fill="#efb044"/><path d="M-9 -5 Q0 3 9 -5" fill="none" stroke="#7d4928" stroke-width="2"/>', angle: 0, kick: 0, atHand: true }
type Keys = Partial<Record<ChickenAction, boolean>>

export function playMovement(engine: ChickenEngine, id: BodyMove, params: () => ChickenParams) {
  engine.setDevices([])
  if (id === 'seat' || id === 'held' || id === 'idle' || id === 'lookUp') {
    engine.setRemote(() => ({ x: 0, y: 0, vx: 0, vy: 0, face: 1, state: id }))
    return
  }
  engine.setBounds({ lo: -1e6, hi: id === 'cling' ? 0 : 1e6, top: -1e6 })
  let elapsed = 0, cycle = 0, throwing = false
  const restart = () => {
    const floor = engine.getMotionState().groundY
    engine.placeAt(0, id === 'airBroodJump' ? floor - 150 : floor, 1)
    elapsed = 0
  }
  restart()
  engine.setBot((dt): Keys => {
    const p = params()
    const charge = Math.max(.1, p.shockingAirChargeTime)
    const duration = id === 'airBroodJump' ? charge + 1.3 : id === 'brood' ? Math.max(3, p.broodEyeDelay + 1.3) : 2.6
    if (elapsed >= duration) { restart(); cycle++ }
    const t = elapsed
    elapsed += dt
    const crosses = (at: number) => t < at && elapsed >= at
    switch (id) {
      case 'walk':
        engine.setGame({ aimFace: cycle % 2 ? 1 : null })
        return cycle % 2 ? { left: t < 2.15 } : { right: t < 2.15 }
      case 'run': return { right: t < 2.1, run: t < 2.1 }
      case 'crouch': return { crouch: t < 1.55, right: t >= 1.55 && t < 2.25 }
      case 'crouchWalk': return { right: true, crouch: true, run: t > 1.4 }
      case 'slide': return { right: t < .65, run: t < .65, crouch: t >= .65 && t < 1.65, left: t >= 1 && t < 1.7 }
      case 'brood': return { down: t < duration - .5, right: t >= duration - .4 }
      case 'broodWalk': return { down: true, right: true }
      case 'jump': return { right: t < 1.4, jump: crosses(.35) }
      case 'airJump': return { jump: crosses(.2) || crosses(.4) || crosses(.55) }
      case 'superJump': return { right: t < 1.6, run: !!(cycle % 2) && t < .85, crouch: t < .85, jump: t >= .15 && t < .75 }
      case 'broodJump': return { down: t < .86, jump: t >= .15 && t < .8, right: t < 1.5, up: cycle % 3 === 0 && t < .85, run: cycle % 3 !== 0 && t < .85, crouch: cycle % 3 === 2 && t < .85 }
      case 'airBroodJump': {
        // Follow the falling character during the hold, even for a long charge.
        // On release the floor stays put so the impulse and landing are visible.
        if (t < charge + .28) {
          const s = engine.getMotionState()
          engine.shift(0, s.groundY - 150 - s.y)
        }
        return { right: true, run: !!(cycle % 2), down: t < charge + .35, jump: t >= .1 && t < charge + .28 }
      }
      case 'fly': return { jump: t >= .12 && t < 1.85, up: t > .5 && t < 1, crouch: t >= 1 && t < 1.5, right: t < 1.85 }
      case 'fastFall': return { jump: crosses(.2), down: t > .4 && t < .95, right: t < 1 }
      case 'cling': return { up: t >= .35 && t < 1.35, jump: t >= 1.6 && engine.getMotionState().state === 'cling' }
      case 'push':
        if (crosses(.42)) engine.impulse(-320, -580, true)
        return {}
      case 'throw': {
        const active = t > .55 && t < 1.8
        if (t === 0 || active !== throwing) {
          throwing = active
          engine.setHeld({ ...ball, throwing })
          engine.setGame({ throwHeld: throwing })
        }
        return { right: t < 2, jump: crosses(.95) }
      }
    }
  })
}
