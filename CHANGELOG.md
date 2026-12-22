# Changelog

## 1.4.0

- **Fewer checks, better aimed.** The three overlapping check steps are one: the scripts measure what can be measured,
  and the agent looks at what they can't judge. The main guide is shorter, with the same rules.
- **Things are watched while they move.** The story check films a product between its poses, alone and up close, and
  follows pinned sections all the way through, so a lid that cuts through its flask shows up before you see it.
  `--moves` runs only that part, in under a minute.
- The page check lists controls too small for a thumb and text too small to read on a phone.
- The scroll story guide is read only when a page has a scroll story.
- **140 libraries:** Liquid Glass UI joins the index, with 21 glass components.

## 1.3.0

- **Phones checked the way they really look.** The final look now catches two things screenshots miss: Safari's
  status bar and bottom bar not matching the page (in light and in dark mode), and text squeezed into a column a few
  words wide because a grid didn't stack. Both must be fixed before Magpie hands the page over, and it checks phones
  on the built site, where CSS can load in a different order than on the dev server.
- **Pages fill big screens properly.** The look measures how much of a 1440 and a 1920 screen the page uses and
  widens the layout when it stops growing, without zooming anything up. Logos that turn white in dark mode get
  flagged.
- **Your own colours.** With no brand colours yet, Magpie picks a palette of its own instead of borrowing the
  reference site's accent.
- **Taste:** the interview asks whether to use your taste or none, per project.
- **Scroll stories:** the final look waits for the story check, and a product's label swap never runs across text.
- Install wording for Claude Code, Codex and Grok Build (formerly Cursor): `npx plugins add cdaz-dev/magpie-ui`.

## 1.2.0

- **Sign in once, in your browser.** Magpie's index, references, picks and taste now come from Magpie's own server
  through your agent's app (Claude Code, Codex, Cursor). The first search asks you to sign in with Google or GitHub
  and click Allow; your agent keeps the sign-in. No token file on your computer, and `login.mjs` is gone.
- **One plugin for every agent:** `npx plugins add cdaz-dev/magpie-ui` installs it into Claude Code, Codex, Cursor
  and more.
- **Designs from a real reference.** Magpie picks an anchor site (or uses yours), studies it by looking at its film
  and heart sheet, and builds its sibling for your brand.
- **Scroll moments on every page, and page stories when they fit:** products that turn, slow first moves, and a story
  check that makes sure the product never hides text.
- **A final look before hand-over:** Magpie checks the finished page (console errors, phone width, cut-off text,
  accessibility) and fixes it until it's ready.
- The interview asks how many designs you want and whether you have sites you like.

## 1.1.6

- **Ready for the Claude plugin directory.** The plugin is now called `magpie-ui` (install with
  `/plugin install magpie-ui@magpie-ui`), as another plugin is already listed as "magpie".
- **No hook and no bundled search server.** The directory doesn't take them from new publishers. The compaction hook
  is gone; the optional component search server stays available through `setup.mjs mcp`, and `search.mjs` runs the
  same searches without it.
- The listing icon moved into the plugin folder; the README banner is smaller (6.5 MB to 4 MB).

## 1.1.5

- **The README describes Magpie as it is now:** the free account and how to connect it, 3 components placed a day
  free with Pro for more, your taste going with every search, and a new "What Magpie connects to" section listing
  every server the scripts reach and what each one is sent.
- **One component count everywhere.** The plugin, marketplace entry, README, skill and design guide all say 18,000+,
  the size of the index today.
- **`rank.mjs` reads no credentials.** It no longer uses `GITHUB_TOKEN` or the GitHub CLI's sign-in; it asks
  GitHub's public API and, past the hourly limit, keeps the last stars for the rest.

## 1.1.4

- **Reference sites are filmed properly.** `preview.mjs reference <url>` films a site the user added or named the
  way Magpie's own library was filmed: cookie walls, region prompts and discount pop-ups answered (also when they
  arrive mid-scroll), a frame each time the page changes, frames taken once smooth scrolling settles, and the installed
  Chrome so hero videos play. It flags bot checks, "not supported" pages and films that never moved. For those,
  `reference import <url> <screenshot | recording>` turns the user's own capture into the same frames.
- **Your own sites can be loved and switched off** on magpieui.dev, like the library's. A switched-off one never
  comes back; a loved one comes back a little more readily, still only when the project fits its note.

## 1.1.3

- **Your own references.** On magpieui.dev (Library > Sites) love the reference sites you like, switch off the ones
  you don't, and add your own with a short note. `find.mjs --refs` leans on them, but only among sites that fit
  the project: a loved site never pushes out one that suits the business better. Your own sites come up as
  YOURS when the project matches their note, with the command to film them.
- **Cards carry their sites.** A project using a friend's taste card also gets the sites that friend loves.
  "Make it look like their card" adds `--follow-card`, and the card's sites lead.
- **At the daily limit,** the agent shows your Pro offer and a link that opens checkout, plus the invite link.

## 1.1.2

- **Two more general rules.** Drag-to-spin objects built on motion tumble on release with a fast mouse, because
  `animate()` inherits a speed measured between sub-millisecond pointer events: pass `velocity` yourself. And
  `layout` on a box with text inside squashes and stretches the text: animate the real width instead.

## 1.1.1

- **Five more component gotchas.** Aceternity Spotlight ships no keyframes, Mise backgrounds and Usva atmospheres
  need their own colours set, Notra Edge Light is black light for light cards, and Hyperblur Cursor Trail never
  draws. A general rule too: Tailwind 4 only writes the colour variables your classes use, so a component that
  reads `var(--color-*)` in its own styles can render invisible.

## 1.1.0 (unreleased)

Magpie now chooses for you and shows you finished work; options come when you ask.

- **A free account, connected once.** Searching needs a free Magpie account (Google or GitHub). The first time,
  your agent runs `login.mjs`, which prints a link with the code filled in: open it, sign in, click Connect, and
  every session on that machine is signed in. `login.mjs status` shows who's connected and today's picks.
- **Your taste goes with every search.** The taste quiz, your saves and your Discover likes on magpieui.dev
  become look weights that searches lean toward (never past relevance; `--no-taste` for neutral). If your
  whole-site picks lean light or dark, `taste.mjs` says so, and Magpie uses it only when the product doesn't decide.
- **A taste per project.** Your taste is a card with a share code on magpieui.dev; collect friends' cards by
  their code or link. Tell your agent "use taste 7K2Q-M9" and that project leans toward that card while the others
  keep theirs (`taste.mjs use`, `list`, `mine`).
- **Fewer wasted rounds.** Scripts run as plain commands, guides are read with the file tool: no permission stops.
  A missed search is asked again differently before Magpie builds the part itself, and the section's idea comes
  first (components serve it, never the other way round). The first screen, nav included, is judged as one picture.
- **Pages that sell from a short brief.** Details the brief doesn't give become plausible stand-ins, listed in the
  report for you to check, instead of cut sections (never invented reviews, quotes or logos). The brand gets one
  visual idea carried through the page, and play-once animations start when they scroll into view.
- **Backgrounds decided on purpose.** The background is a slot in every hero: Magpie looks at candidates before
  choosing none, and says why. Components are restyled part by part through their slots and state attributes.
- **Colour-blind search.** Colour is the skin Magpie rewrites, so searches no longer filter or rank by light, dark or
  any colour: a dark showpiece can be exactly right on a light page once recoloured. `--theme` is gone.
- **A direction, chosen, not defaulted to.** For a new design Magpie studies references first (by the brand's world,
  reading the pictures), writes two or three directions from quiet to loud, and builds the one with the strongest idea
  the brand can carry; the report names the direction, the alternatives and a line per part (searched, picked or built).
- **Bold looks for brands with character.** A search that names who it's for or how it should feel ("hero for a
  surf shop, sunny") no longer pushes pixel, retro, brutalist, playful or skeuomorphic designs down; only plain asks
  ("toggle switch") keep the typical version first. Notes no longer warn about "too small" or "low contrast", which
  described our photos, not the components, and the spectacle-leaning look score isn't printed. 437 components that
  had no look description now have one.
- **The small things.** After the sections, a sweep for buttons with no response, content that pops in, and rare
  moments that deserve delight, each searched in the index (click effects, hover reactions, scroll reveals), gated
  by how often it's seen and what job it does (after Emil Kowalski's find-animation-opportunities, MIT). Pages show
  the product in use in the visitor's world, let visitors try it where cheap, and show physical products as objects.

- **Magpie's checked index.** Search goes to 13,000+ components we built, rendered and reviewed, found by meaning and
  by how they look (style, mood, colour, light or dark, motion, how well made), with typo tolerance. Each result
  comes with a description, the install command, notes from our own build of it (import its stylesheet, needs a
  sized container, needs real props, WebGL) and one numbered contact sheet, so your agent chooses by eye. Searching
  costs nothing per search: your own agent checks the fit.
- **Picks by default.** Magpie maps your page into parts, picks for each, installs from the library, keeps the
  component's engine (motion, effect, interaction) and rewrites its skin to your design, finishes it (real content,
  every state, phone and desktop, keyboard and screen readers) and checks it on your real page with the new
  `preview.mjs look` before you see it.
- **A section is a composition.** Heroes, features and pricing are built from several components chosen together,
  from a guide of layout ideas.
- **Options on your real page.** Ask for options and Magpie builds a few different ideas on your own site; a small
  glass bar flips between them. No confirm button: tell your agent which you like. Works for one section, several,
  or whole-site drafts. `preview.mjs look --option "Hero=2"` photographs any idea.
- **Library links.** Paste a magpieui.dev link and Magpie installs that exact component.
- **Icons and logos.** `icons.mjs` (190+ permissive icon sets) and `logos.mjs` (real brand logos), never drawn by hand.
- **`source.mjs`** shows a component's packages, files and props with defaults in one call; **`preview.mjs look dist`** serves a built folder itself. Fewer rounds, less to re-read: cheaper and faster runs.
- **`fitcheck.mjs`** flags hardcoded colours, off-scale sizes and duplicate primitives after fitting.
- The side-by-side picker is still there when you ask for it by name.

## 1.0.34 (2026-12-06)

Public release, with the website at [magpieui.dev](https://magpieui.dev). Since 1.0.0:

- The picker: options run live in your own page, with a sidebar of sections, a queue of the agent's work, a
  first-run tour, markup you can draw on and send back, and a chat to ask your agent from the page.
- Search covers every library in about two seconds (each library's own index, cached daily).
- Premium picks: when a paid component is clearly the best fit, it's shown beside the free options, labelled with
  its price. Free options come first and are the only ones Magpie picks by itself.
- Done is a real finishing pass: real content and states, phones, keyboard and screen readers.
- The design rules and the built-in humanizer that Magpie polishes by.

## 1.0.0 (2026-11-29)

First release: the `magpie` skill, 139 libraries (a 44-library core and 95 more in focus groups), the bundled
`component-catalog` MCP server, a library guide, and a porting guide for Vue, Svelte, SwiftUI, Flutter and Qt.
