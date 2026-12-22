# Scroll motion: moments, story sections and page stories

Things that move because the visitor scrolls come in three sizes:

| Size | What it is | Who decides |
|---|---|---|
| **A scroll moment** | One small thing tied to the scroll: Wise's flags turning and sliding sideways as you pass, a headline whose words fill in as you read down, a photo easing in its frame, a marquee that runs with your scroll | **Every page has at least one** (section 1) |
| **A story section** | One section pins and plays a few beats while you scroll, then lets go: Lune's lamp light going from morning to night, a product taking itself apart, a camera pushing into the app | **You**, when the section passes the gate (section 2) |
| **A page story** | The whole page is one story with the product as its thread: the can sits in the hero, follows you down, comes apart to show what's inside, comes back together, tips over and pours into the next section, lands beside the buy button | **The user**, in the interview. Flashy, not for every product or every taste (section 3) |

The rules of thumb come from Meng To's scroll skills, Cinematic Scroll by Simone Leonelli, doodledood's scrollytelling
skill, oso95's scroll-world and GreenSock's own guides (all MIT); the push-into-a-device recipe and the page story are
Magpie's.

## 1. Every page: at least one scroll moment

Polished sites almost always have one: something that answers the visitor's scroll. Pages without any read as
generic. So every landing page gets **at least one scroll moment**, sized to the motion volume (design.md):

- **Tied to scroll position, not only played once.** It moves with the scroll and goes back when they scroll back:
  flags or logos that turn and drift, words that fill from grey to ink as the line passes, a photo that scales from
  1.1 to 1 inside its frame, a strip of product cards that slides sideways as you scroll down, a line or a path that
  draws itself, a number that runs as its section crosses. A fade-in on every section doesn't count (it plays once
  and gets tiring); one tasteful reveal can be part of the moment.
- **About the brand, not decoration.** Wise's flags are currencies, the thing it moves. The best moment shows the
  product, its material or its idea: a coffee roaster's beans scattering slightly as the origin map passes, a
  calendar app's days sliding by.
- **Calm brands get a quiet one** (a slow scale, words filling in, a gentle drift), loud brands a big one. "Little
  motion" means subtle, not none.
- **Skip it only** when the user asked for no motion, or for docs, dashboards and app screens. Reduced motion shows
  the end state.
- Search the index for it: `find_components("<what moves as you scroll>, <the brand's feel>", moving)` (scroll-linked
  marquees, text fills, parallax images, scroll-velocity strips). Name it in the report: which moment, where.

## 2. A story section: your call

A story section holds the visitor in one scene and lets their scrolling drive a change. Done well it's the signature
moment; done where it doesn't belong, it's a slow section that hides its content. No question needed: build one when
it passes this gate.

1. **The user said no** (to scroll stories, or to motion): don't.
2. **The anchor has one** (its heart sheet names pinned or scrubbed moments): carry its idea, translated to this
   product.
3. **Otherwise all three must hold:**
   - **A real change to show:** something the visitor should watch happen (it assembles, it zooms into the product
     working, data flows from A to B, a place opens up, the light changes through a day). Write the sentence "the
     visitor <verb>s the <subject>": if any other brand could swap in and it still reads true, it's decoration.
   - **At least four distinct beats.** Fewer is a scroll moment, not a story. Six beats that are the same dolly-in
     are one beat.
   - **The collapse test:** if you removed the stage and the scroll progress, would the page simply become stacked
     sections that say the same? Then build the sections.
4. **The taste lean** (the `taste` tool) breaks a tie, never more.

**Never** for: docs and pages people skim or search; pages people come back to daily; comparison pages (pricing
tables, specs side by side); dashboards and app screens; a page whose job is one quick action above the fold; short
content. **One story section per page**, and none on a page story (the page is already the story).

### Plan it as beats, before code

Write a beat ledger in your reply, 4 to 7 beats:

| Beat | Scroll | Headline (3-8 words) | Body (under 24 words) | Motion: one verb | Phone |
|---|---|---|---|---|---|
| 1 Wide | 1.0 screen | ... | ... | the camera holds on the desk | still frame |

- **Scroll per beat: 0.7 to 1.8 screens.** The whole pinned section usually runs 3 to 6 screens. Longer feels stuck.
- **The signature beat moves in four parts:** opening (about 20% of its scroll), the change (35%), a hold where the
  copy is read (25%), the release (20%). The hold is not optional: people read while nothing moves.
- **Each beat must show something new** (a new state, a new place, a new layer), never only new words.
- The call to action comes after the section releases, never inside a pinned scene.

### The patterns

Pick the one that carries the beat sentence; don't mix two by default.

- **Push into the device** (Mercury). A wide scene (a desk, a room, a landscape with the device in it) pushes in
  until the screen fills the viewport, the screen's picture crossfades into the real app built in HTML, then the
  beats walk across the app: a panel slides in, a number rolls, a row highlights. Fits anything whose product is a
  screen. See section 5 for how to build it.
- **Sticky picture, stepping text.** The picture stays put on one side while short steps scroll past on the other;
  each step changes the picture. The most useful and least risky pattern: explainers, how-it-works, services. On
  phones the picture goes inline above each step.
- **Turn or take apart.** One object, centred: it rotates to show its sides, or its parts separate to show what's
  inside, then close again. Hardware, physical products, anything with an inside.
- **Carried between scenes.** An object in the first scene (a coin, a parcel, a card) travels and lands in the
  second scene, where it becomes something. Payments, logistics. Calculate every piece from progress; never spawn
  on scroll events.
- **Camera flight.** A camera moves through a world in stops (code-drawn 3D, or a generated video). Places, games,
  travel, festivals. The heaviest; never on a calm brand.
- **Pan across one big picture.** One huge canvas (a map, an illustration, a timeline) and the view moves across it.
- **Chapters that release.** Each chapter pins briefly, does its one change, and releases into the next, with a
  progress mark (Shopify Editions). Long launches and editorial.

## 3. A page story: only when the user said yes

The whole page follows one object, usually the product, from the hero to the buy button. It is flashy: some people
love it, some find it tacky, and it suits a product with a body and a story (a drink, a bar of chocolate, a bottle, a
shoe, a gadget, a toy), rarely a bank, a tool people use daily, or a service. So **it is the user's call**, asked in
the interview (interview.md, question 4). Build one when they said yes, or the brief asks for it. When they couldn't
answer: only if the anchor is a page story and the taste lean is toward stories. Never as a default.

### Plan the thread: a pose ledger

Each section of the page gives the object a **pose** (where it sits, how big, at what angle) and a **state** (whole,
open, apart, pouring, lit, in use). Write the ledger in your reply before code:

| Section | Pose (where, size, angle) | State | What the words say | On the way in |
|---|---|---|---|---|
| Hero | right half, large, upright | whole, label to camera | the name and the promise | (start) |
| What's in it | centre-left, medium | apart: layers float apart, each ingredient named beside it | the ingredients | it rises and splits |
| ... | | | | |
| Buy | beside the button, medium, upright | whole | price, the button | it lands and stays |

- **4 to 7 poses**, each a new state or a new angle that says something about the product: what's inside, how it's
  made, how it's used, its flavours or colours. The sentence test from section 2 applies to the whole thread.
- **It always lands.** The last pose is beside the call to action; from there the object scrolls away with the page
  like any element. It never floats over the footer.
- The sections are still real sections (their words, their grounds, their details): the object is the thread
  through them, not a replacement for them.

### Build it

- **One fixed layer** marked `data-story-thread`: `position: fixed; inset: 0; pointer-events: none`, holding the one
  object (one three.js renderer, or one SVG or HTML object). Every section that sets a pose carries
  `data-story-pose="<name>"`. `preview.mjs story` finds both.
- **A product that turns must really turn.** When the ledger has the product turning (to its back, its label, its
  other side), it is a real 3D object or a turntable, never a flat picture rocking back and forth. In order:
  (1) a 3D model the user has, or one from an image-to-3D tool this session has; (2) for simple shapes (cans,
  bottles, jars, tubes, bars, boxes) the shape built in three.js with **generated art as its texture**: the label
  generated flat, edge to edge, as one wrap-around strip, on a real material (brushed aluminium, glass, card) with an
  environment light, so it looks photographed and still spins; (3) a generated turntable video of the product
  (newer video models hold labels well), scrubbed by the scroll. A flat picture only for poses that never turn.
  Swapping labels mid-turn (one flavour to the next): the swap's edge passes while the plain art faces the camera,
  or the whole label crossfades; an edge never crosses a text panel, or the two labels' small print splices into
  nonsense, and the story check can't see text drawn inside a 3D canvas, so look at that frame yourself.
- **The first move out of the hero is slow:** it gets at least one full screen of scroll and starts gently, so the
  visitor sees it begin; a product that jumps from its hero pose in a few hundred pixels feels rushed.
- **Each pose is held while its section is centred** (the middle 40% of that section's scroll) and the object moves
  between poses in the scroll between them, linearly, so the words are read while it is still. Compute everything
  from the scroll position: the scroll y where each section's centre meets the screen's centre, measured on load and
  resize; damp the drawn object lightly (a lerp per frame) and read exact progress for anything with words.
- **The product never touches readable text, at any point of the scroll:** not behind it, not in front of it, not
  while it moves. Give the words a side of their own at every hold (alternate sides section by section) and plan each
  move's path through empty space: the gap between sections, off one edge and back, through the margin. The one
  exception is giant display type such as a wordmark, which the product may cross **in front of**, never behind:
  type over the product reads as a layering bug. `preview.mjs story` names every text it touches.
- **Layers:** section grounds below, the object above them, the words above the object, so a mistake at least stays
  readable.
- **Move, turn and scale only, uniformly.** No skew, no stretching on one axis. Keep the scale within about 0.6 to
  1.4 of the hero size. **One continuous object:** never swap to another picture mid-page; its states are its own
  parts moving (the label peeling into a ring, the layers sliding apart, the liquid tilting out of the opening).
  Particles (a spill, crumbs, bubbles) are computed from progress, never spawned on scroll events.
- **Parts are solid.** An object that comes apart is believed because its parts behave like real ones, and a lid that cuts
  through its flask breaks that at once. Move them the way a hand would: a part first travels straight out along the way
  it fits (a lid up, a spoon out of its base) until it is fully clear, only then turns or crosses, and goes back the same
  way. Overlapping timings for lift and turn are the usual cause. Size parts so they really fit where they are stored.
- **Landing:** at the last pose, switch the layer from fixed to absolute at the same spot on screen (no jump), or
  place the final object inside the buy section and crossfade, so it scrolls away with the page.
- **Phones:** the object sits fixed in the top 45% of the screen, smaller; the words run in the lower half on a
  solid ground; poses become centre, scale and angle, and the states still show. If it fights the thumb, show each
  state as a still inside its section instead.
- **Reduced motion:** no fixed layer: each section shows the object in its state, still.
- Render only when progress changes, DPR at most 2, a still poster until a 3D scene is ready.

## 4. The mechanism for story sections

- **A sticky stage in normal flow:** the section's height is the story's total scroll; inside it, a
  `position: sticky; top: 0; height: 100svh` stage. Never `overflow: hidden` on the stage's ancestors (it breaks
  sticky). GSAP ScrollTrigger's `pin` is fine when the project already uses GSAP.
- **One progress value, 0 to 1,** from the real scroll position: `(viewportTop - sectionTop) / (sectionHeight -
  viewportHeight)`, clamped. Everything is computed from it. Never from wheel events, elapsed time or autoplay:
  scrolling back must replay the story backwards, exactly.
- **Exact for words, smoothed for pictures.** Labels and copy read the exact progress; the visual may read a damped
  copy (a lerp per frame) so it glides. If a label changes late, it is reading the damped value.
- **Linear scrub.** Map progress to motion linearly (`ease: "none"` in GSAP); shape the pacing with beat lengths and
  holds, not with easing curves.
- **Words stay still while they're read** and live in HTML, never baked into a picture or a canvas.
- **Never an empty frame.** At every point the stage shows a complete picture: crossfade, don't fade out then in.
- **Release cleanly.** When the story ends the stage scrolls away with the page. Never trap the wheel, never
  scroll-jack, never snap.
- **transform and opacity only**; one rAF loop; refresh measurements after fonts and images load; pause what's
  offscreen.
- **Phones are their own composition.** No pinning on touch by default: the beats become stacked states, each with a
  small play-once motion. Keep a pin on a phone only when two states must share one frame to make sense.
- **Reduced motion:** no pin, no scrub, no smoothing. Show the clearest frame of each beat in ordinary flow.

## 5. Pictures: a model if there is one, code if not

**With an image or video model in this session** (look for one first: many hosts keep add-on tools on a deferred
list), use it, because it gets you a scene and a product no code will. A page story's product drawn in code is the
weakest part of the page; generated, it looks like the real thing:
- **Push into the device:** one wide still of the scene with the device in it, and a matching close shot of the
  screen area. Build the push-in as a scale and translate of that still toward the screen's rectangle, then
  crossfade to the real HTML app placed exactly over it. With a video model, a short clip scrubbed by progress
  (frequent keyframes, set `currentTime` once per frame, a poster until it plays).
- **A page story's object:** every state rendered from the same camera and light (whole, apart, pouring). When it
  must turn, generate its label or print flat as a texture for a 3D shape, or a turntable clip (section 3, "A
  product that turns must really turn").
- **Camera flight:** stills for each stop and continuous connector clips; each clip starts on the previous one's
  exact last frame.
- Spend credits only on what the story needs; never put words in a generated picture.

**Without one, draw it in code:**
- **A product that is a screen:** the real UI in HTML, inside a drawn device frame (CSS or SVG).
- **Objects:** three.js with procedural geometry and lighting: a lathe for cans, bottles and jars, extruded shapes
  for bars and boxes, instanced parts for pieces and particles; the label or print drawn on a canvas texture in the
  brand's own type and colours. Soft studio light, a real material (brushed metal, glass, paper), never the generic
  glowing blue thing in dark space. Or layered SVG parts for a flat, illustrated brand.
- **Diagrams, maps, timelines:** SVG driven by progress (path drawing, layers, clip paths).
- Look in the index first for an engine that does the motion (`find_components("<what moves on scroll>", moving)`).

## 6. Check it by looking

`preview.mjs story <url | dist>` photographs every pinned section at 0, 25, 50, 75 and 100% of its scroll, and a page
story at every pose and halfway between, going down and then back up, on desktop and a phone. It flags blank frames,
a way back up that doesn't match the way down, a section that never releases, an object that never lands, and, for
a page story, every piece of text the product touches anywhere down the page (checked every quarter screen). It also
films a page story's object between its poses, alone and up close, and twelve frames through each pinned section
(`--moves` runs only that). Read every frame:
- **Follow each part through the moves film, frame to frame:** does any part cut through another, jump, or hang where
  nothing holds it? The script can't tell, and at the poses it all looks right: this only shows while things move.
- Is each beat or pose there, in order, and the same going back up?
- Is any frame empty, or a half-faded mess? Does the object stretch or jump?
- **Every text the check says the product touches is a fix** (move the path, the pose or the words), except a
  giant wordmark it crosses in front of. Words on top don't make it fine: the visitor still reads through the product.
- Is the copy readable at each hold?
- **Is the signature frame clearly the best frame of the page?** If not, the story isn't earning its scroll.
- The hide-the-words test: without the copy, do the pictures still show the change?
- On the phone: nothing pinned that fights the thumb, the object never over the words.
