#!/usr/bin/env node
// One Play Publish API: client and command line tool. Node.js 20+, no dependencies.
// The key is read from ONEPLAY_KEY and is never printed.
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

export class OnePlayError extends Error {
  constructor(status, body) { super([body?.error ?? 'http ' + status, body?.help, ...(body?.problems ?? [])].filter(Boolean).join('\n  ')); this.status = status; this.code = body?.error; this.problems = body?.problems ?? []; this.body = body }
}
export function client({ key = process.env.ONEPLAY_KEY, site = process.env.ONEPLAY_SITE ?? 'https://play.oneable.co.th', fetch: f = fetch } = {}) {
  if (!key) throw new Error('Set the environment variable ONEPLAY_KEY')
  const u = new URL(site); if (u.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(u.hostname)) throw new Error('The key is sent only over https')
  const call = async (method, path, body, type = 'application/json') => {
    // a redirect could carry the key to another site
    const r = await f(u.origin + '/api/v1' + path, { method, redirect: 'error', headers: { authorization: 'Bearer ' + key, ...(body !== undefined && { 'content-type': type }) }, body: body === undefined ? undefined : type === 'application/json' ? JSON.stringify(body) : body })
    const o = await r.json().catch(() => null); if (!r.ok) throw new OnePlayError(r.status, o); return o
  }
  const id = encodeURIComponent, api = {
    whoami: () => call('GET', ''), games: () => call('GET', '/games'), game: slug => call('GET', '/games/' + id(slug)),
    send: details => call('POST', '/games', details), change: (slug, details) => call('PATCH', '/games/' + id(slug), details), remove: slug => call('DELETE', '/games/' + id(slug)),
    announce: (slug, text, version) => call('POST', `/games/${id(slug)}/updates`, { text, ...(version && { version }) }),
    build: n => call('GET', '/builds/' + id(n)),
    /** send a zip and wait for the check; `host` for a new version of a game that is already hosted */
    async upload(zip, { name, host, wait = 3000, tries = 40 } = {}) {
      const q = new URLSearchParams({ ...(name && { name }), ...(host && { host }) }), first = await call('POST', '/builds' + (q.size ? '?' + q : ''), zip, 'application/zip'); let b = first
      for (let i = 0; i < tries && b.status === 'checking'; i++) { await new Promise(r => setTimeout(r, wait)); b = await api.build(first.id) }
      return { ...first, ...b }
    },
  }
  return api
}

const USE = `node src/publish.mjs <command>
  whoami                                 test the key
  games | game <slug>                    your games
  upload <game.zip> [name] [--host <h>]  host the files of a web game
  send <game.json>                       send a game for checking
  change <slug> <changes.json>           change a game
  announce <slug> <text> [version]       tell players about an update
  remove <slug> --yes                    take a game off the site`
async function main([cmd, a, b, c, ...more]) {
  const json = async p => JSON.parse(await readFile(p, 'utf8')), all = [a, b, c, ...more], at = all.indexOf('--host'), host = at >= 0 ? all[at + 1] : undefined
  if (!cmd || cmd === 'help' || !['whoami', 'games', 'game', 'upload', 'send', 'change', 'announce', 'remove'].includes(cmd)) { console.log(USE); process.exitCode = cmd && cmd !== 'help' ? 2 : 0; return }
  const need = { game: [a], upload: [a], send: [a], change: [a, b], announce: [a, b], remove: [a] }[cmd]; if (need?.some(x => !x)) { console.error(USE); process.exitCode = 2; return }
  if (cmd === 'remove' && b !== '--yes') { console.error('This takes the game off the site. Add --yes to go on.'); process.exitCode = 2; return }
  const op = client()
  const out = cmd === 'upload' ? await op.upload(await readFile(a), { host, name: b?.startsWith('--') ? undefined : b }) : cmd === 'send' ? await op.send(await json(a)) : cmd === 'change' ? await op.change(a, await json(b)) : cmd === 'announce' ? await op.announce(a, b, c) : await op[cmd](a)
  console.log(JSON.stringify(out, null, 2)); if (['blocked', 'failed', 'checking'].includes(out.status) && cmd === 'upload') process.exitCode = 1
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2)).catch(e => { console.error('Error: ' + e.message); process.exitCode = 1 })
