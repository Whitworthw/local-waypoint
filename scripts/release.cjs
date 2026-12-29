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
include('LICENSE.txt', fs.readFileSync(path.join(root, 'LICENSE')))
include(
  'Start here.txt',
  `Local Waypoint v${version}

Open "Local Waypoint.html" in a current desktop browser. No account or installation needed.
Your progress stays in that browser. Use Progress > Save backup now and then.
About and privacy, at the bottom of most pages, says what is stored and can erase it.
No interviews yet? Try Careers > Resume check. It sends nothing.

Update to a newer version
1. In your current copy, choose Progress > Save backup. The file holds the course and the practice lab.
2. Rename your current folder, for example to "Local Waypoint old".
3. Extract the new ZIP and open its "Local Waypoint.html" in the same browser.
4. Check your lesson count. If it is at zero, choose Progress > Load backup.
To go back, open the old folder again. Delete it once the new version works for you.
Version 3.0.0 saved the lab in a second file: Practice > Practice report > Move progress.
The app never checks for updates. The address is under Settings > Updates and what's new.

Optional AI tutor
Install Node.js 22.13+ and open a terminal in this extracted folder.
Run node start.cjs --setup and paste your own OpenAI API key at the hidden prompt.
Open the address printed by the command. Keep the terminal open. Ctrl+C stops it.
The server session and the offline file have separate progress. Load a backup if switching.
To update, stop the server and run node start.cjs in the new folder.
The AI tutor sends your question, work and recent discussion to OpenAI and uses your credits.
Use sample data. Keep keys, private work and personal details out of answers and reports.
Run node start.cjs --help for other options.

License: MIT for the code, CC BY-NC 4.0 for the lessons. See LICENSE.txt.
Included libraries, icons and fonts have their own licenses in Third-party notices.txt.
Practice only. No legal, financial or medical advice, and no promise of a job.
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
