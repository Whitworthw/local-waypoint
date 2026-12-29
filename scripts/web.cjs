'use strict'
// Builds the edition for a website in site/. It works in any folder of any static host.
//   node scripts/web.cjs [--url https://example.com/practice/]
// The address is only used for the link preview, because LinkedIn needs a full address for the picture.
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const { build, name, version } = require('./build.cjs')
const { notices } = require('./notices.cjs')
const { lessons } = require('../course/catalog.js')
const { problems } = require('../course/bank/index.js')
const root = path.join(__dirname, '..')
const own = (file) => fs.readFileSync(path.join(root, 'course/site', file))

const title = name + ' · Practice for the job you want'
const description = `Free practice for your next job: ${lessons.length} short lessons, ${problems.length} coding problems, mock interviews, a résumé check and a plan from any job ad. No account, and your work stays on your device.`

// Every address in the pages starts at the root of a server. A website can live in a folder.
function relative(html) {
  return html
    .replaceAll('href="/#lab"', 'href="./#lab"')
    .replaceAll('href="/"', 'href="./"')
    .replaceAll("'/?fresh=1", "'./?fresh=1")
    .replaceAll("'/practice.html'", "'practice.html'")
    .replace(/(href|src)="\/([\w.-]+)"/g, '$1="$2"')
    .replace(/url\(\/([\w.-]+)\)/g, 'url($1)')
}
function head(url) {
  const tag = (kind, key, value) => `<meta ${kind}="${key}" content="${value}" />`
  return [
    tag('name', 'description', description),
    tag('name', 'theme-color', '#12131b'),
    '<link rel="manifest" href="manifest.webmanifest" />',
    '<link rel="apple-touch-icon" href="icon-180.png" />',
    ...(url ? [`<link rel="canonical" href="${url}" />`, tag('property', 'og:url', url)] : []),
    tag('property', 'og:type', 'website'),
    tag('property', 'og:site_name', name),
    tag('property', 'og:title', 'Practice for the job you want'),
    tag('property', 'og:description', description),
    ...(url
      ? [
          tag('property', 'og:image', url + 'preview.png'),
          tag('property', 'og:image:width', '1200'),
          tag('property', 'og:image:height', '627'),
          tag(
            'property',
            'og:image:alt',
            'Local Waypoint: lessons, coding problems, mock interviews and a résumé check',
          ),
          tag('name', 'twitter:card', 'summary_large_image'),
        ]
      : []),
  ].join('\n    ')
}
// Shows something while the app loads on a slow phone. The app replaces it.
const first = `<div id="app"><main class="wrap boot"><img src="mark.svg" alt="" width="56" height="48" /><h1>Practice for the job you want</h1><p>${description}</p><p role="status">Opening…</p></main></div>`

function web(url = '') {
  const files = build({ web: true })
  const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 10)
  files['course.css'] = Buffer.from(relative(files['course.css'].toString()) + own('boot.css'))
  const stamp = (file) => file + '?v=' + hash(files[file])
  files['index.html'] = relative(files['index.html'])
    .replace(/<title>.*?<\/title>/, () => `<title>${title}</title>\n    ${head(url)}`)
    .replace('worker-src blob:;', "worker-src blob: 'self'; manifest-src 'self';")
    .replace('href="course.css"', () => `href="${stamp('course.css')}"`)
    .replace('src="app.js"', () => `src="${stamp('app.js')}"`)
    .replace('<div id="app"></div>', () => first)
  files['practice.html'] = relative(files['practice.html'])
  for (const file of ['icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-mask.png', 'preview.png'])
    files[file] = own(file)
  files['notices.txt'] = notices()
  files['manifest.webmanifest'] = JSON.stringify(
    {
      id: './',
      name,
      short_name: 'Waypoint',
      description,
      lang: 'en',
      start_url: './',
      scope: './',
      display: 'standalone',
      background_color: '#12131b',
      theme_color: '#12131b',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      shortcuts: [
        { name: 'Résumé check', url: './#resume' },
        { name: 'Coding problems', url: './#problems' },
        { name: 'Interview room', url: './#room' },
      ],
    },
    null,
    2,
  )
  // Headers for hosts that read this file, such as Cloudflare Pages and Netlify.
  files._headers = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(self), geolocation=()
/sw.js
  Cache-Control: no-cache
`
  const kept = Object.keys(files).filter(
    (f) => !['index.html', 'preview.png', '_headers', 'notices.txt'].includes(f),
  )
  const everything = hash(Object.values(files).map(hash).join())
  files['sw.js'] = own('sw.js')
    .toString()
    .replace('SITE_VERSION', version + '-' + everything)
    .replace('const files = SITE_FILES', () => 'const files = ' + JSON.stringify(['./', ...kept]))
  // GitHub Pages leaves out names with an underscore unless this file exists.
  files['.nojekyll'] = ''
  return files
}
if (require.main === module) {
  const at = process.argv.indexOf('--url')
  const url = at > 0 ? new URL(process.argv[at + 1]).href.replace(/\/?$/, '/') : ''
  const out = path.join(root, 'site')
  const files = web(url)
  fs.rmSync(out, { recursive: true, force: true })
  fs.mkdirSync(out)
  for (const [file, data] of Object.entries(files)) fs.writeFileSync(path.join(out, file), data)
  console.log(name, version, 'for the web in site/.', url || 'Add --url for a link preview with a picture.')
}
module.exports = { web }
