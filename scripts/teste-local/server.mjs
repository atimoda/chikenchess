// The dev server of `npm run teste-local`: it belongs to one checkout, keeps running after the command ends
// and never touches a server that another folder started on the same port.
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'

const sleep = ms => new Promise(done => setTimeout(done, ms))
const lsof = args => spawnSync('lsof', ['-nP', ...args], { encoding: 'utf8' }).stdout ?? ''

const answers = port => new Promise(done => {
  const socket = net.connect(port, 'localhost')
  socket.once('connect', () => { socket.destroy(); done(true) })
  socket.once('error', () => done(false))
})

/** Who listens on the port: null, or { pid, dir }. pid is 0 when the system does not tell. */
export async function serverOn(port) {
  const pid = Number(lsof([`-iTCP:${port}`, '-sTCP:LISTEN', '-t']).split('\n')[0])
  if (!pid) return await answers(port) ? { pid: 0, dir: '' } : null
  const dir = lsof(['-a', '-p', String(pid), '-d', 'cwd', '-Fn']).split('\n').find(line => line.startsWith('n'))?.slice(1) ?? ''
  return { pid, dir }
}

/** Stops the server that `serverOn` found. It must already be known to belong to this checkout. */
export async function stopServer(port, { pid }) {
  for (let i = 0; i < 40; i++) {
    const now = await serverOn(port)
    if (!now) return
    if (now.pid !== pid) break
    process.kill(pid, i < 20 ? 'SIGTERM' : 'SIGKILL')
    await sleep(500)
  }
  throw new Error(`O servidor da porta ${port} não desligou.`)
}

export function startServer(root, port) {
  const log = path.join(root, 'dev.log')
  const out = fs.openSync(log, 'w')
  const child = spawn('npm', ['run', 'dev', '--', '-p', String(port)], { cwd: root, detached: true, stdio: ['ignore', out, out] })
  fs.closeSync(out)
  const state = { log, exited: false }
  child.on('error', () => { state.exited = true })
  child.on('exit', () => { state.exited = true })
  child.unref()
  return state
}

/** Waits for the page itself, because the first visit is what compiles the game. */
export async function pageOpens(url, { timeout = 180_000, gaveUp = () => false } = {}) {
  const end = Date.now() + timeout
  while (Date.now() < end && !gaveUp()) {
    try {
      const page = await fetch(url, { signal: AbortSignal.timeout(Math.max(1000, end - Date.now())) })
      await page.body?.cancel()
      if (page.ok) return true
      if (page.status >= 500) await sleep(2000)
    } catch { /* not listening yet */ }
    await sleep(500)
  }
  return false
}
