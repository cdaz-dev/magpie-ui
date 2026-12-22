# The libraries

All are public shadcn registries, listed in the official directory at https://ui.shadcn.com/r/registries.json.
Entry counts come from that directory (late 2026) and include variants and demos; React Bits, for example, lists
each component four times (TS/JS x CSS/Tailwind). Prefer the `-TS-TW` variant in a TypeScript + Tailwind project.

## Core tier: searched every time

**Kind** says where to look for which job. *Showpiece* libraries are for wow: heroes, backgrounds, text effects, 3D,
galleries. *Product* libraries are for solid app UI: forms, menus, tables, settings, chat. *Both* do some of each.
For a landing page or anything meant to impress, start with the showpiece and both libraries; for an app screen,
start with product and both.

Configured in `catalog/components.json`. The first 15 are the hand-picked originals with notes on what each is best at.

| Namespace | Kind | Library | Entries | Reach for it for |
| --- | --- | --- | --- | --- |
| `@react-bits` | showpiece | [React Bits](https://reactbits.dev) | 1,286 | Showpiece motion: text animations, WebGL backgrounds (Light Rays, Beams, Silk), playful controls (SquishSwitch), stacks, cursors |
| `@spaceui` | showpiece | [Space UI](https://www.spaceui.one) | 1,149 | Expressive primitives and shader effects; many demos. Some items are paid: skip those |
| `@animate-ui` | both | [Animate UI](https://animate-ui.com) | 789 | Animated versions of standard primitives (tabs, dialogs, menus), backgrounds, animated icons |
| `@lucide-animated` | both | [Lucide Animated](https://lucide-animated.com) | 469 | Animated Lucide icons, a drop-in for projects already on Lucide |
| `@aceternity` | showpiece | [Aceternity UI](https://ui.aceternity.com) | 321 | Landing-page sections and hero effects (beams, spotlights, 3D cards). Some items are paid: skip those |
| `@cult-ui` | both | [Cult UI](https://www.cult-ui.com) | 307 | Tasteful, headless, composable components with Motion: switches, selects, toolbars, expandable pieces |
| `@paceui` | product | [Pace UI](https://paceui.com) | 304 | Product UI blocks for real apps and dashboards; calm motion |
| `@smoothui` | both | [SmoothUI](https://smoothui.dev) | 278 | Micro-interactions: switches, swipe decks, AI inputs and responses, toggles with spring physics |
| `@magicui` | showpiece | [Magic UI](https://magicui.design) | 258 | Effects for design engineers: dot and grid patterns, beams, shiny text, terminal, marquee, dock |
| `@craftui` | paid | [Craft UI](https://www.craftui.space) | 152 | Almost all items need a paid account (from $69); left out of search, install only for users who have one |
| `@kokonutui` | both | [Kokonut UI](https://kokonutui.com) | 126 | Polished cards, card stacks, AI and form components |
| `@eldoraui` | showpiece | [Eldora UI](https://eldoraui.site) | 115 | Landing-page components and animated backgrounds |
| `@skiper-ui` | showpiece | [Skiper UI](https://skiper-ui.com) | 37 | Uncommon, experimental interactions |
| `@motion-primitives` | showpiece | [Motion Primitives](https://www.motion-primitives.com) | 33 | Small, clean motion building blocks: animated background, spotlight, text effects, sliders |
| `@tenvell` | both | [Tenvell](https://tenvell.space) | 14 | Thin liquid-glass surfaces with four glass finishes |

### Also in the core

| Namespace | Kind | Site | Entries | What it is |
| --- | --- | --- | --- | --- |
| `@shadcn-studio` | product | [shadcnstudio.com](https://shadcnstudio.com) | 1033 | An open-source set of shadcn/ui components, blocks, and templates with a powerful theme generator. |
| `@reui` | product | [reui.io](https://reui.io) | 82 | Free shadcn/ui components and copy-paste examples, plus custom ReUI primitives, forever. |
| `@diceui` | product | [diceui.com](https://www.diceui.com/) | 267 | Accessible shadcn/ui components built with React, TypeScript, and Tailwind CSS. Copy-paste ready, and... |
| `@kibo-ui` | product | [kibo-ui.com](https://www.kibo-ui.com/) | 41 | Kibo UI is a custom registry of composable, accessible and open source components designed for use with... |
| `@coss` | product | [coss.com/ui](https://coss.com/ui) | 608 | A new, modern UI component library built on top of Base UI. Built for developers and AI. |
| `@hextaui` | product | [hextaui.com](https://hextaui.com) | 904 | shadcn/ui components, hooks and AI blocks built on Base UI, with loading, error, empty and other hard... |
| `@intentui` | product | [intentui.com](https://intentui.com) | 582 | Accessible React component library to copy, customize, and own your UI. |
| `@react-aria` | product | [react-aria.adobe.com](https://react-aria.adobe.com) | 159 | Customizable Tailwind and Vanilla CSS components with adaptive interactions, top-tier accessibility, and... |
| `@ui-layouts` | both | [ui-layouts.com](https://ui-layouts.com/) | 331 | UI Layouts offers components, effects, design tools, and ready-made blocks that make building modern... |
| `@fancy` | showpiece | [fancycomponents.dev](https://fancycomponents.dev) | 158 | Ready to use, fancy React components to make the web fun again. Free & Open Source. |
| `@uselayouts` | showpiece | [uselayouts.com](https://uselayouts.com) | 69 | A collection of premium animated React components and micro-interactions built with Motion for building... |
| `@wigggle-ui` | product | [wigggle-ui.vercel.app](https://wigggle-ui.vercel.app) | 131 | A beautiful collection of copy-and-paste widgets for your next project. |
| `@prequelui-animate` | both | [prequeluianimate.terravidhal.me](https://prequeluianimate.terravidhal.me) | 1748 | Animated components for shadcn/ui in React, Vue, Svelte, Solid and JavaScript: Base UI primitives,... |
| `@ncdai` | both | [chanhdai.com/components](https://chanhdai.com/components) | 79 | Pixel-perfect, uniquely crafted. |
| `@systaliko-ui` | both | [systaliko-ui.vercel.app](https://systaliko-ui.vercel.app) | 172 | UI component library, Designed for flexibility, built for customization, and crafted to scale across... |
| `@blocks-so` | product | [blocks.so](https://blocks.so) | 81 | A set of clean, modern application building blocks for you in your applications. Free and Open Source |
| `@evilcharts` | product | [evilcharts.com](https://evilcharts.com) | 302 | EvilCharts is an open-source chart UI website built with shadcn and Recharts, beautifully designed and... |
| `@assistant-ui` | product | [assistant-ui.com](https://www.assistant-ui.com) | 175 | Radix-style React primitives for AI chat with adapters for AI SDK, LangGraph, Mastra, and custom backends. |
| `@sureui` | product | [sureui.com](https://sureui.com) | 21 | Open source confirmation components for shadcn/ui: undo, hold to confirm, type to confirm and more. Built... |
| `@billingsdk` | product | [billingsdk.com](https://billingsdk.com) | 35 | BillingSDK is an open-source React and Next.js component library for SaaS billing and payments. It offers... |
| `@ai-elements` | product | [ai-sdk.dev/elements](https://ai-sdk.dev/elements) | 141 | Pre-built components like conversations, messages and more to help you build AI-native applications faster. |
| `@glint-ui` | showpiece | [glint-ui-seven.vercel.app](https://glint-ui-seven.vercel.app) | 369 | 354 animated React components you copy, paste and own: text effects, cursors, WebGL backgrounds,... |
| `@hairline` | both | [hairlineui.com/ui](https://hairlineui.com/ui) | 1269 | Interaction-first React components where every change of state morphs: one file each, no animation... |
| `@stealth` | product | [stealth.pm/ui](https://www.stealth.pm/ui) | 326 | Components that feel alive. A micro-interaction-rich React library: rich motion on every interaction,... |
| `@beui` | both | [beui.dev](https://beui.dev) | 235 | Bespoke motion components for React. Copy-paste components with shadcn-compatible installs, Tailwind CSS... |
| `@keyframeui` | showpiece | [keyframeui.com](https://keyframeui.com) | 300 | Animated React components built with Tailwind CSS, Motion and GSAP, installable with the shadcn CLI. |
| `@reactframe` | both | [reactframe.com](https://reactframe.com) | 584 | Animated React components, blocks and elements built with Tailwind CSS and Motion. 150+ free, open-source... |
| `@watermelon` | both | [ui.watermelon.sh](https://ui.watermelon.sh) | 1178 | Free, open-source React components, animated interactions, blocks, dashboards, and templates for shadcn/ui... |
| `@tailark` | product | [tailark.com](https://tailark.com) | 476 | Shadcn blocks designed for building modern marketing websites. |
| `@liquid-glass-ui` | both | [Liquid Glass UI](https://liquidglass.onemorethink.dev) | 21 | Liquid glass controls that bend the page behind them: buttons, switch, slider, tabs, menus, dialog, toast. Clear glass needs a picture, colour or type behind it. |

## Extended tier: searched by name when the core comes up short

Not configured, so they cost nothing until used. shadcn resolves any directory namespace on its own: pass the
group's names to `search_items_in_registries`, or run `npx shadcn@4 search @a @b @c -q "<query>"`. Pick the group that
matches the project (its framework, its style, or what is being built). Every library here answered a test search on
2026-11-29; 13 others that failed are left out.

### Distinct styles (retro, pixel, brutalist, skeuomorphic, terminal)

| Namespace | Site | Entries | What it is |
| --- | --- | --- | --- |
| `@0nlytype` | [thedirectors.agency/ui](https://thedirectors.agency/ui) | 848 | A component library made of type and nothing else: every control, sign and ornament is set in words. Two... |
| `@8bitcn` | [8bitcn.com](https://www.8bitcn.com) | 121 | A set of 8-bit styled retro components. Works with your favorite frameworks. Open Source. Open Code. |
| `@akssoraui` | [ui.akssora.com](https://ui.akssora.com) | 575 | An agent-native React component library with silk and edge variants, tactile obsidian surfaces, and liquid... |
| `@bevel` | [bevel-ui.vercel.app](https://bevel-ui.vercel.app) | 121 | Tactile, skeuomorphic React components for real product work: guarded switches, annunciators, motorized... |
| `@boldkit` | [boldkit.dev](https://boldkit.dev) | 119 | Neubrutalism component library with 43 components, 42 SVG shapes, thick borders, and hard shadows.... |
| `@neobrutal-ui` | [neobrutal-ui.andongmin.com](https://neobrutal-ui.andongmin.com) | 81 | Neobrutalist React UI with staged press feedback, shared themes, and editable Next.js page templates,... |
| `@neumorphism-ui` | [neumorphism-ui.andongmin.com](https://neumorphism-ui.andongmin.com) | 80 | Source-owned neumorphic React UI with Base UI primitives, editable templates, operational charts,... |
| `@nostalgia-ui` | [nostalgia-ui.com](https://nostalgia-ui.com) | 102 | Mac OS 9 styled components for React. 60 retro UI primitives with platinum bevels, system fonts, and... |
| `@termcn` | [termcn.vercel.app](https://termcn.vercel.app) | 344 | Beautiful terminal UIs, made simple. Ready to use, customizable terminal UI components for React. |
| `@thegridcn` | [thegridcn.com](https://thegridcn.com) | 144 | A Tron-inspired shadcn/ui theme system with Greek god color schemes, glow intensity levels, and sci-fi... |

### Vue, Svelte and other frameworks

| Namespace | Site | Entries | What it is |
| --- | --- | --- | --- |
| `@astryx` | [astryx.atmeta.com](https://astryx.atmeta.com) | 1023 | Meta's open source design system: accessible React components, hooks, examples, and page templates.... |
| `@canvas-ui` | [canvasui.dev](https://canvasui.dev/) | 456 | Creative html-in-canvas components. React, Vue, Svelte, TS. |
| `@esuiss` | [suiss.app/ui](https://suiss.app/ui) | 817 | Copy-paste components, patterns, interactions, charts and blocks for React with Next.js and Vite, React... |
| `@svelte-bits` | [sveltebits.xyz](https://sveltebits.xyz) | 218 | An open source collection of high quality, animated, interactive & fully customizable Svelte components... |
| `@vue-bits` | [vue-bits.dev](https://vue-bits.dev) | 218 | An open source collection of high quality, animated, interactive & fully customizable Vue components for... |

### AI and agent UI

| Namespace | Site | Entries | What it is |
| --- | --- | --- | --- |
| `@affectui` | [affectui.com](https://www.affectui.com) | 128 | Agent-ready React components for AI products – tool calls, thinking states, approvals, chat and inputs.... |
| `@ai2` | [ai2.design](https://ai2.design) | 414 | Agent-native design system for the shadcn CLI: 51 base components with a full variant, tone and size... |
| `@aicanvas` | [aicanvas.me](https://aicanvas.me) | 205 | Animated React components with AI reproduction prompts, alongside full design systems and templates.... |
| `@beamline` | [beamline.io](https://beamline.io) | 130 | Free MIT React components from Beamline UI, with the base styles and looks they need. The complete system... |
| `@bollard` | [bollard-ui.vercel.app](https://bollard-ui.vercel.app) | 352 | React components that catch costly user mistakes: amount readbacks, email typo checks, type-to-confirm,... |
| `@constella` | [constella.aayush.cv](https://constella.aayush.cv) | 150 | Base UI and StyleX components built to one design system: forms, overlays, data tables, charts and AI chat. |
| `@cortexcn` | [cortexcn.dev](https://www.cortexcn.dev) | 87 | The shadcn/ui components on the Cortexcn design tokens, page blocks for heroes, features, services, and... |
| `@creance` | [creance.pages.dev](https://creance.pages.dev) | 112 | React components for supervising AI agents: approvals, tool calls, run timelines, diff review and... |
| `@crucible` | [crucibleui.com](https://crucibleui.com) | 118 | Animated React components with real heat: 100+ free, MIT-licensed WebGL and canvas backgrounds, text... |
| `@eased` | [eased.dev](https://eased.dev) | 209 | Motion-first React components and blocks for shadcn, with tuned springs, light and dark themes, and an MCP... |
| `@elements` | [tryelements.dev](https://www.tryelements.dev) | 360 | Full-stack shadcn/ui components that go beyond UI. Add auth, monetization, uploads, and AI to your app in... |
| `@geturui` | [geturui.com](https://geturui.com) | 120 | Animated React components, blocks, charts and AI-chat UI built with Tailwind CSS v4 and Motion. Free MIT... |
| `@goodui` | [goodui.dev](https://goodui.dev) | 195 | Animated components and app blocks for shadcn: scheduling, dashboards, AI chat and more. 132 components... |
| `@hyperblur` | [hyperblur.dev](https://hyperblur.dev) | 1000 | Copy-paste React visual effects, components and page blocks. One shadcn command to install, MCP server for... |
| `@karaui` | [karaui.kamisama-v0.my.id](https://karaui.kamisama-v0.my.id) | 213 | Animated React components, AI agent interfaces and app blocks built with Motion and Tailwind CSS, with ten... |
| `@klarhimmel` | [ui.klarhimmel.com](https://ui.klarhimmel.com) | 466 | Free landing page blocks and sections for marketing sites: heroes, pricing, features, FAQs, testimonials... |
| `@knowns-ui` | [ui.knowns.dev](https://ui.knowns.dev) | 242 | The UI kit for AI products: live agent views, chat, app screens and marketing blocks for React, installed... |
| `@litt` | [littmd.vercel.app](https://littmd.vercel.app) | 272 | Technical precision, lit from above. Controls, overlays, data and agent components on warm stone neutrals,... |
| `@localmode` | [localmode.ai](https://localmode.ai) | 147 | Local-first, offline AI UI primitives + blocks - run ML models (chat, RAG, vision, audio) entirely in the... |
| `@minidev` | [ui.minidev.pro](https://ui.minidev.pro) | 557 | 500+ free components, blocks and motion pieces for product UI: data tables, billing, settings, command... |
| `@mischief` | [ui.tinkererslabs.com](https://ui.tinkererslabs.com) | 274 | A playful, high-utility shadcn registry: PDF, DOCX and JSON viewers, redaction and bounding boxes, agent... |
| `@ouro` | [ui.ouroboros.bot](https://ui.ouroboros.bot) | 525 | Human-facing React components built on Base UI and Tailwind CSS, with agent-readable contracts and... |
| `@pestoui` | [pestoui.vercel.app](https://pestoui.vercel.app) | 122 | Free, open-source React components for agent and dashboard products, built on Radix and Tailwind CSS v4. |
| `@pulld` | [pulld.pages.dev](https://pulld.pages.dev) | 149 | Typed, accessible, theme-aware React/Tailwind components installable by the shadcn CLI or your AI coding... |
| `@siteplane` | [ui.siteplane.io](https://ui.siteplane.io) | 783 | Finished React components with every state and micro-interaction built in, plus a skill for your coding... |
| `@uai` | [uaiblocks.dev](https://uaiblocks.dev) | 115 | Compound React components and page blocks with motion and micro-interactions built in, including AI agent... |
| `@uiarc` | [uiarc.dev](https://uiarc.dev) | 147 | React components and blocks with motion built in. Source you own, with Markdown docs and llms.txt so AI... |
| `@viberdy` | [viberdy.dev](https://viberdy.dev) | 187 | Animated React and Tailwind components in 14 design styles, from glassmorphism and aurora to kinetic type... |

### Motion, effects and backgrounds

| Namespace | Site | Entries | What it is |
| --- | --- | --- | --- |
| `@000h-cojeev` | [cojeev.com/ui](https://cojeev.com/ui) | 1876 | Expressive React components with organic shapes, purposeful motion, and source you can make your own. |
| `@01orbital` | [01orbital.dev](https://01orbital.dev) | 794 | Components, blocks and original art for shadcn: rich surfaces, quiet motion, and orbs. A free library... |
| `@atomloader` | [atomloader.roothq.tech](https://atomloader.roothq.tech) | 591 | Lightweight, customizable CSS-animated atoms loaders for React. |
| `@corsair-ui` | [corsairui.vercel.app](https://corsairui.vercel.app) | 148 | Copy-and-own React components for Tailwind CSS 3 and 4: forms, overlays, site chrome, motion, animated... |
| `@dashral` | [dashral.com](https://dashral.com) | 213 | Accessible React components with motion editions, plus free blocks for dashboards and landing pages. MIT. |
| `@davinciui` | [davinciui.com](https://davinciui.com) | 168 | 140+ interactive React and Tailwind CSS components with motion, WebGL and cursor-driven effects. Copy,... |
| `@devsloka` | [ui.devsloka.in](https://ui.devsloka.in) | 103 | Animated React components, blocks, backgrounds and hooks built with Tailwind CSS and Motion. Copy the... |
| `@dotmatrix` | [dotmatrix.zzzzshawn.cloud](https://dotmatrix.zzzzshawn.cloud) | 91 | Production-ready dot-matrix loading components for React, featuring square, circular, and triangle... |
| `@furin` | [furin.dev](https://furin.dev) | 92 | Animated React components with zero dependencies: text effects, living backgrounds, tilt cards, cursors... |
| `@gooseui` | [gooseui.pro](https://gooseui.pro) | 126 | Open source component library with animated components, beautiful effects, and custom toast notifications.... |
| `@honestui` | [honestui.com](https://www.honestui.com) | 214 | React UI components, animated interactions, shaders, and charts distributed as editable source. |
| `@kanpeki` | [kanpeki.vercel.app](https://kanpeki.vercel.app) | 259 | A set of perfect-designed components built on top of React Aria and Motion. |
| `@keyframery` | [keyframery.com](https://keyframery.com) | 100 | An open-source motion layer for shadcn/ui. One <Cuts /> line animates your dialogs, sheets, tabs and... |
| `@kind-ui` | [kindui.dev/charts](https://kindui.dev/charts/) | 414 | Editable React chart compositions backed by Kind UI Core, with explicit data, accessible interactions, and... |
| `@miseui` | [miseui.junsu4621.workers.dev](https://miseui.junsu4621.workers.dev) | 188 | Whole screens, palettes and living effects for developers who do not design, each with the psychology... |
| `@motiq` | [motiq.dev](https://motiq.dev) | 100 | Production-ready animated React and Next.js components — accessible, reduced-motion-safe and RSC-safe —... |
| `@ndeko` | [ui.ndekocode.dev](https://ui.ndekocode.dev) | 1216 | React components, blocks and templates that animate every change of state, built on Base UI, motion and... |
| `@ns-ui` | [design.helpmarq.com](https://design.helpmarq.com) | 542 | 389 animated React components for Tailwind v4 and React 19, with a CLI and an MCP server. |
| `@pluginui` | [pluginui.com](https://pluginui.com) | 332 | Design modern interfaces for instruments and effects, on the web or in native DAWs. Customizable controls... |
| `@soonish` | [soonish.rushikeshmahajan.com](https://soonish.rushikeshmahajan.com) | 92 | 91 loading animations for React, each on a 5×5 grid of dots, animated with plain CSS. Server Component-ready. |
| `@usva` | [usva.build](https://usva.build) | 83 | A React design language in three themes, where kajo is atmospheric and dark, sisu is dense and quick, and... |
| `@vip-ui` | [vip-ui.dev](https://vip-ui.dev) | 292 | Accessible, motion-rich React components, blocks, and charts built on React Aria and Tailwind CSS v4. |
| `@xevrion` | [lab.xevrion.dev](https://lab.xevrion.dev) | 204 | A lab of small, crafted interaction experiments for React, built with Tailwind CSS v4 and Motion. Buttons,... |

### Landing pages and marketing blocks

| Namespace | Site | Entries | What it is |
| --- | --- | --- | --- |
| `@7ovr` | [7ovr.com](https://7ovr.com) | 248 | A collection of shadcn/ui blocks and page templates for building modern, fast, and beautiful websites.... |
| `@bundui` | [bundui.io](https://bundui.io) | 217 | A collection of 150+ handcrafted UI components built with Tailwind CSS and shadcn/ui, covering marketing,... |
| `@cnippet-blocks` | [blocks.cnippet.dev](https://blocks.cnippet.dev/) | 111 | Cnippet Blocks: 110+ free, production-ready website sections (heroes, pricing, features, FAQs,... |
| `@dresscode` | [dresscodeui.com](https://dresscodeui.com) | 170 | Nine ready-made themes for shadcn/ui, each with its own colors, fonts and corners in light and dark, and a... |
| `@weinc` | [we.inc/components](https://we.inc/components) | 746 | Free MIT-licensed React + Tailwind components, sections and page blocks from WeInc, built for landing... |

### App, dashboard and data UI

| Namespace | Site | Entries | What it is |
| --- | --- | --- | --- |
| `@8starlabs-ui` | [ui.8starlabs.com](https://ui.8starlabs.com) | 80 | A set of beautifully designed components designed for developers who want niche, high-utility UI elements... |
| `@audio-ui` | [audio-ui.dev](https://www.audio-ui.dev) | 602 | Accessible audio controls for React: knobs, faders, XY pads, meters, waveforms, timelines, sequencers and... |
| `@blode` | [blode.co/ui](https://blode.co/ui) | 100 | An open-source registry of accessible React components built on Base UI and Tailwind CSS v4. Install with... |
| `@caliper` | [caliperui.site](https://caliperui.site) | 133 | React components, blocks and complete product screens drawn to one specification. Accessible by default,... |
| `@chartory` | [usechartory.com](https://usechartory.com) | 198 | 100 free, MIT-licensed chart types for React, laid out from your data at four sizes: sankey, gantt,... |
| `@cnippet` | [ui.cnippet.dev](https://ui.cnippet.dev/) | 1450 | Cnippet UI is a production-ready, curated set of accessible and composable React components—built with... |
| `@cubby-ui` | [cubby-ui.dev](https://www.cubby-ui.dev) | 83 | An opinionated component library with curated styling and simplified patterns for common use cases. Built... |
| `@designali` | [designali.com](https://designali.com) | 3123 | Where thoughtful design meets production-ready code. I design and build digital experiences that look... |
| `@devl` | [devl.dev](https://devl.dev) | 260 | Hand-crafted layouts and UI primitives for shipping fast. |
| `@flx` | [ui.flexnative.com](https://ui.flexnative.com) | 415 | A collection of customizable UI blocks with interactive live previews |
| `@getitdone` | [github.com/getitdone-gmbh/kette-design-community](https://github.com/getitdone-gmbh/kette-design-community) | 158 | React primitives for complex business software from the Get IT Done design system. Radix UI based,... |
| `@gridcn` | [gridcn.vercel.app](https://gridcn.vercel.app) | 114 | An editable, composable data grid for the shadcn/ui ecosystem: range selection, spreadsheet clipboard,... |
| `@keyline-ui` | [keyline-ui.dev](https://keyline-ui.dev) | 189 | React components for dense, work-heavy interfaces: toolbars, data tables, menus, inspectors and app... |
| `@moduix-react` | [moduix.dev](https://moduix.dev) | 118 | Ark-first React components, blocks, and themes with native CSS, available as a package or a... |
| `@notra` | [ui.usenotra.com](https://ui.usenotra.com) | 133 | Components and blocks for building modern dashboards, straight from the design system behind Notra. |
| `@oui` | [oui.mw10013.workers.dev](https://oui.mw10013.workers.dev) | 137 | React Aria Components with shadcn characteristics.Copy-and-paste react aria components that run... |
| `@pacekit` | [ui.pacekit.dev](https://ui.pacekit.dev) | 304 | Carefully built UI blocks for real apps and dashboards, designed to integrate smoothly from early ideas to... |
| `@panelui` | [panelui.dev/docs/web](https://panelui.dev/docs/web) | 87 | Tailwind CSS components for React: KPI tiles, a lane board, flow diagrams, an interactive globe and more,... |
| `@preskok` | [ui-three-mu.vercel.app](https://ui-three-mu.vercel.app) | 276 | Accessible, production-ready React components built with React Aria Components and Tailwind CSS. |
| `@shadcnui-blocks` | [shadcnui-blocks.com](https://shadcnui-blocks.com) | 405 | A collection of premium, production-ready shadcn/ui blocks, components and templates. |
| `@synccn` | [synccn.com](https://synccn.com) | 423 | Free, open-source React components and blocks built with Tailwind CSS. Install them with the shadcn CLI... |
| `@uiception` | [uiception.com](https://uiception.com) | 140 | Launch with everything built. Just make it yours. |
| `@venusui` | [venusui.com](https://venusui.com) | 290 | React components, blocks and page templates for shadcn/ui and Tailwind CSS v4, free under the MIT license. |
| `@wideset` | [wideset.co](https://wideset.co) | 166 | Wideset, the Widelab design system: React components, tokens and stylesheets. |

## Uiverse

Not a registry, searched by grep: **[Uiverse](https://uiverse.io)** (`uiverse-io/galaxy`, MIT), 3,800 community
HTML/CSS elements. Plain CSS, so it ports to any stack.

## Adding a library

Find it in https://ui.shadcn.com/r/registries.json, add `"@name": "<url>"` to `catalog/components.json`, and add a
row here. The MCP server picks it up on its next start.
