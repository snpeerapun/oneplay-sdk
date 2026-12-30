// The packing page on your own computer. It listens on 127.0.0.1 only. The key stays in this process: the page never gets it.
import http from 'node:http'; import path from 'node:path'; import { randomBytes, timingSafeEqual } from 'node:crypto'; import { promisify } from 'node:util'; import { deflateRaw } from 'node:zlib'; import { readdir, readFile, stat } from 'node:fs/promises'; import { client } from './publish.mjs'; import { MAX, check, zip } from './pack.mjs'
const HERE = path.join(import.meta.dirname, '..'), PAGES = { '/': ['pack/index.html', 'text/html'], '/page.js': ['pack/page.js', 'text/javascript'], '/style.css': ['pack/style.css', 'text/css'], '/pack.mjs': ['src/pack.mjs', 'text/javascript'] }

/** the files of a folder, in the form pack.mjs wants. Links are listed, never followed */
export async function folder(dir, base = '') {
  const out = []; for (const e of await readdir(path.join(dir, base), { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue
    const p = base ? base + '/' + e.name : e.name, full = path.join(dir, p); if (e.isDirectory()) out.push(...await folder(dir, p)); else out.push({ path: p, link: !e.isFile(), size: e.isFile() ? (await stat(full)).size : 0, read: () => readFile(full) })
  } return out
}
const deflate = promisify(deflateRaw)
/** checks and packs a folder: { zip, ...result of check }. zip is missing when there are errors */
export async function packFolder(dir) { const c = await check(await folder(dir)); if (c.errors.length) return c; const z = await zip(c.files, { deflate: b => deflate(b, { level: 9 }) }); if (z.length > MAX.zip) { c.errors.push({ id: 'zip' }); return c } return { ...c, zip: z } }

export async function desk({ port = 4790, key = process.env.ONEPLAY_KEY, site, fetch } = {}) {
  const word = randomBytes(24).toString('base64url'), op = key ? client({ key, site, fetch }) : null
  /** the games of this account whose files are on Oneable Play: a new version needs their host */
  const hosted = async () => { const l = (await op.games()).games.slice(0, 30), all = await Promise.all(l.map(g => op.game(g.slug).catch(() => null))); return l.flatMap((g, i) => { const h = /\/play\/h-([\w-]+)\/?$/.exec(all[i]?.details?.link ?? '')?.[1]; return h ? [{ host: h, name: g.name, sent: true }] : [] }) }
  const right = q => { const a = Buffer.from(String(q.headers['x-desk'] ?? '')), b = Buffer.from(word); return a.length === b.length && timingSafeEqual(a, b) }
  const read = (q, max) => new Promise((ok, no) => { const l = []; let n = 0; q.on('data', d => { n += d.length; if (n > max) { no(Object.assign(Error('big'), { status: 413 })); q.destroy() } else l.push(d) }); q.on('end', () => ok(Buffer.concat(l))); q.on('error', no) })
  const s = http.createServer(async (q, r) => {
    const mine = 'http://127.0.0.1:' + s.address().port, u = new URL(q.url, mine), json = (code, o) => { r.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); r.end(JSON.stringify(o)) }
    try {
      if (q.headers.host !== new URL(mine).host) return json(403, { error: 'host' }) // another name that points here is another site
      const p = PAGES[u.pathname]; if (p && q.method === 'GET') { const b = await readFile(path.join(HERE, p[0])); r.writeHead(200, { 'content-type': p[1] + '; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data: blob: https:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" }); return r.end(b) }
      // only the page that this program opened knows the word, so no other site can send with your key
      if (!right(q) || q.headers.origin && q.headers.origin !== mine) return json(403, { error: 'word', help: 'Open the address that the program printed.' })
      if (u.pathname === '/do/me') { if (!op) return json(200, { key: false }); const me = await op.whoami(); return json(200, { key: true, ...me, hosted: await hosted() }) }
      if (!op) return json(401, { error: 'key', help: 'ONEPLAY_KEY is not set.' })
      const id = /^\/do\/build\/(\d+)$/.exec(u.pathname)?.[1]; if (id && q.method === 'GET') return json(200, await op.build(id))
      if (q.method === 'POST' && u.pathname === '/do/upload') return json(200, await op.upload(await read(q, MAX.zip), { name: u.searchParams.get('name') || undefined, host: u.searchParams.get('host') || undefined, tries: 0 }))
      if (q.method === 'POST' && u.pathname === '/do/send') return json(200, await op.send(JSON.parse(await read(q, 20e6))))
      json(404, { error: 'none' })
    } catch (e) { json(e.status ?? 502, { error: e.code ?? 'net', help: e.body?.help ?? (e.status ? undefined : 'Oneable Play did not answer.'), problems: e.problems ?? [] }) }
  })
  await new Promise((ok, no) => { s.once('error', no); s.listen(port, '127.0.0.1', ok) })
  return { url: `http://127.0.0.1:${s.address().port}/#${word}`, close: () => { s.close(); s.closeAllConnections() } }
}
