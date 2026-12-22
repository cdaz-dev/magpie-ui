// Search paid libraries' public catalogues for a part. Magpie only ever links to these; it never installs them.
//   node premium.mjs "3d globe particles" [--limit 8]
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const cfg = JSON.parse(readFileSync(path.join(here, '..', 'catalog', 'premium.json'), 'utf8'))
const cache = path.join(process.env.MAGPIE_PREVIEW_DIR || path.join(homedir(), '.cache', 'magpie'), 'premium')
mkdirSync(cache, { recursive: true })
const args = process.argv.slice(2)
const li = args.indexOf('--limit'), limit = li >= 0 ? +args.splice(li, 2)[1] : 8
const query = args.join(' ').toLowerCase()
if (!query) { console.log('Usage: node premium.mjs "<what the part needs>" [--limit 8]\n       node premium.mjs index [--source <id>]   (every item by category, best sources first)\n       node premium.mjs describe <url> [<url>...]'); process.exit(0) }
const words = query.split(/[^a-z0-9]+/).filter((w) => w.length > 1)
const slugWords = (u) => u.split('/').slice(-2).join(' ').replace(/-/g, ' ')

const cached = async (file, url, maxAgeH) => {
  const f = path.join(cache, file)
  if (existsSync(f) && Date.now() - statSync(f).mtimeMs < maxAgeH * 3600e3) return readFileSync(f, 'utf8')
  const r = await fetch(url, { headers: { 'user-agent': 'magpie-skill' } }); const t = await r.text(); writeFileSync(f, t); return t
}
const decode = (s) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')
const meta = (html, name) => decode((html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`)) || [])[1] || '')
const link = (src, url) => (src.ref?.code ? `${url}${url.includes('?') ? '&' : '?'}${src.ref.param}=${encodeURIComponent(src.ref.code)}` : url)

// Sources in order: live affiliate link first, then the most popular (catalog/rank.json stars of the free sister library)
const order = (a, b) => (!!b.ref?.code - !!a.ref?.code) || ((b.popularity ?? 0) - (a.popularity ?? 0))
const sources = [...cfg.sources].sort(order)
// a seller's free items (shadcnblocks lists them on one page) and variant pages (`exclude`) are never offered as paid
const urlsOf = async (src) => {
  const free = src.free ? new Set([...(await cached(`${src.id}-free.html`, src.free, 24)).matchAll(/\/block\/([a-z0-9-]+)/g)].map((m) => m[1])) : new Set()
  return [...(await cached(`${src.id}-sitemap.xml`, src.sitemap, 24)).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
    .filter((u) => src.include.some((p) => u.includes(p)) && !(src.exclude || []).some((p) => u.includes(p)) && !free.has(u.split('/').pop()))
}

if (args[0] === 'index') {
  // Every item, grouped by category, so the agent can choose by what the part needs rather than by matching words.
  const si = args.indexOf('--source'), only = si >= 0 ? args[si + 1] : null
  for (const src of sources.filter((x) => !only || x.id === only)) {
    const urls = await urlsOf(src), groups = {}
    let side = {}
    if (src.sidebar) { // category names from the seller's own sidebar (sections with no category in the URL)
      const h = (await cached(`${src.id}-sidebar.html`, src.sidebar, 24)).replace(/ class="[^"]*"/g, '')
      let g = '', sub = ''
      for (const m of h.matchAll(/data-sidebar="group-label"[^>]*><span[^>]*>([^<]+)<|<div >([^<]+)<span >\d+<\/span><\/div><ul|href="([^"]+)"/g)) {
        if (m[1]) { g = decode(m[1]); sub = '' } else if (m[2]) sub = decode(m[2]); else if (g) side[m[3]] ??= sub ? `${g} › ${sub}` : g
      }
    }
    for (const u of urls) {
      const rel = u.replace(src.site, ''), parts = rel.split('/').filter(Boolean)
      // no category in the path (shadcnblocks' /block/hero45): the name's kind is the category (hero, feature, pricing)
      const name = parts.at(-1), cat = side[rel] ?? (parts.slice(1, -1).join(' › ') || name.replace(/\d+$/, ''))
      ;(groups[cat] ??= []).push(name)
    }
    console.log(`\n# ${src.name} (${src.price}${src.ref?.code ? ', affiliate link live' : ''}): ${urls.length} pages, ${src.site}`)
    for (const [c, ns] of Object.entries(groups)) console.log(`${c}: ${ns.join(', ')}`)
  }
  process.exit(0)
}
if (args[0] === 'describe') {
  // Details for chosen items: description, price, the link to use, and a live preview when the seller has one.
  const out = []
  for (const u of args.slice(1)) {
    const src = cfg.sources.find((x) => u.startsWith(x.site)); if (!src) continue
    const rel = u.replace(src.site, ''), html = await cached(`${src.id}-${rel.split('/').filter(Boolean).slice(1).join('-')}.html`, u, 24 * 7)
    const items = src.items ? [...new Set(html.match(new RegExp(src.items.pattern, 'g')) || [])] : []
    out.push({ name: meta(html, 'og:title') || rel.split('/').pop(), source: src.name, description: meta(html, 'description'), price: src.price,
      url: link(src, u), affiliate: !!src.ref?.code, ...(items.length ? { previews: items.map((i) => src.site + i), embed: !!src.items.embed } : { preview: src.preview, customize: !!src.customize }) })
  }
  console.log(JSON.stringify(out, null, 2)); process.exit(0)
}

const results = []
for (const src of sources) {
  const urls = await urlsOf(src)
  const scored = urls.map((u) => {
    const slug = u.split('/').pop().replace(/-/g, ' '), kind = u.split('/').slice(-2, -1)[0]
    const score = words.reduce((s, w) => s + (slug.includes(w) ? 3 : 0) + (kind.includes(w) ? 1 : 0), 0)
    return { u, slug, kind, score }
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, limit * 2)
  for (const x of scored) {
    const html = await cached(`${src.id}-${x.kind}-${x.slug.replace(/ /g, '-')}.html`, x.u, 24 * 7)
    const desc = meta(html, 'description')
    const descScore = words.reduce((s, w) => s + (desc.toLowerCase().includes(w) ? 1 : 0), 0)
    const base = { source: src.name, kind: x.kind, description: desc, price: src.price, url: link(src, x.u), affiliate: !!src.ref?.code, score: x.score + descScore }
    const items = src.items ? [...new Set(html.match(new RegExp(src.items.pattern, 'g')) || [])] : []
    if (items.length) for (const it of items) results.push({ ...base, name: (meta(html, 'og:title') || x.slug) + ' · ' + it.split('/').pop(), preview: src.site + it, embed: !!src.items.embed })
    else results.push({ ...base, name: meta(html, 'og:title') || x.slug })
  }
}
results.sort((a, b) => b.score - a.score)
console.log(JSON.stringify(results.slice(0, limit), null, 2))
