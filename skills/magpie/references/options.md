# Options on the user's real page

The user flips between ideas on their own running site with one small bar at the bottom: the Magpie mark, the
section's name (a menu when several sections have options), ‹ 2/3 idea name ›. There is no confirm button: they tell
you in chat what they like ("A, but bigger"), and you carry on from there. Arrow keys flip, Alt+↑/↓ changes
section, hovering a section selects it in the bar. The choice survives reloads.

## Set it up (dev only)

1. Copy `<skill>/scripts/templates/options/magpie-options.js` into the project's public/static folder and load it
   in development only:
   - Vite / plain HTML: `<script src="/magpie-options.js"></script>` at the end of `index.html` (or the page).
   - Next.js App Router: in the root layout, `{process.env.NODE_ENV === "development" && <Script src="/magpie-options.js" strategy="afterInteractive" />}` (`import Script from "next/script"`).
   - Astro / SvelteKit / Nuxt: the same script tag in the base layout, guarded by the framework's dev flag.
2. Write **one file per idea** (`HeroCentred.tsx`, `HeroSplit.tsx`...), never one file with branches, so keeping
   one later is deleting the others.
3. Wrap the section:
   - React: copy `templates/options/MagpieOptions.tsx` next to the page and use
     `<MagpieOptions spot="Hero" names={["Centred statement", "Split with product shot", "Full-bleed shader"]}>{[<HeroCentred key="a" />, <HeroSplit key="b" />, <HeroShader key="c" />]}</MagpieOptions>`.
     It renders only the current idea, so heavy effects never run three at once.
   - Anything else: `<div data-magpie-spot="Hero">` with each idea inside as `<div data-magpie-option="Centred statement">`.
4. **Whole-site drafts** ("show me 3 versions of the site"): the same, with `spot="Site"` around the whole page
   (each draft a page component), and the user flips the entire site.
5. Several sections with options at once go on the same page, each with its own `spot`: seeing hero 2 next to
   testimonials 1 is the point.

Name each idea for what it is ("Split with product shot", "Big type on a soft gradient"), never "Option A".

## How finished each idea is

- Each idea **looks finished at the width the user is viewing on**: real copy, the brand's tokens, its picks fitted
  (engine kept, skin rewritten), nothing from a library demo. Look at each one: `preview.mjs look <url> --option "Hero=2"` shows that
  idea (1-based; a fresh browser otherwise shows idea 1). The bar is left out of the pictures.
- Don't do the phone/tablet pass, every state, or the keyboard and screen-reader audit for every idea: that work is
  for the one they keep.
- Ideas must differ in what matters (see [compositions.md](compositions.md)): another layout, another hero object,
  another energy. Three tints of one idea waste their time.

## When they've chosen

When the user says which they like (often with changes: "A but shinier"):
1. Make their changes to that idea.
2. Put it in place as the real section: unwrap it, delete the other ideas' files, delete `MagpieOptions.tsx` if no
   other section still uses it, and remove `magpie-options.js` and its script tag once no section has options left.
3. Do the full finishing on it (SKILL.md step 6: every width, every state, keyboard and screen readers), then look.
4. Never leave the bar, the wrapper or unused ideas in their code.
