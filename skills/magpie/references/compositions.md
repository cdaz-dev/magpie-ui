# Compositions: a section is several components working together

**With an anchor, the anchor decides each section's layout** (SKILL.md, step 2): build its section, translated. The
archetypes below are for the parts the anchor doesn't have (after looking for one in the library with
`find_references` with `kind: <part>`), for options when the user asks, and for existing pages being improved. What
follows about slots still holds inside the anchor's layout: every part of a section is decided on purpose.

A hero is never one component. Magpie's own hero is a pixel-art world (background), a soft glassy headline (text
treatment) and a glass install button that leans toward the cursor (the one action): three picks that only work
because they were chosen together. Swapping one part at a time never produces that. So for every section:

1. **Choose the layout idea first** (an archetype below), from the register, the brand's mood and the content you
   really have. No screenshot of the product? Don't choose a product-first hero.
2. **List its slots** (background, headline treatment, the supporting visual, the action, the small details), and
   decide every one on purpose. **The background is a slot in every hero and in the sections that carry the story**
   (the final call to action, a feature band). Look at candidates before deciding, in the direction's own terms: a
   shader, a photo or 3D scene, an illustrated world, a bold field of colour, grain or a pattern drawn from the
   brand's motif, or a quiet gradient when the direction is quiet; tuned until it supports the text. "None" is a fine answer only after you've looked, and the report says why. If
   the index has nothing that fits, make one from the brand's own idea rather than skipping it.
3. **Search each slot with the idea in mind** (`find_components("<slot> for <the idea>, <brand mood and style>")`; never
   colours or light/dark: those are the skin you rewrite), and choose them
   together: one palette, one mood, one heavy effect at most, everything else in service of it.
4. **Fit and finish them as one section**, then look at the section whole, not the parts.

The index's ready-made sections (`find_components("<kind> section", section)`) are **layout inspiration**: read how they
arrange things, then build the idea from the project's own primitives and the picked components. Copy one as-is only
when it already fits the brand and the content after fitting.

When the user asks for options for a section, each option is a **different idea**, not the same idea with one part
swapped: vary the archetype or the axis that matters most (layout, the hero object, text scale, background energy).
Three tints of one idea teach the user nothing.

## Heroes

| Idea | What it looks like | Slots to fill | Fits |
| --- | --- | --- | --- |
| **Centred statement** | Big headline in the middle on a soft, living background | gentle background (gradient, aurora, mesh, grain), headline treatment (large type, subtle reveal), one primary + one quiet button | Launches, tools with one clear promise, calm or premium brands |
| **Split** | Text small and left; something to look at on the right | the right-side object (product shot in a frame, bento of mini features, 3D object, code window), modest background, buttons | Products with real UI to show, developer tools, SaaS |
| **Full-bleed effect** | One striking effect fills the screen; minimal text over it | the effect (shader, particles, light rays, interactive field), a dark fade behind the text, one action | Brand moments, creative studios, launches that must impress once |
| **Product first** | The product itself is the hero: a big screenshot, recording or device frame | device or browser frame, a real recording or screenshot, short headline above, plain background | Apps where seeing the product sells it |
| **Sign-up first** | A short opening paragraph and the form right there | input + button pair (or waitlist field), trust line (logos, a count), quiet background | Waitlists, newsletters, early access, B2B lead capture |
| **Editorial** | Type is the design: a strong typeface, careful layout, little else | display type (a text effect at most), an image or a single accent shape, generous space | Portfolios, agencies, writers, refined brands |
| **Playable** | A small world or toy the visitor can poke | the interactive scene (canvas, 3D, physics, pixel art), a glassy or minimal overlay for the text, a tactile button | Playful brands, products with a story, when the effort is worth it |

Small details lift any of them: a button that reacts to the cursor, a headline that resolves in, a soft grain, a
logo row under the fold. Add one or two, not all.

## Features

| Idea | What it looks like | Slots |
| --- | --- | --- |
| **Bento with real visuals** | A grid of unequal cards, each showing the feature working | bento grid, a live mini-UI or recording per card, subtle hover |
| **Alternating rows** | Text one side, visual the other, swapping each row | a visual per feature (screenshot, animation), section rhythm |
| **Tabs with a live preview** | Feature names as tabs; a large preview changes with them | animated tabs, a preview frame, content per tab |
| **Scroll story** | The page pins a visual while steps scroll past | sticky scroll container, step indicators, a changing visual |

Avoid icon + heading + text repeated in a grid: it is the most generated-looking section there is.

## Pricing

| Idea | What it looks like | Slots |
| --- | --- | --- |
| **Plan cards** | 2-4 cards side by side, one highlighted | plan cards, a monthly/yearly toggle, the highlight treatment, feature lists with real limits |
| **Comparison table** | One table, plans as columns | sticky header, check/cross cells, a toggle |
| **Usage slider** | One plan whose price follows a slider | slider, live price, what you get at that level |

Pricing is where the visitor chooses: make the choice easy to read and the plan the business recommends easy to pick, in the brand's style.

## Other sections

- **Social proof:** a logo loop or marquee, or a short stat row; real customers only.
- **Testimonials:** a wall, a marquee or one large quote with a face; real names and words only.
- **Call to action:** a big headline and one button, with a quieter echo of the hero's effect.
- **FAQ (only when it earns its place, design.md):** an accordion, or questions beside a fixed answer panel; it never
  grows the section when one opens.
- **Footer:** the anchor's footer, translated: when the anchor ends on a giant wordmark or a statement, so does this page.

For what each section is for and the order they usually come in, see [design.md](design.md), Page anatomy.
