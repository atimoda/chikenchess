'use client'

import Link from 'next/link'
import { useMemo, useRef } from 'react'
import { toast } from 'sonner'
import type { Chess, Color } from 'chess.js'
import { BOT_KINDS, BOT_KIND_NAMES, BOT_LEVEL_NAMES, BOT_LEVELS, type BotKind, type BotLevel } from '@/lib/chess-bots'
import { useT } from '@/lib/i18n'
import { onlineConfigured } from '@/lib/online/client'
import { orientationFor, studyGame, type Study } from '@/lib/creative-match'
import { studyLink, useCreativeRoom } from '@/hooks/use-creative-room'
import { ChessgroundBoard } from '../chessground-board'
import styles from '../creative-studio.module.css'

type Status = ReturnType<typeof useCreativeRoom>['status']
const dimensions = [3, 4, 5, 6, 7, 8]

export function boardShape({ rows, columns }: Pick<Study, 'rows' | 'columns'>) {
  return { aspectRatio: `${columns} / ${rows}`, width: `calc(var(--game-board-width) * ${columns / Math.max(rows, columns)})` }
}

function RoomStatus({ status }: { status: Status }) {
  const t = useT()
  return <span role="status">{{
    connecting: t('Conectando ao servidor…'), waiting: t('Waiting for opponent'), connected: t('Connected'),
    offline: t('Desconectado'), full: t('Vaga ocupada'), closed: t('Match ended'),
  }[status]}</span>
}

export function StudyStatus({ game, side, bot }: { game: Chess; side: Color; bot?: boolean }) {
  const t = useT()
  return <span role="status">{game.isCheckmate() ? t('Checkmate') : game.isDraw() ? t('Draw')
    : game.turn() === side ? t(game.isCheck() ? 'Your move · Check!' : 'Your move')
      : t(bot ? 'Bot thinking...' : 'Opponent thinking...')}</span>
}

interface Props {
  study: Study
  bot: boolean
  kind: BotKind
  level: BotLevel
  token: string | null
  status: Status
  onKind: (kind: BotKind) => void
  onLevel: (level: BotLevel) => void
  onBot: () => void
  onInvite: () => void
  onResize: (rows: number, columns: number) => void
  onTurn: (color: Color) => void
  onFlip: () => void
  onReset: () => void
}

export function MatchPanel({ study, bot, kind, level, token, status, onKind, onLevel, onBot, onInvite, onResize, onTurn, onFlip, onReset }: Props) {
  const t = useT()
  const link = useRef<HTMLInputElement>(null)
  const copy = async () => {
    if (!link.current) return
    try { await navigator.clipboard.writeText(link.current.value); toast(t('Link copiado')) }
    catch { link.current?.select() }
  }
  return <div className={styles.study}>
    <div className={styles.studyRow}>
      <button type="button" role="switch" aria-checked={bot} className={styles.botSwitch} onClick={onBot}>{t('Bot')}</button>
      {token && <RoomStatus status={status} />}
      <button type="button" disabled={!onlineConfigured} onClick={onInvite}>{token ? t(status === 'connected' ? 'Encerrar' : 'Cancel') : t('Invite a friend')}</button>
    </div>
    {token ? <div className={styles.studyRow}>
      <input ref={link} aria-label={t('Invite a friend')} readOnly value={studyLink(token)} onFocus={e => e.currentTarget.select()} />
      <button type="button" onClick={() => void copy()}>{t('Copiar link')}</button>
    </div> : <div className={styles.studyPair}>
      <label>{t('Tipo de bot')}<select value={kind} onChange={e => onKind(e.target.value as BotKind)}>
        {BOT_KINDS.map(value => <option key={value} value={value}>{t(BOT_KIND_NAMES[value])}</option>)}
      </select></label>
      <label>{t('Dificuldade')}<select value={level} onChange={e => onLevel(e.target.value as BotLevel)}>
        {BOT_LEVELS.map(value => <option key={value} value={value}>{t(BOT_LEVEL_NAMES[value])}</option>)}
      </select></label>
    </div>}
    <div className={styles.studySize}>
      <label>{t('Linhas')}<select value={study.rows} onChange={e => onResize(Number(e.target.value), study.columns)}>{dimensions.map(n => <option key={n}>{n}</option>)}</select></label>
      <label>{t('Colunas')}<select value={study.columns} onChange={e => onResize(study.rows, Number(e.target.value))}>{dimensions.map(n => <option key={n}>{n}</option>)}</select></label>
      <label>{t('Quem joga')}<select value={study.turn} onChange={e => onTurn(e.target.value as Color)}><option value="w">{t('White')}</option><option value="b">{t('Black')}</option></select></label>
    </div>
    <div className={styles.studyPair}>
      <button type="button" onClick={onFlip}>{t('Inverter lado')}</button>
      <button type="button" onClick={onReset}>{t('Redefinir')}</button>
    </div>
  </div>
}

export function InvitedStudy({ token }: { token: string }) {
  const t = useT()
  const { board, status, move } = useCreativeRoom(token)
  const fen = board?.fen, rows = board?.rows, columns = board?.columns
  const game = useMemo(() => fen && rows && columns ? studyGame(fen, { rows, columns }) : null, [fen, rows, columns])
  return <main className={styles.guest}>
    <h1>Chickenchess Lab</h1>
    {board && game && status === 'connected' ? <>
      <StudyStatus game={game} side={board.side} />
      <div style={boardShape(board)} role="group" aria-label={t('Creative board')}>
        <ChessgroundBoard key={board.side + rows + 'x' + columns + fen} game={game} dimensions={board}
          orientation={orientationFor(board.side)} playerColor={board.side} deferMoves
          onMove={m => move(m.from, m.to)} isThinking={false} cityColor="#00ffaa" />
      </div>
    </> : <RoomStatus status={status} />}
    <Link href="/">{t('Exit')}</Link>
  </main>
}
