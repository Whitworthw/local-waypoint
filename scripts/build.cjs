'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { buildSync } = require('esbuild')
const practice = require('./practice.cjs')
const { notices } = require('./notices.cjs')
const { version } = require('../package.json')
const name = 'Local Waypoint'
const root = path.join(__dirname, '..')
const read = (file) => fs.readFileSync(path.join(root, file))

function bundle(entry, define = {}, options = {}) {
  return buildSync({
    absWorkingDir: root,
    entryPoints: [entry],
    bundle: true,
    minify: true,
    write: false,
    jsx: 'automatic',
    target: 'es2022',
    define: { 'process.env.NODE_ENV': '"production"', ...define },
    ...options,
  }).outputFiles[0].text
}

// web: the edition for a website, made by scripts/web.cjs.
function build({ ai = false, web = false } = {}) {
  function page(html) {
    const text = html
      .replace('UPGRADE', () => read('course/upgrade.js').toString())
      .replaceAll('WP_NAME', name)
      .replaceAll('WP_VERSION', version)
    return ai
      ? text
          .replace('<html lang="en"', '<html lang="en" data-gateway')
          .replace("connect-src 'none'", "connect-src 'self'")
          .replace(
            'Answers and test runs stay in this browser.',
            'Progress saves here. The tutor shares lesson context when you send.',
          )
          .replace(
            'Drafts and test runs stay in this browser.',
            'Drafts save here. The tutor shares lesson context when you send.',
          )
      : text.replace("connect-src 'self'", "connect-src 'none'")
  }
  return {
    'index.html': page(read('course/home.html').toString()),
    'practice.html': page(practice.page()),
    'course.css': Buffer.concat(
      ['course', 'play', 'problems', 'room', 'assist', 'plan', 'resume', 'stories'].map((name) =>
        read('course/' + name + '.css'),
      ),
    ),
    'app.js': bundle('course/app.jsx', {
      APP_NAME: JSON.stringify(name),
      APP_VERSION: JSON.stringify(version),
      RUNTIME: JSON.stringify(bundle('course/runtime.jsx')),
      SQL_ENGINE: JSON.stringify(
        bundle('course/sql.js', {}, { format: 'iife', globalName: 'WaypointSQL' }),
      ),
      PY_ENGINE: JSON.stringify(
        bundle('course/python.js', {}, { format: 'iife', globalName: 'WaypointPython' }),
      ),
      DRILLS: JSON.stringify(practice.drills()),
      NOTICES: JSON.stringify(notices()),
      WEB_EDITION: String(web),
      // A website can live in a folder, so its addresses start from the page.
      SITE_ROOT: JSON.stringify(web ? './' : '/'),
    }),
    'sans.woff2': read('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2'),
    'mono.woff2': read(
      'node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2',
    ),
    'mark.svg': read('course/mark.svg'),
    'range.svg': require('../course/range.cjs')(),
  }
}
if (require.main === module) {
  const files = build({ ai: false })
  const dist = path.join(root, 'dist')
  fs.mkdirSync(dist, { recursive: true })
  for (const [file, data] of Object.entries(files)) fs.writeFileSync(path.join(dist, file), data)
  fs.writeFileSync(path.join(dist, 'notices.txt'), notices())
  console.log(name, version, 'built in dist/')
}
module.exports = { build, name, version }
