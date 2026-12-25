import type { Cutscene } from '../timeline'
import { loadDeliveryArt, type DeliveryArt } from './art'
import { DELIVERY_SCENES } from './scenes'
import { loadDeliverySound, playDeliverySound } from './sound'

/** "A entrega": how Pig, Chi and Ken lost what they had, and how Chi got to Dortmund armed. */
export const delivery: Cutscene<DeliveryArt> = { id: 'delivery', scenes: DELIVERY_SCENES, loadArt: loadDeliveryArt, loadSound: loadDeliverySound, playSound: playDeliverySound }
