// Magpie options (dev only; delete with magpie-options.js once the user has chosen). Renders ONLY the current idea,
// so three heavy heroes don't all run at once; the bar (magpie-options.js) flips it.
//   <MagpieOptions spot="Hero" names={["Centred statement", "Split with product shot", "Full-bleed shader"]}>
//     {[<HeroCentred key="a" />, <HeroSplit key="b" />, <HeroShader key="c" />]}
//   </MagpieOptions>
"use client"
import { Children, useEffect, useState, type ReactNode } from "react"

export function MagpieOptions({ spot, names, children }: { spot: string; names: string[]; children: ReactNode }) {
  const kids = Children.toArray(children)
  const [i, setI] = useState(0)
  useEffect(() => {
    let saved = 0; try { saved = Number(localStorage.getItem("magpie:option:" + spot) || 0) } catch {}
    setI(Math.min(Math.max(saved, 0), kids.length - 1))
    const on = (e: Event) => { const d = (e as CustomEvent<{ spot: string; index: number }>).detail; if (d.spot === spot) setI(d.index) }
    window.addEventListener("magpie:option", on)
    return () => window.removeEventListener("magpie:option", on)
  }, [spot, kids.length])
  return <div data-magpie-spot={spot} data-magpie-names={names.join("|")}>{kids[i]}</div>
}
