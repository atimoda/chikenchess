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
  // the Jogos musicais (lib/pigchicken/playground-lessons.ts)
  'havana-1950': '5e7a0c11-0016-4e5a-9c0d-ec5a3b1e0016',
  'new-york-1961': '5e7a0c11-0017-4e5a-9c0d-ec5a3b1e0017',
  'leipzig-1723': '5e7a0c11-0018-4e5a-9c0d-ec5a3b1e0018',
  'chicago-1958': '5e7a0c11-0019-4e5a-9c0d-ec5a3b1e0019',
  tokyo: '5e7a0c11-0020-4e5a-9c0d-ec5a3b1e0020',
  'santiago-del-estero-1960': '5e7a0c11-0021-4e5a-9c0d-ec5a3b1e0021',
  'lagos-1982': '5e7a0c11-0022-4e5a-9c0d-ec5a3b1e0022',
  'new-orleans-1953': '5e7a0c11-0023-4e5a-9c0d-ec5a3b1e0023',
  'venice-1725': '5e7a0c11-0024-4e5a-9c0d-ec5a3b1e0024',
  'copenhagen-1869': '5e7a0c11-0025-4e5a-9c0d-ec5a3b1e0025',
  'kalamata-1930': '5e7a0c11-0026-4e5a-9c0d-ec5a3b1e0026',
  'cairo-1960': '5e7a0c11-0027-4e5a-9c0d-ec5a3b1e0027',
  'ubud-1935': '5e7a0c11-0028-4e5a-9c0d-ec5a3b1e0028',
}
export const cityPlayground = (cityId: string): string | null => Object.hasOwn(CAMPAIGN_PLAYGROUNDS, cityId) ? CAMPAIGN_PLAYGROUNDS[cityId] : null
/** The city whose phase this Pátio is. */
export const playgroundCity = (patioId: string | null | undefined): string | null => Object.keys(CAMPAIGN_PLAYGROUNDS).find(c => CAMPAIGN_PLAYGROUNDS[c] === patioId?.toLowerCase()) ?? null
export const isPlaygroundPatio = (patioId: string) => Object.values(CAMPAIGN_PLAYGROUNDS).includes(patioId.toLowerCase())
export const playgroundHref = (patioId: string) => `/patio?lobby=${patioId}`
/** Whether a match of this city, played in this Pátio, is the campaign's own: winning it conquers the city. */
export const isCampaignTable = (patioId: string | null | undefined, cityId: string) => !!patioId && cityPlayground(cityId) === patioId.toLowerCase()
