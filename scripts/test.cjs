'use strict'
// Runs the checks in tests/. Without a flag, everything that needs no browser. With --browser, the rest.
//   node scripts/test.cjs [--browser] [--webkit] [names to run, such as "plan update"]
const { readdirSync } = require('node:fs')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const http = require('node:http')
const os = require('node:os')
const path = require('node:path')
const root = path.join(__dirname, '..')
const dir = path.join(root, 'tests')
const browser = new Set([
  'check-a11y.cjs',
  'check-path.cjs',
  'check-transfer.cjs',
  'check-translate.cjs',
  'check-browser.cjs',
  'check-portable.cjs',
  'check-recovery.cjs',
  'check-resume-page.cjs',
  'check-visual-mistakes.cjs',
  'check-update.cjs',
  'check-studio.cjs',
  'check-problems.cjs',
  'check-room-page.cjs',
  'check-assist-page.cjs',
  'check-plan-page.cjs',
  'check-stories-page.cjs',
  'check-web.cjs',
])
const args = process.argv.slice(2)
const interactive = args.includes('--browser')
const only = args.filter((a) => !a.startsWith('--')).map((a) => 'check-' + a + '.cjs')
// Some checks measure time, so leave a core for the browser and the system.
const together = Math.max(1, Math.min(4, os.availableParallelism() - 1))

// Shows the output of a check in one piece once it ends, so checks that run together stay readable.
async function runOne(name) {
  const flags = name === 'check-path.cjs' ? ['--all'] : []
  if (args.includes('--webkit')) flags.push('--webkit')
  const from = Date.now()
  const child = spawn(process.execPath, [path.join(dir, name), ...flags], { cwd: root })
  let output = ''
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (part) => (output += part))
  const [status] = await once(child, 'close')
  const seconds = ((Date.now() - from) / 1000).toFixed(1)
  console.log(`\n${status === 0 ? '✓' : '✗'} ${name} (${seconds} s)\n${output.trimEnd()}`)
  return status === 0 ? null : name
}
async function run() {
  let server
  try {
    if (interactive && !process.env.TEST_URL) {
      const files = require('./build.cjs').build()
      const serve = require('../server/static.cjs')
      server = http.createServer((req, res) => serve(files, req, res))
      server.listen(0, '127.0.0.1')
      await once(server, 'listening')
      process.env.TEST_URL = 'http://127.0.0.1:' + server.address().port + '/'
    }
    const names = readdirSync(dir)
      .filter((f) => f.startsWith('check-') && f.endsWith('.cjs'))
      .filter((f) => (only.length ? only.includes(f) : browser.has(f) === interactive))
    for (const name of only) if (!names.includes(name)) throw Error('No such check: ' + name)
    // The longest checks first, so none of them is left alone at the end.
    const slow = ['check-path.cjs', 'check-python.cjs', 'check-problems.cjs', 'check-bank.cjs']
    names.sort((a, b) => slow.includes(b) - slow.includes(a) || a.localeCompare(b))
    const total = names.length
    const failed = []
    const worker = async () => {
      while (names.length) failed.push(await runOne(names.shift()))
    }
    await Promise.all(Array.from({ length: together }, worker))
    const bad = failed.filter(Boolean)
    if (bad.length) throw Error(`\n${bad.length} of ${total} checks failed: ${bad.join(', ')}`)
    console.log(`\nAll ${total} checks passed`)
  } finally {
    server?.closeAllConnections()
    server?.close()
  }
}
run().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
