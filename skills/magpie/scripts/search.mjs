// Search many libraries at once without one unreachable library failing the whole search.
//   node search.mjs "<query>" [--libs @react-bits,@magicui] [--limit 8] [--type ui,component,block] [--refresh]
// Defaults to the core tier in catalog/components.json. Results are merged; libraries that didn't answer are listed.
// Fast path: each library's own index (registry.json) is fetched once a day into ~/.cache/magpie/index and searched
// in memory (names, titles, descriptions, categories), so a search across every library takes about a second. Only
// libraries without an index go through the shadcn CLI (slow: a Node process each, and a download on a fresh machine).
import { spawn } from 'node:child_process'
import { readFileSync, mkdtempSync, writeFileSync, rmSync, mkdirSync, existsSync, statSync } from 'node:fs'
import { tmpdir, homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const catalogDir = path.join(here, '..', 'catalog')
const args = process.argv.slice(2)
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args.splice(i, 2)[1] : d }
// libraries whose items are almost all paid (rank.json `paid`, e.g. CraftUI) only when named with --libs: their
// results could never be installed as free candidates
const paidLibs = (() => { try { return Object.entries(JSON.parse(readFileSync(path.join(catalogDir, 'rank.json'), 'utf8')).libraries).filter(([, v]) => v.paid).map(([k]) => k) } catch { return [] } })()
const libs = (opt('libs', '') || Object.keys(JSON.parse(readFileSync(path.join(catalogDir, 'components.json'), 'utf8')).registries).filter((k) => !paidLibs.includes(k)).join(',')).split(',').filter(Boolean)
const limit = opt('limit', '8'), type = opt('type', ''), refresh = args.includes('--refresh') && args.splice(args.indexOf('--refresh'), 1)
const query = args.join(' ')
if (!query) { console.log('Usage: node search.mjs "<query>" [--libs @a,@b] [--limit 8] [--type ui,component]'); process.exit(0) }
const win = process.platform === 'win32', npx = win ? 'npx.cmd' : 'npx'
const tmp = mkdtempSync(path.join(tmpdir(), 'magpie-search-'))

const one = (lib, attempt = 0) => new Promise((resolve) => {
  const file = path.join(tmp, lib.slice(1) + '.json')
  const cmd = ['-y', 'shadcn@4', 'search', lib, '-q', query, '-l', limit, '--json', ...(type ? ['-t', type] : [])]
  // write to a file: the CLI truncates piped output at 64 KB
  const p = spawn(win ? `${npx} ${cmd.join(' ')} > "${file}"` : 'sh', win ? [] : ['-c', `${npx} ${cmd.map((c) => `'${c.replace(/'/g, "'\\''")}'`).join(' ')} > '${file}' 2>/dev/null`], { cwd: catalogDir, shell: win })
  const to = setTimeout(() => p.kill(), 90000)
  p.on('close', async () => {
    clearTimeout(to)
    try { const s = readFileSync(file, 'utf8'); resolve({ lib, items: JSON.parse(s.slice(s.indexOf('{'))).items || [] }) }
    catch { if (attempt < 2) { await new Promise((r) => setTimeout(r, 2000)); resolve(one(lib, attempt + 1)) } else resolve({ lib, failed: true }) }
  })
})

// ---- fast path: the libraries' own indexes, cached for a day, searched in memory ----
const regs = JSON.parse(readFileSync(path.join(catalogDir, 'components.json'), 'utf8')).registries
const cacheDir = path.join(process.env.MAGPIE_PREVIEW_DIR || path.join(homedir(), '.cache', 'magpie'), 'index'); mkdirSync(cacheDir, { recursive: true })
const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1)
const types = type ? type.split(',').map((t) => 'registry:' + t.replace(/^registry:/, '')) : null
const indexOf = async (lib) => {
  const r = regs[lib]; if (!r) return null
  // the index sits where {name} is, or one level up when the address has a {style} part (ReUI, Dice UI)
  const base = typeof r === 'string' ? r : r.url, f = path.join(cacheDir, lib.slice(1) + '.json')
  const urls = [...new Set([base.replace('{style}/', '').replace('{name}', 'registry'), base.replace('{style}', 'new-york').replace('{name}', 'registry'), base.replace('{name}', 'registry')])].filter((u) => !u.includes('{'))
  if (!refresh && existsSync(f) && Date.now() - statSync(f).mtimeMs < 24 * 3600e3) { try { return JSON.parse(readFileSync(f, 'utf8')) } catch {} }
  try {
    let j = null
    for (const url of urls) {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: typeof r === 'object' && r.headers ? r.headers : {} }).catch(() => null)
      j = res?.ok ? await res.json().catch(() => null) : null
      if (j && Array.isArray(j.items)) break
    }
    if (!j || !Array.isArray(j.items)) return null
    const slim = j.items.map((i) => ({ name: i.name, type: i.type, title: i.title, description: i.description, categories: i.categories }))
    writeFileSync(f, JSON.stringify(slim)); return slim
  } catch { return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null } // offline: an old index beats none
}
const score = (i) => {
  const name = (i.name || '').toLowerCase().replace(/[-_]/g, ' '), title = (i.title || '').toLowerCase(), desc = (i.description || '').toLowerCase(), cats = (i.categories || []).join(' ').toLowerCase()
  let s = 0; for (const w of words) { if (name.includes(w)) s += 4; if (title.includes(w)) s += 3; if (cats.includes(w)) s += 2; if (desc.includes(w)) s += 1 }
  return words.length && words.every((w) => (name + ' ' + title + ' ' + cats + ' ' + desc).includes(w)) ? s + 5 : s // all words present ranks first
}
const indexed = await Promise.all(libs.map(async (lib) => ({ lib, idx: await indexOf(lib) })))
const results = indexed.filter((x) => x.idx).map(({ lib, idx }) => ({ lib, items: idx.filter((i) => !types || types.includes(i.type)).map((i) => ({ ...i, s: score(i) })).filter((i) => i.s > 0).sort((a, b) => b.s - a.s).slice(0, +limit) }))

// ---- slow path, only for libraries that publish no index ----
const queue = indexed.filter((x) => !x.idx).map((x) => x.lib)
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) results.push(await one(queue.shift())) }))
rmSync(tmp, { recursive: true, force: true })
// Best-known libraries first (catalog/rank.json: tier A, B, C by GitHub stars), taking turns between the libraries
// of a tier so one big library doesn't fill the list; each library's own relevance order is kept.
let rank = {}; try { rank = JSON.parse(readFileSync(path.join(catalogDir, 'rank.json'), 'utf8')).libraries } catch {}
const tierOf = (lib) => rank[lib]?.override ?? rank[lib]?.tier ?? 'C'
const lists = results.filter((r) => r.items?.length).map((r) => ({ lib: r.lib, tier: tierOf(r.lib), stars: rank[r.lib]?.stars ?? 0,
  // React Bits ships each component four ways (TS/JS x Tailwind/CSS): keep one, TS + Tailwind when it exists
  items: r.items.filter((i) => !/demo|example/i.test(i.name)).filter((i, _, all) => { const m = i.name.match(/^(.*)-(TS|JS)-(TW|CSS)$/); return !m || i.name === m[1] + '-TS-TW' || !all.some((o) => o.name === m[1] + '-TS-TW') && all.find((o) => o.name.startsWith(m[1] + '-'))?.name === i.name }).map((i) => ({ item: i.addCommandArgument || `${r.lib}/${i.name}`, type: i.type, tier: tierOf(r.lib), description: i.description || '' })) }))
  .sort((a, b) => a.tier.localeCompare(b.tier) || b.stars - a.stars)
const items = []
for (const t of ['A', 'B', 'C']) { const ls = lists.filter((l) => l.tier === t); for (let i = 0; ls.some((l) => l.items[i]); i++) for (const l of ls) if (l.items[i]) items.push(l.items[i]) }
const failed = results.filter((r) => r.failed).map((r) => r.lib)
console.log(JSON.stringify({ query, libraries: libs.length, results: items, ...(failed.length ? { unreachable: failed } : {}) }, null, 2))
