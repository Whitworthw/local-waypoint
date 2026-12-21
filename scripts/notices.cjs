'use strict'
// Preserve license text for the libraries and fonts included in a distribution.
const fs = require('node:fs')
const path = require('node:path')
const { packages } = require('../package-lock.json')

function notices() {
  const parts = ['Third-party notices for Waypoint\n']
  for (const [name, info] of Object.entries(packages)) {
    if (!name || info.dev || info.optional || name === 'node_modules/esbuild') continue
    const dir = path.join(__dirname, '..', name)
    const file = fs.readdirSync(dir).find((f) => /^licen[cs]e(\.|$)/i.test(f))
    if (!file) throw Error('Missing license for ' + name)
    parts.push(
      name.replace(/^node_modules\//, '') +
        ' ' +
        info.version +
        ' · ' +
        info.license +
        '\n\n' +
        fs.readFileSync(path.join(dir, file), 'utf8').trim(),
    )
  }
  return parts.join('\n\n========================================\n\n') + '\n'
}
module.exports = { notices }
