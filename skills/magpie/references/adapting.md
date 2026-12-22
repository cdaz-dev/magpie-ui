# Fitting a component to a project

## Read the project's look first

Before changing anything, find what "our look" means here: the design tokens (CSS variables, Tailwind theme,
a tokens file), the control heights and radii of existing buttons and inputs, the surface style (flat, bordered,
frosted glass), the type scale, the icon set and the motion library already in use. Match those, not your taste.

## Restyle part by part

A component is a set of parts, each with states. Before restyling, list them: shadcn v4 and Base UI style components
name their parts with `data-slot` (`card-header`, `tabs-trigger`, `accordion-content`) and expose state as attributes
(`data-state="open"`, `data-active`, `data-disabled`, `aria-selected`, `aria-expanded`). Restyle each part and each
state from the project's tokens, through those attributes (`data-[state=open]:bg-accent`), not by recolouring the
root and hoping. Then the behaviour (focus, keyboard, ARIA, open and close) stays exactly as the author built it,
because you only touched styles. A part or state you didn't restyle is where the library's own look leaks through.
(The same split Vercel Labs' UI SDK builds on: behaviour in the parts, all styling from slots and state attributes.)

## Keep, restyle, remove

| Keep (the reason you picked it) | Restyle to the project | Remove |
| --- | --- | --- |
| Motion curves, spring values, durations | Colours, gradients, borders | Demo text and placeholder data |
| Gesture and drag physics | Radii, padding, gaps, control height | Extra wrappers that add padding |
| The interaction model (what happens on press, drag, hover) | Fonts, sizes, weights | A second glass or shadow style that fights the app's |
| Accessibility (roles, focus, keyboard) | Shadows, blur strength, sheen | Props the project will never use |
| | Icons (swap to the project's set) | |

The left column is the **engine**: keep it. The middle column is the **skin**: rewrite all of it, not just the
colours. Concretely:

- **Colours:** every colour becomes a project token (`bg-primary`, `text-muted-foreground`, `var(--accent)`), never a
  hex, rgb or a Tailwind palette shade (`zinc-500`) unless the project itself uses that palette. Effects that compute
  colour (a shader's uniforms, a gradient's stops) take the tokens' values as props.
- **Type:** font sizes, weights and line heights from the project's scale (`text-sm`, `text-base`, its heading sizes),
  never arbitrary values like `text-[17px]`.
- **Spacing and size:** padding, gaps and control heights on the project's spacing scale; no `p-[13px]`. Match the
  height of the project's existing buttons and inputs.
- **Primitives:** if the component ships its own Button, Input, Card, Badge or Dialog and the project has one
  (`components/ui/`), use the project's and delete the copy. Two lookalike buttons is the most common tell.
- **Structural pieces** (pricing, FAQ, nav, footer, forms) are mostly skin: rebuild them in the project's primitives,
  keeping the layout idea and any motion. **Showpieces** (backgrounds, shaders, text effects, 3D) are mostly engine:
  keep the code and fit only the surface.
- **Every part, including the hidden ones:** sliding indicators, thumbs, active pills, focus rings, overlays and
  popovers are separate elements with their own classes (often a constant at the top of the file). Change their
  radius, colour and size together with the parts around them. Nested shapes follow the outside: a pill track takes
  a pill indicator; a rounded box with padding p takes inner corners of its radius minus p. (2026-12-08 test: the
  track and buttons became pills, the sliding indicator kept square corners.)
- **Selected states:** decide how each part looks selected and unselected (a "Save 20%" tag is muted until yearly
  is on), not only the default.
- **Look at it:** after fitting, screenshot it (desktop and phone, and each state you can click) and compare against
  this list. A static check can't see a square pill.
- **Check:** `node <skill>/scripts/fitcheck.mjs <files>` lists hardcoded colours, arbitrary sizes and spacing, and
  duplicate primitives with file and line. An exception is fine when it is the effect itself; say so in a comment.

Copy the installed file to the project's own component folder under a project name (for example
`components/app/GlassPanel.tsx`) when you change it heavily, so a later `shadcn add` can't overwrite your changes.
Keep the author's header and credit in the file.

## Map the states

A library component ships with demo states. Replace them with the app's real ones. Example: a send button that
morphs to stop should show stop only while a reply is running and the input is empty; typing turns it back into
send. Check every state transition, not just the default.

## Motion hygiene

- Animate transform and opacity. Avoid animating width, height, top or left on every frame; spring one height
  value if a box must grow.
- Keep one animation library. If the component uses `motion` and the project uses GSAP, port the timing values.
- Respect reduced motion if the project does.

## Other stacks

The component is a reference: port the look and the numbers, not the code. Never embed a web view to get one.

| From (web) | Vue / Svelte | SwiftUI | Flutter | Qt / QML |
| --- | --- | --- | --- | --- |
| Motion spring `{stiffness, damping}` | motion-v / svelte `spring()` with the same values | `.spring(response:dampingFraction:)` (convert) | `SpringSimulation` | `SpringAnimation { spring; damping }` |
| CSS transition / keyframes | same CSS | `withAnimation(.easeOut(duration:))` | `AnimatedContainer` / `Tween` | `Behavior on x { NumberAnimation }` |
| `backdrop-filter: blur()` | same CSS | `.background(.ultraThinMaterial)` | `BackdropFilter(ImageFilter.blur)` | `MultiEffect { blurEnabled }` or a ShaderEffect |
| WebGL / GLSL shader | same shader | Metal shader (`.colorEffect`) | `FragmentProgram` | `ShaderEffect` (port GLSL to Qt's shader format) |
| Drag with snapping | same library or pointer events | `DragGesture` + spring | `GestureDetector` + `SpringSimulation` | `DragHandler` + `SpringAnimation` |

Prototype the adapted version on the web first when the user needs to feel it, then port with the same values.
