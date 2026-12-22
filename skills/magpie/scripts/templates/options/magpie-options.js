/* Magpie options bar (dev only; remove when the user has chosen). Flip between ideas for a section, or between whole
   site drafts, on the real page. No buttons to confirm: the user tells their agent what they like.
   Markup, any framework:
     <div data-magpie-spot="Hero">
       <div data-magpie-option="Centred statement">...</div>
       <div data-magpie-option="Split with product shot">...</div>
     </div>
   React: <MagpieOptions spot="Hero" names={[...]}>{[<A/>, <B/>]}</MagpieOptions> renders only the current one
   (heavy effects don't all run at once); it sets data-magpie-names and listens for the bar's "magpie:option" event.
   Keys: <- -> flip (not while a field, tab list, slider or menu has focus), Alt+up/down change section. The choice survives reloads (localStorage). */
(() => {
  if (window.__magpieOptions) return; window.__magpieOptions = true
  const MARK = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-12 -99.5 575 575\"><g transform=\"translate(0.000000,376.000000) scale(0.100000,-0.100000)\"><path d=\"M824 3745 c-4 -9 -19 -15 -40 -15 -22 0 -40 -7 -51 -20 -10 -11 -27 -20 -39 -20 -27 0 -53 -21 -153 -120 -88 -87 -109 -100 -162 -100 -22 0 -39 -4 -39 -10 0 -5 -20 -10 -45 -10 -34 0 -47 -5 -55 -20 -8 -14 -21 -20 -45 -20 -19 0 -35 -4 -35 -10 0 -5 -10 -10 -22 -10 -32 0 -138 -102 -138 -132 0 -28 53 -48 129 -48 31 0 53 -5 61 -15 9 -11 35 -15 106 -15 73 0 98 -4 113 -17 11 -9 30 -18 43 -20 13 -2 28 -9 33 -16 6 -6 27 -23 47 -37 21 -14 38 -32 38 -41 0 -9 7 -22 15 -29 8 -7 15 -20 15 -30 0 -10 7 -20 15 -24 12 -4 15 -25 15 -101 0 -76 -3 -97 -15 -101 -11 -5 -15 -22 -15 -64 0 -39 -5 -62 -15 -70 -12 -10 -15 -46 -15 -205 0 -162 2 -194 15 -199 11 -4 15 -21 15 -61 0 -40 4 -55 14 -55 16 0 26 -21 26 -56 0 -13 5 -24 10 -24 6 0 10 -10 10 -22 0 -11 11 -36 25 -54 14 -18 25 -39 25 -47 0 -8 7 -17 15 -21 8 -3 15 -12 15 -20 0 -34 129 -229 202 -307 122 -130 246 -231 338 -277 14 -7 47 -26 73 -42 26 -17 68 -35 93 -41 40 -10 61 -26 116 -87 10 -10 18 -24 18 -30 0 -7 5 -12 10 -12 6 0 10 -9 10 -19 0 -11 5 -23 10 -26 6 -3 10 -20 10 -37 0 -17 6 -39 14 -47 8 -9 17 -28 21 -43 8 -32 -5 -47 -221 -265 l-151 -153 -71 0 c-39 0 -74 5 -77 10 -3 6 -31 10 -61 10 -45 0 -59 -4 -80 -25 -14 -14 -34 -25 -46 -25 -19 0 -90 -49 -115 -80 -32 -40 0 -77 36 -41 25 25 47 27 55 6 7 -18 96 -21 114 -3 20 20 42 -10 42 -58 0 -50 11 -57 29 -18 l11 26 40 -7 c22 -4 40 -3 40 2 0 11 70 43 93 43 21 0 59 21 70 38 12 17 201 17 216 -1 12 -15 -3 -37 -25 -37 -22 0 -74 -61 -74 -86 0 -13 -5 -24 -11 -24 -6 0 -26 -12 -45 -26 -27 -21 -34 -33 -34 -60 0 -41 14 -43 50 -9 25 24 60 26 60 4 0 -5 23 -9 50 -9 28 0 50 5 50 10 0 6 13 10 29 10 16 0 34 7 41 15 7 8 22 15 34 15 12 0 27 5 33 11 8 8 13 7 18 -2 5 -7 1 -17 -8 -24 -26 -18 -25 -148 1 -143 9 2 21 13 26 24 5 12 24 29 42 39 18 10 53 38 77 64 24 25 54 54 66 64 32 25 135 43 167 28 38 -17 91 -14 106 7 22 31 35 33 63 10 20 -16 29 -18 35 -8 25 41 -51 110 -122 110 -27 0 -48 -4 -48 -10 0 -18 -107 -12 -114 6 -11 27 -7 54 9 60 8 4 15 13 15 20 0 21 60 134 71 134 5 0 9 5 9 10 0 6 16 36 35 66 19 30 35 57 35 60 0 4 22 32 50 64 27 32 50 63 50 69 0 5 14 24 30 41 l30 31 0 73 c0 86 10 101 65 90 30 -5 39 -2 60 20 13 14 30 26 38 26 8 0 20 7 27 15 7 8 20 15 30 15 9 0 25 9 35 20 11 12 31 20 49 20 20 0 36 7 44 20 9 15 23 20 52 20 23 0 52 7 65 16 24 16 65 12 65 -7 0 -5 81 -9 194 -9 119 0 197 -4 201 -10 3 -5 17 -10 31 -10 15 0 24 -6 24 -15 0 -9 9 -15 24 -15 14 0 28 -4 31 -10 3 -5 23 -17 43 -26 20 -9 64 -29 96 -45 32 -16 65 -29 72 -29 8 0 14 -4 14 -10 0 -5 17 -16 38 -25 20 -9 44 -21 52 -26 8 -5 22 -12 30 -15 48 -18 174 -86 178 -96 2 -5 12 -8 23 -8 11 0 22 -7 25 -15 4 -9 19 -15 35 -15 16 0 29 -4 29 -9 0 -5 11 -12 25 -15 14 -4 25 -11 25 -16 0 -6 9 -10 20 -10 11 0 23 -7 26 -15 4 -8 14 -15 24 -15 11 0 22 -5 25 -10 3 -6 25 -19 48 -30 23 -12 69 -36 102 -55 33 -18 67 -34 75 -34 8 -1 42 -15 75 -31 33 -16 66 -30 73 -30 6 0 12 -4 12 -10 0 -14 157 -13 162 1 4 13 78 -9 78 -23 0 -4 9 -8 20 -8 10 0 23 -6 27 -13 4 -8 27 -22 51 -32 23 -11 42 -22 42 -27 0 -4 15 -8 34 -8 19 0 38 -4 41 -10 3 -5 17 -10 30 -10 13 0 27 -4 30 -10 3 -5 33 -10 66 -10 52 0 59 2 59 20 0 25 67 30 76 5 10 -24 162 -20 192 4 28 25 30 61 2 61 -11 0 -23 7 -26 15 -4 8 -14 15 -24 15 -11 0 -21 4 -25 9 -3 5 -19 12 -35 16 -17 4 -30 11 -30 16 0 5 -11 9 -24 9 -13 0 -29 7 -36 15 -7 8 -21 15 -31 15 -11 0 -19 5 -19 10 0 6 -6 10 -14 10 -17 0 -80 32 -84 43 -2 4 -10 7 -18 7 -8 0 -22 4 -32 9 -9 5 -35 17 -57 27 -22 9 -42 20 -45 23 -9 11 -50 31 -64 31 -7 0 -25 9 -39 20 -14 11 -32 20 -41 20 -9 0 -19 7 -22 15 -4 8 -11 15 -17 15 -7 0 -37 12 -67 26 -30 15 -66 31 -80 36 -14 6 -33 14 -42 19 -10 5 -25 9 -33 9 -9 0 -18 6 -21 14 -3 8 -21 17 -40 21 -19 3 -38 13 -41 21 -3 7 -11 14 -18 14 -6 0 -33 11 -59 25 -26 14 -55 25 -65 25 -10 0 -24 7 -31 15 -7 8 -20 15 -30 15 -10 0 -23 7 -30 15 -7 8 -21 15 -31 15 -11 0 -19 5 -19 10 0 6 -11 10 -25 10 -14 0 -28 7 -31 15 -4 8 -17 15 -30 15 -14 0 -27 7 -30 15 -4 9 -19 15 -35 15 -17 0 -32 6 -35 15 -4 8 -14 15 -23 16 -9 0 -29 9 -46 20 -16 10 -37 21 -45 25 -8 3 -23 10 -32 15 -10 5 -23 9 -30 9 -6 0 -19 7 -29 16 -9 8 -24 16 -32 18 -8 1 -21 7 -29 14 -8 6 -40 23 -71 37 -79 34 -75 51 10 47 38 -2 74 -8 80 -14 18 -15 43 -2 43 21 0 26 -67 89 -102 97 -16 3 -28 10 -28 15 0 5 -7 9 -15 9 -8 0 -15 5 -15 10 0 6 -5 10 -11 10 -6 0 -30 14 -54 30 -25 17 -57 30 -74 30 -17 0 -31 5 -31 10 0 6 -5 10 -11 10 -9 0 -23 11 -79 65 -6 6 -66 66 -133 135 -149 152 -291 280 -312 280 -4 0 -23 14 -42 30 -18 17 -40 30 -47 30 -8 0 -19 7 -26 15 -9 11 -135 87 -172 103 -4 2 -20 14 -35 27 -70 61 -89 75 -95 75 -5 0 -8 4 -8 9 0 15 -260 271 -275 271 -8 0 -15 5 -15 10 0 6 -5 10 -11 10 -6 0 -22 13 -35 30 -14 16 -42 38 -62 47 -20 9 -43 25 -50 35 -7 10 -22 18 -32 18 -10 0 -20 3 -22 8 -1 4 -19 15 -38 25 -144 72 -250 175 -250 241 0 8 -11 27 -25 42 -14 15 -25 38 -25 50 0 13 -4 24 -10 24 -5 0 -10 11 -10 24 0 13 -7 26 -15 30 -8 3 -15 15 -15 26 0 25 -57 132 -76 143 -8 4 -14 12 -14 18 0 18 -192 199 -211 199 -11 0 -22 7 -25 15 -4 8 -12 15 -19 15 -7 0 -18 7 -25 15 -7 8 -27 15 -45 15 -20 0 -35 6 -39 15 -4 13 -34 15 -176 15 -142 0 -172 -2 -176 -15z m2786 -2305 c0 -5 -9 -10 -20 -10 -11 0 -20 5 -20 10 0 6 9 10 20 10 11 0 20 -4 20 -10z m-1610 -398 c66 -32 80 -51 80 -109 0 -40 5 -58 20 -73 21 -21 28 -84 10 -95 -5 -3 -10 -17 -10 -31 0 -13 -5 -24 -11 -24 -5 0 -15 -13 -20 -30 -6 -16 -15 -30 -20 -30 -5 0 -9 -8 -10 -17 0 -10 -8 -30 -17 -44 -19 -30 -82 -132 -97 -158 -5 -9 -32 -40 -60 -69 l-49 -52 -66 0 c-84 0 -97 12 -63 57 l26 34 17 -16 c22 -20 60 -20 60 0 0 9 -16 31 -35 50 -30 31 -41 35 -85 35 -27 0 -50 -4 -50 -10 0 -20 -69 -10 -94 14 -30 27 -31 35 -13 67 25 45 280 308 299 309 4 0 28 20 53 44 39 38 45 50 45 86 0 78 24 95 90 62z m-440 -787 c0 -8 -4 -15 -10 -15 -5 0 -10 7 -10 15 0 8 5 15 10 15 6 0 10 -7 10 -15z\"/></g></svg>"
  const KEY = (s) => 'magpie:option:' + s
  // the choice survives reloads; sandboxed previews without storage keep it in memory instead
  const mem = new Map(), store = { get: (k) => { try { return localStorage.getItem(k) } catch { return mem.get(k) ?? null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch { mem.set(k, v) } } }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  // widgets that use the arrow keys themselves: leave them alone
  const OWN_KEYS = 'input,textarea,select,[contenteditable=""],[contenteditable=true],[role=tab],[role=tablist],[role=slider],[role=menu],[role=menuitem],[role=listbox],[role=option],[role=radiogroup],[role=radio],[role=grid],[role=tree],[role=treeitem],[role=spinbutton],[role=combobox]'
  const css = `
  /* One frosted look that reads on any page (Josh 2026-12-09: the self-toning liquid glass guessed wrong over embedded
     pages and went white-on-cream): dark frosted glass, white text, a hairline edge and a soft shadow. No tone guessing. */
  .mgp-bar{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483646;display:flex;align-items:center;gap:6px;
    height:48px;padding:0 6px 0 15px;border-radius:16px;font:500 14px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
    letter-spacing:-.01em;color:#fff;background:rgb(22 24 30/.8);backdrop-filter:blur(18px) saturate(1.1);-webkit-backdrop-filter:blur(18px) saturate(1.1);
    border:1px solid rgb(255 255 255/.12);box-shadow:inset 0 1px 0 rgb(255 255 255/.08),0 12px 32px -12px rgb(0 0 0/.45),0 2px 6px -2px rgb(0 0 0/.2);
    --mgp-mute:rgb(255 255 255/.6);--mgp-hover:rgb(255 255 255/.12);--mgp-edge:rgb(255 255 255/.16);--mgp-ink:#fff;--mgp-glass:rgb(18 20 26/.86);
    user-select:none;animation:mgp-in .36s cubic-bezier(.2,.9,.25,1.15) both}
  @keyframes mgp-in{from{opacity:0;transform:translate(-50%,10px) scale(.96)}}
  @media (prefers-reduced-motion:reduce){.mgp-bar{animation:none}}
  .mgp-mark{width:22px;height:22px;flex:none}.mgp-mark path{fill:currentColor}
  .mgp-btn{all:unset;box-sizing:border-box;height:36px;display:inline-flex;align-items:center;gap:6px;padding:0 10px;border-radius:12px;cursor:pointer;transition:background .15s}
  .mgp-btn:hover,.mgp-btn:focus-visible{background:var(--mgp-hover)}.mgp-btn:focus-visible{outline:2px solid var(--mgp-ink);outline-offset:1px}
  .mgp-arrow{width:36px;padding:0;justify-content:center;font-size:18px}
  .mgp-name{min-width:0;max-width:320px;padding:0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mgp-count{color:var(--mgp-mute);font-variant-numeric:tabular-nums;margin-right:6px}
  .mgp-sep{width:1px;height:20px;background:var(--mgp-edge);margin:0 2px}
  .mgp-menu{position:absolute;bottom:56px;left:8px;min-width:180px;padding:6px;border-radius:14px;background:var(--mgp-glass);
    backdrop-filter:blur(16px) saturate(1.4);-webkit-backdrop-filter:blur(16px) saturate(1.4);border:1px solid var(--mgp-edge);box-shadow:0 10px 30px -10px rgb(0 0 0/.35)}
  .mgp-menu .mgp-btn{width:100%;justify-content:space-between}.mgp-menu small{color:var(--mgp-mute);font-size:12px}
  .mgp-outline{position:absolute;z-index:2147483645;pointer-events:none;border-radius:12px;box-shadow:0 0 0 2px rgb(232 69 44/.85),0 0 0 6px rgb(232 69 44/.15);transition:opacity .2s}
  @media (max-width:520px){.mgp-name{max-width:140px}.mgp-bar{bottom:12px}}
  [data-magpie-option][hidden]{display:none!important}`
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style)

  const spots = () => [...document.querySelectorAll('[data-magpie-spot]')]
  const optionsOf = (el) => {
    const kids = [...el.querySelectorAll(':scope > [data-magpie-option]')]
    if (kids.length) return kids.map((k) => k.getAttribute('data-magpie-option') || 'Option')
    return (el.getAttribute('data-magpie-names') || '').split('|').filter(Boolean)
  }
  const indexOf = (el) => { const n = optionsOf(el).length; const v = Number(store.get(KEY(el.dataset.magpieSpot)) || 0); return n ? Math.min(Math.max(v, 0), n - 1) : 0 }
  function apply(el) {
    const i = indexOf(el), kids = [...el.querySelectorAll(':scope > [data-magpie-option]')]
    kids.forEach((k, j) => { k.hidden = j !== i })
    window.dispatchEvent(new CustomEvent('magpie:option', { detail: { spot: el.dataset.magpieSpot, index: i } }))
  }
  let cur = null, menuOpen = false
  const bar = document.createElement('div'); bar.className = 'mgp-bar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Magpie options')
  const outline = document.createElement('div'); outline.className = 'mgp-outline'; outline.style.opacity = '0'
  function render() {
    const all = spots(); if (!all.length) { bar.remove(); outline.remove(); return }
    if (!cur || !all.includes(cur)) cur = all[0]
    const names = optionsOf(cur), i = indexOf(cur), multi = all.length > 1
    bar.innerHTML = `${MARK.replace('<svg', '<svg class="mgp-mark" aria-hidden="true"')}
      <button class="mgp-btn" data-act="menu" ${multi ? '' : 'disabled style="cursor:default"'} aria-haspopup="${multi}">${esc(cur.dataset.magpieSpot)}${multi ? ' <span aria-hidden="true" style="opacity:.6">▾</span>' : ''}</button>
      <span class="mgp-sep"></span>
      <button class="mgp-btn mgp-arrow" data-act="prev" aria-label="Previous option">‹</button>
      <span class="mgp-name" aria-live="polite"><span class="mgp-count">${i + 1}/${names.length}</span>${esc(names[i] || '')}</span>
      <button class="mgp-btn mgp-arrow" data-act="next" aria-label="Next option">›</button>
      ${menuOpen ? `<div class="mgp-menu" role="menu">${all.map((s, k) => `<button class="mgp-btn" role="menuitem" data-act="pick" data-k="${k}">${esc(s.dataset.magpieSpot)}<small>${indexOf(s) + 1}/${optionsOf(s).length}</small></button>`).join('')}</div>` : ''}`
    if (!bar.isConnected) document.body.appendChild(bar)
  }
  function flip(d) { if (!cur) return; const n = optionsOf(cur).length; if (!n) return; store.set(KEY(cur.dataset.magpieSpot), String((indexOf(cur) + d + n) % n)); apply(cur); render(); show(cur) }
  function show(el) {
    if (!el) return; const r = el.getBoundingClientRect(); if (!r.height) return
    if (!outline.isConnected) document.body.appendChild(outline)
    Object.assign(outline.style, { left: r.left + scrollX - 4 + 'px', top: r.top + scrollY - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px', opacity: '1' })
    clearTimeout(show.t); show.t = setTimeout(() => { outline.style.opacity = '0' }, 900)
  }
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return
    const a = b.dataset.act
    if (a === 'prev') flip(-1); else if (a === 'next') flip(1)
    else if (a === 'menu') { menuOpen = !menuOpen; render() }
    else if (a === 'pick') { cur = spots()[Number(b.dataset.k)]; menuOpen = false; render(); cur.scrollIntoView({ behavior: 'smooth', block: 'center' }); show(cur) }
  })
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return
    const inBar = e.target.closest && e.target.closest('.mgp-bar')
    if (!inBar && e.target.closest && e.target.closest(OWN_KEYS)) return
    if (!e.altKey && e.key === 'ArrowRight') { flip(1); e.preventDefault() } else if (!e.altKey && e.key === 'ArrowLeft') { flip(-1); e.preventDefault() }
    else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && spots().length > 1 && e.altKey) { const all = spots(); cur = all[(all.indexOf(cur) + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]; render(); cur.scrollIntoView({ behavior: 'smooth', block: 'center' }); show(cur); e.preventDefault() }
    else if (e.key === 'Escape' && menuOpen) { menuOpen = false; render() }
  })
  // hovering a section selects it in the bar (several sections with options)
  document.addEventListener('mouseover', (e) => {
    const s = e.target.closest && e.target.closest('[data-magpie-spot]'); if (!s || s === cur || e.target.closest('.mgp-bar')) return
    cur = s; render(); show(s)
  })
  let t; const refresh = () => { clearTimeout(t); t = setTimeout(() => { spots().forEach(apply); render() }, 60) }
  const ours = (n) => n.nodeType === 1 && (n === bar || n === outline || bar.contains(n) || n.closest?.('.mgp-bar,.mgp-outline'))
  new MutationObserver((m) => { if (m.some((x) => !ours(x.target) && [...x.addedNodes, ...x.removedNodes].some((n) => n.nodeType === 1 && !ours(n)))) refresh() }).observe(document.documentElement, { childList: true, subtree: true })
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh); else refresh()
})()
