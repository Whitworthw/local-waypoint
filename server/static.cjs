'use strict'
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
}

module.exports = (files, req, res) => {
  const name = req.url.split(/[?#]/)[0].slice(1) || 'index.html'
  if (!['GET', 'HEAD'].includes(req.method) || !Object.hasOwn(files, name)) {
    res.writeHead(404)
    return res.end()
  }
  res.writeHead(200, {
    'Content-Type': types[name.split('.').pop()],
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'private, no-store',
    'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()',
  })
  res.end(files[name])
}
