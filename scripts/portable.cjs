'use strict'
// The course and the lab must share one file URL so their browser storage agrees.
// Both templates are compiled project assets. No learner data is parsed as HTML.
const { version } = require('../package.json')
const asset = (type, bytes) => 'data:' + type + ';base64,' + Buffer.from(bytes).toString('base64')
// `<!--` followed by `<script` would make the parser ignore the closing tag, so neither may stay as is.
const escapeScript = (text) => text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')

function portable(files) {
  const lab = files['practice.html'].toString()
  const head = lab.match(/<head>([\s\S]*?)<\/head>/)[1]
  const body = lab.slice(lab.indexOf('<body>') + 6, lab.lastIndexOf('<script>'))
  const [upgrade, labInit] = [...head.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
  const labCode = lab.slice(lab.lastIndexOf('<script>') + 8, lab.lastIndexOf('</script>'))
  const logo = asset('image/svg+xml', files['mark.svg'])
  const inline = (s) =>
    s
      .toString()
      .replaceAll('/mark.svg', logo)
      .replaceAll('/range.svg', asset('image/svg+xml', files['range.svg']))
      .replaceAll('/sans.woff2', asset('font/woff2', files['sans.woff2']))
      .replaceAll('/mono.woff2', asset('font/woff2', files['mono.woff2']))
  const labBody = inline(body)
    .replace('href="/#lab"', 'href="#lab"')
    .replace('href="/" id="labBack"', 'href="#path" id="labBack"')
  const labStyle = head.match(/<style>([\s\S]*?)<\/style>/)[1]
  return `<!doctype html>
<html lang="en" data-version="${version}" data-portable>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'none'; media-src blob:; worker-src blob:; frame-src 'self' about:; form-action 'none'; base-uri 'none'">
<meta name="referrer" content="no-referrer">
<title>Local Waypoint</title>
<link rel="icon" href="${logo}">
<script>${upgrade}</script>
<script>
try { document.documentElement.dataset.theme=localStorage.getItem('js-practice-theme')==='light'?'light':'dark' } catch {}
</script>
</head>
<body>
<noscript>Enable JavaScript to practice offline.</noscript>
<template id="course-page"><style>${inline(files['course.css'])}</style><div id="app"></div></template>
<template id="lab-page"><style>${inline(labStyle)}</style>${labBody}</template>
<script>
;(()=>{
  const isLab = () => /^#(round-|lesson-|refresher|map$|reduce$|move$|swap$|walk-|drills|trace|interview|practice$|report|cram|modern|reference)/.test(location.hash)
  const lab=isLab()
  window.addEventListener('hashchange',e=>{
    if (lab!==isLab()) {
      e.stopImmediatePropagation()
      location.reload()
    }
  })
  const markup=document.getElementById(lab?'lab-page':'course-page').content.cloneNode(true)
  document.body.prepend(markup)
  if (lab) {
    document.title='Practice · Local Waypoint';
    ${escapeScript(labInit)}
    ;(function(){
      ${escapeScript(labCode)}
    })()
  } else {
    ${escapeScript(inline(files['app.js']))}
  }
})()
</script>
</body></html>`
}
module.exports = { portable }
