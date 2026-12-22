# The side-by-side picker (legacy, only on request)

Magpie's default is: the agent picks one component per spot, fits and polishes it, and shows the user the result on
their real page (SKILL.md). Use this picker ONLY when the user explicitly asks to compare many options side by side
in a separate page ("open the picker", "show me all the options for every section"). It is being replaced by
options shown on the user's real page.

**Open the picker straight after the interview.** Don't make the user wait in the terminal: run
`node <skill>/scripts/preview.mjs serve --open --agent "<your name>"` in the background as soon as the interview is
answered (it opens their browser; give the link too, in case it can't). `--agent` is the name the user knows you by
(Claude, Codex, Gemini, Cursor): the picker's chat says "Ask Claude". Without it Magpie guesses from your shell, then
says "your agent". The picker shows a loading screen, the Magpie mark on a gradient with
the step you're on, until the first look is ready. Drive it with
`preview.mjs status __setup setup "<step>" <done> <total>` ("Reading your site", "Searching 140 libraries", "Fitting
the first options", "Checking them on your page"), and end it with `status __setup clear` once each section's first
3-4 options are fitted and audited. It fades into the picker. Options that land earlier stay behind the screen.

**Their current sections come first (review and polish).** For every section of an existing site, run
`node <skill>/scripts/preview.mjs current <url> --part "<part>" --selector "<css selector>"` before finding
candidates. It captures the live section sharp (3x) and writes it as the part's first option, "Current", tagged Yours;
give the slot the shape it prints. A local site needs serving first (its dev server, or `python3 -m http.server` for
plain files). For a React site you can import, a Current tile that renders their real component is even better. The
picker opens looking exactly like their site; if they keep Current for a section ("Keep my current one"), leave that
section alone when you build.

## Modes

- **Pick together** (the default for taste calls: anything people will look at). The user flips through each part's
  candidates in the picker and chooses one per section (Use component); what they lock tells you what else they liked. Put your own reason
  for each candidate in its meta (`why`), short and specific.
- **Autopick** (when the user says to choose for them, "just build it", "surprise me", or the agent is running
  unattended). Judge the recordings yourself against the goal: drop anything still, erroring, slow to record or
  off-brief; then choose per part for fit with the goal, the strongest motion, and consistency with the other parts
  (one palette, one mood, no two effects fighting for attention). Build the finished result, then report each pick
  with a one-line reason and the runner-up, and leave the picker running so the user can swap any part.
- **Small and obvious** (one plain control in an app that already has a look): skip the preview, pick the best
  fit, and say which and why.

## In your site

When the project already has a look (an existing site or app, even a Qt or SwiftUI one), show the candidates inside
it, not bare. Build a **scene**: a rough replica of the page being changed, in `src/scenes/<name>.tsx`, using the
project's real colours, fonts, radii, copy and layout (read them from its code, CSS variables or screenshots). It
is a stand-in, not the real app. Put a `<Slot part="Hero background" />` where each part goes; the scene receives
`Slot` and `Section` as props. Give every slot that holds content its **job and sample content**: `<Slot
part="Reminder" job="A reminder card" sample={{ title: 'Water the plants', when: 'Every Monday 7:30' }} />`, taken
from the project's real data or the interview. Each candidate's `Fitted` receives `{ sample, job }` as props. Wrap each block of the page (its heading, copy and slots) in `<Section id="What it
does">` inside a column container (`display: flex; flex-direction: column`): the user can drag blocks into a new
order in the picker, saved as `order: { "<scene>": [ids] }` in picks.json. Build the real page in that order. Then give every tile an `export function Fitted()`: the candidate adapted with
[references/adapting.md](references/adapting.md) (the project's accent colours fed into the effect's colour props,
its radii and fonts, its real copy). **Slots are see-through: a component sits on the page's own background**, the way it would on the real site. Give a slot a backdrop only where the design has a panel (a banner's image area), and in `Fitted()` drop any full-size background the component paints itself (a black root, a canvas cleared to black, a `background` prop) unless that colour is the effect. `audit` flags anything left as BOXED. Backgrounds fill their slot; anything designed for a full screen goes inside
`<FitBox w={1280} h={720}>` from `@/magpie-fit`, which renders it at that size and scales it to the slot.

Fitting is design work, not recolouring. Lay each candidate out the way a real site would: effects that are an
object (a globe, a prism, a beam) sit to one side of the text, busy backgrounds get a dark fade behind the text
column, headline effects render the product's own name at a real headline size, and grids get the product's own
features and real images. Premium candidates can't be fitted before purchase: show the seller's demo and say so.

**Judge candidates on design, never on what they were built for.** Search and shortlist wide; a component made for
something else can be the best answer (a meeting-slot picker became one user's favourite reminder card). Never drop a
candidate for its original purpose: put the slot's sample content into it. When its structure can't take the content
with a quick swap of props or text, show it as it comes with `asIs: true` in its meta (the picker tags it "Other use":
built for something else, shown for its design) and let Polish adapt it if the user picks it. Drop only what is
broken, blank, still (for a showpiece) or ugly.

**Show the product by building it, not by screenshotting it.** When a section shows the user's own product (its UI,
its features, its dashboard), make small live pieces of that UI from the components already in their codebase: real,
sharp, moving, sized to the slide. Write them once in a shared file and pass them to every candidate of the section, so
it costs one build, not one per candidate. A screenshot is the fallback: at 2x or more, cropped tight to the piece of
UI, shaped to its frame. Name things the way a first-time visitor would understand them ("your page", not the
product's internal word for it). `audit` flags BLURRY images.

**Audit before the user sees it.** Run `node <skill>/scripts/preview.mjs audit`: it puts every candidate into its
slot, photographs it, flags blanks and writes `out/audit/audit-sheet.png`. Look at every image. Fix or drop
anything blank, cropped, overlapping or unreadable (fix demo content; never drop a candidate for what it was built for), re-run the audit, and only then open the picker. The
first look should be the best version, not a draft.

The picker opens in the **In your site** view whenever a scene exists (S toggles bare): the page with every part
filled, the current part showing the candidate being flipped, the others showing the user's picks. Hovering a
section shows a pill to flip it in place and opens that part in the sidebar, whose branch menu lists each part's
candidates and swaps them instantly.

**Adjust:** each section's pill has Adjust: drag to move, corners or scroll to scale evenly, sides to widen or
heighten (only for candidates inside a `FitBox`), double-click to reset. It is saved per candidate in `picks.json` as
`adjust: { "<slug>": { x, y, s, dw, dh } }`: x and y in % of the section, s a scale, dw and dh how much wider or
taller the component's layout box is. Nothing is stretched: with dw 1.1 the component is laid out 10% wider and
reflows (a grid gets wider columns). Apply all of it when building: move and scale the component inside its section,
give it the wider or taller layout box, then check it in the real page.

## Taste and more rounds

Tag every candidate with a few `traits` in its meta, from a small shared vocabulary (motion: calm, subtle, bold;
look: glow, minimal, glossy, soft, textured, retro, playful, editorial, monochrome, colourful, clean; technique:
WebGL, WebGPU, 3D; content: rich content). The picker sums the traits of what the user locks and uses into
`taste` ("bold motion, glow, colourful") , ranks the pool by it, and names it in the refresh tooltip.

**Find more than you show (the pool).** Every section shows at least eight options, and a refresh brings back a
full eight. So for each part find about twenty: show the best eight, give the rest `pool: true` in their meta (the
picker tops a section up from its pool by itself). The picker keeps
pool candidates hidden until the user refreshes, so a refresh swaps in new options instantly instead of waiting on
you. Audit the pool too: a refresh must never reveal something broken.

In the sidebar each candidate has **Use component** (the section's choice) and **Lock component** (it survives
refreshes). **Refresh section options** swaps every option that isn't locked or in use for the next ones in the pool,
best taste match first; **Refresh all sections** does it everywhere. They write requests to `out/picks.json`, and the
picker can't search by itself, so after opening it run `node <skill>/scripts/preview.mjs wait` in the background;
it returns on a request or Done, with each section's state and its unused pool. Requests sent while it wasn't
running aren't lost: on start it returns every request that isn't finished yet, so run it again after each one. Two kinds of request:

- `refill`: a section's pool is running low. The user isn't waiting. Quietly find, fit and audit about `count`
  more for that part, write them with `pool: true`, and don't interrupt the user to say so.
- `refresh`: the pool ran dry and the user is waiting (the sidebar says "Finding n more"). Do the same, quickly;
  the picker swaps them in as they land.

- `polish`: the user wants `slug` reworked properly for their site (their `notes`, if any, come first). See
  Polish below.
- `chat`: a message from the chat at the bottom right (`text`, maybe `attachments`: screenshots to Read; `history`: the
  last messages before it, so you can follow the thread). Answer it
  first and fast: `preview.mjs reply <request id> "<answer>"`, a few plain sentences through
  [references/humanize.md](references/humanize.md). A question gets the answer. A change ("make the whole page
  calmer") gets a one-line reply saying what you'll do, then do it the usual way (status, refreshes, polishes) so it
  shows in the queue; when it lands, tell them with `preview.mjs say "<what changed>"`.

For refresh and refill, lean toward `taste` and the `liked` candidates and skip everything in `exclude`. New tiles make the
picker reload with every choice kept. Then run `wait` again.

**Done is a finishing pass, not a copy-paste.** The user sees a summary of their picks and can add final notes
before pressing Build it; `wait` then returns `done: true` with `doneNotes` (read them first: they are the last
instructions). What they approved is a design; Done turns it into finished work in their project. While you work the
picker shows "Building your design": report every step with `preview.mjs status __build build "<step>" <done> <total>`.
Sections they kept as "Keep my current one" stay untouched. The steps, in order:

1. **Build it.** Install from the official sources (step 6 of the Process), apply every pick with its adjustments
   (size, position, wider or taller box), the section order and the text edits, and the Polished version where they
   approved one. Read [references/gotchas.md](references/gotchas.md) first.
2. **Real content and states.** Real data instead of samples: their copy, images, links and numbers. Every state the
   section can be in: empty, loading, error, long text, many items, hover and focus. Nothing left from a library demo.
3. **Phones and every width.** Check 390, 768 and 1280+ px. Nothing sideways, no text cut off, touch targets at least
   44 px, heavy effects calmer or replaced on phones when they cost too much.
4. **Keyboard and screen readers.** Every control reachable and visible with the keyboard, in a sensible order;
   names on icon buttons, alt text on images, one h1, landmarks; motion respects `prefers-reduced-motion`.
5. **Compare with what they approved.** Serve the built page and run
   `preview.mjs compare --url <built page> --map map.json --phone --a11y` (map: each part to the CSS selector of its
   section on the built page). It photographs every section as approved in the picker next to the built one, the page
   at phone width (text cut off, anything wider than the screen) and runs axe. Look at every row of
   `compare-sheet.png`: the built section must read as the approved one: layout, motion, colours, copy, size. Fix
   every gap, every clipped line and every serious or critical axe problem, then compare again until it's clean.
6. **Report.** `preview.mjs built <file.json>`, `{ "summary": "<one line>", "changes": [{ "what": "Banner: Contour
   behind the logo", "where": "src/app/page.tsx" }], "url": "<where to see it, if served>" }` (one short line and one
   path per change): the picker shows it on a Built screen. Say what you checked and anything you couldn't do (a real
   data source that needs their keys, a state you couldn't reach). Plain words, through
   [references/humanize.md](references/humanize.md).

**Report progress while you work.** A refresh or a polish takes minutes, so the picker shows a progress bar on the
section. Set the step as you go: `node <skill>/scripts/preview.mjs status "<part>" <refresh|refill|polish> "<step>"
[done total]`, e.g. `"Searching libraries"`, `"Taking screenshots for the cards" 2 6`; `record` and `audit` set it
themselves when given `--for "<part>" --kind <kind>`. Finish with `status "<part>" clear`: for a refresh that also tells
the picker you're done, so a section that asked for 5 and got 4 stops showing "Finding 1 more" (if you forget, it stops
waiting a few seconds after the refresh is answered, or after 90 s).

## Explore fast, polish slowly

Explore is about range: find many options quickly and let the user's eye decide. Keep each draft light: the
component, the project's colours, the slot's sample content (its job, never the library's demo: a reminder card
says "Water the plants", not "Team standup"), the right size. The careful fitting (real images, finished copy,
filled layouts) waits for Polish.

**A few fitted first, the rest in the background.** Open the picker as soon as every section has its best 3-4
candidates fitted and audited: a fast, strong first look. Then fit the rest of each section's eight (and its pool)
while the user looks. New tiles pop into the open picker without a reload. Report it so the user sees the work in
the queue: `status "<part>" fit "Fitting 5 more to your page" <done> <total>`, then `status "<part>" clear`. Answer
the user's requests between batches; they come first. For a batch:

1. `fastadd @lib/a @lib/b ...`: fetches every item at once, one `npm install`; only items that need shadcn's own work
   go through the slow installer. Items whose registry needs an account are skipped. Each "added" line ends with the
   files' import paths (they keep the registry's folders, as shadcn does): import from those, never a guessed path.
2. **Premium for the same part** (see Premium picks): `premium.mjs index` once per run, the part's category, `shop`
   its gallery, choose up to two by eye, `describe` them, and add their tiles with `meta.premium`.
3. Write a spec (one line per candidate) and `tiles spec.json`: it writes standard drafts by kind (`background`,
   `text`, `block`, `raw`). Add `pool: true` for extras. In `el`, `S` is the slot's sample (`<Card title={S.title}
   />`), and `asIs: true` marks a candidate shown for its design.
4. `audit --only <slugs> --for "<part>" --kind refill`: photos per candidate in its slot. It reports BLANK, STILL
   (doesn't move at all) or HOVER (moves only under the pointer). Drop BLANK and STILL showpieces (backgrounds, text
   effects, motion blocks). Controls (inputs, toggles, date and time pickers, clickable cards) are still until used:
   keep them, and judge them by trying them; a small closed control can also read as BLANK?, so look at the photo. HOVER depends on the target:
   keep it for websites and apps (the picker tags it "Hover"), drop it for READMEs, GIFs and videos, where nothing
   can be hovered. CONTENT means the draft shows its library's demo text or none of the slot's sample: fill it with
   the sample, or set `asIs: true` if its structure can't take it yet. CONTENT is never a reason to drop a
   candidate. Look at the sheet once and move on.

Record films only for premium and WebGPU candidates (they need them to be seen at all). A batch of six should take a
couple of minutes, not ten.

## Sections and pages

The picker's section list is the page's outline, and the user can change it:

- **No component** is the last option in every section. In `picks.json` it shows as `{ picked: null, none: true }`:
  build that section without a component (or leave it out if it only existed for one).
- **Add a section** sends a `section` request: `part` (its name, use it as the slot's part), `page`, `after` (the
  section it goes after), `notes` and maybe `attachments`. Add `<Slot part="<part>" />` to that page's scene after
  `after`, with the section's own heading and copy around it, then find candidates for it with the fast lane (report
  progress under the new part's name). It shows in the list as pending until it has candidates.
- **+ Page** sends a `page` request: `page` (its name) and `notes`. Write `src/scenes/<page-slug>.tsx` (slug: lower
  case, dashes) with `meta: { name, order }` (order after the existing pages). Reuse the existing parts for
  anything shared (nav bar, footer, background): a part with the same name on several pages is picked once. Then add
  its own sections and find candidates for any new parts.

**✦ Write** sends a `copy` request: `scope` (text or section), `section`, `instruction` (Shorter, Punchier, Clearer,
"Write it for me", or their own words), and `targets` (each `orig`, the text's original wording, and `now`, what it
says now; a rough draft of theirs is the starting point, placeholder text means write it fresh). Read the page around
it for context, write the new text (short, their voice, through [references/humanize.md](references/humanize.md);
**Humanize** means apply only that guide and change nothing else), and answer fast: put
`{ "<orig>": "<new text>", ... }` in a file and run `node <skill>/scripts/preview.mjs answer <request id> <file>`. The
page types it in; no reload, no progress needed. This is the quickest request there is: answer it before anything
else in the queue.

The user can also **edit text on the page**: `copy: { "<scene>": { "<original text>": "<new text>" } }` in
picks.json. Use their wording when you build (and in polishes); it is their copy, so don't rewrite it.

A README is one page: give its scene `meta.kind: 'readme'`, and answer a `page` request with a markdown doc linked
from the README (`docs/<page-slug>.md`) or, if the user wants a site, a GitHub Pages page; say which in your reply.

Starting from scratch, write the outline first: one scene per page with a slot per section, from the interview,
before any search, so the user shapes it with these tools.

## Polish

Explore shows rough drafts: the right component, roughly fitted. Polish is the next step, for components the user
likes: the work you would do before it goes into the real site, done now so they can see it on their page first.
For a polish request, read the user's site, brief and `notes`, then the component's code, and add
`export function Polished()` to its tile:

- **Copy that reads as written by a person.** All copy you write goes through
  [references/humanize.md](references/humanize.md), always, not only when asked.
- **Real content.** Every image, number and line of copy is the product's own: screenshots and recordings of the
  actual product (take them; Playwright works), real feature names, real stats. Each card's picture shows what its
  text says. No stock art, no placeholder shapes, no other components' demos standing in.
- **The slot's job.** A candidate tagged `asIs` (built for something else) gets reshaped to do the slot's job with its
  sample content, keeping the design the user liked: change its structure and code, not just its text. Remove `asIs`
  from its meta once it does.
- **No gaps.** Fill the layout (a 3-column grid gets 3, 6 or 9 items, or explicit spans); nothing looks unfinished.
- **The page's own system: keep the engine, rewrite the skin** (step 7 above). Its type scale, spacing, radii,
  colours and primitives ([references/design.md](references/design.md)), hover and phone states, reduced motion.
  Change the component's code where the props don't reach, and run `fitcheck.mjs` on what you changed.

Then `audit --only <slug> --for "<part>" --kind polish`, look at the image, fix, and only then set
`polished: '<request id>'` in the tile's meta (that marks the request done in the picker) and clear the status. A polish request can carry `attachments` (absolute paths of screenshots the user pasted; Read them) and `marks`
(what the user drew on the section: circles, arrows, pen strokes and numbered notes, points in % of the section).
See them in place with `audit --only <slug> --marks`, and treat each mark as an instruction. Read every request whole (`notes`, `marks` with their `text`, `attachments`): a polish with no notes often carries its instructions in marks. Work polish requests in the order they were sent (`at`); the sidebar shows them as a queue. The
picker shows the polished version by default, with Draft/Polished to compare and Polish again for another pass.

## Preview tool

`node <skill>/scripts/preview.mjs <command>` (Node 20+): `init`, `fastadd`, `tiles`, `audit`, `serve`, `wait`,
`status`, `answer`, and `record` for films. Every command, the tile `meta` format, what `record` writes and the
`picks.json` format: [references/preview-tool.md](references/preview-tool.md). Each project gets its own app (`~/.cache/magpie/projects/<name>-<hash>/preview`).

