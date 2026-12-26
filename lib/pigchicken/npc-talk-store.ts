// "Testar conversa" in an NPC's Editar panel (components/pigchicken/npc-fields.tsx): asks the Parquinho's NPCs
// (components/pigchicken/patio-npcs.ts) to open that NPC's talk with the first player now, wherever they are.
let request: string | null = null

export function requestNpcTalk(id: string) { request = id }
/** The NPC whose talk was asked for since the last call (null: none). */
export function takeNpcTalkRequest() { const id = request; request = null; return id }

// the names of the NPCs in the world, by their element's id (a Mesa de chickenchess shows its player's over the stool)
export const npcNames = new Map<string, string>()
