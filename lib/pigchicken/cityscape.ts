// A real city behind everything (settings.skyline.city, Configurações do Pátio → Prédios → Cidade ao fundo): its own
// towers over its roofs, in three layers at depths of their own. Without it, only the rows of buildings somebody made.
// The art: components/pigchicken/cityscape-art.tsx. The colours are the sky's at each depth, as the mountains' are. Pure.
import { msg } from '../i18n'

export const CITYSCAPES = { dortmund: msg('Dortmund, 1966') } as const
export type Cityscape = keyof typeof CITYSCAPES
export const isCityscape = (v: unknown): v is Cityscape => typeof v === 'string' && Object.hasOwn(CITYSCAPES, v)

/** From the farthest to the nearest: the works on the horizon, the old town, the roofs behind the square. */
export const CITY_LAYERS = [{ id: 'works', p: 0.86 }, { id: 'town', p: 0.72 }, { id: 'roofs', p: 0.52 }] as const
export type CityLayer = (typeof CITY_LAYERS)[number]['id']
