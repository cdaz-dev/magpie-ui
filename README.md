<p align="center">
  <a href="https://magpieui.dev"><img src="https://magpieui.dev/magpie-banner.webp" alt="The Magpie logo, a silver magpie, over drifting blue and teal pixels." width="100%"></a>
</p>

<h3 align="center">140 component libraries. One MCP.</h3>

<p align="center">
  <a href="https://magpieui.dev"><b>magpieui.dev</b></a> ·
  <a href="https://magpieui.dev/docs">Docs</a> ·
  <a href="https://magpieui.dev/libraries">All 140 libraries</a> ·
  <a href="https://magpieui.dev/rules">Design and writing rules</a>
</p>

<p align="center">
  <a href="https://magpieui.dev"><img alt="Website: magpieui.dev" src="https://img.shields.io/badge/site-magpieui.dev-1E8FE6?style=flat-square&labelColor=14161C"></a>
  <a href="https://magpieui.dev/libraries"><img alt="140 libraries" src="https://img.shields.io/badge/libraries-140-4E9A3A?style=flat-square&labelColor=14161C"></a>
  <a href="#install"><img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude%20Code-plugin-168C94?style=flat-square&labelColor=14161C"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-E39A12?style=flat-square&labelColor=14161C"></a>
</p>

Ask a coding agent for a toggle and you get the same grey pill every AI-built app has. Meanwhile, designers publish
thousands of better ones for free. Nobody can keep 140 libraries in their head, so agents never reach for them.

Magpie makes your agent look there first. It searches 18,000+ components from 140 open-source libraries, each one
built, rendered and checked by us, chooses the right one for each part of your page by how it looks, and fits it to
your brand. You see finished work first; if you want something else, ask for options.

Searching is free with a Magpie account. You get 3 components placed a day for free, and
[Pro](https://magpieui.dev/pricing) removes the limit.

**The full tour, live demos and docs are on [magpieui.dev](https://magpieui.dev).**

## Install

One command, for Claude Code, Codex and Grok Build (formerly Cursor):

```bash
npx plugins add cdaz-dev/magpie-ui
```

You need Node 20 or newer. It adds the Magpie skill and connects your agent to Magpie's search.

Already in Claude Code? You can add it from there instead. It works exactly the same:

```
/plugin marketplace add cdaz-dev/magpie-ui
/plugin install magpie-ui@magpie-ui
```

Either way, Magpie checks once a day for a new version and asks before it updates.

### Connect your free account

Magpie's index lives on [magpieui.dev](https://magpieui.dev), so searching needs a free account. The first time
Magpie searches, your agent asks you to sign in: your browser opens, you sign in with Google or GitHub and click
Allow. Your agent keeps that sign-in itself, so every session is signed in from then on. (In Claude Code you can also
connect any time with `/mcp`, then magpie, then Authenticate; in Grok Build with `/mcps`, then magpie, then `i`.) Ask your agent "how many Magpie picks do I have left?"
to see your account.

Then just ask. Magpie switches on by itself when you build or polish UI, or you can call it:

```
/magpie a pricing section
/magpie review
/magpie polish the hero
```

## How it works

<p align="center">
  <a href="https://magpieui.dev/#how"><img src="assets/how-it-works.jpg" alt="Three steps. Ask: 'Find me an animated background'. Pick: Topography from React Bits is picked over Bayer Waves and Dot Grid. Make it yours: the Topography background restyled for a pottery brand, Clay and Co." width="100%"></a>
</p>

1. **Ask** for what your page needs, in your own words: a whole site, one section, or "make this look less generic".
2. **Magpie picks.** It maps your page into parts (hero, features, pricing...), searches its checked index by meaning
   and by look for each one, and chooses by eye from real screenshots, not from names.
3. **Make it yours.** It installs each pick from its official source and fits it to your design: your colours, type,
   spacing, radii and states, with the component's motion kept. Then it checks the result on your real page, on
   desktop and on a phone, before you see it.
4. **Want something else?** Say "options for the hero" and Magpie shows you finished alternatives to choose from.
5. **Your taste comes along.** The taste quiz, your saves and your Discover likes on magpieui.dev nudge searches
   toward the looks you like, never past what fits the job. Share your taste as a card, or use a friend's for one
   project ("use taste 7K2Q-M9").

It also works beyond React: for Vue, Svelte, SwiftUI, Flutter or Qt it ports the motion and the numbers instead of the
code. See [the docs](https://magpieui.dev/docs) for every command.

## Where it looks

Every library Magpie searches is listed in shadcn's public [registry directory](https://ui.shadcn.com/docs/directory)
and answered a test search before it went in. Each one is its authors' work, so go give them a star.

| Library | Known for |
| --- | --- |
| [React Bits](https://reactbits.dev) | Showpiece motion, text animations, WebGL backgrounds |
| [Animate UI](https://animate-ui.com) | Animated versions of standard primitives |
| [Magic UI](https://magicui.design) | Patterns, beams, terminal, dock |
| [Aceternity UI](https://ui.aceternity.com) | Hero sections and landing-page effects |
| [Cult UI](https://www.cult-ui.com) | Tasteful, composable components |
| [SmoothUI](https://smoothui.dev) | Micro-interactions with spring physics |
| [shadcn studio](https://shadcnstudio.com) | Components, blocks and a theme generator |
| [coss](https://coss.com/ui) | Modern components on Base UI |
| [ReUI](https://reui.io) | Free components and copy-paste examples |
| [Dice UI](https://www.diceui.com) | Accessible, composable components |
| [Kibo UI](https://www.kibo-ui.com) | Composable, accessible components |
| [Tailark](https://tailark.com) | Marketing-site blocks |
| [AI Elements](https://ai-sdk.dev/elements) | Chat and AI app components |
| [React Aria](https://react-aria.adobe.com) | Top-tier accessibility |
| [Fancy Components](https://fancycomponents.dev) | Playful, fun interactions |

That's 15 of the 44 in the core. The other 95 are grouped for when a project needs them: Vue and Svelte, AI and
agent UI, motion and effects, landing pages, app and dashboard UI, and styles like retro, pixel and brutalist. Magpie
can also search [Uiverse](https://uiverse.io)'s 3,800 plain HTML and CSS elements. Browse all of them on
[magpieui.dev/libraries](https://magpieui.dev/libraries).

## Respecting the authors

Magpie is a search guide and contains no one else's components.

- The repo holds instructions and a list of public registry addresses. Components come from each library's own
  registry when you install them.
- Author headers and licence notices stay in the files. Magpie reads each licence before using a component and tells
  you if it limits what you can do.
- Paid components are never copied, installed or rebuilt from screenshots.
- Every install makes you a real user of that library, and every recommendation links back to it.

Magpie is an independent project and isn't affiliated with or endorsed by any of these libraries. Their names belong
to their owners. If you maintain one and want it added, described differently or removed, open an issue and I'll
sort it quickly.

## FAQ

**What does it cost?**
Searching is free, with a free account. The free plan places 3 components a day, swapping a component in a spot you've
already filled doesn't count (up to 10 times a day), and each friend you invite who uses Magpie adds 5 more picks. Pro places as many as
you like; prices are on [magpieui.dev/pricing](https://magpieui.dev/pricing). The code in this repository is MIT, and
everything Magpie installs comes from the libraries' free collections. When a paid component is the best fit, Magpie
shows it beside the free ones, labelled with its price; some of those are affiliate links, so Magpie may earn a small
commission if you buy.

**Why does it need an account?**
The index of rendered, checked components is too big to ship in a skill, so it's hosted at `api.magpieui.dev`. The
account keeps your daily picks, your taste and your Pro plan, and it's how one sign-in covers every session. See [What Magpie connects to](#what-magpie-connects-to) for exactly what's sent.

**Doesn't shadcn already do this?**
shadcn is the install system these libraries publish to, and its search covers only the libraries you add to your
project yourself. Magpie knows 140 of them, chooses which to search for the job, and does the reading, picking and
fitting after.

**Does my project need shadcn?**
No. Search works anywhere. To install, Magpie adds the right libraries to your `components.json` if you use shadcn,
or copies the file and installs its dependencies if you don't.

**Will every app look the same?**
Generic UI comes from every agent writing the same default component. Magpie draws from tens of thousands of designed
ones and fits them to your app, so it pushes the other way.

More answers on [magpieui.dev](https://magpieui.dev/#faq).

## What Magpie connects to

Magpie is a skill your agent follows, Magpie's tools on `api.magpieui.dev`, and a few Node scripts that run on your
machine (filming pages, checking a fit, icons, logos, photos). These are the only places it reaches:

| Where | When | What's sent |
| --- | --- | --- |
| `api.magpieui.dev` (Magpie's own server) | Every search, pick and sign-in, and when Magpie studies a reference site | Your search text and filters, the component you placed and the spot it went in, your project's folder name (kept only as a hash, never your code), and the sign-in your agent holds |
| Each library's own registry (for example `reactbits.dev`, `magicui.design`) | When a component is installed or a library is searched directly | The component name. A paid library you've set up with its own key in `components.json` gets that key, as shadcn would send it |
| `api.iconify.design`, `api.svgl.app` | Only when Magpie looks for an icon or a brand logo | The search words |
| `api.openverse.org` | Only when Magpie looks for photos | The search words |
| `raw.githubusercontent.com` | Once a day | Nothing: it reads this repo's `VERSION` file to see if there's an update |
| Sites you name as references | Only when you ask Magpie to film one | Nothing beyond opening the page in your own browser |

Your sign-in is held by your agent app (Claude Code, Codex, Grok Build), never in a file Magpie reads, and only goes to
`api.magpieui.dev`. You can disconnect it in your agent's settings (Claude Code: `/mcp`) or on [magpieui.dev/settings](https://magpieui.dev/settings). Magpie's scripts read no
credentials and send none of your code anywhere.

## Contributing

Library suggestions, better descriptions and porting tips for other stacks are welcome. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

Magpie's design guide adapts ideas from [Impeccable](https://github.com/pbakaus/impeccable) (Apache 2.0) and Emil
Kowalski's animation skills (MIT). Its spot scan adapts the gate from Emil Kowalski's
[find-animation-opportunities](https://github.com/emilkowalski) skill (MIT) from motion to components. The components
on [magpieui.dev](https://magpieui.dev) were found with Magpie; switch on "Show the parts" there to see where each
one came from.

## Licence

[MIT](LICENSE) for this repository. Components you install keep their own libraries' licences.

<p align="center">
  <a href="https://magpieui.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/closing-dark.png">
      <img src="assets/closing-light.png" alt="Find the one you love. Visit magpieui.dev" width="580">
    </picture>
  </a>
</p>
