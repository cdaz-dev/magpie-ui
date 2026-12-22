// anchor.mjs: study the reference this page will be built from, by LOOKING at it.
//
//   node anchor.mjs <site or page URL>        e.g. wise.com, ui-sdk.dev, linear.app/pricing
//   node anchor.mjs <site> --dark             its dark-mode film too (when the site has one)
//   node anchor.mjs <site> --other            the site's other version (some sites serve two; Wise's two heroes)
//
// Prints the site's HEART SHEET (written by looking at its whole film and measuring what moves: on its own, on hover
// and with the scroll; what makes it good, its scale and density, a section map, its signature moments with search
// phrases, what's off on purpose, what must survive a rebrand), then its design system (system.mjs), then FILMS THE
// LIVE SITE (preview.mjs reference: current, and what the user sees) and lists its pages. When the live site can't be
// filmed (bot check, region block, a page that needs a real GPU), it downloads the library's film instead.
// Read every page: the words tell you what to look for, the pictures are the reference.
// Why: in Magpie's blind tests the agents read a reference's text, copied one surface detail and missed what made the
// site good (its scale, its structure, its moments). A heart is only seen by looking.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROOT } from './workspace.mjs'
const API = 'https://api.magpieui.dev'   // Magpie's public files (films, heart sheets, design systems): no account

const argv = process.argv.slice(2)
const arg = argv.find((x) => !x.startsWith('--'))
if (!arg) { console.log('Usage: anchor.mjs <site or page URL> [--dark] [--other]   (e.g. wise.com)'); process.exit(1) }
const want = { dark: argv.includes('--dark'), other: argv.includes('--other') }
const clean = arg.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase()
const host = clean.split('/')[0]
const slugOf = (u) => u.replace(/^https?:\/\//, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const here = path.dirname(fileURLToPath(import.meta.url))

let films = {}
try { films = await (await fetch(`${API}/systems/films.json`)).json() } catch {}
// the entry: this exact page, else the site's home page (with or without www)
const bare = (sl) => sl.replace(/^www-/, '')
const entries = Object.entries(films)
let [slug, f] = entries.find(([sl]) => bare(sl) === bare(slugOf(clean))) ||
  (clean === host ? entries.find(([, e]) => e.kind === 'site' && e.site.replace(/^www\./, '') === host) : null) || []

if (!f) {
  console.log([
    `${arg} is not in Magpie's reference library, so there is no heart sheet or film for it yet. Film it yourself:`,
    `  node ${path.join(here, 'preview.mjs')} reference https://${clean}`,
    'Then read EVERY frame it lists, top to bottom, and write its heart yourself before designing, under these headings:',
    'The heart (what makes it work, the one idea a sibling must carry) · Scale and density (the largest type as a share of',
    'the screen width, how full a screen is, the rhythm of sections, the grid) · Section map (every section top to bottom:',
    'layout, type scale, its moment) · Signature moments · Off on purpose · Type and colour · Must survive a rebrand.',
    '', 'Its design system, measured from the live page:', '',
  ].join('\n'))
  spawnSync(process.execPath, [path.join(here, 'system.mjs'), arg], { stdio: 'inherit' })
  process.exit(0)
}

// 1. the heart sheet
let heart = ''
if (f.heart) { try { const r = await fetch(`${API}/systems/heart.${slug}.md`); if (r.ok) heart = await r.text() } catch {} }
console.log(heart ? heart.replace(/<!--[\s\S]*?-->/g, '').trim() : `(No heart sheet for ${f.site} yet: write its heart yourself from the film below, under the headings The heart, Scale and density, Section map, Signature moments, Off on purpose, Must survive a rebrand.)`)

// 2. its design system (tokens, type, spacing, depth, do's and don'ts)
console.log('\n---\n')
spawnSync(process.execPath, [path.join(here, 'system.mjs'), f.kind === 'site' ? f.site : clean], { stdio: 'inherit' })

// 3. the film: the LIVE site first (it is current, and it is what the user sees), the library's film when the live
// one can't be made (a bot check, a region block, a page that needs a real GPU, no headless browser set up)
console.log('\n---\n')
console.log(`Filming the live site (${f.url}), a minute or two...`)
const live = spawnSync(process.execPath, [path.join(here, 'preview.mjs'), 'reference', f.url], { encoding: 'utf8', timeout: 420000 })
const said = (live.stdout || '') + (live.stderr || '')
const livePages = [...said.matchAll(/^\s+(\S+\/page-\d+\.jpg)\s*$/gm)].map((m) => m[1])
const liveDark = [...said.matchAll(/^\s+(\S+\/dark-\d+\.jpg)\s*$/gm)].map((m) => m[1])
const spoiled = /WARN\s+(BOT CHECK|UNSUPPORTED|BLANK)|FAILED|preview\.mjs init/.test(said) || !livePages.length
const dir = path.join(ROOT, 'anchors', slug); mkdirSync(dir, { recursive: true })
const get = async (tag, n) => {
  const out = []
  for (let k = 1; k <= n; k++) {
    const p = path.join(dir, `${tag || 'page'}-${k}.jpg`)
    if (!existsSync(p)) {
      try { const r = await fetch(`${API}/rsp/${f.id}-${tag}${k}.jpg`); if (!r.ok) break; writeFileSync(p, Buffer.from(await r.arrayBuffer())) } catch { break }
    }
    out.push(p)
  }
  return out
}
const look = 'Look for what the heart sheet names: the scale of the type against the screen, how full each screen is, the structure of each section, the moments, the details that are off on purpose. (The sheet\'s frame numbers count screens from the top of the library\'s film; the pages follow the same order.)'
if (!spoiled) {
  console.log(`THE FILM of ${f.url}, filmed live just now (1440 x 900, top to bottom, three screens a page). Read EVERY page now, in order, with your file-reading tool. ${look}`)
  for (const p of livePages) console.log('  ' + p)
  if (liveDark.length) { console.log('Its dark mode:'); for (const p of liveDark) console.log('  ' + p) }
  const warns = said.match(/^WARN.*$/gm) || []; for (const w of warns) console.log(w)
} else {
  const why = (said.match(/WARN\s+[A-Z ]+|FAILED[^\n]*|preview\.mjs init/) || ['no film'])[0].trim()
  console.log(`The live site couldn't be filmed here (${why.slice(0, 80)}), so this is the library's film of it, made ${f.at}. Read EVERY page now, in order, with your file-reading tool. ${look}`)
  for (const p of await get('', f.pages)) console.log('  ' + p)
  if (want.dark && f.dark_pages) { console.log('Dark mode:'); for (const p of await get('d', f.dark_pages)) console.log('  ' + p) }
  else if (f.dark_pages) console.log(`It has a real dark mode too: add --dark to see it (${f.dark_pages} pages).`)
}
if (want.other && f.b_pages) { console.log("The site's other version (some visitors get this one; from the library):"); for (const p of await get('b', f.b_pages)) console.log('  ' + p) }
else if (f.b_pages) console.log(`This site serves two versions: add --other to see the second (${f.b_pages} pages). If the user says the site looks different from your film, that's why: ask which one they see.`)
if (f.hover?.length) console.log(`Hover reacts on: ${f.hover.slice(0, 8).join(' · ').replace(/\n/g, ' ')}`)
