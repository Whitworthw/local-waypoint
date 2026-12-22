'use strict'
const { readdirSync } = require('node:fs')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const http = require('node:http')
const path = require('node:path')
const root = path.join(__dirname, '..')
const dir = path.join(root, 'tests')
const browser = new Set([
  'check-path.cjs',
  'check-transfer.cjs',
  'check-browser.cjs',
  'check-portable.cjs',
  'check-recovery.cjs',
  'check-visual-mistakes.cjs',
  'check-update.cjs',
  'check-studio.cjs',
  'check-problems.cjs',
  'check-room-page.cjs',
  'check-assist-page.cjs',
  'check-plan-page.cjs',
  'check-stories-page.cjs',
])
const interactive = process.argv.includes('--browser')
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
    for (const name of readdirSync(dir)
      .filter((f) => f.startsWith('check-') && f.endsWith('.cjs'))
      .sort()) {
      if (browser.has(name) !== interactive) continue
      const flags = name === 'check-path.cjs' ? ['--all'] : []
      if (process.argv.includes('--webkit')) flags.push('--webkit')
      const child = spawn(process.execPath, [path.join(dir, name), ...flags], {
        cwd: root,
        stdio: 'inherit',
      })
      const [status] = await once(child, 'exit')
      if (status !== 0) throw Error(name + ' failed')
    }
  } finally {
    server?.closeAllConnections()
    server?.close()
  }
}
run().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
