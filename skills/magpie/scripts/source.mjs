// source: what you need to know about a component before installing and fitting it, in ONE call (2026-12-09: a run
// spent four rounds on curl and `shadcn view` to learn the same, and the full sources sat in its context for the rest
// of the job). Prints its packages, registry dependencies, files, theme variables, the main file's exports and its
// props with their defaults. Ask for a whole file only when you need it.
//   node source.mjs <registry url | @library/item | install command from pick_component>
//   node source.mjs <...> --file <name>      print one file in full (match by file name)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const fi = args.indexOf('--file'), want = fi >= 0 ? args.splice(fi, 2)[1] : ''
const arg = args.join(' ').trim()
if (!arg) { console.log('usage: node source.mjs <registry url | @library/item | install command> [--file <name>]'); process.exit(2) }

let url = (arg.match(/https?:\/\/\S+?\.json\b|https?:\/\/\S+/) || [])[0]
if (!url) {
  const m = arg.match(/(@[a-z0-9-]+)\/([A-Za-z0-9._-]+)/)
  if (!m) { console.log('Give a registry URL, @library/item, or the install command.'); process.exit(2) }
  let reg = {}; try { reg = JSON.parse(fs.readFileSync(path.join(here, '..', 'catalog', 'components.json'), 'utf8')).registries || {} } catch {}
  const t = reg[m[1]]; if (!t) { console.log(`Unknown library ${m[1]}: pass its registry URL instead.`); process.exit(2) }
  url = t.replace('{name}', m[2])
}
if (!/\.json(\?|$)/.test(url)) url += '.json'   // some registries list their template without .json

let it
try { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(String(r.status)); it = await r.json() }
catch (e) { console.log(`Couldn't fetch ${url} (${e.message}).`); process.exit(1) }
const files = (it.files || []).filter((f) => typeof f === 'object')

if (want) {
  const f = files.find((x) => (x.target || x.path || '').toLowerCase().includes(want.toLowerCase()))
  if (!f) { console.log(`No file matching "${want}". Files: ${files.map((x) => x.target || x.path).join(', ')}`); process.exit(1) }
  console.log(`--- ${f.target || f.path} ---\n${f.content || '(no content in the registry item)'}`); process.exit(0)
}

console.log(`${it.title || it.name}  (${it.type || 'item'})${it.description ? `\n   ${it.description.slice(0, 240)}` : ''}`)
if (it.dependencies?.length) console.log(`packages: ${it.dependencies.join(' ')}`)
if (it.devDependencies?.length) console.log(`dev packages: ${it.devDependencies.join(' ')}`)
if (it.registryDependencies?.length) console.log(`registry dependencies: ${it.registryDependencies.join(' ')}  (shadcn primitives the project may already have: reuse the project's own)`)
if (it.cssVars && Object.keys(it.cssVars).length) console.log(`theme variables it adds: ${Object.entries(it.cssVars).map(([k, v]) => `${k}{${Object.keys(v || {}).join(', ')}}`).join(' ')}`)
if (it.css) console.log(`CSS it adds: ${Object.keys(it.css).join(', ')}`)
console.log(`files:\n${files.map((f) => `   ${f.target || f.path}  (${(f.content || '').split('\n').length} lines${f.type ? ', ' + f.type.replace('registry:', '') : ''})`).join('\n')}`)

// the main file: its exports and its props with defaults (what you set when fitting), not the whole engine
const main = files.find((f) => /\.(t|j)sx$/.test(f.path || '') && /export\s+(default|function|const)/.test(f.content || '')) || files[0]
const src = main?.content || ''
if (src) {
  const exp = [...new Set([...src.matchAll(/export\s+(?:default\s+)?(?:function|const|class)\s+([A-Za-z0-9_]+)/g)].map((m) => m[1]))]
  if (/export\s+default/.test(src) && !/export\s+default\s+(function|class)/.test(src)) exp.push('default')
  console.log(`\nmain file ${main.target || main.path}: exports ${exp.join(', ') || '(none found)'}`)
  const lines = src.split('\n'), out = []
  // the props type: interface/type ...Props { ... }
  const pi = lines.findIndex((l) => /(interface|type)\s+\w*Props\b/.test(l))
  if (pi >= 0) { let depth = 0, seen = false; for (let k = pi; k < Math.min(lines.length, pi + 80); k++) { out.push(lines[k]); for (const ch of lines[k]) { if (ch === '{') { depth++; seen = true } if (ch === '}') depth-- } if (seen && depth <= 0) break } }
  // the defaults: the destructured parameters of the exported component
  const di = lines.findIndex((l, k) => k !== pi && /(export\s+(default\s+)?function\s+[A-Z]|const\s+[A-Z]\w*\s*[:=].*(=>|React\.FC|function))/.test(l))
  // stop where the parameter list closes: "}: SilkProps) {", "}) => {", ") {"
  if (di >= 0) { out.push(''); for (let k = di; k < Math.min(lines.length, di + 50); k++) { out.push(lines[k]); if (/\)\s*(:\s*[^={]+)?\s*(=>\s*\{?|\{)\s*$/.test(lines[k])) break } }
  if (out.length) console.log(`props and defaults:\n${out.join('\n')}`)
  console.log(`\nWhole file only if you need it: node source.mjs ${arg.includes(' ') ? JSON.stringify(arg) : arg} --file ${path.basename(main.target || main.path)}`)
}
