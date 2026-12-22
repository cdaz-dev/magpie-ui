// Which preview app belongs to the project being worked on. Each project (its git root, or the folder the agent runs
// in) gets its own app: its own tiles, scenes, picks and films, so one run never lands on another. The ~900 MB of
// node_modules is shared: every app links to the first app's copy, and npm always runs there.
//   ~/.cache/magpie/projects.json         { "<project dir>": "<app dir>", "_base": "<app that owns node_modules>" }
//   ~/.cache/magpie/projects/<name>-<hash>/preview
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'

export const ROOT = process.env.MAGPIE_PREVIEW_DIR || path.join(homedir(), '.cache', 'magpie')
const REG = path.join(ROOT, 'projects.json')
export const readRegistry = () => { try { return JSON.parse(readFileSync(REG, 'utf8')) } catch { return {} } }
const writeRegistry = (r) => { mkdirSync(ROOT, { recursive: true }); writeFileSync(REG, JSON.stringify(r, null, 2)) }

/** The user's project: MAGPIE_PROJECT, else the git root of the folder, else the folder itself. */
export function projectDir(from = process.env.MAGPIE_PROJECT || process.cwd()) {
  try { return execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: from, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || from } catch { return from }
}

/** The preview app for a project (created by `init` if it doesn't exist yet). MAGPIE_APP overrides everything. */
export function appFor(project = projectDir(), { register = false } = {}) {
  if (process.env.MAGPIE_APP) return process.env.MAGPIE_APP
  const reg = readRegistry()
  if (reg[project]) return reg[project]
  const name = path.basename(project).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project'
  const app = path.join(ROOT, 'projects', `${name}-${createHash('sha1').update(project).digest('hex').slice(0, 6)}`, 'preview')
  if (register) writeRegistry({ ...reg, [project]: app })
  return app
}

/** The app whose node_modules every app shares (null before the first app exists). */
export function baseApp() {
  const reg = readRegistry()
  if (reg._base && existsSync(path.join(reg._base, 'node_modules'))) return reg._base
  return null
}
export function setBase(app) { writeRegistry({ ...readRegistry(), _base: app }) }

/** Where npm must run for an app: the folder that really holds its node_modules. */
export function npmDir(app) {
  const nm = path.join(app, 'node_modules')
  try { return path.dirname(realpathSync(nm)) } catch { return app }
}
