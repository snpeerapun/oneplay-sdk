import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { check } from '../src/godot.mjs'
const here = new URL('..', import.meta.url).pathname, GODOT = process.env.GODOT ?? 'godot'
const project = async () => { const d = await mkdtemp(join(tmpdir(), 'op-godot-')); await cp(join(here, 'test/godot'), d, { recursive: true, filter: f => !f.includes('.godot/') }); await cp(join(here, 'godot/oneplay.gd'), join(d, 'oneplay.gd')); return d }

test('in the app the engine asks the app: people, items, scores, saves, rooms, leaving', { skip: spawnSync(GODOT, ['--version']).status !== 0 && 'Godot is not installed' }, async () => {
  const d = await project(), run = (...a) => spawnSync(GODOT, ['--headless', '--path', d, ...a], { encoding: 'utf8', timeout: 90000 })
  run('--import'); const r = run('-s', 'app.gd'); await rm(d, { recursive: true }); assert.match(r.stdout, /APP-TEST ok/, r.stdout + r.stderr); assert.doesNotMatch(r.stderr, /SCRIPT ERROR|WRONG/)
})
test('the page answers the same names as the app', async () => {
  const code = await readFile(join(here, 'godot/oneplay-godot.js'), 'utf8')
  const open = (href, store, nav = {}) => { const u = new URL(href), heard = [], w = { URLSearchParams, CustomEvent: class { constructor(t) { this.type = t } }, dispatchEvent: e => heard.push(e.type), navigator: { language: 'pt-BR', maxTouchPoints: 0, userAgent: 'x', ...nav }, location: { search: u.search, pathname: u.pathname, origin: u.origin, assign: x => heard.push(x) } }; Object.defineProperty(w, 'localStorage', { get() { if (!store) throw Error('forbidden'); return { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v }, removeItem: k => { delete store[k] } } } }); w.window = w; vm.runInNewContext(code, w); return [w.OnePlayGodot, heard] }
  const store = { 'gs.lang': 'th' }, [o, heard] = open('https://play.example/play/my-game/index.html?room=1234', store)
  assert.deepEqual([o.lang(), o.rooms(), o.room(), o.phone()], ['th', 'wss://play.example/play/my-game/ws', '1234', false])
  assert.equal(o.write('a', 'b'), true); assert.equal(o.read('a'), 'b'); o.drop('a'); assert.equal(o.read('a'), ''); o.ready(); o.leave(); assert.deepEqual(heard, ['oneplay-ready', '/g/my-game'])
  const [p] = open('http://localhost:5000/?room=<b>', null, { maxTouchPoints: 5, userAgent: 'Android' }); assert.deepEqual([p.lang(), p.rooms(), p.room(), p.phone(), p.read('a'), p.write('a', 'b')], ['pt', 'ws://localhost:5000/ws', '', true, '', false])
})
test('the project check finds what does not run in the app', async () => {
  const d = await project(); assert.deepEqual((await check(d)).errors, [])
  await writeFile(join(d, 'bad.gd'), 'extends Node\n# JavaScriptBridge in a note is fine\nfunc a():\n\tJavaScriptBridge.eval("1")\n\tif OS.has_feature("web"): pass\n'); await writeFile(join(d, 'oneplay.gd'), 'class_name OnePlay\nextends Node\n')
  const r = await check(d); await rm(d, { recursive: true }); assert.equal(r.errors.length, 2); assert.ok(r.errors.some(x => x.startsWith('bad.gd:4'))); assert.equal(r.notes.length, 1)
})
