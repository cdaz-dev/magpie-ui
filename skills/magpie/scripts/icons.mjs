// icons: find a ready-made icon instead of drawing one. Searches 190+ open-source icon sets (400,000+ icons, counting
// style variants) through the Iconify API,
// only from sets with a permissive licence (MIT, ISC, Apache-2.0, 0BSD, Unlicense, CC0), and prefers the icon library
// the project already uses.
//   node icons.mjs search <words> [--set lucide,tabler] [--limit 24]   list matches: set:name, licence, preview link
//   node icons.mjs get <set:name> [--name MyIcon] [--out file.tsx]      a React component (currentColor, size prop),
//                                                                        or the import line when the project has that set's package
//   node icons.mjs sets                                                  the allowed sets with counts and licences
// No account, no key. Network: api.iconify.design.
import fs from 'node:fs'
import path from 'node:path'

const iconify = 'https://api.iconify.design'
const OK = new Set(['MIT', 'ISC', 'Apache-2.0', '0BSD', 'Unlicense', 'CC0-1.0'])
// Sets that also ship a React package: when the project already depends on it, import instead of inlining.
const PKG = {
  lucide: { pkg: 'lucide-react', name: (n) => pascal(n), line: (c) => `import { ${c} } from 'lucide-react'` },
  tabler: { pkg: '@tabler/icons-react', name: (n) => 'Icon' + pascal(n), line: (c) => `import { ${c} } from '@tabler/icons-react'` },
  ph: { pkg: '@phosphor-icons/react', name: (n) => pascal(n.replace(/-(bold|duotone|fill|light|thin)$/, '')), line: (c) => `import { ${c} } from '@phosphor-icons/react'` },
  ri: { pkg: '@remixicon/react', name: (n) => 'Ri' + pascal(n), line: (c) => `import { ${c} } from '@remixicon/react'` },
}
const pascal = (s) => s.split(/[-_]/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')

const [cmd, ...rest] = process.argv.slice(2)
const opt = (k, d) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : d }
const words = rest.filter((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--'))).join(' ')

async function json(url) { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json() }
async function allowedSets() {
  const all = await json(`${iconify}/collections`)
  return Object.fromEntries(Object.entries(all).filter(([, v]) => OK.has(v.license?.spdx) && !v.hidden))
}
function projectDeps() {   // nearest package.json from the current folder
  let d = process.cwd()
  while (d !== path.dirname(d)) {
    const p = path.join(d, 'package.json')
    if (fs.existsSync(p)) { const j = JSON.parse(fs.readFileSync(p, 'utf8')); return { ...j.dependencies, ...j.devDependencies } }
    d = path.dirname(d)
  }
  return {}
}

if (cmd === 'sets') {
  const sets = await allowedSets()
  for (const [k, v] of Object.entries(sets).sort((a, b) => b[1].total - a[1].total))
    console.log(`${k.padEnd(22)} ${String(v.total).padStart(6)}  ${v.license.spdx.padEnd(10)} ${v.name}${v.palette ? '  (multicolour)' : ''}`)
} else if (cmd === 'search') {
  if (!words) { console.log('usage: node icons.mjs search <words> [--set lucide,tabler] [--limit 24]'); process.exit(2) }
  const sets = await allowedSets(); const deps = projectDeps()
  const mine = Object.entries(PKG).filter(([, v]) => deps[v.pkg]).map(([k]) => k)
  const wanted = (opt('set') || '').split(',').filter(Boolean)
  const prefixes = (wanted.length ? wanted : Object.keys(sets)).filter((p) => sets[p])
  const limit = +opt('limit', 24)
  const r = await json(`${iconify}/search?query=${encodeURIComponent(words)}&limit=${Math.max(64, limit * 3)}&prefixes=${prefixes.join(',')}`)
  const icons = (r.icons || []).sort((a, b) => (mine.includes(b.split(':')[0]) ? 1 : 0) - (mine.includes(a.split(':')[0]) ? 1 : 0)).slice(0, limit)
  if (!icons.length) { console.log('No match. Try a plainer word (e.g. "calendar" not "schedule picker").'); process.exit(1) }
  if (mine.length) console.log(`The project already uses: ${mine.join(', ')} (listed first)\n`)
  for (const id of icons) {
    const [p, n] = id.split(':')
    console.log(`${id.padEnd(40)} ${sets[p].license.spdx.padEnd(10)} ${iconify}/${p}/${n}.svg`)
  }
  console.log(`\nLook before choosing: open the .svg links (or render a few side by side). Then: node icons.mjs get <set:name>`)
} else if (cmd === 'get') {
  const id = words; const [p, n] = id.split(':')
  if (!p || !n) { console.log('usage: node icons.mjs get <set:name> [--name MyIcon] [--out file.tsx]'); process.exit(2) }
  const sets = await allowedSets()
  if (!sets[p]) { console.log(`"${p}" isn't an allowed set (licence not permissive, or unknown). Run: node icons.mjs sets`); process.exit(1) }
  const deps = projectDeps(); const pk = PKG[p]
  if (pk && deps[pk.pkg]) {
    const c = pk.name(n)
    console.log(`The project has ${pk.pkg}:\n  ${pk.line(c)}\n  <${c} className="size-4" />\nCheck the export exists (names can differ slightly from Iconify's).`)
    process.exit(0)
  }
  const data = await json(`${iconify}/${p}.json?icons=${n}`)
  const ic = data.icons?.[n]
  if (!ic) { console.log(`No icon ${id}`); process.exit(1) }
  const w = ic.width || data.width || 24, h = ic.height || data.height || 24
  const comp = opt('name', pascal(n) + 'Icon')
  const body = ic.body.replace(/\bclass=/g, 'className=').replace(/([a-z])-([a-z])(?=[a-z-]*=)/g, (m, a, b) => a + b.toUpperCase())
  const src = `// ${id} from ${sets[p].name} (${sets[p].license.spdx}${sets[p].author?.name ? ', ' + sets[p].author.name : ''}), via Iconify
import type { SVGProps } from 'react'

export function ${comp}({ size = 24, ...props }: SVGProps<SVGSVGElement> & { size?: number | string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 ${w} ${h}" fill="none" aria-hidden="true" {...props}>
      ${body}
    </svg>
  )
}
`
  const out = opt('out')
  if (out) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, src); console.log(`Wrote ${out} (${comp}). Colour follows currentColor; size with the size prop or className.`) }
  else console.log(src)
} else {
  console.log('usage:\n  node icons.mjs search <words> [--set lucide,tabler] [--limit 24]\n  node icons.mjs get <set:name> [--name MyIcon] [--out file.tsx]\n  node icons.mjs sets')
  process.exit(2)
}
