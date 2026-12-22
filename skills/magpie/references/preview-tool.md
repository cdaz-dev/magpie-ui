# Preview tool reference

In the default flow you only need `init` and `look`. The rest serves the legacy picker.

`scripts/preview.mjs` in the plugin (Node 20+; ffmpeg optional, for GIFs):

```
node <skill>/scripts/preview.mjs init                     # once per project: sets up the headless browser (and the legacy scratch app)
node <skill>/scripts/preview.mjs look <url | dist> [--sections "a,b"] [--a11y]   # THE DEFAULT FLOW'S CHECK: photographs the real page
node <skill>/scripts/preview.mjs story <url | dist> [--moves]   # scroll stories, and the object between its poses (--moves: only that)
node <skill>/scripts/preview.mjs reference <url>          # film a reference site (the user's added or named sites): out/reference/<site>/film.jpg
node <skill>/scripts/preview.mjs reference import <url> <screenshot.png | recording.mp4>   # a site the bot can't film, from the user's own capture
#   (whole + each section on desktop, phone) and reports console errors, overflow, clipped text, axe problems
#
# Everything below is the legacy side-by-side picker (references/picker.md), used only when the user asks for it:
node <skill>/scripts/preview.mjs add @lib/item @lib/item  # install candidates (one at a time, retried)
# write <app>/src/tiles/<slug>.tsx per candidate: a default export that fills the screen, plus
#   export const meta = { part: 'Hero background', rank: 1, name: 'Beams', library: 'React Bits',
#                         item: '@react-bits/Beams-TS-TW', why: 'Glossy ribbons, calm enough behind a headline', bg: '#060607',
#                         traits: ['calm motion', 'glossy'], pool: false }   // pool: true = hidden until a refresh
node <skill>/scripts/preview.mjs record --seconds 4                      # 30 fps by default: never lower it (choppy films sell nothing)
node <skill>/scripts/preview.mjs shop <url>...           # shots of a seller's gallery pages, to choose premium items by eye
node <skill>/scripts/preview.mjs current <url> --part P --selector S  # the site's own section as the first option
node <skill>/scripts/preview.mjs serve [--open] [--agent "<your name>"]  # the picker (--open: in their browser; --agent: how its chat names you)
node <skill>/scripts/preview.mjs audit                    # every candidate in its slot, photographed, before showing
node <skill>/scripts/preview.mjs wait                     # (background) returns on a request (and any unfinished ones on start), or Done
node <skill>/scripts/preview.mjs status "<part>" <kind> "<step>" [done total]   # progress on the section and in the queue
#   kind: refresh | refill | polish | fit (fitting more options in the background, no request needed); "clear" ends it
#   part __setup, kind setup: the loading screen before the first look; part __build, kind build: after Done
node <skill>/scripts/preview.mjs compare --url <built page> --map map.json [--phone] [--a11y]  # Done: built vs approved, side by side
node <skill>/scripts/preview.mjs reply <request id> "<text>"   # answer a chat message; say "<text>" posts one of your own
node <skill>/scripts/preview.mjs built <file.json>        # after Done: { summary, changes: [{ what, where }], url } -> the Built screen
```

Scene slots take `job` and `sample`: `<Slot part="Reminder" job="A reminder card" sample={{ title: 'Water the plants'
}} />`. The picker passes `{ sample, job }` to each candidate's `Fitted`, and `audit` flags CONTENT when a draft shows
library demo text or none of the sample. A tile's `meta.asIs: true` tags it "Other use" (built for something else,
shown for its design).

`record` steps a fake clock frame by frame on the real GPU when there is one, so even heavy WebGL records smoothly,
and writes a contact sheet (six frames per candidate), a GIF each and `report.json`, flagging tiles that never move,
throw errors, hang or need WebGPU. Premium tiles are filmed from the seller's public demo page. The app
lives in `~/.cache/magpie/preview`.

`serve` opens the picker. With a scene it shows the user's page with a sidebar (Magpie's mark, each section's
options as a branch menu with Premium and WebGPU tags on the names, then Use, Lock and the refresh buttons); C or the
arrow by the sidebar hides it and every section's pill, so the page shows in full. **Component view** (S) shows one
candidate full screen: ← → flip, ↑ ↓ sections, L lock, Enter use, G grid, R replay. **Done** lights up when every
section has a component in use. Everything is saved to `<app>/out/picks.json`:
`{ done, parts: { "<part>": { picked, locked, shown, pool } }, taste, requests, adjust, drawn, gone }`; read it
instead of asking the user to type names. Saves carry the version they were made from, so a stale tab or a page
that loaded before you edited the file can't overwrite it.


**One workspace per project.** The preview app belongs to the project the agent runs in (its git root, or the folder):
`~/.cache/magpie/projects/<name>-<hash>/preview`, listed in `~/.cache/magpie/projects.json`. Tiles, scenes, picks and
films stay with their project; `node_modules` is shared (every app links to the first one's, and npm runs there), so a
new project's app takes seconds. `MAGPIE_PROJECT` picks the project, `MAGPIE_APP` an app directly.
