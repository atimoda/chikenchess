// The playgrounds of the campaign's phases: a Pátio of its own for a city, with its look, maybe a mechanic of its own,
// and a Mesa de chickenchess set to that city. They are made one at a time: a city listed here shows the Playground
// button on its card on the globe. A new one: its layout in lib/pigchicken/, an entry here and one in
// lib/pigchicken/example-seed.ts, and the migration that puts it in the database.
// (only ids here: the globe loads this file, not the layouts)
export const CAMPAIGN_PLAYGROUNDS: Readonly<Record<string, string>> = {
  'dortmund-1966': '5e7a0c11-0013-4e5a-9c0d-ec5a3b1e0013',
  dusseldorf: '5e7a0c11-0014-4e5a-9c0d-ec5a3b1e0014',
  'paris-1913': '5e7a0c11-0012-4e5a-9c0d-ec5a3b1e0012',
  'rio-1960': '5e7a0c11-0015-4e5a-9c0d-ec5a3b1e0015',
}
export const cityPlayground = (cityId: string): string | null => Object.hasOwn(CAMPAIGN_PLAYGROUNDS, cityId) ? CAMPAIGN_PLAYGROUNDS[cityId] : null
/** The city whose phase this Pátio is. */
export const playgroundCity = (patioId: string | null | undefined): string | null => Object.keys(CAMPAIGN_PLAYGROUNDS).find(c => CAMPAIGN_PLAYGROUNDS[c] === patioId?.toLowerCase()) ?? null
export const isPlaygroundPatio = (patioId: string) => Object.values(CAMPAIGN_PLAYGROUNDS).includes(patioId.toLowerCase())
export const playgroundHref = (patioId: string) => `/patio?lobby=${patioId}`
/** Whether a match of this city, played in this Pátio, is the campaign's own: winning it conquers the city. */
export const isCampaignTable = (patioId: string | null | undefined, cityId: string) => !!patioId && cityPlayground(cityId) === patioId.toLowerCase()
