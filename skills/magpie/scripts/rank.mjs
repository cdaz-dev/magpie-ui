// Refresh catalog/rank.json: GitHub stars per library and its tier (A 5,000+, B 1,000+, C the rest).
// Asks GitHub's public API with no sign-in and reads no tokens or credentials: GitHub allows 60 requests an hour, so
// once it says stop, the libraries not reached keep their last stars and a run an hour later picks them up.
// An "override" tier on a library (say, one users keep dropping) is kept.
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const f = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'catalog', 'rank.json')
const doc = JSON.parse(readFileSync(f, 'utf8'))
let limited = false
const stars = async (repo) => {
  const r = await fetch(`https://api.github.com/repos/${repo}`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'magpie-rank' } }).catch(() => null)
  if (r && (r.status === 403 || r.status === 429) && r.headers.get('x-ratelimit-remaining') === '0') limited = true
  return r?.ok ? (await r.json()).stargazers_count : null
}
let done = 0, left = 0
for (const [name, lib] of Object.entries(doc.libraries)) {
  if (!lib.repo) continue
  if (limited) { left++; continue }
  const n = await stars(lib.repo); if (n == null) { if (limited) left++; else console.log('skipped ' + name); continue }
  lib.stars = n; lib.tier = n >= 5000 ? 'A' : n >= 1000 ? 'B' : 'C'; done++
}
doc.updated = new Date().toISOString().slice(0, 10)
writeFileSync(f, JSON.stringify(doc, null, 1)); console.log(`updated ${done} libraries in ${f}`)
if (left) console.log(`GitHub's hourly limit was reached: ${left} libraries kept their last stars. Run again in an hour.`)
