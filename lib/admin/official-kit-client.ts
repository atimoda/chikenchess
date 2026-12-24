import { isAdminUser } from './access'
import { getOnlineClient } from '../online/client'
import { adoptCityKit, cityKitChecked, ensureCityKits, heldCityKit } from '../music/city-kit-store'
import { prepareOfficialCityKit } from '../music/city-kits'
import type { CreativeSession } from '../music/creative'

function saveErrorMessage(error: unknown) {
  const { message = '', code = '' } = (error && typeof error === 'object' ? error : {}) as { message?: string; code?: string }
  if (message.includes('KIT_CONFLICT')) return 'outra versão deste kit foi salva enquanto isso. Carregue-a em Default kits para ver, ou salve de novo para substituí-la.'
  if (message.includes('ADMIN_REQUIRED') || message.includes('UNAUTHORIZED')) return 'entre com uma conta admin.'
  if (message.includes('KIT_TOO_LARGE')) return 'o kit é grande demais.'
  if (message.includes('INVALID_CITY')) return 'esta fase ainda não está no catálogo de kits do servidor.'
  if (code === 'PGRST202') return 'o servidor ainda não tem os kits oficiais (falta aplicar a migração 202612240001_city_kits.sql).'
  return message || 'não deu para falar com o servidor.'
}

/** Saves a Creative kit as the city's official kit in the database: it counts for everyone from their next match on,
 *  from any address and without a deploy. The database checks the admin and keeps the last 20 versions. */
export async function saveOfficialCityKit(cityId: string, value: CreativeSession): Promise<void> {
  const client = getOnlineClient()
  const { data } = client ? await client.auth.getSession() : { data: { session: null } }
  if (!client || !data.session || !isAdminUser(data.session.user)) throw new Error('entre com uma conta admin.')
  if (!cityKitChecked(cityId)) await ensureCityKits([cityId])
  const kit = prepareOfficialCityKit(value, cityId, `official:${cityId}:${new Date().toISOString()}`)
  const { data: saved, error } = await client.rpc('city_kit_save', { p_city_id: cityId, p_kit: kit, p_revision: heldCityKit(cityId)?.revision ?? 0 })
  if (error) {
    if (error.message?.includes('KIT_CONFLICT')) await ensureCityKits([cityId], true)
    throw new Error(saveErrorMessage(error))
  }
  adoptCityKit(cityId, { kit, revision: (saved as { revision: number }).revision })
}
