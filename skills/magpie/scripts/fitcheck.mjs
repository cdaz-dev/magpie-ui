// fitcheck: after fitting a component, list what still isn't the project's own skin.
//   node fitcheck.mjs <file...> [--root <project dir>]
// Flags, with file:line:
//   colour     a hardcoded colour (hex, rgb/hsl/oklch literal, bg-[#...]) or a Tailwind palette shade (zinc-500)
//              when the project itself doesn't use palette shades
//   size       an arbitrary font size, line height, letter spacing, padding, margin, gap or radius (text-[17px], p-[13px])
//   primitive  the file defines or imports its own Button/Input/Card/... while the project has components/ui/<name>
// A line containing "fitcheck-ok" is skipped (use it when the value is the effect itself, e.g. a shader's colour maths).
// Exit code 1 when anything is flagged.
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
let root = null
const files = []
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--root') root = args[++i]
  else files.push(path.resolve(args[i]))
}
if (!files.length) { console.log('usage: node fitcheck.mjs <file...> [--root <project dir>]'); process.exit(2) }
if (!root) {   // nearest folder with a package.json above the first file
  let d = path.dirname(files[0])
  while (d !== path.dirname(d) && !fs.existsSync(path.join(d, 'package.json'))) d = path.dirname(d)
  root = d
}

const PALETTE = 'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'
const UTIL = 'bg|text|border|from|via|to|ring|fill|stroke|shadow|outline|decoration|divide|placeholder|caret|accent'
const paletteRe = new RegExp(`(?<![\\w-])(?:[a-z-]+:)*(?:${UTIL})-(?:${PALETTE})-(?:50|[1-9]00|950)(?:\\/\\d+)?(?![\\w-])`, 'g')
const colourRes = [
  /(?<![\w&])#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![0-9a-zA-Z_-])/g,   // #fff, #ff00aa
  /\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(\s*[\d.][^)]*\)/g,                            // rgb(12, 4, 9) but not rgb(var(--x))
]
const arbSizeRe = /(?<![\w-])(?:[a-z-]+:)*(?:text|leading|tracking|p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y|rounded(?:-[a-z]+)?)-\[-?[\d.]+(?:px|rem|em)?\]/g
const PRIMS = ['Button', 'Input', 'Card', 'Badge', 'Dialog', 'Switch', 'Checkbox', 'Tabs', 'Tooltip', 'Select', 'Textarea', 'Label', 'Separator', 'Avatar', 'Popover', 'Slider']

// Does the project itself use Tailwind palette shades? (then they are its palette, not a leftover)
function walk(dir, out = [], depth = 0) {
  if (depth > 6) return out
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || ['node_modules', 'dist', 'build', 'out', '.next'].includes(e.name)) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out, depth + 1)
    else if (/\.(tsx|jsx|ts|js|vue|svelte|astro|html)$/.test(e.name)) out.push(p)
  }
  return out
}
const own = new Set(files)
let projectPalette = 0
for (const f of walk(root)) if (!own.has(f)) { try { projectPalette += (fs.readFileSync(f, 'utf8').match(paletteRe) || []).length } catch {} }
const paletteIsTheirs = projectPalette >= 20

const uiDir = ['components/ui', 'src/components/ui'].map((d) => path.join(root, d)).find((d) => fs.existsSync(d))
const projectPrims = new Map()
if (uiDir) for (const n of fs.readdirSync(uiDir)) {
  const base = n.replace(/\.(tsx|jsx|ts|js)$/, '')
  const name = PRIMS.find((p) => p.toLowerCase() === base.toLowerCase())
  if (name) projectPrims.set(name, path.join(uiDir, n))
}

const flags = []
for (const f of files) {
  let text
  try { text = fs.readFileSync(f, 'utf8') } catch { flags.push([f, 0, 'missing', 'file not found']); continue }
  const lines = text.split('\n')
  const isUiFile = uiDir && f.startsWith(uiDir + path.sep)
  lines.forEach((line, i) => {
    if (line.includes('fitcheck-ok')) return
    const t = line.trim()
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || /^import\s/.test(t) && !/['"]\.{1,2}\//.test(t)) return
    for (const re of colourRes) for (const m of line.matchAll(re)) flags.push([f, i + 1, 'colour', m[0]])
    if (!paletteIsTheirs) for (const m of line.matchAll(paletteRe)) flags.push([f, i + 1, 'colour', m[0]])
    for (const m of line.matchAll(arbSizeRe)) flags.push([f, i + 1, 'size', m[0]])
    if (!isUiFile) for (const [name, file] of projectPrims) {
      if (new RegExp(`(?:function|const|class)\\s+${name}\\b`).test(line)) flags.push([f, i + 1, 'primitive', `defines its own ${name}; the project has ${path.relative(root, file)}`])
      const imp = line.match(new RegExp(`import\\s*\\{[^}]*\\b${name}\\b[^}]*\\}\\s*from\\s*['"]([^'"]+)['"]`))
      if (imp && !/(^|\/)ui\/[a-z-]+$/.test(imp[1]) && !imp[1].startsWith('@/components/ui')) flags.push([f, i + 1, 'primitive', `imports ${name} from ${imp[1]}; the project has ${path.relative(root, file)}`])
    }
  })
}

const counts = {}, grouped = new Map()
for (const [f, line, kind, what] of flags) {
  counts[kind] = (counts[kind] || 0) + 1
  const k = `${f}\0${line}\0${kind}`
  if (!grouped.has(k)) grouped.set(k, [f, line, kind, new Set()])
  grouped.get(k)[3].add(what)
}
for (const [f, line, kind, whats] of grouped.values())
  console.log(`${path.relative(process.cwd(), f)}:${line}  ${kind.padEnd(9)} ${[...whats].join('  ')}`)
const summary = Object.entries(counts).map(([k, n]) => `${n} ${k}`).join(', ')
console.log(flags.length ? `\n${flags.length} to fix (${summary}).` : 'Clean: no hardcoded colours, off-scale sizes or duplicate primitives.')
if (paletteIsTheirs) console.log('(Tailwind palette shades are used across this project, so they count as its palette.)')
process.exit(flags.length ? 1 : 0)
