// logos: real brand logos (Discord, GitHub, Stripe, Vercel...) as SVG, from the open svgl library, instead of drawing
// them or using a letter in a circle. Light and dark versions where the brand has them.
//   node logos.mjs search <name>                 matches with their SVG links and brand guideline pages
//   node logos.mjs get <name> [--out dir] [--dark] download the SVG (picks the best match; --dark for the dark-mode file)
// Logos are the brands' trademarks: use them to refer to the brand (integrations, "works with", customer logos you
// really have), follow the brand page when there is one, and never alter them. No account, no key. Network: api.svgl.app.
import fs from 'node:fs'
import path from 'node:path'

const [cmd, ...rest] = process.argv.slice(2)
const opt = (k) => { const i = rest.indexOf('--' + k); return i >= 0 ? (rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[i + 1] : true) : undefined }
const words = rest.filter((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1] === '--out')).join(' ')
const routes = (x, key = 'route') => typeof x[key] === 'string' ? { light: x[key] } : (x[key] || {})

// svgl answers "no match" with a 404 (2026-12-09: a run crashed on it 7 times for "aws"). No match by search: try the
// whole list by initials ("aws" = Amazon Web Services) and by part of the name.
async function search(q) {
  try {
    const r = await fetch(`https://api.svgl.app?search=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(15000) })
    if (r.ok) { const j = await r.json(); if (Array.isArray(j) && j.length) return j }
    else if (r.status !== 404) { console.log(`svgl answered ${r.status}; try again in a moment.`); process.exit(1) }
    const all = await (await fetch('https://api.svgl.app', { signal: AbortSignal.timeout(15000) })).json()
    const k = q.toLowerCase().replace(/[^a-z0-9 ]/g, ''), initials = (t) => t.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map((w) => w[0]).join('')
    return all.filter((x) => initials(x.title) === k.replace(/ /g, '') || x.title.toLowerCase().includes(k))
  } catch (e) { console.log(`Couldn't reach svgl (${e.message}). Use the brand's own press page for an official SVG.`); process.exit(1) }
}
if (cmd === 'search' && words) {
  const hits = await search(words)
  if (!hits.length) { console.log(`No logo for "${words}" in svgl. Check the brand's own press/brand page for an official SVG.`); process.exit(1) }
  for (const x of hits.slice(0, 12)) {
    const r = routes(x), w = routes(x, 'wordmark')
    console.log(`${x.title} (${Array.isArray(x.category) ? x.category.join(', ') : x.category})`)
    console.log(`  logo:     ${r.light || ''}${r.dark ? `  dark: ${r.dark}` : ''}`)
    if (w.light) console.log(`  wordmark: ${w.light}${w.dark ? `  dark: ${w.dark}` : ''}`)
    if (x.brandUrl) console.log(`  brand rules: ${x.brandUrl}`)
  }
} else if (cmd === 'get' && words) {
  const hits = await search(words)
  const x = hits.find((h) => h.title.toLowerCase() === words.toLowerCase()) || hits[0]
  if (!x) { console.log(`No logo for "${words}".`); process.exit(1) }
  const r = routes(x); const url = (opt('dark') && r.dark) || r.light
  const svg = await (await fetch(url)).text()
  const dir = typeof opt('out') === 'string' ? opt('out') : '.'
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, path.basename(new URL(url).pathname))
  fs.writeFileSync(file, svg)
  console.log(`Wrote ${file} (${x.title}${opt('dark') && r.dark ? ', dark version' : ''}).${x.brandUrl ? ` Brand rules: ${x.brandUrl}` : ''}`)
} else {
  console.log('usage:\n  node logos.mjs search <name>\n  node logos.mjs get <name> [--out dir] [--dark]'); process.exit(2)
}
