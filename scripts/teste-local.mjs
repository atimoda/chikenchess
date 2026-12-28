#!/usr/bin/env node
// Puts main plus every open PR in the local branch `local/todos-prs` and opens the game from it.
//
//   npm run teste-local                       update and open http://localhost:3000/patio
//   npm run teste-local -- --sem 399,400      leave these PRs out
//   npm run teste-local -- --guardar          put uncommitted changes in a git stash first
//   npm run teste-local -- --so-juntar        only merge, without the server
//   npm run teste-local -- --do-zero          throw away a half-done merge and rebuild the branch from main
//   npm run teste-local -- --porta 3005       another port
//   npm run teste-local -- --parar            stop the server
//
// The merges happen in a separate worktree (.artifacts/teste-local), so the checkout and the running game only change
// after everything merged and type-checked. On a conflict that worktree stays there with the merge open: resolve it,
// run the command again and it goes on from that point. Nothing is ever pushed.
// How it works and how to resolve a conflict: docs/codebase/teste-local.md
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { autoResolve } from './teste-local/resolve.mjs'
import { pageOpens, serverOn, startServer, stopServer } from './teste-local/server.mjs'

const ROOT = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'))
const BRANCH = 'local/todos-prs'
const BACKUP = 'local/todos-prs-anterior'
const MAIN = 'origin/main'
const LABEL = 'Teste local:'
const WORK_REL = '.artifacts/teste-local'
const WORK = path.join(ROOT, WORK_REL)
const LOCK = path.join(ROOT, '.artifacts/teste-local.pid')

const args = process.argv.slice(2)
const has = name => args.includes(name)
const valueOf = name => has(name) ? args[args.indexOf(name) + 1] : undefined
const port = Number(valueOf('--porta') ?? 3000)
const skipped = new Set((valueOf('--sem') ?? '').split(',').map(Number).filter(Boolean))

/** A stop that the person can act on: printed without a stack. Code 2 = conflict or type error for Claude to resolve. */
class Stop extends Error {
  constructor(message, code = 1) { super(message); this.code = code }
}

function run(command, params, { cwd = ROOT, allowFail = false } = {}) {
  const got = spawnSync(command, params, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 })
  if (got.error) throw got.error
  if (got.status !== 0 && !allowFail) throw new Error(`${command} ${params.join(' ')}\n${got.stderr || got.stdout}`)
  return { code: got.status, out: got.stdout, err: got.stderr }
}
// rerere remembers how a conflict was resolved and applies it again when the same conflict comes back
const GIT = ['-c', 'rerere.enabled=true', '-c', 'rerere.autoUpdate=true', '-c', 'merge.conflictStyle=merge', '-c', 'commit.gpgSign=false', '-c', 'core.quotePath=false']
const gitIn = cwd => (params, options) => run('git', [...GIT, ...params], { cwd, ...options })
const git = gitIn(ROOT)
const gitWork = gitIn(WORK)
const lines = text => text.split('\n').filter(Boolean)
const revision = (ref, g = git) => {
  const got = g(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { allowFail: true })
  return got.code === 0 ? got.out.trim() : null
}
const contains = (commit, ref) => git(['merge-base', '--is-ancestor', ref, commit], { allowFail: true }).code === 0
const say = text => console.log(text)

// ---------------------------------------------------------------- open PRs

async function openPulls() {
  const url = git(['config', '--get', 'remote.origin.url']).out.trim()
  const repo = url.match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/)?.[1]
  if (!repo) throw new Stop('O endereço do repositório não é do GitHub.')
  const api = process.env.GITHUB_API_URL ?? 'https://api.github.com'
  const pulls = []
  for (let page = 1; ; page++) {
    let got
    try {
      got = await fetch(`${api}/repos/${repo}/pulls?state=open&per_page=100&page=${page}`, { headers: { accept: 'application/vnd.github+json' } })
    } catch {
      throw new Stop('Não consegui falar com o GitHub. Confira a internet e rode de novo.')
    }
    if (!got.ok) throw new Stop(`O GitHub não devolveu a lista de PRs (erro ${got.status}). Tente de novo daqui a pouco.`)
    const list = await got.json()
    pulls.push(...list)
    if (list.length < 100) break
  }
  // a PR from a fork is code from someone else: it does not run on this computer by itself
  const isOurs = pull => pull.head.repo?.full_name?.toLowerCase() === repo.toLowerCase()
  for (const pull of pulls.filter(p => !isOurs(p))) say(`PR ${pull.number} ficou de fora: vem de um fork, de outra pessoa.`)
  return pulls.filter(isOurs).map(({ number, title }) => ({ number, title, ref: `refs/teste-local/${number}` })).sort((a, b) => a.number - b.number)
}

// ---------------------------------------------------------------- the test branch

/** The merges this command made in a branch, from oldest to newest: [{ commit, first, second, pr }] (pr is null for main). */
function testMerges(tip) {
  return lines(git(['log', '--first-parent', '--merges', '--reverse', '--format=%H%x09%P%x09%s', `${MAIN}..${tip}`]).out).map(line => {
    const [commit, parents, subject] = line.split('\t')
    const [first, second] = parents.split(' ')
    return { commit, first, second, subject, pr: Number(subject.match(/^Teste local: PR (\d+)/)?.[1]) || null }
  }).filter(merge => merge.subject.startsWith(LABEL))
}

/** Why the branch cannot just receive the new commits, or null. */
function staleReason(tip, pulls) {
  for (const { pr, second } of testMerges(tip)) {
    if (!pr || contains(MAIN, second)) continue
    const pull = pulls.find(p => p.number === pr)
    if (!pull) return `o PR ${pr} não faz mais parte do teste`
    if (!contains(pull.ref, second)) return `o PR ${pr} foi reescrito`
  }
  return null
}

const pending = (tip, pulls) => [
  { ref: MAIN, name: 'main', label: `${LABEL} main` },
  ...pulls.map(p => ({ ref: p.ref, name: `PR ${p.number}`, label: `${LABEL} PR ${p.number}`, number: p.number })),
].filter(item => !contains(tip, item.ref))

// ---------------------------------------------------------------- merging, in the worktree

const settled = new Set()
const unresolved = () => lines(gitWork(['diff', '--name-only', '--diff-filter=U']).out)
const merging = () => revision('MERGE_HEAD', gitWork)

function openWorktree(start) {
  dropWorktree()
  fs.mkdirSync(path.dirname(WORK), { recursive: true })
  git(['worktree', 'add', '--quiet', '--detach', WORK, start])
}
function dropWorktree() {
  if (fs.existsSync(WORK)) git(['worktree', 'remove', '--force', '--force', WORK], { allowFail: true })
  fs.rmSync(WORK, { recursive: true, force: true })
}

/** Whether a PR already in the test branch only merged into itself things the branch has, such as main. */
function onlyCaughtUp({ ref, number }) {
  if (!number || !testMerges(revision('HEAD', gitWork)).some(merge => merge.pr === number)) return false
  return !lines(gitWork(['rev-list', '--no-merges', ref, '^HEAD']).out).length
}

/** Merges one item. Returns null, or the files left in conflict. */
function mergeItem(item) {
  const got = gitWork(['merge', '--no-ff', '--no-verify', '-m', item.label, item.ref], { allowFail: true })
  if (got.code === 0) return null
  if (!merging()) throw new Error(`git merge ${item.name}\n${got.err || got.out}`)
  for (const file of unresolved()) {
    const note = autoResolve(gitWork, WORK, file)
    if (note) settled.add(note)
  }
  const files = unresolved()
  if (files.length && onlyCaughtUp(item)) {
    // the same changes were already put together here, conflicts included: keep that result
    gitWork(['reset', '--quiet', '--hard'])
    gitWork(['merge', '--no-ff', '--no-verify', '-s', 'ours', '-m', item.label, item.ref])
    say(`${item.name} só se atualizou com a main: mantive a junção que já existia.`)
    return null
  }
  if (files.length) return files
  gitWork(['commit', '--quiet', '--no-verify', '--no-edit'])
  return null
}

function mergeAll(items) {
  for (const item of items) {
    say(`Juntando ${item.name}…`)
    const files = mergeItem(item)
    if (files) return { item, files }
  }
  return null
}

/** Teaches rerere the resolutions already made by hand in a test branch, before that branch is rebuilt. */
function learnResolutions(tip) {
  for (const { commit, first, second } of testMerges(tip)) {
    gitWork(['checkout', '--quiet', '--detach', first])
    const got = gitWork(['merge', '--no-ff', '--no-commit', '--no-verify', second], { allowFail: true })
    if (got.code !== 0 && merging()) {
      gitWork(['checkout', '--quiet', commit, '--', '.'])
      gitWork(['rerere'])
    }
    gitWork(['reset', '--quiet', '--hard'])
  }
}

function conflictStop({ item, files }, pulls) {
  const tip = revision('HEAD', gitWork)
  const others = pulls.filter(p => p.number !== item.number && contains(tip, p.ref) && !contains(MAIN, p.ref))
  const touched = new Map(others.map(p => [p.number, new Set(lines(git(['diff', '--name-only', `${MAIN}...${p.ref}`]).out))]))
  const detail = files.map(file => {
    const prs = others.filter(p => touched.get(p.number).has(file)).map(p => `PR ${p.number}`)
    return `  ${file}  (com ${prs.length ? prs.join(' e ') : 'a main'})`
  })
  const title = pulls.find(p => p.number === item.number)?.title
  throw new Stop([
    `CONFLITO: ${item.name}${title ? ` (${title})` : ''} mexe nos mesmos trechos que outra mudança.`,
    ...detail,
    '',
    'O jogo que estava aberto e a sua pasta não mudaram.',
    'Para resolver, peça ao Claude: "resolve o conflito do teste local".',
    ...(item.number ? [`Para testar sem ele agora: npm run teste-local -- --sem ${[...skipped, item.number].join(',')}`] : []),
    '',
    `Claude: a junção está aberta em ${WORK_REL}. Resolva os arquivos lá e rode npm run teste-local de novo.`,
  ].join('\n'), 2)
}

/** Goes on from a worktree left by a conflict or a type error. Returns false when it no longer serves. */
function resumeWorktree(pulls) {
  if (has('--do-zero') || !fs.existsSync(path.join(WORK, '.git')) || !revision('HEAD', gitWork)) return false
  if (staleReason(revision('HEAD', gitWork), pulls)) return false
  const head = merging()
  if (head) {
    const message = path.resolve(WORK, gitWork(['rev-parse', '--git-path', 'MERGE_MSG']).out.trim())
    const label = fs.readFileSync(message, 'utf8').split('\n')[0]
    const number = Number(label.match(/^Teste local: PR (\d+)/)?.[1]) || null
    const pull = pulls.find(p => p.number === number)
    const item = { ref: pull?.ref ?? MAIN, name: number ? `PR ${number}` : 'main', number, label }
    // files already edited, without the conflict marks, count as resolved
    for (const file of unresolved()) {
      const full = path.join(WORK, file)
      if (fs.existsSync(full) && !/^(<{7}|>{7}) /m.test(fs.readFileSync(full, 'utf8'))) gitWork(['add', '--', file])
    }
    const files = unresolved()
    const stillAsked = number ? pull && contains(pull.ref, head) : contains(MAIN, head)
    if (!stillAsked || (files.length && revision(item.ref) !== head)) gitWork(['reset', '--quiet', '--hard'])
    else if (files.length) conflictStop({ item, files }, pulls)
    else {
      gitWork(['commit', '--quiet', '--no-verify', '--all', '-m', label])
      say(`Conflito do ${item.name} resolvido.`)
    }
  }
  // a fix made by hand after a type error
  if (gitWork(['status', '--porcelain']).out.trim()) {
    gitWork(['add', '--all'])
    gitWork(['commit', '--quiet', '--no-verify', '-m', `${LABEL} ajuste para as mudanças funcionarem juntas`])
  }
  return true
}

/** Brings the worktree to main plus every PR: extends the test branch when it can, else rebuilds it from main. */
function mergeEverything(pulls) {
  if (resumeWorktree(pulls)) {
    say('Continuando de onde a junção parou…')
    const conflict = mergeAll(pending(revision('HEAD', gitWork), pulls))
    if (conflict) conflictStop(conflict, pulls)
    return
  }
  const tip = revision(BRANCH)
  const reason = has('--do-zero') ? 'você pediu' : tip && staleReason(tip, pulls)
  if (tip && !reason) {
    openWorktree(tip)
    if (!mergeAll(pending(tip, pulls))) return
    say('Não encaixou na versão de teste atual. Tentando montar de novo a partir da main…')
  } else if (tip) say(`Montando de novo a partir da main: ${reason}.`)

  openWorktree(MAIN)
  let order = pulls
  if (tip) {
    learnResolutions(tip)
    gitWork(['checkout', '--quiet', '--detach', MAIN])
    // a resolution only fits again when the PRs come in the same order as before
    const before = testMerges(tip).map(merge => merge.pr)
    const place = pull => before.includes(pull.number) ? before.indexOf(pull.number) : Infinity
    order = [...pulls].sort((a, b) => place(a) === place(b) ? a.number - b.number : place(a) - place(b))
  }
  const conflict = mergeAll(pending(revision(MAIN), order))
  if (conflict) conflictStop(conflict, pulls)
}

// ---------------------------------------------------------------- checks

/** Whether node_modules (of the main checkout) has what this folder's lockfile asks for. */
function hasPackages(dir) {
  const read = file => { try { return JSON.parse(fs.readFileSync(file, 'utf8')).packages } catch { return null } }
  const wanted = read(path.join(dir, 'package-lock.json'))
  if (!wanted) return true
  const installed = read(path.join(ROOT, 'node_modules/.package-lock.json'))
  if (!installed) return false
  return Object.entries(wanted).every(([name, entry]) => !name || entry.link || (installed[name] ? installed[name].version === entry.version : entry.optional))
}

function install(dir) {
  say('Instalando os pacotes novos…')
  run('npm', ['ci', '--no-audit', '--no-fund'], { cwd: dir })
}

function rebuildTranslations() {
  if (!fs.existsSync(path.join(WORK, 'scripts/i18n-build.mjs'))) return
  const got = run(process.execPath, ['scripts/i18n-build.mjs'], { cwd: WORK, allowFail: true })
  if (got.code !== 0) say(`Aviso: as traduções não foram refeitas.\n${(got.err || got.out).trim().split('\n').slice(0, 5).join('\n')}`)
  gitWork(['add', '--all', 'lib/locales/generated'])
  if (gitWork(['diff', '--cached', '--quiet'], { allowFail: true }).code) gitWork(['commit', '--quiet', '--no-verify', '-m', `${LABEL} traduções geradas`])
}

function checkTypes() {
  if (!fs.existsSync(path.join(WORK, 'tsconfig.json'))) return
  say('Conferindo se as mudanças funcionam juntas…')
  const tsc = [WORK, ROOT].map(dir => path.join(dir, 'node_modules/typescript/bin/tsc')).find(file => fs.existsSync(file))
  // Next writes this file on its first run; the worktree never runs it
  fs.writeFileSync(path.join(WORK, 'next-env.d.ts'), '/// <reference types="next" />\n/// <reference types="next/image-types/global" />\n')
  const got = run(process.execPath, [tsc, '--noEmit', '--incremental', 'false'], { cwd: WORK, allowFail: true })
  if (got.code === 0) return
  const errors = lines(got.out).filter(line => /error TS/.test(line))
  throw new Stop([
    'ERRO DE CÓDIGO: os PRs se juntaram, mas o resultado não funciona.',
    ...(errors.length ? errors : lines(got.out || got.err)).slice(0, 12).map(line => `  ${line}`),
    ...(errors.length > 12 ? [`  … e mais ${errors.length - 12}`] : []),
    '',
    'O jogo que estava aberto e a sua pasta não mudaram.',
    'Para resolver, peça ao Claude: "resolve o erro do teste local".',
    '',
    `Claude: corrija em ${WORK_REL} e rode npm run teste-local de novo.`,
  ].join('\n'), 2)
}

// ---------------------------------------------------------------- the checkout

function changedFiles() {
  return lines(git(['status', '--porcelain', '--untracked-files=no']).out).map(line => line.slice(3))
}

/** Stops when there is uncommitted work here, or stashes it when asked with --guardar. */
function protectChanges() {
  const files = changedFiles()
  if (!files.length) return
  if (!has('--guardar')) {
    throw new Stop([
      'PAREI: há mudanças nesta pasta que ainda não estão em um commit, e trocar de versão mexeria nelas.',
      ...files.slice(0, 15).map(file => `  ${file}`),
      ...(files.length > 15 ? [`  … e mais ${files.length - 15}`] : []),
      '',
      'Nada mudou. Para guardar essas mudanças e continuar: npm run teste-local -- --guardar',
    ].join('\n'))
  }
  const from = git(['rev-parse', '--abbrev-ref', 'HEAD']).out.trim()
  git(['stash', 'push', '--quiet', '-m', `teste-local: mudanças que estavam em ${from}`])
  say(`Guardei ${files.length} arquivo(s) alterado(s) num stash. Para trazer de volta: git checkout ${from} && git stash pop`)
}

function switchTo(commit) {
  const old = revision(BRANCH)
  if (old && !contains(commit, old)) {
    git(['branch', '--force', BACKUP, old])
    say(`A versão de teste anterior ficou guardada em ${BACKUP}.`)
  }
  git(['checkout', '--quiet', '--no-track', '-B', BRANCH, commit])
}

// ---------------------------------------------------------------- the game

/** The server of this checkout on the port, or null. Stops when the port belongs to anything else. */
async function ownServer() {
  const server = await serverOn(port)
  if (!server) return null
  let dir = server.dir
  if (dir) try { dir = fs.realpathSync(dir) } catch { /* unknown: treated as someone else's */ }
  if (server.pid && dir === ROOT) return server
  throw new Stop(`A porta ${port} está sendo usada por outro programa${dir ? ` (${dir})` : ''}, e não mexi nele.\nUse outra porta: npm run teste-local -- --porta ${port + 5}`)
}

async function openGame(updated) {
  const url = `http://localhost:${port}/patio`
  let running = await ownServer()
  const stop = async () => { await stopServer(port, running); running = null }
  if (!hasPackages(ROOT)) {
    if (running) await stop()
    install(ROOT)
  }
  if (running) {
    if (updated) run('npm', ['run', 'build:powered-analysis'], { allowFail: true })
    say('O jogo já estava ligado. Conferindo a página…')
    if (!await pageOpens(url, { timeout: 60_000 })) {
      say('A página não abriu. Reiniciando o jogo…')
      await stop()
    }
  }
  if (!running) {
    say('Ligando o jogo (a primeira vez demora um pouco)…')
    const server = startServer(ROOT, port)
    if (!await pageOpens(url, { gaveUp: () => server.exited })) {
      const tail = fs.readFileSync(server.log, 'utf8').trim().split('\n').slice(-15).join('\n')
      throw new Stop(`O jogo não abriu em ${url}. Fim do dev.log:\n${tail}`)
    }
  }
  if (process.stdout.isTTY && process.platform === 'darwin') run('open', [url], { allowFail: true })
  return url
}

// ---------------------------------------------------------------- one run at a time

function lock() {
  fs.mkdirSync(path.dirname(LOCK), { recursive: true })
  const other = fs.existsSync(LOCK) && Number(fs.readFileSync(LOCK, 'utf8'))
  if (other) {
    let alive = true
    try { process.kill(other, 0) } catch (error) { alive = error.code === 'EPERM' }
    if (alive) throw new Stop('O teste-local já está rodando em outra janela. Espere ele terminar.')
  }
  fs.writeFileSync(LOCK, String(process.pid))
  process.on('exit', () => fs.rmSync(LOCK, { force: true }))
}

async function main() {
  const known = ['--sem', '--guardar', '--so-juntar', '--do-zero', '--porta', '--parar']
  const unknown = args.find((arg, i) => !known.includes(arg) && !['--sem', '--porta'].includes(args[i - 1]))
  if (unknown || !Number.isInteger(port) || (has('--sem') && !skipped.size)) throw new Stop(`Não entendi ${unknown ?? 'as opções'}. Opções: --sem 399,400 | --guardar | --so-juntar | --do-zero | --porta 3005 | --parar`)
  lock()
  if (has('--parar')) {
    const running = await ownServer()
    if (running) await stopServer(port, running)
    return say(`O jogo da porta ${port} está desligado.`)
  }

  const open = await openPulls()
  const pulls = open.filter(p => !skipped.has(p.number))
  git(['fetch', '--quiet', 'origin', `+refs/heads/main:refs/remotes/${MAIN}`, ...open.map(p => `+refs/pull/${p.number}/head:${p.ref}`)])

  const tip = revision(BRANCH)
  let target = tip
  if (!tip || has('--do-zero') || fs.existsSync(WORK) || staleReason(tip, pulls) || pending(tip, pulls).length) {
    if (!has('--guardar')) protectChanges() // stop before the slow part
    mergeEverything(pulls)
    if (!hasPackages(WORK)) install(WORK)
    rebuildTranslations()
    checkTypes()
    target = revision('HEAD', gitWork)
  }
  const updated = target !== revision('HEAD') || git(['rev-parse', '--abbrev-ref', 'HEAD']).out.trim() !== BRANCH
  if (updated) {
    protectChanges()
    switchTo(target)
  }
  dropWorktree()

  const url = has('--so-juntar') ? null : await openGame(updated)
  say('')
  say(url ? `PRONTO: ${url}` : `PRONTO: tudo junto em ${BRANCH}.`)
  say(pulls.length ? `Tem a main e ${pulls.length === 1 ? '1 PR' : `${pulls.length} PRs`}:` : 'Tem só a main: não há PR em aberto.')
  for (const pull of pulls) say(`  PR ${pull.number}  ${pull.title}`)
  for (const pull of open.filter(p => skipped.has(p.number))) say(`  fora: PR ${pull.number}  ${pull.title}`)
  if (settled.size) say(`Conflitos simples resolvidos sozinhos: ${[...settled].join(', ')}.`)
}

main().catch(error => {
  console.error(`\n${error instanceof Stop ? error.message : `ERRO inesperado: ${error.stack}`}`)
  process.exitCode = error instanceof Stop ? error.code : 1
})
