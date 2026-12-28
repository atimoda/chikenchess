// Conflicts that `npm run teste-local` settles by itself, because they never decide how the game behaves:
// generated catalogs, the release number, the changelog, documentation and the list of test files.
// The result only lives in the local test branch, so it can be simpler than what a real merge needs.
// Everything else stays in conflict for a person or Claude to resolve.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const VERSION_FILES = new Set(['package.json', 'package-lock.json', 'lib/release.ts', 'lib/changelog.ts'])

const newer = (a, b) => {
  const [x, y] = [a, b].map(v => v.split('.').map(Number))
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i] ? a : b
  return a
}

/** The same file with another release number, so that two different numbers are not a conflict. */
function withVersion(file, text, version) {
  if (file === 'package.json' || file === 'package-lock.json') {
    const data = JSON.parse(text)
    data.version = version
    if (data.packages?.['']) data.packages[''].version = version
    return JSON.stringify(data, null, 2) + '\n'
  }
  if (file === 'lib/release.ts') return text.replace(/RELEASE_LABEL = '[^']*'/, `RELEASE_LABEL = 'v${version}'`)
  if (file === 'lib/changelog.ts') return text.replace(/version: '[^']*'/, `version: '${version}'`)
  return text
}

/** Three-way merge of JSON values. Returns undefined when both sides changed the same value in different ways. */
function mergeJson(base, ours, theirs) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  if (same(ours, theirs) || same(base, theirs)) return { value: ours }
  if (same(base, ours)) return { value: theirs }
  const isObject = v => v && typeof v === 'object' && !Array.isArray(v)
  if (isObject(ours) && isObject(theirs)) {
    const from = isObject(base) ? base : {}
    const value = {}
    for (const key of new Set([...Object.keys(ours), ...Object.keys(theirs)])) {
      const merged = mergeJson(from[key], ours[key], theirs[key])
      if (!merged) return undefined
      if (merged.value !== undefined) value[key] = merged.value
    }
    return { value }
  }
  // "node --test a.cjs b.cjs": two PRs adding a test file each
  if ([base, ours, theirs].every(v => typeof v === 'string' && v.startsWith('node --test '))) {
    const [b, o, t] = [base, ours, theirs].map(v => v.split(/\s+/))
    const kept = o.filter(word => t.includes(word) || !b.includes(word))
    return { value: [...kept, ...t.filter(word => !b.includes(word) && !o.includes(word))].join(' ') }
  }
  return undefined
}

function mergeText(git, sides, union) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'teste-local-'))
  try {
    const files = ['ours', 'base', 'theirs'].map(name => {
      fs.writeFileSync(path.join(dir, name), sides[name])
      return path.join(dir, name)
    })
    const merged = git(['merge-file', '-p', ...(union ? ['--union'] : []), ...files], { allowFail: true })
    return merged.code === 0 ? merged.out : null
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

/** A changelog that still loads: joining both sides line by line can repeat a title or break a list. */
function isSound(source) {
  try {
    return require('esbuild').transformSync(source, { loader: 'ts', logLevel: 'silent' }).warnings.length === 0
  } catch {
    return false
  }
}

/**
 * Tries to settle one conflicted file. Returns what was settled (for the summary) or null to leave it in conflict.
 * `git(args, { allowFail })` runs in the folder where the merge is happening and returns { code, out }.
 */
export function autoResolve(git, dir, file) {
  const stage = n => {
    const got = git(['show', `:${n}:${file}`], { allowFail: true })
    return got.code === 0 ? got.out : null
  }
  const sides = { base: stage(1) ?? '', ours: stage(2), theirs: stage(3) }
  if (sides.ours === null || sides.theirs === null) return null // deleted on one side
  const finish = (text, note) => {
    fs.writeFileSync(path.join(dir, file), text)
    git(['add', '--', file])
    return note
  }

  // rebuilt from lib/locales/messages after the merges
  if (file.startsWith('lib/locales/generated/')) return finish(sides.theirs, 'traduções geradas')
  if (file.endsWith('.md')) {
    const text = mergeText(git, sides, true)
    return text === null ? null : finish(text, 'documentação')
  }
  if (file === 'lib/changelog-archive.ts') return finish(sides.ours, 'changelog')
  if (!VERSION_FILES.has(file)) return null

  const versionAt = ref => {
    try { return JSON.parse(git(['show', `${ref}:package.json`]).out).version } catch { return '0.0.0' }
  }
  const version = newer(versionAt('HEAD'), versionAt('MERGE_HEAD'))
  if (file === 'package.json') {
    const [base, ours, theirs] = ['base', 'ours', 'theirs'].map(name => sides[name] ? JSON.parse(withVersion(file, sides[name], version)) : {})
    const merged = mergeJson(base, ours, theirs)
    return merged ? finish(JSON.stringify(merged.value, null, 2) + '\n', 'package.json') : null
  }
  for (const name of Object.keys(sides)) if (sides[name]) sides[name] = withVersion(file, sides[name], version)
  if (file === 'lib/changelog.ts') {
    const joined = mergeText(git, sides, true)
    return finish(joined !== null && isSound(joined) ? joined : sides.ours, 'changelog')
  }
  const text = mergeText(git, sides, false)
  return text === null ? null : finish(text, 'número da versão')
}
