import { ELEMENT_DEFS, LAYERS, drawnApart, duplicatePortalPair, elementDepth, isMusicElement, looseFromRack, newElementId, portalPartner, type LayoutElement } from './layout'
import { dropLinks } from './power-lines'
import { rebalanceSpawnPortals } from './spawn-portals'

export function editorHitOrder(elements: LayoutElement[]) {
  // The scene draws its actors above its scenery, and the portals above them.
  const rank = (el: LayoutElement) => isMusicElement(el.kind) ? -1
    : LAYERS.indexOf(el.layer) * 3 + (el.kind === 'portal' || el.kind === 'entry' || el.kind === 'spawn' ? 2 : ELEMENT_DEFS[el.kind].entity ? 1 : 0)
  // In a layer the deeper is behind (depth-look.ts), and at one depth the power is after the rest.
  const apart = (el: LayoutElement) => Number(drawnApart(el) && (el.layer === 'back' || el.layer === 'scene'))
  return [...elements].sort((a, b) => rank(a) - rank(b) || elementDepth(b) - elementDepth(a) || apart(a) - apart(b))
}

export function copyEditorElements(sources: LayoutElement[], elements: LayoutElement[], offset = { x: 32, y: -32 }) {
  const copies: LayoutElement[] = []
  const copiedIds = new Map<string, string>()
  for (const source of sources) {
    if (source.locked || source.kind === 'entry' || copiedIds.has(source.id)) continue
    if (source.kind === 'portal') {
      const partner = portalPartner(source, elements)
      const pair = duplicatePortalPair(source, elements, offset)
      copies.push(...pair)
      copiedIds.set(source.id, pair[0].id)
      if (partner) copiedIds.set(partner.id, pair[1].id)
      continue
    }
    const copy = structuredClone(source)
    copy.id = newElementId(copy.kind)
    copy.x += offset.x
    copy.y += offset.y
    copiedIds.set(source.id, copy.id)
    copies.push(copy)
  }
  // A copied button waits for the copy of the one it waited for (or still for that one, when it was not copied).
  for (const copy of copies) if (copy.params.needs) copy.params.needs = copiedIds.get(copy.params.needs) ?? copy.params.needs
  // Copy wires within the pasted group. A pole with no copied neighbours extends the original line if it still exists.
  for (const source of sources) {
    if (!source.params.power || source.locked) continue
    const power = copies.find(el => el.id === copiedIds.get(source.id))?.params.power
    if (!power) continue
    const neighbours = elements.filter(el => el.id !== source.id && (source.params.power?.links?.includes(el.id) || el.params.power?.links?.includes(source.id)))
    power.links = neighbours.flatMap(el => copiedIds.get(el.id) ?? [])
    if (!power.links.length) power.links = [source.id]
  }
  return copies
}

export function deleteEditorElements(sources: LayoutElement[], elements: LayoutElement[]) {
  const removed = new Set<string>(), racks = new Set<string>()
  for (const el of sources) {
    if (el.locked || el.kind === 'entry') continue
    if (el.kind === 'rack') { racks.add(el.id); continue }
    const partner = portalPartner(el, elements)
    if (partner?.locked) continue
    removed.add(el.id)
    if (partner) removed.add(partner.id)
  }
  if (!removed.size && !racks.size) return elements
  let next = elements.filter(el => !removed.has(el.id)).map(el => racks.has(el.id) ? looseFromRack(el) : el)
  for (const id of removed) next = dropLinks(next, id)
  return elements.some(el => el.kind === 'spawn' && removed.has(el.id)) ? rebalanceSpawnPortals(elements, next) : next
}
