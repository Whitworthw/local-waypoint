// Read-only development preview. It never loads credentials or serves the tutor API.
'use strict'
const http = require('node:http')
const path = require('node:path')
const fs = require('node:fs')
const serve = require('../server/static.cjs')
const [host = '127.0.0.1', port = '4173'] = process.argv.slice(2)
let files
const refresh = () => {
  for (const file of ['./build.cjs', './practice.cjs', '../course/range.cjs', '../package.json'])
    delete require.cache[require.resolve(file)]
  files = require('./build.cjs').build()
}
refresh()
for (const dir of ['course', 'lab', 'scripts', 'package.json']) {
  fs.watch(path.join(__dirname, '..', dir), () => {
    files = null
  })
}
http
  .createServer((req, res) => {
    try {
      if (!files) refresh()
      serve(files, req, res)
    } catch (e) {
      console.error(e.message)
      res.writeHead(503)
      res.end('Build failed. Check the development console.')
    }
  })
  .listen(Number(port), host, () => console.log('Preview on http://' + host + ':' + port))
