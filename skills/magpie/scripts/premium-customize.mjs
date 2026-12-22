// Sets a seller demo's own Customize panel (React Bits Pro has one) to the user's colours and sizes before filming,
// so a premium option is seen fitted to their site without Magpie ever having its code. Labels are the panel's own:
//   { "Band Color": "#161b22", "Font Size": 40, "Separator": "✦", "Pause On Hover": false }
export async function customize(p, settings) {
  const hsv = (hex) => { const [r, g, b] = hex.replace('#', '').match(/../g).map((x) => parseInt(x, 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
    let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
    return { h: Math.round(((h * 60) + 360) % 360), s: Math.round(mx ? (d / mx) * 100 : 0), v: Math.round(mx * 100) } }
  const press = async (k, n) => { for (let i = 0; i < n; i++) await p.keyboard.press(k) }
  const done = []
  for (const [label, val] of Object.entries(settings)) {
    try {
      const color = p.getByRole('button', { name: new RegExp(`^${label} color$`, 'i') })
      if (typeof val === 'string' && /^#[0-9a-f]{6}$/i.test(val) && await color.count()) {
        const dialogs = p.getByRole('dialog', { name: /color/i })
        await dialogs.first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => {}) // the last picker must be gone
        await color.click(); await p.waitForTimeout(300)
        const dlg = dialogs.last(), { h, s, v } = hsv(val), hs = dlg.getByRole('slider', { name: 'Hue and saturation' }), br = dlg.getByRole('slider', { name: 'Brightness' })
        await hs.focus(); await press('Home', 1); for (let i = 0; i < 60; i++) await p.keyboard.press('ArrowDown') // saturation to 0
        await press('ArrowRight', Math.round(h / 2)); await press('ArrowUp', Math.round(s / 2))
        await br.focus(); await press('Home', 1); await press('ArrowRight', Math.round(v / 2))
        // read the colour back and nudge until it matches (key presses can be dropped while the demo re-renders)
        for (let i = 0; i < 120; i++) {
          const now = hsv((await color.innerText()).trim()), dh = ((h - now.h + 540) % 360) - 180
          if (Math.abs(dh) > 2 && now.s > 4) { await hs.focus(); await p.keyboard.press(dh > 0 ? 'ArrowRight' : 'ArrowLeft') }
          else if (Math.abs(s - now.s) > 2) { await hs.focus(); await p.keyboard.press(s > now.s ? 'ArrowUp' : 'ArrowDown') }
          else if (Math.abs(v - now.v) > 2) { await br.focus(); await p.keyboard.press(v > now.v ? 'ArrowRight' : 'ArrowLeft') }
          else break
          await p.waitForTimeout(15)
        }
        await p.keyboard.press('Escape'); await dialogs.first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => {}); done.push(`${label} ${await color.innerText()}`); continue
      }
      const slider = p.getByRole('slider', { name: label, exact: true })
      if (typeof val === 'number' && await slider.count()) {
        await slider.focus(); let now = +(await slider.getAttribute('aria-valuenow')), last = NaN
        for (let i = 0; i < 400 && now !== val && now !== last; i++) { last = now; await p.keyboard.press(now < val ? 'ArrowRight' : 'ArrowLeft'); now = +(await slider.getAttribute('aria-valuenow')); if ((last < val) !== (now < val) && now !== val) break }
        done.push(`${label} ${now}`); continue
      }
      const box = p.getByRole('textbox', { name: label, exact: true })
      if (typeof val === 'string' && await box.count()) { await box.fill(val); done.push(`${label} "${val}"`); continue }
      const tog = p.getByRole('button', { name: new RegExp(`^${label}`, 'i') })
      if (typeof val === 'boolean' && await tog.count()) { const on = /\bon\b/i.test(await tog.innerText()) || (await tog.getAttribute('aria-pressed')) === 'true'; if (on !== val) await tog.click(); done.push(`${label} ${val}`); continue }
      done.push(`${label}: no control`)
    } catch (e) { done.push(`${label}: ${e.message.split('\n')[0]}`) }
  }
  return done
}
