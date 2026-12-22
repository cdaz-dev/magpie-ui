// Status and the optional search server, for Magpie installed as a skill or as the plugin.
//   node setup.mjs status          what is set up
//   node setup.mjs mcp             the command that adds the component search server to Claude Code or Codex
// `status` also checks once a day whether a newer Magpie is on GitHub, and says how to update (ask the user first).
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url)), skill = path.join(here, '..')
const [cmd = 'status', ...rest] = process.argv.slice(2)
const asPlugin = skill.includes(path.join('.claude', 'plugins'))
const read = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return {} } }

if (cmd === 'mcp') {
  const launcher = path.join(here, 'catalog-mcp.mjs')
  console.log(`Optional: the component search server (search_items_in_registries and friends over Magpie's 44 libraries).
Magpie works without it: scripts/search.mjs runs the same searches.

Claude Code:  claude mcp add component-catalog -- node "${launcher}"
Codex:        add to ~/.codex/config.toml
              [mcp_servers.component-catalog]
              command = "node"
              args = ["${launcher}"]`)
} else {
  // a newer Magpie on GitHub? checked once a day; quiet when offline or the repo can't be read
  const mine = (() => { try { return readFileSync(path.join(skill, 'VERSION'), 'utf8').trim() } catch { return '' } })()
  const stamp = path.join(process.env.MAGPIE_PREVIEW_DIR || path.join(homedir(), '.cache', 'magpie'), 'update-check.json')
  let latest = ''
  try { if (existsSync(stamp) && Date.now() - statSync(stamp).mtimeMs < 24 * 3600e3) latest = JSON.parse(readFileSync(stamp, 'utf8')).latest } catch {}
  if (!latest) {
    try { const r = await fetch('https://raw.githubusercontent.com/cdaz-dev/magpie-ui/main/skills/magpie/VERSION', { signal: AbortSignal.timeout(5000) }); if (r.ok) latest = (await r.text()).trim() } catch {}
    if (!latest) try { latest = Buffer.from(JSON.parse(execFileSync('gh', ['api', 'repos/cdaz-dev/magpie-ui/contents/skills/magpie/VERSION'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 8000 })).content, 'base64').toString().trim() } catch {}
    if (latest) { try { mkdirSync(path.dirname(stamp), { recursive: true }); writeFileSync(stamp, JSON.stringify({ latest })) } catch {} }
  }
  const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false }
  // after updating nothing needs restarting: the agent re-reads the new SKILL.md and runs the new scripts. A plugin
  // update lands in a new versioned folder (…/magpie/<version>/skills/magpie), so the path changes; a skill's doesn't.
  const next = asPlugin ? path.join(skill, '..', '..', '..', latest, 'skills', 'magpie') : skill
  if (mine && latest && newer(latest, mine)) console.log(`Update available: Magpie ${mine} -> ${latest}. Ask the user, then run: ${asPlugin ? 'claude plugin marketplace update magpie-ui && claude plugin update magpie-ui@magpie-ui' : 'npx plugins add cdaz-dev/magpie-ui (it reinstalls the newest version for every agent it finds)'}
After it finishes, no restart is needed: read ${path.join(next, 'SKILL.md')} again and use ${path.join(next, 'scripts')} for every script from then on.`)
  console.log(`Magpie${mine ? ' ' + mine : ''} at ${skill}${asPlugin ? ' (plugin)' : ' (skill)'}
Search server: optional (node setup.mjs mcp); scripts/search.mjs always works`)
}
