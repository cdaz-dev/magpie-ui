// Magpie preview: see candidates move before anyone picks one.
//
//   node preview.mjs init                      scratch app (Vite + React + Tailwind + shadcn) with Magpie's libraries
//   node preview.mjs add @lib/item [...]       install candidates into it (never overwrites existing files)
//   (write one tile per candidate: <app>/src/tiles/<slug>.tsx, default export, optional `export const meta`)
//   node preview.mjs record [slug ...] [--seconds 4] [--fps 12] [--size 640x400]
//                                              film strips, GIFs and a contact sheet in <app>/out/
//   node preview.mjs serve                     live gallery of every tile, for the user to judge by eye
//
// The app lives in ~/.cache/magpie/preview (override with MAGPIE_PREVIEW_DIR).
import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync, statSync, symlinkSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import net from 'node:net'

const here = path.dirname(fileURLToPath(import.meta.url))
const CATALOG = path.join(here, '..', 'catalog', 'components.json')
// One preview app per project (see workspace.mjs): its own tiles, scenes and picks; node_modules shared.
import { ROOT, appFor, baseApp, setBase, npmDir, projectDir } from './workspace.mjs'
const APP = appFor()
const NPM_DIR = () => npmDir(APP) // npm always runs where node_modules really lives
const win = process.platform === 'win32'
const npx = win ? 'npx.cmd' : 'npx', npm = win ? 'npm.cmd' : 'npm'
const [cmd, ...rest] = process.argv.slice(2)
const PREMIUM = JSON.parse(readFileSync(path.join(here, '..', 'catalog', 'premium.json'), 'utf8'))
const flag = (name, def) => { const i = rest.indexOf('--' + name); return i >= 0 ? rest.splice(i, 2)[1] : def }
// which section's progress record/audit report to the picker (see setStatus); parsed before anything reads `rest`
const MARKS = rest.includes('--marks') ? (rest.splice(rest.indexOf('--marks'), 1), true) : false
const FOR = flag('for', ''), KIND = flag('kind', 'refresh'), ONLY = flag('only', '').split(',').filter(Boolean)
const run = (bin, args, opts = {}) => spawnSync(bin, args, { stdio: 'inherit', shell: win, ...opts })

// The picker app's entry (main.tsx) lives in its own file, so it is plain TSX with nothing to escape.
const HARNESS = readFileSync(path.join(here, 'templates', 'picker.tsx'), 'utf8')
const SKILL_VERSION = (() => { try { return readFileSync(path.join(here, '..', 'VERSION'), 'utf8').trim() } catch { return 'dev' } })()

const FITBOX = `import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
// The picker's Adjust handles: dw/dh widen or heighten the layout box the component is laid out in (it reflows, it
// is never stretched). onFit tells the slot a FitBox is inside, so it can offer the side handles.
export const FitAdjust = createContext<{ dw?: number; dh?: number; onFit?: () => void }>({})
// Renders children at a design size (as if full screen) and scales the whole thing to fit its slot.
export function FitBox({ w, h, children, cover = false }: { w: number; h: number; children: ReactNode; cover?: boolean }) {
  const { dw = 1, dh = 1, onFit } = useContext(FitAdjust)
  const W = Math.round(w * dw), H = Math.round(h * dh)
  const ref = useRef<HTMLDivElement>(null), [k, setK] = useState(1)
  useEffect(() => { onFit?.() }, [onFit])
  useEffect(() => {
    const el = ref.current; if (!el) return
    const ro = new ResizeObserver(([e]) => { const { width, height } = e.contentRect; setK((cover ? Math.max : Math.min)(width / W, height / H)) })
    ro.observe(el); return () => ro.disconnect()
  }, [W, H, cover])
  return (
    <div ref={ref} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', width: W, height: H, transform: \`translate(-50%, -50%) scale(\${k})\`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
    </div>
  )
}
`

const VITE_PLUGIN = `import fs from 'node:fs'
import path from 'node:path'
// Saves the picker's state to out/picks.json, for the agent to read.
// Every save carries the version (file time) it was made from; a save made from an older version is refused (409) and
// the page gets the file's state back. So a page that loaded before a restore, or a second tab, can't wipe newer choices.
export default function magpie() {
  return {
    name: 'magpie-picks',
    configureServer(server) {
      // what the agent is working on right now, per section (written by preview.mjs status/record/audit)
      server.middlewares.use('/__magpie/status', (req, res) => {
        const f = path.join(path.dirname(process.env.MAGPIE_PICKS || path.join(server.config.root, 'out', 'picks.json')), 'status.json')
        res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store')
        res.end(fs.existsSync(f) ? fs.readFileSync(f) : '{}')
      })
      // screenshots the user attaches to a polish: saved under out/attachments/, the absolute path goes in the request
      server.middlewares.use('/__magpie/upload', (req, res) => {
        const dir = path.join(path.dirname(process.env.MAGPIE_PICKS || path.join(server.config.root, 'out', 'picks.json')), 'attachments')
        const name = (new URL(req.url, 'http://x').searchParams.get('name') || 'screenshot.png').replace(/[^\\w.-]+/g, '-').slice(-80)
        const chunks = []; req.on('data', (c) => chunks.push(c))
        req.on('end', () => { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, Date.now() + '-' + name); fs.writeFileSync(f, Buffer.concat(chunks)); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ path: f })) })
      })
      // the agent's answers to quick requests (rewritten copy): { "<request id>": { "<original>": "<new>" } }
      server.middlewares.use('/__magpie/answers', (req, res) => {
        const f = path.join(path.dirname(process.env.MAGPIE_PICKS || path.join(server.config.root, 'out', 'picks.json')), 'answers.json')
        res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store')
        res.end(fs.existsSync(f) ? fs.readFileSync(f) : '{}')
      })
      server.middlewares.use('/__magpie/picks', (req, res) => {
        const file = process.env.MAGPIE_PICKS || path.join(server.config.root, 'out', 'picks.json')
        const rev = () => (fs.existsSync(file) ? String(fs.statSync(file).mtimeMs) : '')
        const current = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return {} } }
        res.setHeader('content-type', 'application/json')
        if (req.method === 'GET') { res.end(JSON.stringify({ ...current(), rev: rev() })); return }
        let body = ''
        req.on('data', (c) => (body += c))
        req.on('end', () => {
          let d = {}; try { d = JSON.parse(body || '{}') } catch {}
          if (d.rev !== undefined && d.rev !== rev()) { res.statusCode = 409; res.end(JSON.stringify({ ...current(), rev: rev() })); return }
          delete d.rev
          fs.mkdirSync(path.dirname(file), { recursive: true })
          fs.writeFileSync(file, JSON.stringify({ ...d, at: new Date().toISOString() }, null, 2))
          res.end(JSON.stringify({ rev: rev() }))
        })
      })
    },
  }
}
`

async function init() {
  appFor(projectDir(), { register: true })
  if (!existsSync(path.join(APP, 'package.json'))) {
    const base = baseApp()
    if (base && base !== APP) {
      // another project already has an app: copy its scaffold (not its tiles, scenes, picks or films) and share its
      // node_modules, so a new project takes seconds and no extra disk
      console.log('Creating this project\'s preview app from ' + base)
      const skip = new Set(['node_modules', 'out', '.vite-cache', 'tiles-unused'])
      const skipSrc = new Set(['tiles', 'scenes', 'motion.json', 'needs.json', 'premium-refs.json'])
      const skipMagpie = new Set(['polish', 'demos', 'fit', 'readme-features.tsx'])
      const copy = (from, to, rel = '') => {
        mkdirSync(to, { recursive: true })
        for (const f of readdirSync(from, { withFileTypes: true })) {
          const r = rel ? rel + '/' + f.name : f.name
          if (!rel && skip.has(f.name)) continue
          if (rel === 'src' && (skipSrc.has(f.name) || f.name.startsWith('@'))) continue // src/@components: misplaced files from before the alias fix
          if (rel === 'src/magpie' && skipMagpie.has(f.name)) continue
          if (rel === 'public' && ['films', 'posters', 'shots'].includes(f.name)) continue
          if (f.isDirectory()) copy(path.join(from, f.name), path.join(to, f.name), r); else copyFileSync(path.join(from, f.name), path.join(to, f.name))
        }
      }
      copy(base, APP)
      symlinkSync(path.join(npmDir(base), 'node_modules'), path.join(APP, 'node_modules'), 'junction')
    } else {
      mkdirSync(path.dirname(APP), { recursive: true })
      console.log('Creating the preview app (about a minute, once)...')
      const r = run(npx, ['-y', 'shadcn@4', 'init', '-t', 'vite', '-b', 'radix', '-n', path.basename(APP), '-y', '--no-monorepo', '-p', 'nova'], { cwd: path.dirname(APP) })
      if (r.status !== 0) process.exit(r.status ?? 1)
    }
  }
  if (!baseApp()) setBase(APP)
  if (!existsSync(path.join(APP, 'node_modules', 'playwright-core'))) run(npm, ['i', '-D', 'playwright-core'], { cwd: NPM_DIR() })
  const cfg = JSON.parse(readFileSync(path.join(APP, 'components.json'), 'utf8'))
  cfg.registries = { ...(cfg.registries || {}), ...JSON.parse(readFileSync(CATALOG, 'utf8')).registries }
  writeFileSync(path.join(APP, 'components.json'), JSON.stringify(cfg, null, 2))
  mkdirSync(path.join(APP, 'src', 'tiles'), { recursive: true }); mkdirSync(path.join(APP, 'src', 'scenes'), { recursive: true })
  await pickerChrome()
  writeFileSync(path.join(APP, 'src', 'main.tsx'), HARNESS); writeRefs()
  if (!existsSync(path.join(APP, 'src', 'motion.json'))) writeFileSync(path.join(APP, 'src', 'motion.json'), '{}')
  // Magpie's mark on the picker is loaded from magpieui.dev (the plugin ships no image a script names)
  mkdirSync(path.join(APP, 'public'), { recursive: true })
  scanNeeds()
  writeFileSync(path.join(APP, 'magpie-plugin.js'), VITE_PLUGIN)
  writeFileSync(path.join(APP, 'src', 'magpie-fit.tsx'), FITBOX)
  // everything Magpie adds while the picker runs, in one module the picker hot-swaps (new options pop in, no reload)
  writeFileSync(path.join(APP, 'src', 'magpie-data.ts'), `// Written by preview.mjs init. The picker accepts hot updates of this module, so options and pages Magpie adds
// appear in place instead of reloading the page.
export const tiles = import.meta.glob('./tiles/*.tsx', { eager: true })
export const scenes = import.meta.glob('./scenes/*.tsx', { eager: true })
export const refs = import.meta.glob('./premium-refs.json', { eager: true })
import motion from './motion.json'
import needs from './needs.json'
export { motion, needs }
`)
  if (!existsSync(path.join(APP, 'src', 'needs.json'))) writeFileSync(path.join(APP, 'src', 'needs.json'), '{}')
  // dark from the first paint, so a loading candidate never flashes white
  const ih = path.join(APP, 'index.html'); let html = readFileSync(ih, 'utf8')
  if (!html.includes('magpie-dark')) { html = html.replace('<head>', '<head>\n    <meta name="color-scheme" content="dark" />\n    <style id="magpie-dark">html, body { background: #0a0a0b; color-scheme: dark; }</style>'); writeFileSync(ih, html) }
  const vc = path.join(APP, 'vite.config.ts'); let v = readFileSync(vc, 'utf8')
  if (!v.includes('magpie-plugin')) { v = "import magpie from './magpie-plugin.js'\n" + v.replace('plugins: [', 'plugins: [magpie(), '); writeFileSync(vc, v) }
  // the picker writes picks.json into out/: Vite must not reload the page when it does (that wiped every choice)
  v = readFileSync(vc, 'utf8')
  if (!v.includes('magpie-watch')) { v = v.replace('plugins: [', "server: { watch: { ignored: ['**/out/**'] } }, // magpie-watch\n  plugins: ["); writeFileSync(vc, v) }
  // components written for Next.js read process.env at load; without this the whole picker is blank
  v = readFileSync(vc, 'utf8')
  if (!v.includes('magpie-process')) { v = v.replace('plugins: [', "define: { 'process.env': {} }, // magpie-process\n  plugins: ["); writeFileSync(vc, v) }
  // each app keeps its own dependency cache: apps share node_modules, and one cache there would be fought over
  v = readFileSync(vc, 'utf8')
  if (!v.includes('magpie-cache')) { v = v.replace('plugins: [', "cacheDir: '.vite-cache', // magpie-cache\n  plugins: ["); writeFileSync(vc, v) }
  writeFileSync(path.join(APP, '.magpie-version'), SKILL_VERSION) // serve re-runs init when Magpie is newer than this
  console.log(`Preview app ready for ${projectDir()}: ` + APP + `\nWrite tiles to ${path.join(APP, 'src', 'tiles')}/<slug>.tsx`)
}

// The picker's own sidebar is built from found components, fitted to it (Magpie eats its own cooking).
async function pickerChrome() {
  const src = path.join(APP, 'src')
  // the picker's own controls are found components (see templates/picker.tsx)
  const need = {
    '@react-bits/BranchedMenu-TS-TW': 'components/BranchedMenu.tsx', '@react-bits/Stack-TS-TW': 'components/Stack.tsx',
    '@react-bits/SpringCheck-TS-TW': 'components/SpringCheck.tsx', '@react-bits/RubberSegment-TS-TW': 'components/RubberSegment.tsx',
    '@react-bits/ElasticSlider-TS-TW': 'components/ElasticSlider.tsx', '@react-bits/Dock-TS-TW': 'components/Dock.tsx',
    '@cult-ui/border-beam-button': 'components/ui/border-beam-button.tsx', '@cult-ui/halo-button': 'components/ui/halo-button.tsx',
    '@smoothui/ai-prompt-input': 'components/smoothui/ai-prompt-input/index.tsx',
    '@animate-ui/icons-refresh-cw': 'components/animate-ui/icons/refresh-cw.tsx', '@animate-ui/icons-sparkles': 'components/animate-ui/icons/sparkles.tsx',
    '@smoothui/ai-suggestions': 'components/smoothui/ai-suggestions/index.tsx', '@react-bits/ShinyText-TS-TW': 'components/ShinyText.tsx',
    '@cult-ui/halo-card': 'components/ui/halo-card.tsx', '@react-bits/Grainient-TS-TW': 'components/Grainient.tsx',
    '@stealth/product-tour': 'components/ui/product-tour.tsx', '@crucible/sheen': 'components/crucible/sheen.tsx',
    '@assistant-ui/elements-task-card': 'components/assistant-ui/elements/task-card.tsx', '@react-bits/PromptBar-TS-TW': 'components/PromptBar.tsx',
  }
  const missing = Object.entries(need).filter(([, f]) => !existsSync(path.join(src, f))).map(([k]) => k)
  if (missing.length) await fastAdd(missing)
  for (const dep of ['perfect-freehand', 'roughjs']) if (!existsSync(path.join(APP, 'node_modules', dep))) run(npm, ['i', dep], { cwd: NPM_DIR() })
  // Stealth ships page-wide styles; keep only its tokens, scoped to .stealth
  const st = path.join(src, 'styles', 'stealth.css'), scoped = path.join(src, 'styles', 'stealth-tokens.css')
  if (existsSync(st) && !existsSync(scoped)) {
    const css = readFileSync(st, 'utf8'), block = (start) => { const a = css.indexOf(start); if (a < 0) return ''; const b = css.indexOf('{', a); return css.slice(b + 1, css.indexOf('}', b)) }
    const theme = css.slice(css.indexOf('@theme inline {'), css.indexOf('\n}', css.indexOf('@theme inline {')) + 2)
    writeFileSync(scoped, theme + '\n.stealth {' + block(':root,') + '}\n')
    const ic = path.join(src, 'index.css'); let idx = readFileSync(ic, 'utf8')
    if (!idx.includes('stealth-tokens')) writeFileSync(ic, idx.replace('@import "tailwindcss";', '@import "tailwindcss";\n@import "./styles/stealth-tokens.css";'))
  }
  // coss parts for the Done dialog, as the picker's own private copies in src/magpie/ui/: coss names its files ui/card,
  // ui/table, ui/button, and a project that already has shadcn's would keep those (no CardFrame, no card-style table)
  const coss = ['dialog', 'button', 'spinner', 'scroll-area', 'card', 'table', 'textarea', 'badge'], cossDir = path.join(src, 'magpie', 'ui')
  if (coss.some((n) => !existsSync(path.join(cossDir, n + '.tsx')))) {
    mkdirSync(cossDir, { recursive: true })
    for (const n of coss) {
      try {
        const j = await (await fetch(`https://coss.com/ui/r/${n}.json`, { signal: AbortSignal.timeout(20000) })).json()
        for (const f of j.files) writeFileSync(path.join(cossDir, path.basename(f.path)), '// coss ui (coss.com/ui), the picker\'s private copy: imports point at src/magpie/ui.\n' + f.content.replace(/@\/(components\/ui|registry\/[^'"]*?\/ui)\//g, '@/magpie/ui/').replace(/@\/registry\/[^'"]*?\/(lib|hooks)\//g, '@/$1/'))
      } catch (e) { console.log('coss ' + n + ' failed: ' + e.message + ' (the Done dialog needs it; run init again)') }
    }
    if (!existsSync(path.join(APP, 'node_modules', '@base-ui', 'react'))) run(npm, ['i', '@base-ui/react'], { cwd: NPM_DIR() })
  }
  // The agent chat's messages: HextaUI's message parts as private copies in src/magpie/hexta (their ui/button and
  // lib/motion clash with other libraries'); its scroll-to-latest button uses the coss copy, its theme only fills gaps
  const hx = path.join(src, 'magpie', 'hexta'), hxFiles = { 'message-scroller': 'message-scroller.tsx', message: 'message.tsx', bubble: 'bubble.tsx', motion: 'motion.ts' }
  if (Object.values(hxFiles).some((f) => !existsSync(path.join(hx, f)))) {
    mkdirSync(hx, { recursive: true }); const needDeps = new Set()
    for (const [n, f] of Object.entries(hxFiles)) {
      try {
        const j = await (await fetch(`https://hextaui.com/r/${n}.json`, { signal: AbortSignal.timeout(20000) })).json()
        for (const d of j.dependencies || []) needDeps.add(d.replace(/(?<=.)@[^/]*$/, ''))
        if (j.css) mergeTheme({ css: j.css }, 'hextaui ' + n)
        writeFileSync(path.join(hx, f), `// HextaUI ${n} (hextaui.com), the picker's private copy\n` + j.files[0].content
          .replace(/@\/components\/ui\/(message-scroller|message|bubble)(["'])/g, '@/magpie/hexta/$1$2').replace(/@\/components\/ui\/button(["'])/g, '@/magpie/ui/button$1')
          .replace(/@\/lib\/(hextaui-)?motion(["'])/g, '@/magpie/hexta/motion$2'))
      } catch (e) { console.log('hextaui ' + n + ' failed: ' + e.message + ' (the agent chat needs it; run init again)') }
    }
    try { mergeTheme(await (await fetch('https://hextaui.com/r/theme.json', { signal: AbortSignal.timeout(20000) })).json(), 'hextaui theme') } catch {}
    const miss = [...needDeps].filter((d) => !existsSync(path.join(APP, 'node_modules', d)))
    if (miss.length) run(npm, ['i', ...miss], { cwd: NPM_DIR() })
  }
  // Fitted copy of React Bits' PromptBar for the agent chat: Magpie composer's paperclip (opens the file picker) and its
  // white rounded send button, so every composer in the picker matches
  const pb = path.join(src, 'components', 'PromptBar.tsx'), pbFit = path.join(src, 'magpie', 'prompt-bar.tsx')
  if (existsSync(pb)) {
    let code = readFileSync(pb, 'utf8'), ok = true
    const sub = (a, b) => { if (!code.includes(a)) ok = false; code = code.replace(a, b) }
    sub("import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from 'motion/react';", "import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from 'motion/react';\nimport { ArrowUp, Paperclip, Square } from 'lucide-react';")
    sub(`            aria-label="Add files and sources"
            aria-expanded={plusOpen}
            data-on={plusOpen ? '' : undefined}
            onMouseDown={e => e.preventDefault()}
            onClick={() => {
              setModelOpen(false);
              setEffortOpen(false);
              setActive(0);
              setPlusOpen(v => !v);
              focusInput();
            }}
          >
            <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={2} />`, `            aria-label="Attach a file"
            onMouseDown={e => e.preventDefault()}
            onClick={() => {
              closeMenus();
              Promise.resolve(latest.current.onAttach?.()).then(files => {
                if (!files) return;
                setAttachments(a => [...a, ...(Array.isArray(files) ? files : [files])]);
              });
              focusInput();
            }}
          >
            <Paperclip size={16} aria-hidden="true" />`)
    sub(`            className="relative inline-grid h-7 w-7 flex-none cursor-pointer touch-manipulation place-items-center rounded-lg border-0 p-0 outline-none select-none [background:color-mix(in_srgb,var(--pb-ink)_12%,var(--pb-bg))] [color:color-mix(in_srgb,var(--pb-ink)_55%,var(--pb-bg))] [font:inherit] [-webkit-tap-highlight-color:transparent] [transition:background-color_200ms_ease,color_200ms_ease,transform_160ms_cubic-bezier(0.23,1,0.32,1)] disabled:cursor-default data-[armed]:[background:var(--pb-ink)] data-[armed]:[color:var(--pb-bg)] data-[pressed]:[transform:scale(var(--pb-press))] motion-reduce:data-[pressed]:[transform:none]"`,
        `            className="relative inline-grid size-9 flex-none cursor-pointer touch-manipulation place-items-center rounded-xl border-0 p-0 outline-none select-none bg-white/10 text-white/40 [-webkit-tap-highlight-color:transparent] [transition:background-color_200ms_ease,color_200ms_ease,transform_160ms_cubic-bezier(0.23,1,0.32,1)] disabled:cursor-default data-[armed]:bg-white data-[armed]:text-black data-[pressed]:[transform:scale(0.95)] motion-reduce:data-[pressed]:[transform:none]"`)
    sub("<SendGlyph busy={busy} morphDuration={morphDuration} squash={squash} tilt={tilt} />", "{busy ? <Square size={12} className=\"fill-current\" aria-hidden=\"true\" /> : <ArrowUp size={16} aria-hidden=\"true\" />}")
    if (ok) { mkdirSync(path.dirname(pbFit), { recursive: true }); writeFileSync(pbFit, "// Fitted by Magpie from @react-bits/PromptBar: the picker composer's paperclip and send button.\n" + code) }
    else console.log('PromptBar changed upstream: the fitted copy needs updating (magpie/prompt-bar.tsx)')
  }
  // Fitted copy of Crucible's Sheen for the Magpie mark on the loading screens: a plain wrapper, not a button
  const sh = path.join(src, 'components', 'crucible', 'sheen.tsx'), shFit = path.join(src, 'magpie', 'sheen-mark.tsx')
  if (existsSync(sh)) {
    const code = readFileSync(sh, 'utf8').replace('React.ComponentPropsWithoutRef<"button">', 'React.ComponentPropsWithoutRef<"span">')
      .replace('    <button\n', '    <span\n').replace('    </button>', '    </span>').replace('      disabled={disabled}\n', '')
      .replace('export function Sheen(', 'export function SheenMark(')
      // a mark is opaque, not button text: the light passes OVER it (Sheen keeps its content on top, z-10)
      .split('"sheen-idle pointer-events-none absolute').join('"sheen-idle pointer-events-none absolute z-20')
      .split('"sheen-rim pointer-events-none absolute').join('"sheen-rim pointer-events-none absolute z-20')
      .split('"pointer-events-none absolute inset-0 overflow-hidden').join('"pointer-events-none absolute z-20 inset-0 overflow-hidden')
      .replace('<span className="relative z-10">{children}</span>', '<span className="relative block">{children}</span>')
      // on a small mark the button's pass (3.5 % of the interval, ~0.1 s) reads as a flicker: a slower glide (~0.6 s at 3.2 s)
      .replace('9.5%     { transform: translateX(420%) skewX(-18deg); }', '24%      { transform: translateX(420%) skewX(-18deg); }')
      .replace('0%, 6.8% { transform: translateX(-360%)', '0%, 9%   { transform: translateX(-360%)').replace('10.8%    { transform: translateX(1300%)', '27%      { transform: translateX(1300%)')
      .replace('9%       { border-color: var(--sheen-color)', '17%      { border-color: var(--sheen-color)').replace('22%      { border-color: var(--sheen-afterglow)', '34%      { border-color: var(--sheen-afterglow)').replace('32%, 100% { border-color: var(--sheen-rim-base)', '48%, 100% { border-color: var(--sheen-rim-base)')
    if (code.includes('export function SheenMark(') && !code.includes('<button')) { mkdirSync(path.dirname(shFit), { recursive: true }); writeFileSync(shFit, '// Fitted by Magpie from @crucible/sheen: the same light pass on a plain wrapper (the Magpie mark), not a button.\n' + code) }
    else console.log('Sheen changed upstream: the fitted copy needs updating (magpie/sheen-mark.tsx)')
  }
  // Fitted copy of React Bits' Grainient for the loading screens: a transparent canvas that DITHERS IN from the centre
  // (an ordered Bayer threshold in its last pass, prop dither 0 -> 1 over ditherSeconds) over the picker, and out again
  const gr = path.join(src, 'components', 'Grainient.tsx'), grFit = path.join(src, 'magpie', 'grainient-dither.tsx')
  if (existsSync(gr)) {
    let code = readFileSync(gr, 'utf8'), ok = true
    const sub = (a, b) => { if (!code.includes(a)) ok = false; code = code.replace(a, b) }
    sub('uniform float uGrainSize;\nuniform float uFrame;', 'uniform float uGrainSize;\nuniform float uFrame;\nuniform float uDither;\nuniform float uCell;\nuniform float uRadial;\nfloat bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }\nfloat bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }\nfloat bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }')
    sub('  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);\n}`;', '  // Magpie: ordered-dither reveal, from the centre (uRadial 1) or all over at once (0); transparent where it is not in\n  float r = mix(uDither, (uDither * 1.6 - length((vUv - 0.5) * vec2(1.25, 1.0))) * 2.5, uRadial);\n  float a = r > bayer8(floor(gl_FragCoord.xy / uCell)) ? 1.0 : 0.0;\n  // leaving (all over), the last dots also fade together instead of switching off one by one\n  a *= mix(smoothstep(0.0, 0.55, uDither), 1.0, uRadial);\n  outColor = vec4(clamp(color, 0.0, 1.0) * a, a);\n}`;')
    sub("      alpha: false,", "      alpha: true,\n      premultipliedAlpha: true,")
    sub("    let introClock = settingsRef.current.intro && !reduce ? 0 : 1;", "    let introClock = settingsRef.current.intro && !reduce ? 0 : 1;\n    let ditherClock = reduce ? ditherRef.current : 0, tClock = 0;")
    sub("      if (introClock < 1) introClock = Math.min(1, introClock + dt / INTRO_SECONDS);", "      if (introClock < 1) introClock = Math.min(1, introClock + dt / INTRO_SECONDS);\n      // one clock for the whole entrance (dither and colour bloom); leaving runs it BACKWARDS, so the exit is the entrance reversed\n      { const end = Math.max(INTRO_SECONDS, ditherSecRef.current), dir = ditherRef.current > 0.5 ? 1 : -1; tClock = reduce ? (dir > 0 ? end : 0) : clamp(tClock + dir * dt, 0, end); ditherClock = Math.min(1, tClock / Math.max(0.05, ditherSecRef.current)); if (settingsRef.current.intro) introClock = Math.min(1, tClock / INTRO_SECONDS) }")
    sub("      gl.uniform1f(cu.uFrame, frameSeed);", "      gl.uniform1f(cu.uFrame, frameSeed);\n      gl.uniform1f(cu.uDither, ditherClock);\n      gl.uniform1f(cu.uCell, 3 * view.ratio);\n      gl.uniform1f(cu.uRadial, radialRef.current);")
    sub("introClock < 1 || trail.length", "introClock < 1 || (ditherRef.current > 0.5 ? tClock < Math.max(INTRO_SECONDS, ditherSecRef.current) : tClock > 0) || trail.length")
    sub("  dpr?: number;\n  style?: CSSProperties;", "  dpr?: number;\n  style?: CSSProperties;\n  /** Magpie: 1 dithers in, 0 dithers out */\n  dither?: number;\n  ditherSeconds?: number;\n  /** Magpie: 1 = the dither grows from the centre, 0 = it fills or thins everywhere at once */\n  radial?: number;")
    sub("  lightMode = false,\n  dpr,", "  lightMode = false,\n  dpr,\n  dither = 1,\n  ditherSeconds = 0.9,\n  radial = 1,")
    sub("  settingsRef.current = settings;", "  settingsRef.current = settings;\n  const ditherRef = useRef(dither); ditherRef.current = dither;\n  const ditherSecRef = useRef(ditherSeconds); ditherSecRef.current = ditherSeconds;\n  const radialRef = useRef(radial); radialRef.current = radial;")
    if (ok) { mkdirSync(path.dirname(grFit), { recursive: true }); writeFileSync(grFit, "// Fitted by Magpie from @react-bits/Grainient: a transparent canvas that dithers in from the centre, and out as the exact reverse.\n" + code) }
    else console.log('Grainient changed upstream: the dithered copy needs updating (magpie/grainient-dither.tsx); the loading screen fades instead')
  }
  // Fitted copy of Cult UI's HaloCard for premium offers: its pink/violet/cyan rim recoloured to the Premium tag's gold
  const hc = path.join(src, 'components', 'ui', 'halo-card.tsx'), hcFit = path.join(src, 'magpie', 'premium-card.tsx')
  if (existsSync(hc)) {
    mkdirSync(path.dirname(hcFit), { recursive: true })
    const gold = [['#ff0080', '#f3cf7f'], ['#7928ca', '#fff3cc'], ['#00d4ff', '#d9a441'], ['#0070f3', '#f3cf7f'], ['#f9cb28', '#ffe9a8'], ['#ff4d4d', '#c98f22'],
      ['rgba(255,0,128', 'rgba(243,207,127'], ['rgba(121,40,202', 'rgba(255,243,204'], ['rgba(0,212,255', 'rgba(217,164,65'], ['rgba(200,140,255', 'rgba(255,236,180'],
      ['rgba(232,121,249', 'rgba(243,207,127'], ['rgba(167,139,250', 'rgba(255,233,168'], ['rgba(34,211,238', 'rgba(217,164,65']]
    let code = readFileSync(hc, 'utf8'); for (const [a, b] of gold) code = code.split(a).join(b)
    writeFileSync(hcFit, "// Fitted by Magpie from @cult-ui/halo-card: the rim in the Premium tag's gold.\n" + code)
  }
  // Fitted copy of BranchedMenu: follows the picker's selection, so only the branch line moves on a change
  const bm = path.join(src, 'components', 'BranchedMenu.tsx'), bmFit = path.join(src, 'magpie', 'branched-menu.tsx')
  if (existsSync(bm)) {
    mkdirSync(path.dirname(bmFit), { recursive: true })
    let code = readFileSync(bm, 'utf8')
    code = code.replace(/(interface BranchedMenuChild \{[\s\S]*?)label: string;/, '$1label: ReactNode;')
      .replace(/(interface BranchedMenuItem \{[\s\S]*?)label: string;/, '$1label: ReactNode;')
      .replace('key={item.value ?? item.label}', 'key={item.value ?? String(i)}')
      .replace('const leafValue = item.value ?? item.label;', 'const leafValue = item.value ?? String(item.label);')
      // report a section opening after the update, never inside it (React warns: updating the picker while rendering)
      .replace('latest.current.onToggle?.(i, isOpen);', 'queueMicrotask(() => latest.current.onToggle?.(i, isOpen));')
      // when options are added the open list grows smoothly instead of jumping
      .replace('style={{ height: bodyH }}', "style={{ height: bodyH, transition: 'height 340ms cubic-bezier(0.23,1,0.32,1)' }}")
      .replace('  defaultActive?: string;', '  defaultActive?: string;\n  /** Magpie: controlled pick and open section (a new openKey re-opens openIndex after a click closed it) */\n  active?: string;\n  openIndex?: number;\n  openKey?: number;')
      .replace("  defaultActive = '',", "  defaultActive = '',\n  active: activeProp,\n  openIndex,\n  openKey,")
      .replace('const [active, setActive] = useState(', 'const [activeState, setActive] = useState(')
      .replace(/(const \[activeState, setActive\] = useState\([\s\S]*?\n  \}\);)/, `$1
  // fully controlled when the picker passes active: clicking a row never moves the highlight by itself
  const active = activeProp !== undefined ? activeProp : activeState;
  React.useEffect(() => { if (activeProp !== undefined) setActive(activeProp) }, [activeProp]);
  React.useEffect(() => { if (openIndex !== undefined) setOpen(new Set([openIndex])) }, [openIndex, openKey]);`)
    if (code.includes('activeProp !== undefined')) writeFileSync(bmFit, '// Fitted by Magpie from @react-bits/BranchedMenu: follows a controlled pick and open section.\n' + code)
  }
  // Fitted copy of SmoothUI's prompt input: can send with no text when marks or screenshots say it all
  const pi = path.join(src, 'components', 'smoothui', 'ai-prompt-input', 'index.tsx'), piFit = path.join(src, 'magpie', 'ai-prompt-input.tsx')
  if (existsSync(pi)) {
    mkdirSync(path.dirname(piFit), { recursive: true })
    const code = readFileSync(pi, 'utf8')
      .replace('  disabled?: boolean;', '  disabled?: boolean;\n  /** Magpie: allow sending with an empty box (marks or screenshots carry the request) */\n  allowEmpty?: boolean;')
      .replace('  disabled = false,', '  disabled = false,\n  allowEmpty = false,')
      .replace('const canSubmit = draft.trim().length > 0 && !disabled;', 'const canSubmit = (draft.trim().length > 0 || allowEmpty) && !disabled;')
      .replace(/from (['"])\.\.\//g, 'from $1@/components/smoothui/') // it now lives elsewhere: no relative imports
      // glass that sits in the picker's card instead of a black box; focus ring and send in white, the polish/writing accent.
      // No blur of its own: a blur inside the sidebar's blur leaves a seam down the sidebar when the border animates
      // no layout animation: it promotes the box to its own layer on focus, which makes Chromium redraw the
      // sidebar's backdrop blur in tiles and leaves a seam down the sidebar
      .replace('layout={shouldReduceMotion ? false : "position"}', 'layout={false}')
      .replace('"relative w-full rounded-2xl border bg-background"', '"relative w-full rounded-2xl border bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,.06)]"')
      .replace('isFocused ? "border-foreground/40" : "border-border"', 'isFocused ? "border-white/35" : "border-white/10"')
      .replace('? "bg-muted text-muted-foreground"', '? "bg-white/10 text-white/40"')
      .replace(': "bg-foreground text-background"', ': "bg-white text-black"')
      // marks travel with a polish: they show as chips in the box (icon + accent), like the screenshots do
      .replace('  size?: number;\n  name: string;\n};', '  size?: number;\n  name: string;\n  /** Magpie: an icon before the name, and an accent for marks drawn on the page */\n  icon?: ReactNode;\n  accent?: boolean;\n};')
      .replace('className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 py-1 pr-1 pl-2 text-xs"', 'className={cn("flex items-center gap-1.5 rounded-lg border py-1 pr-1 pl-2 text-xs", attachment.accent ? "border-[#c6a8ff]/40 bg-[#c6a8ff]/[0.12] text-[#ddd0ff]" : "border-border bg-muted/50")}')
      .replace('<span className="max-w-40 truncate">{attachment.name}</span>', '{attachment.icon}<span className="max-w-40 truncate">{attachment.name}</span>')
    if (code.includes('|| allowEmpty')) writeFileSync(piFit, '// Fitted by Magpie from @smoothui/ai-prompt-input: can send with marks or screenshots alone.\n' + code)
  }
  // Fitted copy of Vertical Tabs: always a list, never the narrow dropdown, full width
  const vt = path.join(src, 'components', 'ui', 'vertical-tabs.tsx'), fit = path.join(src, 'magpie', 'vtabs.tsx')
  if (existsSync(vt)) {
    mkdirSync(path.dirname(fit), { recursive: true })
    let code = readFileSync(vt, 'utf8')
    code = code.replace(/const wide: Record<Collapse, string> = \{[\s\S]*?\};/, 'const wide: Record<Collapse, string> = { sm: "block w-full", md: "block w-full" };')
      .replace(/const narrow: Record<Collapse, string> = \{[^}]*\};/, 'const narrow: Record<Collapse, string> = { sm: "hidden", md: "hidden" };')
    writeFileSync(fit, '// Fitted by Magpie from @stealth/vertical-tabs: always a full-width list.\n' + code)
  }
}

// The shadcn CLI asks about each existing file it would overwrite. Answering all of them up front (piping "n" lines)
// only reaches the FIRST question: the CLI then stops at the second, exits 0, and the item's own file is never written
// (HextaUI message-scroller). So answer each question "no" as it appears, and check the item's files landed.
function shadcnAdd(item) {
  return new Promise((ok) => {
    const p = spawn(npx, ['-y', 'shadcn@4', 'add', item], { cwd: APP, shell: win, stdio: ['pipe', 'pipe', 'pipe'] })
    let out = '', asked = 0
    const on = (d) => {
      out += d; const q = (out.match(/overwrite\?|Continue\?/g) || []).length
      while (asked < q) { asked++; p.stdin.write('n\n') }
    }
    p.stdout.on('data', on); p.stderr.on('data', on)
    const kill = setTimeout(() => p.kill(), 240000)
    p.on('close', (code) => { clearTimeout(kill); ok({ status: code, out }) })
  })
}
async function add(items) {
  if (!items.length) return console.log('Name at least one item, e.g. @react-bits/DotGrid-TS-TW')
  // one item at a time, so one bad item or network blip doesn't stop the rest; retried once.
  // Every overwrite question is answered "no", so shared files (utils, button) stay as they are.
  const failed = []
  for (const item of items) {
    let ok = false
    for (let tryNo = 0; tryNo < 3 && !ok; tryNo++) {
      if (tryNo) await new Promise((r) => setTimeout(r, 3000))
      const r = await shadcnAdd(item)
      ok = r.status === 0
      if (!ok && tryNo === 2) { const lines = r.out.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').split('\n').map((l) => l.trim()).filter(Boolean); failed.push(`${item}: ${lines.find((l) => /error|fail|not found|timeout|invalid|unknown/i.test(l)) ?? lines.slice(-3).join(' / ') ?? 'no output'}`) }
    }
    console.log(`${ok ? 'added ' : 'FAILED'} ${item}`)
  }
  if (failed.length) console.log('\nNot installed:\n' + failed.join('\n'))
}

// A library's theme item (registry:theme: beui, HextaUI) would replace the app's colours and variables wholesale, and
// the shadcn CLI asks first (piped answers made it FAIL with no reason). Add only what is missing instead: variables no
// rule defines yet, and its css once (marked), so its components get their tokens and nothing else changes.
function mergeTheme(item, spec) {
  const f = path.join(APP, 'src', 'index.css'); if (!existsSync(f)) return 'no src/index.css'
  let css = readFileSync(f, 'utf8'); const orig = css, cv = item.cssVars || {}
  const defined = (k) => new RegExp('--' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*:').test(orig)
  const blocks = [['@theme inline', cv.theme], [':root', cv.light], ['.dark', cv.dark]]
  let n = 0
  for (const [sel, vars] of blocks) {
    const miss = Object.entries(vars || {}).filter(([k]) => !defined(k)); if (!miss.length) continue
    css += `\n/* ${spec}: its missing ${sel} variables */\n${sel} {\n${miss.map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}\n`; n += miss.length
  }
  // shadcn's css object: nested rules, and a key with an empty object is a bare statement (`@apply ring-2;`)
  const ser = (o, pad = '') => Object.entries(o).map(([k, v]) => v && typeof v === 'object' ? (Object.keys(v).length ? `${pad}${k} {\n${ser(v, pad + '  ')}\n${pad}}` : `${pad}${k};`) : `${pad}${k}: ${v};`).join('\n')
  const mark = `/* magpie theme css: ${spec} */`
  if (item.css && Object.keys(item.css).length && !css.includes(mark)) css += `\n${mark}\n${ser(item.css)}\n`
  if (css !== orig) writeFileSync(f, css)
  return `theme: added ${n} missing variable${n === 1 ? '' : 's'}, kept yours`
}

// Fast install for Explore: fetch every item's registry JSON in parallel, write its files where shadcn would, then one
// npm install for all their dependencies. Items that need shadcn's own work (css, cssVars, tailwind changes, or base
// registry items that aren't installed yet) go through `add` instead, one at a time.
async function fastAdd(items) {
  const cfg = JSON.parse(readFileSync(path.join(APP, 'components.json'), 'utf8'))
  const regs = cfg.registries || {}, alias = cfg.aliases || {}
  const dir = (a) => path.join(APP, 'src', (a || '').replace(/^@\//, ''))
  const urlOf = (spec) => {
    if (/^https?:\/\//.test(spec)) return { url: spec }
    const m = spec.match(/^(@[^/]+)\/(.+)$/); if (!m || !regs[m[1]]) return null
    const r = regs[m[1]], tpl = typeof r === 'string' ? r : r.url
    // {style} as shadcn fills it (ReUI, Dice UI): without it the address 404s and paid items look like failures, not 401s
    return { url: tpl.replace('{name}', m[2]).replace('{style}', cfg.style || 'new-york'), headers: typeof r === 'string' ? {} : r.headers || {} }
  }
  const get = async (spec) => {
    const u = urlOf(spec); if (!u) throw new Error('unknown registry')
    for (let i = 0; i < 3; i++) {
      try { const r = await fetch(u.url, { headers: u.headers, signal: AbortSignal.timeout(20000) }); if (r.ok) return await r.json(); if (r.status === 404) throw new Error('not found'); if (r.status === 401 || r.status === 403) throw new Error('needs an account') } catch (e) { if (/not found|needs an account/.test(String(e.message)) || i === 2) throw e }
      await new Promise((ok) => setTimeout(ok, 1500))
    }
    throw new Error('no answer') // the registry kept refusing: let the full installer try
  }
  const targetOf = (f) => {
    // like shadcn: "~/x" is the project root, other targets sit under src/ (Next.js pages are skipped by the caller)
    // "@components/", "@ui/", "@lib/", "@hooks/" are shadcn's alias placeholders (Kara UI, beui, Creance use them):
    // the project's own folders, not folders named "@components" under src/
    const ph = f.target && f.target.match(/^@(components|ui|lib|hooks)\/(.+)$/)
    if (ph) return path.join(dir(alias[ph[1]] || (ph[1] === 'ui' ? '@/components/ui' : '@/' + ph[1])), ph[2])
    if (f.target) return f.target.startsWith('~/') ? path.join(APP, f.target.slice(2)) : path.join(APP, 'src', f.target)
    const t = f.type || ''
    const into = t === 'registry:ui' ? dir(alias.ui) : t === 'registry:lib' ? dir(alias.lib) : t === 'registry:hook' ? dir(alias.hooks) : dir(alias.components)
    // like shadcn's resolveNestedFilePath: keep the folders below the target folder's name ("components/assistant-ui/
    // elements/surfaces.tsx" -> components/assistant-ui/elements/), else the bare file name. Flattening broke
    // assistant-ui: its cards import ./surfaces, which shadcn puts in elements/ beside them
    const segs = f.path.replace(/^\/|\/$/g, '').split('/'), at = segs.indexOf(path.basename(into))
    return path.join(into, at === -1 ? segs[segs.length - 1] : segs.slice(at + 1).join('/'))
  }
  const fixImports = (code) => code.replace(/@\/registry\/[^'"]*?\/(ui|lib|hooks|components|blocks?)\//g, (_, k) => k === 'ui' ? (alias.ui || '@/components/ui') + '/' : k === 'lib' ? (alias.lib || '@/lib') + '/' : k === 'hooks' ? (alias.hooks || '@/hooks') + '/' : (alias.components || '@/components') + '/')
  // Some components import motion's type-only names (Transition, Variants...) as values. With Vite those imports are
  // kept, the browser finds no such export, and every page that loads the file goes blank. Mark them as types.
  const MOTION_TYPES = new Set(['Transition', 'Variants', 'Variant', 'MotionProps', 'HTMLMotionProps', 'SVGMotionProps', 'TargetAndTransition', 'MotionValue', 'Easing', 'AnimationPlaybackControls', 'ValueAnimationTransition', 'SpringOptions', 'UseInViewOptions', 'MotionStyle', 'PanInfo', 'DragControls', 'Target', 'ResolvedValues', 'Spring', 'Tween', 'Inertia', 'Keyframes', 'BezierDefinition', 'CustomDomComponent', 'ForwardRefComponent'])
  const typeOnly = (code) => code.replace(/import\s*\{([^}]*)\}\s*from\s*(['"])(motion\/react|framer-motion|motion)\2/g, (all, names, q, mod) =>
    `import {${names.split(',').map((n) => { const t = n.trim(); return t && !t.startsWith('type ') && MOTION_TYPES.has(t.split(/\s+as\s+/)[0]) ? n.replace(t, 'type ' + t) : n }).join(',')}} from ${q}${mod}${q}`)
  const seen = new Set(), deps = new Set(), slow = [], done = [], locked = [], clash = [], placed = new Map(), wrote = [], taken = []
  // the item's own file (ui/timeline.tsx for @diceui/timeline), not a shared helper (lib/utils.ts, ui/button.tsx)
  const own = (spec, f) => { if (/registry:(lib|hook|style|theme)/.test(f.type || '')) return false; const b = path.basename(f.path).replace(/\.(tsx|ts|jsx|js)$/, '').toLowerCase(), n = spec.split('/').pop().replace(/\.json$/, '').replace(/-(TS|JS)(-TW|-CSS)?$/i, '').toLowerCase(); return b === n || n.endsWith('-' + b) || b === 'index' && f.path.toLowerCase().includes('/' + n + '/') }
  const one = async (spec) => {
    if (seen.has(spec)) return; seen.add(spec)
    let item; try { item = await get(spec) } catch (e) { if (String(e.message).includes('needs an account')) { locked.push(spec); return } slow.push(spec); return }
    if (item?.type === 'registry:theme') { done.push(spec + '  (' + mergeTheme(item, spec) + ')'); return }
    if (!item || !Array.isArray(item.files)) { slow.push(spec); return }
    const some = (o) => o && typeof o === 'object' && Object.keys(o).length > 0
    if (some(item.css) || some(item.cssVars) || some(item.tailwind) || some(item.envVars)) { slow.push(spec); return }
    for (const rd of item.registryDependencies || []) {
      if (rd.startsWith('@') || /^https?:/.test(rd)) await one(rd)
      else if (!existsSync(path.join(dir(alias.ui), rd + '.tsx')) && !(rd === 'utils' && existsSync(path.join(dir(alias.lib), 'utils.ts')))) { slow.push(spec); return }
    }
    for (const f of item.files || []) {
      if (f.type === 'registry:page') continue // a framework page (Next.js app/), not part of the component
      const to = targetOf(f)
      placed.set(f.path.replace(/^\/+/, ''), to)
      // never overwrite: shared files stay as they are. But two libraries can ship DIFFERENT files at one path (Kara UI
      // and beui both ship lib/touch.ts): the second library's components then import names the kept file lacks
      if (existsSync(to)) {
        // only a real break counts: names the new library's file exports that the kept file doesn't
        const names = (c) => new Set([...c.matchAll(/export\s+(?:default\s+)?(?:async\s+)?(?:const|let|function|class|type|interface|enum)\s+(\w+)/g)].map((m) => m[1])
          .concat([...c.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s+as\s+/).pop().replace(/^type\s+/, '')).filter(Boolean))))
        const old = readFileSync(to, 'utf8'), kept = names(old), lost = [...names(f.content || '')].filter((x) => !kept.has(x))
        const same = (a) => a.replace(/\s+/g, '')
        // the item's OWN file already belongs to another library (Aceternity's and Dice UI's ui/timeline.tsx): importing it
        // would show the other library's component, so this item did not arrive, whatever names the two files share
        if (own(spec, f) && same(old) !== same(typeOnly(fixImports(f.content || ''))) && same(old) !== same(f.content || '')) { clash.push(path.relative(APP, to) + ': another library\'s file is already there; ' + spec + '\'s own version was NOT written'); taken.push(spec) }
        else if (lost.length) clash.push(path.relative(APP, to) + ': kept the first library\'s file; ' + spec + ' also needs ' + lost.join(', '))
        continue
      }
      mkdirSync(path.dirname(to), { recursive: true }); writeFileSync(to, typeOnly(fixImports(f.content || ''))); wrote.push({ to, from: f.path.replace(/^\/+/, '') })
    }
    for (const d of item.dependencies || []) deps.add(d)
    if (taken.includes(spec)) return // reported as not written below, never as "added"
    done.push(spec + '  ' + (item.files || []).filter((f) => f.type !== 'registry:page').map((f) => '@/' + path.relative(path.join(APP, 'src'), targetOf(f)).split(path.sep).join('/').replace(/\.(tsx|ts|jsx|js)$/, '')).join(' '))
  }
  // a few at a time, so a big batch doesn't trip rate limits
  const queue = [...items]; await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await one(queue.shift()) }))
  const moved = relinkImports(wrote, placed)
  const missing = [...deps].filter((d) => !existsSync(path.join(APP, 'node_modules', d.replace(/(?<=.)@[^/]*$/, ''))))
  if (missing.length) { console.log('npm install ' + missing.join(' ')); run(npm, ['i', ...missing], { cwd: NPM_DIR() }) }
  for (const d of done) console.log('added  ' + d)
  if (locked.length) console.log('Needs an account (skipped; private or paid registry): ' + locked.join(' '))
  if (clash.length) console.log('Same path, different file (troubleshooting.md):\n  ' + clash.join('\n  '))
  if (taken.length) console.log('NOT ADDED (its path belongs to another library\'s file): ' + taken.join(' ') + '\n  Install it under its own folder (copy its files from `view` into components/<library>/ and fix its imports), or drop it.')
  if (moved.length) console.log('Pointed relative imports at where their files landed:\n  ' + [...new Set(moved)].join('\n  '))
  if (slow.length) { console.log('Needs the full installer: ' + slow.join(' ')); await add(slow) }
}

// A registry can send one component's files to different folders while they import each other as siblings (Bollard:
// agent-action-approve.tsx to @ui/, its ./analyze to @components/agent-action-approve/), and the shadcn CLI writes
// them that way too. Every relative import of a file written in this run that no longer resolves is pointed at the
// file it meant: first by the registry's own paths (where it was beside the importer), else by a unique file name
// among this run's files. Returns what changed.
const CODE_EXT = ['.tsx', '.ts', '.jsx', '.js', '.mjs', '.css', '/index.tsx', '/index.ts', '/index.js']
function relinkImports(wrote, placed) {
  const resolves = (abs) => existsSync(abs) && statSync(abs).isFile() || CODE_EXT.some((e) => existsSync(abs + e))
  const stripExt = (p) => p.replace(/(\/index)?\.(tsx|ts|jsx|js|mjs)$/, '')
  const findPlaced = (regPath) => { for (const e of [''].concat(CODE_EXT)) if (placed.has(regPath + e)) return placed.get(regPath + e) }
  const changed = []
  for (const w of wrote) {
    if (!/\.(tsx|ts|jsx|js|mjs)$/.test(w.to)) continue
    const code = readFileSync(w.to, 'utf8')
    const next = code.replace(/(from\s*|import\s*\(?\s*)(['"])(\.{1,2}\/[^'"]+)\2/g, (all, pre, q, spec) => {
      if (resolves(path.resolve(path.dirname(w.to), spec))) return all
      let real = findPlaced(path.posix.normalize(path.posix.join(path.posix.dirname(w.from), spec)))
      if (!real) { const name = path.basename(spec).replace(/\.(tsx|ts|jsx|js)$/, ''), hits = [...new Set(placed.values())].filter((t) => path.basename(stripExt(t)) === name); if (hits.length === 1) real = hits[0] }
      if (!real) return all
      let rel = stripExt(path.relative(path.dirname(w.to), real)).split(path.sep).join('/'); if (!rel.startsWith('.')) rel = './' + rel
      changed.push(path.relative(APP, w.to) + ': ' + spec + ' -> ' + rel)
      return pre + q + rel + q
    })
    if (next !== code) writeFileSync(w.to, next)
  }
  return changed
}

// Explore drafts without hand-writing each tile: preview.mjs tiles <spec.json>. Each entry:
//   { slug, part, kind: background|text|block|raw, import: "import Silk from '@/components/Silk'",
//     el: "<Silk color='#17171c' />", pre: "const DATA = [...]" (optional code before it), name, library, item, why,
//     traits, rank, pool, w, h, fade, sample, asIs }
// sample: the slot's sample content, for the full-screen view; `el` reads the content as S (in the page, S is the
// slot's own sample, passed to Fitted). asIs: true when the component was built for something else and is shown as it
// comes, for its design (tagged "Other use"; Polish adapts it).
// background: fills its section (fade: 'left' keeps the text side clear); text: a headline at banner size beside
// the logo; block: a full-width section laid out at w x h (default 1280 x 620) and scaled to fit; raw: as it is.
// Existing tiles are left alone unless --force. Deeper fitting happens in Polish.
function writeTiles(file, force) {
  const spec = JSON.parse(readFileSync(file, 'utf8')), out = []
  for (const t of spec) {
    const f = path.join(APP, 'src', 'tiles', t.slug + '.tsx')
    if (existsSync(f) && !force) { console.log('exists ' + t.slug); continue }
    const meta = { ...(t.pool ? { pool: true } : {}), ...(t.asIs ? { asIs: true } : {}), traits: t.traits || [], rank: t.rank ?? 50, part: t.part, name: t.name, library: t.library, item: t.item, why: t.why, bg: t.bg || '#060607' }
    const fade = t.fade === 'left' ? " style={{ maskImage: 'linear-gradient(90deg, transparent 36%, #000 66%)', WebkitMaskImage: 'linear-gradient(90deg, transparent 36%, #000 66%)' }}" : ''
    const w = t.w || (t.kind === 'text' ? 1100 : 1280), h = t.h || (t.kind === 'text' ? 300 : 620)
    const fitted = t.kind === 'background' ? `<div className="dark absolute inset-0 overflow-hidden"${fade}>{el}</div>`
      : t.kind === 'text' ? `<FitBox w={${w}} h={${h}}><div className="dark flex h-full w-full items-center text-white"><div style={{ width: ${Math.round(w * 0.75)} }}>{el}</div></div></FitBox>`
      : t.kind === 'block' ? `<FitBox w={${w}} h={${h}}><div className="dark relative h-full w-full text-white">{el}</div></FitBox>`
      : `<>{el}</>`
    const full = t.kind === 'background' ? `<div className="dark relative h-full w-full" style={{ width: '100vw', height: '100vh' }}>{el}</div>`
      : `<div className="dark relative grid place-items-center text-white" style={{ width: '100vw', height: '100vh', background: '#060607' }}>${t.kind === 'raw' ? '{el}' : `<FitBox w={${w}} h={${h}}><div className="flex h-full w-full items-center justify-center">{el}</div></FitBox>`}</div>`
    const code = `${t.kind === 'raw' && !full.includes('FitBox') ? '' : "import { FitBox } from '@/magpie-fit'\n"}${t.import}

export const meta = ${JSON.stringify(meta)}
${t.pre ? '\n' + t.pre + '\n' : ''}
// the content it shows: the slot's sample in the page, this one on its own
const SAMPLE: any = ${JSON.stringify(t.sample ?? null)}
const El = ({ S }: { S: any }) => ${t.el}

export default function Tile() {
  const el = <El S={SAMPLE} />
  return ${full}
}

// Explore draft, fitted lightly (colours, the slot's content, size). Polish does the real fitting.
export function Fitted({ sample }: { sample?: any }) {
  const el = <El S={sample ?? SAMPLE} />
  return ${fitted}
}
`
    writeFileSync(f, code); out.push(t.slug)
  }
  console.log('wrote ' + out.length + ' tiles: ' + out.join(' '))
}

// What a tile needs from the browser, found by scanning its component and the local files it imports.
function scanNeeds() {
  const src = path.join(APP, 'src'), out = {}
  const resolve = (spec, from) => {
    const base = spec.startsWith('@/') ? path.join(src, spec.slice(2)) : spec.startsWith('.') ? path.join(path.dirname(from), spec) : null
    if (!base) return null
    for (const ext of ['', '.tsx', '.ts', '.jsx', '.js', '/index.tsx', '/index.ts']) if (existsSync(base + ext) && !base.endsWith('/') && (ext || /\.[jt]sx?$/.test(base))) return base + ext
    return null
  }
  for (const f of readdirSync(path.join(src, 'tiles')).filter((x) => x.endsWith('.tsx'))) {
    const seen = new Set(), todo = [path.join(src, 'tiles', f)], needs = new Set()
    while (todo.length) {
      const file = todo.pop(); if (seen.has(file)) continue; seen.add(file)
      const code = readFileSync(file, 'utf8')
      if (/navigator\.gpu|requestAdapter|from ['"]vgpu['"]|GPUCanvasContext/.test(code)) needs.add('webgpu')
      else if (/getContext\(\s*['"]webgl2|WebGL2RenderingContext|from ['"](three|ogl|@react-three\/fiber|cobe)['"]/.test(code)) needs.add('webgl')
      for (const m of code.matchAll(/from ['"]([@.][^'"]+)['"]/g)) { const r = resolve(m[1], file); if (r) todo.push(r) }
    }
    if (needs.has('webgpu')) needs.delete('webgl')
    out[f.slice(0, -4)] = [...needs]
  }
  writeFileSync(path.join(src, 'needs.json'), JSON.stringify(out, null, 2))
  return out
}

const freePort = () => new Promise((ok) => { const srv = net.createServer(); srv.listen(0, () => { const { port } = srv.address(); srv.close(() => ok(port)) }) })
const portFree = (port) => new Promise((ok) => { const srv = net.createServer(); srv.once('error', () => ok(false)); srv.listen(port, () => srv.close(() => ok(true))) })
// The picker keeps one address per project (from its workspace path), so a restart or an update doesn't leave the
// user's tab pointing at a dead port. Taken (another app, or this picker already running): the next few, then any.
const stablePort = async () => {
  let h = 0; for (const c of APP) h = (h * 31 + c.charCodeAt(0)) >>> 0
  for (let i = 0, base = 41000 + (h % 4000); i < 5; i++) if (await portFree(base + i)) return base + i
  return freePort()
}

async function startVite({ stable = false } = {}) {
  const port = stable ? await stablePort() : await freePort()
  const p = spawn(npx, ['vite', '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: APP, stdio: ['ignore', 'pipe', 'pipe'], shell: win, detached: !win })
  // never leave a server behind, even if recording crashes
  const stop = () => { try { win ? p.kill() : process.kill(-p.pid) } catch {} }
  process.on('exit', stop); process.on('SIGINT', () => { stop(); process.exit(130) }); process.on('uncaughtException', (e) => { stop(); console.error(e); process.exit(1) })
  return new Promise((ok, fail) => {
    let log = ''
    const to = setTimeout(() => fail(new Error('vite did not start:\n' + log.slice(-800))), 60000)
    p.stderr.on('data', (d) => { log += d })
    p.stdout.on('data', (d) => { log += d; if (String(d).includes('Local')) { clearTimeout(to); ok({ port, stop }) } })
  })
}

async function browser() {
  const req = createRequire(path.join(APP, 'package.json'))
  const { chromium } = req('playwright-core')
  const base = ['--password-store=basic', '--use-mock-keychain']
  // the real GPU first (heavy WebGL records smoothly), software rendering as the fallback
  const tries = [['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu'], ['--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu'], ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']]
  const launch = async (args) => { try { return await chromium.launch({ args: [...base, ...args] }) } catch { return null } }
  let b = await launch(tries[0])
  if (!b) { console.log('Downloading a headless Chromium for recording (once)...'); run(npx, ['-y', 'playwright-core', 'install', 'chromium'], { cwd: APP }) }
  for (const args of tries) {
    b = b || await launch(args); if (!b) continue
    const p = await b.newPage()
    const gpu = await p.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const e = c?.getExtension('WEBGL_debug_renderer_info'); return c ? (e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'webgl2') : '' })
    await p.close()
    if (gpu && (!/swiftshader/i.test(gpu) || args === tries[2])) { console.log('Rendering with: ' + gpu); return b }
    await b.close(); b = null
  }
  throw new Error('No browser could start')
}

async function record(slugs) {
  // films are for judging motion, so record them sharp (2x) and smooth (30 fps)
  const seconds = +flag('seconds', 6), fps = +flag('fps', 30), scale = +flag('scale', 2)
  const [W, H] = flag('size', '1280x800').split('x').map(Number)
  const all = readdirSync(path.join(APP, 'src', 'tiles')).filter((f) => f.endsWith('.tsx')).map((f) => f.slice(0, -4))
  const todo = slugs.length ? slugs : all
  const out = path.join(APP, 'out'); mkdirSync(out, { recursive: true })
  const needs = scanNeeds()
  const { port, stop } = await startVite(), b = await browser()
  const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0
  const report = []
  for (const [k, slug] of todo.entries()) {
    setStatus(FOR, KIND, 'Recording ' + (k + 1) + ' of ' + todo.length, k, todo.length)
    const dir = path.join(out, slug); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
    const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: scale })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.clock.install({ time: 0 })
    try { await page.goto(`http://localhost:${port}/?tile=${slug}`, { timeout: 30000 }) } catch (e) { errors.push('page did not load: ' + String(e.message).split('\n')[0]) }
    await page.waitForTimeout(1500); await page.clock.runFor(500)
    const n = Math.round(seconds * fps)
    let got = 0
    // A premium tile has no code here: film the live demo on the seller's public page instead.
    const tileSrc = readFileSync(path.join(APP, 'src', 'tiles', slug + '.tsx'), 'utf8')
    // the seller's page: meta.premium.preview when it is a URL, else meta.premium.url (either quote style, quoted keys
    // too: a tile written as JSON once filmed the picker's own placeholder card instead of the demo)
    const field = (k) => [...tileSrc.matchAll(new RegExp(`["']?${k}["']?\\s*:\\s*["']([^"']+)["']`, 'g'))].map((m) => m[1])
    const prem = [...field('preview'), ...field('url')].find((u) => /^https?:\/\//.test(u))
    let target = page
    if (prem) {
      const src = PREMIUM.sources.find((x) => prem.startsWith(x.site)) || {}
      await page.setViewportSize({ width: 1440, height: 1000 }) // the seller's desktop layout, not its phone one
      await page.goto(prem, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {})
      errors.length = 0; page.removeAllListeners('pageerror'); page.removeAllListeners('console') // the seller page's own warnings aren't the candidate's
      await page.clock.runFor(2500); await page.waitForTimeout(2500)
      target = (src.preview && await page.$(src.preview)) || await page.$('canvas') || page
      // meta.premium.customize: set the seller's Customize panel to the user's site first (real time, then pause again)
      const cz = tileSrc.match(/["']?customize["']?\s*:\s*(\{[^}]*\})/)
      if (cz && src.customize) {
        try {
          const { customize } = await import('./premium-customize.mjs')
          await page.clock.resume()
          console.log('  customized: ' + (await customize(page, JSON.parse(cz[1].replace(/'/g, '"').replace(/([{,]\s*)([A-Za-z_][\w]*)\s*:/g, '$1"$2":')))).join(', '))
          await page.waitForTimeout(3000)
        } catch (e) { errors.push('customize failed: ' + String(e.message).split('\n')[0]) }
        await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 1000).catch(() => {})
        // some demos re-mount their preview box when a setting changes: find it again
        target = (src.preview && await page.$(src.preview)) || await page.$('canvas') || page
      }
      if (target !== page) {
        await target.scrollIntoViewIfNeeded().catch(() => {})
        // hide the page's own floating bars (sticky header, promo strip) so they don't cover the demo
        await target.evaluate((el) => { for (const n of document.querySelectorAll('body *')) { const pos = getComputedStyle(n).position; if ((pos === 'fixed' || pos === 'sticky') && !n.contains(el)) n.style.visibility = 'hidden' } })
        await target.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      }
    }
    try {
      for (let i = 0; i < n; i++) { await page.clock.runFor(1000 / fps); await target.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92, timeout: 15000 }); got++ }
    } catch (e) { errors.push(`recording stopped after ${got} frames: too heavy or hung (${String(e.message).split('\n')[0]})`) }
    if (!got) { report.push({ slug, frames: 0, moved: false, errors }); console.log(`HUNG   ${slug}`); await page.close().catch(() => {}); continue }
    // a still frame means it never moved: flag it
    const a = readFileSync(path.join(dir, 'f0000.jpg')), z = readFileSync(path.join(dir, `f${String(got - 1).padStart(4, '0')}.jpg`))
    const moved = !a.equals(z)
    if (hasFfmpeg) {
      const inp = ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', path.join(dir, 'f%04d.jpg')]
      const pub = path.join(APP, 'public', 'films'); mkdirSync(pub, { recursive: true })
      // H.264 first: hardware-decoded almost everywhere. VP8 as a backup. (VP9 crawls in some Linux Chromium builds.)
      spawnSync('ffmpeg', [...inp, '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart', path.join(pub, slug + '.mp4')])
      spawnSync('ffmpeg', [...inp, '-vf', "scale='min(1920,iw)':-2", '-c:v', 'libvpx', '-b:v', '6M', '-crf', '8', '-auto-alt-ref', '0', path.join(pub, slug + '.webm')])
      spawnSync('ffmpeg', [...inp, '-vf', 'fps=12,scale=480:-1,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer', '-loop', '0', path.join(out, slug + '.gif')])
    }
    // keep only the frames the contact sheet uses
    const keep = new Set([0, 1, 2, 3, 4, 5].map((k) => Math.min(got - 1, Math.round((k * (got - 1)) / 5))))
    for (const f of readdirSync(dir)) { const k = +f.slice(1, 5); if (!keep.has(k)) rmSync(path.join(dir, f), { force: true }) }
    report.push({ slug, frames: got, moved, needs: needs[slug] || [], errors: errors.slice(0, 5) })
    console.log(`${moved ? 'moves ' : 'STILL '} ${errors.length ? errors.length + ' errors ' : ''}${(needs[slug] || []).includes('webgpu') ? 'NEEDS WEBGPU ' : ''}${slug}`)
    await page.close().catch(() => {})
  }
  // contact sheet: one row per candidate, six frames across time
  const rows = report.filter((r) => r.frames).map((r) => {
    const frames = [0, 1, 2, 3, 4, 5].map((k) => Math.min(r.frames - 1, Math.round((k * (r.frames - 1)) / 5)))
    return `<div class=r><div class=l>${r.slug}${r.moved ? '' : ' · STILL'}${r.errors.length ? ' · ERRORS' : ''}</div>${frames.map((f) => `<img src="file://${path.join(out, r.slug, `f${String(f).padStart(4, '0')}.jpg`)}">`).join('')}</div>`
  }).join('')
  const sheet = path.join(out, 'sheet.html')
  writeFileSync(sheet, `<style>body{margin:0;background:#111;color:#ddd;font:14px system-ui}.r{display:flex;gap:6px;align-items:center;padding:6px}.l{width:200px}img{width:200px;border-radius:6px}</style>${rows}`)
  const p = await b.newPage({ viewport: { width: 1480, height: 400 } })
  await p.goto('file://' + sheet); await p.waitForTimeout(800)
  await p.screenshot({ path: path.join(out, 'contact-sheet.png'), fullPage: true })
  writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
  await b.close(); stop()
  console.log(`\nContact sheet: ${path.join(out, 'contact-sheet.png')}\nGIFs: ${out}/<slug>.gif\nReport: ${path.join(out, 'report.json')}`)
}

// Put every candidate into its slot in the scene, photograph the slot, flag blanks, and make a sheet per part.
// The finishing pass's check: the built page next to what the user approved in the picker, section by section.
//   compare --url <built page> --map map.json [--scene <name>] [--phone] [--a11y]
//   map.json: { "<part>": "<css selector of that section on the built page>", ... }
// Approved = the scene with the user's picks, drafts, adjustments, order and text edits (as the picker shows it).
// --phone: the built page at 390 px, with sideways overflow found; --a11y: axe-core on the built page.
// Writes out/compare/<part>.png (approved | built), compare-sheet.png and report.json, and drives the building screen.
async function compare() {
  const url = flag('url', ''), mapFile = flag('map', ''), sceneName = flag('scene', '')
  const phone = rest.includes('--phone'), a11y = rest.includes('--a11y')
  if (!url || !mapFile) { console.log('Usage: preview.mjs compare --url <built page> --map map.json [--scene name] [--phone] [--a11y]'); process.exit(1) }
  const map = JSON.parse(readFileSync(mapFile, 'utf8')), parts = Object.keys(map)
  const scenesDir = path.join(APP, 'src', 'scenes')
  const name = sceneName || (existsSync(scenesDir) ? readdirSync(scenesDir).find((f) => f.endsWith('.tsx'))?.slice(0, -4) : null)
  if (!name) return console.log('No scene to compare with.')
  let picks = {}; try { picks = JSON.parse(readFileSync(path.join(APP, 'out', 'picks.json'), 'utf8')) } catch {}
  const sel = Object.fromEntries(Object.entries(picks.parts || {}).filter(([, v]) => v.picked).map(([k, v]) => [k, v.picked]))
  const out = path.join(APP, 'out', 'compare'); rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true })
  const total = parts.length + (phone ? 1 : 0) + (a11y ? 1 : 0); let n = 0
  const step = (s) => setStatus('__build', 'build', s, n++, total)
  const { port, stop } = await startVite(), b = await browser()
  const report = { url, scene: name, sections: [], phone: null, a11y: null }
  try {
    const ap = await b.newPage({ viewport: { width: 1440, height: 900 } })
    await ap.goto(`http://localhost:${port}/?scene=${name}&sel=${encodeURIComponent(JSON.stringify(sel))}`); await ap.waitForTimeout(2500)
    await ap.evaluate(([sel, picks, scene]) => window.postMessage({ type: 'magpie:sel', sel, focus: '', chrome: false, adjust: picks.adjust || {}, picks: sel, drafts: picks.drafts || [], order: (picks.order || {})[scene] || [], copy: (picks.copy || {})[scene] || {} }, '*'), [sel, picks, name])
    await ap.waitForTimeout(2500)
    const bp = await b.newPage({ viewport: { width: 1440, height: 900 } })
    await bp.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {}); await bp.waitForTimeout(2000)
    for (const part of parts) {
      step('Comparing ' + part + ' with what you approved')
      const row = { part, approved: null, built: null, problem: null }
      const slot = await ap.$(`[data-magpie-slot="${part}"]`)
      const block = slot && await slot.evaluateHandle((e) => e.closest('[data-section]') || e)
      if (block) { await block.scrollIntoViewIfNeeded().catch(() => {}); await ap.waitForTimeout(600); row.approved = path.join(out, part.replace(/[^\w-]+/g, '-') + '-approved.png'); await block.screenshot({ path: row.approved, timeout: 15000 }).catch(() => { row.approved = null }) }
      else row.problem = 'no slot "' + part + '" in the scene'
      const el = await bp.$(map[part])
      if (el) { await el.scrollIntoViewIfNeeded().catch(() => {}); await bp.waitForTimeout(800); row.built = path.join(out, part.replace(/[^\w-]+/g, '-') + '-built.png'); await el.screenshot({ path: row.built, timeout: 15000 }).catch(() => { row.built = null }) }
      else row.problem = (row.problem ? row.problem + '; ' : '') + 'nothing matches ' + map[part] + ' on the built page'
      report.sections.push(row); console.log((row.problem ? 'CHECK  ' : 'ok     ') + part + (row.problem ? '  (' + row.problem + ')' : ''))
    }
    if (phone) {
      step('Checking it on a phone')
      const pp = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
      await pp.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {}); await pp.waitForTimeout(2000)
      const wide = await pp.evaluate(() => { const w = innerWidth, out = []; for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.right > w + 1 && r.width > 0 && getComputedStyle(e).position !== 'fixed') out.push({ tag: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''), right: Math.round(r.right) }) } return { scroll: document.documentElement.scrollWidth, width: w, worst: out.sort((a, b) => b.right - a.right).slice(0, 5) } })
      // text cut off inside a box that hides overflow (a headline sliced at the banner's edge): nothing sticks out, so
      // the overflow check alone misses it
      const clipped = await pp.evaluate(() => {
        const out = []
        for (const e of document.querySelectorAll('body *:not(script):not(style):not(svg *)')) {
          if (![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue
          const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue
          for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
            const cs = getComputedStyle(a); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue
            const q = a.getBoundingClientRect()
            if (r.right > q.right + 2 || r.left < q.left - 2 || r.bottom > q.bottom + 2) out.push('"' + e.textContent.trim().slice(0, 40) + '"')
            break
          }
          if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible' && !out.includes(e.textContent)) out.push('"' + e.textContent.trim().slice(0, 40) + '" (truncated)')
        }
        return [...new Set(out)].slice(0, 8)
      })
      report.phone = { file: path.join(out, 'phone.png'), overflow: wide.scroll > wide.width ? wide : null, clipped }
      if (clipped.length) console.log('CLIPPED on a phone, text cut off by its box: ' + clipped.join(', '))
      await pp.screenshot({ path: report.phone.file, fullPage: true }).catch(() => {})
      console.log(report.phone.overflow ? `PHONE  the page is ${wide.scroll - wide.width}px wider than a 390px phone: ${wide.worst.map((x) => x.tag).join(', ')}` : 'ok     phone: nothing sticks out sideways')
    }
    if (a11y) {
      step('Checking keyboard and screen readers')
      const req = createRequire(path.join(APP, 'package.json'))
      let axe = null; try { axe = req.resolve('axe-core/axe.min.js') } catch { run(npm, ['i', '-D', 'axe-core'], { cwd: NPM_DIR() }); try { axe = createRequire(path.join(APP, 'package.json')).resolve('axe-core/axe.min.js') } catch {} }
      if (axe) {
        await bp.addScriptTag({ path: axe })
        const res = await bp.evaluate(async () => { const r = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'best-practice'] }); return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, count: v.nodes.length, where: v.nodes.slice(0, 3).map((x) => x.target.join(' ')) })) })
        const rank = { critical: 0, serious: 1, moderate: 2, minor: 3 }; res.sort((a, b) => (rank[a.impact] ?? 4) - (rank[b.impact] ?? 4))
        report.a11y = res
        console.log(res.length ? 'A11Y   ' + res.length + ' kinds of problem:\n' + res.map((v) => `       ${v.impact}: ${v.help} (${v.count}) ${v.where.join(' | ')}`).join('\n') : 'ok     accessibility: no axe violations')
      } else console.log('A11Y   axe-core could not be installed; check by hand')
    }
    // the sheet: approved | built per section, then the phone
    const img = (f) => f ? `<img src="file://${f}">` : '<div class=miss>missing</div>'
    const rows = report.sections.map((r) => `<h2>${r.part}${r.problem ? ' · ' + r.problem : ''}</h2><div class=r><figure>${img(r.approved)}<figcaption>Approved in the picker</figcaption></figure><figure>${img(r.built)}<figcaption>Built</figcaption></figure></div>`).join('')
    const sheet = path.join(out, 'sheet.html')
    writeFileSync(sheet, `<style>body{margin:0;padding:16px;background:#111;color:#ddd;font:13px system-ui}h2{margin:18px 0 8px;font-size:15px}.r{display:grid;grid-template-columns:1fr 1fr;gap:12px}figure{margin:0}img{width:100%;border-radius:8px;background:#000;display:block}.miss{height:120px;display:grid;place-items:center;background:#2a1212;border-radius:8px}figcaption{opacity:.6;margin-top:4px}.ph img{width:260px}</style>${rows}${report.phone ? `<h2>Phone (390 px)${report.phone.overflow ? ' · wider than the screen' : ''}</h2><div class=ph>${img(report.phone.file)}</div>` : ''}`)
    const sp = await b.newPage({ viewport: { width: 1500, height: 700 } }); await sp.goto('file://' + sheet); await sp.waitForTimeout(800)
    await sp.screenshot({ path: path.join(out, 'compare-sheet.png'), fullPage: true })
    writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
    n = total; setStatus('__build', 'build', 'Compared with what you approved', total, total)
    console.log(`\nSheet: ${path.join(out, 'compare-sheet.png')}\nLook at every row: the built section should read as the approved one (layout, motion, colours, copy, size). Fix each gap, then compare again.`)
  } finally { await b.close(); stop() }
}

// look: photograph the user's REAL page (not the picker's scene): the whole page and each section on desktop, the
// page on a phone, plus console errors, anything wider than the phone, text cut off by its box and (--a11y) axe.
// The agent reads the images: this is "check it by looking" for the default flow (agent picks, full polish).
// reference <url>: film a reference site the user added, the way Magpie's own library was filmed (capture v3, tested
// on 111 sites, 2026-12-09). A quick full-page screenshot ruins many real sites: cookie walls and region prompts cover
// them, discount pop-ups arrive with the first scroll, scroll stories freeze into one state, frames caught mid-glide
// show half a blank page, hero videos never play in a bundled Chromium. So: the installed Chrome (plays video), pop-ups
// answered by their own buttons (also inside iframes) and re-checked during the film, each frame taken once smooth
// scrolling settles, a frame every half screen or whenever the picture changes, and the film ends when the PAGE stops.
// Bot checks are never worked around: the agent asks the user for a screenshot instead (reference import).
//   reference <url>                                   -> out/reference/<site>/ first.jpg f01.jpg... film.jpg phone.jpg
//   reference import <url> <screenshot.png | recording.mp4>   the same frames from a person's full-size screenshot
const RF = {
  ARGS: ['--password-store=basic', '--use-mock-keychain', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
  ACCEPT: /^\s*(accept( all)?( cookies)?|accept (&|and) (close|continue)|allow( all)?( cookies)?|agree( (&|and) (close|continue))?|i agree|i accept|yes,? i agree|got it|ok(ay)?|ok with cookies|continue( to site)?)\s*$/i,
  STAY: /^\s*(stay( on| in| here)?\b.*|no,? stay.*|remain on.*|continue (shopping|browsing) (on|in) .*|keep (browsing|shopping).*)\s*$/i,   // region prompts
  CLOSE: /^\s*(close( dialog| modal| popup)?|dismiss|no,? thanks|no thank you|not now|maybe later|skip|×|✕)\s*$/i,   // never a bare "x": that's the X (Twitter) link
  CMP: ['#onetrust-accept-btn-handler', '#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll', '#CybotCookiebotDialogBodyButtonAccept',
    '#didomi-notice-agree-button', '[data-testid="uc-accept-all-button"]', '#truste-consent-button', '.cc-allow', '.cky-btn-accept',
    '#hs-eu-confirmation-button', '.osano-cm-accept-all', '[data-cookiefirst-action="accept"]', '#axeptio_btn_acceptAll',
    'button[id*="accept" i][id*="cookie" i]', 'button[class*="accept" i][class*="cookie" i]', '#klaviyo-bis-close', '.needsclick[aria-label*="close" i]'],
  STEP: 300, MAXF: 90, GAP: 0.9, SECONDS: 210,   // v4 (2026-12-17): a frame per 0.9 screen SCROLLED, not per picture change
}
// last resort after clicking: remove what still covers the page (dialogs, consent and newsletter layers) and unlock it
function rfUncover() {
  const vw = innerWidth, vh = innerHeight
  const hint = /cookie|consent|gdpr|privacy|modal|popup|pop-up|newsletter|klaviyo|attentive|region|locale|geo|country|overlay|backdrop|signup|sign-up|subscribe|discount|promo|onetrust|didomi|cmp/i
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); if (cs.position !== 'fixed' && cs.position !== 'sticky') continue
    const r = el.getBoundingClientRect(), area = (Math.min(r.right, vw) - Math.max(r.left, 0)) * (Math.min(r.bottom, vh) - Math.max(r.top, 0)) / (vw * vh)
    const tag = el.id + ' ' + el.className + ' ' + (el.getAttribute('role') || '') + ' ' + (el.getAttribute('aria-label') || '')
    const dialog = el.matches('[role=dialog],[role=alertdialog],[aria-modal=true],dialog[open]')
    if ((dialog || hint.test(tag)) && area > 0.04 && !/nav|header|menu/i.test(tag) && el.tagName !== 'NAV' && el.tagName !== 'HEADER') el.remove()
  }
  for (const e of [document.documentElement, document.body]) { e.style.setProperty('overflow', 'visible', 'important'); e.style.setProperty('overflow-x', 'clip', 'important'); e.style.removeProperty('position') }
  document.body.classList.remove('modal-open', 'no-scroll', 'overflow-hidden')
}
// the wheel moved nothing: scroll the window, else the biggest scrollable box (Oatly scrolls an inner box)
function rfScrollBox(dy) {
  const y = scrollY; scrollBy(0, dy); if (scrollY !== y) return 'window'
  let best = null, bh = 0
  for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el)
    if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 50 && el.clientHeight * el.clientWidth > bh) { best = el; bh = el.clientHeight * el.clientWidth } }
  if (best) { best.scrollBy(0, dy); return 'box' }
  return 'none'
}
async function rfPopups(pg, uncover = true) {
  const at = () => pg.url().split('#')[0].split('?')[0].replace(/\/$/, ''), home = at()   // a click that leaves the page is undone
  const [y0] = await rfPos(pg)
  // only what the visitor can see right now: a demo's own "Close" button further down is not a pop-up, and clicking it
  // scrolled ui-sdk.dev back up mid-film (a click scrolls its target into view), which filled v3 films with repeats
  const onScreen = async (x) => { const bb = await x.boundingBox({ timeout: 800 }).catch(() => null); return !!bb && bb.y + bb.height > 0 && bb.y < 900 && bb.width > 0 }
  // the first VISIBLE match of the first few: a page can hold hidden "Close" buttons before the pop-up's own (Opal)
  const tap = async (loc, t = 1500) => { try { const n = Math.min(await loc.count(), 6); for (let k = 0; k < n; k++) { const x = loc.nth(k); if (await x.isVisible() && await onScreen(x)) { await x.click({ timeout: t }); await pg.waitForTimeout(550); return } } } catch {} }
  for (const fr of pg.frames()) {   // consent managers often live in an iframe
    for (const sel of RF.CMP) await tap(fr.locator(sel))
    for (const [pat, roles] of [[RF.ACCEPT, ['button', 'link']], [RF.STAY, ['button', 'link']], [RF.CLOSE, ['button']]]) for (const r of roles) await tap(fr.getByRole(r, { name: pat }))
  }
  for (const sel of ['[aria-label*="close" i]', '[aria-label*="dismiss" i]']) await tap(pg.locator(sel), 1200)
  await pg.keyboard.press('Escape').catch(() => {})
  if (at() !== home) { await pg.goBack({ waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(1500) }
  if (uncover) await pg.evaluate(rfUncover).catch(() => {})
  const [y1] = await rfPos(pg)
  if (y1 !== y0) { await pg.evaluate((y) => { const b = document.querySelector('[data-cap-scroller]'); if (b) b.scrollTop = y; else scrollTo(0, y) }, y0).catch(() => {}); await pg.waitForTimeout(300) }
}
const rfNoOverflow = (pg) => pg.addStyleTag({ content: 'html,body{overflow-x:clip!important}' }).catch(() => {})   // a sliding element must not widen the page
// where the page scrolls: the window, or the largest inner box that scrolls (Gumroad, Oatly), marked once
const rfPos = (pg) => pg.evaluate(() => {
  const se = document.scrollingElement
  if (se.scrollHeight > innerHeight + 50) return [Math.round(scrollY), se.scrollHeight, innerHeight]
  let b = document.querySelector('[data-cap-scroller]')
  if (!b) { let bh = 0
    for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el)
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 50 && el.clientHeight * el.clientWidth > bh) { b = el; bh = el.clientHeight * el.clientWidth } }
    if (b) b.setAttribute('data-cap-scroller', '1') }
  return b ? [Math.round(b.scrollTop), b.scrollHeight, b.clientHeight] : [Math.round(scrollY), se.scrollHeight, innerHeight]
}).catch(() => [0, 0, 900])
// back to the true top, with the largest headline in view (pages that load part way down, smooth-scroll libraries)
async function rfTop(pg) {
  for (let k = 0; k < 4; k++) {
    if (k < 2) await pg.evaluate(() => { history.scrollRestoration = 'manual'; scrollTo({ top: 0, behavior: 'instant' }); document.scrollingElement.scrollTop = 0; const b = document.querySelector('[data-cap-scroller]'); if (b) b.scrollTop = 0 }).catch(() => {})
    else { await pg.mouse.move(720, 450); for (let i = 0; i < 6; i++) await pg.mouse.wheel(0, -4000) }
    await pg.waitForTimeout(900)
    const [y] = await rfPos(pg)
    if (y === 0) return true
  }
  return false
}
// the page's own colours on the first screen: compared before and after switching to dark IN THE SAME VISIT (a reload
// can serve another A/B version, and a cookie wall dims a page: both were mistaken for dark modes before v4)
const rfColours = (pg) => pg.evaluate(() => { const out = [getComputedStyle(document.documentElement).backgroundColor, getComputedStyle(document.body).backgroundColor]; let n = 0
  for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.width * r.height < 400) continue; const cs = getComputedStyle(el); out.push(cs.color + '|' + cs.backgroundColor); if (++n > 400) break }
  return out }).catch(() => [])

// The installed Chrome or Edge first: Playwright's bundled Chromium has no H.264, so hero videos stay black.
async function rfBrowser() {
  const req = createRequire(path.join(APP, 'package.json')), { chromium } = req('playwright-core')
  const pf = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean)
  const paths = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/lib/chromium/chromium', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    ...pf.map((d) => path.join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'))]
  for (const o of [{ channel: 'chrome' }, { channel: 'msedge' }, ...paths.filter((p) => existsSync(p)).map((p) => ({ executablePath: p }))]) {
    try { return { b: await chromium.launch({ headless: true, args: RF.ARGS, ...o }), video: true } } catch {}
  }
  return { b: await browser(), video: false }
}
// a blank page that does the picture maths (no image library needed): frame differences, the stacked film, cuts
async function rfTool(b) {
  const t = await b.newPage()
  const diff = (x, y) => t.evaluate(async ([x, y]) => {
    const load = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/jpeg;base64,' + s })
    const c = document.createElement('canvas'); c.width = 180; c.height = 112; const g = c.getContext('2d', { willReadFrequently: true })
    const px = async (s) => { g.drawImage(await load(s), 0, 0, 180, 112); return g.getImageData(0, 0, 180, 112).data }
    const p = await px(x), q = await px(y); let s = 0
    for (let k = 0; k < p.length; k += 4) s += Math.abs((p[k] * 0.299 + p[k + 1] * 0.587 + p[k + 2] * 0.114) - (q[k] * 0.299 + q[k + 1] * 0.587 + q[k + 2] * 0.114))
    return s / (p.length / 4) / 255
  }, [x.toString('base64'), y.toString('base64')])
  // how much a frame varies (a blank or near-blank screen is close to 0)
  const spread = (x) => t.evaluate(async (x) => {
    const i = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/jpeg;base64,' + x })
    const c = document.createElement('canvas'); c.width = 120; c.height = 75; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 120, 75)
    const d = g.getImageData(0, 0, 120, 75).data, v = []; for (let k = 0; k < d.length; k += 4) v.push(d[k] * 0.299 + d[k + 1] * 0.587 + d[k + 2] * 0.114)
    const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length)
  }, x.toString('base64'))
  const film = (frames, type = 'image/jpeg', w = 720, ratio = 0.625) => t.evaluate(async ([fs, type, w, ratio]) => {
    const h = Math.round(w * ratio), c = document.createElement('canvas'); c.width = w; c.height = h * fs.length; const g = c.getContext('2d')
    for (let k = 0; k < fs.length; k++) { const i = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:' + type + ';base64,' + fs[k] }); g.drawImage(i, 0, h * k, w, h) }
    return c.toDataURL('image/jpeg', 0.78).split(',')[1]
  }, [frames.map((f) => f.toString('base64')), type, w, ratio])
  // touch(a, b, a2, rectSets, vw, vh): a = the frame, b = the same without the product layer, a2 = the frame again.
  // The product is what both a and a2 show and b doesn't (a gently floating product still counts). Per set of rects:
  // hit = product pixels inside them, frac = their share, pt = one of those pixels in CSS px (the middle one), moving =
  // the share of the rects' own pixels that change between a and a2 (a marquee: skipped).
  const touch = (a, b, a2, sets, vw, vh) => t.evaluate(async ([fs, sets, vw, vh]) => {
    const load = (x) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/jpeg;base64,' + x })
    const W = Math.round(vw / 4), H = Math.round(vh / 4), k = W / vw
    const px = async (x) => { const c = new OffscreenCanvas(W, H), g = c.getContext('2d'); g.drawImage(await load(x), 0, 0, W, H); return g.getImageData(0, 0, W, H).data }
    const [A, B, A2] = await Promise.all(fs.map(px))
    const d = (P, Q, j) => Math.abs(P[j] - Q[j]) + Math.abs(P[j + 1] - Q[j + 1]) + Math.abs(P[j + 2] - Q[j + 2])
    return sets.map((rects) => {
      let area = 0, moving = 0; const hits = []
      for (const [x, y, w, h] of rects) {
        const x0 = Math.max(0, Math.floor(x * k)), y0 = Math.max(0, Math.floor(y * k)), x1 = Math.min(W, Math.ceil((x + w) * k)), y1 = Math.min(H, Math.ceil((y + h) * k))
        for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
          const j = (yy * W + xx) * 4; area++
          if (d(A, A2, j) > 60) moving++
          if (d(A, B, j) > 60 && d(A2, B, j) > 60) hits.push([(xx + 0.5) / k, (yy + 0.5) / k])
        }
      }
      let box = null
      for (const [x, y] of hits) box = box ? [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)] : [x, y, x, y]
      return { hit: hits.length, area, frac: area ? hits.length / area : 0, moving: area ? moving / area : 0, pt: hits[hits.length >> 1] || [0, 0], box: hits.length > 40 ? box : null }
    })
  }, [[a, b, a2].map((f) => f.toString('base64')), sets, vw, vh])
  // moves(frames, bg): the moving object alone (everything else hidden), cut out and scaled to fill a cell, frame after
  // frame; frames where only its place on screen changed are dropped. Returns sheets of 20 cells and the frames kept.
  const moves = (frames, labels, cell = 300, cols = 5, rows = 4) => t.evaluate(async ([fs, labels, cell, cols, rows]) => {
    const load = (x) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/jpeg;base64,' + x })
    const kept = []; let last = null
    for (const [n, f] of fs.entries()) {
      const im = await load(f), k = 4, w = Math.round(im.width / k), h = Math.round(im.height / k), c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true })
      g.drawImage(im, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data
      let x0 = w, y0 = h, x1 = -1, y1 = -1
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = (y * w + x) * 4; if (Math.abs(d[j] - 122) + Math.abs(d[j + 1] - 127) + Math.abs(d[j + 2] - 135) > 45) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) } }
      if (x1 - x0 < 8 || y1 - y0 < 8) continue
      const bx = Math.max(0, x0 * k - 12), by = Math.max(0, y0 * k - 12), bw = Math.min(im.width - bx, (x1 - x0 + 1) * k + 24), bh = Math.min(im.height - by, (y1 - y0 + 1) * k + 24)
      const s = Math.min(cell / bw, cell / bh), o = new OffscreenCanvas(cell, cell), q = o.getContext('2d', { willReadFrequently: true })
      q.fillStyle = 'rgb(122,127,135)'; q.fillRect(0, 0, cell, cell); q.drawImage(im, bx, by, bw, bh, (cell - bw * s) / 2, (cell - bh * s) / 2, bw * s, bh * s)
      const m = new OffscreenCanvas(60, 60), mg = m.getContext('2d', { willReadFrequently: true }); mg.drawImage(o, 0, 0, 60, 60); const p = mg.getImageData(0, 0, 60, 60).data
      if (last) { let sum = 0; for (let j = 0; j < p.length; j += 4) sum += Math.abs(p[j] - last[j]) + Math.abs(p[j + 1] - last[j + 1]) + Math.abs(p[j + 2] - last[j + 2]); if (sum / (3600 * 3 * 255) < 0.012) continue }
      last = p; kept.push([o, labels[n]])
    }
    const sheets = []
    for (let a = 0; a < kept.length; a += cols * rows) {
      const part = kept.slice(a, a + cols * rows), c = document.createElement('canvas'); c.width = cols * cell; c.height = Math.ceil(part.length / cols) * cell; const g = c.getContext('2d')
      g.fillStyle = 'rgb(122,127,135)'; g.fillRect(0, 0, c.width, c.height); g.font = '15px sans-serif'
      part.forEach(([o, l], i) => { const x = (i % cols) * cell, y = Math.floor(i / cols) * cell; g.drawImage(o, x, y); g.strokeStyle = '#555a61'; g.strokeRect(x + 0.5, y + 0.5, cell, cell); g.fillStyle = '#111'; g.fillText(l, x + 8, y + 20) })
      sheets.push([c.toDataURL('image/jpeg', 0.85).split(',')[1], part[0][1], part.at(-1)[1]])
    }
    return { sheets, kept: kept.length }
  }, [frames.map((f) => f.toString('base64')), labels, cell, cols, rows])
  // grid(frames, labels): whole frames, three across, for following a pinned section through its change
  const grid = (frames, labels, w = 500, cols = 3) => t.evaluate(async ([fs, labels, w, cols]) => {
    const ims = await Promise.all(fs.map((x) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/jpeg;base64,' + x }))), h = Math.round(w * ims[0].height / ims[0].width)
    const c = document.createElement('canvas'); c.width = cols * w; c.height = Math.ceil(ims.length / cols) * h; const g = c.getContext('2d'); g.font = 'bold 15px sans-serif'
    ims.forEach((im, i) => { const x = (i % cols) * w, y = Math.floor(i / cols) * h; g.drawImage(im, x, y, w - 4, h - 4); g.fillStyle = '#fff'; g.fillRect(x, y + h - 26, 48, 22); g.fillStyle = '#111'; g.fillText(labels[i], x + 6, y + h - 10) })
    return c.toDataURL('image/jpeg', 0.85).split(',')[1]
  }, [frames.map((f) => f.toString('base64')), labels, w, cols])
  return { t, diff, spread, film, touch, moves, grid }
}
const rfSlug = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 60) || 'site'

async function reference() {
  if (!existsSync(path.join(APP, 'package.json'))) { console.log('Run `node <skill>/scripts/preview.mjs init` once in this project first (it sets up the headless browser), then film again.'); process.exit(1) }
  if (rest[0] === 'import') return referenceImport(rest[1], rest[2])
  let url = rest.find((x) => /^https?:/.test(x)) || rest.find((x) => /^[\w-]+(\.[\w-]+)+/.test(x))
  if (!url) { console.log('Usage: preview.mjs reference <url>\n       preview.mjs reference import <url> <screenshot.png | recording.mp4>'); process.exit(1) }
  if (!/^https?:/.test(url)) url = 'https://' + url
  const dir = path.join(APP, 'out', 'reference', rfSlug(url)); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
  const t0 = Date.now(), { b, video } = await rfBrowser(), tool = await rfTool(b), warn = []
  console.log(`Filming ${url} (takes a minute or two)${video ? '' : '. No installed Chrome: videos on the page may show black'}`)
  try {
    const ver = b.version().split('.')[0], os = process.platform === 'darwin' ? 'Macintosh; Intel Mac OS X 10_15_7' : process.platform === 'win32' ? 'Windows NT 10.0; Win64; x64' : 'X11; Linux x86_64'
    const UA = `Mozilla/5.0 (${os}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${ver}.0.0.0 Safari/537.36`   // "HeadlessChrome" in the UA trips bot checks
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, userAgent: UA, locale: 'en-US' }), pg = await ctx.newPage()
    const shot = () => pg.screenshot({ type: 'jpeg', quality: 85, timeout: 90000 })
    // wait for smooth scrolling and fade-ins to finish: two shots 250 ms apart that look the same (up to ~2.5 s)
    const settle = async () => { let a = await shot(); for (let i = 0; i < 8; i++) { await pg.waitForTimeout(250); const c = await shot(); if (await tool.diff(a, c) < 0.006) return c; a = c } return a }
    try { await pg.goto(url, { waitUntil: 'domcontentloaded', timeout: 40000 }) } catch (e) { console.log(`FAILED  couldn't open ${url}: ${String(e.message || e).split('\n')[0].slice(0, 120)}`); console.log('Ask the user for a full-size screenshot (see below) or skip this site.'); return rfAsk(url) }
    await pg.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {})
    await pg.waitForTimeout(2000); await rfPopups(pg, false); await pg.waitForTimeout(1200); await rfPopups(pg); await rfNoOverflow(pg)
    if (!await rfTop(pg)) warn.push('TOP: could not get back to the top of the page; the first frame may start part way down')
    // the film, v4 (2026-12-17): one frame per 0.9 screen actually scrolled, so animated demos can't add repeats and
    // frames don't overlap; picture change counts only where the window never moves (scroll-jacked pages); every frame
    // is checked against ALL earlier ones (a page that jumps back up adds nothing)
    const film = async (tag) => {
      const first = await settle(), frames = [], small = [first]
      await pg.mouse.move(720, 450)   // the wheel scrolls what's under the pointer
      let yKept = 0, yMax = 0, atEnd = 0, still = 0, jumps = 0, steps = 0
      const tf = Date.now(), dup = async (im) => { for (const q of small) if (await tool.diff(im, q) < 0.015) return true; return false }
      while (Date.now() - tf < RF.SECONDS * 1000 && steps < 400 && frames.length < RF.MAXF && atEnd < 3 && still < 8 && jumps < 2) {
        const [y0] = await rfPos(pg); await pg.mouse.wheel(0, RF.STEP); await pg.waitForTimeout(260); steps++
        let [y, hgt, vh] = await rfPos(pg)
        if (y === y0 && y + vh < hgt - 20) { await pg.evaluate(rfScrollBox, RF.STEP).catch(() => {}); await pg.waitForTimeout(260); [y] = await rfPos(pg) }
        if (steps <= 3 || steps % 6 === 0) { await rfPopups(pg); await rfNoOverflow(pg) }   // pop-ups that arrive late (Opal's comes with the first scroll)
        if (y > 0 && y + vh >= hgt - 20) atEnd++
        if (y < yMax - vh) jumps++
        yMax = Math.max(yMax, y)
        let take = null
        if (y - yKept >= vh * RF.GAP || (atEnd === 1 && y - yKept > vh * 0.25)) take = await settle()
        else if (y === y0) {   // the window did not move: the end, or the wheel drives the page itself (Cash App)
          const im = await shot()
          if (await tool.diff(im, frames.at(-1) || first) > 0.05) { take = im; still = 0 } else still++
          if (y > 0 && y + vh >= hgt - 20) still++
        }
        if (take) { if (!await dup(take)) { frames.push(take); small.push(take) } yKept = y }
      }
      const pre = tag === 'dark' ? 'd' : 'f'
      writeFileSync(path.join(dir, tag === 'dark' ? 'first-dark.jpg' : 'first.jpg'), first)
      frames.forEach((f, k) => writeFileSync(path.join(dir, `${pre}${String(k + 1).padStart(2, '0')}.jpg`), f))
      // readable pages of three screens, top to bottom: what the agent opens to LOOK at the reference
      const pages = []
      const all = [first, ...frames]
      for (let k = 0; k < all.length; k += 3) {
        const p = path.join(dir, `${tag === 'dark' ? 'dark' : 'page'}-${k / 3 + 1}.jpg`)
        writeFileSync(p, Buffer.from(await tool.film(all.slice(k, k + 3), 'image/jpeg', 1000), 'base64')); pages.push(p)
      }
      if (atEnd === 0 && !jumps && steps >= 400) warn.push('LONG: the film stopped before the bottom of the page')
      if (jumps) warn.push('JUMPED: the page jumped back up while filming; some sections may be missing')
      return { first, frames, pages }
    }
    const light = await film('light')
    const first = light.first, frames = light.frames
    writeFileSync(path.join(dir, 'film.jpg'), Buffer.from(await tool.film([first, ...frames]), 'base64'))
    // dark mode, checked in this same visit: the page's own colours before and after the switch
    let dark = null
    if (await rfTop(pg)) {
      const before = await rfColours(pg); await pg.emulateMedia({ colorScheme: 'dark' }); await pg.waitForTimeout(1200)
      const after = await rfColours(pg), n = Math.min(before.length, after.length)
      const changed = n ? before.slice(0, n).filter((c, k) => c !== after[k]).length / n : 0
      const flipped = await shot()
      if (changed >= 0.25 && await tool.diff(flipped, first) > 0.12) { await rfTop(pg); dark = await film('dark') }
      await pg.emulateMedia({ colorScheme: 'light' }).catch(() => {})
    }
    const page = await pg.evaluate(() => ({ title: document.title, text: (document.body?.innerText || '').slice(0, 3000) })).catch(() => ({ title: '', text: '' }))
    const final = pg.url(); await ctx.close()
    // phone: one full-page picture at 390 px (cut at 9000 px)
    const ph = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA.replace(/\([^)]*\)/, '(iPhone; CPU iPhone OS 18_0 like Mac OS X)') + ' Mobile', locale: 'en-US', isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
    try {
      const pp = await ph.newPage(); await pp.goto(url, { waitUntil: 'domcontentloaded', timeout: 40000 }); await pp.waitForTimeout(3000)
      await rfPopups(pp, false); await pp.waitForTimeout(800); await rfPopups(pp); await rfNoOverflow(pp); await pp.waitForTimeout(800)
      const H = await pp.evaluate(() => document.documentElement.scrollHeight)
      await pp.screenshot({ path: path.join(dir, 'phone.jpg'), type: 'jpeg', quality: 78, fullPage: true, scale: 'css', clip: { x: 0, y: 0, width: 390, height: Math.min(H, 9000) } })
    } catch {} finally { await ph.close() }
    // what spoils a film, so the agent knows before it reads the pictures
    const all = page.title + '\n' + page.text
    if (/just a moment|verify (you are|that you're) (a )?human|checking (if the site connection is secure|your browser)|attention required|are you a robot|access denied|enable javascript and cookies to continue|security check/i.test(all)) warn.push('BOT CHECK: the site showed a bot check instead of itself. Never work around it')
    if (/(browser|device) (is )?not supported|update your browser|webgl (is )?not (supported|available)|unsupported browser/i.test(all)) warn.push('UNSUPPORTED: the site says this browser can\'t show it (often a WebGL world)')
    if (await tool.spread(first) < 6) warn.push('BLANK: the first screen is nearly one flat colour')
    if (frames.length < 2) warn.push(`SHORT: only ${frames.length} frame${frames.length === 1 ? '' : 's'} after the first screen; the page barely moved`)
    writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ url, final, title: page.title, frames: frames.length, video, warnings: warn, themes: dark ? ['light', 'dark'] : ['light'], at: new Date().toISOString().slice(0, 10), v: 4 }, null, 1))
    console.log(`Filmed ${url}: first screen + ${frames.length} frames in ${Math.round((Date.now() - t0) / 1000)} s${dark ? `, and its dark mode (${dark.frames.length} frames)` : ''}${final.replace(/\/$/, '') !== url.replace(/\/$/, '') ? ` (ended up at ${final})` : ''}`)
    console.log('Read EVERY page, in order, top to bottom (three screens each, 1440 x 900):')
    for (const p of light.pages) console.log('  ' + p)
    if (dark) { console.log('Its dark mode (the same page with the system set to dark):'); for (const p of dark.pages) console.log('  ' + p) }
    console.log(`  sharp frames: ${path.join(dir, 'first.jpg')}, f01.jpg..f${String(frames.length).padStart(2, '0')}.jpg   phone: ${path.join(dir, 'phone.jpg')}`)
    for (const w of warn) console.log('WARN  ' + w)
    console.log('\nLOOK at the film before using it. It is spoiled if it shows a bot check, an error or "not supported" page, a pop-up or cookie wall covering the site, a blank or half-drawn screen, or a page that clearly never moved (a story site read as one screen).')
    if (warn.length) rfAsk(url); else console.log('If it is spoiled anyway: ' + rfAskLine(url))
  } finally { await b.close() }
}
const rfAskLine = (url) => `tell the user in one line what went wrong, then ask for a full-size screenshot (Chrome: open the site, DevTools with Ctrl+Shift+I or Cmd+Option+I, then Ctrl+Shift+P or Cmd+Shift+P, type "Capture full size screenshot") or a short screen recording of scrolling through it, and import it: node <skill>/scripts/preview.mjs reference import ${url} <file>. Also offer a one-line note on what they like about it: for interactive sites the note carries what no picture can.`
function rfAsk(url) { console.log('\nNEXT: ' + rfAskLine(url)) }

// a person's full-size screenshot or screen recording of a site the bot can't film, cut into the same frames
async function referenceImport(url, file) {
  if (!url || !file || !existsSync(file)) { console.log('Usage: preview.mjs reference import <url> <screenshot.png | recording.mp4>'); process.exit(1) }
  if (!/^https?:/.test(url)) url = 'https://' + url
  const dir = path.join(APP, 'out', 'reference', rfSlug(url)); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
  const b = await browser(), tool = await rfTool(b)
  try {
    let shots
    if (/\.(mp4|webm|mkv|mov)$/i.test(file)) {
      // a recording: one frame every 3 s (EVERY=), cropped to a 1440x900 screen
      const tmp = path.join(dir, '_rec'); mkdirSync(tmp, { recursive: true })
      const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-vf', `fps=1/${Number(process.env.EVERY) || 3},scale=1440:900:force_original_aspect_ratio=increase,crop=1440:900`, '-q:v', '3', path.join(tmp, '%03d.jpg')])
      if (r.error || r.status) { console.log('Turning a recording into frames needs ffmpeg, and it isn\'t installed. Ask for a full-size screenshot instead, or install ffmpeg.'); rmSync(dir, { recursive: true, force: true }); return }
      shots = readdirSync(tmp).sort().map((f) => readFileSync(path.join(tmp, f))); rmSync(tmp, { recursive: true, force: true })
    } else {
      // a full-size screenshot: the first screen and a frame every 3/4 screen, in the 1440x900 shape
      const type = /\.png$/i.test(file) ? 'image/png' : 'image/jpeg'
      shots = (await tool.t.evaluate(async ([src, type]) => {
        const i = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:' + type + ';base64,' + src })
        const W = i.width, vh = Math.round(W * 900 / 1440), step = Math.round(vh * 0.75), out = []
        const c = document.createElement('canvas'); c.width = 1440; c.height = 900; const g = c.getContext('2d')
        for (let y = 0; y < Math.max(1, i.height - vh / 3) && out.length < 41; y += step) { g.fillStyle = '#fff'; g.fillRect(0, 0, 1440, 900); g.drawImage(i, 0, y, W, Math.min(vh, i.height - y), 0, 0, 1440, Math.min(vh, i.height - y) * 1440 / W); out.push(c.toDataURL('image/jpeg', 0.85).split(',')[1]) }
        return out
      }, [readFileSync(file).toString('base64'), type])).map((s) => Buffer.from(s, 'base64'))
    }
    if (!shots.length) { console.log('No frames came out of ' + file); return }
    writeFileSync(path.join(dir, 'first.jpg'), shots[0])
    shots.slice(1).forEach((f, k) => writeFileSync(path.join(dir, `f${String(k + 1).padStart(2, '0')}.jpg`), f))
    writeFileSync(path.join(dir, 'film.jpg'), Buffer.from(await tool.film(shots), 'base64'))
    writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ url, frames: shots.length - 1, from: path.basename(file), at: new Date().toISOString().slice(0, 10), v: 'person' }, null, 1))
    console.log(`Imported ${url} from ${path.basename(file)}: first screen + ${shots.length - 1} frames\n  film: ${path.join(dir, 'film.jpg')}`)
  } finally { await b.close() }
}

//   preview.mjs look <url | dist> [--sections "header,#pricing,footer"] [--option "Hero=2,Pricing=3"] [--a11y]
// --option shows that idea (1-based) of a spot with Magpie's options bar open (a fresh browser otherwise shows idea 1).
// story <url | dist>: check a scroll story by looking (scroll-stories.md, section 6), on desktop, a small laptop window
// (1024 x 680) and a phone. Finds every pinned stage (a
// sticky element whose section is taller than 1.5 screens, or a GSAP pin-spacer), and photographs it at 0, 25, 50, 75
// and 100% of its scroll going down, then 75 to 0 going back up, on desktop and a phone. Flags blank frames, a pass
// back up that doesn't match the way down, and a stage that never releases (still on screen after its section).
// A whole-page story (a [data-story-thread] layer, or a large fixed layer) is shot at each [data-story-pose] section
// (or each top-level section) and halfway between, then back up; flags blank frames, mismatches, a product that never
// lands, and (every quarter screen) any text the product touches, behind or in front.
async function serveDir(dir) {
  const http = await import('node:http'), root = path.resolve(dir)
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary' }
  const srv = http.createServer((req, res) => {
    let p = path.join(root, decodeURIComponent((req.url || '/').split('?')[0]))
    if (!p.startsWith(root) || !existsSync(p) || statSync(p).isDirectory()) p = existsSync(path.join(p, 'index.html')) ? path.join(p, 'index.html') : path.join(root, 'index.html')
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p))
  })
  await new Promise((r) => srv.listen(0, '127.0.0.1', r))
  return { url: `http://127.0.0.1:${srv.address().port}/`, stop: () => srv.close() }
}
async function story() {
  let url = rest.find((x) => /^https?:|^file:/.test(x)), stop = () => {}
  const dir = !url && rest.find((x) => !x.startsWith('--') && existsSync(x) && statSync(x).isDirectory())
  if (dir) ({ url, stop } = await serveDir(dir))
  if (!url) { console.log('Usage: preview.mjs story <url | built folder like dist>'); process.exit(1) }
  if (!existsSync(path.join(APP, 'package.json'))) { console.log('Run `node <skill>/scripts/preview.mjs init` once in this project first, then try again.'); process.exit(1) }
  const out = path.join(APP, 'out', 'story'); if (!rest.includes('--moves')) rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true })   // --moves keeps the last full check's result
  const b = await browser(), tool = await rfTool(b), flags = [], files = []
  const FIND = () => {
    const vh = innerHeight, found = []
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el)
      const spacer = el.classList.contains('pin-spacer')
      if (cs.position !== 'sticky' && !spacer) continue
      const host = spacer ? el : el.parentElement; if (!host) continue
      const r = host.getBoundingClientRect(); if (r.height < vh * 1.5 || r.width < innerWidth * 0.5) continue
      if (found.some((f) => Math.abs(f.top - (r.top + scrollY)) < 4)) continue
      const stage = spacer ? el.firstElementChild || el : el
      stage.setAttribute('data-mgp-stage', String(found.length))
      found.push({ top: Math.round(r.top + scrollY), height: Math.round(r.height), label: (host.id || host.getAttribute('aria-label') || (host.querySelector('h1,h2,h3')?.textContent || '').trim()).slice(0, 50) })
    }
    return found
  }
  const THREAD = () => {
    const vh = innerHeight, vw = innerWidth
    let el = document.querySelector('[data-story-thread]'); const marked = !!el
    if (!el) for (const e of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(e); if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue
      if (e.closest('header,nav,dialog,[role=dialog]')) continue
      const r = e.getBoundingClientRect(); if (r.height < vh * 0.4 || r.width < vw * 0.3) continue
      el = e; break
    }
    if (!el) return null
    el.setAttribute('data-mgp-thread', '')
    let secs = [...document.querySelectorAll('[data-story-pose]')]
    if (!secs.length) secs = [...document.querySelectorAll('section')].filter((s) => !s.parentElement.closest('section') && s.getBoundingClientRect().height > vh * 0.4)
    const pts = secs.map((s) => { const r = s.getBoundingClientRect(); return { y: Math.max(0, Math.round(r.top + scrollY + r.height / 2 - vh / 2)), label: (s.getAttribute('data-story-pose') || s.id || s.querySelector('h1,h2,h3')?.textContent || '').trim().slice(0, 40) } })
    return { marked, pts: pts.slice(0, 10), max: document.documentElement.scrollHeight - vh }
  }
  // every piece of visible text on screen, by element, as line boxes (not element boxes, which are wider than the words)
  const TEXTS = () => {
    for (const x of document.querySelectorAll('[data-mgp-text]')) x.removeAttribute('data-mgp-text')
    const thread = document.querySelector('[data-mgp-thread]'), byEl = new Map()
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue
      const el = n.parentElement; if (!el || thread?.contains(el) || el.closest('script,style,noscript')) continue
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity < 0.1) continue
      const r = document.createRange(); r.selectNodeContents(n)
      const rects = [...r.getClientRects()].filter((q) => q.width > 2 && q.height > 2 && q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth)
      if (!rects.length) continue
      const e = byEl.get(el) || { text: '', rects: [], hidden: !!el.closest('[aria-hidden="true"]'), big: parseFloat(cs.fontSize) >= 72 }
      e.text += n.textContent.trim() + ' '; e.rects.push(...rects.map((q) => [q.left, q.top, q.width, q.height])); byEl.set(el, e)
    }
    const out = []; let i = 0
    for (const [el, e] of byEl) { el.setAttribute('data-mgp-text', String(i++)); out.push({ ...e, text: e.text.trim().replace(/\s+/g, ' ').slice(0, 50) }) }
    return out
  }
  // the object between its poses, up close: what a visitor sees while its parts move (a lid cutting through its flask sat
  // between two pose pictures and passed every check, 2026-12-22). Every eighth of a screen, the object alone on grey.
  const filmMoves = async () => {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), pg = await ctx.newPage()
    try {
      await pg.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(2000)
      for (let y = 0; y < 30; y++) { await pg.mouse.wheel(0, 900); await pg.waitForTimeout(60) }
      for (const [k, st] of (await pg.evaluate(FIND)).entries()) {
        const fr = [], lb = []
        for (let i = 0; i < 12; i++) { const p = (i + 0.5) / 12; await pg.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(st.top + p * Math.max(0, st.height - 900))); await pg.waitForTimeout(220); fr.push(await pg.screenshot({ type: 'jpeg', quality: 80 })); lb.push(`${Math.round(p * 100)}%`) }
        const p = path.join(out, `moves-story-${k + 1}.jpg`); writeFileSync(p, Buffer.from(await tool.grid(fr, lb), 'base64'))
        files.push(`PINNED SECTION ${k + 1}${st.label ? ` ("${st.label}")` : ''} WHILE IT MOVES, twelve frames in order: ${p}`)
      }
      const th = await pg.evaluate(THREAD); if (!th?.marked || th.pts.length < 2) return
      await pg.addStyleTag({ content: 'html,body{background:rgb(122,127,135)!important}body *{visibility:hidden!important}[data-mgp-thread],[data-mgp-thread] *{visibility:visible!important}' })
      const from = th.pts[0].y, to = Math.min(th.max, th.pts.at(-1).y + 900), step = Math.max(112, Math.ceil((to - from) / 110)), frames = [], labels = []
      await pg.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), from); await pg.waitForTimeout(1500)   // let a damped object settle at the start
      for (let y = from; y <= to; y += step) {
        await pg.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await pg.waitForTimeout(140)
        frames.push(await pg.screenshot({ type: 'jpeg', quality: 85 })); labels.push(`${y}px`)
      }
      const { sheets, kept } = await tool.moves(frames, labels); if (kept < 2) return
      const list = sheets.map(([data, a, z], i) => { const p = path.join(out, `moves-${i + 1}.jpg`); writeFileSync(p, Buffer.from(data, 'base64')); return `  ${p}: scroll ${a} to ${z}` })
      files.push(`THE OBJECT WHILE IT MOVES, alone and up close, in scroll order (${kept} frames; follow each part from one frame to the next: does any part cut through another, jump, or float where nothing holds it?):\n${list.join('\n')}`)
    } finally { await ctx.close() }
  }
  try {
    await filmMoves()
    if (!rest.includes('--moves')) for (const [name, vp] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['small', { viewport: { width: 1024, height: 680 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {   // small: a laptop window, where a moving product most often runs into text
      const ctx = await b.newContext(vp), pg = await ctx.newPage()
      await pg.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(2000)
      const vh = vp.viewport.height
      // scroll through once so lazy parts and pin spacers exist, then back to the top
      for (let y = 0; y < 30; y++) { await pg.mouse.wheel(0, vh); await pg.waitForTimeout(120) }
      await pg.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await pg.waitForTimeout(800)
      const stages = await pg.evaluate(FIND)
      if (!stages.length) console.log(`${name}: no pinned section found (no sticky element in a section taller than 1.5 screens).`)
      for (const [k, st] of stages.entries()) {
        const at = (p) => Math.round(st.top + p * Math.max(0, st.height - vh))
        const shotAt = async (p) => { await pg.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), at(p)); await pg.waitForTimeout(900); return pg.screenshot({ type: 'jpeg', quality: 78 }) }
        const down = [], up = []
        for (const p of [0, 0.25, 0.5, 0.75, 1]) down.push(await shotAt(p))
        for (const p of [0.75, 0.5, 0.25, 0]) up.push(await shotAt(p))
        for (const [i, f] of down.entries()) if (await tool.spread(f) < 6) flags.push(`${name} story ${k + 1}: the frame at ${[0, 25, 50, 75, 100][i]}% is nearly blank`)
        for (const [i, f] of up.entries()) { const d = await tool.diff(f, down[3 - i]); if (d > 0.06) flags.push(`${name} story ${k + 1}: going back up, ${[75, 50, 25, 0][i]}% doesn't match the way down (difference ${d.toFixed(2)})`) }
        // release: just after the section, the stage must have scrolled away
        await pg.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), st.top + st.height + Math.round(vh * 0.3)); await pg.waitForTimeout(600)
        const stuck = await pg.evaluate((k) => { const s = document.querySelector(`[data-mgp-stage="${k}"]`); if (!s) return false; const r = s.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight * 0.5 && r.height > innerHeight * 0.5 }, k)
        if (stuck) flags.push(`${name} story ${k + 1}: the stage is still on screen after its section ended (it never releases)`)
        const fd = path.join(out, `${name}-story-${k + 1}-down.jpg`), fu = path.join(out, `${name}-story-${k + 1}-up.jpg`)
        const [w, ratio] = name === 'phone' ? [390, 844 / 390] : [1000, vp.viewport.height / vp.viewport.width]
        writeFileSync(fd, Buffer.from(await tool.film(down.map((x) => Buffer.from(x)), 'image/jpeg', w, ratio), 'base64'))
        writeFileSync(fu, Buffer.from(await tool.film(up.map((x) => Buffer.from(x)), 'image/jpeg', w, ratio), 'base64'))
        files.push(`${name} story ${k + 1}${st.label ? ` ("${st.label}")` : ''}, ${(st.height / vh).toFixed(1)} screens of scroll:\n  down (0, 25, 50, 75, 100%): ${fd}\n  back up (75, 50, 25, 0%): ${fu}`)
      }
      // a whole-page story: the product on a fixed layer carried through every section (scroll-stories.md, section 4)
      await pg.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await pg.waitForTimeout(600)
      const th = await pg.evaluate(THREAD)
      if (th && th.pts.length >= 2) {
        const shot = async (y) => { await pg.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await pg.waitForTimeout(900); return pg.screenshot({ type: 'jpeg', quality: 78 }) }
        const down = [], names = [], poses = []
        for (let i = 0; i < th.pts.length; i++) {
          const f = await shot(th.pts[i].y); down.push(f); poses.push(f); names.push(`pose ${i + 1}${th.pts[i].label ? ` "${th.pts[i].label}"` : ''}`)
          if (i + 1 < th.pts.length) { down.push(await shot(Math.round((th.pts[i].y + th.pts[i + 1].y) / 2))); names.push(`between ${i + 1} and ${i + 2}`) }
        }
        const up = []; for (let i = th.pts.length - 1; i >= 0; i--) up.push(await shot(th.pts[i].y))
        for (const [i, f] of down.entries()) if (await tool.spread(f) < 6) flags.push(`${name} page story: ${names[i]} is nearly blank`)
        for (const [i, f] of up.entries()) { const j = th.pts.length - 1 - i, d = await tool.diff(f, poses[j]); if (d > 0.06) flags.push(`${name} page story: going back up, pose ${j + 1} doesn't match the way down (difference ${d.toFixed(2)})`) }
        await pg.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), th.max); await pg.waitForTimeout(900)
        // touches: every quarter screen down the whole page, find the product (the frame with and without its layer,
        // minus whatever moves on its own) and name every text it touches, and whether it passes behind or in front
        const vw = vp.viewport.width, step = Math.max(Math.round(vh / 4), Math.ceil(th.max / 60)), seen = new Map()
        const layer = (v) => pg.evaluate((v) => { const e = document.querySelector('[data-mgp-thread]'); if (e) { if (v) e.style.setProperty('opacity', '0', 'important'); else e.style.removeProperty('opacity') } }, v)
        const shotNow = () => pg.screenshot({ type: 'jpeg', quality: 80 })
        // one sample: where the product is, and every text it touches there
        const sampleAt = async (y) => {
          await pg.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await pg.waitForTimeout(700)
          const texts = await pg.evaluate(TEXTS)
          const a = await shotNow(); await layer(true); const bimg = await shotNow(); await layer(false); const a2 = await shotNow()
          const res = await tool.touch(a, bimg, a2, [[[0, 0, vw, vh]], ...texts.map((t) => t.rects)], vw, vh)
          const where = res.shift()
          if (process.env.MGP_DEBUG) console.log('DBG', name, y, texts.length, JSON.stringify(res.map((r, i) => [r.hit, +r.frac.toFixed(3), texts[i].text.slice(0, 20)]).filter((x) => x[0] > 0)))
          for (const [i, r] of res.entries()) {
            const t = texts[i]; if (r.hit < 12 || r.frac < 0.04 || r.moving > 0.2 || seen.has(t.text)) continue
            // which is painted on top at a spot where they overlap: ask the browser (exact, whatever the colours)
            const order = await pg.evaluate(([i, x, y]) => {
              const st = document.createElement('style'); st.textContent = '[data-mgp-thread],[data-mgp-thread] *,[data-mgp-text]{pointer-events:auto!important}'; document.head.append(st)
              const list = document.elementsFromPoint(x, y); st.remove()
              return { ti: list.findIndex((e) => e.getAttribute('data-mgp-text') === String(i)), pi: list.findIndex((e) => e.closest('[data-mgp-thread]')) }
            }, [i, r.pt[0], r.pt[1]])
            const behind = order.ti >= 0 && order.pi >= 0 ? order.ti < order.pi : true
            if (!behind && (t.hidden || t.big)) { seen.set(t.text, null); continue }   // in front of a giant wordmark: allowed
            seen.set(t.text, `${name} page story: at ${Math.round((y / Math.max(1, th.max)) * 100)}% down the page the product passes ${behind ? 'BEHIND' : 'in front of'} "${t.text}"`)
          }
          return where.box
        }
        // every quarter screen, and where the product moved fast between two samples, every sixteenth in between
        // (a quick move slips under a text between quarter-screen frames: Mira's dropper under the pill)
        let prev = null
        for (let y = 0; y <= th.max; y += step) {
          const box = await sampleAt(y)
          const jump = (p, q) => !!p && !!q && (Math.abs((p[0] + p[2]) - (q[0] + q[2])) / 2 > vw * 0.12 || Math.abs((p[1] + p[3]) - (q[1] + q[3])) / 2 > vh * 0.12)
          if (y > 0 && (jump(prev, box) || !prev !== !box)) for (const f of [0.25, 0.5, 0.75]) await sampleAt(Math.round(y - step + step * f))
          prev = box
        }
        for (const f of seen.values()) if (f) flags.push(f)
        // landing: at the very bottom, is the product still drawn by the fixed layer (floating over the footer)?
        await pg.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), th.max); await pg.waitForTimeout(900)
        const fixedLayer = await pg.evaluate(() => { const e = document.querySelector('[data-mgp-thread]'); return !!e && getComputedStyle(e).position === 'fixed' })
        if (fixedLayer) {
          const a = await shotNow(); await layer(true); const bimg = await shotNow(); await layer(false); const a2 = await shotNow()
          const [r] = await tool.touch(a, bimg, a2, [[[0, 0, vw, vh]]], vw, vh)
          if (r.frac > 0.01) flags.push(`${name} page story: at the bottom of the page the product is still floating on its fixed layer (it never lands by the call to action; check it isn't over the footer)`)
        }
        const [w, ratio] = name === 'phone' ? [390, 844 / 390] : [1000, vp.viewport.height / vp.viewport.width], list = []
        for (let k = 0; k < down.length; k += 4) { const p = path.join(out, `${name}-page-story-down-${k / 4 + 1}.jpg`); writeFileSync(p, Buffer.from(await tool.film(down.slice(k, k + 4).map((x) => Buffer.from(x)), 'image/jpeg', w, ratio), 'base64')); list.push(`  ${p}: ${names.slice(k, k + 4).join(', ')}`) }
        const pu = path.join(out, `${name}-page-story-up.jpg`); writeFileSync(pu, Buffer.from(await tool.film(up.slice(0, 6).map((x) => Buffer.from(x)), 'image/jpeg', w, ratio), 'base64'))
        files.push(`${name} page story (${th.marked ? 'data-story-thread' : 'a fixed layer, maybe only a background'}, ${th.pts.length} poses), going down:\n${list.join('\n')}\n  back up (last pose first): ${pu}`)
      }
      await ctx.close()
    }
  } finally { await b.close(); stop() }
  console.log(files.length ? files.join('\n') : 'No pinned section or page story found on desktop or phone.')
  for (const f of flags) console.log('FLAG  ' + f)
  if (rest.includes('--moves')) return console.log(files.length ? '\nOnly the moves were filmed. Run it without --moves for the full check.' : '')
  // the final look (SKILL.md step 7) reads this: a page with a scroll story is READY only once its story was checked
  // after the last build with no flags left (story test 4, 2026-12-19: the agent ran look 7 times, story never, and
  // shipped a can that hid behind the flavour headlines on a phone)
  writeFileSync(path.join(out, 'result.json'), JSON.stringify({ target: dir ? path.resolve(dir) : url, at: Date.now(), found: files.length > 0, flags }))
  if (files.length) console.log('\nRead every picture against your beat ledger (scroll-stories.md, section 6): each beat in order and the same going back up, no empty frame, the copy readable at each hold, the signature frame the best one on the page. On the phone the beats should be stacked states, not a pinned scene fighting the thumb.')
}
// iOS Safari paints the strips behind its status bar and bottom bar from the page: the BODY background, the
// theme-color tag, and whatever sticks to the top edge (magpie site, 2026-12-20: the body kept an old colour, so the
// strips showed a different white, and plain white in dark mode; then a see-through sticky header and a skip link
// parked above the page kept the top strip white). Runs in the page; returns plain-words problems.
const SAFARI_BARS = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true })
  const rgba = (css) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = 'rgba(0,0,0,0)'; cx.fillStyle = css; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 } }
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, '0')).join('')
  const far = (a, b) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b) > 5
  const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '')
  // the colour you see at an edge: the first solid background up from the element there (a picture: none to compare)
  const edge = (y) => {
    let see = null
    for (let e = document.elementFromPoint(innerWidth / 2, y); e; e = e.parentElement) {
      const cs = getComputedStyle(e)
      if (cs.backgroundImage !== 'none') return { image: true, see }
      const c = rgba(cs.backgroundColor)
      if (c.a >= 0.98) return { c, see }
      if (c.a > 0.02 && /sticky|fixed/.test(cs.position) && !see) see = name(e)
    }
    return { c: rgba(getComputedStyle(document.documentElement).backgroundColor), see }
  }
  const out = [], body = rgba(getComputedStyle(document.body).backgroundColor), html = rgba(getComputedStyle(document.documentElement).backgroundColor)
  const bodyC = body.a > 0.02 ? body : html
  scrollTo(0, 0); const top = edge(2)
  scrollTo(0, document.documentElement.scrollHeight); const bot = edge(innerHeight - 2); scrollTo(0, 0)
  if (top.see) out.push(`the ${top.see} at the top edge is see-through: Safari can't use it for the status bar and falls back (often white); make it a solid colour`)
  if (top.c && far(bodyC, top.c)) out.push(`the body background is ${hex(bodyC)} but the top of the page is ${hex(top.c)}: give html and body the page's colour`)
  else if (bot.c && far(bodyC, bot.c)) out.push(`the body background is ${hex(bodyC)} but the bottom of the page is ${hex(bot.c)}: give html and body the page's colour`)
  const tc = [...document.querySelectorAll('meta[name="theme-color"]')].filter((m) => !m.media || matchMedia(m.media).matches)[0]
  if (tc && top.c && far(rgba(tc.content), top.c)) out.push(`theme-color is ${tc.content} but the top of the page is ${hex(top.c)}: make it match (and update it when the theme changes)`)
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e); if (!/absolute|fixed/.test(cs.position)) continue
    const r = e.getBoundingClientRect(); if (r.height < 4 || r.bottom > 0 || r.bottom < -400 || r.right < 0 || r.left > innerWidth) continue
    const c = rgba(cs.backgroundColor); if (c.a > 0.5 && top.c && far(c, top.c)) { out.push(`${name(e)} is parked just above the page with a ${hex(c)} fill: Safari can colour the status bar with it; hide it to the side (left: -9999px) instead`); break }
  }
  return out
}
// text squeezed into a column a few words wide on a phone: a grid or row that didn't stack (magpie site, 2026-12-20: a
// three-column wall and two-up panels on a phone, because the page's CSS loaded after the shared phone rules)
const CRAMPED = () => {
  const o = []
  for (const e of document.querySelectorAll('body *:not(script):not(style):not(svg *)')) {
    const own = [...e.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join(' ').replace(/\s+/g, ' ').trim()
    if (own.length < 60 || e.closest('[aria-hidden="true"]')) continue
    const r = e.getBoundingClientRect(), fs = parseFloat(getComputedStyle(e).fontSize) || 16
    if (!r.width || r.width / fs >= 11 || r.height < fs * 4) continue
    let scroller = false
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (/auto|scroll/.test(cs.overflowX) && a.scrollWidth > a.clientWidth) { scroller = true; break } }
    if (!scroller) o.push(`"${own.slice(0, 36)}…" (${Math.round(r.width)} px wide)`)
  }
  return [...new Set(o)].slice(0, 6)
}

async function look() {
  const sels = flag('sections', ''), opts = flag('option', ''), a11y = rest.includes('--a11y')
  let url = rest.find((x) => /^https?:|^file:/.test(x)), stopServe = () => {}
  // a built folder (dist, out, build): served here for the look and stopped after, so the agent doesn't start and stop
  // a preview server itself (2026-12-09: that took three rounds of a run)
  const dir = !url && rest.find((x) => !x.startsWith('--') && existsSync(x) && statSync(x).isDirectory())
  if (dir) {
    const http = await import('node:http'), root = path.resolve(dir)
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.wasm': 'application/wasm', '.mp4': 'video/mp4' }
    const srv = http.createServer((req, res) => {
      let p = path.join(root, decodeURIComponent((req.url || '/').split('?')[0]))
      if (!p.startsWith(root) || !existsSync(p) || statSync(p).isDirectory()) p = existsSync(path.join(p, 'index.html')) ? path.join(p, 'index.html') : path.join(root, 'index.html')   // single-page apps: unknown paths get index.html
      res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p))
    })
    await new Promise((r) => srv.listen(0, '127.0.0.1', r))
    url = `http://127.0.0.1:${srv.address().port}/`; stopServe = () => srv.close()
  }
  if (!url) { console.log('Usage: preview.mjs look <url | built folder like dist> [--sections "sel1,sel2"] [--option "Hero=2"] [--a11y]'); process.exit(1) }
  // which idea each spot shows: the bar keeps it in localStorage, so set it before the page loads
  const picked = Object.fromEntries(opts.split(',').map((x) => x.split('=')).filter(([k, v]) => k && Number(v) >= 1).map(([k, v]) => ['magpie:option:' + k.trim(), String(Number(v) - 1)]))
  const choose = (pg) => pg.addInitScript((p) => { try { for (const [k, v] of Object.entries(p)) localStorage.setItem(k, v) } catch {} }, picked)
  if (!existsSync(path.join(APP, 'package.json'))) { console.log('Run `node <skill>/scripts/preview.mjs init` once in this project first (it sets up the headless browser), then look again.'); process.exit(1) }
  const out = path.join(APP, 'out', 'look'); rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true })
  const b = await browser(), report = { url, sections: [], errors: [], phone: null, a11y: null }
  try {
    const dp = await b.newPage({ viewport: { width: 1440, height: 900 } }); await choose(dp)
    dp.on('console', (m) => { if (m.type() === 'error') report.errors.push(m.text().slice(0, 200)) })
    dp.on('pageerror', (e) => report.errors.push(String(e).slice(0, 200)))
    const noBar = '.mgp-bar,.mgp-outline{display:none!important}'   // Magpie's own options bar is not part of the page
    await dp.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {}); await dp.addStyleTag({ content: noBar }).catch(() => {}); await dp.waitForTimeout(2500)
    // scroll through once so scroll-triggered sections have played in
    await dp.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)) } scrollTo(0, 0) })
    await dp.waitForTimeout(800)
    // a scroll story on the page (a page story, a pinned stage): the final look needs a fresh `story` check too
    const hasStory = await dp.evaluate(() => !!document.querySelector('[data-story-thread],[data-story-pose],.pin-spacer') || [...document.querySelectorAll('body *')].some((e) => {
      if (getComputedStyle(e).position !== 'sticky' || !e.parentElement || e.getBoundingClientRect().height < innerHeight * 0.5) return false   // a sticky header is not a stage
      const r = e.parentElement.getBoundingClientRect(); return r.height > innerHeight * 1.5 && r.width > innerWidth * 0.5
    })).catch(() => false)
    await dp.screenshot({ path: path.join(out, 'desktop.png'), fullPage: true }).catch(() => {})
    // how much of the width the content uses (site test 1, 2026-12-20: the page sat in a narrow column with wide empty
    // margins next to a reference that fills the screen; nobody measured it). Text and media, not backgrounds.
    const SPAN = () => {
      let l = Infinity, r = -Infinity
      // hidden things don't count: skip links parked off-screen, sr-only text, faded or clipped layers, fixed bars
      const shown = (el) => {
        for (let a = el; a && a !== document.body; a = a.parentElement) {
          const cs = getComputedStyle(a)
          if (cs.visibility === 'hidden' || +cs.opacity < 0.05 || cs.position === 'fixed' || (cs.clip && cs.clip !== 'auto') || /inset\(50%|rect\(0/.test(cs.clipPath)) return false
        }
        return true
      }
      // a box that clips its overflow cuts what's inside it (giant labels running past a tile don't widen the page)
      const clipTo = (el, q) => {
        let x0 = q.left, x1 = q.right
        for (let a = el; a && a !== document.body && x1 > x0; a = a.parentElement) {
          const cs = getComputedStyle(a); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue
          const c = a.getBoundingClientRect(); x0 = Math.max(x0, c.left); x1 = Math.min(x1, c.right)
        }
        return { left: x0, right: x1, width: x1 - x0, top: q.top, height: q.height }
      }
      const add = (q) => { if (q.width > 2 && q.left >= -1 && q.right <= innerWidth + 1 && q.top + scrollY >= 0 && q.width * q.height > 4) { l = Math.min(l, q.left); r = Math.max(r, q.right) } }
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      for (let t = w.nextNode(); t; t = w.nextNode()) {
        if (!t.textContent.trim() || !t.parentElement || t.parentElement.closest('script,style,noscript,.mgp-bar') || !shown(t.parentElement)) continue
        const g = document.createRange(); g.selectNodeContents(t)
        for (const q of g.getClientRects()) add(clipTo(t.parentElement, q))
      }
      for (const e of document.querySelectorAll('img,canvas,video,svg,button,input')) {
        const q = e.getBoundingClientRect(); if (q.width < 24 || q.width > innerWidth * 0.95 || !shown(e)) continue
        add(clipTo(e.parentElement, q))
      }
      return l === Infinity ? null : { l: Math.round(l), r: Math.round(r), w: innerWidth }
    }
    report.span = { at1440: await dp.evaluate(SPAN).catch(() => null) }
    // SVG logos that recolour with the visitor's OS light/dark setting (a favicon-style @media prefers-color-scheme):
    // on a page with one fixed look, a dark-mode visitor sees a white logo on a light page (site test 1, 2026-12-20)
    report.themeSvgs = await dp.evaluate(async () => {
      const pageFollowsOs = [...document.styleSheets].some((sh) => { try { return [...sh.cssRules].some((r) => /prefers-color-scheme/.test(r.conditionText || r.media?.mediaText || '')) } catch { return false } })
      if (pageFollowsOs) return []
      const srcs = [...new Set([...document.querySelectorAll('img')].map((i) => i.currentSrc || i.src).filter((u) => /\.svg(\?|$)/i.test(u)))]
      const out = []
      for (const u of srcs.slice(0, 40)) { try { const t = await (await fetch(u)).text(); if (/prefers-color-scheme/.test(t)) out.push(u.replace(location.origin, '')) } catch {} }
      return out
    }).catch(() => [])
    const n = await dp.evaluate((sels) => {
      let els = sels ? sels.split(',').map((x) => document.querySelector(x.trim())).filter(Boolean) : []
      if (!els.length) {
        const cand = [...document.querySelectorAll('header, nav, section, footer, main > *, body > div > *, body > div > div > *')]
          .filter((e) => { const r = e.getBoundingClientRect(); return r.height >= 120 && r.width >= innerWidth * 0.5 })
        els = cand.filter((e) => !cand.some((o) => o !== e && o.contains(e)))
        // one giant wrapper (a whole-page <main>): split it into its blocks
        const big = (e) => e.getBoundingClientRect().height > innerHeight * 1.5
        const kids = (e) => [...e.children].filter((c) => { const r = c.getBoundingClientRect(); return r.height >= 120 && r.width >= innerWidth * 0.5 })
        for (let pass = 0; pass < 6; pass++) els = els.flatMap((e) => (big(e) && kids(e).length >= 1 ? kids(e) : [e]))
        els = els.slice(0, 16)
      }
      els.forEach((e, i) => e.setAttribute('data-magpie-look', String(i)))
      return els.length
    }, sels)
    for (let i = 0; i < n; i++) {
      const el = await dp.$(`[data-magpie-look="${i}"]`); if (!el) continue
      const name = await el.evaluate((e) => (e.id || e.getAttribute('aria-label') || e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : '')).slice(0, 40))
      await el.scrollIntoViewIfNeeded().catch(() => {}); await dp.waitForTimeout(700)
      const file = path.join(out, `section-${String(i + 1).padStart(2, '0')}.png`)
      await el.screenshot({ path: file, timeout: 15000 }).then(() => report.sections.push({ name, file })).catch(() => {})
    }
    const pp = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await choose(pp)
    await pp.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {}); await pp.addStyleTag({ content: noBar }).catch(() => {}); await pp.waitForTimeout(2000)
    const wide = await pp.evaluate(() => { const w = innerWidth, o = []; for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.right > w + 1 && r.width > 0 && getComputedStyle(e).position !== 'fixed') o.push(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '')) } return { scroll: document.documentElement.scrollWidth, width: w, worst: [...new Set(o)].slice(0, 5) } })
    const clipped = await pp.evaluate(() => {
      const o = []
      for (const e of document.querySelectorAll('body *:not(script):not(style):not(svg *)')) {
        if (![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue
        const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue
        for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
          const cs = getComputedStyle(a); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue
          if (/auto|scroll/.test(cs.overflowX + cs.overflowY)) break   // the user can scroll it
          const q = a.getBoundingClientRect(), track = a.scrollWidth > a.clientWidth * 1.3   // a marquee or carousel track
          const cutX = !track && r.left < q.right && r.right > q.left && (r.right > q.right + 2 || r.left < q.left - 2)
          const cutY = r.top < q.bottom && r.bottom > q.bottom + 2
          if (cutX || cutY) o.push('"' + e.textContent.trim().slice(0, 40) + '"'); break
        }
      }
      return [...new Set(o)].slice(0, 8)
    })
    const cramped = await pp.evaluate(CRAMPED).catch(() => [])
    // controls too small to hit with a thumb, and text too small to read (reported, never holds READY; links inside a
    // sentence and things parked off screen don't count). 40, not 44: a control at 42 px isn't worth a round.
    const small = await pp.evaluate(() => {
      const shown = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom + scrollY <= 0) return false; for (let a = e; a && a !== document.body; a = a.parentElement) { const c = getComputedStyle(a); if (c.visibility === 'hidden' || +c.opacity < 0.05 || /inset\(50%|rect\(0/.test(c.clipPath + (c.clip || ''))) return false } return !e.closest('[aria-hidden="true"]') }
      const name = (e) => '"' + (e.getAttribute('aria-label') || e.textContent || e.getAttribute('type') || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 24) + '"'
      const hit = (e) => { const l = e.closest('label') || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)); return Math.max(e.getBoundingClientRect().height, l ? l.getBoundingClientRect().height : 0) }
      const controls = [...document.querySelectorAll('button,[role=button],input:not([type=hidden]):not([type=range]),select,textarea,a[href]')].filter((e) => shown(e) && !(e.tagName === 'A' && getComputedStyle(e).display === 'inline') && hit(e) < 40).map((e) => `${name(e)} ${Math.round(hit(e))}px`)
      const text = [...document.querySelectorAll('body *:not(svg *)')].filter((e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim().length > 1) && shown(e) && parseFloat(getComputedStyle(e).fontSize) < 11.5).map((e) => `${name(e)} ${Math.round(parseFloat(getComputedStyle(e).fontSize) * 10) / 10}px`)
      return { controls: [...new Set(controls)].slice(0, 8), text: [...new Set(text)].slice(0, 6) }
    }).catch(() => ({ controls: [], text: [] }))
    const bars = (await pp.evaluate(SAFARI_BARS).catch(() => [])).map((x) => 'light: ' + x)
    // the same in dark mode (pages that follow the device): a white strip over a dark page is the common miss
    const dk = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, colorScheme: 'dark' }); await choose(dk)
    await dk.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {}); await dk.waitForTimeout(1500)
    for (const x of await dk.evaluate(SAFARI_BARS).catch(() => [])) if (!bars.includes('light: ' + x)) bars.push('dark: ' + x)
    await dk.close()
    report.phone = { file: path.join(out, 'phone.png'), overflow: wide.scroll > wide.width ? wide : null, clipped, cramped, bars, small }
    await pp.screenshot({ path: report.phone.file, fullPage: true }).catch(() => {})
    // a full-screen browser on a big monitor (Josh's ~2000 px window): the page must scale up, not sit in a strip
    const hp = await b.newPage({ viewport: { width: 1920, height: 1080 } }); await choose(hp)
    await hp.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {}); await hp.addStyleTag({ content: noBar }).catch(() => {}); await hp.waitForTimeout(2000)
    await hp.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 800) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)) } scrollTo(0, 0) }).catch(() => {})
    await hp.waitForTimeout(600)
    report.span.at1920 = await hp.evaluate(SPAN).catch(() => null)
    report.big = path.join(out, 'desktop-1920.png'); await hp.screenshot({ path: report.big, fullPage: true }).catch(() => {}); await hp.close()
    if (a11y) {
      const req = createRequire(path.join(APP, 'package.json'))
      let axe = null; try { axe = req.resolve('axe-core/axe.min.js') } catch { run(npm, ['i', '-D', 'axe-core'], { cwd: NPM_DIR() }); try { axe = createRequire(path.join(APP, 'package.json')).resolve('axe-core/axe.min.js') } catch {} }
      if (axe) {
        await dp.addScriptTag({ path: axe })
        report.a11y = await dp.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'best-practice'] })).violations.map((v) => ({ impact: v.impact, help: v.help, count: v.nodes.length, where: v.nodes.slice(0, 2).map((x) => x.target.join(' ')) })))
      }
    }
    writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
    console.log(`Desktop, whole page: ${path.join(out, 'desktop.png')}`)
    for (const s of report.sections) console.log(`Section ${s.name}: ${s.file}`)
    console.log(`Phone (390 px): ${report.phone.file}`)
    console.log(`Big screen (1920 px): ${report.big}`)
    const pct = (sp) => sp ? `${sp.r - sp.l} of ${sp.w} px (${Math.round(((sp.r - sp.l) / sp.w) * 100)}%, ${sp.l} px margin on the left)` : 'not measured'
    console.log(`WIDTH  content spans ${pct(report.span.at1440)} at 1440, ${pct(report.span.at1920)} at 1920. Run \`preview.mjs look <anchor url>\` once for the anchor's own WIDTH line and match how it scales.`)
    const a1 = report.span.at1440, a2 = report.span.at1920
    if (a1 && a2 && (a2.r - a2.l) - (a1.r - a1.l) < 120 && a2.l > a2.w * 0.12) console.log(`CAPPED the content stops growing at about ${a2.r - a2.l} px: on a 1920 screen that leaves ${a2.l} px empty on each side. Compare the anchor's WIDTH line. If it fills more of a big screen, widen the layout (a wider max width, wider columns and gaps); the type, buttons and header keep the anchor's sizes. Never zoom the whole page up.`)
    if (report.themeSvgs.length) console.log('THEME  these SVGs recolour with the visitor\'s OS light/dark setting, not with your page (white on your light page for anyone in dark mode): ' + report.themeSvgs.join(', ') + '. Use a copy with a fixed fill on the page; keep the switching one as the favicon only.')
    console.log(report.errors.length ? 'ERRORS in the console:\n  ' + [...new Set(report.errors)].slice(0, 6).join('\n  ') : 'ok     no console errors')
    console.log(report.phone.overflow ? `PHONE  ${wide.scroll - wide.width}px wider than a 390px phone: ${wide.worst.join(', ')}` : 'ok     phone: nothing sticks out sideways')
    if (clipped.length) console.log('CLIPPED on a phone, text cut off by its box: ' + clipped.join(', '))
    if (cramped.length) console.log('CRAMPED on a phone, text squeezed into a column a few words wide (a grid or row that should stack): ' + cramped.join(', ') + '. Stack it on phones; if your phone rule exists, check it wins in the BUILT css (a page file loaded after a shared one beats its @media rules).')
    if (small.controls.length) console.log('SMALL on a phone, controls under 40 px tall (aim for 44): ' + small.controls.join(', '))
    if (small.text.length) console.log('SMALL on a phone, text under 12 px: ' + small.text.join(', '))
    console.log(bars.length ? 'SAFARI BARS  iOS Safari colours its status bar and bottom bar from the page, and here they won\'t match:\n  ' + bars.join('\n  ') : 'ok     phone: Safari\'s top and bottom bars will match the page (light and dark)')
    if (report.a11y) console.log(report.a11y.length ? 'A11Y   ' + report.a11y.map((v) => `${v.impact}: ${v.help} (${v.count})`).join('; ') : 'ok     accessibility: no axe violations')
    console.log('\nRead every image. Fix what looks wrong or what the checks flag, then look again.')
    // the verdict (SKILL.md, step 7): the hand-over waits for READY
    const left = []
    if (report.errors.length) left.push('console errors')
    if (report.phone.overflow) left.push('the page is wider than a phone')
    if (clipped.length) left.push(`text cut off on a phone (${clipped.length})`)
    if (cramped.length) left.push(`text squeezed into narrow columns on a phone (${cramped.length})`)
    if (bars.length) left.push(`Safari's bar colours won't match the page (${bars.length})`)
    const serious = (report.a11y || []).filter((v) => v.impact === 'critical' || v.impact === 'serious')
    if (serious.length) left.push(`serious accessibility failures (${serious.length})`)
    if (report.themeSvgs.length) left.push(`logos that turn white in dark mode (${report.themeSvgs.length})`)
    if (hasStory) {
      const target = dir ? path.resolve(dir) : url, rf = path.join(APP, 'out', 'story', 'result.json')
      let res = null; try { res = JSON.parse(readFileSync(rf, 'utf8')) } catch {}
      const built = dir && existsSync(path.join(target, 'index.html')) ? statSync(path.join(target, 'index.html')).mtimeMs : 0
      const how = `run \`preview.mjs story ${dir || url}\` and read every frame`
      if (!res || res.target !== target || res.at < built) left.push(`the scroll story isn't checked since the last build (${how})`)
      else if (res.flags.length) left.push(`the story check still flags ${res.flags.length} thing(s), e.g. ${res.flags[0]} (fix them, build, ${how}, then look again)`)
    }
    if (left.length) console.log(`\nNOT READY to hand over: ${left.join(', ')}. Fix every one, build, and run this again until it says READY. Something you did on purpose (a giant wordmark cropped by the edge) is not a bug: keep it, mark decorative text aria-hidden, and say why in your report; never flatten the design to silence a check.`)
    else if (!report.a11y) console.log('\nNOT CHECKED: run it again with --a11y for the final look before you hand the page over.')
    else console.log('\nREADY: clean. If you change anything after this, look again before you hand it over.')
  } finally { await b.close(); stopServe() }
}

async function audit(sceneName) {
  const scenesDir = path.join(APP, 'src', 'scenes')
  const name = sceneName || (existsSync(scenesDir) ? readdirSync(scenesDir).find((f) => f.endsWith('.tsx'))?.slice(0, -4) : null)
  if (!name) return console.log('No scene. Write one to src/scenes/<name>.tsx first.')
  const tiles = tileIndex()
  const parts = [...new Set(tiles.map((t) => t.part))]
  const base = Object.fromEntries(parts.map((p) => [p, tiles.find((t) => t.part === p).slug]))
  const out = path.join(APP, 'out', 'audit'); if (!ONLY.length) rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true })
  const { port, stop } = await startVite(), b = await browser()
  const page = await b.newPage({ viewport: { width: 1440, height: 1000 } })
  await page.goto(`http://localhost:${port}/?scene=${name}&sel=${encodeURIComponent(JSON.stringify(base))}`); await page.waitForTimeout(3000)
  const rows = [], report = []
  const todoTiles = ONLY.length ? tiles.filter((t) => ONLY.includes(t.slug)) : tiles
  const total = todoTiles.length; let n = 0
  for (const part of parts) {
    for (const t of todoTiles.filter((x) => x.part === part)) {
      setStatus(FOR, KIND, 'Checking ' + (++n) + ' of ' + total + ' on your page', n - 1, total)
      // --marks: draw the user's marks too, so you see what they pointed at
      await page.evaluate(([sel, focus, marks]) => window.postMessage({ type: 'magpie:sel', sel, focus, chrome: false, marks, showMarks: true }, '*'), [{ ...base, [part]: t.slug }, '', MARKS ? (JSON.parse(readFileSync(path.join(APP, 'out', 'picks.json'), 'utf8')).marks || {}) : {}])
      await page.waitForTimeout(2500)
      const el = await page.$(`[data-magpie-slot="${part}"]`); if (!el) { report.push({ part, slug: t.slug, problem: 'no slot in scene' }); continue }
      await el.scrollIntoViewIfNeeded()
      const file = path.join(out, `${t.slug}.png`); await el.screenshot({ path: file, timeout: 15000 }).catch(() => {})
      const size = existsSync(file) ? readFileSync(file).length : 0
      const box = await el.boundingBox()
      const blank = !size || (box && size / (box.width * box.height) < 0.035) // a nearly empty image compresses to almost nothing
      // a second photo a moment later: identical means it doesn't move by itself (cheaper than recording a film)
      await page.waitForTimeout(900)
      const again = await el.screenshot({ timeout: 15000 }).catch(() => null)
      let still = !!(again && size && Buffer.compare(again, readFileSync(file)) === 0), hover = false
      // still by itself: does it react to the pointer? Hover effects matter on websites, not in READMEs or GIFs
      if (still && box) {
        await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.4); await page.waitForTimeout(500)
        await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 6 }); await page.waitForTimeout(600)
        const hovered = await el.screenshot({ timeout: 15000 }).catch(() => null)
        hover = !!(hovered && Buffer.compare(hovered, readFileSync(file)) !== 0)
        if (hover) still = false
        await page.mouse.move(2, 2)
      }
      // boxed: the candidate (or the slot) paints an opaque box in a colour that isn't the page's, so it sits in a dark
      // rectangle instead of on the page. Compared with the nearest opaque background around the slot (the page, or a
      // panel such as a banner, where a dark backdrop is the design).
      const boxed = await el.evaluate((slot) => {
        const rgba = (c) => (c.match(/[\d.]+/g) || []).map(Number), opaque = (c) => { const v = rgba(c); return v.length >= 3 && (v.length < 4 || v[3] > 0.9) }
        let a = slot.parentElement, around = [255, 255, 255]
        while (a) { const bg = getComputedStyle(a).backgroundColor; if (opaque(bg)) { around = rgba(bg); break } a = a.parentElement }
        const R = slot.getBoundingClientRect(), area = R.width * R.height
        for (const n of [slot, ...slot.querySelectorAll('*')]) {
          const r = n.getBoundingClientRect(); if (r.width * r.height < area * 0.85) continue
          const bg = getComputedStyle(n).backgroundColor; if (!opaque(bg)) continue
          const v = rgba(bg); if (Math.abs(v[0] - around[0]) + Math.abs(v[1] - around[1]) + Math.abs(v[2] - around[2]) > 18) return `${bg} on ${n === slot ? 'the slot itself' : n.tagName.toLowerCase() + (n.className && typeof n.className === 'string' ? '.' + n.className.split(' ').slice(0, 2).join('.') : '')}, page is rgb(${around.slice(0, 3).join(', ')})`
        }
        return null
      }).catch(() => null)
      // blurry: an image shown bigger than its own pixels (a low-res screenshot stretched into a frame)
      const blurry = await el.evaluate((slot) => [...slot.querySelectorAll('img')].map((im) => {
        const r = im.getBoundingClientRect(), need = r.width * devicePixelRatio
        return im.naturalWidth && r.width > 40 && need > im.naturalWidth * 1.15 ? `${im.getAttribute('src')?.split('/').pop()} is ${im.naturalWidth}px wide, shown at ${Math.round(need)}` : null
      }).filter(Boolean).slice(0, 3).join('; ') || null).catch(() => null)
      // content: does the draft show the slot's sample content (its job), or its library's demo? Never a reason to
      // drop a candidate: fix its content, or tag it asIs when its structure can't take the content yet
      const content = t.asIs ? null : await el.evaluate((slot) => {
        const raw = slot.getAttribute('data-magpie-sample'), text = (slot.innerText || '').replace(/\s+/g, ' ').trim(), low = text.toLowerCase()
        const demo = low.match(/lorem ipsum|dolor sit amet|john doe|jane doe|acme( inc| corp)?\b|your (title|text|name) here|placeholder|example\.com/)
        if (demo) return `shows demo text ("${demo[0]}")`
        if (!raw) return null
        let v; try { v = JSON.parse(raw) } catch { v = raw }
        const strs = []; const walk = (x) => { if (typeof x === 'string') strs.push(x); else if (typeof x === 'number') strs.push(String(x)); else if (x && typeof x === 'object') Object.values(x).forEach(walk) }; walk(v)
        const words = [...new Set(strs.join(' ').toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || [])]
        if (!words.length) return null
        const hit = words.filter((w) => low.includes(w)).length
        if (hit / words.length >= 0.4) return null
        return text ? `shows "${text.slice(0, 70)}${text.length > 70 ? '…' : ''}", not the slot's sample` : `shows no text; the slot's sample is "${strs.join(' · ').slice(0, 60)}"`
      }).catch(() => null)
      report.push({ part, slug: t.slug, blank, still, hover, ...(boxed ? { boxed } : {}), ...(blurry ? { blurry } : {}), ...(content ? { content } : {}) })
      rows.push({ part, slug: t.slug, file, blank, still, hover, boxed, blurry, content })
      if (size) { const pd = path.join(APP, 'public', 'posters'); mkdirSync(pd, { recursive: true }); writeFileSync(path.join(pd, t.slug + '.png'), readFileSync(file)) }
      console.log(`${blank ? 'BLANK?' : boxed ? 'BOXED ' : blurry ? 'BLURRY' : still ? 'STILL ' : hover ? 'HOVER ' : 'ok    '} ${part} · ${t.slug}${boxed ? `  (${boxed})` : ''}${blurry ? `  (${blurry})` : ''}${content ? `\n       CONTENT ${content}: fill it with the slot's sample, or set asIs` : ''}`)
    }
  }
  const html = parts.filter((p) => rows.some((r) => r.part === p)).map((p) => `<h2>${p}</h2><div class=g>${rows.filter((r) => r.part === p).map((r) => `<figure><img src="file://${r.file}"><figcaption>${r.slug}${r.blank ? ' · BLANK?' : ''}${r.still ? ' · STILL' : ''}${r.hover ? ' · moves on hover' : ''}${r.boxed ? ' · BOXED' : ''}${r.blurry ? ' · BLURRY' : ''}${r.content ? ' · CONTENT' : ''}</figcaption></figure>`).join('')}</div>`).join('')
  const sheet = path.join(out, 'sheet.html')
  writeFileSync(sheet, `<style>body{margin:0;padding:16px;background:#111;color:#ddd;font:13px system-ui}h2{margin:18px 0 8px;font-size:15px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}figure{margin:0}img{width:100%;border-radius:8px;background:#000}</style>${html}`)
  const sp = await b.newPage({ viewport: { width: 1500, height: 600 } }); await sp.goto('file://' + sheet); await sp.waitForTimeout(800)
  await sp.screenshot({ path: path.join(out, 'audit-sheet.png'), fullPage: true })
  writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
  // which candidates only move on hover: the picker tags them
  const mf = path.join(APP, 'src', 'motion.json'); let motion = {}; try { motion = JSON.parse(readFileSync(mf, 'utf8')) } catch {}
  for (const r of report) if (r.slug && !r.problem) motion[r.slug] = r.hover ? 'hover' : r.still ? 'still' : 'self'
  writeFileSync(mf, JSON.stringify(motion, null, 2))
  await b.close(); stop()
  console.log(`\nAudit sheet: ${path.join(out, 'audit-sheet.png')}\nLook at every image: blank, cropped, overlapping or off-role candidates get fixed or dropped before the user sees them.`)
}

// Progress the picker shows while the agent works on a section: preview.mjs status "<part>" <kind> "<step>" [done total]
// kind: refresh | refill | polish. `status "<part>" clear` when finished. record and audit update it themselves
// when given --for "<part>" --kind <kind>.
const STATUS = () => path.join(path.dirname(process.env.MAGPIE_PICKS || path.join(APP, 'out', 'picks.json')), 'status.json')
function setStatus(part, kind, step, done, total) {
  if (!part) return
  // `status "<part>" refresh clear` reads naturally but would show "clear" as the step forever: treat it as a clear
  if (step === 'clear') kind = 'clear'
  let all = {}; try { all = JSON.parse(readFileSync(STATUS(), 'utf8')) } catch {}
  // a section this workspace doesn't have means the agent is writing to another project's picker (wrong folder)
  if (kind !== 'clear' && !part.startsWith('__') && !tileIndex().some((t) => t.part === part)) console.log(`No section "${part}" in ` + APP + `. Run this from the project the picker belongs to (or set MAGPIE_APP).`)
  if (kind === 'clear') delete all[part]
  else all[part] = { kind, step, done: done === undefined ? null : +done, total: total === undefined ? null : +total, at: new Date().toISOString() }
  mkdirSync(path.dirname(STATUS()), { recursive: true }); writeFileSync(STATUS(), JSON.stringify(all, null, 2))
}

// Every tile's section, rank and pool flag, read from its meta.
function tileIndex() {
  if (!existsSync(path.join(APP, 'src', 'tiles'))) return []
  return readdirSync(path.join(APP, 'src', 'tiles')).filter((f) => f.endsWith('.tsx')).map((f) => {
    const src = readFileSync(path.join(APP, 'src', 'tiles', f), 'utf8')
    // meta may be hand-written (part: 'X') or generated by \`tiles\` ("part":"X")
    return { slug: f.slice(0, -4), part: (src.match(/["']?part["']?:\s*["']([^"']+)["']/) || [])[1] || 'Candidates', rank: +((src.match(/["']?rank["']?:\s*(\d+)/) || [])[1] || 99), pool: /["']?pool["']?:\s*true/.test(src), asIs: /["']?asIs["']?:\s*true/.test(src) }
  }).sort((a, b) => a.rank - b.rank || a.slug.localeCompare(b.slug))
}

// Blocks until the picker writes something new (a request, or Done), then prints it with each section's state.
// Run it in the background. "refill" requests are quiet top-ups (the user isn't waiting); "refresh" means the
// section's pool ran dry and the user is waiting for new options.
async function waitForPicks() {
  const f = process.env.MAGPIE_PICKS || path.join(APP, 'out', 'picks.json')
  const read = () => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return {} } }
  // Requests the agent hasn't finished count as fresh on start, so nothing queued while no listener ran (between
  // requests, during a context compaction, after a restart) is skipped. Same rules as the picker's reqOpen.
  const isOpen = (r) => {
    const tiles = tileIndex()
    if (r.kind === 'copy' || r.kind === 'chat') { try { return !JSON.parse(readFileSync(path.join(path.dirname(f), 'answers.json'), 'utf8'))[r.id] } catch { return true } }
    // a polish is finished when the tile names it, or names a later polish of the same option (polishing again moves
    // meta.polished on, which must not reopen the earlier request)
    if (r.kind === 'polish') { try { const p = (readFileSync(path.join(APP, 'src', 'tiles', r.slug + '.tsx'), 'utf8').match(/["']?polished["']?:\s*["']([^"']+)["']/) || [])[1]; if (!p) return true; if (p === r.id) return false; const later = (read().requests || []).find((x) => x.id === p); return !(later && later.at >= r.at) } catch { return true } }
    if (r.kind === 'section') return !tiles.some((t) => t.part === r.part)
    if (r.kind === 'page') return !existsSync(path.join(APP, 'src', 'scenes', String(r.page ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.tsx'))
    return tiles.filter((t) => t.part === r.part).length <= (r.had ?? 0)
  }
  const seen = new Set((read().requests || []).filter((r) => !isOpen(r)).map((r) => r.id)), wasDone = !!read().done
  for (let first = true; ; first = false) {
    if (!first) await new Promise((r) => setTimeout(r, 1500))
    const now = read(), fresh = (now.requests || []).filter((r) => !seen.has(r.id))
    if (fresh.length || (now.done && !wasDone)) {
      const tiles = tileIndex(), used = new Set([...(now.drawn || []), ...(now.gone || [])])
      const pools = Object.fromEntries([...new Set(tiles.map((t) => t.part))].map((p) => [p, tiles.filter((t) => t.part === p && t.pool && !used.has(t.slug)).map((t) => t.slug)]))
      console.log(JSON.stringify({ requests: fresh, done: !!now.done, ...(now.done ? { doneNotes: now.doneNotes ?? null } : {}), taste: now.taste, parts: now.parts, unusedPool: pools }, null, 2)); return
    }
  }
}

// The picker's "Get it" buttons add Magpie's referral code for sellers that have one (catalog/premium.json ref.code).
function writeRefs() {
  const refs = PREMIUM.sources.filter((x) => x.ref?.code).map((x) => ({ site: x.site, param: x.ref.param, code: x.ref.code }))
  try { writeFileSync(path.join(APP, 'src', 'premium-refs.json'), JSON.stringify(refs, null, 2)) } catch {}
}

async function serve() {
  // a workspace made by an older Magpie gets this version's picker before it opens (each project keeps its own copy)
  let built = ''; try { built = readFileSync(path.join(APP, '.magpie-version'), 'utf8').trim() } catch {}
  if (existsSync(path.join(APP, 'package.json')) && built !== SKILL_VERSION) { console.log(`Updating this project's picker (${built || 'older'} -> ` + SKILL_VERSION + `)...`); await init() }
  writeRefs()
  const needs = scanNeeds()
  const gpuOnly = Object.entries(needs).filter(([, n]) => n.includes('webgpu')).map(([k]) => k)
  if (gpuOnly.length) console.log('Needs WebGPU (blank in Firefox, older Safari and most Linux browsers): ' + gpuOnly.join(', '))
  const { port } = await startVite({ stable: true })
  // --open: straight after the interview, so the user watches the loading screen while the first options are found
  if (OPEN) { const url = `http://localhost:${port}/`; try { spawn(win ? 'cmd' : process.platform === 'darwin' ? 'open' : 'xdg-open', win ? ['/c', 'start', '', url] : [url], { stdio: 'ignore', detached: true }).on('error', () => {}).unref() } catch {} }
  console.log(`Picker: http://localhost:${port}/  (← → flip, ↑ ↓ sections, L lock, Enter use, G grid, R replay, S component view, C hide sidebar; Ctrl+C to stop)\nThe user's choices land in ${path.join(APP, 'out', 'picks.json')}`)
}

const OPEN = rest.includes('--open')
// Which agent runs Magpie, for the picker's chat ("Ask Claude"): --agent "<name>" or MAGPIE_AGENT wins, else the
// marker the agent leaves in its shell. Noted whenever the agent serves, waits or reports progress.
const AGENT_NAME = (() => {
  const given = flag('agent', '') || process.env.MAGPIE_AGENT; if (given) return given
  const e = process.env, has = (re) => Object.keys(e).some((k) => re.test(k))
  if (e.CLAUDECODE || e.CLAUDE_CODE_ENTRYPOINT) return 'Claude'
  if (has(/^CODEX_/)) return 'Codex'
  if (e.GEMINI_CLI || has(/^GEMINI_CLI/)) return 'Gemini'
  if (has(/^CURSOR_(AGENT|TRACE)/)) return 'Cursor'
  if (e.OPENCODE || has(/^OPENCODE_/)) return 'OpenCode'
  if (has(/^AIDER_/)) return 'Aider'
  return ''
})()
if (AGENT_NAME && ['serve', 'wait', 'status'].includes(cmd)) {
  let all = {}; try { all = JSON.parse(readFileSync(STATUS(), 'utf8')) } catch {}
  if (all.__agent?.name !== AGENT_NAME) { all.__agent = { kind: 'agent', name: AGENT_NAME }; mkdirSync(path.dirname(STATUS()), { recursive: true }); writeFileSync(STATUS(), JSON.stringify(all, null, 2)) }
}
if (cmd === 'init') await init()
else if (cmd === 'add') await add(rest)
else if (cmd === 'fastadd') await fastAdd(rest)
else if (cmd === 'tiles') writeTiles(rest[0], rest.includes('--force'))
else if (cmd === 'record') await record(rest)
else if (cmd === 'serve') await serve()
// current <url> --part "<part>" --selector "<css>" [--slug cur-x]: the site's own section, captured sharp (3x) from the
// live page, as the first option of its part ("Current", tagged Yours), so review mode opens looking like the real site
else if (cmd === 'current') {
  const url = rest.find((x) => /^https?:|^file:/.test(x)), part = flag('part', ''), sel = flag('selector', '')
  if (!url || !part || !sel) { console.log('Usage: preview.mjs current <url> --part "<part>" --selector "<css selector>" [--slug cur-name]'); process.exit(1) }
  const slug = flag('slug', 'cur-' + part.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
  const b = await browser(), p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3 })
  await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500)
  const el = await p.$(sel); if (!el) { console.log('No element matches ' + sel + ' on ' + url); await b.close(); process.exit(1) }
  await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(800)
  // a sticky header elsewhere on the page must not sit on top of the section
  await el.evaluate((t) => { for (const n of document.querySelectorAll('body *')) { const q = getComputedStyle(n).position; if ((q === 'fixed' || q === 'sticky') && !n.contains(t) && !t.contains(n)) n.style.visibility = 'hidden' } })
  const box = await el.boundingBox(), bg = await el.evaluate((t) => { for (let n = t; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c } return '#ffffff' })
  const dir = path.join(APP, 'public', 'current'); mkdirSync(dir, { recursive: true })
  await el.screenshot({ path: path.join(dir, slug + '.png') }); await b.close()
  const W = Math.round(box.width), H = Math.round(box.height)
  writeFileSync(path.join(APP, 'src', 'tiles', slug + '.tsx'), `// The site's own ${part} as it is now, captured from ${url} (${sel}) at 3x.
export const meta = { current: true, rank: 0, part: ${JSON.stringify(part)}, name: 'Current', library: 'Your site', why: 'What this section looks like on your site now.', bg: ${JSON.stringify(bg)} }
const IMG = '/current/${slug}.png'
export default function Tile() { return <div style={{ width: '100vw', height: '100vh', display: 'grid', placeItems: 'center', background: ${JSON.stringify(bg)} }}><img src={IMG} alt=${JSON.stringify('Your current ' + part)} style={{ maxWidth: '100%', maxHeight: '100%' }} /></div> }
// fills the slot; give the slot the section's shape (W x H) so nothing is cropped
export function Fitted() { return <img src={IMG} alt=${JSON.stringify('Your current ' + part)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block' }} /> }
`)
  console.log(`Current ${part}: ${slug} (` + W + ' x ' + H + ` on the page; slot aspect ${(W / H).toFixed(3)})`)
}
// shop <url>...: full-page shots of a seller's gallery pages, cut into readable pieces, to choose premium items by eye
else if (cmd === 'shop') {
  const b = await browser(), dir = path.join(APP, 'out', 'shop'); mkdirSync(dir, { recursive: true })
  for (const u of rest.filter((x) => /^https?:/.test(x))) {
    const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, colorScheme: 'dark' })
    await p.goto(u, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {})
    const H = await p.evaluate(() => document.body.scrollHeight)
    for (let y = 0; y < H; y += 800) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(250) } // lazy previews load
    await p.evaluate(() => { scrollTo(0, 0); for (const n of document.querySelectorAll('body *')) { const q = getComputedStyle(n).position; if (q === 'fixed' || q === 'sticky') n.style.visibility = 'hidden' } })
    await p.waitForTimeout(1500)
    const name = u.replace(/https?:\/\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/-$/, ''), shots = []
    for (let y = 0, k = 0; y < Math.min(H, 30000); y += 2400, k++) {
      const f = path.join(dir, `${name}-${k}.png`); await p.screenshot({ path: f, clip: { x: 0, y, width: 1440, height: Math.min(2400, H - y) }, fullPage: true }); shots.push(f)
    }
    console.log(u + '\n  ' + shots.join('\n  ')); await p.close()
  }
  await b.close()
}
else if (cmd === 'audit') await audit(rest[0])
else if (cmd === 'compare') await compare()
else if (cmd === 'look') await look()
else if (cmd === 'reference') await reference()
else if (cmd === 'story') await story()
else if (cmd === 'wait') await waitForPicks()
else if (cmd === 'status') setStatus(rest[0], rest[1], rest[2], rest[3], rest[4])
// after Done: what was built, for the picker's Built screen. built <file.json>  { summary, changes: [{ what, where }], url }
else if (cmd === 'built') {
  let all = {}; try { all = JSON.parse(readFileSync(STATUS(), 'utf8')) } catch {}
  delete all.__build; all.__built = { kind: 'built', ...JSON.parse(readFileSync(rest[0], 'utf8')), at: new Date().toISOString() }
  mkdirSync(path.dirname(STATUS()), { recursive: true }); writeFileSync(STATUS(), JSON.stringify(all, null, 2)); console.log('The picker shows what was built.')
}
// answer a copy request: preview.mjs answer <request id> <file.json>   ({ "<original text>": "<new text>", ... })
// the agent chat: reply <request id> "<text>" answers a message; say "<text>" posts one of your own (a refresh that
// landed, a question back). Short, plain words.
else if (cmd === 'reply' || cmd === 'say') {
  const f = path.join(path.dirname(STATUS()), 'answers.json'); let all = {}; try { all = JSON.parse(readFileSync(f, 'utf8')) } catch {}
  const id = cmd === 'say' ? 'say:' + Date.now() : rest[0], text = (cmd === 'say' ? rest.join(' ') : rest.slice(1).join(' ')).trim()
  if (!id || !text) { console.log('Usage: preview.mjs reply <request id> "<text>"  |  preview.mjs say "<text>"'); process.exit(1) }
  all[id] = { reply: text, at: new Date().toISOString() }; mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(all, null, 2)); console.log('The chat shows it.')
}
else if (cmd === 'answer') {
  const f = path.join(path.dirname(STATUS()), 'answers.json'); let all = {}; try { all = JSON.parse(readFileSync(f, 'utf8')) } catch {}
  all[rest[0]] = JSON.parse(readFileSync(rest[1], 'utf8')); writeFileSync(f, JSON.stringify(all, null, 2)); console.log('answered ' + rest[0])
}
else console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 12).join('\n'))
