---
name: magpie
description: Before hand-building UI, find a polished ready-made component in Magpie's index of 18,000+ components from 140 open-source libraries (React Bits, Magic UI, Animate UI, Aceternity UI, Cult UI, SmoothUI, Kokonut UI, shadcn studio, Origin/coss, ReUI, Dice UI, Kibo UI, Tailark, AI Elements, assistant-ui, React Aria and many more), each one built, rendered and reviewed, searched by what it is and how it looks; then install it from its official source and fit it to the project's brand. Use whenever building, redesigning or polishing UI in any app or site, such as a button, toggle, switch, slider, tabs, menu, dialog, card, carousel, input, chat composer, toast, tooltip, loader, glass surface, background effect, text effect, hero, pricing, testimonials, footer or micro-interaction. Also use when the user asks to design or build a site, landing page or app screen, to review or improve an existing one, says the UI looks basic, generic or hand-made, asks for "options for" a part of their page, or pastes a magpieui.dev link. Works for React and Tailwind projects, and as a reference to port into Vue, Svelte, SwiftUI, Flutter, Qt/QML or plain HTML.
user-invocable: true
argument-hint: "[review | polish | options] [site, folder, URL or section]"
---

# Magpie

Hundreds of designers publish animated, accessible, well-tuned components for free. Magpie finds the right one for
each part of the user's page, installs it from its author's library and makes it belong to their brand, so the page
looks designed, not generated. The user sees finished work first; alternatives only when they ask.

`<skill>` below is this skill's own folder (where this SKILL.md is); every script is in `<skill>/scripts/`.
Magpie's index, references, picks and taste are **Magpie's tools** (`find_components`, `find_references`,
`open_library_link`, `pick_component`, `taste`, `account`), from the Magpie server that comes with this plugin. Every
one takes `project`: this project's folder name (the git repository's name when there is one), always the same one.
Below, `find_components("<query>", moving)` means: that tool, that query, that option switched on.

**First run of a session:** run `node <skill>/scripts/setup.mjs status`. If it says an update is available, tell the
user and offer to run the command it prints; once it has run, re-read SKILL.md from the path it prints.

**If this conversation was compacted,** read this file again before you go on: only its first part is brought back.

## Tools

**Run each script as one plain command with its full path, nothing around it:** `node /full/path/to/scripts/anchor.mjs
wise.com`. No shell variables (`S=...; node $S/...`), no `cd ... &&`, no pipes or redirects (`| grep`, `| head`,
`> file`): the scripts already print only what you need. Read files (these guides, sources) with your file-reading
tool, not `cat`; change files with your editing tool, not `sed` or a python script. Anything else makes Claude Code
stop to ask the user's permission, or refuse outright in an unattended run, and every refusal is a wasted round.

- **`find_components("<what it is and how it should look or move>", limit, moving, section)`:** Magpie's index, searched
  by meaning, look, motion and what each component does. For engines once the page is designed, or for options. Returns a
  list and ONE numbered contact sheet: **look at it and choose by eye**, and never download code to guess what something
  looks like. **You** check the fit: drop what isn't really the thing asked for (a loading screen is not a spinner). Follow
  the **notes** from our build (stylesheet to import, needs a sized container, real props, WebGL, problems found). Ask in
  plain words of your direction ("pricing section with a monthly yearly toggle for a design tool, editorial"); words after
  "with" count as features, a library's name searches that library. Colour and light or dark are ignored on purpose:
  colour is the skin you rewrite, so a dark showpiece can be right on a light page.
- **`pick_component(id, spot: "<spot>")`:** gives the install command and notes and counts the pick (free: 3 a day; Pro:
  unlimited). Swapping within a spot is free 10 times a day, so give every idea for one spot the SAME name. Out of picks: tell the user
  plainly (it says when the next frees up, their invite link and Pro) and build that spot from the project's own
  components; never get around the limit by installing from the library by hand.
- **`open_library_link`:** opens a link the user copied from the Library (magpieui.dev/c/...).
- **`find_references("<what it is, who for, how it feels>", kind)`:** 200+ strong sites, each filmed whole and studied.
  `site` finds **anchors**. Other kinds find one part or page: `hero`, `pricing`, `faq`, `footer`, `"pricing page"`,
  `"product page"`, `"menu"`, `"changelog"`, `"docs home"`, `"customers page"`, `"about page"`, `"careers page"`,
  `"download page"`, `"sign-up page"`, `"work index"`, `"blog index"`, `"404 page"`, `"fees page"`, `"security page"`,
  `"rooms"`. Use them for a part your anchor lacks, asked for in the anchor's look ("pricing with a plan comparison, giant
  bold capitals on a bright colour band, like wise.com"). The user's loved sites rise, switched-off ones never show, their
  own come back as YOURS. Never copy a site's brand, words, images or code.
- **`anchor.mjs <site or page URL> [--dark] [--other]`:** a reference's **heart sheet** (what makes it work, scale, section
  map, signature moments, what must survive a rebrand), its design system, and a **film of the live site** (the library's
  film when it can't be filmed). **Read every page of the film.** `--other`: the second version some sites serve. Run
  `preview.mjs init` once in the project first. `system.mjs <site>`: the design system alone.
- **`preview.mjs reference <url>`:** films a site that isn't in the library, or one the user chose, as it is now. Spoiled
  (bot check, blank)? Ask the user for a full-size screenshot or recording: `preview.mjs reference import <url> <file>`.
- **`preview.mjs look <url | dist> [--a11y]`:** photographs your page whole and by section, on desktop, a big screen and a
  phone, and measures it (step 7). Use the build: CSS order can differ from the dev server.
- **`preview.mjs story <url | dist> [--moves]`:** photographs pinned sections and page stories down and back up on desktop
  and phone, films the object between its poses, and flags blank frames, a stage that never releases, an object that never
  lands and text the product touches. `--moves`: only the film between poses (under a minute), for re-checking a fix.
- **`source.mjs <install command | registry URL | @lib/item> [--file <name>]`:** a component's packages, files, theme
  variables, and props with defaults (the knobs you art-direct with). Don't read whole registry JSON: it fills the context.
- **`fitcheck.mjs <files>`:** hardcoded colours, off-scale sizes and duplicate primitives, after you fit a component.
- **`photos.mjs search "<2-4 plain words>" [--wide | --tall | --square]`**, then `get <n> --out public/photos/<name>.jpg`:
  free real photos, credits written to CREDITS.md (CC BY ones also get a credit on the page). Only when this session has
  no image model (step 3). Never for the user's own product or team.
- **`icons.mjs search "<words>"` / `sets` / `get <set:name> --out <file>`:** 190+ icon sets. A new project's starter set
  (Lucide) is a default, not a choice: pick a family whose stroke, corners and weight match the direction and use it
  everywhere. **`logos.mjs search <brand>` / `get <brand> --out <dir> [--dark]`:** real brand logos.
- **`taste`:** action `mine` leans this project's searches toward the user's taste card, `none` turns that off (interview,
  question 7). **`account`:** who is signed in and the picks left. Magpie's tools need a free account: if they are missing
  or ask for sign-in, tell the user how (Claude Code: `/mcp`, choose magpie, Authenticate; Grok Build: `/mcps`, choose magpie, press `i`; once per app).
- **`search.mjs "<query>" [--libs @a,@b]`:** the libraries' own indexes, for items newer than Magpie's or when it can't be
  reached. What each library is best at: [references/libraries.md](references/libraries.md). Optional catalogue server:
  `setup.mjs mcp`.

## Commands

- **`/magpie`** (or any request to design or build UI): the flow below.
- **`/magpie review <site, folder or URL>`:** read the existing project, map its spots, and improve the ones that need
  it (the flow below, on an existing page). Keep what already works; say which spots you left alone and why.
- **`/magpie polish <section> [site]`:** the flow for one section only.
- **"options for <spot>"** (any wording: "show me other heroes", "different pricing"): see Options.
- **A magpieui.dev link** pasted in chat ("Use Silk from React Bits: magpieui.dev/c/react-bits/silk"): the user picked
  it in the Library. `open_library_link` with it, then install and fit it where they said (ask which spot if unclear).
- **A small, obvious request** ("a nicer toggle for this settings row"): search, pick the best fit, fit it, say why.

## The flow (default)

Magpie works like a designer with a well-stocked workshop and a wall of great work: **the taste comes from one great
reference, followed for real; the brand comes from the user; the parts come from the workshop.** Choose one anchor
site with the user, study it by looking at it, build this page as its sibling in this brand's colours, words and
pictures (no brand colours yet? choose a palette of its own, never the anchor's accent), then open the component index only to find working engines for the motion. Two habits ruin this and the
flow exists to stop them: searching components first (the page gets built around whatever came back), and treating
the reference as loose inspiration (a surface detail is borrowed, and the agent's usual page takes over: in Magpie's
tests, an agent anchored on Wise built the standard text-left, picture-right hero, nothing like Wise).

1. **Read the project, then the interview.** Stack, styling, the components it already has (its Button, Card,
   Input), its tokens (colours, type scale, spacing, radii) and its look.
   - **A fresh starter is not a look.** A project that is only a template's defaults (shadcn's neutral theme and its
     Button/Card, Geist or Inter by default, a "Vite + React" or "New project" page, a create-next-app demo) has no
     brand yet: treat it as a blank page and design the look from the brand, replacing those defaults. Keep a look
     only when someone chose it: their own colours, fonts, components or pages.
   - **Existing site or app:** no questions. Say in one line what you saw and are keeping ("Dark, compact, Inter,
     teal accent, little motion: keeping that"); the user corrects it if it's wrong.
   - **A new site, however detailed the brief: one round of questions** ([references/interview.md](references/interview.md)):
     what it is and who for, how it should feel and move, a page story (only for a product with a body), light or
     dark and any brand colours, fonts or logo, and whether there are sites it should feel like (**"No, you pick"**,
     the suggested answer, or **"Yes, I have some"**: then ask for the links or names next). Skip what the brief
     answers, and always **how many designs to make for them to choose from** ("One: your best" suggested, or a number;
     more than one means whole-site drafts on the options bar, options.md, **each anchored on a different reference site**). **Never show them the library's sites to choose from:** you choose the anchor (step 2), and the report
     reveals it after they've seen the page. **Stop and wait** for the answers. With no question tool, ask in your
     reply as plain text (numbered, a suggested answer each) and end your turn: that is how most users will answer.
   - **Only when the user says they can't answer** ("I'm away", "don't ask me anything"): don't ask; infer, and say
     what you inferred in the report. Having no question tool is not that.
2. **The anchor: study it, then build it for this brand.** Read [references/design.md](references/design.md) in full.
   - **The anchor** is the site the user named (several: the one that fits best, one idea from each other), or the
     one you choose: the best fit from `find_references("<what it is, who for, how it feels>", kind: site)`, read by
     eye (their taste card's loved sites rise when they fit). One anchor; a second site may lend one idea, no more.
   - **Study it by looking:** `anchor.mjs <site>`. Read its heart sheet, then open **every page of its film** and
     look for what the sheet names: the size of the type against the screen, how full each screen is, the structure
     of each section, the moments, what is off on purpose. It films the live site (falling back to the library's film
     when it can't), so what you see is current. If the user says the site looks different from your film, the site
     serves visitors different versions: ask which one they see (`--other` shows a second one when the library has
     it). Reading the sheet without opening the pages is not studying it.
   - **Write the page's section map from the anchor's**, before any code (in your reply, short): for each of the
     anchor's sections in order, this brand's version: same layout and structure, same scale and density, its moment
     translated to this product, in this brand's colours, words and pictures. **Missing parts:** a section this
     visitor needs that the anchor doesn't have (pricing, a menu, a spec sheet, the category's proof, design.md):
     find one in the anchor's look with `find_references("<the part> <the anchor's look in words>", kind: <part>)`,
     study its pages, and rebuild it in the anchor's system. **Extra parts:** an anchor section this brand doesn't
     need is dropped, not filled with something invented. **Departures:** any place you change the anchor's structure
     or scale, with the reason (the brand's content needs it, the user asked). No reason, no departure.
   - **Type:** the anchor's families, or the free substitutes its system names, at the anchor's scale and weights.
     Not your usual pairing.
   - **Scroll motion,** in three sizes. **A scroll moment** on every page: something tied to the scroll position, so it
     goes back when they scroll back, about the brand and sized to the volume (Wise's turning flags, words filling in as
     you read); a fade-in on every section isn't one. **A story section** (pinned, a few beats) when there is a real
     change to watch in four or more beats, and **a page story** (the product carries the whole page) only when the user
     said yes in the interview: for either, read [references/scroll-stories.md](references/scroll-stories.md) now and
     write its ledger with the section map.
   - **The concept,** in a few lines: the idea and the volume (design.md, "Volume"); the ground (what is behind the
     content, from the anchor); the category's proof (design.md) and where it sits in the map; and **the motion
     script**: the anchor's signature moments translated to this brand first (the heart sheet gives each a search
     phrase), then one crafted moment for every section, footer included, in specific verbs ("the nav shrinks into a
     floating pill as you scroll", "the price rolls digit by digit"). Sized to the volume; imagine freely.
   - **The test before building:** someone who knows the anchor should see the family resemblance in this map: the
     same structure, scale and moments, a different brand. If the map could pass for a default landing page, you
     have borrowed a detail, not the anchor: go back to its pages.
   On an existing page (`/magpie review`, `polish`), the concept is what the page already is plus what it is missing;
   gate each change with [references/spots.md](references/spots.md) and leave what works alone. When the user asked
   for a new look, choose an anchor with them the same way.
3. **Build the page yourself, all of it, from the section map:** the anchor's structure and scale, section by section,
   with this brand's layout details, type, colour, copy (through
   [references/humanize.md](references/humanize.md)), pictures, the signature moment, every section and state.
   **A picture only where it does a job:** showing the product, the visitor's world, or the result. Many pages need
   few or none: a dev tool shows its product working (real screens, code, the terminal) and strong type, never
   decorative stock photos; a section without a picture is better than one with a picture that says nothing.
   **Where a picture does belong, in this order:** (1) the user's own; (2) **generated**, when this session has an image model (an image
   MCP or tool, or the host's own image generation). **Look before deciding there is none:** many hosts list add-on
   tools only on request (in Claude Code, search the deferred tools for "image" or "generate"). Made for this page, in
   its light, colours and mood, and it can show a made-up product too (a can, a bottle, a box), transparent cutouts
   where they layer over the page. **When the page shows a physical product and an image model is here, generate the
   product** (every state a page story needs, from the same camera and light); drawing it in code is the fallback,
   because a drawn product is what most often makes a strong page look homemade. It spends the user's credits: ask
   once in the interview, with "Yes, generate them" as the suggested answer, then generate what the page needs and
   no more; (3) only when there's no image model, real photos of
   the visitor's world from `photos.mjs` (the beach the drink is for, the kitchen the tool lives in, the ingredients).
   Never emoji, blobs or a gradient standing in for a picture. A product with no photo and no image model is drawn
   properly (3D, canvas, SVG), never a card with its name on it. This is
   the page you would ship with no library, made as well as you can make it.
4. **Find engines for the motion.** Now read [references/gotchas.md](references/gotchas.md) and
   [references/adapting.md](references/adapting.md). Go down the motion script and decide each line by rule, not by
   how a result looks:
   - **The signature moment always gets a search**, in the showpiece tier (`find_components("<your verb>", moving)`; 3D,
     shaders, physics, text effects): this is where a library engine beats an afternoon of hand-written code by the
     widest margin. If nothing does it, build it yourself with the same ambition.
   - **Search for an engine** when the motion needs springs, physics, drag or momentum, canvas, WebGL or shaders, text
     effects, gooey or liquid shapes, numbers that roll, highlights that slide, or many parts moving together.
     Hand-written versions of these are where pages feel cheap, and authors have tuned them for days.
   - **Keep your own** for layout, type, colour, and plain fades and hovers.
   Search in the words of your script, for what it does ("nav highlight that stretches like liquid between links,
   springy"), never by the name of a control ("segmented control"), which only finds the usual control. Judge results
   by their `does` line: it was written from our own render and the code, so it says how the thing moves and responds,
   which no screenshot can. Take one when its `does` matches your verb at least as well as yours would. Ignore how
   it looks: you are about to replace all of that. If nothing does your verb, build it yourself and keep the idea.
5. **Fit it: their engine, your design.** Install from the official source (`pick_component`, then its install command).
   Keep the engine (the kind of motion, its physics or shader, the interaction model, the accessibility it handles),
   then **tune it to this brand**: duration, distance, springiness, intensity and trigger, using design.md's Motion
   rules and your reference's timing. The author's demo settings are a starting point, not the design. Replace everything visible with your design from step 2: colours as your tokens, your
   type, sizes, radii, borders, icons, copy, scaled and placed for this page (design.md, "Art-direct every pick").
   The finished part should look as if you drew it, because you did; only the way it moves came from the library.
   Run `fitcheck.mjs` on the files you changed.
6. **Finish it the first time.** The user's first look is the finished version, not a draft:
   - **Real content:** their copy, images, links and numbers; nothing left from a library demo. A detail the brief
     doesn't give is a plausible stand-in listed in your report, never a reason to drop a section the visitor needs
     (design.md, "Facts and stand-ins"). Copy you write goes
     through [references/humanize.md](references/humanize.md). No clip art or placeholder shapes; screenshots of
     their real product where a section shows it, real photos (`photos.mjs`) where a scene does.
   - **Every state:** empty, loading, error, long text, many items, hover, focus, selected.
   - **Every width:** 390, 768 and 1280+ px. Nothing sideways, no text cut off, touch targets at least 44 px, heavy
     effects calmer or replaced on phones when they cost too much.
   - **Keyboard and screen readers:** every control reachable and visible with the keyboard, names on icon buttons,
     alt text, one h1, landmarks; motion respects `prefers-reduced-motion`.
   - **No gaps:** layouts filled (a 3-column grid gets 3, 6 or 9 items); nothing looks unfinished.
7. **Check it: one full round, looking for the right things.** More rounds of the same check find nothing new; what gets
   missed is what nobody looked for. Build it, with a story section or page story run `preview.mjs story dist`, then
   `preview.mjs look dist --a11y`. The scripts measure phone width, console errors, cut-off and squeezed text, small
   controls, Safari's bars and accessibility, so don't re-check those by hand. Your eyes are for what they can't judge:
   - **Things while they move, not only where they stop.** `story` films a page story's object between its poses, up
     close, and a pinned section all the way through. Follow each part from one frame to the next: solid parts never cut
     through each other, jump, or hang where nothing holds them (scroll-stories.md, section 3). Each beat is there in
     order and the copy readable at each hold.
   - **Every interactive moment, by doing it:** trigger it in the headless browser as a visitor would (hover, click, tap,
     drag, scroll) with frames before, during and after. It happens on that action and only that one, nothing jumps or
     stalls, a loop doesn't read as a glitch, and **nothing below the part you used moved** (design.md). Every line of
     the motion script really happens on the page.
   - **Each section, whole and close:** the first screen as one picture, nav included; then the insides of cards, forms
     and pictures at full size (even padding, nothing floating, clipped or blank); the phone version.
   - **Against the anchor:** each section beside the anchor's matching film page: size of the largest type, how full the
     screen is, structure, moment, and how it grows on a big screen (the WIDTH line; `look <anchor url>` gives the
     anchor's). A gap you didn't name as a departure is a fix. First screen and footer first: they show it most.
   - **As the brand's designer and as the visitor:** the review checklist at the end of design.md, once, and the copy
     (humanize.md). Is the signature moment the best thing on the page? What would you change if this were your portfolio?

   Fix everything you found in one go, build, and run the scripts again, looking closely at what you changed. **Hand over
   only a build whose last verdict is READY**, since the user's first look is this page. A flag on something you did on
   purpose (a giant wordmark cropped by the screen edge) isn't a bug: keep it, mark decorative text `aria-hidden`, say why
   in the report, and don't flatten the design to silence a check.
8. **Report.** Short and plain ([references/humanize.md](references/humanize.md)): the anchor and what you took from
   it, the sections you brought in from other sites and the departures with their reasons; the idea, the
   signature moment and the scroll moment in one line each; then the motion script, one line per moment, with the engine you used (component, library, file)
   or "built it myself" and why; what you checked and anything you couldn't; and under "Check before publishing",
   every stand-in detail you wrote. End with: *"Want to see other options for any part? Say 'options for' and the
   part, like 'options for the hero'."*

**Work in few, full rounds.** Every round re-reads the whole conversation, so many small steps cost far more than a
few complete ones: write each new file whole rather than in many edits, change several things before one build, read
only the parts of a component's source you need, and look once, fix everything you saw, then look once more.

When anything breaks along the way: fix it, add a row to [references/troubleshooting.md](references/troubleshooting.md)
if it was Magpie's tool, and to gotchas.md if it would break the same way in a user's project.

## Options (only when asked)

When the user asks for options ("options for the hero", "show me 3 versions of the site", "other pricing ideas"),
build them **on their real page** and let them flip with Magpie's options bar: [references/options.md](references/options.md).

- **Default 3 ideas** ("more" = 3 more; "5 options for the hero" sets the count). For a section, each idea is a
  different composition ([references/compositions.md](references/compositions.md)), not one part swapped; for a whole
  site, each is a header-to-footer direction draft; for one small component, each is a different pick from
  `find_components` (leave out what's already there, add anything they said: "calmer", "more colourful").
- Each idea looks finished **at the width they are viewing on**; the full finishing (every width, state, keyboard and
  screen readers) is for the one they keep.
- No confirm button: they tell you what they like, often with changes ("A, but bigger and bluer"). Make the changes,
  keep that idea, delete the rest and the bar, finish it, and look.
- Only if they ask for the old side-by-side picker by name ("open the picker"): [references/picker.md](references/picker.md).

## Premium picks

Paid libraries in `catalog/premium.json` (React Bits Pro, Magic UI Pro, Shadcnblocks) can beat the free options for
showpiece spots. Check them for each showpiece spot (`premium.mjs index`, then choose by eye); when one is clearly
better, mention it in the report as an alternative, with its price, and say when a link is an affiliate link. Never
pick one for the user, never install, copy or recreate paid code, and never rebuild a paid component from its
screenshots or demo. When none suits a spot, say nothing about premium. Details:
[references/premium.md](references/premium.md).

## Respect the authors

- Search, view and install through the libraries' own public registries. Never re-host or bundle their code in
  something you publish.
- Keep licence notices and author headers. Licences differ between libraries (MIT, MIT with Commons Clause, custom
  free licences); read the one that applies before shipping, and tell the user if it limits their use.

## Don't

- Don't drop a component in unchanged when the project already has a look; it will read as a different app.
- Don't mix two glass styles, two radius scales or two control heights because two libraries disagreed.
- Don't show the user drafts, lists of names or a picker by default: show finished work, options on request.
- Don't pick an unusual style (skeuomorphic, retro, pixel, neon, brutalist) for a plain product screen, and don't
  rule one out for a brand with character: a surf shop, a toy store or an indie game studio can carry a look a bank
  can't. Let the brand's character decide, not the safety of the typical version. Put the brand and its feel in your
  searches ("hero for a toy store, playful"), or the index returns the typical version first.
- Don't animate width/height reflow where a transform or one height spring will do.
- Don't add a second animation library if the project already has one that can do the job.
- Don't draw icons or brand logos by hand, or stand in a letter-in-a-circle for a logo: use `icons.mjs` and
  `logos.mjs`. Don't invent customer logos the product doesn't really have.
