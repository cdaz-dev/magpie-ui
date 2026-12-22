// Magpie's picker. `preview.mjs init` copies this file to <app>/src/main.tsx; edit it here, never there.
// Routes: ?tile=<slug> (one candidate, full screen), ?scene=<name> (the user's page with a Slot per section), default: the picker.
import { StrictMode, createContext, memo, useContext, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, Reorder, useAnimationFrame, useMotionValue, useReducedMotion } from 'motion/react'
import { createRoot } from 'react-dom/client'
import { Check, Minus, Plus, Compass, GripVertical, ArrowUpDown, Circle as CircleIcon, MoveUpRight, PenLine, StickyNote, Trash2, Undo2, ChevronDown, ChevronLeft, ChevronRight, ChevronsRight, LayoutGrid, Lock, Maximize2, Move, RefreshCw, RotateCcw, Sparkles, MessageCircle } from 'lucide-react'
import './index.css'
// The picker's own controls are found components, fitted (Magpie builds its own UI the way it builds yours):
import SpringCheck from '@/components/SpringCheck' // React Bits: Use and Lock toggles
import { BorderBeamButton } from '@/components/ui/border-beam-button' // Cult UI: refresh
import { HaloButton } from '@/components/ui/halo-button' // Cult UI: polish, with its loading state
import RubberSegment from '@/components/RubberSegment' // React Bits: Draft / Polished
import ElasticSlider from '@/components/ElasticSlider' // React Bits: size and width while adjusting
import Dock from '@/components/Dock' // React Bits: the mark-up tools
import AIPromptInput from '@/magpie/ai-prompt-input' // SmoothUI, fitted: notes and screenshots for a polish; sends with marks alone
import { RefreshCw as ARefresh } from '@/components/animate-ui/icons/refresh-cw' // Animate UI: animated icons
import { Sparkles as ASparkles } from '@/components/animate-ui/icons/sparkles'
import AISuggestions from '@/components/smoothui/ai-suggestions' // SmoothUI: quick picks for ✦ Write
import ShinyText from '@/components/ShinyText' // React Bits: "Writing…" while your agent rewrites
import { ProductTour, type TourStep } from '@/components/ui/product-tour' // Stealth: the first-run tour (spotlight + card)
import { HaloCardButton } from '@/magpie/premium-card' // Cult UI HaloCard's button, gold rim: Get it on premium offers
import Grainient from '@/magpie/grainient-dither' // React Bits Grainient, fitted: dithers in from the centre behind the loading screens
import { SheenMark } from '@/magpie/sheen-mark' // Crucible Sheen, fitted: the light pass over the Magpie mark while it loads
import { TaskCard } from '@/components/assistant-ui/elements/task-card' // assistant-ui: one row per change on the Built screen
// coss ui, the picker's private copies (src/magpie/ui): the Done dialog
import { Dialog, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from '@/magpie/ui/dialog'
import { CardFrame } from '@/magpie/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/magpie/ui/table'
import { Textarea } from '@/magpie/ui/textarea'
import { Button } from '@/magpie/ui/button'
import { Badge } from '@/magpie/ui/badge'
// the agent chat: HextaUI messages (private copies), React Bits PromptBar fitted with the picker composer's buttons,
// and the Refresh button's border beam running round the composer
import PromptBar from '@/magpie/prompt-bar'
import { MessageScrollerProvider, MessageScroller, MessageScrollerViewport, MessageScrollerContent, MessageScrollerItem } from '@/magpie/hexta/message-scroller'
import { Message, MessageContent } from '@/magpie/hexta/message'
import { Bubble, BubbleContent } from '@/magpie/hexta/bubble'
import { BorderBeam } from 'border-beam'
import { getStroke } from 'perfect-freehand' // pen strokes
import rough from 'roughjs' // hand-drawn circles and arrows
import { FitAdjust } from './magpie-fit'
// Everything Magpie adds while the picker runs (options, pages, motion and needs notes) comes through one module the
// picker hot-swaps: new options pop in where you are instead of reloading the page
import * as DATA0 from './magpie-data'

type Premium = { url: string; price?: string; source?: string; affiliate?: boolean; preview?: string; embed?: boolean; customize?: Record<string, string | number | boolean> }
// pool: true keeps a candidate hidden until a refresh draws it, so refreshes are instant
// polished: the id of the polish request the agent last finished for this tile
// asIs: built for something else and shown as it comes, for its design (Polish adapts it to the slot's job)
type Meta = { asIs?: boolean; current?: boolean; polished?: string; rank?: number; traits?: string[]; name?: string; library?: string; item?: string; bg?: string; note?: string; part?: string; why?: string; description?: string; premium?: Premium; pool?: boolean }
// Fitted = the draft in the user's page; Polished = the same component after the polish step
type Mod = { default: ComponentType; Fitted?: ComponentType<any>; Polished?: ComponentType<any>; meta?: Meta }
type Tile = Mod & { slug: string }
// job: what the slot is for ("a reminder card"); sample: the content it shows (a string or an object). Every
// candidate's Fitted() gets { sample, job } as props, so a draft shows this content, not its library's demo.
type SlotProps = { part: string; className?: string; style?: React.CSSProperties; job?: string; sample?: unknown }
// A scene is the user's page: blocks (<Section id>) in a column, each holding its heading, copy and slots. The picker
// reorders blocks (Rearrange) without touching the scene's code: it sets each block's CSS order.
type SectionProps = { id: string; children?: ReactNode; style?: React.CSSProperties; className?: string }
type SceneMod = { default: ComponentType<{ Slot: ComponentType<SlotProps>; Section: ComponentType<SectionProps> }>; meta?: { name?: string } }
const partOf = (t: { meta?: Meta }) => t.meta?.part ?? 'Candidates'
// "No component": any section can be left without one. It's an option like the others, always last in the list.
const NONE = (n: string) => 'none~' + n, isNone = (slug?: string) => !!slug && slug.startsWith('none~')
// filled by loadData, in place, so everything that holds them sees new options and pages
const list: Tile[] = [], parts: string[] = [], scenes: ({ name: string } & SceneMod)[] = []
let NEEDS: Record<string, string[]> = {}, MOTION: Record<string, string> = {}, REFS: { site: string; param: string; code: string }[] = []
let README = false, PAGE_ITEMS: { value: string; label: ReactNode }[] = []
function loadData(d: any) {
  // the site's own current section (review mode) comes first, then the agent's ranking
  const ls: Tile[] = Object.entries(d.tiles as Record<string, Mod>).map(([p, m]) => ({ slug: p.slice(8, -4), ...m } as Tile)).sort((x, y) => Number(!!y.meta?.current) - Number(!!x.meta?.current) || (x.meta?.rank ?? 99) - (y.meta?.rank ?? 99) || x.slug.localeCompare(y.slug))
  list.splice(0, list.length, ...ls); parts.splice(0, parts.length, ...new Set(ls.map(partOf)))
  for (const n of parts) list.push({ slug: NONE(n), default: () => null, Fitted: () => null, meta: { part: n, name: 'No component', rank: 1e6, why: 'Leave this section without one.' } } as Tile)
  // pages, home first: a scene's meta.order (lower first; pages the agent adds get one), then its name
  scenes.splice(0, scenes.length, ...Object.entries(d.scenes as Record<string, SceneMod>).map(([p, m]) => ({ name: p.slice(9, -4), ...m }))
    .sort((a, b) => ((a.meta as any)?.order ?? 0) - ((b.meta as any)?.order ?? 0) || a.name.localeCompare(b.name)))
  NEEDS = d.needs ?? {}; MOTION = d.motion ?? {}; REFS = (Object.values(d.refs ?? {})[0] as any)?.default ?? []
  // a README is one page: + Page makes a linked doc instead (scene meta kind: 'readme')
  README = scenes.some((x) => (x.meta as any)?.kind === 'readme')
  // Segment items rebuilt only when the pages change: a new array on every render makes RubberSegment re-measure in a loop
  PAGE_ITEMS = scenes.map((x) => ({ value: x.name, label: <span style={{ display: 'inline-block', maxWidth: 92, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', verticalAlign: 'bottom' }} title={(x.meta as any)?.name ?? x.name}>{(x.meta as any)?.name ?? x.name}</span> }))
}
loadData(DATA0)
let DATA_V = 0
const dataSubs = new Set<() => void>()
/** re-render when Magpie adds options or pages (the data module hot-swapped) */
const useDataV = () => { const [, f] = useState(0); useEffect(() => { const s = () => f((x) => x + 1); dataSubs.add(s); return () => { dataSubs.delete(s) } }, []); return DATA_V }
if (import.meta.hot) import.meta.hot.accept('./magpie-data', (m) => { if (!m) return; loadData(m); DATA_V++; for (const s of dataSubs) s() })
const inPart = (n: string) => list.filter((t) => partOf(t) === n)
// The sidebar's own components (installed by init); the picker falls back to a plain list without them
const pick1 = (g: Record<string, any>) => Object.values(g)[0] as any
const BM = pick1(import.meta.glob('./magpie/branched-menu.tsx', { eager: true })) ?? pick1(import.meta.glob('./components/BranchedMenu.tsx', { eager: true }))
const STACK = pick1(import.meta.glob('./components/Stack.tsx', { eager: true }))
// pages, home first: a scene's meta.order (lower first; pages the agent adds get one), then its name
const gpuOnly = (slug: string) => (NEEDS[slug] || []).includes('webgpu')
// "gpu" in navigator is not enough: many browsers expose the API but return no adapter, which renders black
const webGPU: Promise<boolean> = typeof navigator !== 'undefined' && 'gpu' in navigator ? (navigator as any).gpu.requestAdapter().then((a: unknown) => !!a).catch(() => false) : Promise.resolve(false)
const q = new URLSearchParams(location.search)

// ---------- look ----------

// Liquid glass: a light tint the effect shows through, strong blur and colour lift, a bright top hairline and a soft inner sheen.
// A little dark in the mix keeps white text readable over bright effects.
const liquid: React.CSSProperties = {
  background: 'linear-gradient(180deg, rgba(255,255,255,.16), rgba(255,255,255,.05) 55%, rgba(255,255,255,.08)), rgba(22,22,28,.28)',
  backdropFilter: 'blur(22px) saturate(1.9) brightness(1.08)', WebkitBackdropFilter: 'blur(22px) saturate(1.9) brightness(1.08)',
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 0 0 1px rgba(255,255,255,.12), inset 0 -10px 20px rgba(255,255,255,.03), 0 10px 32px rgba(0,0,0,.35)',
  textShadow: '0 1px 2px rgba(0,0,0,.35)',
}
// Controls that float over the user's page (section pills, tooltips, the adjust bar): denser than the sidebar's glass
// and never brightened, so they read over the darkest and the lightest backgrounds alike.
const liquidOver: React.CSSProperties = {
  ...liquid,
  background: 'linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,.03) 55%, rgba(255,255,255,.05)), rgba(14,15,19,.66)',
  backdropFilter: 'blur(22px) saturate(1.6)', WebkitBackdropFilter: 'blur(22px) saturate(1.6)',
}
const glass: React.CSSProperties = { ...liquidOver, zIndex: 10, display: 'flex', alignItems: 'center', gap: 4, padding: 5, borderRadius: 999, font: '13px/1 system-ui, sans-serif', color: '#fff', userSelect: 'none' }
const btn = (on = false): React.CSSProperties => ({ height: 30, padding: '0 12px', borderRadius: 999, border: 0, background: on ? 'rgba(255,255,255,.16)' : 'transparent', color: on ? '#fff' : 'rgba(255,255,255,.62)', font: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 6 })
const sep = <span style={{ width: 1, height: 18, background: 'rgba(255,255,255,.12)', margin: '0 4px' }} />
// "Get it" links carry Magpie's referral code for sellers that have one (preview.mjs writes premium-refs.json)
const buyHref = (url: string) => { const r = REFS.find((x) => url.startsWith(x.site)); if (!r || new RegExp(`[?&]${r.param}=`).test(url)) return url; return url + (url.includes('?') ? '&' : '?') + r.param + '=' + encodeURIComponent(r.code) }
const isAffiliate = (url: string) => REFS.some((x) => url.startsWith(x.site))
// The offer for a paid option: one glass line (who sells it, the price, Get it) that folds down to a small Premium tag
// and opens again from it, so the demo behind it stays in view. The details are in the tooltip.
const offerGlass: React.CSSProperties = {
  ...liquid, // the sidebar's glass, with a little more body so the text holds over any background
  background: 'linear-gradient(180deg, rgba(255,255,255,.16), rgba(255,255,255,.05) 55%, rgba(255,255,255,.08)), rgba(20,20,26,.46)',
  textShadow: '0 1px 2px rgba(0,0,0,.55)',
}
function PremiumOffer({ m, style }: { m: Meta; style?: React.CSSProperties }) {
  const p = m.premium!, href = buyHref(p.url), [open, setOpen] = useState(true)
  const seller = p.source ?? m.library ?? 'the seller', price = (p.price ?? '').replace(/,\s*one-time$/i, '')
  const about = <>{m.name} from {seller}{p.price ? `, ${p.price}` : ''}.<br />{p.customize ? "The seller's demo, set to your colours." : p.embed ? "The seller's live demo." : "The seller's demo, as sold."} Fully fitted to your site once you have a licence.{isAffiliate(p.url) ? ' Affiliate link.' : ''}</>
  const tag = <span style={{ ...chip, fontSize: 9, padding: '3px 8px', textShadow: 'none' }}>Premium</span>
  if (!open) return (
    <button data-magpie-ui onClick={() => setOpen(true)} aria-label={`Show the ${m.name} offer`} title={`${m.name} from ${seller}: show the offer`}
      style={{ ...offerGlass, ...style, display: 'flex', alignItems: 'center', gap: 6, padding: '6px 9px 6px 8px', borderRadius: 999, border: 0, cursor: 'pointer' }}>
      {tag}<ChevronDown size={12} color="#f3cf7f" />
    </button>
  )
  return (
    <div data-magpie-ui className="dark" style={{ ...offerGlass, ...style, display: 'flex', alignItems: 'center', gap: 12, padding: '6px 6px 6px 12px', borderRadius: 999, color: '#fff', font: '12px/1 system-ui', whiteSpace: 'nowrap', ['--card' as string]: '#16171c', ['--muted' as string]: '#1d1e24', ['--foreground' as string]: '#fff' }}>
      <Tip text={about}><span style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'help' }}>{tag}<span style={{ fontWeight: 600 }}>{seller}</span>{price && <span style={{ opacity: 0.78 }}>{price}</span>}</span></Tip>
      {/* Cult UI's HaloCardButton (gold rim), sized down from its min-h-11 px-6 */}
      <span className="[&_button]:min-h-7! [&_button]:px-3.5! [&_button]:py-0.5! [&_button]:text-[12px]!" style={{ textShadow: 'none' }}>
        <HaloCardButton variant="primary" onClick={() => window.open(href, '_blank', 'noopener')}>Get it ↗</HaloCardButton>
      </span>
      <button onClick={() => setOpen(false)} aria-label="Fold the offer" title="Fold" style={{ ...btn(), width: 24, height: 24, padding: 0, justifyContent: 'center', opacity: 0.7 }}><Minus size={13} /></button>
    </div>
  )
}
// A section's pill row, drawn above the page: a small section (a headline) would clip it. It sits inside the section's
// bottom edge when there is room, otherwise just below the section.
function SlotBar({ target, on, onHover, children }: { target: React.RefObject<HTMLElement | null>; on: boolean; onHover: (v: boolean) => void; children: ReactNode }) {
  const r = useRectOf(target), bar = useRef<HTMLDivElement>(null), [size, setSize] = useState({ w: 0, h: 44 })
  useEffect(() => { const el = bar.current; if (!el) return; const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight })); ro.observe(el); return () => ro.disconnect() }, [!!r])
  if (!r) return null
  const inside = r.height >= size.h * 3 && r.width >= size.w + 24
  const top = inside ? r.bottom - 10 - size.h : r.bottom + 8, left = Math.min(Math.max(r.left + r.width / 2, size.w / 2 + 8), innerWidth - size.w / 2 - 8)
  return createPortal(
    <div ref={bar} data-magpie-ui onMouseEnter={() => onHover(true)} onMouseLeave={() => onHover(false)}
      style={{ position: 'fixed', left, top, transform: 'translateX(-50%)', zIndex: 40, display: 'flex', alignItems: 'center', gap: 8, opacity: on ? 1 : 0, pointerEvents: on ? 'auto' : 'none', transition: 'opacity 160ms', whiteSpace: 'nowrap', font: '12px/1 system-ui', color: '#fff' }}>
      {children}
    </div>, document.body)
}
// In the page the offer floats above the scene (its headline and fades), pinned to the section's top-right corner.
function SlotOffer({ target, m, slug }: { target: React.RefObject<HTMLElement | null>; m: Meta; slug: string }) {
  const r = useRectOf(target); if (!r || r.bottom < 80 || r.top > innerHeight - 80) return null
  return createPortal(<div style={{ position: 'fixed', right: innerWidth - r.right + 12, top: Math.max(r.top + 12, 12), zIndex: 50 }}><PremiumOffer key={slug} m={m} /></div>, document.body)
}
const chip: React.CSSProperties = { display: 'inline-block', padding: '3px 8px', borderRadius: 999, background: 'linear-gradient(135deg,#f5d77a,#e8a94a)', color: '#2a1c05', fontSize: 11, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase' }

// One colour per kind of action, solid when it is on: use = green, lock = lilac, refresh = cyan, polish and writing = white.
const TONES = {
  use: { rgb: '74,222,128', solid: '#4ade80', ink: '#03210f', text: '#a7f3c0' },
  lock: { rgb: '198,168,255', solid: '#c6a8ff', ink: '#1d1233', text: '#ddd0ff' },
  refresh: { rgb: '158,231,255', solid: '#9ee7ff', ink: '#06222c', text: '#c4f1ff' },
  polish: { rgb: '255,255,255', solid: '#f4f4f5', ink: '#0a0a0b', text: 'rgba(255,255,255,.88)' },
  plain: { rgb: '255,255,255', solid: '#ffffff', ink: '#000000', text: 'rgba(255,255,255,.82)' },
}
type Tone = keyof typeof TONES
function Btn({ tone, on = false, ghost = false, small = false, full = false, icon, children, onClick, disabled, label }: { tone: Tone; on?: boolean; ghost?: boolean; small?: boolean; full?: boolean; icon?: ReactNode; children?: ReactNode; onClick?: () => void; disabled?: boolean; label?: string }) {
  const c = TONES[tone]
  return (
    <button onClick={onClick} disabled={disabled} aria-label={label} aria-pressed={on} className="transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[.97]"
      style={{ height: small ? 30 : 36, padding: small ? '0 10px' : '0 12px', flex: full ? 1 : undefined, width: full ? '100%' : undefined, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, border: 0, borderRadius: 12, cursor: disabled ? 'default' : 'pointer', font: (small ? '600 12px' : '600 12.5px') + '/1 system-ui, sans-serif', whiteSpace: 'nowrap', opacity: disabled ? 0.45 : 1,
        background: on ? c.solid : ghost ? 'transparent' : `rgba(${c.rgb},.13)`, color: on ? c.ink : c.text, textShadow: on ? 'none' : undefined,
        boxShadow: on ? `0 0 0 1px rgba(${c.rgb},.7), 0 6px 18px rgba(${c.rgb},.25)` : `inset 0 0 0 1px rgba(${c.rgb},${ghost ? 0.2 : 0.16})` }}>
      {icon}{children}
    </button>
  )
}
const TAGS = { current: ['Yours', 'rgba(255,255,255,.12)', '#f4f4f5'], premium: ['Premium', 'rgba(240,196,106,.18)', '#f3cf7f'], webgpu: ['WebGPU', 'rgba(255,157,77,.16)', '#ffb37a'], hover: ['Hover', 'rgba(158,231,255,.14)', '#bdefff'], new: ['New', 'rgba(74,222,128,.16)', '#a7f3c0'], asIs: ['Other use', 'rgba(198,168,255,.14)', '#ddd0ff'] } as const
// options the user hasn't looked at yet get a New tag (kept in the browser); the first visit counts everything as seen
const SEEN_KEY = 'magpie:seen'
const SEEN = new Set<string>((() => { try { const v = localStorage.getItem(SEEN_KEY); if (v) return JSON.parse(v); const all = list.map((t) => t.slug); localStorage.setItem(SEEN_KEY, JSON.stringify(all)); return all } catch { return [] } })())
const markSeen = (slug: string) => { if (SEEN.has(slug)) return; SEEN.add(slug); try { localStorage.setItem(SEEN_KEY, JSON.stringify([...SEEN])) } catch {} }
const Tag = ({ kind }: { kind: keyof typeof TAGS }) => (
  <span title={kind === 'hover' ? 'Moves when the pointer is over it' : kind === 'current' ? 'What your site has now' : kind === 'asIs' ? 'Built for something else, shown for its design. Polish makes it do this section\'s job.' : undefined} style={{ padding: '2px 5px', borderRadius: 5, fontSize: 9.5, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', lineHeight: 1.2, background: TAGS[kind][1], color: TAGS[kind][2] }}>{TAGS[kind][0]}</span>
)
// which candidates only move on hover (audit finds out): fine on a website, useless in a README or a GIF
const tagsOf = (t?: Tile) => <>{t?.meta?.current && <Tag kind="current" />}{t?.meta?.premium && <Tag kind="premium" />}{t && gpuOnly(t.slug) && <Tag kind="webgpu" />}{t && MOTION[t.slug] === 'hover' && <Tag kind="hover" />}{t?.meta?.asIs && <Tag kind="asIs" />}</>

// A tooltip in a portal, so the sidebar's clipping never cuts it off.
function Tip({ text, children }: { text: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null), [r, setR] = useState<DOMRect | null>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <span ref={ref} style={{ display: 'flex', width: '100%' }} onMouseEnter={() => { timer.current = setTimeout(() => ref.current && setR(ref.current.getBoundingClientRect()), 350) }} onMouseLeave={() => { clearTimeout(timer.current); setR(null) }}>
      {children}
      {r && createPortal(<div role="tooltip" style={{ position: 'fixed', background: 'rgba(16,16,21,.94)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12), 0 12px 32px rgba(0,0,0,.5)', left: r.left, width: r.width, bottom: innerHeight - r.top + 8, zIndex: 100, padding: '9px 11px', borderRadius: 12, color: '#fff', font: '12px/1.45 system-ui', pointerEvents: 'none' }}>{text}</div>, document.body)}
    </span>
  )
}

// The agent's progress on a section: determinate when it reports "n of total", a sliding bar otherwise.
const KIND_LABEL: Record<string, string> = { refresh: 'Finding new options', refill: 'Finding more options in the background', polish: 'Polishing', fit: 'Fitting more options to your page' }
const toneOf = (kind: string) => (kind === 'polish' ? TONES.polish : TONES.refresh)
function Progress({ kind, step, done, total, name }: { kind: string; step?: string; done?: number | null; total?: number | null; name?: string }) {
  const c = toneOf(kind), pct = total ? Math.min(100, Math.round((((done ?? 0) + 0.5) / total) * 100)) : null
  return (
    <div style={{ marginTop: 10, padding: '10px 11px 11px', borderRadius: 12, background: `rgba(${c.rgb},.08)`, boxShadow: `inset 0 0 0 1px rgba(${c.rgb},.16)` }}>
      <style>{'@keyframes magpie-slide { from { transform: translateX(-110%) } to { transform: translateX(340%) } }'}</style>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, fontSize: 12.5, fontWeight: 600, color: c.text }}>
        {kind === 'polish' ? <Sparkles size={12} /> : <RefreshCw size={12} />}<span>{KIND_LABEL[kind] ?? 'Working'}{name ? ' ' + name : ''}</span>
        {pct !== null && <span style={{ marginLeft: 'auto', opacity: 0.7, fontVariantNumeric: 'tabular-nums' }}>{pct}%</span>}
      </div>
      <div style={{ fontSize: 12, opacity: 0.65, marginTop: 3 }}>{step || 'Waiting for your agent to start'}</div>
      <div style={{ position: 'relative', height: 4, marginTop: 8, borderRadius: 4, overflow: 'hidden', background: 'rgba(255,255,255,.08)' }}>
        {pct !== null
          ? <div style={{ width: pct + '%', height: '100%', borderRadius: 4, background: c.solid, transition: 'width 500ms cubic-bezier(.23,1,.32,1)' }} />
          : <div style={{ position: 'absolute', inset: 0, width: '30%', borderRadius: 4, background: c.solid, animation: 'magpie-slide 1.4s cubic-bezier(.4,0,.2,1) infinite' }} />}
      </div>
    </div>
  )
}

// Polishes lined up across sections, as a stack of cards: the one being worked on in front with its progress,
// the queued ones behind it in order. Falls back to a plain list without the Stack component.
type QKind = Req['kind'] | 'fit'
type QItem = { slug: string; kind: QKind; part: string; name: string; doing: string; step?: string; done?: number | null; total?: number | null; running: boolean }
// what each kind of request looks like in the queue: icon, colour, the word for doing it
const QKIND: Record<QKind, { icon: ComponentType<{ size?: number; color?: string }>; tone: keyof typeof TONES; doing: string }> = {
  polish: { icon: Sparkles, tone: 'polish', doing: 'Polishing' }, section: { icon: Plus, tone: 'lock', doing: 'Adding a section' }, page: { icon: Plus, tone: 'lock', doing: 'Making a page' },
  refresh: { icon: RefreshCw, tone: 'refresh', doing: 'Finding options' }, refill: { icon: RefreshCw, tone: 'refresh', doing: 'Topping up options' }, copy: { icon: PenLine, tone: 'polish', doing: 'Rewriting text' },
  chat: { icon: MessageCircle, tone: 'polish', doing: 'Answering' },
  fit: { icon: Sparkles, tone: 'refresh', doing: 'Fitting options' },
}
// Everything your agent is doing or has queued: polishes, new sections and pages, refreshes, rewrites
function AgentQueue({ items, who = 'Your agent' }: { items: QItem[]; who?: string }) {
  if (!items.length) return null
  const card = (q: QItem, k: number) => {
    const pct = q.running && q.total ? Math.min(100, Math.round((((q.done ?? 0) + 0.5) / q.total) * 100)) : null
    return (
      <div key={q.slug} style={{ height: '100%', padding: '10px 12px', boxSizing: 'border-box', background: 'linear-gradient(180deg, #23202b, #17161c)', boxShadow: `inset 0 0 0 1px rgba(${TONES[QKIND[q.kind].tone].rgb},${q.running ? 0.35 : 0.14})`, color: '#fff', font: '12px/1.35 system-ui', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {(() => { const I = QKIND[q.kind].icon; return <I size={12} color={TONES[QKIND[q.kind].tone].solid} /> })()}
          <b style={{ fontSize: 13, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{q.name}</b>
          <span style={{ marginLeft: 'auto', flex: 'none', opacity: 0.55, fontSize: 11 }}>{q.running ? q.doing + ' now' : k === 1 ? 'Up next' : 'Queued ' + k}</span>
        </div>
        <div style={{ opacity: 0.6, marginTop: 2 }}>{q.part}{q.running && q.step ? ' · ' + q.step : ''}</div>
        <div style={{ position: 'relative', height: 3, marginTop: 6, borderRadius: 3, overflow: 'hidden', background: 'rgba(255,255,255,.08)' }}>
          {q.running && (pct !== null
            ? <div style={{ width: pct + '%', height: '100%', background: TONES[QKIND[q.kind].tone].solid, transition: 'width 500ms' }} />
            : <div style={{ position: 'absolute', inset: 0, width: '30%', background: TONES[QKIND[q.kind].tone].solid, animation: 'magpie-slide 1.4s cubic-bezier(.4,0,.2,1) infinite' }} />)}
        </div>
      </div>
    )
  }
  return (
    <div style={{ margin: '10px 12px 0' }}>
      <style>{'@keyframes magpie-slide { from { transform: translateX(-110%) } to { transform: translateX(340%) } }'}</style>
      <div style={{ fontSize: 10.5, fontWeight: 650, letterSpacing: '.08em', textTransform: 'uppercase', opacity: 0.5, marginBottom: 6 }}>{who} · {items.length} {items.length === 1 ? 'job' : 'jobs'}</div>
      {STACK
        // deck: the cards behind peek out above the front one (spread x 32 px each), so leave that room on top
        ? <div style={{ paddingTop: Math.min(items.length - 1, 2) * 26 }}><div style={{ height: 74 }}><STACK.default cards={items.map(card)} layout="deck" visible={3} spread={0.8} depth={0.25} radius={12} frame={0} sendToBackOnClick={false} autoplay={false} /></div></div>
        : <div style={{ display: 'grid', gap: 6 }}>{items.map((q, k) => <div key={q.slug} style={{ height: 66, borderRadius: 12, overflow: 'hidden' }}>{card(q, k)}</div>)}</div>}
    </div>
  )
}

// ---------- candidates ----------

// Plays a recorded film: H.264 first, VP8 as a backup.
function Film({ slug, fit = 'contain', onMissing }: { slug: string; fit?: 'contain' | 'cover'; onMissing?: () => void }) {
  return (
    <video key={slug} autoPlay loop muted playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: fit }}>
      <source src={'/films/' + slug + '.mp4'} type="video/mp4" />
      <source src={'/films/' + slug + '.webm'} type="video/webm" onError={onMissing} />
    </video>
  )
}

// Steps to switch WebGPU on, for the browser and system the user is on.
function webGPUSteps(): { browser: string; steps: (string | { copy: string })[] } {
  const ua = navigator.userAgent, linux = ua.includes('Linux') && !ua.includes('Android'), mac = ua.includes('Mac OS X')
  if (ua.includes('Firefox/')) return { browser: 'Firefox', steps: ['Open this address in a new tab:', { copy: 'about:config' }, 'Accept the warning, search dom.webgpu.enabled and set it to true.', ...(linux ? ['Also set gfx.webgpu.ignore-blocklist to true.'] : []), 'Restart Firefox, then refresh this page.'] }
  if (ua.includes('Safari/') && !ua.includes('Chrome') && !ua.includes('Chromium')) return { browser: 'Safari', steps: ['Update to Safari 26 or newer, where WebGPU is on by default.', 'On older Safari: Safari > Settings > Advanced > Show features for web developers, then Develop > Feature Flags > WebGPU.', 'Restart Safari, then refresh this page.'] }
  const steps: (string | { copy: string })[] = ['Open this address in a new tab:', { copy: 'chrome://flags/#enable-unsafe-webgpu' }, 'Set "Unsafe WebGPU Support" to Enabled.']
  if (linux) steps.push('Then open this one and set "Vulkan" to Enabled (Linux runs WebGPU through Vulkan):', { copy: 'chrome://flags/#enable-vulkan' }, 'Careful: on some Linux setups (NVIDIA on Wayland especially) Vulkan turns the whole browser window blank or see-through. If that happens, close the browser and start it once from a terminal with --disable-features=Vulkan, then set the Vulkan flag back to Default.')
  steps.push('Click Relaunch, then refresh this page.', 'To check: open chrome://gpu and look for "WebGPU: Hardware accelerated". If it says disabled, also make sure "Use graphics acceleration" is on in the browser settings.')
  return { browser: linux ? 'Chrome-based browsers on Linux' : mac ? 'Chrome-based browsers on Mac' : 'Chrome-based browsers', steps }
}

function WebGPUHelp({ name, slug }: { name: string; slug: string }) {
  const { browser, steps } = webGPUSteps()
  const [copied, setCopied] = useState(''), [film, setFilm] = useState(true), [open, setOpen] = useState(false)
  const showSteps = open || !film
  useEffect(() => { const f = (e: MessageEvent) => { if (e.data === 'magpie:webgpu-steps') setOpen(true) }; addEventListener('message', f); return () => removeEventListener('message', f) }, [])
  return (
    <div id="tile" style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', background: '#0a0a0b', color: '#fff', font: '14px/1.5 system-ui' }}>
      {film && <Film slug={slug} fit="cover" onMissing={() => setFilm(false)} />}
      {showSteps && <div style={{ ...liquid, position: 'relative', maxWidth: 540, padding: '26px 28px', borderRadius: 22 }}>
        {film && <button onClick={() => setOpen(false)} aria-label="Close" style={{ position: 'absolute', right: 14, top: 12, border: 0, background: 'none', color: '#fff', opacity: 0.6, fontSize: 18, cursor: 'pointer' }}>×</button>}
        <div style={{ fontSize: 20, fontWeight: 650 }}>Switch on WebGPU to run {name} live</div>
        <div style={{ opacity: 0.6, marginTop: 6 }}>It draws with WebGPU, which this browser has switched off. Steps for {browser}:</div>
        <ol style={{ margin: '14px 0 0', paddingLeft: 20, display: 'grid', gap: 8 }}>
          {steps.map((x, i) => typeof x === 'string'
            ? <li key={i} style={{ opacity: 0.85 }}>{x}</li>
            : <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: -20 }}>
                <code style={{ flex: 1, padding: '7px 10px', borderRadius: 10, background: 'rgba(255,255,255,.08)', fontSize: 13 }}>{x.copy}</code>
                <button onClick={() => { navigator.clipboard.writeText(x.copy); setCopied(x.copy) }} style={{ height: 32, padding: '0 12px', borderRadius: 999, border: 0, background: copied === x.copy ? '#fff' : 'rgba(255,255,255,.14)', color: copied === x.copy ? '#000' : '#fff', font: 'inherit', cursor: 'pointer' }}>{copied === x.copy ? 'Copied' : 'Copy'}</button>
              </div>)}
        </ol>
        <div style={{ opacity: 0.45, marginTop: 16, fontSize: 12.5 }}>Your visitors would need the same, and Firefox, older Safari and most Linux browsers have it off. Use it live only with a fallback. Recordings and GIFs of it work everywhere.</div>
      </div>}
    </div>
  )
}

// A candidate inside a scene slot: the fitted version, a live premium preview, or a film when the browser can't run it
function GpuOr({ slug, C, fill }: { slug: string; C: ComponentType<any>; fill: { sample?: unknown; job?: string } }) {
  const [ok, setOk] = useState<boolean | null>(null)
  useEffect(() => { webGPU.then(setOk) }, [])
  return ok === null ? null : ok ? <C {...fill} /> : <Film slug={slug} fit="cover" />
}
function InSlot({ slug, draft, sample, job }: { slug: string; draft?: boolean; sample?: unknown; job?: string }) {
  const t = list.find((x) => x.slug === slug); if (!t) return null
  const p = t.meta?.premium
  if (p) return p.preview && p.embed ? <iframe src={p.preview} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} /> : <Film slug={slug} fit="cover" />
  const C = (!draft && t.Polished) || t.Fitted || t.default
  const fill = { sample, job }
  return gpuOnly(slug) ? <GpuOr slug={slug} C={C} fill={fill} /> : <C {...fill} />
}

// ---------- the user's page (scene) ----------

// x, y: offset in % of the section; s: uniform scale; dw, dh: how much wider/taller the layout box is (the component
// reflows into it, nothing is stretched; only components inside a FitBox can use it)
type Adj = { x: number; y: number; s: number; dw?: number; dh?: number }
const NO_ADJ: Adj = { x: 0, y: 0, s: 1, dw: 1, dh: 1 }
type SceneState = { sel: Record<string, string>; focus: string; adjust: Record<string, Adj>; chrome: boolean; locks: string[]; picks: Record<string, string>; drafts: string[]; marks: Record<string, Mark[]>; showMarks?: boolean; order?: string[]; rearrange?: boolean; copy?: Record<string, string>; writing?: string[]; fresh?: string[] }
const SceneCtx = createContext<SceneState>({ sel: {}, focus: '', adjust: {}, chrome: true, locks: [], picks: {}, drafts: [], marks: {} })
const post = (m: object) => parent.postMessage(m, '*')
const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
type Grip = 'move' | 'l' | 'r' | 't' | 'b' | 'tl' | 'tr' | 'bl' | 'br'
const GRIP_CURSOR: Record<Grip, string> = { move: 'grabbing', l: 'ew-resize', r: 'ew-resize', t: 'ns-resize', b: 'ns-resize', tl: 'nwse-resize', br: 'nwse-resize', tr: 'nesw-resize', bl: 'nesw-resize' }
// ---------- marking up ----------
// Marks the user draws on a section for the agent: points in % of the section, so they hold at any size
type Mark = { id: string; kind: 'pen' | 'circle' | 'arrow' | 'note'; pts: [number, number][]; text?: string }
const INK = '#ff5d73'
const seedOf = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 100000 + 1
const gen = rough.generator()
const strokePath = (pts: number[][]) => {
  const o = getStroke(pts, { size: 5, thinning: 0.55, smoothing: 0.6, streamline: 0.5 }); if (!o.length) return ''
  return o.reduce((d, [x0, y0], i, a) => { const [x1, y1] = a[(i + 1) % a.length]; d.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2); return d }, ['M', ...o[0], 'Q'] as (string | number)[]).join(' ') + ' Z'
}
function MarkLayer({ marks, draft, onNote, onMove }: { marks: Mark[]; draft?: Mark | null; onNote?: (id: string, text: string) => void; onMove?: (id: string, pt: [number, number]) => void }) {
  // notes move by dragging their numbered pin (while marking up); the drop is saved
  const [moving, setMoving] = useState<{ id: string; pt: [number, number]; dropped?: boolean } | null>(null)
  useEffect(() => {
    if (!moving?.dropped) return
    const m = marks.find((x) => x.id === moving.id), t = setTimeout(() => setMoving(null), 1500)
    if (!m || (Math.abs(m.pts[0][0] - moving.pt[0]) < 0.01 && Math.abs(m.pts[0][1] - moving.pt[1]) < 0.01)) setMoving(null)
    return () => clearTimeout(t)
  }, [marks, moving])
  const pinDrag = (m: Mark) => (e: React.PointerEvent) => {
    if (!onMove || !ref.current) return; e.preventDefault(); e.stopPropagation()
    const box = ref.current.getBoundingClientRect(), at = (ev: PointerEvent | React.PointerEvent): [number, number] => [Math.min(100, Math.max(0, ((ev.clientX - box.left) / box.width) * 100)), Math.min(100, Math.max(0, ((ev.clientY - box.top) / box.height) * 100))]
    let last = at(e); setMoving({ id: m.id, pt: last })
    const mv = (ev: PointerEvent) => { last = at(ev); setMoving({ id: m.id, pt: last }) }
    // keep showing the drop point until the saved marks come back with it, or the note jumps to its old spot for a frame
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); setMoving({ id: m.id, pt: last, dropped: true }); onMove(m.id, last) }
    addEventListener('pointermove', mv); addEventListener('pointerup', up)
  }
  const ref = useRef<SVGSVGElement>(null), [sz, setSz] = useState({ w: 0, h: 0 })
  useEffect(() => { const el = ref.current; if (!el) return; const ro = new ResizeObserver(([e]) => setSz({ w: e.contentRect.width, h: e.contentRect.height })); ro.observe(el); return () => ro.disconnect() }, [])
  const px = (p: [number, number]) => [(p[0] / 100) * sz.w, (p[1] / 100) * sz.h] as [number, number]
  const all = draft ? [...marks, draft] : marks
  const shape = (m: Mark) => {
    if (m.kind === 'pen') return <path key={m.id} d={strokePath(m.pts.map(px))} fill={INK} />
    const [a, b] = [px(m.pts[0]), px(m.pts[m.pts.length - 1])], opts = { stroke: INK, strokeWidth: 2.4, roughness: 1.4, seed: seedOf(m.id) }
    const paths = m.kind === 'circle'
      ? gen.toPaths(gen.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) || 2, Math.abs(b[1] - a[1]) || 2, opts))
      : m.kind === 'arrow' ? (() => { const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 16; return [gen.line(a[0], a[1], b[0], b[1], opts), gen.line(b[0], b[1], b[0] - L * Math.cos(ang - 0.45), b[1] - L * Math.sin(ang - 0.45), opts), gen.line(b[0], b[1], b[0] - L * Math.cos(ang + 0.45), b[1] - L * Math.sin(ang + 0.45), opts)].flatMap((d) => gen.toPaths(d)) })() : []
    return <g key={m.id}>{paths.map((p, i) => <path key={i} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill="none" strokeLinecap="round" />)}</g>
  }
  const notes = all.filter((m) => m.kind === 'note')
  return (
    <div data-magpie-ui style={{ position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none' }}>
      <svg ref={ref} width="100%" height="100%" style={{ position: 'absolute', inset: 0, overflow: 'visible', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.5))' }}>{all.filter((m) => m.kind !== 'note').map(shape)}</svg>
      {notes.map((m, k) => (
        <div key={m.id} style={{ position: 'absolute', left: (moving?.id === m.id ? moving.pt[0] : m.pts[0][0]) + '%', top: (moving?.id === m.id ? moving.pt[1] : m.pts[0][1]) + '%', transform: 'translate(-12px, -12px)', display: 'flex', alignItems: 'flex-start', gap: 6, pointerEvents: onNote ? 'auto' : 'none', zIndex: moving?.id === m.id ? 2 : 1 }}>
          <span onPointerDown={pinDrag(m)} title={onMove ? 'Drag to move this note' : undefined} style={{ width: 24, height: 24, flex: 'none', borderRadius: '50% 50% 50% 4px', background: INK, color: '#fff', display: 'grid', placeItems: 'center', font: '700 12px system-ui', boxShadow: moving?.id === m.id ? '0 6px 18px rgba(0,0,0,.55)' : '0 2px 8px rgba(0,0,0,.4)', cursor: onMove ? (moving?.id === m.id ? 'grabbing' : 'grab') : undefined, transform: moving?.id === m.id ? 'scale(1.12)' : undefined, transition: 'transform .12s, box-shadow .12s', touchAction: 'none' }}>{k + 1}</span>
          {onNote && !m.text
            ? <textarea autoFocus rows={1} placeholder="Note for your agent" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onNote(m.id, (e.target as HTMLTextAreaElement).value) } }} onBlur={(e) => onNote(m.id, e.target.value)}
                // grows down as you type, at the same width the finished note has
                onInput={(e) => { const el = e.currentTarget; el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px' }}
                style={{ width: 240, resize: 'none', overflow: 'hidden', padding: '5px 8px', borderRadius: 8, border: 0, outline: 'none', background: '#16161c', color: '#fff', font: '12.5px/1.35 system-ui', boxShadow: `0 0 0 1.5px ${INK}` }} />
            : m.text && <span style={{ width: 240, boxSizing: 'border-box', padding: '5px 8px', borderRadius: 8, background: 'rgba(16,16,22,.92)', color: '#fff', font: '12.5px/1.35 system-ui', boxShadow: `0 0 0 1px rgba(255,93,115,.6)` }}>{m.text}</span>}
        </div>
      ))}
    </div>
  )
}
type Tool = Mark['kind']
function MarkupBar({ target, tool, setTool, onUndo, onClear, onDone }: { target: React.RefObject<HTMLDivElement | null>; tool: Tool; setTool: (t: Tool) => void; onUndo: () => void; onClear: () => void; onDone: () => void }) {
  const r = useRectOf(target); if (!r) return null
  const item = (k: Tool, icon: ReactNode, label: string) => ({ icon, label, active: tool === k, onClick: () => setTool(k) })
  return createPortal(
    // the Dock shrinks to fit its container, so give it room: it sits at the bottom of this box, centred
    <div style={{ position: 'fixed', left: r.left + r.width / 2 - 260, width: 520, height: 96, top: r.top > 100 ? r.top - 90 : r.top + 4, zIndex: 60, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'auto' }}>
      <Dock theme="dark" baseItemSize={36} magnification={50} panelHeight={50} gap={6} items={[
        item('pen', <PenLine size={17} />, 'Pen'), item('circle', <CircleIcon size={17} />, 'Circle'), item('arrow', <MoveUpRight size={17} />, 'Arrow'), item('note', <StickyNote size={17} />, 'Note'),
        { separator: true }, { icon: <Undo2 size={17} />, label: 'Undo', onClick: onUndo }, { icon: <Trash2 size={17} />, label: 'Clear', onClick: onClear },
        { separator: true }, { icon: <Check size={17} color={TONES.use.solid} />, label: 'Done', onClick: onDone },
      ]} />
      </div>
    </div>, document.body)
}
// a section's place on screen, kept current while the page scrolls
function useRectOf(target: React.RefObject<HTMLElement | null>) {
  const [r, setR] = useState<DOMRect | null>(null)
  useEffect(() => {
    const upd = () => target.current && setR(target.current.getBoundingClientRect())
    upd(); addEventListener('scroll', upd, true); addEventListener('resize', upd); const iv = setInterval(upd, 500)
    return () => { removeEventListener('scroll', upd, true); removeEventListener('resize', upd); clearInterval(iv) }
  }, [])
  return r
}

// While adjusting: one small bar just above the section (inside it when there's no room above), so nothing covers
// the component being adjusted
function AdjustBar({ target, canReflow, size, width, onSize, onWidth, onCommit, onReset, onDone }: { target: React.RefObject<HTMLDivElement | null>; canReflow: boolean; size: number; width: number; onSize: (v: number) => void; onWidth: (v: number) => void; onCommit: () => void; onReset: () => void; onDone: () => void }) {
  const r = useRectOf(target); if (!r) return null
  const slider = (label: string, v: number, set: (v: number) => void, min: number, max: number) => (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ opacity: 0.7 }}>{label}</span>
      <div style={{ width: 110 }}><ElasticSlider className="w-[110px]!" value={Math.round(v * 100)} startingValue={min} maxValue={max} valuePosition="none" leftIcon={null} rightIcon={null} rangeColor={TONES.lock.solid} trackColor="rgba(255,255,255,.14)" onChange={(x) => set(x / 100)} onChangeEnd={onCommit} /></div>
      <span style={{ width: 38, marginLeft: 4, opacity: 0.6, fontVariantNumeric: 'tabular-nums' }}>{Math.round(v * 100)}%</span>
    </label>
  )
  return createPortal(
    <div style={{ ...liquidOver, position: 'fixed', left: r.left + r.width / 2, top: r.top > 56 ? r.top - 50 : r.top + 8, transform: 'translateX(-50%)', zIndex: 60, display: 'flex', alignItems: 'center', gap: 14, padding: '6px 6px 6px 14px', borderRadius: 999, font: '12px/1 system-ui', color: '#fff', whiteSpace: 'nowrap' }}>
      {slider('Size', size, onSize, 30, 800)}
      {canReflow && slider('Width', width, onWidth, 40, 300)}
      <span style={{ opacity: 0.5 }}>or drag the section and its handles</span>
      <button style={btn()} onClick={onReset} title="Or double-click the section"><RotateCcw size={13} />Reset</button>
      <button style={{ ...btn(true), background: TONES.lock.solid, color: TONES.lock.ink, textShadow: 'none' }} onClick={onDone}><Check size={13} />Done</button>
    </div>, document.body)
}

// Each slot shows its candidate, and on hover a glass pill to flip it in place
function Slot({ part, className, style, job, sample }: SlotProps) {
  const { sel, focus, adjust, chrome, locks, picks, drafts, marks, showMarks } = useContext(SceneCtx), [hover, setHover] = useState(false)
  const slug = sel[part], t = list.find((x) => x.slug === slug)
  const [editing, setEditing] = useState(false), on = chrome && (hover || focus === part || editing)
  const leaveT = useRef<ReturnType<typeof setTimeout>>(undefined)
  const holdHover = (v: boolean) => { clearTimeout(leaveT.current); if (v) setHover(true); else leaveT.current = setTimeout(() => setHover(false), 160) }
  const saved: Adj = { ...NO_ADJ, ...((slug && adjust[slug]) || {}) }
  const [live, setLive] = useState<Adj | null>(null), a = live ?? saved
  const aRef = useRef(a); aRef.current = a
  const root = useRef<HTMLDivElement>(null)
  const drag = useRef<{ grip: Grip; px: number; py: number; a: Adj; moved: boolean; cx: number; cy: number; r: DOMRect } | null>(null)
  const [gliding, setGliding] = useState(false), [grip, setGrip] = useState<Grip | null>(null)
  const commit = (v: Adj) => { setLive(v); post({ type: 'magpie:adjust', slug, adj: v }) }
  // keep the live value until the picker echoes the saved one back, so it never jumps
  useEffect(() => setLive(null), [JSON.stringify(saved)])
  useEffect(() => { if (!chrome) setEditing(false) }, [chrome])
  useEffect(() => { post({ type: 'magpie:editing', on: editing }); window.postMessage({ type: 'magpie:editing-local', on: editing || marking }, '*'); return () => { if (editing) post({ type: 'magpie:editing', on: false }) } }, [editing])
  useEffect(() => { if (!editing) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setEditing(false) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [editing])
  // Does the candidate sit in a FitBox (so the side handles can reflow it)? FitBox reports in through FitAdjust.
  const fitKey = slug + (drafts.includes(slug) ? ':draft' : ''), [fitFor, setFitFor] = useState('')
  const onFit = useMemo(() => () => setFitFor(fitKey), [fitKey]), canReflow = fitFor === fitKey
  // Scroll zooms in small, gliding steps, anywhere over the section. React's onWheel is passive and can't stop the
  // page scrolling, so listen natively.
  useEffect(() => {
    const el = root.current; if (!editing || !el) return
    let tm: ReturnType<typeof setTimeout> | undefined
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); e.stopPropagation()
      const dy = clampN(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, -120, 120)
      const cur = aRef.current, v = { ...cur, s: clampN(cur.s * Math.exp(-dy * 0.0006), 0.3, 8) }
      aRef.current = v; setGliding(true); setLive(v); clearTimeout(tm); tm = setTimeout(() => { setGliding(false); commit(v) }, 300)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { el.removeEventListener('wheel', wheel); clearTimeout(tm) }
  }, [editing, slug])
  const start = (g: Grip) => (e: React.PointerEvent) => {
    e.stopPropagation(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const r = root.current!.getBoundingClientRect()
    drag.current = { grip: g, px: e.clientX, py: e.clientY, a, moved: false, r, cx: r.left + r.width / 2 + (a.x / 100) * r.width, cy: r.top + r.height / 2 + (a.y / 100) * r.height }
    setGliding(false); setGrip(g)
  }
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return
    const dx = e.clientX - d.px, dy = e.clientY - d.py
    if (!d.moved && Math.hypot(dx, dy) < 3) return
    d.moved = true
    const { r, a: a0 } = d, g = d.grip
    let v: Adj = a0
    if (g === 'move') v = { ...a0, x: a0.x + (dx / r.width) * 100, y: a0.y + (dy / r.height) * 100 }
    // sides widen or heighten the layout box, both sides at once, so it stays centred where you put it
    else if (g === 'l' || g === 'r') v = { ...a0, dw: clampN((a0.dw ?? 1) + ((g === 'r' ? dx : -dx) * 2) / (r.width * a0.s), 0.4, 3) }
    else if (g === 't' || g === 'b') v = { ...a0, dh: clampN((a0.dh ?? 1) + ((g === 'b' ? dy : -dy) * 2) / (r.height * a0.s), 0.4, 3) }
    // corners scale evenly, by how far the pointer is from the centre compared with where it started
    else v = { ...a0, s: clampN(a0.s * (Math.hypot(e.clientX - d.cx, e.clientY - d.cy) / Math.max(8, Math.hypot(d.px - d.cx, d.py - d.cy))), 0.3, 8) }
    setLive(v)
  }
  // only a real drag saves, so the clicks of a double-click never write over the reset
  const end = () => { const d = drag.current; drag.current = null; setGrip(null); if (d?.moved) commit(aRef.current) }
  const handle = (g: Grip, pos: React.CSSProperties, w: number, h: number) => (
    <div key={g} onPointerDown={start(g)} onPointerMove={move} onPointerUp={end} onDoubleClick={(e) => e.stopPropagation()}
      style={{ position: 'absolute', ...pos, width: w, height: h, zIndex: 7, borderRadius: 6, cursor: GRIP_CURSOR[g], background: '#fff', boxShadow: '0 0 0 1.5px rgba(198,168,255,.95), 0 2px 8px rgba(0,0,0,.45)', touchAction: 'none' }} />
  )
  // marking up: draw on the section; saved per candidate and sent with the next polish
  const [marking, setMarking] = useState(false), [tool, setTool] = useState<Tool>('circle'), [draftMark, setDraftMark] = useState<Mark | null>(null)
  const sceneMarks = (slug && marks[slug]) || []
  const saveMarks = (ms: Mark[]) => post({ type: 'magpie:marks', slug, marks: ms })
  useEffect(() => { if (marking) setEditing(false) }, [marking])
  useEffect(() => { if (editing) setMarking(false) }, [editing])
  useEffect(() => { post({ type: 'magpie:editing', on: marking }); window.postMessage({ type: 'magpie:editing-local', on: editing || marking }, '*') }, [marking])
  const pct = (e: React.PointerEvent): [number, number] => { const r = root.current?.getBoundingClientRect() ?? new DOMRect(0, 0, 1, 1); return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100] }
  const markDown = (e: React.PointerEvent) => {
    const p = pct(e), id = Date.now().toString(36)
    if (tool === 'note') { saveMarks([...sceneMarks, { id, kind: 'note', pts: [p] }]); return }
    (e.target as HTMLElement).setPointerCapture(e.pointerId); setDraftMark({ id, kind: tool, pts: [p] })
  }
  const markMove = (e: React.PointerEvent) => { if (!draftMark) return; const p = pct(e); setDraftMark((d) => d && { ...d, pts: d.kind === 'pen' ? [...d.pts, p] : [d.pts[0], p] }) }
  const markUp = () => { if (draftMark && draftMark.pts.length > 1) saveMarks([...sceneMarks, draftMark]); setDraftMark(null) }
  const dwell = useRef<ReturnType<typeof setTimeout>>(undefined)
  const used = picks[part] === slug, locked = !!slug && locks.includes(slug)
  return (
    // data-magpie-slot is ours alone: shadcn-style components put their own data-slot on their elements
    <div ref={root} data-slot={part} data-magpie-slot={part} data-magpie-job={job} data-magpie-sample={sample === undefined ? undefined : typeof sample === 'string' ? sample : JSON.stringify(sample)} className={className}
      onMouseEnter={() => { holdHover(true); dwell.current = setTimeout(() => post({ type: 'magpie:hover', part }), 180) }}
      onMouseLeave={() => { holdHover(false); clearTimeout(dwell.current) }}
      // a backdrop (absolute, filling a panel) clips to it; anything else may grow past its box when the user enlarges it
      style={{ position: 'relative', overflow: style?.position === 'absolute' ? 'hidden' : 'visible', isolation: 'isolate', ...style, ...(editing ? { zIndex: 50 } : {}), boxShadow: chrome && focus === part ? '0 0 0 2px rgba(198,168,255,.85)' : undefined }}>
      <div style={{ position: 'absolute', inset: 0, transform: 'translate(' + a.x + '%, ' + a.y + '%) scale(' + a.s + ')', transformOrigin: 'center', transition: gliding ? 'transform 180ms cubic-bezier(.23,1,.32,1)' : 'none' }}>
        <FitAdjust.Provider value={{ dw: a.dw, dh: a.dh, onFit }}>
          {/* re-mounted when a new size is saved: components that measure themselves (canvas text) then lay out the
              way they will after a refresh, so what you see when you let go is what you get */}
          {slug && <InSlot key={fitKey + '@' + saved.s.toFixed(2)} slug={slug} draft={drafts.includes(slug)} sample={sample} job={job} />}
        </FitAdjust.Provider>
      </div>
      {editing && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 4, cursor: grip ? GRIP_CURSOR[grip] : 'grab', boxShadow: 'inset 0 0 0 2px rgba(198,168,255,.9)', background: 'repeating-linear-gradient(45deg, rgba(198,168,255,.04) 0 8px, transparent 8px 16px)', touchAction: 'none' }}
          onPointerDown={start('move')} onPointerMove={move} onPointerUp={end}
          onDoubleClick={() => { drag.current = null; commit(NO_ADJ) }}>
        </div>
      )}
      {editing && <AdjustBar target={root} canReflow={canReflow} size={a.s} width={a.dw ?? 1}
        onSize={(v) => setLive({ ...aRef.current, s: v })} onWidth={(v) => setLive({ ...aRef.current, dw: v })} onCommit={() => commit(aRef.current)}
        onReset={() => { drag.current = null; commit(NO_ADJ) }} onDone={() => setEditing(false)} />}
      {/* marks: always shown while the picker's chrome is on; drawn on while marking */}
      {(chrome || marking || showMarks) && sceneMarks.length + (draftMark ? 1 : 0) > 0 && <MarkLayer marks={sceneMarks} draft={draftMark} onNote={marking ? (id, text) => saveMarks(sceneMarks.map((m) => (m.id === id ? { ...m, text } : m)).filter((m) => m.kind !== 'note' || m.text)) : undefined}
        onMove={marking ? (id, pt) => saveMarks(sceneMarks.map((m) => (m.id === id ? { ...m, pts: [pt] } : m))) : undefined} />}
      {marking && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 4, cursor: 'crosshair', touchAction: 'none', outline: '2px dashed rgba(255,93,115,.75)', outlineOffset: -3, borderRadius: 'inherit' }}
          onPointerDown={markDown} onPointerMove={markMove} onPointerUp={markUp}>
          <span data-magpie-ui style={{ position: 'absolute', left: 10, bottom: 10, padding: '4px 9px', borderRadius: 999, background: 'rgba(16,16,22,.85)', color: '#ffb3be', font: '600 11.5px system-ui', pointerEvents: 'none' }}>Marking up · notes pin where you click</span>
        </div>
      )}
      {marking && <MarkupBar target={root} tool={tool} setTool={setTool} onUndo={() => saveMarks(sceneMarks.slice(0, -1))} onClear={() => saveMarks([])} onDone={() => setMarking(false)} />}
      {editing && <>
        {handle('tl', { left: 4, top: 4 }, 12, 12)}{handle('tr', { right: 4, top: 4 }, 12, 12)}
        {handle('bl', { left: 4, bottom: 4 }, 12, 12)}{handle('br', { right: 4, bottom: 4 }, 12, 12)}
        {canReflow && <>
          {handle('l', { left: 4, top: '50%', marginTop: -20 }, 8, 40)}{handle('r', { right: 4, top: '50%', marginTop: -20 }, 8, 40)}
          {handle('t', { top: 4, left: '50%', marginLeft: -20 }, 40, 8)}{handle('b', { bottom: 4, left: '50%', marginLeft: -20 }, 40, 8)}
        </>}
      </>}
      {chrome && t?.meta?.premium && !editing && !marking && <SlotOffer target={root} m={t.meta} slug={slug} />}
      {chrome && !editing && !marking && (
        <SlotBar target={root} on={on} onHover={holdHover}>
          <div style={{ ...liquidOver, display: 'flex', alignItems: 'center', gap: 2, padding: 4, borderRadius: 999 }}>
            <button style={btn()} onClick={() => post({ type: 'magpie:flip', part, dir: -1 })} aria-label="Previous option"><ChevronLeft size={15} /></button>
            <button style={btn(true)} onClick={() => post({ type: 'magpie:focus', part })}>
              {used ? <Check size={13} color={TONES.use.solid} /> : locked ? <Lock size={12} color={TONES.lock.solid} /> : null}
              {t?.meta?.name ?? '-'}{t?.meta?.library && <span style={{ opacity: 0.5, fontWeight: 400 }}>{t.meta.library}</span>}{tagsOf(t)}
              {t?.Polished && !drafts.includes(slug) && <Sparkles size={12} color={TONES.polish.solid} aria-label="polished" />}
            </button>
            <button style={btn()} onClick={() => post({ type: 'magpie:flip', part, dir: 1 })} aria-label="Next option"><ChevronRight size={15} /></button>
          </div>
          {t?.Polished && <div style={{ ...liquidOver, display: 'flex', padding: 4, borderRadius: 999 }}>
            <button style={btn(drafts.includes(slug))} onClick={() => post({ type: 'magpie:draft', slug, draft: true })}>Draft</button>
            <button style={{ ...btn(!drafts.includes(slug)), ...(!drafts.includes(slug) ? { background: TONES.polish.solid, color: TONES.polish.ink, textShadow: 'none' } : {}) }} onClick={() => post({ type: 'magpie:draft', slug, draft: false })}><Sparkles size={12} />Polished</button>
          </div>}
          <div style={{ ...liquidOver, display: 'flex', padding: 4, borderRadius: 999 }}>
            {!isNone(slug) && <button style={btn()} onClick={() => setEditing(true)}><Move size={13} />Adjust</button>}
            {!isNone(slug) && <button style={btn()} onClick={() => setMarking(true)} title="Draw on this section for your agent"><PenLine size={13} />Mark up{sceneMarks.length ? ' · ' + sceneMarks.length : ''}</button>}
          </div>
        </SlotBar>
      )}
    </div>
  )
}
// ---------- editing text in place ----------
// Any element holding only text (a paragraph, a heading, a tagline, a card title) can be edited on the page. Edits are
// kept as original -> new per page and re-applied after every render, so they survive swaps and reloads.
const NOT_TEXT = 'button, a, svg, input, textarea, select, [data-magpie-ui], [contenteditable="false"]'
function textTarget(start: Element | null): HTMLElement | null {
  let el = start as HTMLElement | null
  for (let k = 0; el && k < 3; k++, el = el.parentElement) {
    if (el.closest(NOT_TEXT)) return null
    const kids = [...el.childNodes]
    if (kids.length && kids.every((n) => n.nodeType === 3 || (n as Element).tagName === 'BR') && (el.textContent ?? '').trim().length > 1) return el
  }
  return null
}
const SCOPE_ITEMS = ['This text', 'Whole section']
const WRITE_PICKS = ['Humanize', 'Shorter', 'Punchier', 'Clearer', 'Write it for me'].map((x) => ({ id: x, label: x }))
// every editable text in a block (outside its components), for "rewrite the whole section"
const textsIn = (root: Element) => [...root.querySelectorAll<HTMLElement>('*')].filter((e) => textTarget(e) === e && !e.closest('[data-magpie-slot]'))
function TextEditor({ copy, writing, fresh, enabled, scene }: { copy: Record<string, string>; writing: string[]; fresh: string[]; enabled: boolean; scene: string }) {
  const [hot, setHot] = useState<HTMLElement | null>(null), [editing, setEditing] = useState<HTMLElement | null>(null), [, tick] = useState(0)
  // the text a ✦ Write panel is open for (the panel itself lives in the picker window)
  const [ask, setAsk] = useState<HTMLElement | null>(null)
  const typing = useRef(new Set<string>())
  // put the user's words back after each render (React only rewrites text it changed itself)
  useEffect(() => {
    const apply = () => document.querySelectorAll<HTMLElement>('[data-magpie-orig]').forEach((el) => {
      const o = el.dataset.magpieOrig!, want = copy[o] ?? o
      if (el === editing || el.textContent === want || typing.current.has(o)) return
      if (!fresh.includes(o)) { el.textContent = want; return }
      // your agent's new words type themselves in
      typing.current.add(o); let k = 0; const step = Math.max(1, Math.round(want.length / 40))
      const iv = setInterval(() => { k = Math.min(want.length, k + step); el.textContent = want.slice(0, k); if (k >= want.length) { clearInterval(iv); typing.current.delete(o) } }, 18)
    })
    const scan = () => {
      for (const o of Object.keys(copy)) {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        for (let n = walker.nextNode(); n; n = walker.nextNode()) { const el = n.parentElement; if (el && !el.dataset.magpieOrig && el.textContent === o && textTarget(el) === el) el.dataset.magpieOrig = o }
      }
      apply()
    }
    scan(); const t1 = setTimeout(scan, 300), t2 = setTimeout(scan, 1200)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  })
  useEffect(() => {
    if (!enabled) { setHot(null); return }
    // leaving the text hides its tags only after a moment, so the pointer can travel up to them
    let leave: ReturnType<typeof setTimeout> | undefined
    // Text in a layer the pointer passes through (a tagline over a banner background is pointer-events: none) never
    // becomes the event target, so also look for click-through text whose box holds the pointer.
    const passThrough = () => [...document.querySelectorAll<HTMLElement>('[data-section] *')].filter((e) => textTarget(e) === e && !e.closest('[data-magpie-slot]') && getComputedStyle(e).pointerEvents === 'none')
    let ghosts = passThrough(), ghostsAt = Date.now()
    const textAt = (e: { target: EventTarget | null; clientX: number; clientY: number }) => {
      const direct = textTarget(e.target as Element); if (direct) return direct
      if (Date.now() - ghostsAt > 1000) { ghosts = passThrough(); ghostsAt = Date.now() }
      return ghosts.find((g) => { const r = g.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom }) ?? null
    }
    const over = (e: PointerEvent) => {
      if (editing || ask) return
      if ((e.target as Element).closest?.('[data-magpie-chip]')) { clearTimeout(leave); return }
      const el = textAt(e)
      if (el) { clearTimeout(leave); setHot(el) } else { clearTimeout(leave); leave = setTimeout(() => setHot(null), 400) }
    }
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest?.('[data-magpie-chip], [data-magpie-ask]')) return
      const el = textAt(e); if (!el || editing || ask) return
      e.preventDefault(); e.stopPropagation()
      if (!el.dataset.magpieOrig) el.dataset.magpieOrig = el.textContent ?? ''
      // click-through text takes clicks while you edit it (the caret, selecting words)
      if (getComputedStyle(el).pointerEvents === 'none') { el.dataset.magpiePe = '1'; el.style.pointerEvents = 'auto' }
      el.contentEditable = 'plaintext-only'; el.spellcheck = true; el.style.outline = 'none'; el.focus(); setEditing(el); setHot(null)
      const range = (document as any).caretRangeFromPoint?.(e.clientX, e.clientY); if (range) { const sel = getSelection(); sel?.removeAllRanges(); sel?.addRange(range) }
    }
    // pointermove too: inside one big element (a banner) pointerover fires only once, but click-through text may be anywhere in it
    // at most every 60 ms, and always once more where the pointer comes to rest
    let pend: PointerEvent | null = null, mt: ReturnType<typeof setTimeout> | undefined
    const moveOver = (e: PointerEvent) => { pend = e; if (!mt) mt = setTimeout(() => { mt = undefined; if (pend) over(pend); pend = null }, 60) }
    addEventListener('pointerover', over); addEventListener('pointermove', moveOver); addEventListener('click', click, true)
    return () => { clearTimeout(leave); clearTimeout(mt); removeEventListener('pointerover', over); removeEventListener('pointermove', moveOver); removeEventListener('click', click, true) }
  }, [enabled, editing, ask])
  useEffect(() => {
    const el = editing; if (!el) return
    const before = el.textContent ?? ''
    let finished = false // Enter saves, and the blur that follows must not save again
    const finish = (keep: boolean) => {
      if (finished) return; finished = true
      el.contentEditable = 'false'; el.removeAttribute('contenteditable'); el.style.outline = ''; if (el.dataset.magpiePe) { el.style.pointerEvents = ''; delete el.dataset.magpiePe }
      if (!keep) el.textContent = before
      const now = (el.textContent ?? '').trim(), orig = el.dataset.magpieOrig ?? before
      if (keep && now !== before.trim()) post({ type: 'magpie:copy', scene, from: orig, to: now })
      setEditing(null)
    }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); finish(false) } else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); finish(true) } }
    const blur = () => finish(true)
    el.addEventListener('keydown', key); el.addEventListener('blur', blur)
    return () => { el.removeEventListener('keydown', key); el.removeEventListener('blur', blur) }
  }, [editing])
  useEffect(() => { const f = () => tick((n) => n + 1); addEventListener('scroll', f, true); return () => removeEventListener('scroll', f, true) }, [])
  const box = (el: HTMLElement, on: boolean) => { const r = el.getBoundingClientRect(); return { position: 'fixed' as const, left: r.left - 5, top: r.top - 4, width: r.width + 10, height: r.height + 8, borderRadius: 7, pointerEvents: 'none' as const, zIndex: 70, outline: on ? '2px solid rgba(255,255,255,.85)' : '1.5px dashed rgba(255,255,255,.6)', background: on ? 'rgba(255,255,255,.05)' : 'transparent' } }
  // ✦ Write: the panel opens in the picker's window (this frame's animation frames can be starved by WebGL), right
  // next to the text. The picker gets both target lists and picks one by the scope the user chooses.
  const openWrite = (el: HTMLElement) => {
    const section = el.closest('[data-section]'), whole = section ? textsIn(section) : [el]
    for (const t of [el, ...whole]) if (!t.dataset.magpieOrig) t.dataset.magpieOrig = t.textContent ?? ''
    const r = el.getBoundingClientRect(), pick = (ts: HTMLElement[]) => ts.map((t) => ({ orig: t.dataset.magpieOrig!, now: t.textContent ?? '' }))
    post({ type: 'magpie:ask', scene, section: section?.getAttribute('data-section') ?? '', rect: { left: r.left, top: r.top, bottom: r.bottom, width: r.width }, text: pick([el]), whole: pick(whole) })
    setAsk(el); setHot(null)
  }
  useEffect(() => { const f = (e: MessageEvent) => { if (e.data?.type === 'magpie:ask-closed') setAsk(null) }; addEventListener('message', f); return () => removeEventListener('message', f) }, [])
  const shimmer = [...document.querySelectorAll<HTMLElement>('[data-magpie-orig]')].filter((el) => writing.includes(el.dataset.magpieOrig!))
  return createPortal(<div data-magpie-ui>
    <style>{'@keyframes magpie-shimmer { from { background-position: -200% 0 } to { background-position: 200% 0 } }'}</style>
    {shimmer.map((el, k) => { const r = el.getBoundingClientRect(); return <div key={k} style={{ position: 'fixed', left: r.left - 4, top: r.top - 3, width: r.width + 8, height: r.height + 6, borderRadius: 7, pointerEvents: 'none', zIndex: 69, background: 'linear-gradient(100deg, transparent 30%, rgba(255,255,255,.22) 50%, transparent 70%)', backgroundSize: '200% 100%', animation: 'magpie-shimmer 1.3s linear infinite', outline: '1.5px solid rgba(255,255,255,.45)' }}>
      {k === 0 && <span style={{ position: 'absolute', left: 0, top: -24, display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 9px', borderRadius: 999, background: '#1c1c22', font: '600 11.5px system-ui' }}><ASparkles animate loop size={12} color={TONES.polish.solid} /><ShinyText text="Your agent is writing…" color="#f4f4f5" shineColor="#fff" speed={1.6} /></span>}
    </div> })}
    {editing && <div style={box(editing, true)}><span style={{ position: 'absolute', left: 0, top: -24, padding: '3px 8px', borderRadius: 999, background: '#1c1c22', color: TONES.polish.text, font: '600 11px system-ui', whiteSpace: 'nowrap' }}>Enter to save · Esc to undo</span></div>}
    {!editing && !ask && hot && <div style={box(hot, false)}>
      {/* the tags sit on the outline's top edge: no gap between the text and them */}
      <span data-magpie-chip style={{ position: 'absolute', left: 6, top: -12, display: 'inline-flex', gap: 4, pointerEvents: 'auto', padding: '2px 0' }}>
        <button onClick={() => hot.dispatchEvent(new MouseEvent('click', { bubbles: true }))} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 999, border: 0, background: '#1c1c22', color: TONES.polish.text, font: '600 11px system-ui', cursor: 'pointer' }}><PenLine size={11} />Edit</button>
        <button onClick={() => openWrite(hot)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 999, border: 0, background: TONES.polish.solid, color: TONES.polish.ink, font: '600 11px system-ui', cursor: 'pointer' }}><ASparkles animate loop loopDelay={1600} size={11} />Write</button>
      </span>
    </div>}
  </div>, document.body)
}

// One block of the page. Moves with a spring when the user rearranges; outlined and numbered while rearranging.
function Section({ id, children, style, className }: SectionProps) {
  const { order = [], rearrange } = useContext(SceneCtx), k = order.indexOf(id)
  return (
    <motion.div layout="position" transition={{ type: 'spring', bounce: 0.12, duration: 0.55 }} data-section={id} className={className}
      style={{ position: 'relative', order: k < 0 ? 999 : k, ...style, ...(rearrange ? { outline: '2px dashed rgba(158,231,255,.55)', outlineOffset: 8, borderRadius: 10 } : {}) }}>
      {rearrange && <span data-magpie-ui style={{ position: 'absolute', left: 8, top: 8, zIndex: 60, padding: '3px 9px', borderRadius: 999, background: '#0e2a33', color: TONES.refresh.text, font: '600 11.5px system-ui', boxShadow: '0 2px 8px rgba(0,0,0,.4)' }}>{k < 0 ? '' : k + 1 + '. '}{id}</span>}
      {children}
    </motion.div>
  )
}
function SceneHost({ name }: { name: string }) {
  useDataV() // new options and pages arrive without a reload
  const sc = scenes.find((x) => x.name === name)
  // no text editing while a section is being adjusted or marked up
  const [adjustingAny, setAdjustingAny] = useState(false)
  const [state, setState] = useState<SceneState>({ sel: (() => { try { return JSON.parse(q.get('sel') || '{}') } catch { return {} } })(), focus: '', adjust: {}, chrome: true, locks: [], picks: {}, drafts: [], marks: {} })
  useEffect(() => {
    const f = (e: MessageEvent) => { const d = e.data; if (d?.type === 'magpie:scrollTo') scrollTo(0, d.y)
      if (d?.type === 'magpie:show') { const el = document.querySelector(`[data-magpie-slot="${CSS.escape(d.part)}"]`); const block = (el?.closest('[data-section]') ?? el) as HTMLElement | null
        // scrollIntoView moves whatever scrolls (the window, or a chat column with its own scroll), not just the window
        if (block) { const r = block.getBoundingClientRect(); block.scrollIntoView({ behavior: 'smooth', block: r.height < innerHeight - 120 ? 'center' : 'start' }) } }; if (d?.type === 'magpie:editing-local') setAdjustingAny(!!d.on); if (d?.type === 'magpie:sel') setState({ sel: d.sel, focus: d.focus, adjust: d.adjust || {}, chrome: d.chrome !== false, locks: d.locks || [], picks: d.picks || {}, drafts: d.drafts || [], marks: d.marks || {}, showMarks: !!d.showMarks, order: d.order || [], rearrange: !!d.rearrange, copy: d.copy || {}, writing: d.writing || [], fresh: d.fresh || [] }) }
    // forward shortcut keys to the picker, but never while typing (a note, a field in the user's page)
    const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement | null)?.closest?.('input, textarea, [contenteditable]')) return; post({ type: 'magpie:key', key: e.key }) }
    // the picker shows its sidebar's collapse arrow when the pointer comes near; it can't see the pointer over this frame
    // throttled by time, not animation frames: heavy WebGL can starve this frame's rAF and the message never goes
    let last = 0, tm: ReturnType<typeof setTimeout> | undefined
    const send = (x: number, y: number) => { last = performance.now(); post({ type: 'magpie:pointer', x, y }) }
    const m = (e: PointerEvent) => { clearTimeout(tm); if (performance.now() - last > 40) send(e.clientX, e.clientY); else tm = setTimeout(() => send(e.clientX, e.clientY), 40) }
    // the picker remembers how far down the page the user was, so a reload (new candidates) lands in the same place
    let st: ReturnType<typeof setTimeout> | undefined
    const sc = () => { clearTimeout(st); st = setTimeout(() => post({ type: 'magpie:scroll', y: scrollY }), 150) }
    addEventListener('message', f); addEventListener('keydown', k); addEventListener('pointermove', m); addEventListener('scroll', sc, { passive: true })
    // which sections this page has, so the sidebar lists only them (a section on several pages is picked once)
    post({ type: 'magpie:scene-ready', scene: name, parts: [...document.querySelectorAll('[data-magpie-slot]')].map((e) => e.getAttribute('data-magpie-slot')),
      sections: [...document.querySelectorAll('[data-section]')].map((el) => ({ id: el.getAttribute('data-section'), parts: [...el.querySelectorAll('[data-magpie-slot]')].map((e) => e.getAttribute('data-magpie-slot')) })) })
    return () => { removeEventListener('message', f); removeEventListener('keydown', k); removeEventListener('pointermove', m); removeEventListener('scroll', sc) }
  }, [])
  if (!sc) return <p style={{ color: 'red' }}>No scene {name}</p>
  const S = sc.default
  return <SceneCtx.Provider value={state}><S Slot={Slot} Section={Section} /><TextEditor copy={state.copy ?? {}} writing={state.writing ?? []} fresh={state.fresh ?? []} enabled={state.chrome && !adjustingAny && !state.rearrange} scene={name} /></SceneCtx.Provider>
}

function Bare({ slug }: { slug: string }) {
  useDataV() // new options and pages arrive without a reload
  const t = list.find((x) => x.slug === slug)
  const [hasWebGPU, setHasWebGPU] = useState<boolean | null>(null)
  useEffect(() => { webGPU.then(setHasWebGPU) }, [])
  if (!t) return <p style={{ color: 'red' }}>No tile {slug}</p>
  if (t.meta?.premium) return <PremiumCard m={t.meta} slug={slug} />
  if (gpuOnly(slug) && hasWebGPU === null) return null
  if (gpuOnly(slug) && !hasWebGPU) return <WebGPUHelp name={t.meta?.name ?? slug} slug={slug} />
  const C = t.default
  return <div id="tile" style={{ position: 'fixed', inset: 0, background: t.meta?.bg ?? '#0a0a0b', display: 'grid', placeItems: 'center', overflow: 'hidden', isolation: 'isolate' }}><C /></div>
}

// Paid components are never installed or copied, so they appear as a card that links to the seller.
function PremiumCard({ m, slug }: { m: Meta; slug: string }) {
  const p = m.premium!
  const [film, setFilm] = useState(true)
  if (film || (p.preview && p.embed)) return (
    <div id="tile" style={{ position: 'fixed', inset: 0, background: '#0a0a0b', color: '#fff', font: '14px system-ui' }}>
      {p.preview && p.embed
        ? <iframe src={p.preview} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: '#fff' }} />
        : <Film slug={slug} onMissing={() => setFilm(false)} />}
      <PremiumOffer m={m} style={{ position: 'absolute', right: 24, top: 70 }} />
    </div>
  )
  return (
    <div id="tile" style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', background: 'radial-gradient(800px 500px at 50% 40%, #2a2110, #0a0a0b 70%)', color: '#fff', font: '15px system-ui' }}>
      <div style={{ textAlign: 'center', maxWidth: 520, padding: 24 }}>
        <span style={chip}>Premium</span>
        <div style={{ fontSize: 34, fontWeight: 650, letterSpacing: '-.03em', marginTop: 14 }}>{m.name}</div>
        <div style={{ opacity: 0.6, marginTop: 6 }}>{p.source ?? m.library}{p.price ? ' · ' + p.price : ''}</div>
        {m.description && <div style={{ opacity: 0.8, marginTop: 16, lineHeight: 1.5 }}>{m.description}</div>}
        <a href={p.url} target="_blank" rel="noopener sponsored" style={{ display: 'inline-block', marginTop: 24, padding: '12px 20px', borderRadius: 999, background: '#fff', color: '#000', fontWeight: 600, textDecoration: 'none' }}>View the live demo ↗</a>
        <div style={{ opacity: 0.4, fontSize: 12, marginTop: 14 }}>Paid component. Magpie links to it and never installs it.{p.affiliate ? ' This is an affiliate link: Magpie may earn a commission if you buy.' : ''}</div>
      </div>
    </div>
  )
}

// Keeps the current candidate on screen while the next one loads, then fades the new one in over it.
function Stage({ src }: { src: string }) {
  const [frames, setFrames] = useState<{ src: string; ready: boolean }[]>([{ src, ready: true }])
  useEffect(() => { setFrames((f) => (f[f.length - 1]?.src === src ? f : [...f.slice(-1), { src, ready: false }])) }, [src])
  const ready = (s: string) => setTimeout(() => {
    setFrames((f) => f.map((x) => (x.src === s ? { ...x, ready: true } : x)))
    setTimeout(() => setFrames((f) => (f.length > 1 && f[f.length - 1].ready ? f.slice(-1) : f)), 260)
  }, 120)
  return <>{frames.map((f) => (
    <iframe key={f.src} src={f.src} onLoad={() => ready(f.src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, colorScheme: 'dark', background: '#0a0a0b', opacity: f.ready ? 1 : 0, transition: 'opacity 220ms ease-out' }} />
  ))}</>
}

// ---------- saved state ----------

// One object, saved whole to out/picks.json. The agent reads it; `wait` wakes it on a new request or Done.
type Req = { id: string; part: string; kind: 'refresh' | 'refill' | 'polish' | 'section' | 'page' | 'copy' | 'chat'; text?: string; scope?: string; section?: string; targets?: { orig: string; now: string }[]; instruction?: string; page?: string; after?: string; slug?: string; notes?: string; attachments?: string[]; marks?: Mark[]; count: number; had: number; keep: string[]; liked: string[]; exclude: string[]; taste: string[]; at: string }
type St = {
  picks: Record<string, string> // the section's choice ("Use component")
  locks: string[] // survive refreshes ("Lock component")
  drawn: string[] // pool candidates a refresh has brought in, in order
  gone: string[] // candidates a refresh has swapped out
  waiting: Record<string, { n: number; replace: string[]; known?: string[] }> // refreshes the pool couldn't cover yet
  drafts: string[] // polished tiles the user switched back to their draft
  marks: Record<string, Mark[]> // what the user drew on each candidate for the agent
  order: Record<string, string[]> // block order per page, after Rearrange
  copy: Record<string, Record<string, string>> // text the user edited on the page: original -> new, per page
  requests: Req[]; adjust: Record<string, Adj>; done: boolean
  doneNotes?: string; doneAt?: string // the user's final notes and when they pressed Done
}
const EMPTY: St = { picks: {}, locks: [], drawn: [], gone: [], waiting: {}, drafts: [], marks: {}, order: {}, copy: {}, requests: [], adjust: {}, done: false }
// every section shows at least SHOW options; a refresh brings back a full set. The pool is asked to stay at POOL_TARGET.
const SHOW = 8, POOL_LOW = 8, POOL_TARGET = 12
const has = (slug: string) => list.some((x) => x.slug === slug)
const isKept = (s: St, n: string, slug: string) => s.locks.includes(slug) || s.picks[n] === slug || !!list.find((t) => t.slug === slug)?.meta?.current // the site's own section never gets refreshed away
function tasteOf(s: St) {
  const c: Record<string, number> = {}
  for (const sl of new Set([...s.locks, ...Object.values(s.picks)])) for (const tr of list.find((x) => x.slug === sl)?.meta?.traits ?? []) c[tr] = (c[tr] ?? 0) + 1
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => k)
}
// What a section shows: its candidates, then the ones refreshes drew from the pool, minus the ones swapped out
const visibleOf = (s: St, n: string) => {
  const all = inPart(n).filter((t) => !s.gone.includes(t.slug))
  return [...all.filter((t) => !t.meta?.pool), ...s.drawn.map((d) => all.find((t) => t.slug === d && t.meta?.pool)).filter(Boolean) as Tile[]]
}
// The hidden pool, best first: most traits in common with the user's taste, then the agent's rank
const poolOf = (s: St, n: string) => {
  const taste = tasteOf(s), score = (t: Tile) => (t.meta?.traits ?? []).filter((x) => taste.includes(x)).length
  return inPart(n).filter((t) => t.meta?.pool && !s.drawn.includes(t.slug) && !s.gone.includes(t.slug)).sort((a, b) => score(b) - score(a) || (a.meta?.rank ?? 99) - (b.meta?.rank ?? 99))
}
const reqFor = (s: St, n: string, kind: Req['kind'], count: number): Req => ({
  id: n + ':' + kind + ':' + Date.now(), part: n, kind, count, had: inPart(n).length, at: new Date().toISOString(),
  keep: visibleOf(s, n).filter((t) => isKept(s, n, t.slug)).map((t) => t.slug), liked: [...new Set([...s.locks, ...Object.values(s.picks)])],
  exclude: inPart(n).map((t) => t.slug), taste: tasteOf(s),
})
// a request stays open until the agent has added candidates to that section, or (polish) has marked the tile polished for it
const pageSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// copy requests are answered in out/answers.json (polled with the progress)
const ANSWERS: { current: Record<string, Record<string, string>> } = { current: {} }
// a polish is done when its option names it, or names a later polish of the same option
const polishDone = (r: Req) => { const p = list.find((t) => t.slug === r.slug)?.meta?.polished; if (!p) return false; if (p === r.id) return true; const later = REQS.current.find((x) => x.id === p); return !!later && later.at >= r.at }
const REQS: { current: Req[] } = { current: [] }
const reqOpen = (r: Req) => r.kind === 'copy' || r.kind === 'chat' ? !ANSWERS.current[r.id] : r.kind === 'polish' ? !polishDone(r)
  : r.kind === 'section' ? !parts.includes(r.part) // open until the new section has candidates
  : r.kind === 'page' ? !scenes.some((sc) => sc.name === pageSlug(r.page ?? '')) // open until the page's scene exists
  : inPart(r.part).length <= r.had
const openReq = (s: St, n: string, kind?: Req['kind']) => s.requests.some((r) => r.part === n && (!kind || r.kind === kind) && reqOpen(r))
const polishing = (s: St, slug: string) => s.requests.find((r) => r.kind === 'polish' && r.slug === slug && reqOpen(r))
// Swap every option not locked or in use for the next ones in the pool, instantly. Only an empty pool waits on the agent.
function refreshPart(s: St, n: string): St {
  const vis = visibleOf(s, n), out = vis.filter((t) => !isKept(s, n, t.slug) && !isNone(t.slug)).map((t) => t.slug)
  // swap every unkept option, and fill the section back up to SHOW (at least 3 new even when everything is kept)
  const want = Math.max(SHOW - (vis.length - out.length), out.length, 3), pool = poolOf(s, n).map((t) => t.slug), take = pool.slice(0, want)
  let next: St = { ...s, drawn: [...s.drawn, ...take], gone: [...s.gone, ...out.slice(0, take.length)] }
  const short = want - take.length
  if (short > 0) {
    const w = s.waiting[n] ?? { n: 0, replace: [] }
    // remember what the section had: anything new that lands, pool or not, answers the refresh
    next = { ...next, waiting: { ...s.waiting, [n]: { n: w.n + short, replace: [...w.replace, ...out.slice(take.length)], known: [...new Set([...(w.known ?? []), ...inPart(n).map((t) => t.slug)])] } } }
    if (!openReq(s, n, 'refresh')) next.requests = [...s.requests, reqFor(s, n, 'refresh', short + POOL_TARGET)]
  } else if (pool.length - take.length < POOL_LOW && !openReq(s, n)) next.requests = [...s.requests, reqFor(next, n, 'refill', POOL_TARGET)]
  return next
}
// Sections showing fewer than SHOW options take the best of their pool straight away
function fillUp(s: St): St {
  let next = s
  for (const n of parts) {
    const short = SHOW - visibleOf(next, n).length; if (short <= 0 || next.waiting[n]) continue
    const take = poolOf(next, n).slice(0, short).map((t) => t.slug); if (take.length) next = { ...next, drawn: [...next.drawn, ...take] }
  }
  return next
}
// When the agent's new candidates land (the page reloads), finish the refreshes that were waiting for them
function resolveWaiting(s: St): St {
  let next = s
  for (const [n, w] of Object.entries(s.waiting)) {
    // new options that arrived without pool: true are already showing; they count toward the refresh too
    const arrived = w.known ? inPart(n).filter((t) => !t.meta?.pool && !isNone(t.slug) && !w.known!.includes(t.slug)).map((t) => t.slug) : []
    const pool = [...arrived, ...poolOf(next, n).map((t) => t.slug)].slice(0, w.n); if (!pool.length) continue
    const vis = visibleOf(next, n).map((t) => t.slug), out = w.replace.filter((x) => vis.includes(x) && !isKept(next, n, x)).slice(0, pool.length)
    const left = w.n - pool.length, waiting = { ...next.waiting }
    if (left > 0) waiting[n] = { n: left, replace: w.replace.filter((x) => !out.includes(x)), known: [...(w.known ?? []), ...pool] }; else delete waiting[n]
    next = { ...next, drawn: [...next.drawn, ...pool.filter((x) => !arrived.includes(x))], gone: [...next.gone, ...out], waiting }
  }
  return next
}
const toFile = (s: St) => ({
  version: 2, mode: 'pick', done: s.done, doneNotes: s.doneNotes || undefined, doneAt: s.doneAt, requests: s.requests, adjust: s.adjust, taste: tasteOf(s), drawn: s.drawn, gone: s.gone, waiting: s.waiting, drafts: s.drafts, marks: s.marks, order: s.order, copy: s.copy,
  parts: Object.fromEntries(parts.map((n) => [n, { picked: isNone(s.picks[n]) ? null : s.picks[n] ?? null, none: isNone(s.picks[n]) || undefined, locked: s.locks.filter((x) => partOf(list.find((t) => t.slug === x) ?? {}) === n), shown: visibleOf(s, n).map((t) => t.slug), pool: poolOf(s, n).length }])),
})
const fromFile = (d: any): St => {
  const s: St = { ...EMPTY, requests: Array.isArray(d?.requests) ? d.requests : [], adjust: d?.adjust ?? {}, done: !!d?.done, doneNotes: d?.doneNotes, doneAt: d?.doneAt, drawn: (d?.drawn ?? []).filter(has), gone: (d?.gone ?? []).filter(has), waiting: d?.waiting ?? {}, drafts: (d?.drafts ?? []).filter(has), marks: d?.marks ?? {}, order: d?.order ?? {}, copy: d?.copy ?? {} }
  for (const [n, v] of Object.entries((d?.parts ?? {}) as Record<string, { picked?: string | null; locked?: string[]; hearts?: string[] }>)) {
    if (v.picked && has(v.picked)) s.picks[n] = v.picked
    if ((v as any).none) s.picks[n] = NONE(n)
    for (const h of v.locked ?? v.hearts ?? []) if (has(h) && !s.locks.includes(h)) s.locks.push(h)
  }
  return s
}
// Saves go one at a time and carry the version they were made from. If the file changed underneath (another tab, the
// agent, a restore), the server refuses the save and the page takes the file's state instead of overwriting it.
const rev = { current: '' }
let chain: Promise<unknown> = Promise.resolve()
function persist(s: St, onConflict: (d: any) => void) {
  const file = toFile(s)
  // the version is read when the save is sent, after the previous save has answered: quick saves in a row each carry
  // the version the last one produced (reading it when queued made the second refused and dropped the change)
  chain = chain.then(() => fetch('/__magpie/picks', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...file, rev: rev.current }) })
    .then(async (r) => { const d = await r.json().catch(() => ({})); if (d.rev !== undefined) rev.current = d.rev; if (r.status === 409) onConflict(d) })
    .catch(() => {}))
}

// Cult UI's border-beam updates its own state on every render; with the sidebar re-rendering on each keystroke that
// piles up into React's "maximum update depth" error. So beam buttons render only when their own look changes, and
// call their action through a ref that always holds the latest handler.
const ACTIONS: { current: Record<string, () => void> } = { current: {} }
const BeamAction = memo(function BeamAction({ action, label, icon, variant, className }: { action: string; label: string; icon: 'refresh' | 'view'; variant: 'outline' | 'ghost'; className: string }) {
  return (
    <BorderBeamButton variant={variant} size="sm" className={className} beamSize="sm" active={variant === 'outline'} onClick={() => ACTIONS.current[action]?.()}>
          {icon === 'refresh' ? <ARefresh animateOnHover size={variant === 'outline' ? 14 : 13} /> : <Maximize2 size={13} />}{label}
    </BorderBeamButton>
  )
})
const DRAFT_ITEMS = ['Draft', 'Polished']
// Halo is a fixed-size pill; inside the card it fills its half and sits at the same height as Refresh
// One pill for the sidebar's small actions: same height, radius and type; primary is filled, secondary is glass
const pill = (primary = false, on = true): React.CSSProperties => ({ height: 30, padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 5, borderRadius: 999, border: 0, font: '600 12.5px/1 system-ui', whiteSpace: 'nowrap', cursor: on ? 'pointer' : 'default', textShadow: 'none',
  background: primary ? (on ? '#fff' : 'rgba(255,255,255,.08)') : 'rgba(255,255,255,.08)', color: primary ? (on ? '#000' : 'rgba(255,255,255,.4)') : 'rgba(255,255,255,.8)', boxShadow: primary && on ? 'none' : 'inset 0 0 0 1px rgba(255,255,255,.1)' })
const HALO_FIT = 'flex w-full [&>div]:w-full [&_button]:w-full [&_button]:min-h-9 [&_button]:h-9 [&_button]:justify-center [&_button]:px-3 [&_button]:py-0'

// ---------- the picker ----------

// Where the user is in the picker (section, the option shown in each, view, sidebar, scroll). Kept in the browser,
// not in picks.json, so the page comes back to the same place after a reload, e.g. when the agent adds candidates.
type UI = { part?: string; cur?: Record<string, string>; view?: 'site' | 'bare'; collapsed?: boolean; scroll?: number; page?: string }
const UI_KEY = 'magpie:ui'
const readUI = (): UI => { try { return JSON.parse(localStorage.getItem(UI_KEY) || '{}') } catch { return {} } }
const ui0 = readUI()

// ---------- loading, building, built ----------
// One full-screen screen for the agent's long jobs: setting up the first look (status key __setup) and building after
// Done (__build), then the result (__built). The Magpie mark under Crucible's Sheen on a Grainient gradient, the step,
// and the liquid bar; it fades into the picker when the job is over.
type Built = { summary?: string; changes?: { what: string; where?: string }[]; url?: string; at?: string }

// The liquid progress bar (after beui's hold-action-button liquid): a slim tube that fills with a
// travelling wave at its edge; the wave is drawn at the buttons' 36 px scale so a full swirl shows, and it rolls with
// momentum while the level moves, then slows and rests. No total: it creeps toward 85 % so it never looks stuck.
function LiquidBar({ value, color = '#c6a8ff', height = 18, label }: { value: number | null; color?: string; height?: number; label?: string }) {
  const reduce = useReducedMotion()
  const [creep, setCreep] = useState(0.08)
  useEffect(() => { if (value !== null) return; const iv = setInterval(() => setCreep((c) => c + (0.85 - c) * 0.06), 700); return () => clearInterval(iv) }, [value === null])
  const p = Math.max(0, Math.min(1, value ?? creep))
  const [moving, setMoving] = useState(false), last = useRef(p)
  useEffect(() => {
    if (p === last.current) return
    last.current = p; setMoving(true); const t = setTimeout(() => setMoving(false), 900); return () => clearTimeout(t)
  }, [p])
  const BTN = 36, k = BTN / 64, wy = useMotionValue(0), vel = useRef(0)
  useAnimationFrame((_, dt) => {
    if (reduce) return
    const target = moving ? 36 / 1100 : 0
    vel.current += (target - vel.current) * (1 - Math.exp(-dt / (moving ? 120 : 420)))
    if (!moving && vel.current < 0.0004) { vel.current = 0; return }
    let v = wy.get() - vel.current * dt
    if (v <= -36) v += 36
    wy.set(v)
  })
  return (
    <span role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value === null ? undefined : Math.round(p * 100)}
      style={{ position: 'relative', display: 'block', overflow: 'hidden', height, borderRadius: 999, clipPath: 'inset(0 round 9999px)', background: 'rgba(255,255,255,0.08)', boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.12), inset 0 1px 1px rgba(0,0,0,0.3)' }}>
      <motion.span aria-hidden style={{ position: 'absolute', inset: 0, background: color }} initial={false}
        animate={{ transform: `translateX(${(p - 1) * 100}%)`, opacity: p > 0 ? 1 : 0 }}
        transition={{ transform: { duration: reduce ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.15 } }}>
        {!reduce && p > 0 && p < 1 && (
          <motion.svg viewBox="0 0 24 240" preserveAspectRatio="none" aria-hidden style={{ position: 'absolute', width: 24 * k, right: -20 * k, height: BTN * 2, top: -(BTN - height) / 2, color, y: wy }}>
            <path d="M0 0h12C2 20 2 40 12 60s10 40 0 60-10 40 0 60 10 40 0 60H0Z" fill="currentColor" />
          </motion.svg>
        )}
      </motion.span>
    </span>
  )
}

// WebGL2 missing (some VMs, locked-down browsers): no dither, a plain dark backdrop instead
let GL2: boolean | null = null
const hasGL2 = () => (GL2 ??= !!document.createElement('canvas').getContext('webgl2'))
const IN_EASE = [0.16, 1, 0.3, 1] as const
// Opens by dithering the gradient in from the centre over the picker (about 0.9 s), the mark rising into focus as it
// lands, then the title and the rest; closes as the exact reverse. The gradient follows the cursor gently.
function Curtain({ show, title, step, done, total, children, onBack }: { show: boolean; title: string; step?: string; done?: number | null; total?: number | null; children?: ReactNode; onBack?: () => void }) {
  const [mounted, setMounted] = useState(show), reduce = useReducedMotion()
  useEffect(() => { if (show) { setMounted(true); return } const k = setTimeout(() => setMounted(false), 1700); return () => clearTimeout(k) }, [show])
  // while it dissolves, keep showing the last step: the agent clearing its status must not flash "Getting started"
  const last = useRef({ step, done, total }); if (show) last.current = { step, done, total }
  if (!show) ({ step, done, total } = last.current)
  if (!mounted) return null
  const value = total ? Math.min(1, ((done ?? 0) + 0.5) / total) : null
  // the exit is the entrance reversed: the gradient's clock runs back over 1.6 s, and each piece that came in over
  // [delay, delay + 0.7 s] goes out over [1.6 - delay - 0.7, 1.6 - delay], with the mirrored curve
  const OUT_EASE = [0.7, 0, 0.84, 0] as const, back = (delay: number) => Math.max(0, 1.6 - delay - 0.7)
  const rise = (delay: number) => ({ initial: reduce ? { opacity: 0 } : { opacity: 0, y: 10, filter: 'blur(8px)' }, animate: show ? { opacity: 1, y: 0, filter: 'blur(0px)' } : reduce ? { opacity: 0 } : { opacity: 0, y: 10, filter: 'blur(8px)' },
    transition: { duration: 0.7, delay: reduce ? 0 : show ? delay : back(delay), ease: show ? IN_EASE : OUT_EASE } })
  return createPortal(
    <div className="dark font-sans" role="status" aria-live="polite" style={{ position: 'fixed', inset: 0, zIndex: 200, pointerEvents: show ? 'auto' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', overflow: 'auto' }}>
      {!hasGL2() && <div aria-hidden style={{ position: 'absolute', inset: 0, background: '#120f1d', opacity: show ? 1 : 0, transition: 'opacity 600ms' }} />}
      <div aria-hidden style={{ position: 'absolute', inset: 0 }}><Grainient dither={show ? 1 : 0} ditherSeconds={0.9} colors={['#07070b', '#241a3d', '#c6a8ff', '#9ee7ff']} angle={35} speed={0.45} flow={0.6} grainAmount={0.07} interactive stir={0.5} clickSwirl={false} /></div>
      <div aria-hidden style={{ position: 'absolute', inset: 0, background: 'radial-gradient(55% 50% at 50% 50%, rgba(7,7,11,.66), rgba(7,7,11,.2) 70%, transparent)', opacity: show ? 1 : 0, transition: show ? 'opacity 700ms cubic-bezier(.16,1,.3,1) 250ms' : 'opacity 700ms cubic-bezier(.7,0,.84,0) 650ms' }} />
      <div style={{ position: 'relative', width: children ? 'min(620px, 92vw)' : 'min(440px, 88vw)', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '40px 0' }}>
        {/* Crucible's Sheen: a light pass crosses the mark every few seconds, the rim flashing and cooling */}
        <motion.div {...rise(0.32)} initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.86, filter: 'blur(12px)' }} animate={show ? { opacity: 1, scale: 1, filter: 'blur(0px)' } : reduce ? { opacity: 0 } : { opacity: 0, scale: 0.86, filter: 'blur(12px)' }}>
          <SheenMark interval={children ? 6 : 3.2} radius={20} className="p-0 bg-transparent" style={{ boxShadow: '0 14px 40px rgba(0,0,0,.45)' }}>
            <img src="https://magpieui.dev/magpie-icon.png" alt="Magpie" width={76} height={76} style={{ display: 'block', borderRadius: 19 }} />
          </SheenMark>
        </motion.div>
        <motion.h1 {...rise(0.46)} style={{ margin: '22px 0 0', fontSize: 26, lineHeight: 1.15, fontWeight: 600, letterSpacing: '-0.025em' }}>{title}</motion.h1>
        <motion.div {...rise(0.56)} style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {children ?? <>
            <p style={{ margin: '8px 0 0', minHeight: 21, fontSize: 15, color: 'rgba(255,255,255,.66)' }}>{step}</p>
            <div style={{ width: 280, marginTop: 22 }}><LiquidBar value={value} label={title} /></div>
            {onBack && <button onClick={onBack} style={{ marginTop: 26, border: 0, background: 'none', color: 'rgba(255,255,255,.5)', font: 'inherit', fontSize: 13, cursor: 'pointer' }}>Back to the picker</button>}
          </>}
        </motion.div>
      </div>
    </div>, document.body)
}

// Build it: Crucible's Sheen on a button. At rest a pass every few seconds; pressed, it restarts so a pass crosses
// straight away (the finale) while it presses in
function BuildButton({ firing, onClick }: { firing: boolean; onClick: () => void }) {
  return (
    <motion.button type="button" onClick={onClick} disabled={firing} whileTap={{ scale: 0.97 }} animate={firing ? { scale: [1, 0.97, 1.02, 1] } : { scale: 1 }} transition={{ duration: 0.6, ease: IN_EASE }}
      style={{ border: 0, padding: 0, background: 'none', borderRadius: 10, cursor: firing ? 'default' : 'pointer' }} className="outline-none focus-visible:ring-2 focus-visible:ring-white/70">
      <SheenMark key={firing ? 'fire' : 'rest'} interval={firing ? 3.2 : 5} radius={10} color="#ffffff" className="h-9 px-5 py-0 text-[13.5px] font-semibold text-[#0b0b10]" style={{ backgroundColor: '#e7e5ee', textShadow: '0 1px 0 rgba(255,255,255,.5)' }}>Build it</SheenMark>
    </motion.button>
  )
}

// Done: what will be built, a last word for the agent, then Build it. coss Dialog, card-style table, textarea, buttons.
function DoneSheet({ st, order, open, onBack, onBuild, who = 'Your agent' }: { who?: string; st: St; order: string[]; open: boolean; onBack: () => void; onBuild: (notes: string) => void }) {
  const [notes, setNotes] = useState(st.doneNotes ?? ''), [firing, setFiring] = useState(false)
  // the finale: Build it's sheen passes once (about 0.8 s), then the dialog hands over to the building screen
  const go = () => { if (firing) return; setFiring(true); setTimeout(() => { onBuild(notes); setFiring(false) }, 820) }
  const edits = Object.values(st.copy).reduce((n, c) => n + Object.keys(c).length, 0), moved = Object.keys(st.adjust).filter((k) => Object.values(st.picks).includes(k)).length
  const extra = [edits && edits + (edits === 1 ? ' text edit' : ' text edits'), moved && moved + (moved === 1 ? ' size or position change' : ' size and position changes'), Object.keys(st.order).length && 'your section order'].filter(Boolean) as string[]
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onBack() }}>
      <DialogPopup className="dark font-sans sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Build your design</DialogTitle>
          <DialogDescription>{who} builds these into your project with real content, phone layouts and keyboard support, then checks the result against what you approved here.</DialogDescription>
        </DialogHeader>
        <DialogPanel className="grid gap-4">
          <CardFrame className="w-full">
            <Table variant="card">
              <TableHeader><TableRow><TableHead>Section</TableHead><TableHead>Component</TableHead><TableHead className="text-right">Version</TableHead></TableRow></TableHeader>
              <TableBody>
                {order.map((n) => {
                  const slug = st.picks[n], x = list.find((t) => t.slug === slug), none = isNone(slug), pol = !!x?.Polished && !st.drafts.includes(slug)
                  return (
                    <TableRow key={n}>
                      <TableCell className="text-muted-foreground">{n}</TableCell>
                      <TableCell className={none ? 'text-muted-foreground' : 'font-medium'}>{none ? 'None' : x?.meta?.name ?? slug}{!none && x?.meta?.library && <div className="text-xs font-normal text-muted-foreground">{x.meta.library}</div>}</TableCell>
                      <TableCell className="text-right">{!none && <Badge variant="outline"><span aria-hidden className="size-1.5 rounded-full" style={{ background: x?.meta?.current ? '#a1a1aa' : pol ? TONES.polish.solid : TONES.refresh.solid }} />{x?.meta?.current ? 'Yours' : pol ? 'Polished' : 'Draft'}</Badge>}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardFrame>
          {extra.length > 0 && <p className="text-sm text-muted-foreground">Also included: {extra.join(', ')}.</p>}
          <div className="grid gap-2">
            <label htmlFor="magpie-final-notes" className="text-sm font-medium">Final notes <span className="font-normal text-muted-foreground">(optional)</span></label>
            <Textarea id="magpie-final-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything your agent should know before it builds" autoFocus
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) go() }} />
          </div>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />} disabled={firing}>Back</DialogClose>
          <BuildButton firing={firing} onClick={go} />
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  )
}

// ---------- the agent chat ----------
// While the agent works on a message, a word from this list shimmers in its place and changes every couple of
// seconds, the way Claude shows "Pondering…" (a magpie's version: it forages, it hoards shiny things)
const MULLING = ['Foraging', 'Rummaging', 'Pecking around', 'Eyeing shiny things', 'Hoarding', 'Scouting', 'Preening',
  'Sorting the trinkets', 'Nest-building', 'Hopping about', 'Squirrelling away', 'Pondering', 'Collecting', 'Polishing',
  'Tinkering', 'Turning it over', 'Weighing it up', 'Sizing it up', 'Cross-checking', 'Fluttering']
function Mulling() {
  const [i, setI] = useState(() => Math.floor(Math.random() * MULLING.length))
  useEffect(() => { const iv = setInterval(() => setI((k) => (k + 1 + Math.floor(Math.random() * (MULLING.length - 1))) % MULLING.length), 2400); return () => clearInterval(iv) }, [])
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={i} style={{ display: 'inline-block' }} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}>
        <ShinyText text={MULLING[i] + '…'} speed={2.2} color="rgba(255,255,255,.45)" shineColor="#ffffff" />
      </motion.span>
    </AnimatePresence>
  )
}
// Bottom right, under the sidebar: a pill that opens into a chat; opening it pushes the sidebar up. Your messages are
// `chat` requests; the agent answers with `preview.mjs reply <id> "<text>"` (or says something itself with `say`).
type ChatMsg = { id: string; from: 'you' | 'agent'; text: string; at: string; files?: string[] }
const CHAT_W = 336, CHAT_PILL = 44, CHAT_GAP = 12
// Under the sidebar when the screen has room for both (the sidebar keeps ~560 px for its section list), else in the
// bottom-left corner, where it pushes nothing (on short screens the list was squeezed out)
const CHAT_FULL = 460, chatSideFor = (h: number): 'right' | 'left' => (h - 40 - CHAT_GAP - CHAT_FULL >= 560 ? 'right' : 'left')
const chatH = (side: 'right' | 'left') => side === 'right' ? CHAT_FULL : Math.round(Math.min(CHAT_FULL, innerHeight - 32))
function AgentChat({ open, setOpen, msgs, busy, unread, onSend, onAttach, light, agent, side }: { side: 'right' | 'left'; agent: string; light: boolean; open: boolean; setOpen: (o: boolean) => void; msgs: ChatMsg[]; busy: boolean; unread: number; onSend: (text: string, files: string[]) => void; onAttach: () => Promise<string | void> }) {
  // the sidebar's own glass (and its denser version over light pages), as a layer behind the content; while typing it
  // redraws whole, like the sidebar's, or fullscreen Chromium on Linux leaves a band where the caret blinks
  const [typing, setTyping] = useState(false)
  const glassLayer = <div aria-hidden style={{ ...liquid, ...(light ? { background: 'linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,.03) 55%, rgba(255,255,255,.05)), rgba(18,18,24,.78)', backdropFilter: 'blur(22px) saturate(1.5)', WebkitBackdropFilter: 'blur(22px) saturate(1.5)' } : {}), textShadow: undefined, position: 'absolute', inset: 0, zIndex: -1, borderRadius: 'inherit', pointerEvents: 'none', transition: 'background .4s', animation: typing ? 'magpie-redraw .5s linear infinite alternate' : 'none' }} />
  // One frame that opens from the button into the window, anchored at the bottom right (a notch opening), and back.
  // The frame always has the window's size and a clip reveals it: no layout and no resizing of the blurred glass on
  // any frame (animating width/height redrew both every frame and felt laggy). Nothing inside is scaled: the
  // window's contents fade in once it has room, the button's label fades out first.
  const H = chatH(side), PILL_W = 158, ease = [0.32, 0.72, 0, 1] as const, edge = side === 'right' ? { right: 0 } : { left: 0 }
  // the button sits in the corner nearest the screen's edge; the clip opens from there
  const clip = (o: boolean) => o ? 'inset(0px 0px 0px 0px round 22px)' : side === 'right' ? `inset(${H - CHAT_PILL}px 0px 0px ${CHAT_W - PILL_W}px round 22px)` : `inset(${H - CHAT_PILL}px ${CHAT_W - PILL_W}px 0px 0px round 22px)`
  return (
    <motion.div data-tour="chat" className="dark font-sans" initial={false} animate={{ clipPath: clip(open) }} transition={{ duration: 0.42, ease }}
      onFocusCapture={(e) => setTyping(!!(e.target as HTMLElement).closest('textarea, input'))} onBlurCapture={() => setTyping(false)}
      style={{ position: 'fixed', [side]: 16, bottom: 16, width: CHAT_W, height: H, zIndex: 11, borderRadius: 22, isolation: 'isolate', overflow: 'hidden', color: '#fff', textShadow: liquid.textShadow, pointerEvents: 'none', willChange: 'clip-path' }}>
      <style>{'@keyframes magpie-redraw { from { opacity: 1 } to { opacity: .999 } }'}</style>
      {glassLayer}
      {/* both stay mounted: building the composer and messages as the animation starts cost frames; they only fade */}
      <>
        {(
          <motion.button key="pill" onClick={() => setOpen(true)} aria-label={'Ask ' + agent} tabIndex={open ? -1 : 0} aria-hidden={open} initial={false} animate={{ opacity: open ? 0 : 1 }} transition={open ? { duration: 0.1 } : { duration: 0.2, delay: 0.22 }}
            style={{ position: 'absolute', ...edge, bottom: 0, width: PILL_W, height: CHAT_PILL, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'none', border: 0, color: '#fff', cursor: 'pointer', font: '600 13px/1 inherit', pointerEvents: open ? 'none' : 'auto' }}>
            <MessageCircle size={15} style={{ opacity: 0.75 }} />Ask {agent}
            {unread > 0 && <span style={{ minWidth: 18, height: 18, padding: '0 5px', borderRadius: 9, background: TONES.polish.solid, color: '#0b0b10', font: '700 11px/18px inherit', textAlign: 'center' }}>{unread}</span>}
          </motion.button>
        )}
        {(
          <motion.div key="window" role="dialog" aria-label="Chat with your agent" aria-hidden={!open} inert={!open} initial={false} animate={{ opacity: open ? 1 : 0 }} transition={open ? { duration: 0.22, delay: 0.16 } : { duration: 0.12 }}
            style={{ position: 'absolute', ...edge, bottom: 0, width: CHAT_W, height: H, display: 'flex', flexDirection: 'column', pointerEvents: open ? 'auto' : 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 12px 10px 14px', borderBottom: '1px solid rgba(255,255,255,.07)' }}>
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14, fontWeight: 600 }}>{agent[0].toUpperCase() + agent.slice(1)}</div><div style={{ fontSize: 11.5, opacity: 0.55 }}>Questions and changes, right here</div></div>
            <button onClick={() => setOpen(false)} aria-label="Minimise" title="Minimise" style={{ width: 28, height: 28, borderRadius: 999, border: 0, background: 'rgba(255,255,255,.08)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><Minus size={14} /></button>
          </div>
          <div style={{ flex: 1, minHeight: 0 }}>
            {msgs.length === 0
              ? <div style={{ padding: '18px 16px', fontSize: 13, lineHeight: 1.5, color: 'rgba(255,255,255,.6)' }}>Ask why a component was picked, ask for a change to the whole page, or ask what's left. {agent} answers here.</div>
              : <MessageScrollerProvider autoScroll><MessageScroller className="h-full"><MessageScrollerViewport aria-label="Messages"><MessageScrollerContent className="p-3">
                  {msgs.map((m) => (
                    <MessageScrollerItem key={m.id} messageId={m.id}>
                      <Message align={m.from === 'you' ? 'end' : 'start'}><MessageContent><Bubble variant="muted" className={m.from === 'you' ? '[--bubble-bg:rgba(198,168,255,0.22)] [--bubble-fg:#f6f2ff]' : '[--bubble-bg:rgba(255,255,255,0.07)] [--bubble-fg:#e9e9ee]'}><BubbleContent>{m.text}{m.files?.length ? <span style={{ display: 'block', marginTop: 4, fontSize: 11.5, opacity: 0.6 }}>{m.files.length === 1 ? '1 screenshot' : m.files.length + ' screenshots'}</span> : null}</BubbleContent></Bubble></MessageContent></Message>
                    </MessageScrollerItem>
                  ))}
                  {busy && <MessageScrollerItem messageId="typing"><Message align="start"><MessageContent><Bubble variant="muted" className="[--bubble-bg:rgba(255,255,255,0.07)] [--bubble-fg:#e9e9ee]"><BubbleContent><Mulling /></BubbleContent></Bubble></MessageContent></Message></MessageScrollerItem>}
                </MessageScrollerContent></MessageScrollerViewport></MessageScroller></MessageScrollerProvider>}
          </div>
          <div style={{ padding: 12, paddingTop: 6 }}>
            {/* the Refresh button's beam, running round the composer */}
            <BorderBeam active={open} size="sm" borderRadius={16} className="block w-full">
              <PromptBar placeholder={'Ask ' + agent + ' anything'} models={[]} efforts={[]} commands={[]} sources={[]} background="rgba(255,255,255,.06)" color="#ffffff" menuBackground="#17161d" sparkColor="#c6a8ff" width={CHAT_W - 24} radius={16}
                onSend={(text, d) => onSend(text, d.attachments)} onAttach={onAttach} />
            </BorderBeam>
          </div>
          </motion.div>
        )}
      </>
    </motion.div>
  )
}

function Picker() {
  useDataV() // new options and pages arrive without a reload
  const [st, setSt] = useState<St>(EMPTY), stRef = useRef(st)
  REQS.current = st.requests // polishDone reads it
  const update = (f: (s: St) => St) => { const n = f(stRef.current); if (n === stRef.current) return; stRef.current = n; setSt(n); persist(n, rescue) }
  // A refused save (a stale tab, an update underneath) takes the file's state, but never drops what the user just asked
  // for: requests the file doesn't have yet (a chat message, a refresh, a polish) are added back and saved again.
  const rescue = (d: any) => {
    const mine = stRef.current.requests; load(d)
    const have = new Set(stRef.current.requests.map((r) => r.id)), lost = mine.filter((r) => !have.has(r.id))
    if (lost.length) update((s0) => ({ ...s0, requests: [...s0.requests, ...lost] }))
  }
  const restored = useRef(false)
  const load = (d: any) => {
    rev.current = d?.rev ?? ''; const s = fromFile(d), r = fillUp(resolveWaiting(s)); stRef.current = r; setSt(r); if (r !== s) persist(r, load)
    // first load: show the option the user was looking at in each section before the reload
    if (!restored.current) { restored.current = true; const cur = ui0.cur ?? {}; setIdx(Object.fromEntries(parts.map((n) => [n, Math.max(0, visibleOf(r, n).findIndex((x) => x.slug === cur[n]))]))) }
  }
  // once, even though React's dev mode runs effects twice (two loads would race their saves into a 409)
  const fetched = useRef(false)
  useEffect(() => { if (fetched.current) return; fetched.current = true; fetch('/__magpie/picks').then((r) => r.json()).then(load).catch(() => {}) }, [])
  // new options landed (hot-swapped, no reload): sections waiting for them fill up, as on a fresh load
  const dataV = DATA_V
  useEffect(() => { if (!fetched.current || !dataV) return; update((st0) => fillUp(resolveWaiting(st0))) }, [dataV])
  // what the agent is doing right now, per section
  const [status, setStatus] = useState<Record<string, { kind: string; step: string; done: number | null; total: number | null }>>({})
  const [answers, setAnswers] = useState<Record<string, Record<string, string>>>({})
  const [confirming, setConfirming] = useState(false), [hideBuild, setHideBuild] = useState(false), [statusSeen, setStatusSeen] = useState(false)
  const [seenBuilt, setSeenBuilt] = useState(() => localStorage.getItem('magpie-built-seen') ?? '')
  // the agent chat: open or not (kept in the browser), its messages from the chat requests and the agent's replies
  const [chatOpen, setChatOpenRaw] = useState(() => localStorage.getItem('magpie:chat-open') === '1')
  const setChatOpen = (o: boolean) => { setChatOpenRaw(o); localStorage.setItem('magpie:chat-open', o ? '1' : '0'); if (o) { localStorage.setItem('magpie:chat-seen', String(Date.now())) } }
  const chatFiles = useRef<Record<string, string>>({})
  useEffect(() => {
    const tick = () => { fetch('/__magpie/status').then((r) => r.json()).then((x) => { setStatus(x); setStatusSeen(true) }).catch(() => {}); fetch('/__magpie/answers').then((r) => r.json()).then((a) => { if (JSON.stringify(a) !== JSON.stringify(ANSWERS.current)) { ANSWERS.current = a; setAnswers(a) } }).catch(() => {}) }
    tick(); const iv = setInterval(tick, 1000); return () => clearInterval(iv)
  }, [])
  // A refresh waits for n new options, but the agent may find fewer. When it clears the section's progress (the last step
  // of every refresh) the refresh is over: stop waiting and keep what arrived. If it forgets: a section whose refresh
  // request is answered stops waiting after 5 s without progress, any section after 90 s, so "Finding 1 more" can't hang.
  const hadStatus = useRef<Record<string, boolean>>({}), lastNews = useRef<Record<string, number>>({})
  useEffect(() => { for (const n of Object.keys(stRef.current.waiting)) if (DATA_V) lastNews.current[n] = Date.now() }, [dataV])
  useEffect(() => {
    const ended: string[] = []
    for (const n of Object.keys(stRef.current.waiting)) {
      // answered = the refresh request for this section is closed (new options landed); arrived options join `known`,
      // so they can't be told apart from the old ones here
      const answered = stRef.current.requests.some((r) => r.part === n && r.kind === 'refresh') && !openReq(stRef.current, n, 'refresh')
      lastNews.current[n] ??= Date.now()
      if (status[n]) { hadStatus.current[n] = true; continue }
      const quiet = Date.now() - (lastNews.current[n] ?? Date.now())
      if (hadStatus.current[n] || (answered && quiet > 5000) || quiet > 90000) ended.push(n)
    }
    for (const n of Object.keys(hadStatus.current)) if (!status[n] && !stRef.current.waiting[n]) delete hadStatus.current[n]
    if (ended.length) { for (const n of ended) delete hadStatus.current[n]; update((st0) => { const waiting = { ...st0.waiting }; for (const n of ended) delete waiting[n]; return { ...st0, waiting } }) }
  }, [status])
  // the chat, oldest first: your messages are chat requests; the agent's are replies to them, or things it says itself
  const chatMsgs: ChatMsg[] = useMemo(() => {
    const out: ChatMsg[] = []
    for (const r of st.requests) if (r.kind === 'chat') {
      out.push({ id: r.id, from: 'you', text: r.text ?? '', at: r.at, files: r.attachments?.length ? r.attachments : undefined })
      const a = answers[r.id] as any; if (a?.reply) out.push({ id: r.id + ':reply', from: 'agent', text: a.reply, at: a.at ?? r.at })
    }
    for (const [k, a] of Object.entries(answers as Record<string, any>)) if (k.startsWith('say:') && a?.reply) out.push({ id: k, from: 'agent', text: a.reply, at: a.at ?? '' })
    return out.sort((x, y) => x.at.localeCompare(y.at))
  }, [st.requests, answers])
  const chatBusy = st.requests.some((r) => r.kind === 'chat' && reqOpen(r))
  const chatSeen = Number(localStorage.getItem('magpie:chat-seen') || 0)
  const chatUnread = chatOpen ? 0 : chatMsgs.filter((m) => m.from === 'agent' && Date.parse(m.at) > chatSeen).length
  const sendChat = (text: string, names: string[]) => {
    const attachments = names.map((n) => chatFiles.current[n]).filter(Boolean)
    if (!text && !attachments.length) return
    // the conversation so far goes with it (last 8 messages), so an agent that just compacted or started fresh follows the thread
    const history = chatMsgs.slice(-8).map((m) => ({ from: m.from, text: m.text }))
    update((s0) => ({ ...s0, requests: [...s0.requests, { ...reqFor(s0, '(chat)', 'chat', 0), id: 'chat:' + Date.now(), kind: 'chat', text, attachments, history } as Req] }))
  }
  const attachChat = () => new Promise<string | void>((done) => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'
    inp.onchange = () => { const f = inp.files?.[0]; if (!f) return done(); fetch('/__magpie/upload?name=' + encodeURIComponent(f.name || 'screenshot.png'), { method: 'POST', body: f }).then((r) => r.json()).then((d) => { if (d.path) { chatFiles.current[f.name] = d.path; done(f.name) } else done() }).catch(() => done()) }
    inp.click()
  })
  // the chat's room at the bottom right: the sidebar centres in what's left above it
  const [chatSide, setChatSide] = useState(() => chatSideFor(innerHeight))
  useEffect(() => { const r = () => setChatSide(chatSideFor(innerHeight)); addEventListener('resize', r); return () => removeEventListener('resize', r) }, [])
  // on the right it takes its room from under the sidebar; on the left it takes none
  const chatRoom = chatSide === 'right' ? (chatOpen ? chatH('right') : CHAT_PILL) + CHAT_GAP : 0
  // the user's own agent by name (Claude, Codex...), as Magpie's commands report it; "your agent" when unknown
  const agentName: string = (status as any).__agent?.name || ''
  // answered copy goes onto the page once, typed in
  const [fresh, setFresh] = useState<string[]>([]), applied = useRef(new Set<string>())
  useEffect(() => {
    for (const r of stRef.current.requests) {
      if (r.kind !== 'copy' || !answers[r.id] || applied.current.has(r.id)) continue
      applied.current.add(r.id)
      const pg = (r as any).scene ?? page, a = answers[r.id]
      update((s) => ({ ...s, copy: { ...s.copy, [pg]: { ...(s.copy[pg] ?? {}), ...a } } }))
      setFresh((f) => [...f, ...Object.keys(a)]); setTimeout(() => setFresh((f) => f.filter((x) => !(x in a))), 4000)
    }
  }, [answers, st.requests.length])

  const [part, setPart] = useState(ui0.part && parts.includes(ui0.part) ? ui0.part : parts[0]), [idx, setIdx] = useState<Record<string, number>>({})
  // a picker that opened empty (the loading screen) has no section yet: take the first one when options land
  useEffect(() => { if (parts.length && !parts.includes(part)) setPart(parts[0]) }, [dataV, part])
  const [only, setOnly] = useState(false), [grid, setGrid] = useState(false), [nonce, setNonce] = useState(0)
  const [gpuOk, setGpuOk] = useState<boolean | null>(null)
  useEffect(() => { webGPU.then(setGpuOk) }, [])
  const [view, setView] = useState<'site' | 'bare'>(scenes.length ? ui0.view ?? 'site' : 'bare')
  const [collapsed, setCollapsed] = useState(!!ui0.collapsed), [near, setNear] = useState(false)
  // ---- the tour: once on first use, and from the Tour button any time ----
  const TOURED = 'magpie:toured'
  const [tourOpen, setTourOpen] = useState(false), [tourStep, setTourStep] = useState(0), [tourBox, setTourBox] = useState<HTMLDivElement | null>(null)
  const openTour = () => { setCollapsed(false); setTourStep(0); setTourOpen(true) }
  // things on the page live in the frame: an invisible stand-in over them gives the tour something to point at
  const onPage = (find: (doc: Document) => Element | null) => () => {
    const f = sceneRef.current, doc = f?.contentDocument, el = doc && find(doc); if (!f || !el) return null
    el.scrollIntoView({ block: 'center' })
    const fr = f.getBoundingClientRect(), r = el.getBoundingClientRect()
    let px = document.getElementById('magpie-tour-spot') as HTMLDivElement | null
    if (!px) { px = document.createElement('div'); px.id = 'magpie-tour-spot'; Object.assign(px.style, { position: 'fixed', pointerEvents: 'none' }); document.body.appendChild(px) }
    Object.assign(px.style, { left: fr.left + r.left + 'px', top: fr.top + Math.max(0, r.top) + 'px', width: Math.min(r.width, fr.width - r.left) + 'px', height: Math.min(r.height, fr.height - Math.max(0, r.top)) + 'px' })
    return px
  }
  const inSide = (sel: string) => () => asideRef.current?.querySelector(sel) as HTMLElement | null
  // the whole page, left of the sidebar: the rough-draft step points at all of it
  const wholePage = () => {
    const f = sceneRef.current; if (!f) return null
    const fr = f.getBoundingClientRect(), right = Math.min(fr.right, (asideRef.current?.getBoundingClientRect().left ?? fr.right) - 24)
    let px = document.getElementById('magpie-tour-spot') as HTMLDivElement | null
    if (!px) { px = document.createElement('div'); px.id = 'magpie-tour-spot'; Object.assign(px.style, { position: 'fixed', pointerEvents: 'none' }); document.body.appendChild(px) }
    Object.assign(px.style, { left: fr.left + 24 + 'px', top: fr.top + 24 + 'px', width: right - fr.left - 48 + 'px', height: fr.height - 48 + 'px' })
    return px
  }
  const stage = (n: number, name: string, text: string) => <li style={{ display: 'flex', gap: 8, marginTop: 6 }}><b style={{ flex: 'none', width: 16, color: '#fff' }}>{n}</b><span><b style={{ color: '#fff', fontWeight: 600 }}>{name}.</b> {text}</span></li>
  const polishBtn = () => [...(asideRef.current?.querySelectorAll('button') ?? [])].find((b) => /^Polish/.test(b.textContent?.trim() ?? '')) ?? null
  const TOUR: TourStep[] = [
    { title: 'Welcome to Magpie', content: 'This is your page with every section filled in from real component libraries. Here is how to make it yours, in about a minute.' },
    { target: wholePage, side: 'right', title: 'Everything here is a rough draft', content: <>
      <span>Each section shows a real component, only roughly fitted to your site. You make it yours in three steps:</span>
      <ol style={{ listStyle: 'none', padding: 0, margin: '4px 0 0' }}>
        {stage(1, 'Pick', 'Choose the components you can picture working with your own branding.')}
        {stage(2, 'Polish', 'Your agent fits the ones you picked properly, until they look right.')}
        {stage(3, 'Done', 'Once you have them all, your agent builds them into your project and refines them.')}
      </ol>
    </> },
    { target: inSide('[data-tour="sections"]'), side: 'left', title: 'Your sections', content: 'Each section of the page has a list of real components to choose from. Click a section to jump to it.' },
    { target: onPage((d) => d.querySelector('[data-magpie-slot]')), side: 'bottom', title: 'Flip through them on the page', content: 'Hover a section for its controls: the arrows flip through options, Adjust moves and resizes it, Mark up lets you draw notes for your agent.' },
    { target: inSide('[data-tour="keep"]'), side: 'left', title: 'Keep what you like', content: 'Lock the options you like so a refresh keeps them. Use component makes one this section\'s pick.' },
    { target: inSide('[data-tour="refresh"]'), side: 'left', title: 'Refresh the rest', content: 'Swaps every option you haven\'t locked for new ones. Your agent keeps finding more in the background.' },
    { target: polishBtn, side: 'left', title: 'Polish the one you want', content: 'Your agent fits it properly to your site, with your content, colours and details. Add notes, mark up the page or paste screenshots first, and they go with it.' },
    { target: inSide('[data-tour="sections"]'), side: 'left', title: 'Keep going while it works', content: 'A polish takes a few minutes, so move on to the next section. Everything your agent is doing queues at the bottom of this panel, and new options pop in without a reload.' },
    { target: onPage((d) => [...d.querySelectorAll('[data-section] p, [data-section] h2')].find((e) => (e.textContent ?? '').trim().length > 20 && !e.closest('[data-magpie-slot]')) ?? null), side: 'bottom', title: 'Edit the words', content: 'Click any text on the page to change it, or use Write to have your agent rewrite it, shorter or more human.' },
    { target: inSide('[data-tour="structure"]'), side: 'left', title: 'Shape the page', content: 'Add a section anywhere, drag sections into a new order, or add a whole page with + Page at the top.' },
    { target: () => { const c = document.querySelector('[data-tour="chat"]') as HTMLElement | null; const b = c?.querySelector('button[aria-label^="Ask"]') as HTMLElement | null; return chatOpen ? c : b ?? c }, side: 'left', title: 'Ask ' + (agentName || 'your agent'),
      content: 'Questions about your page ("why this one?") or a change to all of it ("make it calmer"). ' + (agentName || 'Your agent') + ' answers here and does the work, and you can keep picking meanwhile.' },
    { target: inSide('[data-tour="done"]'), side: 'left', title: 'Done', content: 'When every section has a pick (or No component), press Done and add any last notes. Your agent builds it into your project with real content, phone layouts and keyboard support, then checks it against what you approved here.' },
  ]
  // while a section is being adjusted the sidebar slides away, so it never covers the section's handles
  const [adjusting, setAdjusting] = useState(false), railAway = collapsed || adjusting
  const [typingHere, setTypingHere] = useState(false) // a text box in the sidebar has focus (see the glass layer)
  // On a light page the sidebar's thin glass washes out: look at the page behind the sidebar and give the glass more
  // body when it's light (most small-business sites are)
  const [lightBehind, setLightBehind] = useState(false), asideRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const check = () => {
      const f = sceneRef.current, a = asideRef.current, doc = f?.contentDocument; if (!f || !a || !doc) return
      const fr = f.getBoundingClientRect(), ar = a.getBoundingClientRect(), lum: number[] = []
      for (const [px, py] of [[0.2, 0.25], [0.5, 0.5], [0.8, 0.75]]) {
        let el = doc.elementFromPoint(ar.left + ar.width * px - fr.left, ar.top + ar.height * py - fr.top) as HTMLElement | null
        for (; el; el = el.parentElement) { const c = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)?.map(Number); if (c && (c.length < 4 || c[3] > 0.5)) { lum.push((0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255); break } }
      }
      if (lum.length) setLightBehind(lum.reduce((x, y) => x + y, 0) / lum.length > 0.55)
    }
    check(); const iv = setInterval(check, 1500); return () => clearInterval(iv)
  }, [])
  // swapped-out options, shown folded at the end of each section's list
  const [showRemoved, setShowRemoved] = useState<Record<string, boolean>>({})
  const scrollY0 = useRef(ui0.scroll ?? 0)
  const sceneRef = useRef<HTMLIFrameElement>(null), railRef = useRef<HTMLDivElement>(null)
  // pages: one scene each. The sidebar lists the sections on the page being viewed.
  const [page, setPage] = useState(() => scenes.some((x) => x.name === ui0.page) ? ui0.page! : scenes[0]?.name ?? '')
  const [sceneParts, setSceneParts] = useState<Record<string, string[]>>({})
  const [sceneBlocks, setSceneBlocks] = useState<Record<string, { id: string; parts: string[] }[]>>({})
  const [rearranging, setRearranging] = useState(false)
  // adding a section or a page: a short composer under the list or the page switcher
  const [adding, setAdding] = useState<'section' | 'page' | null>(null), [addText, setAddText] = useState('')

  const visible = (n: string) => visibleOf(st, n)
  const lockedIn = visible(part).filter((t) => st.locks.includes(t.slug))
  const shown = only && lockedIn.length ? lockedIn : visible(part)
  const i = Math.max(0, Math.min(idx[part] ?? 0, shown.length - 1)), t = shown[i]
  const setI = (f: (k: number) => number) => setIdx((m) => ({ ...m, [part]: (f(m[part] ?? 0) + shown.length) % shown.length }))
  // choosing a section in the sidebar (or with ↑ ↓) brings it into view on the page; hovering the page never scrolls it
  const [menuKey, setMenuKey] = useState(0) // re-opens the current section after a click closed it
  const showInPage = (n: string) => sceneRef.current?.contentWindow?.postMessage({ type: 'magpie:show', part: n }, '*')
  const goTo = (slug: string) => { const tt = list.find((x) => x.slug === slug); if (!tt) return; const n = partOf(tt); setPart(n); setOnly(false); setIdx((m) => ({ ...m, [n]: visibleOf(stRef.current, n).findIndex((x) => x.slug === slug) })) }

  const lock = (slug: string) => update((s) => ({ ...s, locks: s.locks.includes(slug) ? s.locks.filter((x) => x !== slug) : [...s.locks, slug] }))
  const use = (slug: string) => {
    const n = partOf(list.find((x) => x.slug === slug) ?? {})
    update((s) => { const p = { ...s.picks }; if (p[n] === slug) delete p[n]; else p[n] = slug; return { ...s, picks: p } })
    const next = parts.find((x) => x !== n && !stRef.current.picks[x]); if (next && view === 'bare' && stRef.current.picks[n] === slug) setTimeout(() => { setPart(next); setOnly(false) }, 450)
  }
  // after a refresh, show the first new option straight away
  const refresh = (ns: string[]) => {
    const before = Object.fromEntries(ns.map((n) => [n, visibleOf(stRef.current, n).map((x) => x.slug)]))
    update((s) => ns.reduce(refreshPart, s))
    setIdx((m) => { const o = { ...m }; for (const n of ns) { const v = visibleOf(stRef.current, n), k = v.findIndex((x) => !before[n].includes(x.slug)); if (k >= 0) o[n] = k } return o })
  }
  const finish = () => { if (!stRef.current.done) setConfirming(true); else setHideBuild(false) }
  ACTIONS.current = { refreshPart: () => refresh([part]), refreshAll: () => refresh(parts), componentView: () => setView('bare') }
  // ✦ Write panel, opened from the page
  const [writeAsk, setWriteAsk] = useState<any>(null), writeAskRef = useRef<any>(null); writeAskRef.current = writeAsk
  const [writeScope, setWriteScope] = useState<'This text' | 'Whole section'>('This text'), [writeSay, setWriteSay] = useState('')
  const closeWrite = () => { setWriteAsk(null); sceneRef.current?.contentWindow?.postMessage({ type: 'magpie:ask-closed' }, '*') }
  const sendWrite = (pick?: string) => {
    const a = writeAskRef.current; if (!a) return
    const targets = writeScope === 'Whole section' ? a.whole : a.text
    update((s) => ({ ...s, requests: [...s.requests, { ...reqFor(s, '(copy)', 'copy', 0), id: 'copy:' + Date.now(), kind: 'copy', scene: a.scene, section: a.section, scope: writeScope === 'Whole section' ? 'section' : 'text', targets, instruction: [pick, writeSay.trim()].filter(Boolean).join('. '), had: 0, exclude: [], keep: [] } as Req] }))
    closeWrite()
  }
  const [notes, setNotes] = useState(''), [asking, setAsking] = useState(false)
  useEffect(() => { if (t) { const k = setTimeout(() => { markSeen(t.slug); setSeenTick((n) => n + 1) }, 1200); return () => clearTimeout(k) } }, [t?.slug])
  const [, setSeenTick] = useState(0)
  // screenshots for a polish: uploaded to out/attachments/ for the agent to read
  const [files, setFiles] = useState<{ path: string; name: string; size: number }[]>([]), fileInput = useRef<HTMLInputElement>(null)
  const attach = (fs: File[]) => fs.forEach((f) => fetch('/__magpie/upload?name=' + encodeURIComponent(f.name || 'screenshot.png'), { method: 'POST', body: f })
    .then((r) => r.json()).then((d) => d.path && setFiles((x) => [...x, { path: d.path, name: f.name || 'screenshot.png', size: f.size }])).catch(() => {}))
  const [skipMarks, setSkipMarks] = useState<string[]>([]) // marks taken out of this polish (they stay on the page)
  useEffect(() => { setAsking(false); setSkipMarks([]) }, [t?.slug])
  const polish = (slug: string) => {
    const n = partOf(list.find((x) => x.slug === slug) ?? {})
    update((s) => ({ ...s, drafts: s.drafts.filter((x) => x !== slug), requests: [...s.requests, { ...reqFor(s, n, 'polish', 1), id: n + ':polish:' + Date.now(), slug, notes: notes.trim() || undefined, attachments: files.map((f) => f.path), marks: (s.marks[slug] ?? []).filter((mk) => !skipMarks.includes(mk.id)).length ? (s.marks[slug] ?? []).filter((mk) => !skipMarks.includes(mk.id)) : undefined }] }))
    setNotes(''); setFiles([]); setSkipMarks([])
  }

  useEffect(() => {
    if (!restored.current) return
    const cur = Object.fromEntries(parts.map((n) => [n, visibleOf(stRef.current, n)[idx[n] ?? 0]?.slug ?? '']))
    localStorage.setItem(UI_KEY, JSON.stringify({ ...readUI(), part, cur, view, collapsed, page }))
  }, [part, JSON.stringify(idx), view, collapsed, st, page])
  const firstOf = (n: string) => visible(n)[0]?.slug ?? ''
  const sel = Object.fromEntries(parts.map((n) => [n, n === part && t ? t.slug : st.picks[n] ?? visible(n)[idx[n] ?? 0]?.slug ?? firstOf(n)]))
  const selKey = JSON.stringify(sel)
  // the page's blocks in the user's order (natural order until they rearrange); new blocks keep their place
  const natural = (sceneBlocks[page] ?? []).map((b) => b.id), saved = (st.order[page] ?? []).filter((x) => natural.includes(x))
  const blockIds = [...saved, ...natural.filter((x) => !saved.includes(x))]
  const blocks = blockIds.map((id) => (sceneBlocks[page] ?? []).find((b) => b.id === id)!)
  const sceneSrc = useMemo(() => page ? '?scene=' + page + '&sel=' + encodeURIComponent(selKey) : '', [page])
  const pushSel = () => sceneRef.current?.contentWindow?.postMessage({ type: 'magpie:sel', sel, focus: part, adjust: st.adjust, chrome: !collapsed, locks: st.locks, picks: st.picks, drafts: st.drafts, marks: st.marks, order: blockIds, rearrange: rearranging, copy: st.copy[page] ?? {},
    writing: st.requests.filter((r) => r.kind === 'copy' && reqOpen(r)).flatMap((r) => (r.targets ?? []).map((x) => x.orig)), fresh }, '*')
  useEffect(pushSel, [selKey, part, view, collapsed, JSON.stringify(st.adjust), JSON.stringify(st.locks), JSON.stringify(st.picks), JSON.stringify(st.drafts), JSON.stringify(st.marks), JSON.stringify(st.order), rearranging, JSON.stringify(sceneBlocks), JSON.stringify(st.copy), JSON.stringify(answers), fresh.length, st.requests.length])

  // the collapse arrow appears when the pointer comes within reach of the sidebar
  const nearAt = (x: number, y: number) => {
    const r = railRef.current?.getBoundingClientRect(); if (!r) return false
    return collapsed ? x > innerWidth - 90 : x > r.left - 90 && y > r.top - 40 && y < r.bottom + 40
  }
  const nearRef = useRef(false)
  const pointer = (x: number, y: number) => { const v = nearAt(x, y); if (v !== nearRef.current) { nearRef.current = v; setNear(v) } }
  useEffect(() => { const m = (e: PointerEvent) => pointer(e.clientX, e.clientY); addEventListener('pointermove', m); return () => removeEventListener('pointermove', m) })

  const keyRef = useRef<(k: string) => void>(() => {})
  useEffect(() => {
    const f = (e: MessageEvent) => {
      const d = e.data || {}
      if (d.type === 'magpie:scene-ready' && d.scene) { setSceneParts((m) => ({ ...m, [d.scene]: d.parts || [] })); setSceneBlocks((m) => ({ ...m, [d.scene]: d.sections || [] })) }
      if (d.type === 'magpie:scene-ready' && !localStorage.getItem('magpie:toured')) setTimeout(() => { if (!localStorage.getItem('magpie:toured')) { localStorage.setItem('magpie:toured', 'shown'); openTour() } }, 1200)
      if (d.type === 'magpie:scene-ready') { pushSel(); sceneRef.current?.contentWindow?.postMessage({ type: 'magpie:scrollTo', y: scrollY0.current }, '*') }
      if (d.type === 'magpie:scroll') { scrollY0.current = d.y; localStorage.setItem(UI_KEY, JSON.stringify({ ...readUI(), scroll: d.y })) }
      if (d.type === 'magpie:focus' || d.type === 'magpie:hover') { setPart(d.part); setOnly(false) }
      if (d.type === 'magpie:flip') { const n = visibleOf(stRef.current, d.part).length || 1; setPart(d.part); setOnly(false); setIdx((m) => ({ ...m, [d.part]: ((m[d.part] ?? 0) + d.dir + n) % n })) }
      if (d.type === 'magpie:key') keyRef.current(d.key)
      if (d.type === 'magpie:pointer') pointer(d.x, d.y)
      if (d.type === 'magpie:editing') setAdjusting(!!d.on)
      if (d.type === 'magpie:adjust' && d.slug) update((s) => ({ ...s, adjust: { ...s.adjust, [d.slug]: d.adj } }))
      if (d.type === 'magpie:ask') { setWriteAsk({ ...d, y0: scrollY0.current }); setWriteScope('This text'); setWriteSay('') }
      // the panel sits next to the text: a real scroll away closes it, a nudge doesn't
      if (d.type === 'magpie:scroll' && writeAskRef.current && Math.abs(d.y - writeAskRef.current.y0) > 120) closeWrite()
      if (d.type === 'magpie:write' && d.scene) update((s) => ({ ...s, requests: [...s.requests, { ...reqFor(s, '(copy)', 'copy', 0), id: 'copy:' + Date.now(), kind: 'copy', scene: d.scene, section: d.section, scope: d.scope, targets: d.targets, instruction: d.instruction, had: 0, exclude: [], keep: [] } as Req] }))
      if (d.type === 'magpie:copy' && d.scene) update((s) => { const c = { ...(s.copy[d.scene] ?? {}) }; if (d.to === d.from) delete c[d.from]; else c[d.from] = d.to; return { ...s, copy: { ...s.copy, [d.scene]: c } } })
      if (d.type === 'magpie:marks' && d.slug) update((s) => ({ ...s, marks: { ...s.marks, [d.slug]: d.marks } }))
      if (d.type === 'magpie:draft' && d.slug) update((s) => ({ ...s, drafts: d.draft ? [...new Set([...s.drafts, d.slug])] : s.drafts.filter((x) => x !== d.slug) }))
    }
    addEventListener('message', f); return () => removeEventListener('message', f)
  })
  keyRef.current = (key: string) => onKey({ key } as KeyboardEvent)
  function onKey(e: KeyboardEvent) {
    if ((e.target as HTMLElement | null)?.closest?.('input, textarea')) return
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (k === 's') { setView((v) => (v === 'site' || !scenes.length ? 'bare' : 'site')); return }
    if (k === 'c' && view === 'site') { setCollapsed((c) => !c); return }
    if (k === 'ArrowRight') setI((x) => x + 1); else if (k === 'ArrowLeft') setI((x) => x - 1)
    else if (k === 'ArrowDown' || k === 'ArrowUp') { const j = parts.indexOf(part) + (k === 'ArrowDown' ? 1 : -1), n = parts[(j + parts.length) % parts.length]; setPart(n); setOnly(false); showInPage(n) }
    else if (k === 'l' || k === 'h') t && lock(t.slug); else if (k === 'g') setGrid((g) => !g)
    else if (k === 'r') setNonce((n) => n + 1); else if (k === 'Enter') t && use(t.slug)
  }
  useEffect(() => { addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey) })
  // the long jobs: setting up the first look, building after Done, and what was built
  const setup = status.__setup, build = status.__build, built = (status as any).__built as Built | undefined
  const empty = !list.some((x) => !isNone(x.slug))
  const builtNow = !!built && (!st.doneAt || !built.at || built.at >= st.doneAt)
  // sections in the order they sit on the pages (after Rearrange), for the Done summary
  const pageOrder: string[] = []
  for (const sc of scenes) {
    const blocks = sceneBlocks[sc.name] ?? [], ids = st.order[sc.name] ?? [], at = (id: string) => (ids.indexOf(id) + 1) || 1e3
    for (const b of [...blocks].sort((x, y) => at(x.id) - at(y.id))) for (const n of b.parts) if (parts.includes(n) && !pageOrder.includes(n)) pageOrder.push(n)
  }
  for (const n of parts) if (!pageOrder.includes(n)) pageOrder.push(n)
  const overlays = <>
    <Curtain show={!st.done && (!!setup || (empty && statusSeen))} title="Finding your components" step={setup?.step ?? 'Getting started'} done={setup?.done} total={setup?.total} />
    <Curtain show={st.done && !!st.doneAt && !builtNow && !hideBuild} title="Building your design" step={build?.step ?? 'Your agent is starting'} done={build?.done} total={build?.total} onBack={() => setHideBuild(true)} />
    <Curtain show={st.done && builtNow && seenBuilt !== built?.at} title="Built">
      <p style={{ margin: '8px 0 0', fontSize: 15, color: 'rgba(255,255,255,.72)', maxWidth: 480 }}>{built?.summary ?? 'Your design is in your project.'}</p>
      {!!built?.changes?.length && <div style={{ width: '100%', display: 'grid', gap: 8, marginTop: 22, textAlign: 'left' }}>
        {built.changes.map((c, k) => <TaskCard key={k} label={c.what} meta={c.where} state="done" className="max-w-none bg-[#0d0c12]/80 backdrop-blur-md" />)}
      </div>}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
        <Button variant="ghost" onClick={() => { localStorage.setItem('magpie-built-seen', built?.at ?? '1'); setSeenBuilt(built?.at ?? '1') }}>Back to the picker</Button>
        {built?.url && <Button render={<a href={built.url} target="_blank" rel="noreferrer" />}>Open it</Button>}
      </div>
    </Curtain>
    {(confirming || st.done === false) && <DoneSheet who={agentName || undefined} st={st} order={pageOrder} open={confirming} onBack={() => setConfirming(false)} onBuild={(n) => { setConfirming(false); setHideBuild(false); update((s) => ({ ...s, done: true, doneNotes: n.trim() || undefined, doneAt: new Date().toISOString() })) }} />}
  </>
  if (!t) return overlays
  const m = t.meta ?? {}, nPicked = parts.filter((n) => st.picks[n]).length
  const inUse = st.picks[part] === t.slug, locked = st.locks.includes(t.slug), waiting = st.waiting[part]?.n ?? 0
  const taste = tasteOf(st)
  const busy = (n: string) => status[n]?.kind ?? st.requests.find((r) => r.part === n && reqOpen(r))?.kind
  const sectionLabel = (n: string) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>{n}{st.picks[n] && <Check size={13} color={TONES.use.solid} aria-label="chosen" />}
    {busy(n) && <span title={KIND_LABEL[busy(n)!]} className="animate-pulse" style={{ width: 7, height: 7, borderRadius: 9, background: toneOf(busy(n)!).solid, display: 'inline-block' }} />}</span>
  // "Removed (n)", folded; open it to bring one back with a click
  const removedRows = (n: string) => {
    const gone = inPart(n).filter((x) => st.gone.includes(x.slug)); if (!gone.length) return []
    const open = !!showRemoved[n]
    return [
      { value: 'removed:' + n, label: <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, opacity: 0.55, fontSize: 12 }}>{open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}Removed ({gone.length})</span>, icon: <span style={{ width: 14 }} /> },
      ...(open ? gone.map((x) => ({ value: 'restore:' + x.slug, label: <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, opacity: 0.55 }}>{x.meta?.name ?? x.slug}<span style={{ fontSize: 11, opacity: 0.8 }}>· bring back</span></span>, icon: <RotateCcw size={12} style={{ opacity: 0.5 }} /> })) : []),
    ]
  }
  // the sections on this page (all of them until the page reports in), then sections the agent is still adding
  const pendingSections = st.requests.filter((r) => r.kind === 'section' && reqOpen(r) && (r.page ?? page) === page)
  // sections listed top to bottom as they sit on the page: by block, then any slot outside a block
  const inOrder = [...blocks.flatMap((b) => b.parts), ...(sceneParts[page] ?? [])].filter((n, k, a) => a.indexOf(n) === k)
  const pageParts = sceneParts[page] ? inOrder.filter((n) => parts.includes(n)) : parts
  const treeParts = [...pageParts, ...pendingSections.map((r) => r.part).filter((n) => !pageParts.includes(n))]
  const nameOf = (text: string) => { const w = text.split(/[:\n.—]| - /)[0].trim().split(/\s+/).slice(0, 4).join(' '); return w.charAt(0).toUpperCase() + w.slice(1) }
  const submitAdd = () => {
    const text = addText.trim(); if (!text) return
    if (adding === 'section') {
      const name = nameOf(text); if (!name || parts.includes(name)) return
      update((s) => ({ ...s, requests: [...s.requests, { ...reqFor(s, name, 'section', SHOW), id: name + ':section:' + Date.now(), kind: 'section', page, after: part, notes: text, attachments: files.map((f) => f.path), had: 0, exclude: [], keep: [] }] }))
    } else if (adding === 'page') {
      const name = nameOf(text)
      update((s) => ({ ...s, requests: [...s.requests, { ...reqFor(s, '(page)', 'page', 0), id: name + ':page:' + Date.now(), kind: 'page', page: name, notes: text, attachments: files.map((f) => f.path), had: 0, exclude: [], keep: [] }] }))
    }
    setAddText(''); setAdding(null); setFiles([])
  }
  const pendingPages = st.requests.filter((r) => r.kind === 'page' && reqOpen(r))
  const SUGGEST = ['How it works', 'Install', 'FAQ', 'Pricing', 'Testimonials', 'Footer', 'Nav bar']
  const addComposer = (kind: 'section' | 'page') => (
    <div style={{ margin: '6px 0 4px' }} onKeyDown={(e) => { if (e.key === 'Escape') setAdding(null) }}
      ref={(el) => { if (el && !el.dataset.focused) { el.dataset.focused = '1'; setTimeout(() => el.querySelector('textarea')?.focus(), 60) } }}>
      {kind === 'section' && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 6 }}>
        {SUGGEST.filter((x) => !parts.includes(x)).map((x) => (
          <button key={x} onClick={(e) => { setAddText(x + ': '); const ta = (e.currentTarget.closest('[data-focused]') as HTMLElement | null)?.querySelector('textarea'); setTimeout(() => { ta?.focus(); ta?.setSelectionRange(999, 999) }, 30) }} style={{ padding: '3px 9px', borderRadius: 999, border: 0, background: 'rgba(255,255,255,.07)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.1)', color: 'rgba(255,255,255,.8)', font: '12px system-ui', cursor: 'pointer' }}>{x}</button>
        ))}
      </div>}
      <AIPromptInput value={addText} onValueChange={setAddText} onSubmit={submitAdd} onAttach={() => fileInput.current?.click()}
        attachments={files.map((f) => ({ id: f.path, name: f.name, size: f.size }))} onRemoveAttachment={(id: string) => setFiles((fs) => fs.filter((f) => f.path !== id))}
        placeholder={kind === 'section' ? 'Name it, then what it shows. "How we find libraries: the 139 libraries and how search works"' : README ? 'A README is one page, so this makes a doc linked from it. "Install: every way to install, step by step"' : 'Name the page, then what is on it. "Pricing: three plans and an FAQ"'} />
      <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) attach([...e.target.files]); e.target.value = '' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5, fontSize: 11.5, opacity: 0.6 }}>
        <span>{addText.trim() ? (kind === 'section' ? 'Adds "' + nameOf(addText) + '" after ' + part : 'Adds a page "' + nameOf(addText) + '"') : kind === 'section' ? 'Goes after ' + part : 'Shared parts (nav, footer) come with it'}</span>
        <button onClick={() => setAdding(null)} style={{ border: 0, background: 'none', color: '#fff', font: 'inherit', cursor: 'pointer', opacity: 0.8 }}>Cancel</button>
      </div>
    </div>
  )
  const dot = <span style={{ width: 6, height: 6, margin: '0 4px', borderRadius: 9, background: 'rgba(255,255,255,.22)', display: 'inline-block' }} />
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0a0a0b' }}>
      {grid ? (
        <div style={{ position: 'absolute', inset: 0, overflow: 'auto', padding: '90px 28px 100px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 18, color: '#ddd', font: '13px system-ui' }}>
          {shown.map((x, k) => (
            <div key={x.slug} onClick={() => { setI(() => k); setGrid(false) }} style={{ cursor: 'pointer' }}>
              <div style={{ aspectRatio: '16 / 10', borderRadius: 12, overflow: 'hidden', background: x.meta?.bg ?? '#0a0a0b', outline: st.picks[part] === x.slug ? '2px solid ' + TONES.use.solid : st.locks.includes(x.slug) ? '2px solid ' + TONES.lock.solid : 'none', pointerEvents: 'none' }}>
                <iframe src={'?tile=' + x.slug} loading="lazy" style={{ width: '100%', height: '100%', border: 0 }} />
              </div>
              <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}><b>{x.meta?.name ?? x.slug}</b>{tagsOf(x)}<span style={{ opacity: 0.5 }}>{x.meta?.library}</span></div>
            </div>
          ))}
        </div>
      ) : (
        view === 'site' && sceneSrc
          ? <iframe key={page} ref={sceneRef} src={sceneSrc} onLoad={pushSel} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, colorScheme: 'dark', background: '#0a0a0b' }} />
          : <Stage src={'?tile=' + t.slug + '&n=' + nonce} />
      )}

      {parts.length > 1 && view === 'bare' && (
        <nav style={{ ...glass, position: 'fixed', top: 18, left: '50%', transform: 'translateX(-50%)' }} aria-label="Sections">
          <img src="https://magpieui.dev/magpie-icon.png" alt="Magpie" width={22} height={22} style={{ borderRadius: 6, margin: '0 4px 0 3px' }} />
          {parts.map((n) => <button key={n} style={btn(n === part)} onClick={() => { setPart(n); setOnly(false) }}>{sectionLabel(n)}</button>)}
          {sep}
          <span style={{ padding: '0 8px', opacity: 0.6 }}>{nPicked} of {parts.length} chosen</span>
          <button style={{ ...btn(true), background: nPicked === parts.length ? '#fff' : 'rgba(255,255,255,.08)', color: nPicked === parts.length ? '#000' : 'rgba(255,255,255,.35)', fontWeight: 600, textShadow: 'none' }} disabled={nPicked < parts.length} onClick={finish}>{st.done ? 'Sent' : 'Done'}</button>
        </nav>
      )}

      {view === 'site' && !grid && (
        <>
          <div ref={railRef} style={{ position: 'fixed', right: 16, top: '50%', zIndex: 10, transform: railAway ? `translate(calc(100% + 32px), calc(-50% - ${chatRoom / 2}px))` : `translate(0, calc(-50% - ${chatRoom / 2}px))`, opacity: railAway ? 0 : 1, pointerEvents: railAway ? 'none' : 'auto', transition: 'transform 420ms cubic-bezier(.32,.72,0,1), opacity 220ms ease' }}>
            <button onClick={() => setCollapsed(true)} aria-label="Hide the sidebar (C)" title="Hide the sidebar (C)"
              style={{ ...liquidOver, position: 'absolute', left: -40, top: '50%', width: 30, height: 30, marginTop: -15, borderRadius: 999, border: 0, color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer', zIndex: 2, opacity: near ? 1 : 0, transform: near ? 'scale(1)' : 'scale(.85)', pointerEvents: near ? 'auto' : 'none', transition: 'opacity 160ms, transform 160ms' }}>
              <ChevronsRight size={15} />
            </button>
            {/* new options pop into the list */}
            <style>{'@keyframes magpie-pop { 0% { opacity: 0; transform: translateX(-8px) scale(.94) } 60% { opacity: 1; transform: translateX(1px) scale(1.02) } 100% { opacity: 1; transform: none } } .magpie-pop { animation: magpie-pop 460ms cubic-bezier(.23,1,.32,1) both }'}</style>
            {/* The glass is its own layer behind the content: redrawing the content (focus rings, typing, progress)
                then never re-renders the backdrop blur, whose tiles otherwise leave a seam down the sidebar */}
            <aside ref={asideRef} className="dark stealth" onFocusCapture={(e) => setTypingHere(!!(e.target as HTMLElement).closest('textarea, input'))} onBlurCapture={() => setTypingHere(false)} style={{ position: 'relative', isolation: 'isolate', maxHeight: `calc(100vh - 40px - ${chatRoom}px)`, transition: 'max-height 420ms cubic-bezier(.32,.72,0,1)', width: 336, borderRadius: 22, color: '#fff', font: '13px/1.35 system-ui', display: 'flex', flexDirection: 'column', overflow: 'hidden', textShadow: liquid.textShadow }}>
              {/* While the cursor is in the sidebar, the glass redraws whole every frame (an invisible opacity flicker).
                  Fullscreen on Linux, Chromium redraws only the strip the blinking cursor changes, and that strip of
                  blur doesn't line up with the rest: a band down the sidebar. Off unless something here has focus. */}
              <style>{'@keyframes magpie-redraw { from { opacity: 1 } to { opacity: .999 } }'}</style>
              <div aria-hidden style={{ ...liquid, ...(lightBehind ? { background: 'linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,.03) 55%, rgba(255,255,255,.05)), rgba(18,18,24,.78)', backdropFilter: 'blur(22px) saturate(1.5)', WebkitBackdropFilter: 'blur(22px) saturate(1.5)' } : {}), textShadow: undefined, position: 'absolute', inset: 0, zIndex: -1, borderRadius: 'inherit', pointerEvents: 'none', transition: 'background .4s', animation: typingHere ? 'magpie-redraw .5s linear infinite alternate' : 'none' }} />
              <div style={{ padding: '14px 16px 12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img src="https://magpieui.dev/magpie-icon.png" alt="" width={30} height={30} style={{ borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,.35)' }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14.5, fontWeight: 700, letterSpacing: '-0.01em' }}>Magpie</div>
                    <div style={{ opacity: 0.6, marginTop: 1, fontSize: 12 }}>{nPicked} of {parts.length} sections chosen</div>
                  </div>
                  <button onClick={openTour} title="Show the tour again" aria-label="Tour" style={{ ...pill(), padding: '0 9px' }}><Compass size={13} /></button>
                  <button data-tour="done" onClick={finish} disabled={nPicked < parts.length} title={nPicked < parts.length ? 'Decide every section first (a component, or No component)' : 'Send your choices to your agent'} style={pill(true, nPicked === parts.length)}>{st.done ? <><Check size={13} />Sent</> : 'Done'}</button>
                </div>
                {/* pages: one scene each; + asks your agent for a new one */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10 }}>
                  {scenes.length > 1
                    ? <RubberSegment items={PAGE_ITEMS} value={page} size="sm" onChange={(v) => { setPage(v); const first = parts.find((n) => (sceneParts[v] ?? []).includes(n)); if (first) setPart(first) }} />
                    : <span style={{ fontSize: 12, opacity: 0.7, padding: '0 2px' }}>{scenes[0]?.meta?.name ?? 'Your page'}</span>}
                  <button onClick={() => { setAdding(adding === 'page' ? null : 'page'); setAddText('') }} title="Add a page" style={{ ...pill(), marginLeft: 'auto' }}><Plus size={13} />Page</button>
                </div>
                {pendingPages.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 6 }}>{pendingPages.map((r) => <span key={r.id} title="Your agent is making this page" style={{ fontSize: 12, opacity: 0.6, display: 'inline-flex', alignItems: 'center', gap: 5 }}><span className="animate-pulse" style={{ width: 6, height: 6, borderRadius: 9, background: TONES.refresh.solid }} />Making “{r.page}”…</span>)}</div>}
                {adding === 'page' && addComposer('page')}
                <div style={{ height: 3, borderRadius: 3, background: 'rgba(255,255,255,.1)', marginTop: 12, overflow: 'hidden' }}>
                  <div style={{ width: (100 * nPicked) / parts.length + '%', height: '100%', borderRadius: 3, background: 'linear-gradient(90deg,#9ee7ff,#c6a8ff,#ffffff)', transition: 'width 300ms cubic-bezier(.23,1,.32,1)' }} />
                </div>
              </div>
              <div style={{ position: 'relative', flex: '0 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden', padding: '2px 14px 8px', maskImage: 'linear-gradient(180deg, #000 calc(100% - 28px), transparent)', WebkitMaskImage: 'linear-gradient(180deg, #000 calc(100% - 28px), transparent)' }}>
                {rearranging ? (
                  <div style={{ padding: '6px 0 2px' }}>
                    <div style={{ fontSize: 12, opacity: 0.6, margin: '0 0 8px 2px' }}>Drag blocks to reorder the page. Each block moves with its heading and text.</div>
                    <Reorder.Group axis="y" values={blockIds} onReorder={(ids: string[]) => update((s) => ({ ...s, order: { ...s.order, [page]: ids } }))} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 6 }}>
                      {blocks.map((b, k) => (
                        <Reorder.Item key={b.id} value={b.id} whileDrag={{ scale: 1.03, boxShadow: '0 12px 30px rgba(0,0,0,.45)' }}
                          style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 12, background: 'rgba(255,255,255,.06)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.1)', cursor: 'grab', userSelect: 'none', position: 'relative' }}>
                          <GripVertical size={15} style={{ opacity: 0.5, flex: 'none' }} />
                          <span style={{ width: 18, opacity: 0.45, fontVariantNumeric: 'tabular-nums' }}>{k + 1}</span>
                          <span style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600 }}>{b.id}</div>
                            {b.parts.length > 0 && <div style={{ fontSize: 11.5, opacity: 0.55, marginTop: 1 }}>{b.parts.join(' · ')}</div>}
                          </span>
                        </Reorder.Item>
                      ))}
                    </Reorder.Group>
                  </div>
                ) : BM ? (
                  <div data-tour="sections"><BM.default active={sel[part]} openIndex={treeParts.indexOf(part)} openKey={menuKey}
                    items={treeParts.map((n) => !parts.includes(n)
                      ? { label: sectionLabel(n), value: 'part:' + n, children: [{ value: 'pending:' + n, label: <span style={{ opacity: 0.55 }}>Finding options…</span>, icon: dot }] }
                      : { label: sectionLabel(n), value: 'part:' + n, children: [...visible(n).map((x) => ({
                      value: x.slug,
                      // new options pop in, tagged New until viewed
                      label: <span className={SEEN.has(x.slug) || isNone(x.slug) ? undefined : 'magpie-pop'} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>{x.meta?.name ?? x.slug}{!SEEN.has(x.slug) && !isNone(x.slug) && <Tag kind="new" />}{tagsOf(x)}{st.picks[n] === x.slug && st.locks.includes(x.slug) && <Lock size={11} color={TONES.lock.solid} aria-label="locked" />}</span>,
                      icon: st.picks[n] === x.slug ? <Check size={14} color={TONES.use.solid} aria-label="in use" /> : st.locks.includes(x.slug) ? <Lock size={13} color={TONES.lock.solid} aria-label="locked" /> : isNone(x.slug) ? <Minus size={13} style={{ opacity: 0.5 }} /> : dot,
                    })), ...removedRows(n)] })}
                    defaultOpen={treeParts.indexOf(part)} defaultActive={sel[part]} width={306} rowHeight={30} fontSize={13}
                    color="rgba(255,255,255,.62)" accentColor="#ffffff" lineColor="rgba(255,255,255,.16)"
                    onToggle={(k: number, open: boolean) => {
                      const n = treeParts[k]; if (!parts.includes(n)) return
                      // a click on a section always takes you to it; on the section you're on (opened by hovering the page) it stays open
                      if (open) { setPart(n); setOnly(false) } else if (n === part) setMenuKey((x) => x + 1)
                      showInPage(n)
                    }}
                    onSelect={(v: string) => {
                      if (v.startsWith('pending:')) return
                      if (v.startsWith('removed:')) { const n = v.slice(8); setShowRemoved((m) => ({ ...m, [n]: !m[n] })); return }
                      if (v.startsWith('restore:')) { const slug = v.slice(8); update((s) => ({ ...s, gone: s.gone.filter((x) => x !== slug) })); goTo(slug); return }
                      goTo(v)
                    }} /></div>
                ) : parts.map((n) => <button key={n} onClick={() => { setPart(n); showInPage(n) }} style={{ ...btn(n === part), width: '100%', textAlign: 'left' }}>{n}</button>)}
                {Object.keys(st.copy[page] ?? {}).length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '8px 2px 0', fontSize: 12, opacity: 0.7 }}>
                    <PenLine size={12} />{Object.keys(st.copy[page]).length} text {Object.keys(st.copy[page]).length === 1 ? 'edit' : 'edits'} on this page
                    <button onClick={() => update((s) => ({ ...s, copy: { ...s.copy, [page]: {} } }))} style={{ marginLeft: 'auto', border: 0, background: 'none', color: '#fff', font: 'inherit', cursor: 'pointer', textDecoration: 'underline', opacity: 0.8 }}>Reset</button>
                  </div>
                )}
                {/* change the page itself: add a block, or reorder them */}
                <div data-tour="structure" style={{ display: 'flex', gap: 6, margin: '10px 0 2px' }}>
                  {!rearranging && <button onClick={() => { setAdding(adding === 'section' ? null : 'section'); setAddText('') }}
                    style={{ flex: 1, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, border: '1.5px dashed ' + (adding === 'section' ? 'rgba(158,231,255,.7)' : 'rgba(255,255,255,.22)'), background: adding === 'section' ? 'rgba(158,231,255,.08)' : 'rgba(255,255,255,.03)', color: adding === 'section' ? TONES.refresh.text : 'rgba(255,255,255,.85)', font: '600 12.5px system-ui', cursor: 'pointer' }}>
                    <Plus size={14} style={{ transform: adding === 'section' ? 'rotate(45deg)' : 'none', transition: 'transform 200ms' }} />{adding === 'section' ? 'Cancel new section' : 'Add a section'}
                  </button>}
                  {blocks.length > 1 && <button onClick={() => { setRearranging((r) => !r); setAdding(null) }} title="Drag blocks to reorder the page"
                    style={{ ...pill(rearranging), height: 34, borderRadius: 12, ...(rearranging ? { flex: 1, justifyContent: 'center' } : {}) }}>
                    {rearranging ? <><Check size={14} />Done rearranging</> : <><ArrowUpDown size={14} />Rearrange</>}
                  </button>}
                </div>
              </div>
              {adding === 'section' ? (
                <div style={{ margin: '0 12px', padding: '11px 12px 12px', borderRadius: 16, background: 'rgba(255,255,255,.05)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.07)' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 650, letterSpacing: '.08em', textTransform: 'uppercase', opacity: 0.5, marginBottom: 6 }}>New section</div>
                  {addComposer('section')}
                </div>
              ) : <div style={{ margin: '0 12px', padding: '11px 12px 12px', borderRadius: 16, background: 'rgba(255,255,255,.05)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.07)' }}>
                <div style={{ fontSize: 10.5, fontWeight: 650, letterSpacing: '.08em', textTransform: 'uppercase', opacity: 0.5 }}>{part}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5, fontSize: 15, fontWeight: 650 }}>{m.name ?? t.slug}{tagsOf(t)}</div>
                <div style={{ opacity: 0.55, marginTop: 2, fontSize: 12 }}>{m.library}{m.premium?.price ? ' · ' + m.premium.price : ''}{m.premium && <> · <a href={buyHref(m.premium.url)} target="_blank" rel="noopener sponsored" style={{ color: '#f3cf7f' }}>Get it ↗</a></>}</div>
                <div data-tour="keep" style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 10, paddingLeft: 2 }}>
                  <SpringCheck label={isNone(t.slug) ? 'Leave this section out' : t.meta?.current ? 'Keep my current one' : 'Use component'} checked={inUse} onChange={() => use(t.slug)} color="#f4f4f5" fillColor={TONES.use.solid} checkColor={TONES.use.ink} strike="none" doneOpacity={1} boxSize={17} fontSize={13} ariaLabel="Use this component for the section" />
                  {!isNone(t.slug) && <SpringCheck label="Lock" checked={locked} onChange={() => lock(t.slug)} color="#f4f4f5" fillColor={TONES.lock.solid} checkColor={TONES.lock.ink} strike="none" doneOpacity={1} boxSize={17} fontSize={13} ariaLabel="Lock: keep it through refreshes" />}
                </div>
                {/* the two section actions side by side, compact */}
                <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                  <div data-tour="refresh" style={{ flex: 1, minWidth: 0 }}>
                    <Tip text={<>Swaps every option in this section for new ones. <b>Locked</b> and <b>in-use</b> components stay.{taste.length > 0 && <span style={{ opacity: 0.7 }}> New ones lean toward what you lock: {taste.join(', ')}.</span>}</>}>
                      <BeamAction action="refreshPart" label="Refresh options" icon="refresh" variant="outline" className="h-9 w-full gap-1.5 rounded-full px-2 text-[12.5px]" />
                    </Tip>
                  </div>
                  {!m.premium && !asking && !isNone(t.slug) && (
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {polishing(st, t.slug)
                        ? <HaloButton className={HALO_FIT} isLoading loadingText="Polishing…" disabled>Polish</HaloButton>
                        : <Tip text={<>Your agent reworks this component properly for your site: real content and images, your type and spacing, every gap filled. Takes a few minutes; keep browsing meanwhile.</>}>
                            <HaloButton className={HALO_FIT} onClick={() => setAsking(true)}><span className="inline-flex items-center gap-1.5 text-[12.5px]"><ASparkles animate={!t.Polished} loop loopDelay={2200} animateOnHover size={14} />{t.Polished ? 'Polish again' : 'Polish'}</span></HaloButton>
                          </Tip>}
                    </div>
                  )}
                </div>
                {!m.premium && t.Polished && !asking && !isNone(t.slug) && (
                  <div style={{ marginTop: 8 }}>
                    <RubberSegment items={DRAFT_ITEMS} value={st.drafts.includes(t.slug) ? 'Draft' : 'Polished'} size="sm" className="w-full"
                      onChange={(v) => update((s) => ({ ...s, drafts: v === 'Draft' ? [...new Set([...s.drafts, t.slug])] : s.drafts.filter((x) => x !== t.slug) }))} />
                  </div>
                )}
                {!m.premium && asking && (() => {
                  const sending = (st.marks[t.slug] ?? []).filter((mk) => !skipMarks.includes(mk.id)), nMarks = sending.length, extra = nMarks > 0 || files.length > 0
                  // the marks go with the polish, so they sit in the box as chips, like the screenshots
                  const noteNo = (mk: Mark) => (st.marks[t.slug] ?? []).filter((x) => x.kind === 'note').indexOf(mk) + 1
                  const markChips = sending.map((mk) => ({ id: 'mark:' + mk.id, accent: true,
                    icon: mk.kind === 'note' ? <span style={{ width: 15, height: 15, borderRadius: '50% 50% 50% 3px', background: INK, color: '#fff', display: 'grid', placeItems: 'center', font: '700 9px system-ui', flex: 'none' }}>{noteNo(mk)}</span>
                      : mk.kind === 'circle' ? <CircleIcon size={12} /> : mk.kind === 'arrow' ? <MoveUpRight size={12} /> : <PenLine size={12} />,
                    name: mk.kind === 'note' ? (mk.text?.trim() || 'Note') : mk.kind === 'circle' ? 'Circle' : mk.kind === 'arrow' ? 'Arrow' : 'Drawing' }))
                  return (
                    <div ref={(el) => { if (el && !el.dataset.focused) { el.dataset.focused = '1'; setTimeout(() => el.querySelector('textarea')?.focus(), 60) } }} style={{ marginTop: 8 }} onPaste={(e) => { const fs = [...e.clipboardData.files]; if (fs.length) { e.preventDefault(); attach(fs) } }}
                      onKeyDown={(e) => { if (e.key === 'Escape') setAsking(false) }}>
                      <AIPromptInput value={notes} onValueChange={setNotes} allowEmpty={extra} placeholder={nMarks ? 'Your marks say it. Anything to add?' : files.length ? 'Anything to add? (optional)' : (t.Polished ? 'What should change?' : 'Anything your agent should know?') + ' Paste screenshots too.'}
                        attachments={[...markChips, ...files.map((f) => ({ id: f.path, name: f.name, size: f.size }))]}
                        onRemoveAttachment={(id: string) => id.startsWith('mark:') ? setSkipMarks((x) => [...x, id.slice(5)]) : setFiles((fs) => fs.filter((f) => f.path !== id))}
                        onAttach={() => fileInput.current?.click()} onSubmit={() => { polish(t.slug); setAsking(false) }} />
                      <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) attach([...e.target.files]); e.target.value = '' }} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, fontSize: 11.5, opacity: 0.6 }}>
                        <span>{nMarks > 0 ? 'Your agent sees the marks on the page too' : 'Tip: Mark up the page to point at things'}</span>
                        <button onClick={() => setAsking(false)} style={{ border: 0, background: 'none', color: '#fff', font: 'inherit', cursor: 'pointer', opacity: 0.8 }}>Cancel</button>
                      </div>
                    </div>
                  )
                })()}
                {(() => {
                  const sNow = status[part], pr = polishing(st, t.slug)
                  if (sNow) return <Progress kind={sNow.kind} step={sNow.step} done={sNow.done} total={sNow.total} name={sNow.kind === 'polish' ? (list.find((x) => x.slug === pr?.slug)?.meta?.name ?? m.name) : undefined} />
                  if (pr) return <Progress kind="polish" name={m.name} />
                  if (waiting > 0) return <Progress kind="refresh" step={'Finding ' + waiting + ' more. They appear here as they\'re ready.'} />
                  return null
                })()}
              </div>}
              <AgentQueue who={agentName || undefined} items={(() => {
                // every open request; the ones with a live progress entry are running, otherwise the oldest is
                const open = st.requests.filter((r) => reqOpen(r)).sort((x, y) => x.at.localeCompare(y.at))
                const live = (r: Req) => !!status[r.part] && (status[r.part].kind === r.kind || r.kind === 'section' || r.kind === 'page')
                const order = [...open.filter(live), ...open.filter((r) => !live(r))]
                // work the agent reports with `status` that no request asked for: fitting the rest of a section's options
                const asked = (n: string, kind: string) => open.some((r) => r.part === n && (r.kind === kind || r.kind === 'section' || r.kind === 'page'))
                const solo: QItem[] = Object.entries(status).filter(([n, s]) => s.kind === 'fit' && parts.includes(n) && !asked(n, s.kind)).map(([n, s]) => ({
                  slug: 'status:' + n, kind: s.kind as QKind, part: n, doing: QKIND[s.kind as QKind].doing, name: s.kind === 'fit' ? 'More options: ' + n : n,
                  running: true, step: s.step, done: s.done, total: s.total }))
                return solo.concat(order.map((r, k) => ({
                  slug: r.id, kind: r.kind, part: r.kind === 'page' ? 'Page' : r.kind === 'chat' ? 'Chat' : r.part, doing: QKIND[r.kind].doing,
                  name: r.kind === 'polish' ? list.find((x) => x.slug === r.slug)?.meta?.name ?? r.slug! : r.kind === 'section' ? 'New section: ' + r.part : r.kind === 'page' ? 'New page: ' + (r.page ?? '') : r.kind === 'copy' ? 'Text in ' + (r.section ?? r.part) : r.kind === 'chat' ? '"' + (r.text ?? '').slice(0, 40) + ((r.text ?? '').length > 40 ? '…"' : '"') : r.part,
                  running: live(r) || (k === 0 && !order.some(live) && !solo.length), step: status[r.part]?.step, done: status[r.part]?.done, total: status[r.part]?.total,
                })))
              })()} />
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, padding: '8px 12px 10px' }}>
                <div style={{ flex: 'none' }}><Tip text={<>Refreshes every section at once. <b>Locked</b> and <b>in-use</b> components stay.</>}>
                  <BeamAction action="refreshAll" label="Refresh all" icon="refresh" variant="ghost" className="gap-1.5 rounded-xl px-2 text-[12px]" />
                </Tip></div>
                <div style={{ flex: 'none' }}><BeamAction action="componentView" label="Component view" icon="view" variant="ghost" className="gap-1.5 rounded-xl px-2 text-[12px]" /></div>
              </div>
            </aside>
            {tourOpen && <div ref={setTourBox} className="dark stealth" style={{ position: 'fixed', inset: 0, zIndex: 300 }} />}
            {tourOpen && tourBox && <ProductTour steps={TOUR} open container={tourBox} step={tourStep} onStepChange={setTourStep}
              onOpenChange={(o) => { if (!o) setTourOpen(false) }} onFinish={() => { localStorage.setItem(TOURED, 'done'); setTourOpen(false); document.getElementById('magpie-tour-spot')?.remove() }}
              labels={{ next: 'Next', back: 'Back', done: 'Start picking', skip: 'Skip' }} />}
          </div>
          <button onClick={() => setCollapsed(false)} aria-label="Show the sidebar (C)" title="Show the sidebar (C)"
            style={{ ...liquidOver, position: 'fixed', right: 0, top: '50%', zIndex: 10, transform: collapsed && !adjusting ? 'translate(0, -50%)' : 'translate(100%, -50%)', opacity: collapsed && !adjusting ? (near ? 1 : 0.5) : 0, pointerEvents: collapsed && !adjusting ? 'auto' : 'none', transition: 'transform 320ms cubic-bezier(.23,1,.32,1), opacity 200ms', display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px 8px 8px', border: 0, borderRadius: '14px 0 0 14px', color: '#fff', cursor: 'pointer' }}>
            <ChevronLeft size={15} /><img src="https://magpieui.dev/magpie-icon.png" alt="Magpie" width={24} height={24} style={{ borderRadius: 7 }} />
          </button>
        </>
      )}

      {writeAsk && view === 'site' && (
        <div onKeyDown={(e) => { if (e.key === 'Escape') closeWrite() }} style={{ position: 'fixed', left: Math.max(8, Math.min(writeAsk.rect.left, innerWidth - 420)), top: Math.min(writeAsk.rect.bottom + 10, innerHeight - 230), width: 400, zIndex: 80, padding: 12, borderRadius: 16, background: '#16161c', boxShadow: '0 0 0 1px rgba(255,255,255,.1), 0 16px 40px rgba(0,0,0,.5)', color: '#fff', font: '13px system-ui' }}
          ref={(el) => { if (el && !el.dataset.focused) { el.dataset.focused = '1'; setTimeout(() => el.querySelector('textarea')?.focus(), 60) } }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <ASparkles animate loop loopDelay={2000} size={15} color={TONES.polish.solid} /><b style={{ whiteSpace: 'nowrap' }}>Write</b>
            <span style={{ marginLeft: 'auto' }}><RubberSegment items={SCOPE_ITEMS} value={writeScope} size="sm" onChange={(v) => setWriteScope(v as any)} /></span>
          </div>
          <div style={{ marginBottom: 8 }} className="[&_button]:border-white/10 [&_button]:bg-white/[0.07] [&_button]:text-white/85 [&_button:hover]:bg-white/[0.13] [&_button]:shadow-none"><AISuggestions suggestions={WRITE_PICKS} onSelect={(x) => sendWrite(x.label)} /></div>
          <AIPromptInput value={writeSay} onValueChange={setWriteSay} allowEmpty onSubmit={() => sendWrite()} placeholder="Or say how it should change (optional)" />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 11.5, opacity: 0.55 }}>
            <span>{writeScope === 'Whole section' ? writeAsk.whole.length + (writeAsk.whole.length === 1 ? ' piece' : ' pieces') + ' of text in "' + writeAsk.section + '"' : 'Uses the page around it for context'}</span>
            <button onClick={closeWrite} style={{ border: 0, background: 'none', color: '#fff', font: 'inherit', cursor: 'pointer' }}>Cancel</button>
          </div>
        </div>
      )}
      {view === 'bare' && <div style={{ ...liquidOver, position: 'fixed', left: 18, top: parts.length > 1 ? 72 : 18, zIndex: 10, maxWidth: 400, padding: '12px 16px 13px', borderRadius: 18, color: '#fff', font: '13px system-ui' }}>
        <div style={{ fontSize: 18, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>{m.name ?? t.slug}{tagsOf(t)}</div>
        <div style={{ opacity: 0.6, marginTop: 4 }}>{m.library}{m.item ? ' · ' + m.item : ''}</div>
        {gpuOnly(t.slug) && <div style={{ display: 'inline-block', marginTop: 8, padding: '3px 8px', borderRadius: 999, background: 'rgba(255,170,60,.18)', color: '#ffbf73', fontSize: 12, fontWeight: 600 }}>Needs WebGPU: off in many browsers</div>}
        {(m.why || m.note) && <div style={{ opacity: 0.7, marginTop: 6, lineHeight: 1.45 }}>{m.why ?? m.note}</div>}
        {gpuOnly(t.slug) && gpuOk === false && (
          <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,.12)', lineHeight: 1.45 }}>
            Playing a recording: this browser has WebGPU off.{' '}
            <button onClick={() => ([...document.querySelectorAll('iframe')].pop() as HTMLIFrameElement | undefined)?.contentWindow?.postMessage('magpie:webgpu-steps', '*')} style={{ border: 0, padding: 0, background: 'none', color: '#fff', font: 'inherit', textDecoration: 'underline', cursor: 'pointer' }}>Run it live</button>
          </div>
        )}
      </div>}
      {view === 'bare' && <nav style={{ ...glass, position: 'fixed', left: '50%', bottom: 22, transform: 'translateX(-50%)', gap: 6 }} aria-label="Options">
        <button style={btn()} onClick={() => setI((x) => x - 1)} aria-label="Previous (←)"><ChevronLeft size={15} /></button>
        <span style={{ padding: '0 4px', opacity: 0.7, fontVariantNumeric: 'tabular-nums' }}>{i + 1} / {shown.length}</span>
        <button style={btn()} onClick={() => setI((x) => x + 1)} aria-label="Next (→)"><ChevronRight size={15} /></button>
        {sep}
        <Btn tone="lock" small on={locked} onClick={() => lock(t.slug)} icon={<Lock size={12} />} label="Lock component (L)">{locked ? 'Locked' : 'Lock'}</Btn>
        <Btn tone="lock" small ghost on={only} onClick={() => { setOnly((o) => !o); setI(() => 0) }} disabled={!lockedIn.length}>Locked only {lockedIn.length || ''}</Btn>
        {scenes.length > 0 && <button style={btn()} onClick={() => setView('site')} aria-label="Back to your site (S)">In your site</button>}
        <button style={btn(grid)} onClick={() => setGrid((g) => !g)} aria-label="Grid (G)"><LayoutGrid size={14} /></button>
        <button style={btn()} onClick={() => setNonce((n) => n + 1)} aria-label="Replay (R)"><RotateCcw size={14} /></button>
        {sep}
        <Btn tone="use" small on={inUse} onClick={() => use(t.slug)} icon={<Check size={13} />} label="Use component (Enter)">{inUse ? 'In use' : 'Use component'}</Btn>
      </nav>}
      {view === 'site' && !grid && <AgentChat side={chatSide} agent={agentName || 'your agent'} light={lightBehind} open={chatOpen} setOpen={setChatOpen} msgs={chatMsgs} busy={chatBusy} unread={chatUnread} onSend={sendChat} onAttach={attachChat} />}
      {overlays}
    </div>
  )
}

const slug = q.get('tile')
const sceneName = q.get('scene')
createRoot(document.getElementById('root')!).render(<StrictMode>{sceneName ? <SceneHost name={sceneName} /> : slug ? <Bare slug={slug} /> : <Picker />}</StrictMode>)
