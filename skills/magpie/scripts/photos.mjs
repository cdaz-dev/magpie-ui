// photos.mjs: real, free photos for a page, with their credits. Searches Openverse (no key, no cost to anyone),
// stock-quality sources first (StockSnap, rawpixel), and only licences that allow commercial use with no share-alike
// strings (CC0, public domain, CC BY). Saves ONE numbered contact sheet to choose from by eye.
//
//   node photos.mjs search "<what the photo shows, in 2-4 plain words>" [--limit 9] [--wide | --tall | --square]
//   node photos.mjs get <number from the last search> [--out public/photos/<name>.jpg] [--max 2000]
//
// `get` downloads the full photo, scales it to at most --max px on its long side (JPEG), saves it, and adds its credit
// to CREDITS.md next to it. CC BY photos must also be credited on the page (the footer is fine); CC0 and public
// domain need nothing, but the credit file is kept anyway.
import { readFileSync, writeFileSync, mkdirSync, existsSync, appendFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { ROOT, appFor } from './workspace.mjs'

const [cmd, ...rest] = process.argv.slice(2)
const flag = (name, def) => { const i = rest.indexOf('--' + name); return i >= 0 ? rest.splice(i, 2)[1] : def }
const has = (name) => { const i = rest.indexOf('--' + name); if (i >= 0) rest.splice(i, 1); return i >= 0 }
const DIR = path.join(ROOT, 'photos'); mkdirSync(DIR, { recursive: true })
const LAST = path.join(DIR, 'last.json')
const API = 'https://api.openverse.org/v1/images/'
const UA = { 'user-agent': 'magpie-cli (+https://magpieui.dev)' }

async function query(q, extra) {
  const u = new URL(API)
  u.search = new URLSearchParams({ q, page_size: '20', license: 'cc0,pdm,by', mature: 'false', ...extra }).toString()
  const r = await fetch(u, { headers: UA })
  if (!r.ok) throw new Error(`Openverse said ${r.status}`)
  return (await r.json()).results || []
}

async function browserPage() {
  const app = appFor()
  if (!existsSync(path.join(app, 'package.json'))) return null
  try {
    const { chromium } = createRequire(path.join(app, 'package.json'))('playwright-core')
    const b = await chromium.launch({ args: ['--password-store=basic', '--use-mock-keychain'] })
    return { b, p: await b.newPage() }
  } catch { return null }
}

async function search() {
  const q = rest.filter((x) => !x.startsWith('--')).join(' ').trim()
  const limit = Math.min(12, Number(flag('limit', 9)) || 9)
  const aspect = has('wide') ? 'wide' : has('tall') ? 'tall' : has('square') ? 'square' : ''
  if (!q) { console.log('Usage: photos.mjs search "<what the photo shows>" [--limit 9] [--wide|--tall|--square]'); process.exit(1) }
  const a = aspect ? { aspect_ratio: aspect } : {}
  // Openverse matches every word, so a long description finds nothing: fall back to its first words
  const words = q.split(/\s+/), tries = [q, words.slice(0, 3).join(' '), words.slice(0, 2).join(' ')].filter((x, i, all) => x && all.indexOf(x) === i)
  let found = [], used = q
  for (const t of tries) { found = await query(t, { source: 'stocksnap,rawpixel', category: 'photograph', size: 'large', ...a }); used = t; if (found.length >= 3) break }
  if (found.length < limit) found = found.concat(await query(used, { category: 'photograph', size: 'large', ...a }).catch(() => []))
  const seen = new Set(), list = []
  // artworks slip in as "photographs" (rawpixel's public-domain paintings): their tags give them away
  const ART = /^(art|drawing|painting|illustration|engraving|vintage|etching|lithograph|sketch|poster)$/i
  const isArt = (r) => (r.tags || []).some((t) => ART.test(t.name))
  for (const r of found) { if (seen.has(r.id) || (r.width && r.width < 1000) || isArt(r)) continue; seen.add(r.id); list.push(r); if (list.length >= limit) break }
  if (!list.length) { console.log(`No photos for "${q}". Describe what is in the picture more plainly ("sliced watermelon on ice", not "summer vibes").`); return }
  writeFileSync(LAST, JSON.stringify({ q, list }, null, 2))
  console.log(`Photos for "${q}" (free to use; CC BY ones need a credit on the page):`)
  list.forEach((r, i) => console.log(`${i + 1}. ${r.title?.slice(0, 60) || 'untitled'} · ${r.width}x${r.height} · ${r.license.toUpperCase()} · ${r.source}${r.creator ? ' · by ' + r.creator : ''}`))
  const bp = await browserPage()
  if (!bp) { console.log('\n(no contact sheet: run `preview.mjs init` once in this project for one. Thumbnails:)\n' + list.map((r, i) => `${i + 1}. ${r.thumbnail}`).join('\n')); return }
  const cells = list.map((r, i) => `<figure><img src="${r.thumbnail}"><b>${i + 1}</b></figure>`).join('')
  await bp.p.setViewportSize({ width: 1200, height: 800 })
  await bp.p.setContent(`<style>body{margin:0;padding:10px;background:#e9e9ea;font:600 22px system-ui}main{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}figure{margin:0;position:relative;aspect-ratio:3/2;background:#ccc;border-radius:8px;overflow:hidden}img{width:100%;height:100%;object-fit:cover;display:block}b{position:absolute;left:8px;top:8px;background:#e63b2e;color:#fff;border-radius:6px;padding:2px 9px}</style><main>${cells}</main>`)
  await bp.p.waitForLoadState('networkidle').catch(() => {})
  const sheet = path.join(ROOT, 'sheets', 'photos-' + q.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50) + '.jpg')
  mkdirSync(path.dirname(sheet), { recursive: true })
  await bp.p.screenshot({ path: sheet, fullPage: true, type: 'jpeg', quality: 80 })
  await bp.b.close()
  console.log(`\nLOOK: ${sheet}\n(read that image; numbers match the list. Choose the one that fits the page's light, colour and mood, then: photos.mjs get <n> --out <file>)`)
}

async function get() {
  const n = Number(rest.find((x) => /^\d+$/.test(x)))
  const max = Number(flag('max', 2000)) || 2000
  let last = null; try { last = JSON.parse(readFileSync(LAST, 'utf8')) } catch {}
  const r = last?.list?.[n - 1]
  if (!r) { console.log('Run `photos.mjs search "<what it shows>"` first, then get one by its number.'); process.exit(1) }
  const slug = (r.title || last.q).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'photo'
  const out = path.resolve(flag('out', path.join('public', 'photos', slug + '.jpg')))
  mkdirSync(path.dirname(out), { recursive: true })
  const bp = await browserPage()
  if (bp) {
    // scale it down in the browser: a 5,000 px original is several megabytes the visitor never needs
    const data = await bp.p.evaluate(async ({ url, max }) => {
      const blob = await (await fetch(url)).blob(), img = await createImageBitmap(blob)
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      return c.toDataURL('image/jpeg', 0.84)
    }, { url: r.url, max }).catch(() => null)
    await bp.b.close()
    if (data) writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'))
  }
  if (!existsSync(out)) {
    const res = await fetch(r.url, { headers: UA })
    if (!res.ok) { console.log(`Couldn't download it (${res.status}). Pick another number.`); process.exit(1) }
    writeFileSync(out, Buffer.from(await res.arrayBuffer()))
  }
  const credit = `- ${path.basename(out)}: "${r.title || 'untitled'}"${r.creator ? ` by ${r.creator}` : ''}, ${r.license.toUpperCase()}${r.license_version ? ' ' + r.license_version : ''}, ${r.foreign_landing_url}`
  appendFileSync(path.join(path.dirname(out), 'CREDITS.md'), credit + '\n')
  console.log(`Saved ${out}`)
  console.log(r.license === 'by' ? `CC BY: credit it on the page (the footer is fine): Photo${r.creator ? ' by ' + r.creator : ''}, ${r.foreign_landing_url}` : 'Free to use with no credit needed; the credit is kept in CREDITS.md anyway.')
}

if (cmd === 'search') await search()
else if (cmd === 'get') await get()
else console.log('Usage:\n  photos.mjs search "<what the photo shows>" [--limit 9] [--wide|--tall|--square]\n  photos.mjs get <n> [--out public/photos/<name>.jpg] [--max 2000]')
