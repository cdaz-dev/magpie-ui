// Starts the shadcn MCP server inside the skill's catalog folder, so its search covers every
// registry listed in the skill's catalog/components.json. Works on macOS, Linux and Windows.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const catalog = path.join(here, '..', 'catalog')
const win = process.platform === 'win32'

const child = spawn(win ? 'npx.cmd' : 'npx', ['-y', 'shadcn@4', 'mcp'], { cwd: catalog, stdio: 'inherit', shell: win })
child.on('exit', (code) => process.exit(code ?? 0))
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig))
