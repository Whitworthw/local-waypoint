'use strict'
// Package only known runtime files. Never archive a checkout, dotfiles or user settings.
const fs = require('node:fs')
const path = require('node:path')
const { zipSync } = require('fflate')
const { createHash } = require('node:crypto')
const { build, version } = require('./build.cjs')
const { portable } = require('./portable.cjs')
const { notices } = require('./notices.cjs')
const root = path.join(__dirname, '..')
const site = build()
const files = {}
const include = (name, contents) => {
  files['Local Waypoint/' + name] = Buffer.from(contents)
}
for (const [name, data] of Object.entries(site)) include('dist/' + name, data)
for (const file of [
  'start.cjs',
  'server/local.cjs',
  'server/key.cjs',
  'server/static.cjs',
  'server/tutor.cjs',
])
  include(file, fs.readFileSync(path.join(root, file)))
include('Local Waypoint.html', portable(site))
include('Third-party notices.txt', notices())
include(
  'Start here.txt',
  `Local Waypoint v${version}

Open "Local Waypoint.html" in a current desktop browser. No account or installation needed.
Keep it at the same path in the same browser. Download a backup before moving it.
Open Progress to back up the course. Use Practice > Practice report for the lab.

Optional AI tutor
Install Node.js 22.13+ and open a terminal in this extracted folder.
Run node start.cjs --setup and paste your own OpenAI API key at the hidden prompt.
Open the address printed by the command. Keep the terminal open. Ctrl+C stops it.
The server session and the offline file have separate progress. Move both backups if switching.
The AI tutor sends your question, work and recent discussion to OpenAI and uses your credits.
Use sample data. Keep keys, private work and personal details out of answers and reports.
Run node start.cjs --help for other options.

For personal learning. The included dependencies have their own licenses.
`,
)
const out = path.join(root, 'artifacts')
fs.mkdirSync(out, { recursive: true })
const archive = zipSync(files, { level: 9, mtime: new Date(2025, 0, 1) })
const filename = 'local-waypoint.zip'
const digest = createHash('sha256').update(archive).digest('hex')
fs.writeFileSync(path.join(out, filename), archive)
fs.writeFileSync(path.join(out, 'SHA256SUMS'), digest + '  ' + filename + '\n')
console.log('Local Waypoint', version, filename, archive.length, 'bytes · SHA-256', digest)
