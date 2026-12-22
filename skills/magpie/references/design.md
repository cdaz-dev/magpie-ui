# Design basics: how to build pages people remember

Magpie gives you 18,000+ components. This file is how to put them together: what a good page is made of, how to
space and type it, and what to check. Read it before any design work: a new page, one new section, a redesign or a
review. Keep it practical: the user should see a page that looks designed, not assembled.

## Whose taste wins

This file has two kinds of rules.

- **Craft** rules (layout, type, colour and contrast, states, motion timing, access, performance) make any style look
  competent. They never fight a style, so always apply them.
- **Taste** rules (the "AI made this" test) are the habits that make a page look generated. Magpie promises polish
  without the slop, so apply them by default, every time, including the small ones.

Order of authority: the user's stated style or references, then their existing site or design system, then these
defaults. A taste rule is broken only on purpose: when the user asks for that look (a cream editorial page, a glassy
gradient hero, neobrutalist offset shadows), build exactly that, with good craft. Never break one by reflex.

When designing from scratch with no direction given, choose one clear direction from the register, the scene and the
brief (dark and cinematic, light editorial, playful colour...), build it finished, and say in the report which
direction you took and why. The user can ask for "options for the style" to see others.

## Two jobs

**Designing from scratch.** Start from the anchor (the one great site chosen with the user, studied through
`anchor.mjs`), build this brand's page as its sibling, then search components only for the moments you planned: the
index is for building your idea, not for having one. Write down:
1. *Register*: is this a **brand** page (landing, launch, portfolio: it has to impress once) or a **product**
   screen (dashboard, settings, editor: it gets used all day)? Brand pages take showpieces; product screens take
   calm, solid components and almost no decoration.
2. *Scene*: one sentence about who sees it, where and in what mood ("a developer deciding in 10 seconds whether
   to install a tool, on a big monitor at night"). Let it decide light or dark, loud or quiet. Never pick dark
   because tools look cool dark, or light to be safe. Only when the scene truly doesn't decide, use the user's lean from
   the `taste` tool (learned from whole-site picks).
3. *Volume*: how loud this brand is, read from the brief, the repo's existing look and the scene. A drink, a
   festival, a game or a toy shop is loud: big colour, big motion, physics, a signature moment that takes over the
   screen. A dev tool, a bank or a clinic is quiet: the same care, spent on precise type, exact spacing, small
   motion that answers the hand, one calm effect (a slow shader, a light that follows the cursor). Volume decides how
   far every moment goes; it never decides whether a section gets care. Quiet is not plain.
4. *Direction: the anchor's, for this brand.* The direction is not invented from nothing and not a blend of
   habits: it is the anchor's structure, scale, density, ground, type and moments (its heart sheet and its film),
   carried into this brand's colours, words, pictures and product. What you decide is the translation: what each of
   its sections becomes here, what its signature moment does for this product, where this brand's volume needs it
   louder or quieter. Choosing between directions happens when choosing the anchor (with the user, SKILL.md step 1),
   not after. White or cream is fine when the anchor is; never as a default of your own.
5. *Category proof*: every kind of product has a thing its buyers check before they trust it. Find it and make it
   a designed section, not a card in a grid: a drink or food shows a real nutrition label and the ingredients; a
   restaurant its menu and plates; hardware the object and its spec sheet; software the product working, live or
   recorded; a service its prices and finished work; an event the date, the place and the line-up; a course what
   you will be able to do after. Ask what a careful buyer in this category would look for, and put it where they
   look.
6. *Colour strategy* (see Colour), *type* (the anchor's families or their free substitutes) and *the section list*:
   the anchor's sections in its order, plus the parts this visitor needs that it lacks (Page anatomy), minus the ones
   this brand doesn't.
7. *How it sells*: **show the product being used, in the visitor's world.** The texts the staff actually get and
   the replies, the bottle on the table, the bill before and after: a scene the visitor recognises sells more than a
   list of features. **Show it working, on its own:** the demo plays when it scrolls into view and loops calmly, like
   a product video built from the real interface. Make it interactive only when the interaction is the product (a
   money app's converter, a calculator, a configurator) and works for real. Never a "replay", "try again" or "fire
   another" button, and never fake media chrome (play and pause, a timeline, a timecode) unless the product is
   video. A physical product is shown as the object itself (a bottle, a book, a box): if there's no
   photo and no component, make one (3D, an illustration, a drawn SVG) rather than standing in a card for it.
8. *Moments*: one **signature moment** for the page, the thing someone would film, ambitious enough that it could
   not be hand-written in an afternoon (a 3D product that turns, liquid type, a physics scene, a shader world); and
   **one crafted moment in every section**, footer included (the nav that shrinks into a pill as you scroll, a price
   that rolls to its new value, a toggle whose pill slides, a footer wordmark that reacts to the cursor, the next
   section peeking above the fold). Sized to the volume. Write them as verbs: what moves, what answers the hand.
Then build the page yourself, all of it, and only then find engines for the moments (SKILL.md, the flow).

**Reviewing an existing site.** Run the spot scan ([spots.md](spots.md)), then go through the review checklist at
the end of this file. Report the few changes that matter most, each with the part Magpie would fill.

## Page anatomy

A landing page is a sequence, each section with one job. The usual sections and their jobs (an order to start
from, not a template: this visitor's needs, the category's proof and the brand decide the real order and shape):

| Section | Job |
| --- | --- |
| Hero | Say what it is and make people stay. Usually the signature moment |
| Proof | Borrow trust, or show the category's proof (the label, the specs, the product working) |
| Features | Show what it does, with real visuals, not icon + heading + text repeated |
| How it works | Explain the flow |
| Showcase | Let them see it |
| Testimonials | Real voices: real names and faces only |
| Pricing | Help them choose, and make the plan the business wants chosen easy to choose |
| Final call to action | Ask once more, with an echo of the hero |
| Footer | Navigation and trust, and a last moment the brand can carry |

Not every page needs every section: cut what this visitor doesn't need. **An FAQ only when it earns its place:** the
category has questions that block a decision and the page can't answer elsewhere (a shop's shipping and returns, a
bank's "where is my money held", a paid tool's billing and cancelling, a dev tool's compatibility and data
handling), or the anchor has one. Then 4 to 6 real questions this buyer asks, short answers. Never as filler before
the footer, never invented to fill a slot.
**Nothing the visitor uses pushes the page.** Anything whose content changes when someone uses it (an accordion, a
"read more", tabs, a toggle that swaps content, a stepper or calculator that adds rows, a list that filters, a demo
that plays) reserves the height of its largest state: a min-height sized to it, rows that share a fixed frame (they
shrink, or the frame scrolls inside), answers in a fixed panel beside the questions, or one open at a time inside a
fixed frame. Using it must never shove the sections below down the page (blind test 5: a rent calculator grew a row
per housemate and pushed the next section off the screen). A short brief is not a reason to cut a
section they do need (what else it costs, where it works, who does the work): see "Facts and stand-ins" below.

**Give the brand one visual idea and carry it through.** Find a motif in what the business is (a wheel for a bike
workshop, a page edge or a print for photo books, a line of a bill for a cost tool) and use it in more than one place:
the hero, a divider, the icons, the closing section. Repeated, it makes the sections one brand; used once, it's
decoration. Build it from a component or draw it simply and well.

**Read the brief's character, then choose by feel.** Every brief has a character: its mood words, the look the
brand already has, who it's for. Every candidate has one too: soft or sharp, still or busy, organic or geometric,
quiet or loud. Match them, judging the candidate as it will look once you've fitted it, not as its demo looks. Choose
by the feeling the brand wants, not by what the product is about: what a component depicts is a weak reason to pick
it. Then ask the only question that matters: if this brand's own designer saw it, would it feel like theirs?

**Art-direct every pick: a component's defaults are its author's demo, not your design.** The same component can be
a loud centrepiece or a quiet texture depending on how you stage it, so widen what you consider and then push your
pick until it belongs:
- scale and crop: zoom in until a figure becomes texture, or out until it's a detail; let it bleed off the edges;
- strength: opacity, blur, line weight, density, glow, so it becomes atmosphere, or a feature; an effect that
  spills past its element (a halo, a shadow, a glow) is tuned to the brand's energy: a lighthouse game can take a
  wide warm halo, a perfume shop's button wants a faint one;
- placement and angle: behind everything, one corner only, diagonal, off-centre, masked or faded at the edges;
- motion: speed, amplitude, what triggers it;
- colour: the brand's palette, and how it blends with the page colour.
Use the component's own props first, then CSS on its container. Try two or three tunings, look at each
(`preview.mjs look`), keep the best, and say in the report what you changed and why.

**Design every section for two jobs: the visitor's and the business's.** A page exists to make something happen
(a sign-up, a trial, a sale), so think like the founder as well as the designer. Before building pricing, a hero, a
signup or a comparison, write down what the visitor is trying to decide there, what the business wants them to do,
and how this section can make that choice clear and easy, honestly, for THIS product. Design your answer first; if you want a check, look at how
three or more strong sites handle that decision afterwards (`find_references`), and take what improves yours. One
site's layout is one opinion; copying any single reference is not design.

An app screen is: navigation, a header with the screen's title and one primary action, the content, and its
states (empty, loading, error, success). Use product libraries; save motion for feedback and rare moments.

## Words

Copy is design too: generic words make a polished page read as generated. Before writing anything a visitor will read
(headings, plan names and descriptions, feature lists, buttons, small print, empty states), read
[humanize.md](humanize.md) in full; it's short. The core of it:
- Say the thing plainly, for this product's real visitor. No staging, no slogans that sound wise and say nothing.
- **Facts and stand-ins.** Never change or contradict a fact you were given. When the page needs a detail the brief
  doesn't give (prices of other services, the area served, what a plan includes, how a step works), don't cut the
  section the visitor needs: write a plausible stand-in that fits everything you know, and list every stand-in in
  your report under "Check before publishing". Never stand in testimonials, quotes, reviews, ratings, customer
  logos, awards or press: those are claims about other people; leave them out until the owner has real ones.
- Specific beats impressive: a concrete detail of what the product does beats any adjective.
- Buttons name what happens. Keep the voice the brand already has (BRAND.md, the existing copy).

## Craft: always

### Layout and spacing

- One spacing scale on a 4 px base (4, 8, 12, 16, 24, 32, 48, 64, 96, 128). Never invent in-between values.
- Rhythm comes from varying it: tight inside a group, generous between groups, very generous between sections
  (96-160 px on desktop, 64-96 on phones). Equal padding everywhere reads as monotony.
- A heading belongs to what follows it: more space above it than below.
- Group by closeness first. Reach for a box, border or background only when spacing can't do it.
- Cards only when the content is really a set of separate things. Never nest cards. Not everything needs a box.
- The squint test: blur the page in your mind. The main thing, the second thing and the groups should still read,
  in that order.
- Text measure 60-75 characters. Page container about 1100-1280 px; full-bleed only for heroes and showcases.
- Align to a grid and a few strong edges. Long paragraphs read better left-aligned; short headings and intros can be
  centred or not, whichever the section's layout calls for.
- Text never touches the edge of its box, nor the edge of the screen (at least 16 px on phones).
- Nothing clipped or covered: no text under another layer, no menu or tooltip cut off by a box that hides overflow.
- In a two-column opening, one column shouldn't run far past the fold while the other floats in empty space.
- Cards in a sideways scroller keep a gutter on both sides when at rest.
- Density follows use: tools stay dense, stable and predictable; brand pages can be looser and asymmetric.
- Phones first for spacing and tap targets (44 px), then widen.

### Typography

- Two families at most: one for headings (it can have character), one for text (it must read well).
- A clear scale with at least 1.25x between steps. Hierarchy by size and weight, not by colour alone.
- Big headings get tighter letter spacing (-0.02 to -0.04em, never past -0.04em) and tighter line height
  (1.0-1.15); body text 1.5-1.7. Nothing ever under 1.3; wider lines need more leading.
- Body text at 16 px (14 px only for secondary text). Anything people click or read, never under 12 px.
- `text-wrap: balance` on headings and `text-wrap: pretty` on body, so no line ends on one lonely word. Break a
  line by hand only on purpose, and check it at every width.
- No justified text in narrow columns: it opens rivers of white between words.
- Capitals and wide letter spacing (over 0.05em) are for short labels, never for sentences.
- Light text on a dark surface needs a little more line height, spacing and weight than the same text on light.
- Tabular numbers for prices, stats, timers and anything that changes, so digits don't jiggle.
- One idea per heading. Headings are statements, not labels ("Finds polished UI", not "Features").
- Heading levels never skip (an h1 then an h3): screen readers navigate by them.
- Load only the weights you use, with a matched fallback font, so text doesn't jump when the web font arrives.

### Colour and contrast

- Pick a strategy first: **restrained** (neutrals and one accent under 10%: the default for products),
  **committed** (one strong colour carries a big share of the page: the default for brand pages), **full
  palette** (3-4 colours with named jobs), or **drenched** (the colour is the surface: campaign heroes).
- Give every colour a role, not a place in a bag of swatches: surface, raised surface, text, quiet text, action,
  focus, border, and success, warning, error and info.
- Neutrals can lean slightly toward the brand hue, or stay plain grey when that suits the style. Avoid pure #000
  and #fff.
- New palettes in OKLCH, so steps in lightness look even; lower the chroma near white and black.
- Spend the primary action's colour on actions, not decoration.
- Feed the palette into every effect's colour props, so the showpieces belong to the brand.
- Contrast at least 4.5:1 for text (3:1 for large text), and 3:1 for controls, icons and focus rings. Over effects,
  put a fade or scrim behind the text column.
- Never grey text on a coloured background: tint the quiet text from the background's own hue.
- Colour never carries meaning alone: pair it with an icon, a word or a shape.
- Dark mode is designed, not inverted: raised surfaces get lighter, accents get re-checked for contrast.

### Components and states

- Every control has its states: default, hover, visible keyboard focus, pressed, disabled, loading, error, success.
- Buttons say what they do ("Save changes", "Send invite"), not "OK" or "Submit".
- Buttons have a hierarchy: the one main action per view carries the special button (the glow, the press, the
  sparks); secondary and tertiary actions are quieter members of the same family (outline, ghost, a text link with
  the same type and radius). A page where every button glows has no main action.
- Theme the browser's own parts too: text selection, caret, scrollbars, focus ring, link underline offset.
- One icon family at one stroke weight, optically centred in its button. Never emoji or text symbols as icons.
- Images keep their aspect ratio so nothing jumps while they load, ship responsive sizes and carry real alt text.
  No broken or placeholder images.
- Form fields have visible labels. Inputs at 16 px or more, so phones don't zoom in on focus.
- Errors say what went wrong and how to fix it, sit next to the field, and keep what the user typed.
- Loading says what is loading. Skeletons for content that's on its way; a busy button can't be pressed twice.
- Empty states say what goes here, why it's useful, and the first step. First use, everything cleared, no
  results, no access and failed to load are five different screens.
- Modals only when the task really needs an interruption or protected focus.
- Plan for the worst case: very long names, empty values, huge numbers, and text 30-40% longer in translation.
- The same text shouldn't appear three times in one card.

### Motion

- Motion has a job: feedback, showing where something came from, making a state change legible, explaining, or
  delight at a rare moment. Not "it looks cool".
- How often it is seen sets the budget: all-day actions barely move; first visits and rare moments can show off.
- Timing: 100-150 ms for feedback, 150-300 ms for state changes, 300-500 ms for layout and overlays, 500-800 ms
  for one deliberate entrance. Exits are faster than entrances. Ease out; showpieces can be long and slow.
- Animate transform and opacity first. Blur, clip-path, masks and shadows are fine when they stay smooth. Never
  animate width, height, top, left or margins: use transforms instead.
- Hover never moves the hovered element itself (it slides out from under the pointer and flickers), nor its
  neighbours: move something inside it.
- Hover previews wait for the pointer to settle: a short delay on enter, none on leave.
- Stagger only things that really are a list, and cap the total delay.
- One heavy effect per view. Everything else stays calm so the showpiece reads.
- Motion that plays once starts when the visitor can see it. A terminal typing, counters, a chart drawing, steps
  lighting up in order, a marker sweeping behind a phrase: start them when they scroll into view (IntersectionObserver,
  or motion's `whileInView` with `once`). Started on page load, they finish off screen and nobody sees them. Make each
  reveal fit its content (steps light in order, a chart draws), never the same fade-up on every section.
- Content is visible by default: if a script fails, nothing may stay hidden behind its reveal.
- Loops stop when they're offscreen or the tab is hidden.
- Springs are welcome; keep overshoot small unless the moment is playful on purpose.
- Respect reduced motion: gentler, not nothing. Feedback that confirms an action stays.

### Access and resilience

- Everything works by keyboard: visible focus, a logical tab order, focus kept inside an open modal, and a skip
  link on long pages.
- The page holds up at 200% zoom and with the reader's own font size.
- Drags survive a second finger or a cancelled gesture, and a swipe across a slider scrolls the page instead of
  grabbing the slider.

### Performance

- Heavy effects lazy-load and pause offscreen; WebGPU has a fallback.
- Keep blur, filters and shaders to small regions. `will-change` only while something is animating.
- No script errors on load: they silently kill reveals and interactions.

## Taste: the "AI made this" test

If someone could tell at a glance that an AI made the page, it has failed. The test is one question, asked of each
section: **would a person who sees a lot of websites find this generic, for THIS page?** The habits below are common
ways pages end up looking generated. They are examples to recognise, not rules: any of them is right when it serves
this brand and this content (a centred layout, an accent border, a glow, a serif headline), and avoiding them all by
reflex is its own kind of generic. What matters is that every choice is made for this page, not by default.

**Layout**
- Identical card grids: icon, heading, two lines, repeated six times. The icon tile stacked above every heading.
- The hero-metric template: big number, small label, gradient accent.
- The sample receipt, report or dashboard card beside the headline, as the hero object for whatever the product is.
  It's the default split hero. Show what only this product could show: its real output in its real setting, a
  scene, the brand's motif in motion.
- Every section the same height and padding.
- A small label (a kicker or eyebrow) above every heading, or a tiny pill chip above the hero headline. Let the
  heading stand on its own.
- Section numbers (01, 02, 03) unless the order is the point.
- A metaphor drawn literally: savings pots as liquid tanks filling up, money as water, growth as a plant, security
  as a padlock. Unless the brand is a toy or a game, show the real thing (the balance, the plan, the numbers) and
  design it well; the metaphor belongs in the copy, if anywhere.

**Type**
- Fonts from habit instead of from the anchor. The ones AI pages reach for when nobody chose them: Inter, Roboto,
  Space Grotesk, Plus Jakarta Sans, Bricolage Grotesque, Instrument Serif, Fraunces, Newsreader, Playfair, Recoleta,
  DM Serif, Archivo. Any of them is right when the anchor uses it (or its substitute is it) or the brand already has
  it; never as your go-to "characterful" pick. Bricolage reads cartoony on anything that must feel trustworthy.
- Timid type. The display size comes from the anchor: strong sites push their biggest type well past what feels
  safe (a measured study of 235 gallery sites: the top ones' largest text was typically about 8% of the screen width,
  the weak ones' 5%), weak pages sit in the middle. If the anchor sets its headline across most of the screen, so do you.
- Monospace as a "technical" costume. Use it for code, data and numbers.

**Colour and light**
- Purple-to-blue or violet gradients, cyan on dark, gradient text (a gradient wordmark as the one deliberate
  showpiece is fine).
- A cream or beige page picked because it feels tasteful, not because the brand calls for it.
- The palette anyone would guess from the category (finance navy and gold, health white and teal). Choose from
  the scene sentence instead.
- Coloured glows, halos and radial "spotlight" washes dropped in by habit. Real shadows have an offset and a blur. A
  ground chosen for the brand (a tuned gradient mesh, a shader, a texture) is the opposite of this and very welcome.
  (This is about CSS washes dropped in by habit. A background effect chosen, tuned and art-directed for the brand
  is design, not decoration: see compositions.md, the background slot.)

**Surfaces**
- Glass cards as decoration, and coloured side-stripe borders.
- A hairline border plus a wide soft shadow on every card: pick one way to show depth.
- A thick accent border on a rounded card.
- Hard offset shadows (4px 4px 0) outside a real neobrutalist style.
- Grid-line backgrounds, repeating stripes and grain as filler, unless the subject is a canvas, map or blueprint.
  Filler is the problem, not backgrounds: an empty plain hero is just as generic as a stock one.
- Clip-art scenes built from basic shapes, or fake hand-drawn doodles. Real illustration or none.

**Motion**
- Every section fading up the same way as it scrolls in.
- A story that should happen once, looped back and forth: a sunrise that sets again, a chart that un-fills, a build
  that takes itself apart. Play it once and let it rest; only ambient things loop (a drift, a shimmer).
- Hard repeating stripes or scanlines at large size (2 px lines every few pixels): they read as a rendering glitch,
  not as water or light. Soften them (blur, uneven spacing, a gradient falloff) unless a retro screen look is the point.
- Pulsing dots that aren't showing live data, and fake blinking cursors in heroes.
- Text that scrolls by on its own. (A logo loop is fine: nobody needs to read every logo.)

**Copy**
- Copy that restates headings, filler intros, em dashes, sales voice: run every line through
  [humanize.md](humanize.md).

## Shipping basics

People make products with Magpie, so a page isn't done until these are there:
- A 404 page in the product's voice that links home.
- A favicon and a large app icon (use their logo; never invent a brand mark).
- A social preview image (1200 x 630) for links shared in chats and posts.

## Review checklist

Use on existing sites, and on your own work before the user sees it.
1. **First five seconds:** is it clear what this is and what to do? Is there one obvious primary action?
2. **Hierarchy:** does the eye land in the right order? One focal point per section? Does the squint test pass?
3. **Spacing:** one scale, rhythm between groups, more room above headings, nothing cramped, clipped or floating?
   Generous space is fine when it's planned. Accidental space isn't: a column stretched by its neighbour, so its text
   floats in the middle of a tall box (an A4-tall hero, site test 1). And at 1920 px wide, does the page grow like the
   anchor or sit in a strip?
4. **Type:** clear scale, readable measure and size, balanced headings, at most two families?
5. **Colour:** a deliberate strategy with roles, enough contrast for text and controls, effects in the brand's colours?
6. **Motion:** every animation has a job, the right duration and its reduced-motion path; one showpiece per view?
   At least one scroll moment that answers the visitor's scroll, about this brand (scroll-stories.md, section 1)?
   Does every play-once animation start when it scrolls into view, not on load?
7. **States:** every control's states, and empty, loading, error and success screens designed, not left blank?
8. **Phones and access:** every section holds up at 375 px, at 200% zoom and by keyboard?
9. **The "AI made this" test** above (judged against the user's chosen style, not ours).
10. **The anchor:** each section next to the anchor's matching film page. Same structure, scale, density and moment,
   or only its colours? Every difference you didn't name as a departure is a fix.
11. **Performance:** heavy effects lazy-load and pause offscreen; WebGPU has a fallback; no console errors.
12. **Shipping basics:** 404, icons, social preview.

## Credits

Adapted in Magpie's own words from Impeccable (Apache 2.0, itself based on Anthropic's frontend-design skill) and
Emil Kowalski's animation skills (MIT), with general principles of platform design guidelines. The type-scale figures
come from Leon Lin's study of 235 One Page Love and Awwwards sites in taste-skill (MIT).
