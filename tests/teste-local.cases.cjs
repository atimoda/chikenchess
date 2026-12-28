// `npm run teste-local`: main plus every open PR in one local branch. Runs the real command in small throwaway
// repositories, with a stand-in for the GitHub list of PRs. The dev server is not started here.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const os = require('node:os')
const path = require('node:path')
const { spawn, spawnSync } = require('node:child_process')

const ROOT = path.resolve(__dirname, '..')
const TEN = Array.from({ length: 10 }, (_, i) => `line ${i}`)

async function world(t) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'teste-local-test-')))
  const remote = path.join(dir, 'remote.git'), author = path.join(dir, 'author'), mac = path.join(dir, 'mac')
  const env = { ...process.env, GIT_CONFIG_GLOBAL: path.join(dir, 'gitconfig'), GIT_CONFIG_NOSYSTEM: '1' }
  fs.writeFileSync(env.GIT_CONFIG_GLOBAL, `[user]\n name = T\n email = t@example.com\n[init]\n defaultBranch = main\n[url "${remote}"]\n insteadOf = https://github.com/me/game.git\n`)
  const git = (cwd, ...args) => {
    const got = spawnSync('git', args, { cwd, env, encoding: 'utf8' })
    assert.equal(got.status, 0, `git ${args.join(' ')}\n${got.stderr}`)
    return got.stdout.trim()
  }
  const write = (cwd, files) => {
    for (const [name, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(cwd, name)), { recursive: true })
      fs.writeFileSync(path.join(cwd, name), text)
    }
  }
  const open = new Map()
  const server = http.createServer((_, res) => res.end(JSON.stringify([...open].map(([number, repo]) => ({ number, title: `T${number}`, head: { repo: { full_name: repo } } })))))
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  t.after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }) })
  env.GITHUB_API_URL = `http://127.0.0.1:${server.address().port}`

  git(dir, 'init', '-q', '--bare', remote)
  git(dir, 'clone', '-q', remote, author)
  write(author, {
    'a.txt': TEN.join('\n') + '\n', 'b.txt': TEN.join('\n') + '\n', '.gitignore': '/.artifacts/\n',
    'package.json': JSON.stringify({ name: 'game', version: '1.0.0', scripts: { 'test:x': 'node --test a.cjs' } }, null, 2) + '\n',
    'lib/changelog.ts': "const RECENT = [\n  {\n    version: '1.0.0',\n    items: [\n      'old',\n    ],\n  },\n]\n",
  })
  for (const file of ['teste-local.mjs', 'teste-local/resolve.mjs', 'teste-local/server.mjs']) write(author, { [`scripts/${file}`]: fs.readFileSync(path.join(ROOT, 'scripts', file)) })
  git(author, 'add', '-A'); git(author, 'commit', '-qm', 'start'); git(author, 'push', '-q', 'origin', 'HEAD:main')
  git(dir, 'clone', '-q', 'https://github.com/me/game.git', mac)

  const line = (file, n, text) => ({ [file]: TEN.map((old, i) => i === n ? text : old).join('\n') + '\n' })
  return {
    mac, open, line, git,
    work: path.join(mac, '.artifacts/teste-local'),
    read: file => fs.readFileSync(path.join(mac, file), 'utf8'),
    has: file => fs.existsSync(path.join(mac, file)),
    /** Commits files on top of `from` and publishes them as the PR. */
    pr(number, files, { from = 'origin/main', repo = 'me/game' } = {}) {
      git(author, 'fetch', '-q', 'origin')
      git(author, 'checkout', '-q', '--detach', from)
      write(author, files)
      git(author, 'add', '-A'); git(author, 'commit', '-qm', `work ${number}`)
      git(author, 'push', '-qf', 'origin', `HEAD:refs/pull/${number}/head`)
      open.set(number, repo)
      return git(author, 'rev-parse', 'HEAD')
    },
    /** The PR merges main into itself, with `files` as the resolution. */
    catchUp(number, files) {
      git(author, 'fetch', '-q', 'origin', 'main', `refs/pull/${number}/head:refs/catch/${number}`)
      git(author, 'checkout', '-q', '--detach', `refs/catch/${number}`)
      spawnSync('git', ['merge', '-q', 'origin/main'], { cwd: author, env })
      write(author, files)
      git(author, 'add', '-A'); git(author, 'commit', '-qm', 'Merge main')
      git(author, 'push', '-qf', 'origin', `HEAD:refs/pull/${number}/head`)
      return git(author, 'rev-parse', 'HEAD')
    },
    mergeToMain(commit, { squash = false } = {}) {
      git(author, 'fetch', '-q', 'origin'); git(author, 'checkout', '-q', '--detach', 'origin/main')
      git(author, 'merge', '-q', ...(squash ? ['--squash'] : ['--no-ff', '-m', 'Merge pull request']), commit)
      if (squash) git(author, 'commit', '-qm', 'squashed')
      git(author, 'push', '-q', 'origin', 'HEAD:main')
    },
    run: (...args) => new Promise(done => {
      const child = spawn(process.execPath, ['scripts/teste-local.mjs', '--so-juntar', ...args], { cwd: mac, env })
      let out = ''
      child.stdout.on('data', d => { out += d }); child.stderr.on('data', d => { out += d })
      child.on('close', code => done({ code, out }))
    }),
  }
}

test('joins main and every open PR in a local branch, then only what is new', async t => {
  const w = await world(t)
  w.pr(1, w.line('a.txt', 0, 'one'))
  const second = w.pr(2, w.line('b.txt', 0, 'two'))
  let got = await w.run()
  assert.equal(got.code, 0, got.out)
  assert.equal(w.git(w.mac, 'branch', '--show-current'), 'local/todos-prs')
  assert.match(w.read('a.txt'), /^one/); assert.match(w.read('b.txt'), /^two/)
  assert.equal(fs.existsSync(w.work), false)

  const before = w.git(w.mac, 'rev-parse', 'HEAD')
  got = await w.run()
  assert.equal(got.code, 0, got.out)
  assert.equal(w.git(w.mac, 'rev-parse', 'HEAD'), before, 'nothing new, nothing done')

  w.pr(2, { 'c.txt': 'new\n' }, { from: second })
  got = await w.run()
  assert.equal(got.code, 0, got.out)
  assert.doesNotMatch(got.out, /Juntando PR 1/)
  assert.equal(w.read('c.txt'), 'new\n')
})

test('a conflict stops with the PRs and files, changes nothing, and goes on after being resolved', async t => {
  const w = await world(t)
  w.pr(1, w.line('a.txt', 3, 'one'))
  w.pr(2, { ...w.line('a.txt', 3, 'two'), ...w.line('b.txt', 3, 'two') })
  w.pr(3, { 'c.txt': 'three\n' })
  const before = w.git(w.mac, 'rev-parse', 'HEAD')
  let got = await w.run()
  assert.equal(got.code, 2, got.out)
  assert.match(got.out, /CONFLITO: PR 2 \(T2\)/); assert.match(got.out, /a\.txt {2}\(com PR 1\)/); assert.doesNotMatch(got.out, /b\.txt/)
  assert.match(got.out, /--sem 2/)
  assert.equal(w.git(w.mac, 'rev-parse', 'HEAD'), before); assert.equal(w.git(w.mac, 'branch', '--show-current'), 'main')

  got = await w.run()
  assert.equal(got.code, 2, 'still in conflict')
  fs.writeFileSync(path.join(w.work, 'a.txt'), w.line('a.txt', 3, 'one and two')['a.txt'])
  got = await w.run()
  assert.equal(got.code, 0, got.out)
  assert.match(w.read('a.txt'), /one and two/); assert.equal(w.read('c.txt'), 'three\n')

  // a PR that leaves forces a rebuild; the resolution made by hand comes back by itself
  w.open.delete(3)
  got = await w.run()
  assert.equal(got.code, 0, got.out)
  assert.match(got.out, /Montando de novo.*PR 3/)
  assert.match(w.read('a.txt'), /one and two/); assert.equal(w.has('c.txt'), false)
  w.git(w.mac, 'rev-parse', '--verify', 'local/todos-prs-anterior')
})

test('a rebuild learns the resolutions from the old branch and keeps its order', async t => {
  const w = await world(t)
  w.pr(2, w.line('a.txt', 3, 'two'))
  assert.equal((await w.run()).code, 0)
  w.pr(1, w.line('a.txt', 3, 'one')); w.pr(3, { 'c.txt': 'three\n' })
  assert.equal((await w.run()).code, 2)
  fs.writeFileSync(path.join(w.work, 'a.txt'), w.line('a.txt', 3, 'both')['a.txt'])
  assert.equal((await w.run()).code, 0)
  fs.rmSync(path.join(w.mac, '.git/rr-cache'), { recursive: true })
  w.open.delete(3)
  const got = await w.run()
  assert.equal(got.code, 0, got.out)
  assert.match(w.read('a.txt'), /both/)
  assert.equal(w.git(w.mac, 'log', '--first-parent', '--merges', '--format=%s'), 'Teste local: PR 1\nTeste local: PR 2')
})

test('a PR that only caught up with main does not bring back a conflict already resolved', async t => {
  const w = await world(t)
  const one = w.pr(1, w.line('a.txt', 3, 'one')); w.pr(2, w.line('a.txt', 3, 'two'))
  assert.equal((await w.run()).code, 2)
  fs.writeFileSync(path.join(w.work, 'a.txt'), w.line('a.txt', 3, 'one and two')['a.txt'])
  assert.equal((await w.run()).code, 0)
  // main receives PR 1; PR 2 merges main and resolves the same lines in its own way
  w.mergeToMain(one); w.open.delete(1)
  const two = w.catchUp(2, w.line('a.txt', 3, 'two, then one'))
  let got = await w.run()
  assert.equal(got.code, 0, got.out)
  assert.match(got.out, /PR 2 só se atualizou com a main/); assert.match(w.read('a.txt'), /one and two/)
  // a real change still comes in
  w.pr(2, w.line('a.txt', 3, 'two again'), { from: two })
  got = await w.run()
  assert.equal(got.code, 0, got.out); assert.match(w.read('a.txt'), /two again/)
})

test('a PR left out during a conflict lets the rest go on', async t => {
  const w = await world(t)
  w.pr(1, w.line('a.txt', 3, 'one')); w.pr(2, w.line('a.txt', 3, 'two')); w.pr(3, { 'c.txt': 'three\n' })
  assert.equal((await w.run()).code, 2)
  const got = await w.run('--sem', '2')
  assert.equal(got.code, 0, got.out)
  assert.match(got.out, /fora: PR 2/)
  assert.match(w.read('a.txt'), /one/); assert.equal(w.read('c.txt'), 'three\n')
})

test('PRs merged into main, by merge or squash, and rewritten PRs keep the branch right', async t => {
  const w = await world(t)
  const one = w.pr(1, w.line('a.txt', 0, 'one')), two = w.pr(2, w.line('b.txt', 0, 'two'))
  w.pr(3, { 'c.txt': 'three\n' })
  assert.equal((await w.run()).code, 0)
  w.mergeToMain(one); w.open.delete(1)
  let got = await w.run()
  assert.equal(got.code, 0, got.out); assert.doesNotMatch(got.out, /Montando de novo/)
  w.mergeToMain(two, { squash: true }); w.open.delete(2)
  got = await w.run()
  assert.equal(got.code, 0, got.out); assert.match(got.out, /Montando de novo.*PR 2/)
  w.pr(3, { 'd.txt': 'other\n' })
  got = await w.run()
  assert.equal(got.code, 0, got.out); assert.match(got.out, /PR 3 foi reescrito/)
  assert.equal(w.has('c.txt'), false)
  assert.match(w.read('a.txt'), /^one/); assert.match(w.read('b.txt'), /^two/); assert.equal(w.read('d.txt'), 'other\n')
})

test('uncommitted changes stop the command, or go to a stash when asked', async t => {
  const w = await world(t)
  w.pr(1, w.line('a.txt', 0, 'one'))
  fs.writeFileSync(path.join(w.mac, 'b.txt'), 'mine\n'); fs.writeFileSync(path.join(w.mac, 'untracked.txt'), 'mine too\n')
  let got = await w.run()
  assert.equal(got.code, 1, got.out)
  assert.match(got.out, /PAREI[\s\S]*b\.txt/); assert.equal(w.read('b.txt'), 'mine\n'); assert.equal(w.git(w.mac, 'branch', '--show-current'), 'main')
  got = await w.run('--guardar')
  assert.equal(got.code, 0, got.out)
  assert.match(w.read('a.txt'), /^one/); assert.equal(w.read('untracked.txt'), 'mine too\n')
  w.git(w.mac, 'checkout', '-q', 'main'); w.git(w.mac, 'stash', 'pop')
  assert.equal(w.read('b.txt'), 'mine\n')
})

test('changelog, version, docs and the list of tests never stop it; forks stay out', async t => {
  const w = await world(t)
  const files = (version, name) => ({
    'package.json': JSON.stringify({ name: 'game', version, scripts: { 'test:x': `node --test a.cjs ${name}.cjs` } }, null, 2) + '\n',
    'lib/changelog.ts': `const RECENT = [\n  {\n    version: '${version}',\n    items: [\n      'old',\n      '${name}',\n    ],\n  },\n]\n`,
    'docs/x.md': `${name}\n`, 'lib/locales/generated/en.json': `{"${name}":1}\n`,
  })
  w.pr(1, files('1.0.1', 'one')); w.pr(2, files('1.1.0', 'two')); w.pr(3, { 'evil.txt': 'x' }, { repo: 'stranger/game' })
  const got = await w.run()
  assert.equal(got.code, 0, got.out)
  const pack = JSON.parse(w.read('package.json'))
  assert.equal(pack.version, '1.1.0'); assert.equal(pack.scripts['test:x'], 'node --test a.cjs one.cjs two.cjs')
  assert.match(w.read('lib/changelog.ts'), /version: '1\.1\.0'/)
  assert.match(w.read('docs/x.md'), /one\ntwo/)
  assert.match(got.out, /PR 3 ficou de fora/); assert.equal(w.has('evil.txt'), false)
})
