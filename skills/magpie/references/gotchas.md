# Gotchas: read before installing, fitting or building

Things that broke while using these components, which will break the same way in the user's own project. Check the
component's row before you fit it, and the general rules before you build. (Problems with Magpie's own preview tool
are in [troubleshooting.md](troubleshooting.md).)

## Known components

| Component | Gotcha | Do this |
| --- | --- | --- |
| React Bits **Dock** | Shrinks to fit its container's width; in a container with no width it renders tiny | Give its container a real width and height |
| React Bits **ElasticSlider** | Root is a fixed `w-48` (192 px) and ignores a narrower parent; ships volume icons by default | Set the width on it (`className="w-[110px]!"`) and pass `leftIcon={null} rightIcon={null}` unless the icons mean something |
| React Bits **Orb** (and other shader blobs) | Draws nothing in a tiny canvas (avatar size) | Use it at a real size; for a tiny dot use a CSS gradient |
| React Bits **RubberSegment**, motion-driven controls | Can show a stale state when the page's animation frames are starved by heavy WebGL in the same document | Keep animated controls out of documents that run heavy WebGL, or give them a frame to settle |
| React Bits **BranchedMenu** | Calls `onToggle` inside a state update (React warns when that updates a parent) | Report the toggle after the update (`queueMicrotask`) |
| Cult UI **border-beam-button** | Sets its own state on every render; a parent that re-renders per keystroke hits React's "maximum update depth" and drops letters | Wrap it in `memo` with stable props; never re-render it on every keystroke |
| Cult UI **halo-card** | Rim colours are hard-coded (pink, violet, cyan) and its buttons are a fixed `min-h-11 px-6`; it reads `--card`, `--muted` and `--foreground` from the theme | Recolour the rim in a fitted copy, size the buttons with descendant classes, and set the theme variables (or a `dark` class) on its wrapper |
| Cult UI **halo-button** | The real button inside is a fixed size (`min-h-11`, `px-6`); `className` only reaches the outer box | Size it with descendant classes (`[&_button]:h-9 [&_button]:w-full …`) |
| **SmoothUI** components | Their shared `tokens` item often fails to install, so they fall back to light colours (white chips, black boxes) on a dark site | Restyle them with the site's colours (descendant classes or a fitted copy) and check them on the real background |
| SmoothUI **ai-prompt-input** | Sends only when there is text; motion layout on focus | Fit a copy if it must send with attachments alone; turn off its layout animation inside glass panels |
| SmoothUI **features** blocks | Animate only on hover or on scroll into view | Fine on websites; useless in READMEs, GIFs and videos |
| Crucible **Sheen** | Made for button text: its content sits above the light (z-10), so over an opaque image or icon the sweep never shows; the pass lasts 3.5 % of `interval` (~0.1 s), a flicker on anything small | Over a mark or image, put its light layers above the content; on small things stretch the pass to ~0.6 s. Its soft-light band barely shows on a near-black face: on a finale button use a light face, set inline (its own `:hover` rule repaints the face `#222226` over a colour class) |
| Aceternity **Spotlight** | Ships no keyframes: its `animate-spotlight` class does nothing, so the beam stays at opacity 0 and the page shows nothing | Add the keyframes from Aceternity's docs (`@keyframes spotlight` 0% `opacity:0; translate(-72%,-62%) scale(.5)` to 100% `opacity:1; translate(-50%,-40%) scale(1)`, `animation: spotlight 2s ease .75s 1 forwards`) |
| Mise UI **Meteors Background** (and other Mise backgrounds) | Draws in the library's own `--mise` colour, which nothing defines, so the meteors are invisible | Set `--mise` on it (`style={{ "--mise": "#93c5fd" }}`) or in the theme |
| Usva **Loimu** (and other Usva atmospheres) | Reads its colours from `accent`, `accent-2` and `accent-alt` tokens; on a plain shadcn theme the aurora renders black | Pass `colors={{ body, deep, edge }}` |
| Notra **Edge Light** | Black light (`--edge-light-ink: 0 0 0`) for light surfaces, sized to a card: invisible on a dark or page-sized surface | Put it inside a light, rounded card-sized element |
| Hyperblur **Cursor Trail** | Its loop clears the trail after every pointer move, so it never draws more than a dot | Don't use it; pick another cursor trail |
| Aceternity **stateful-button** | Bright green by default | Recolour to the site |
| Magic UI **Dither**, shadcn-style components | Put their own `data-slot` attributes on elements | Don't use `data-slot` as your own marker |
| Creance (any component) | Its colours and sizes are `--cr-*` variables in `lib/creance/tokens.css`, which no component imports, so everything renders bare; its dark theme keys off `.dark` or `[data-theme="dark"]` on the page root | Import `lib/creance/tokens.css` once at the app's entry, and put the dark class on `<html>` for dark |

## General rules

- **A brand SVG that follows the OS light/dark setting** (`@media (prefers-color-scheme: dark)` inside the file,
  common in favicons) turns white for every visitor whose computer is in dark mode, even on a light page. On the page,
  use a copy with a fixed fill; keep the switching file for the favicon. `look` flags it (THEME).

- **Tailwind 4 colour variables in a component's own styles** (`var(--color-violet-500)` in a `style` or a CSS file,
  not a class): Tailwind 4 only writes the variables your classes use, so the colour is empty and the shape invisible
  (devl Lava Lamp's blobs). Make sure they're written: `@theme static { ... }` or the class used somewhere, or replace
  them with real colours.
- **Components written for Next.js** may read `process.env` at load. In Vite or other non-Next projects, define it
  (`define: { 'process.env': {} }` in Vite) or the whole page goes blank.
- **Components that set state on every render** (some animated buttons) loop when a parent re-renders often. Keep
  their props stable (built once, not inline arrays or objects) or wrap them in `memo`.
- **Frosted glass (backdrop-filter) next to a text input** can show a band in fullscreen on Linux Chromium, because
  only the blinking cursor's strip gets redrawn. If a glass panel holds an input, make the glass redraw whole while
  the input has focus (an imperceptible opacity animation on the glass layer). Don't nest a blur inside a blur.
- **WebGPU-only components** are blank in Firefox, older Safari and many Linux browsers. Ship them only with a
  fallback (a recording or a WebGL/CSS stand-in).
- **Drag-to-spin objects that tumble on release** (3D cards, flip cards, spinners built on motion/framer-motion):
  `animate(value, target)` inherits the value's own measured speed, and a 1000 Hz mouse sends pointer events under a
  millisecond apart, so a 1 px wobble reads as thousands of degrees a second and the object flies end over end. It
  never shows in headless tests with evenly spaced moves. Pass `velocity` yourself on every animation of a
  pointer-driven value (0, or your own speed averaged over the last ~100 ms, clamped).
- **`layout` on a box with text inside** (a button that grows into a search field, a pill that expands): layout
  animations scale the box, so the text squashes on the way open and stretches on the way shut. Animate the real
  width instead and crossfade the contents.
- **Hover-only components** do nothing in READMEs, GIFs and videos. Check the target before choosing one.
- **Demo backgrounds come along.** Many components ship on a black root (or a WebGL canvas cleared to black) because
  their demo page is black. On a site with any other background colour that reads as a black box. Make the root
  transparent (or the page's colour) and, for WebGL, render with alpha and clear to transparent.
- **Components that measure themselves break under a scale.** Canvas text and effects (React Bits ParticleText,
  FuzzyText, TextPressure) size their layout from `getBoundingClientRect()`, which includes any CSS transform around
  them (FitBox, a scaled wrapper, a zoomed preview). They lay out for the on-screen size, then get scaled again, and
  look different at every scale. Fit a copy that lays out in `offsetWidth`/`offsetHeight`, multiplies the backing
  resolution by the shown scale, and maps pointer positions back by `offsetWidth / rect.width`. Give text a fixed
  `fontSize` instead of one in `vw`.
- **Type-only names imported as values** (`import { motion, Transition } from 'motion/react'`, seen in Motion
  Primitives' accordion) break Vite and other builds that keep imports as written: the page goes blank. Write them as
  `type Transition`.
- **Scaling a live piece of UI down to fit a card:** use CSS `zoom` on a wrapper laid out at the design size, not
  `transform: scale` (components that measure themselves stay right, text stays sharp) and give the wrapper
  `flex: none` so a flex row can't squash it.
- **Cult UI border-beam-button (outline) and other token-driven buttons** render white without the `dark` class on an
  ancestor; React Bits **Dock** positions itself against its nearest positioned ancestor (give its wrapper
  `position: relative`).
- **Marquees and loops** measure their parent: give them a fixed-width container or they loop forever.
- **A component's files can land apart.** Some registries send one component's files to different folders while they
  import each other as siblings (Bollard's agent-action-approve: the card goes to `ui/`, its `./analyze` to
  `components/agent-action-approve/`), and the shadcn CLI writes them as told. After installing, check every `./`
  import in the new files resolves; point it at where the file actually is.
- **Two libraries can ship the same file name** (`ui/bento-grid.tsx`): the second install is skipped. Check which
  file actually landed.
- **Library defaults leak through**: demo copy, placeholder images, icons that mean nothing on the user's site. Look
  for them before showing anything.
- **Phones: iOS Safari colours its status bar and bottom bar from the page.** Give `html` AND `body` the page's
  background colour, set `<meta name="theme-color">` to the same colour (and update it when a light/dark toggle
  switches), keep whatever sticks to the top edge (the header) a solid colour, not see-through, and hide skip links
  to the side (`left: -9999px`), never parked above the page. `look` checks all four in light and dark (SAFARI BARS).
- **Check phones on the BUILD, not the dev server.** CSS files can come out in a different order in the build: a
  page's base rule loaded after a shared file's `@media` phone rule beats it, so a grid that stacks in dev stays three
  columns on a real phone. Put phone overrides in the same file as the base rule, or load that file first; `look
  dist` flags the result (CRAMPED: sentences in a column a few words wide).

## Adding to this page

When something breaks while using a component, fix it, then ask whether it would break the same way in a user's
project. If yes, add it here (component row or general rule) as well as to troubleshooting.md.
