// "A entrega": how Pig, Chi and Ken lost what they had, and how Chi got to Dortmund armed. Nine scenes with no words: the
// house of the "Chicken's Delivery" in the rain, the ride, the sign of the city, the street and its public, the doorbell,
// the pistol, the eyes at the glass, Ken at the wheel, and the street where the phase begins. When things happen is in
// ./beats.ts, for the picture, the sound (./sound.ts) and the tests alike.
import { sceneStart, type Cutscene, type Scene } from '../timeline'
import { CHASE, CRASH, LONG } from './beats'
import { buildCab, type Cabin } from './cab'
import { buildCity, type City } from './city'
import { buildDoorway, type Doorway } from './doorway'
import { buildHouse, type House } from './house'
import { buildSquare, type Square } from './square'
import { buildStreet, type Street } from './street'
import { buildTown, type Town } from './town'
import { BROOD, arrival } from './scenes/arrival'
import { opening, wheel } from './scenes/chase'
import { doorbell, pistol } from './scenes/door'
import { eyes } from './scenes/eyes'
import { ride } from './scenes/ride'
import { buildSlats, road, type Slats } from './scenes/road'
import { town } from './scenes/town'
import { windows } from './scenes/windows'
import { loadDeliverySound, playDeliverySound } from './sound'

export type DeliveryArt = { house: House; town: Town; city: City; slats: Slats; door: Doorway; cab: Cabin; square: Square; street: Street }
export const DELIVERY_SCENES: readonly Scene<DeliveryArt>[] = [
  { id: 'windows', seconds: LONG.windows, fadeIn: .6, draw: windows },
  { id: 'ride', seconds: LONG.ride, draw: ride },
  { id: 'town', seconds: LONG.town, draw: town },
  { id: 'road', seconds: LONG.road, draw: road },
  { id: 'doorbell', seconds: LONG.doorbell, draw: doorbell },
  { id: 'pistol', seconds: LONG.pistol, draw: pistol },
  { id: 'eyes', seconds: LONG.eyes, draw: eyes },
  { id: 'drive', seconds: LONG.drive, draw: wheel },
  { id: 'opening', seconds: LONG.opening, draw: opening },
]

/** Paints every set once, with a breath between one and the next. */
async function loadArt(k: number): Promise<DeliveryArt> {
  const breath = () => new Promise<void>(go => setTimeout(go))
  const house = buildHouse(k); await breath()
  const town = buildTown(k); await breath()
  const city = buildCity(k), slats = buildSlats(k); await breath()
  const door = buildDoorway(k); await breath()
  const cab = buildCab(k); await breath()
  const square = buildSquare(k); await breath()
  return { house, town, city, slats, door, cab, square, street: await buildStreet(k) }
}

const crash = sceneStart(DELIVERY_SCENES, 'drive') + CHASE.crash
export const delivery: Cutscene<DeliveryArt> = {
  id: 'delivery', scenes: DELIVERY_SCENES, loadArt, loadSound: loadDeliverySound, playSound: playDeliverySound,
  opens: [crash + CRASH.opens, crash + CRASH.settles], encore: (g, seconds, art, lens) => arrival(g, CRASH.ends + seconds, art, lens), brood: BROOD,
}
