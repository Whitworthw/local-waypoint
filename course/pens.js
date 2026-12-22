// Starting points for the playground. Each one runs as it is and invites a change.
export const templates = [
  {
    id: 'blank',
    name: 'Blank page',
    about: 'HTML, CSS and JavaScript',
    kind: 'web',
    html: '<h1>Hello</h1>\n<button id="go">Click me</button>\n<p id="out"></p>',
    css: 'body {\n  font-family: system-ui;\n  padding: 24px;\n}\n',
    js: "const out = document.querySelector('#out')\nlet clicks = 0\n\ndocument.querySelector('#go').addEventListener('click', () => {\n  clicks++\n  out.textContent = `Clicked ${clicks} times`\n})\n",
  },
  {
    id: 'react',
    name: 'React component',
    about: 'A small list with state',
    kind: 'react',
    html: '',
    css: 'form { display: flex; gap: 8px; }\ninput, button { font: inherit; padding: 8px 12px; }\nli { padding: 6px 0; cursor: pointer; }\n.done { text-decoration: line-through; opacity: 0.55; }\n',
    js: `function App() {
  const [items, setItems] = useState([
    { id: 1, text: 'Open the playground', done: true },
    { id: 2, text: 'Change something', done: false },
  ])
  const [text, setText] = useState('')

  function add(event) {
    event.preventDefault()
    if (!text.trim()) return
    setItems([...items, { id: Date.now(), text, done: false }])
    setText('')
  }
  const toggle = (id) =>
    setItems(items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)))

  return (
    <>
      <h1>{items.filter((i) => !i.done).length} left</h1>
      <form onSubmit={add}>
        <input aria-label="New item" value={text} onChange={(e) => setText(e.target.value)} />
        <button>Add</button>
      </form>
      <ul>
        {items.map((i) => (
          <li key={i.id} className={i.done ? 'done' : ''} onClick={() => toggle(i.id)}>
            {i.text}
          </li>
        ))}
      </ul>
    </>
  )
}
`,
  },
  {
    id: 'ts',
    name: 'TypeScript scratchpad',
    about: 'Logic with a console',
    kind: 'ts',
    html: '',
    css: '',
    js: `type Order = { id: number; customer: string; total: number }

const orders: Order[] = [
  { id: 1, customer: 'Ada', total: 40 },
  { id: 2, customer: 'Bram', total: 15 },
  { id: 3, customer: 'Ada', total: 60 },
]

function totals(list: Order[]): Record<string, number> {
  return list.reduce<Record<string, number>>((sum, o) => {
    sum[o.customer] = (sum[o.customer] ?? 0) + o.total
    return sum
  }, {})
}

console.log(totals(orders))
`,
  },
  {
    id: 'layout',
    name: 'Responsive cards',
    about: 'CSS Grid that wraps by itself',
    kind: 'web',
    html: '<main class="grid">\n  <article><h2>One</h2><p>Resize the preview.</p></article>\n  <article><h2>Two</h2><p>No media queries here.</p></article>\n  <article><h2>Three</h2><p>Change the 14rem.</p></article>\n  <article><h2>Four</h2><p>Try a bigger gap.</p></article>\n</main>',
    css: 'body {\n  background: #14151f;\n  color: #f1f1fa;\n}\n.grid {\n  display: grid;\n  gap: 16px;\n  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));\n}\narticle {\n  padding: 20px;\n  border-radius: 16px;\n  background: #262835;\n  transition: transform 0.3s;\n}\narticle:hover {\n  transform: translateY(-4px);\n}\nh2 { margin: 0 0 6px; }\np { margin: 0; color: #aaadbf; }\n',
    js: '',
  },
  {
    id: 'canvas',
    name: 'Canvas animation',
    about: 'Dots that follow you',
    kind: 'web',
    html: '<canvas id="stage"></canvas>',
    css: 'body { margin: 0; overflow: hidden; background: #10111a; }\ncanvas { display: block; width: 100vw; height: 100vh; touch-action: none; }\n',
    js: `const canvas = document.querySelector('#stage')
const ctx = canvas.getContext('2d')
const mouse = { x: innerWidth / 2, y: innerHeight / 2 }
const dots = Array.from({ length: 60 }, (_, i) => ({ x: 0, y: 0, pull: 1.5 + i * 0.12 }))

function resize() {
  canvas.width = innerWidth
  canvas.height = innerHeight
}
addEventListener('resize', resize)
addEventListener('pointermove', (e) => Object.assign(mouse, { x: e.clientX, y: e.clientY }))
resize()

let last = performance.now()
function frame(now) {
  const seconds = Math.min(0.05, (now - last) / 1000)
  last = now
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  dots.forEach((d, i) => {
    d.x += (mouse.x - d.x) * Math.min(1, seconds * d.pull)
    d.y += (mouse.y - d.y) * Math.min(1, seconds * d.pull)
    ctx.fillStyle = \`hsl(\${250 + i * 2} 90% 75%)\`
    ctx.beginPath()
    ctx.arc(d.x + Math.sin(now / 600 + i) * i, d.y + Math.cos(now / 600 + i) * i, 5, 0, 7)
    ctx.fill()
  })
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
`,
  },
  {
    id: 'form',
    name: 'Form with checks',
    about: 'Labels, errors and a status',
    kind: 'web',
    html: '<form id="signup" novalidate>\n  <label for="email">Email</label>\n  <input id="email" type="email" aria-describedby="error">\n  <p id="error"></p>\n  <button>Sign up</button>\n  <p role="status" id="status"></p>\n</form>',
    css: 'form { display: grid; gap: 8px; max-width: 320px; }\ninput, button { font: inherit; padding: 10px 12px; border-radius: 8px; border: 1px solid #888; }\ninput[aria-invalid="true"] { border-color: #c22; }\n#error { color: #c22; margin: 0; min-height: 1.5em; }\nbutton { background: #5b3fc4; color: white; border: 0; }\n',
    js: "const form = document.querySelector('#signup')\nconst email = document.querySelector('#email')\n\nform.addEventListener('submit', (event) => {\n  event.preventDefault()\n  const ok = email.value.includes('@')\n  email.setAttribute('aria-invalid', String(!ok))\n  document.querySelector('#error').textContent = ok ? '' : 'Enter an email address with an @'\n  document.querySelector('#status').textContent = ok ? 'Thanks! Check your inbox.' : ''\n  if (!ok) email.focus()\n})\n",
  },
]
// Small prompts for a blank mind.
export const ideas = [
  ['Build a button that counts down from 10 and then celebrates.', 'blank'],
  ['Make a theme switch with CSS variables.', 'blank'],
  ['Write groupBy(list, key) and log the result.', 'ts'],
  ['Show a search box that filters a list as you type.', 'react'],
  ['Make a card that flips when you press it.', 'layout'],
  ['Draw a clock with moving hands on a canvas.', 'canvas'],
  ['Write a function that turns seconds into 1h 04m 09s.', 'ts'],
  ['Build a tip calculator with two inputs.', 'react'],
  ['Make a progress bar that fills when you scroll.', 'layout'],
  ['Build a tic-tac-toe board that knows who won.', 'react'],
  ['Copy the layout of an app you like, in one screen.', 'layout'],
  ['Write debounce from memory, then test it with a button.', 'blank'],
]
