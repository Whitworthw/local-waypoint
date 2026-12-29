'use strict'
// Optional: drive browsers that Playwright can't install everywhere, through the WebDriver protocol.
// - webkitgtk is a relative of Safari, on Linux only. It isn't Safari on an iPhone. It needs
//   WebKitWebDriver, MiniBrowser and a display.
// - firefox is the released Firefox. It needs geckodriver and Firefox.
// See docs/development.md.
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const http = require('node:http')
const net = require('node:net')
const { pathToFileURL } = require('node:url')
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
const element = 'element-6066-11e4-a52e-4f735466cecf'
const miniBrowser =
  process.env.MINIBROWSER ||
  ['x86_64', 'aarch64']
    .flatMap((cpu) => ['4.1', '6.0'].map((v) => `/usr/lib/${cpu}-linux-gnu/webkit2gtk-${v}/MiniBrowser`))
    .find((file) => fs.existsSync(file))

// WebDriver can't tell about script errors. This writes them down in the page, from the first
// script on. `target` is the address of a running copy of the app or a path to the offline file.
const key = 'webdriver-errors'
const recorder = `<script>{
const seen=(text)=>{const all=JSON.parse(sessionStorage.getItem('${key}')||'[]');all.push(location.hash+' '+text);sessionStorage.setItem('${key}',JSON.stringify(all))}
addEventListener('error',(e)=>seen(e.message+' '+e.lineno+':'+e.colno))
addEventListener('unhandledrejection',(e)=>seen('rejected: '+(e.reason?.message||e.reason)))
document.addEventListener('securitypolicyviolation',(e)=>seen('policy: '+e.violatedDirective+' '+e.blockedURI))
const {error}=console;console.error=(...all)=>{seen('console: '+all.join(' '));error(...all)}
}</script>`
const watched = (html) => html.replace('<head>', () => '<head>' + recorder)
async function watch(target) {
  if (!/^http/.test(target)) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-watched-'))
    const file = path.join(dir, 'Local Waypoint.html')
    fs.writeFileSync(file, watched(fs.readFileSync(target, 'utf8')))
    return { url: pathToFileURL(file).href, close: () => fs.rmSync(dir, { recursive: true, force: true }) }
  }
  const server = http.createServer(async (req, res) => {
    try {
      const r = await fetch(new URL(req.url, target))
      const type = r.headers.get('content-type') || ''
      const body = Buffer.from(await r.arrayBuffer())
      const policy = r.headers.get('content-security-policy')
      res.writeHead(r.status, {
        'content-type': type,
        ...(policy && { 'content-security-policy': policy }),
      })
      res.end(type.includes('html') ? watched(body.toString()) : body)
    } catch (e) {
      res.writeHead(502).end(String(e))
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    url: 'http://127.0.0.1:' + server.address().port + '/',
    close: () => (server.close(), server.closeAllConnections()),
  }
}

async function freePort() {
  const server = net.createServer().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address()
  server.close()
  await once(server, 'close')
  return port
}

// How to start each driver and what to ask it for.
const engines = {
  webkitgtk(dir) {
    // Its address bar would keep the window wider than a phone.
    fs.mkdirSync(path.join(dir, 'gtk-3.0'))
    fs.writeFileSync(
      path.join(dir, 'gtk-3.0/gtk.css'),
      '* { min-width: 0; min-height: 0; padding: 0; margin: 0; border: 0; font-size: 1px; -gtk-icon-source: none; }',
    )
    return {
      driver: 'WebKitWebDriver',
      env: {
        XDG_CONFIG_HOME: dir,
        // Root has no sandbox of its own, as in most containers.
        ...(process.getuid?.() === 0 && { WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1' }),
      },
      capabilities: { 'webkitgtk:browserOptions': { binary: miniBrowser, args: ['--automation'] } },
    }
  },
  firefox: () => ({
    driver: process.env.GECKODRIVER || 'geckodriver',
    env: {},
    capabilities: {
      'moz:firefoxOptions': {
        ...(process.env.FIREFOX && { binary: process.env.FIREFOX }),
        args: ['-headless'],
      },
    },
  }),
}

// Every launch starts with empty storage. Pages may keep it for as long as the browser is open.
async function launch({ width = 1280, height = 860, engine = 'webkitgtk' } = {}) {
  const port = await freePort()
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-webdriver-'))
  const start = engines[engine](dir)
  const driver = spawn(start.driver, ['--port=' + port], {
    stdio: 'ignore',
    env: { ...process.env, ...start.env },
  })
  let failed
  driver.on('error', (e) => (failed = e))
  const send = async (method, path, body) => {
    const r = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: body && { 'content-type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(60000),
    })
    const { value } = await r.json()
    if (value?.error) throw Error(value.error + ': ' + value.message)
    return value
  }
  for (let i = 0; ; i++) {
    if (failed) throw failed
    try {
      await send('GET', '/status')
      break
    } catch (e) {
      if (i > 50) throw e
      await sleep(100)
    }
  }
  let session
  try {
    session = await send('POST', '/session', {
      capabilities: {
        alwaysMatch: { ...start.capabilities, unhandledPromptBehavior: 'accept' },
      },
    })
  } catch (e) {
    driver.kill()
    fs.rmSync(dir, { recursive: true, force: true })
    throw e
  }
  const at = '/session/' + session.sessionId
  const post = (path, body = {}) => send('POST', at + path, body)
  const page = {
    capabilities: session.capabilities,
    // Everything that went wrong in pages from watch(), in any page load since the start.
    errors: () => page.eval((key) => JSON.parse(sessionStorage.getItem(key) || '[]'), key),
    goto: (url) => post('/url', { url }),
    reload: () => post('/refresh'),
    // Runs a function in the page and waits for its promise.
    eval: (f, ...args) => post('/execute/sync', { script: `return (${f}).apply(null, arguments)`, args }),
    async until(f, ...args) {
      const end = Date.now() + page.timeout
      for (;;) {
        const value = await page.eval(f, ...args).catch((e) => {
          if (Date.now() > end) throw e
        })
        if (value) return value
        if (Date.now() > end) throw Error('Waited too long for ' + f + ' ' + JSON.stringify(args))
        await sleep(60)
      }
    },
    timeout: 10000,
    // The first visible element for a selector, with this text in it if given.
    find: (selector, text = '') =>
      page.until(
        (selector, text) =>
          [...document.querySelectorAll(selector)].find(
            (e) => e.getClientRects().length && (e.innerText || e.ariaLabel || '').includes(text),
          ),
        selector,
        text,
      ),
    async click(selector, text) {
      const e = await page.find(selector, text)
      await page.eval((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }), e)
      await post(`/element/${e[element]}/click`)
    },
    text: async (selector = 'body') => page.eval((e) => e.innerText, await page.find(selector)),
    // Real key presses, one after the other.
    async type(selector, text) {
      const e = await page.find(selector)
      await post(`/element/${e[element]}/value`, { text })
    },
    // Replaces what is in a field or a code editor at once, like pasting.
    async fill(selector, text) {
      const e = await page.find(selector)
      await page.eval(
        (e, text) => {
          e.focus()
          if (e.isContentEditable) getSelection().selectAllChildren(e)
          else e.select()
          document.execCommand('insertText', false, text)
        },
        e,
        text,
      )
    },
    // The size of the page itself, without the bars of the window.
    async resize(width, height) {
      for (let i = 0, w = width, h = height; i < 3; i++) {
        await post('/window/rect', { width: w, height: h })
        await sleep(200)
        const [iw, ih] = await page.eval(() => [innerWidth, innerHeight])
        if (iw === width && ih === height) return
        w += width - iw
        h += height - ih
      }
    },
    async screenshot(file) {
      fs.writeFileSync(file, Buffer.from(await send('GET', at + '/screenshot'), 'base64'))
    },
    async close() {
      await send('DELETE', at).catch(() => {})
      driver.kill()
      await once(driver, 'exit')
      fs.rmSync(dir, { recursive: true, force: true })
    },
  }
  await page.resize(width, height)
  return page
}
module.exports = { launch, sleep, watch }
