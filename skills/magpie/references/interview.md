# The interview: only what the project can't tell you

Ask only when the answers aren't somewhere you can read. Taste questions are worth the user's time when you would
otherwise be guessing; asking what the code already shows makes them do your job.

| Situation | Questions |
| --- | --- |
| **An existing site or app** (it has its colours, fonts, logo, components, a look) | **None.** Read it, then say in one line what you saw and are keeping ("Dark, compact, Inter, teal accent, little motion: keeping that"). The user corrects that line if it's wrong. |
| **An existing site they want to look different** ("redesign it", "make it feel completely new") | How much motion, and whether there are sites it should feel like (question 3 below). |
| **A new site** (any brief, thin or detailed) | **One round**, below. Skip what the brief already answers. |
| **They said they can't answer** ("I'm away", "don't ask") | Don't ask: infer, and say what you inferred in the report. No question tool is not this: ask in plain text and end your turn. |

When you ask: one round, multiple choice with an "other" answer and your suggested answer first, using the agent's
question tool (in Claude Code, `AskUserQuestion`), or as plain numbered text ending your turn when there is no such tool, and
"just go" always allowed. Never more than four questions.

## /magpie (a new site): grasp the idea

The point of the round is to understand what they picture well enough for you to pick the right reference: the
reference decides most of how the page looks, so getting the idea right first time beats any amount of fixing later.

1. **What is it, who is it for, and what should a visitor do?** In their words. Suggest your reading of the brief.
2. **How should it feel, and how much should move?** Offer three or four feels drawn from the brief, each with a
   motion level ("calm and precise, little motion", "warm and editorial, gentle reveals", "loud and playful, big
   motion"). This sets the volume (design.md).
3. **Any sites you'd like it to feel like?** Two answers: **"No, you pick"** (the suggested answer) and **"Yes, I
   have some"**. On "Yes", ask next, in plain words, for the links or names, and wait. Never offer the library's sites
   for them to choose from: picking is your job (SKILL.md, step 2), and seeing the finished page first is the point.
   If their taste card loves sites, you'll see them rise in your own search; no need to ask.
4. **A page story?** Ask when the product has a body and a story to tell (a drink, a bar, a bottle, a shoe, a
   gadget, a toy; scroll-stories.md, section 3), not for most software, services or banks. Explain it in one line
   ("the whole page follows the can as you scroll: it opens to show what's inside, comes back together, pours into
   the next section and lands by the buy button; flashy, not for everyone") with two answers: **"Yes, a page story"**
   and **"No, classic sections"** (the page still gets its scroll moments). Suggest the answer from their taste
   (the `taste` tool). Smaller scroll moments and story sections are your call, never a question.
5. **Light or dark, and any brand colours, fonts or logo they already have.** Suggest from the scene; when the
   product doesn't decide, the `taste` tool shows their lean.
   **Pictures:** when there are no photos of a physical product and this session has an image model (search the
   deferred tools before deciding there's none), ask whether to generate them with it, since it spends their credits:
   **"Yes, generate them"** (suggested: a generated product looks real, a drawn one rarely does) or **"No, draw it"**.
6. **How many designs should I make for you to choose from?** Always ask on a new site, in plain words that make the
   cost clear: **"One: your best"** (suggested) or **"Three to choose from"** (each design is a whole page, so three
   take about three times as long and use about three times as much of your plan), or a number they type. More than
   one: build each as a different direction, **each on a different reference site** (never two designs on the same
   anchor; the user's own sites first, then the next best fits from the library), with its own idea, not one page in
   three colours, and show them on
   their running site with Magpie's options bar, whole-site drafts (options.md); they flip between them, pick one, and
   you finish only that one.
7. **Which taste should it lean toward?** Ask only when they have one: call `taste` (action `list`) first, and skip
   this when it shows no card of their own. The answers: **"My taste (<their card's name>)"** (suggested) and
   **"None: pick what fits this project"** (say it's the best choice for several really different designs). Then set
   it for this project at once: `taste` action `mine` or `none`. It holds for this project only; every later search
   and reference list follows it.
(At most four in one question round (the question tool takes four): drop the ones the brief or the anchor already
answers, fold pictures into question 4 or 5, and fold light or dark into question 2's suggested answers when you need
question 4; question 6 always stays, and question 7 whenever they have a taste. The stack too, only when there is no project yet. Limits only when something hints at one: fast on phones, no
WebGL, strict accessibility.)

**Choosing the anchor yourself** ("No, you pick", or they skipped it): call `find_references("<what it is, who for,
how it should feel>", kind: site)` (their taste lifts the sites they love), and from another angle if the first sheet
is thin. Pick the one whose heart best carries this brief, by eye, then study it (`anchor.mjs`). Don't show them the
choice: name it in the report after they've seen the page ("built in the spirit of play.date: the tilted can through
colour bands"), so it reads as a designer's note, not a spoiler.

**Sites they named themselves** are the anchor candidates instead: if they gave several, anchor on the one that fits
best and take one idea from each of the others, at most, and say so in the report.

## /magpie review (an existing site or app)

No questions: the project answers them. Read its pages, components, tokens, stack and how it looks running, say in
one line what you saw and are keeping, run the spot scan ([spots.md](spots.md)), then pick, fit every pick to the
existing design, finish it and check it by looking (SKILL.md, The flow).

Only if the user asked for a new look: ask how much motion and whether there are sites it should feel like (questions
2 and 3 above, plus 4 if the scan leaves it open), choose the anchor the same way, then rebuild from it (SKILL.md,
step 2).

## Turning answers into searches

- Purpose and motion level choose the library set: showpiece and both libraries for brand pages with some life or
  more; product and both for app screens or calm requests.
- References and adjectives become search words for *how it moves and looks* ("liquid", "grain", "glass",
  "brutalist", "editorial", "springy"), searched by kind of component per part.
- Colours, fonts and light or dark go straight into the fitted versions, never into the search.
- No-gos remove candidates after recording: WebGL or WebGPU, heavy bundles, paid items.
- What the product is gives each spot its job and real content: real feature names, real items ("Water the plants,
  every Monday 7:30"), from the project's data when it has some. Never ask for it; take it from the project, the
  answers, or write believable content. Every pick ships with it, never with the library's demo content.

## Existing copy

In `/magpie review`, read the site's copy too. If it reads as AI-written (see [humanize.md](humanize.md)), say so in
one line with the two or three worst examples, and offer to rewrite it in their voice
([humanize.md](humanize.md)).
