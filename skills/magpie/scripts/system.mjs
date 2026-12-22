// system.mjs: the design system of a reference site, short enough to design from.
//
//   node system.mjs <site>        e.g. stripe.com, linear.app, graza.co
//
// When the site has a DESIGN.md in Magpie's set (from VoltAgent/awesome-design-md, MIT), it prints the parts that
// carry the design: the overview and key characteristics, the type principles and free font substitutes, whitespace,
// depth, signature components and the do's and don'ts, plus the core tokens. Otherwise it measures the live site in a
// headless browser: fonts and the type scale, the colours that cover the most area, radii, shadows, how things move,
// and what's behind the content (gradients, images, canvas, video).
//
// Design from a system's principles (proportions, density, type, timing, how colour and atmosphere are used); take
// the palette from the brand you're building, unless the user asked to look like that site.
import { readFileSync, readdirSync, existsSync, lstatSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { ROOT, appFor } from './workspace.mjs'
const API = 'https://api.magpieui.dev'   // Magpie's public files (films, heart sheets, design systems): no account

const arg = process.argv.slice(2).find((x) => !x.startsWith('--'))
if (!arg) { console.log('Usage: system.mjs <site>   (e.g. stripe.com)'); process.exit(1) }
const DIR = process.env.MAGPIE_SYSTEMS_DIR || path.join(ROOT, 'systems')
const host = arg.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].toLowerCase()
const url = /^https?:/.test(arg) ? arg : `https://${host}`

// 1. A DESIGN.md for it? A local set first (MAGPIE_SYSTEMS_DIR or ~/.cache/magpie/systems), then Magpie's API.
const names = existsSync(DIR) ? readdirSync(DIR) : []
const first = host.split('.')[0]
let hit = names.find((n) => n === host) || names.find((n) => n === first) || names.find((n) => n.split('.')[0] === first)
let md = hit && existsSync(path.join(DIR, hit, 'DESIGN.md')) ? readFileSync(path.join(DIR, hit, 'DESIGN.md'), 'utf8') : ''
let source = hit && md ? (/awesome-design-md|repo\/design-md/.test(realpathSync(path.join(DIR, hit))) ? 'voltagent' : 'magpie') : ''
if (!md) {
  try {
    const index = await (await fetch(`${API}/systems/hosts.json`)).json()
    const name = Object.keys(index).find((n) => (index[n].hosts || []).includes(host)) || [host, first].find((n) => index[n])
    if (name) { md = await (await fetch(`${API}/systems/${encodeURIComponent(name)}.md`)).text(); hit = name; source = index[name].source }
  } catch {}
}
if (md) {
  const fm = md.match(/^---\n([\s\S]*?)\n---/)?.[1] || ''
  const body = md.slice(fm ? md.indexOf('---', 4) + 3 : 0)
  // sections by heading, keep the ones that carry the design
  const parts = {}
  let cur = ''
  for (const line of body.split('\n')) {
    const h = line.match(/^#{2,3}\s+(.*)/)
    if (h) { cur = h[1].trim().toLowerCase(); parts[cur] = []; continue }
    if (cur) parts[cur].push(line)
  }
  const pick = (re, max = 1600) => {
    const k = Object.keys(parts).find((x) => re.test(x))
    return k ? parts[k].join('\n').trim().slice(0, max) : ''
  }
  // tokens, compactly: colours, the display / heading / body type, radii, spacing
  const block = (name) => fm.match(new RegExp(`^${name}:\\n((?:  .*\\n?)+)`, 'm'))?.[1] || ''
  const colors = [...block('colors').matchAll(/^\s{2}([\w-]+):\s*"?([^"\n]+)"?/gm)].slice(0, 14).map((m) => `${m[1]} ${m[2]}`)
  const typo = block('typography')
  const roles = [...typo.matchAll(/^ {2}([\w-]+):\n((?: {4}.*\n?)+)/gm)]
    .filter((m) => /display|heading|body|caption|button/.test(m[1])).slice(0, 7)
    .map((m) => `${m[1]}: ${m[2].replace(/\n/g, ' ').replace(/\s+/g, ' ').replace(/fontFamily: "([^,"]+)[^"]*"/, '$1').trim()}`)
  const radii = [...block('rounded').matchAll(/^\s{2}([\w-]+):\s*(\S+)/gm)].map((m) => `${m[1]} ${m[2]}`).join(', ')
  const space = [...block('spacing').matchAll(/^\s{2}([\w-]+):\s*(\S+)/gm)].map((m) => `${m[1]} ${m[2]}`).join(', ')
  const out = [
    `Design system: ${host} (${source === 'voltagent' ? 'DESIGN.md from awesome-design-md by VoltAgent, MIT' : "DESIGN.md written by Magpie from the site's film and its measured styles"}; an interpretation, not the brand's own file)`,
    '', '## Overview', pick(/^overview/, 2600),
    '', '## Tokens', 'Colours: ' + colors.join(', '), 'Type:', ...roles.map((r) => '- ' + r), 'Radii: ' + radii, 'Spacing: ' + space,
    '', '## Type principles', pick(/^principles/), pick(/font substitutes/, 700),
    '', '## Whitespace', pick(/whitespace/, 700),
    '', '## Depth', pick(/decorative depth/, 700),
    '', '## Signature components', pick(/signature components/, 1500),
    '', "## Do", pick(/^do$/, 1200), '', "## Don't", pick(/^don.?t$/, 1200),
  ]
  console.log(out.join('\n').replace(/\n{3,}/g, '\n\n'))
  process.exit(0)
}

// 2. Otherwise, measure the live site.
const app = appFor()
if (!existsSync(path.join(app, 'package.json'))) { console.log(`No DESIGN.md for ${host}, and measuring the live site needs the headless browser: run \`preview.mjs init\` once in this project, then try again.`); process.exit(1) }
const { chromium } = createRequire(path.join(app, 'package.json'))('playwright-core')
const b = await chromium.launch({ args: ['--password-store=basic', '--use-mock-keychain'] })
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
  await p.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {})
  await p.waitForTimeout(2500)
  const s = await p.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden' }
    const all = [...document.querySelectorAll('body *')].filter(vis).slice(0, 4000)
    const tally = (pairs) => { const m = new Map(); for (const [k, w] of pairs) if (k) m.set(k, (m.get(k) || 0) + w); return [...m].sort((a, b) => b[1] - a[1]) }
    const area = (e) => { const r = e.getBoundingClientRect(); return Math.min(r.width * r.height, 1440 * 4000) }
    const type = (sel) => { const e = [...document.querySelectorAll(sel)].find(vis); if (!e) return null; const c = getComputedStyle(e); return `${c.fontFamily.split(',')[0].replace(/["']/g, '')} ${c.fontSize}/${c.lineHeight} weight ${c.fontWeight} tracking ${c.letterSpacing}` }
    const bgs = tally(all.map((e) => { const c = getComputedStyle(e).backgroundColor; return [c === 'rgba(0, 0, 0, 0)' ? '' : c, area(e)] }))
    const inks = tally(all.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => [getComputedStyle(e).color, e.textContent.length]))
    const radii = tally(all.map((e) => { const c = getComputedStyle(e); return [c.borderRadius !== '0px' ? c.borderRadius : '', 1] }))
    const shadows = tally(all.map((e) => [getComputedStyle(e).boxShadow !== 'none' ? getComputedStyle(e).boxShadow.slice(0, 90) : '', 1]))
    const moves = tally([...document.querySelectorAll('a, button, [role=button], input, [class*=card]')].map((e) => { const c = getComputedStyle(e); return [c.transitionDuration !== '0s' ? `${c.transitionDuration} ${c.transitionTimingFunction}` : '', 1] }))
    const grounds = all.filter((e) => e.getBoundingClientRect().top < 1400).map((e) => getComputedStyle(e).backgroundImage).filter((x) => x && x !== 'none').map((x) => x.slice(0, 160))
    const pads = tally([...document.querySelectorAll('section, main > *, footer')].filter(vis).map((e) => [getComputedStyle(e).paddingTop, 1]))
    return {
      title: document.title,
      type: { h1: type('h1'), h2: type('h2'), h3: type('h3'), body: type('p'), button: type('button, a[class*=button], a[class*=btn]'), nav: type('nav a, header a') },
      bgs: bgs.slice(0, 8).map((x) => x[0]), inks: inks.slice(0, 6).map((x) => x[0]),
      radii: radii.slice(0, 6).map((x) => x[0]), shadows: shadows.slice(0, 4).map((x) => x[0]),
      moves: moves.slice(0, 4).map((x) => x[0]), grounds: [...new Set(grounds)].slice(0, 5), pads: pads.slice(0, 5).map((x) => x[0]),
      canvas: document.querySelectorAll('canvas').length, video: document.querySelectorAll('video').length,
      sticky: [...document.querySelectorAll('header, nav')].some((e) => /sticky|fixed/.test(getComputedStyle(e).position)),
    }
  })
  console.log([
    `Design system: ${host}, measured from the live page ("${s.title.slice(0, 60)}")`,
    '', '## Type', ...Object.entries(s.type).filter(([, v]) => v).map(([k, v]) => `- ${k}: ${v}`),
    '', '## Colour (by area covered, then by text)', 'Surfaces: ' + s.bgs.join(' | '), 'Text: ' + s.inks.join(' | '),
    '', '## Shape and depth', 'Radii: ' + s.radii.join(', '), 'Shadows: ' + (s.shadows.join(' | ') || 'none'),
    '', '## Spacing', 'Section padding: ' + s.pads.join(', '),
    '', '## Motion', 'Transitions: ' + (s.moves.join(' | ') || 'none measured'), `Nav: ${s.sticky ? 'sticky' : 'scrolls away'}`,
    '', '## Behind the content', (s.grounds.length ? s.grounds.map((g) => '- ' + g).join('\n') : 'No background images or gradients near the top.') + `\nCanvas: ${s.canvas}, video: ${s.video}`,
    '', 'Read it with the site\'s film or screenshots: the numbers say how it is built, the pictures say how it feels.',
  ].join('\n'))
} finally { await b.close() }
