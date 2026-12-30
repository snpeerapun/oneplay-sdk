#!/usr/bin/env node
// Looks at a Godot project before it goes to Oneable Play: does the same code run in a browser and in the app, where the engine runs the game without a page? Reads only. Node.js 20+, no dependencies.
import { readFile, readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'

const plain = t => t.replace(/\r/g, '').trim()
/** { errors, notes }: lists of texts */
export async function check(dir) {
  const read = f => readFile(f, 'utf8').catch(() => null), errors = [], notes = [], project = await read(join(dir, 'project.godot'))
  if (project === null) return { errors: ['project.godot is not in this folder'], notes }
  const files = []; const walk = async d => { for (const e of await readdir(d, { withFileTypes: true })) { if (e.name.startsWith('.') || e.name === 'node_modules') continue; const p = join(d, e.name); if (e.isDirectory()) { if (await read(join(p, '.gdignore')) === null) await walk(p) } else if (e.name.endsWith('.gd')) files.push(p) } }
  await walk(dir)
  const sdk = plain(await readFile(new URL('../godot/oneplay.gd', import.meta.url), 'utf8')), js = plain(await readFile(new URL('../godot/oneplay-godot.js', import.meta.url), 'utf8'))
  let copies = 0
  for (const f of files) {
    const text = await read(f), at = relative(dir, f)
    if (/^class_name OnePlay\s*$/m.test(text) || f.endsWith('/oneplay.gd')) { copies++; if (plain(text) !== sdk) errors.push(`${at}: another version of oneplay.gd. Copy godot/oneplay.gd again`); continue }
    text.split('\n').forEach((l, i) => { const code = l.replace(/#.*$/, '')
      if (/\bJavaScriptBridge\b/.test(code)) errors.push(`${at}:${i + 1}: asks the browser itself, the app has none. Use OnePlay.language(), rooms(), invited(), menu_ready(), leave() or write_text()`)
      else if (/has_feature\(\s*["']web["']\s*\)/.test(code)) notes.push(`${at}:${i + 1}: something only for the browser. Does the app need it too? OnePlay.place() is "web", "app" or "local"`)
    })
  }
  if (!copies) errors.push('oneplay.gd is not in the project')
  if (!/renderer\/rendering_method="gl_compatibility"/.test(project)) notes.push('project.godot: not the Compatibility renderer. The web and the app use it anyway, so the editor shows another picture than the players see')
  const presets = await read(join(dir, 'export_presets.cfg'))
  if (presets && /variant\/thread_support=true/.test(presets)) errors.push('export_presets.cfg: turn Thread Support of the web build off')
  const page = await read(join(dir, 'web', 'oneplay-godot.js'))
  if (page !== null && plain(page) !== js) errors.push('web/oneplay-godot.js: another version. Copy godot/oneplay-godot.js again')
  return { errors, notes }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, dir] = process.argv.slice(2)
  if (cmd !== 'check' || !dir) { console.error('node src/godot.mjs check <folder with project.godot>'); process.exitCode = 2 }
  else { const r = await check(dir); for (const x of r.errors) console.log('Correct: ' + x); for (const x of r.notes) console.log('Look at: ' + x); console.log(r.errors.length ? `${r.errors.length} to correct, ${r.notes.length} to look at` : `Ready for the browser and the app, ${r.notes.length} to look at`); process.exitCode = r.errors.length ? 1 : 0 }
}
