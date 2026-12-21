'use strict'
const http = require('node:http')
const crypto = require('node:crypto')
const serve = require('./static.cjs')
const { createTutor } = require('./tutor.cjs')

function createLocal(files, key = '', request) {
  const tutor = createTutor(key, request)
  const csrf = crypto.randomBytes(24).toString('hex')
  const pages = { ...files }
  if (key)
    for (const file of ['index.html', 'practice.html']) {
      pages[file] = files[file]
        .toString()
        .replace('<html lang="en"', '<html lang="en" data-gateway data-session="' + csrf + '"')
        .replace("connect-src 'none'", "connect-src 'self'")
        .replace(
          'Answers and test runs stay in this browser.',
          'The tutor shares lesson context when you send.',
        )
        .replace(
          'Drafts and test runs stay in this browser.',
          'The tutor shares lesson context when you send.',
        )
    }
  return http.createServer({ requestTimeout: 15000, headersTimeout: 10000 }, (req, res) => {
    // Only top-level navigations receive the session header value. Neither a
    // code exercise in a worker nor a sandboxed preview can read it via fetch.
    if (req.headers.host !== '127.0.0.1:' + req.socket.localPort) {
      res.writeHead(403)
      return res.end()
    }
    if (req.url === '/api/tutor') {
      if (key && req.headers['x-waypoint-session'] !== csrf) {
        res.writeHead(403)
        return res.end()
      }
      return tutor(req, res)
    }
    serve(req.headers['sec-fetch-mode'] === 'navigate' ? pages : files, req, res)
  })
}
module.exports = { createLocal }
