<p align="center">
  <a href="https://magpieui.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.webp">
      <img src="assets/hero-light.webp" alt="Magpie. Give your agent the whole toolbox. Dotted waves drift behind the headline, with the names of the libraries along the bottom." width="100%">
    </picture>
  </a>
</p>

<h3 align="center">140 component libraries. One MCP.</h3>

<p align="center">
  <a href="https://magpieui.dev"><b>magpieui.dev</b></a> ·
  <a href="https://magpieui.dev/library">Library</a> ·
  <a href="https://magpieui.dev/docs">Docs</a> ·
  <a href="https://magpieui.dev/rules">Rules</a> ·
  <a href="https://magpieui.dev/pricing">Pricing</a> ·
  <a href="https://magpieui.dev/compare">Compare</a>
</p>

Magpie is a plugin for Claude Code, Codex and Grok Build. Your coding agent searches 19,000+ components from 140
open-source libraries by how they look and move, installs the one that fits from its author, then fits it to your brand.

```bash
npx plugins add cdaz-dev/magpie-ui
```

Free, with 3 components placed a day. [Pro](https://magpieui.dev/pricing) removes the limit.

## Parts from the index

Six components from six libraries, fitted to Magpie's own look. Each number is the component's record in the index, and
each picture links to the library that made it.

<p align="center">
  <a href="https://reactbits.dev"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/switch-dark.webp"><img src="assets/switch-light.webp" alt="SquishSwitch from React Bits: a yellow switch slides off and on beside the word Switch set up the side." width="32.6%"></picture></a>
  <a href="https://furin.dev"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/dots-dark.webp"><img src="assets/dots-light.webp" alt="Live Grid from Furin: dots part and light up yellow across the word Dots." width="32.6%"></picture></a>
  <a href="https://hyperblur.dev"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/magnet-dark.webp"><img src="assets/magnet-light.webp" alt="Button Magnetic Pill from Hyperblur: a button leans toward the pointer between the syllables of Magnet." width="32.6%"></picture></a>
  <a href="https://smoothui.dev"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/number-dark.webp"><img src="assets/number-light.webp" alt="Number Flow from SmoothUI: the digits roll from 140 to 141 and back." width="32.6%"></picture></a>
  <a href="https://kokonutui.com"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/pluck-dark.webp"><img src="assets/pluck-light.webp" alt="Plucked Text from Kokonut UI: a line of text is pulled and rings like a string." width="32.6%"></picture></a>
  <a href="https://ui.minidev.pro"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/dock-dark.webp"><img src="assets/dock-light.webp" alt="Dock from Minidev: icons swell as the pointer passes." width="32.6%"></picture></a>
</p>

<p align="center"><a href="https://magpieui.dev/#specimens"><b>Try them live</b></a> · <a href="https://magpieui.dev/library"><b>Browse the Library</b></a></p>

## Install

The command above works for all three agents and needs Node 20 or newer. It adds the Magpie skill and connects your
agent to Magpie's search.

You can also add it from inside Claude Code:

```
/plugin marketplace add cdaz-dev/magpie-ui
/plugin install magpie-ui@magpie-ui
```

The first time Magpie searches, your agent asks you to sign in. Your browser opens, you continue with Google or GitHub,
and you click Allow. Your agent keeps the sign-in after that. To connect it yourself:

| Agent | Sign in |
| --- | --- |
| Claude Code | `/mcp`, choose magpie, then Authenticate |
| Grok Build (formerly Cursor) | `/mcps`, choose magpie, then press `i` |

Magpie checks for a new version once a day and asks before it updates.

## Use

Magpie switches on by itself when you build or polish UI. You can also call it:

| Say | What happens |
| --- | --- |
| `/magpie build the homepage for my bike repair shop` | Designs and builds the whole page |
| `/magpie a pricing section` | Builds one section |
| `/magpie review` | Goes through an existing site and improves the spots that need it |
| `/magpie polish the hero` | Reworks one section and leaves the rest alone |
| `options for the hero` | Builds alternatives on your real page so you can flip between them |

## How a page gets built

1. **You ask for a page.** On a new one, your agent first asks up to four questions, each with a suggested answer.
2. **It studies a real site.** Magpie has filmed and written notes on 200+ of them. Your agent takes the structure and
   scale from one that does the job well. The words, images and brand stay yours.
3. **It finds a part for each spot.** The search returns a contact sheet of real renders, and your agent chooses by eye.
4. **It fits the part to your brand.** The component keeps its motion and takes your colours, type, spacing and corners.
5. **It looks at the result.** It photographs the page on desktop and phone, then fixes what it finds before you see it.

<p align="center">
  <a href="https://magpieui.dev/#how">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/pick-dark.png">
      <img src="assets/pick-light.png" alt="An example of step 3: a contact sheet of nine toggle switches with one picked, beside the agent's calls to find_components and pick_component." width="100%">
    </picture>
  </a>
</p>

The page and its copy are checked against Magpie's [design and writing rules](https://magpieui.dev/rules). Outside React,
Magpie ports the motion and the numbers to Vue, Svelte, SwiftUI, Flutter or Qt.

## Where it looks

Every component in the index was installed from its author's registry, run in a browser, described and reviewed. These are
some of the libraries:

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

**[See all 140 libraries](https://magpieui.dev/libraries)**

## Respecting the authors

This repository contains no one else's components. It holds instructions, scripts and a list of public registry addresses.

- Components come from each library's own registry when you install them.
- Author headers and licence notices stay in the files. Magpie reads each licence first and tells you if it limits what
  you can do.
- Paid components are never copied, installed or rebuilt from screenshots.

Magpie is independent and isn't affiliated with or endorsed by any of these libraries. If you maintain one and want it
added, described differently or removed, [open an issue](https://github.com/cdaz-dev/magpie-ui/issues) and I'll sort it
quickly.

## FAQ

<details>
<summary><b>What does it cost?</b></summary>
<br>

Searching is free with a free account. The free plan places 3 components a day. Swapping a component in a spot you've
already filled doesn't count, up to 10 times a day, and each friend you invite who uses Magpie adds 5 picks. Pro places
as many as you like. Prices are on [magpieui.dev/pricing](https://magpieui.dev/pricing).

When a paid component is the best fit, Magpie shows it beside the free ones, labelled with its price. Some of those are
affiliate links, so Magpie may earn a small commission if you buy.

</details>

<details>
<summary><b>Why does it need an account?</b></summary>
<br>

The index of rendered, checked components is too big to ship in a skill, so it's hosted at `api.magpieui.dev`. The account
keeps your daily picks, your taste and your plan. [What Magpie connects to](#what-magpie-connects-to) lists what's sent.

</details>

<details>
<summary><b>Doesn't shadcn already do this?</b></summary>
<br>

shadcn is the install system these libraries publish to, and its search covers the libraries you've added to your project.
Magpie searches 140 of them at once, by look as well as by name, then does the picking and fitting.

</details>

<details>
<summary><b>Does my project need shadcn?</b></summary>
<br>

No. If you use shadcn, Magpie adds the right libraries to your `components.json`. If you don't, it copies the file and
installs its dependencies.

</details>

<details>
<summary><b>Will every app look the same?</b></summary>
<br>

Each part is fitted to your brand, and the index has thousands to choose from. On
[magpieui.dev/compare](https://magpieui.dev/compare) you can see the same brief built with and without Magpie.

</details>

## What Magpie connects to

Magpie is a skill your agent follows, a set of tools on `api.magpieui.dev`, and a few Node scripts that run on your
machine. These are the only places it reaches:

| Where | When | What's sent |
| --- | --- | --- |
| `api.magpieui.dev` (Magpie's own server) | Every search, pick and sign-in, and when Magpie studies a reference site | Your search text and filters, the component you placed and the spot it went in, your project's folder name (kept only as a hash, never your code), and the sign-in your agent holds |
| Each library's own registry (for example `reactbits.dev`, `magicui.design`) | When a component is installed or a library is searched directly | The component name. A paid library you've set up with its own key in `components.json` gets that key, as shadcn would send it |
| `api.iconify.design`, `api.svgl.app` | Only when Magpie looks for an icon or a brand logo | The search words |
| `api.openverse.org` | Only when Magpie looks for photos | The search words |
| `raw.githubusercontent.com` | Once a day | Nothing: it reads this repo's `VERSION` file to see if there's an update |
| `api.github.com` | Only when the library ranking is refreshed (`rank.mjs`) | The libraries' public repository names |
| Sites you name as references | Only when you ask Magpie to film one | Nothing beyond opening the page in your own browser |

Your sign-in is held by your agent app, never in a file Magpie reads, and only goes to `api.magpieui.dev`. You can
disconnect it in your agent's settings (Claude Code: `/mcp`) or on [magpieui.dev/settings](https://magpieui.dev/settings).
Magpie's scripts read no credentials and send none of your code anywhere.

## Contributing

Library suggestions, better descriptions and porting tips for other stacks are welcome. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

The design rules adapt ideas from [Impeccable](https://github.com/pbakaus/impeccable) (Apache 2.0) and Emil Kowalski's
[animation skills](https://github.com/emilkowalski) (MIT), including the gate from find-animation-opportunities. The
writing rules draw on Wikipedia's "Signs of AI writing" and the [humanizer](https://github.com/blader/humanizer) skill (MIT).

## Licence

[MIT](LICENSE) for this repository. Components you install keep their own libraries' licences.

<p align="center">
  <a href="https://magpieui.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/closing-dark.png">
      <img src="assets/closing-light.png" alt="Build with taste. Install: npx plugins add cdaz-dev/magpie-ui. Works in Claude Code, Codex and Grok Build. Drawn by Magpie, checked by looking, sheet 1 of 1." width="100%">
    </picture>
  </a>
</p>
