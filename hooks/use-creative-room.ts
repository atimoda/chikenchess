'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { z } from 'zod'
import type { Square } from 'chess.js'
import { getOnlineClient } from '@/lib/online/client'
import { opposite, studyGame } from '@/lib/creative-match'

const square = z.string().regex(/^[a-h][1-8]$/)
const peer = z.string().uuid()
const size = z.number().int().min(3).max(8)
const position = z.object({
  rows: size, columns: size, side: z.enum(['w', 'b']),
  fen: z.string().max(100).regex(/^([1-8prnbqkPRNBQK]+\/){7}[1-8prnbqkPRNBQK]+ [wb] (K?Q?k?q?|-) (-|[a-h][36]) 0 1$/),
})
export type StudyPosition = z.infer<typeof position>
type Host = StudyPosition & { move: (from: Square, to: Square) => void }
const packet = z.discriminatedUnion('type', [
  z.object({ type: z.literal('join'), peer }),
  z.object({ type: z.literal('move'), peer, revision: z.number().int(), from: square, to: square }),
  z.object({ type: z.literal('board'), peer, revision: z.number().int(), position }),
  z.object({ type: z.literal('full'), peer }),
  z.object({ type: z.literal('leave'), peer }),
  z.object({ type: z.literal('closed') }),
])
type Packet = z.infer<typeof packet>
type Status = 'connecting' | 'waiting' | 'connected' | 'offline' | 'full' | 'closed'

export function invitedStudy() {
  const token = new URLSearchParams(location.hash.slice(1)).get('study')
  return peer.safeParse(token).success ? token : null
}

export function studyLink(token: string) {
  return `${location.origin}/creative#study=${token}`
}

function validPosition(p: StudyPosition) {
  const ranks = p.fen.split(' ')[0].split('/')
  if (ranks.some(rank => [...rank].reduce((sum, c) => sum + (Number(c) || 1), 0) !== 8)) return false
  try {
    const board = studyGame(p.fen, p)
    return board.fen() === p.fen && board.board().flat().every(piece =>
      !piece || (Number(piece.square[1]) <= p.rows && piece.square.charCodeAt(0) - 97 < p.columns))
  } catch { return false }
}

/** One host and one invited seat. Only the host commits moves. A heartbeat also repairs lost broadcasts. */
export function useCreativeRoom(token: string | null, host?: Host) {
  const [status, setStatus] = useState<Status>('connecting')
  const [board, setBoard] = useState<StudyPosition | null>(null)
  const actions = useRef<{ publish: () => void; move: Host['move'] } | null>(null)
  const current = useRef(host)
  const hosting = !!host
  useLayoutEffect(() => { current.current = host })
  useLayoutEffect(() => {
    actions.current?.publish()
  }, [host?.fen, host?.rows, host?.columns, host?.side])

  useEffect(() => {
    if (!token) return
    const client = getOnlineClient()
    if (!client) { setStatus('offline'); return }
    const channel = client.channel(`creative-study-${token}`)
    const id = crypto.randomUUID()
    let guest: string | null = null, revision = 0, lastSeen = Date.now(), stopped = false, online = false
    setStatus('connecting')
    const send = (payload: Packet) => {
      if (online) void channel.send({ type: 'broadcast', event: 'study', payload })
    }
    const publish = () => {
      const source = current.current
      if (!source || !guest) return
      const { rows, columns, fen, side } = source
      send({ type: 'board', peer: guest, revision, position: { rows, columns, fen, side: opposite(side) } })
    }
    const join = () => send({ type: 'join', peer: id })
    actions.current = {
      publish() { if (hosting) { revision++; publish() } },
      move(from, to) { send({ type: 'move', peer: id, revision, from, to }) },
    }
    channel.on('broadcast', { event: 'study' }, ({ payload }) => {
      if (stopped || !online) return
      const parsed = packet.safeParse(payload)
      if (!parsed.success) return
      const message = parsed.data
      const source = current.current
      if (source) {
        if (message.type === 'join') {
          if (guest && guest !== message.peer) { send({ type: 'full', peer: message.peer }); return }
          lastSeen = Date.now()
          guest = message.peer
          setStatus('connected')
          publish()
        } else if (message.type === 'leave' && guest === message.peer) {
          guest = null
          setStatus('waiting')
        } else if (message.type === 'move' && guest === message.peer) {
          if (message.revision !== revision || source.fen.split(' ')[1] === source.side) { publish(); return }
          source.move(message.from as Square, message.to as Square)
        }
      } else if (message.type === 'closed') {
        setStatus('closed')
        stopped = true
      } else if (message.type === 'full' && message.peer === id) {
        setStatus('full')
        stopped = true
      } else if (message.type === 'board' && message.peer === id && message.revision >= revision && validPosition(message.position)) {
        lastSeen = Date.now()
        revision = message.revision
        setBoard(message.position)
        setStatus('connected')
      }
    }).subscribe(state => {
      if (stopped) return
      online = state === 'SUBSCRIBED'
      if (!online) { setStatus('offline'); return }
      lastSeen = Date.now()
      if (hosting) { setStatus(guest ? 'connected' : 'waiting'); publish() }
      else join()
    })
    const timer = setInterval(() => {
      if (stopped || !online) return
      if (Date.now() - lastSeen > 15000) {
        guest = null
        setStatus(hosting ? 'waiting' : 'offline')
      }
      if (!hosting) join()
    }, 3500)
    const leave = () => send(hosting ? { type: 'closed' } : { type: 'leave', peer: id })
    window.addEventListener('pagehide', leave)
    return () => {
      leave()
      stopped = true
      clearInterval(timer)
      actions.current = null
      window.removeEventListener('pagehide', leave)
      void client.removeChannel(channel)
    }
  }, [token, hosting])
  return { status, board, move: (from: Square, to: Square) => actions.current?.move(from, to) }
}
