# Spot scan: where would a found component help?

Run this first whenever Magpie is pointed at an existing site or app ("find new components for my site", "make
this page better"). It finds the places worth upgrading, rejects the rest, and the survivors become the
spots Magpie picks for. Adapted for components from Emil Kowalski's find-animation-opportunities skill (MIT).

The scan is a filter as much as a finder. Most of a product should stay calm. Five strong spots beat twenty weak
ones.

## 1. Recon

- The stack, the component and motion libraries already in use, and the design tokens (colours, radii, type,
  spacing, easing). Suggestions extend these; they never bring a second system.
- The product's personality: a dense dashboard earns fewer, quieter picks than a launch page or a playful app.
- The pages and how often people see each one: the landing page once, onboarding once, the main screen all day.

## 2. Where to hunt

| Seam | Typical evidence | Kind of component to search |
| --- | --- | --- |
| A plain hero | Headline and button on a flat colour, first thing visitors see | Background effect (shader, light, particles), headline effect, hero block |
| Features as bullet text | A list of benefits with icons | Bento grid with live visuals, feature cards, scrolling feature sections |
| Static social proof | A row of logos, testimonials in a column | Marquee, logo loop, testimonial wall |
| Flat rare moments | Empty states, first run, success and completion screens | Illustrated empty states, celebrations, onboarding steppers |
| Hand-made primitives that look basic | Custom toggles, selects, sliders, tabs, date pickers | The same primitive from a product library |
| Generic feedback | Default spinners, plain toasts, instant swaps | Loaders, toasts with stacking, transitions |
| Walls of text on marketing pages | Long paragraphs, no rhythm | Text reveal, scroll sections, accordions |
| Data shown as numbers only | Tables of stats on a page people read | Charts, counters (product libraries, never decoration) |

Grep for evidence (`<h1`, hero sections, `features`, `logos`, `testimonial`, `EmptyState`, `Success`, custom
`Toggle`/`Switch`/`Slider` components, `Spinner`, `toast(`) and look at the running page before judging.

## 3. The gate

Every spot must pass all four. Write the answer down; it goes in the report.

1. **How often is it seen?** All day (core navigation, main work screen, keyboard flows): only solid product
   components, no showpieces, no slow motion. Often: subtle. Occasionally: standard. Rarely or once (landing,
   onboarding, success): this is where showpieces belong.
2. **What job does it do?** Grab attention on a first visit, explain how something works, give feedback, give
   structure to content, or delight at a rare moment. "It would look cool" is not a job.
3. **What does it cost?** At most one heavy WebGL or WebGPU effect per page. WebGPU needs a fallback for public
   sites. Check that it holds up on a phone. Bundle weight matters on landing pages.
4. **Does it fight the content?** Anything people read or act on (data, forms, prices, long text) must not move
   for style, and effects behind text need a fade or scrim so the text stays readable.

## 4. Report, then build

Show the user a short table, best spot first, at most 5-7 for a whole site:

| # | Where | Today | Job | Seen | What to search |
| --- | --- | --- | --- | --- | --- |
| 1 | `app/page.tsx:12` hero | Headline on flat black | Attention, first visit | Once | WebGL background behind the text column, plus a wordmark effect |

Then list 2-5 spots you considered and rejected, each with the gate question that killed it (for example "the
pricing table: people read it to decide; decoration hinders"). The surviving spots are the ones Magpie picks for,
fits and finishes (SKILL.md, The flow); mention the rejected ones in the report so the user knows they were
considered.
