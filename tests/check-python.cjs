'use strict'
// The Python engine of the app gives the answers of real Python 3.15: values, text, types and messages of
// errors. The expected output is stored in python-cases.json, so this runs without Python.
//
//   --record               write the expected output again. Needs python3.15.
//   --fuzz [count] [seed]  compare random expressions with python3.15 instead.
//
// To add a check, put its Python code in a group of python-cases.json and run --record. An expression is
// shown with repr(). Code of several lines runs as a program of its own. Code under "refused" must say that
// it isn't supported here, and never give a wrong answer.
const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const { buildSync } = require('esbuild')

// The same bundle as in the app. It isn't strict there, so `this` in a method of a number is an object.
const bundle = buildSync({
  entryPoints: [path.join(__dirname, '../course/python.js')],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
  format: 'iife',
  globalName: 'WaypointPython',
}).outputFiles[0].text
const P = new Function(bundle + ';return WaypointPython')()

const file = path.join(__dirname, 'python-cases.json')
const SPLIT = '\x1f'
const steps = (codes) =>
  codes
    .map(
      (c) =>
        `try:\n    print(repr((${c})))\nexcept Exception as e:\n    print(type(e).__name__ + ': ' + str(e))\nprint('\\x1f')\n`,
    )
    .join('')
const tidy = (s) => s.replace(/ at 0x[0-9a-f]+/g, ' at 0x')

function engine(source) {
  const out = []
  try {
    P.start(source, { print: (l) => out.push(l) })
  } catch (e) {
    out.push(P.describe(e))
  }
  return tidy(out.join('\n'))
}
// Runs a list of programs, and shows errors the way the app does.
const reference = `
import sys, json, io, traceback, warnings, contextlib
warnings.simplefilter('ignore')
def run(source):
    out = io.StringIO(); tail = None
    with contextlib.redirect_stdout(out):
        try: exec(compile(source, 'm', 'exec'), {'__name__': '__main__'})
        except SyntaxError as e: tail = f'{type(e).__name__}: {e.msg} (line {e.lineno})'
        except BaseException as e:
            line = None
            for f in traceback.extract_tb(e.__traceback__):
                if f.filename == 'm': line = f.lineno
            m = str(e); tail = type(e).__name__ + (': ' + m if m else '') + (f' (line {line})' if line else '')
    s = out.getvalue()
    lines = (s[:-1] if s.endswith('\\n') else s).split('\\n') if s else []
    return '\\n'.join(lines + [tail] if tail else lines)
print(json.dumps([run(s) for s in json.load(sys.stdin)]))`
function python(sources) {
  const r = spawnSync('python3.15', ['-I', '-c', reference], {
    input: JSON.stringify(sources),
    maxBuffer: 1e9,
  })
  if (r.error || r.status) throw r.error || new Error(String(r.stderr))
  return JSON.parse(r.stdout).map(tidy)
}
const parts = (text) => text.split('\n' + SPLIT).map((s) => s.replace(/^\n/, ''))

// The output of each piece of code. Expressions of a group share one program.
function outputs(jobs, run) {
  const programs = []
  for (const { setup, codes } of jobs) {
    const short = codes.filter((c) => !c.includes('\n'))
    if (short.length) programs.push(setup + steps(short))
    for (const c of codes) if (c.includes('\n')) programs.push(setup + c)
  }
  const all = run(programs)
  let at = 0
  return jobs.map(({ setup, codes }) => {
    const short = codes.filter((c) => !c.includes('\n'))
    let shown = short.length ? parts(all[at++]) : []
    // Something stopped the program, so find out what each expression does by itself.
    if (short.length && shown.length !== short.length + 1)
      shown = run(short.map((c) => setup + steps([c]))).map((s) => parts(s)[0])
    const seen = new Map(short.map((c, i) => [c, shown[i]]))
    return codes.map((c) => (c.includes('\n') ? all[at++] : seen.get(c)))
  })
}
const mine = (sources) => sources.map(engine)
const refused = (s) =>
  /(?:NotImplementedError|ImportError|SyntaxError): .*(?:supported|available) here/.test(s)

// The same but for the last digit of a float. The C library that Python uses isn’t always right about that.
const close = (a, b) => {
  const number = /-?\d+\.\d{12,}(?:e[-+]\d+)?|-?\d\.\d+e[-+]\d+/g
  const [x, y] = [a.match(number) || [], b.match(number) || []]
  if (!x.length || a.replace(number, '') !== b.replace(number, '')) return false
  return x.every((v, i) => Math.abs(v - y[i]) <= 4.5e-16 * Math.abs(v))
}

function fuzz(count, seed) {
  const make = require('./python-fuzz.cjs')
  const codes = make(seed, count)
  const jobs = []
  for (let i = 0; i < codes.length; i += 200)
    jobs.push({ setup: make.setup, codes: codes.slice(i, i + 200) })
  const [got, want] = [outputs(jobs, mine).flat(), outputs(jobs, python).flat()]
  let bad = 0
  let skipped = 0
  let last = 0
  codes.forEach((c, i) => {
    if (got[i] === want[i]) return
    if (refused(got[i])) return skipped++
    if (close(got[i], want[i])) return last++
    bad++
    if (bad <= 40) console.error(`${c}\n  here:   ${got[i]}\n  python: ${want[i]}`)
  })
  console.log(
    `${bad ? 'FAIL' : 'PASS'} ${count - bad - skipped - last} of ${count} random expressions agree with Python, ${last} are off in the last digit, ${skipped} refused (seed ${seed})`,
  )
  return bad
}

function check() {
  const groups = JSON.parse(fs.readFileSync(file, 'utf8'))
  const jobs = groups.map((g) => ({
    setup: (g.setup || []).map((l) => l + '\n').join(''),
    codes: [...g.cases.map((c) => c[0]), ...(g.refused || [])],
  }))
  if (process.argv.includes('--record')) {
    const want = outputs(
      jobs.map((j, i) => ({ ...j, codes: groups[i].cases.map((c) => c[0]) })),
      python,
    )
    groups.forEach((g, i) => g.cases.forEach((c, k) => (c[1] = want[i][k])))
    const text = groups.map((g) => {
      const list = (name, a) =>
        `  ${JSON.stringify(name)}: [\n${a.map((x) => '    ' + JSON.stringify(x)).join(',\n')}\n  ]`
      return (
        '{\n' +
        [
          `  "name": ${JSON.stringify(g.name)}`,
          g.setup && list('setup', g.setup),
          list('cases', g.cases),
          g.refused && list('refused', g.refused),
        ]
          .filter(Boolean)
          .join(',\n') +
        '\n}'
      )
    })
    fs.writeFileSync(file, '[\n' + text.join(',\n') + '\n]\n')
  }
  const got = outputs(jobs, mine)
  let bad = 0
  let total = 0
  groups.forEach((g, i) => {
    let wrong = 0
    got[i].forEach((out, k) => {
      const c = g.cases[k]
      total++
      if (c ? out === c[1] : refused(out)) return
      wrong++
      console.error(
        `[${g.name}] ${jobs[i].codes[k]}\n  here:   ${out}\n  python: ${c ? c[1] : 'should be refused with a clear message'}`,
      )
    })
    bad += wrong
    console.log(`${wrong ? 'FAIL' : 'PASS'} ${g.name}: ${got[i].length - wrong} of ${got[i].length}`)
  })
  console.log(
    `${bad ? 'FAIL' : 'PASS'} Python engine: ${total - bad} of ${total} behaviors match Python 3.15`,
  )
  return bad
}

const at = process.argv.indexOf('--fuzz')
const failed =
  at < 0 ? check() : fuzz(+(process.argv[at + 1] || 5000), +(process.argv[at + 2] || Date.now() % 100000))
process.exitCode = failed ? 1 : 0
