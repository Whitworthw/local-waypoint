'use strict'
// The downloadable edition includes all compiled assets. No package installation needed.
const fs = require('node:fs')
const path = require('node:path')
const { settings, validate, promptKey } = require('./server/key.cjs')
const { createLocal } = require('./server/local.cjs')

async function main(args) {
  if (
    args.length > 1 ||
    (args.length &&
      !['--setup', '--save', '--env', '--forget', '--offline', '--version', '--help'].includes(args[0]))
  )
    throw Error('Unknown option. Run node start.cjs --help. Never put a key in a command.')
  const flag = args[0]
  if (flag === '--help')
    return console.log(`node start.cjs             Start with saved key if present
node start.cjs --setup     Enter a hidden key for this session
node start.cjs --save      Save a key to your private home folder
node start.cjs --env       Use OPENAI_API_KEY from your environment
node start.cjs --offline   Ignore any saved key
node start.cjs --forget    Delete the saved key
node start.cjs --version   Show the version of this copy`)
  const fromSource = fs.existsSync(path.join(__dirname, 'scripts', 'build.cjs'))
  if (flag === '--version') {
    const [file, pattern] = fromSource
      ? ['package.json', /"version": "([\d.]+)"/]
      : ['dist/index.html', /data-version="([\d.]+)"/]
    const [, version] = fs.readFileSync(path.join(__dirname, file), 'utf8').match(pattern)
    return console.log('Local Waypoint v' + version)
  }
  const store = settings()
  if (flag === '--forget') {
    store.remove()
    console.log('Saved key removed. Stop any running sessions that used it.')
    return
  }
  let files
  if (fromSource) {
    try {
      files = require('./scripts/build.cjs').build()
    } catch (e) {
      if (e.code === 'MODULE_NOT_FOUND') throw Error('Run npm ci in this source folder first.')
      throw e
    }
  } else {
    const names = [
      'index.html',
      'practice.html',
      'app.js',
      'course.css',
      'mark.svg',
      'range.svg',
      'sans.woff2',
      'mono.woff2',
    ]
    files = Object.fromEntries(
      names.map((name) => [name, fs.readFileSync(path.join(__dirname, 'dist', name))]),
    )
  }
  let key = ''
  if (flag === '--env') key = validate(process.env.OPENAI_API_KEY)
  else if (flag === '--setup' || flag === '--save') {
    if (flag === '--save')
      console.log(
        'This saves a plain text key in ~/.local-waypoint/openai.key. Use --setup instead on a shared computer.',
      )
    key = await promptKey()
    if (flag === '--save') store.save(key)
  } else if (flag !== '--offline') key = store.load()
  const server = createLocal(files, key)
  const port = Number(process.env.WAYPOINT_PORT || 4173)
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error('Set WAYPOINT_PORT to a port from 1 to 65535.')
  server.on('error', (e) => {
    console.error(
      e.code === 'EADDRINUSE'
        ? 'Port in use. Stop the other session or set WAYPOINT_PORT.'
        : 'Could not start the local server.',
    )
    process.exitCode = 1
  })
  server.listen(port, '127.0.0.1', () => {
    console.log('Local Waypoint → http://127.0.0.1:' + port)
    console.log(
      key
        ? 'AI enabled. Sending AI questions uses your OpenAI API credits.'
        : 'AI off. For help setting up a key, use node start.cjs --help.',
    )
    console.log('Keep this terminal open. Press Ctrl+C to stop.')
  })
}
main(process.argv.slice(2)).catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
