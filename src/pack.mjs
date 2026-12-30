// Checks a finished web build and packs it as a zip for Oneable Play. Runs in Node.js and in the browser, no dependencies.
// files: [{ path: 'dist/index.html', size, read: async () => Uint8Array }]
export const MAX = { zip: 60e6, total: 200e6, file: 80e6, files: 2000 }
// the kinds of files the server accepts
const OK = /\.(html?|js|mjs|css|json|map|wasm|data|unityweb|bundle|pck|bin|dat|mem|txt|md|csv|xml|atlas|fnt|tmx|tsx|ldtk|glsl|vert|frag|png|jpe?g|gif|webp|avif|svg|ico|bmp|ktx2?|basis|dds|hdr|glb|gltf|obj|mtl|fbx|mp3|ogg|wav|m4a|aac|opus|flac|webm|mp4|woff2?|ttf|otf|br|gz|webmanifest|lang|skel|moc3|spine|po|yaml|yml|toml|license|task|tflite|onnx|binarypb)$/i
const PLAIN = /(^|\/)(LICENSE|COPYING|NOTICE|README|AUTHORS|CREDITS)$/i
/** never needed by players, or never meant for them */
const LEAVE = /(^|\/)(\.[^/]*|__MACOSX|node_modules)(\/|$)|(^|\/)(Thumbs\.db|desktop\.ini)$|\.map$/i
const CODE = /\.(html?|js|mjs|css|json|svg|txt)$/i, PACKED = /\.(png|jpe?g|gif|webp|avif|mp3|ogg|m4a|aac|opus|webm|mp4|woff2?|br|gz|ktx2|basis)$/i
const SECRET = /AIza[\w-]{35}|\bsk-(?:proj-|ant-)?[\w-]{32,}|AKIA[0-9A-Z]{16}|-----BEGIN (?:RSA |EC )?PRIVATE KEY|ghp_\w{36}|\bop_[\w-]{40}|\bg[ks]_live_\w+/
const NEEDS = [['eval', /\beval\s*\(|new\s+Function\s*\(/], ['net', /new\s+WebSocket\s*\(|new\s+EventSource\s*\(|RTCPeerConnection/], ['store', /indexedDB\.open|document\.cookie/]]

/** Looks at the files. Returns { files, left, errors, warnings, bytes }; each error or warning is { id, file?, more? }. Texts are in SAY. */
export async function check(all) {
  const errors = [], warnings = [], bad = (id, file, more) => errors.push({ id, file, more }), note = (id, file, more) => { if (warnings.filter(w => w.id === id).length < 5) warnings.push({ id, file, more }) }
  const list = all.map(f => ({ ...f, path: f.path.replace(/^\.?\/+/, '') })), left = list.filter(f => LEAVE.test(f.path)).map(f => f.path), keep = list.filter(f => !LEAVE.test(f.path))
  const page = keep.filter(f => /(^|\/)index\.html$/.test(f.path)).sort((a, b) => a.path.split('/').length - b.path.split('/').length || (a.path < b.path ? -1 : 1))[0]
  if (!page) { bad('index'); return { files: [], left, errors, warnings, bytes: 0 } }
  const root = page.path.slice(0, -'index.html'.length), files = keep.filter(f => f.path.startsWith(root)).map(f => ({ ...f, path: f.path.slice(root.length) })); left.push(...keep.filter(f => !f.path.startsWith(root)).map(f => f.path))
  // the project itself was chosen: one clear answer instead of a complaint about every source file
  if (files.some(f => /^(package\.json|vite\.config\.\w+)$/.test(f.path))) { bad('source'); return { files: [], left, errors, warnings, bytes: 0 } }
  const names = new Map(); let bytes = 0
  for (const f of files) {
    bytes += f.size; const low = f.path.toLowerCase()
    if (f.link || !OK.test(f.path) && !PLAIN.test(f.path)) bad('kind', f.path)
    if (f.path.length > 200 || f.path.split('/').some(p => !p || p === '..' || p === '.') || /[\u0000-\u001f\\:*?"<>|]/.test(f.path)) bad('name', f.path); else if (names.has(low)) bad('twice', f.path, names.get(low))
    names.set(low, f.path); if (f.size > MAX.file) bad('big', f.path)
  }
  if (files.length > MAX.files) bad('many', undefined, String(files.length)); if (bytes > MAX.total) bad('total')
  if (errors.length) return { files, left, errors, warnings, bytes }
  const has = new Set(files.map(f => f.path)), text = async f => new TextDecoder().decode(await f.read())
  const html = await text(files.find(f => f.path === 'index.html'))
  if (/<script[^>]+src=["'][^"']+\.(tsx?|jsx)["']/i.test(html)) bad('source')
  for (const [, u] of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(?:script|link|img|audio|video|source)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi)) {
    if (/^(data:|blob:|#)/i.test(u)) continue
    if (/^(https?:)?\/\//i.test(u)) note('away', 'index.html', u.slice(0, 120)); else if (u.startsWith('/')) bad('root', 'index.html', u.slice(0, 120))
    else { let p = u.split(/[?#]/)[0]; try { p = decodeURIComponent(p) } catch { /* as it stands */ } p = p.replace(/^(\.\/)+/, ''); if (p && !p.startsWith('..') && !has.has(p) && !has.has(p + '.gz') && !has.has(p + '.br')) bad('missing', 'index.html', u.slice(0, 120)) }
  }
  for (const f of files) if (CODE.test(f.path)) {
    const s = await text(f); if (SECRET.test(s)) bad('secret', f.path)
    if (/\.(html?|js|mjs)$/i.test(f.path)) for (const [id, re] of NEEDS) if (re.test(s)) note(id, f.path)
    if (/\.css$/i.test(f.path) && /url\(\s*["']?\/(?!\/)/.test(s)) bad('root', f.path, 'url(/…)')
  }
  return { files, left, errors, warnings, bytes }
}

export const SAY = {
  en: {
    index: 'There is no index.html (lower case) in this folder. Choose the finished build, often called dist or build.', source: 'This looks like source code, not a finished build. Build the game first, then choose the dist folder.', kind: 'This kind of file is not accepted.', name: 'This file name cannot be used.', twice: 'Two names differ only in capital letters.', big: 'This file is over 80 MB.', total: 'All files together are over 200 MB.', many: 'There are more than 2,000 files.', zip: 'The zip is over 60 MB.',
    root: 'This address starts with /, so it will not be found. Make addresses relative (Vite: base: \'./\').', missing: 'This file is named in the page but is not in the folder.', secret: 'A secret key is inside this file. Take it out: every player can read it.',
    away: 'Comes from another site. It will not load on Oneable Play: put a copy in the folder.', eval: 'Uses eval or new Function. That does not run on Oneable Play.', net: 'Connects to a server. A hosted game has no internet.', store: 'Uses IndexedDB or cookies. Only localStorage works.',
  },
  th: {
    index: 'ไม่พบ index.html (ตัวพิมพ์เล็ก) ในโฟลเดอร์นี้ ให้เลือกโฟลเดอร์ที่ build เสร็จแล้ว มักชื่อ dist หรือ build', source: 'โฟลเดอร์นี้น่าจะเป็นซอร์สโค้ด ยังไม่ใช่ตัวที่ build เสร็จ ให้ build เกมก่อนแล้วเลือกโฟลเดอร์ dist', kind: 'ไม่รับไฟล์ชนิดนี้', name: 'ชื่อไฟล์นี้ใช้ไม่ได้', twice: 'มีสองชื่อที่ต่างกันแค่ตัวพิมพ์เล็กใหญ่', big: 'ไฟล์นี้ใหญ่เกิน 80 MB', total: 'ไฟล์รวมกันเกิน 200 MB', many: 'มีไฟล์เกิน 2,000 ไฟล์', zip: 'ไฟล์ zip ใหญ่เกิน 60 MB',
    root: 'ที่อยู่ไฟล์ขึ้นต้นด้วย / จะหาไม่เจอบนเว็บเรา ให้ใช้แบบสัมพัทธ์ (Vite: base: \'./\')', missing: 'หน้าเกมเรียกไฟล์นี้ แต่ไม่มีอยู่ในโฟลเดอร์', secret: 'มีรหัสลับอยู่ในไฟล์นี้ ให้เอาออก เพราะผู้เล่นทุกคนอ่านได้',
    away: 'โหลดมาจากเว็บอื่น บน Oneable Play จะโหลดไม่ได้ ให้เก็บสำเนาไว้ในโฟลเดอร์', eval: 'ใช้ eval หรือ new Function ซึ่งไม่ทำงานบน Oneable Play', net: 'ต่อเซิร์ฟเวอร์ภายนอก เกมที่ฝากไว้จะไม่มีอินเทอร์เน็ต', store: 'ใช้ IndexedDB หรือคุกกี้ บน Oneable Play ใช้ได้เฉพาะ localStorage',
  },
}

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0 })
const crc = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0 }
const squeeze = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
/** Packs the files. The same files always give the same zip. */
export async function zip(files, { deflate = squeeze, on } = {}) {
  const parts = [], index = []; let at = 0, n = 0
  for (const f of [...files].sort((a, b) => a.path < b.path ? -1 : 1)) {
    const raw = await f.read(), small = PACKED.test(f.path) || !raw.length ? raw : await deflate(raw), how = small.length < raw.length ? 8 : 0, body = how ? small : raw, name = new TextEncoder().encode(f.path)
    // common part of both headers: version, UTF-8 names, method, time (1 Jan 1980), checksum, sizes, name length
    const same = new DataView(new ArrayBuffer(26)); [20, 0x800, how, 0, 33].forEach((v, i) => same.setUint16(i * 2, v, true)); same.setUint32(10, crc(raw), true); same.setUint32(14, body.length, true); same.setUint32(18, raw.length, true); same.setUint16(22, name.length, true)
    const mid = new Uint8Array(same.buffer), tail = new DataView(new ArrayBuffer(14)); tail.setUint32(10, at, true)
    parts.push(Uint8Array.of(80, 75, 3, 4), mid, name, body); index.push(Uint8Array.of(80, 75, 1, 2, 20, 0), mid, new Uint8Array(tail.buffer), name); at += 30 + name.length + body.length; n++; on?.(n, files.length)
  }
  const size = index.reduce((s, p) => s + p.length, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, n, true); end.setUint16(10, n, true); end.setUint32(12, size, true); end.setUint32(16, at, true)
  const all = [...parts, ...index, new Uint8Array(end.buffer)], out = new Uint8Array(at + size + 22); let p = 0; for (const x of all) { out.set(x, p); p += x.length } return out
}
