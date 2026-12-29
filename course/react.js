// The editor supplies React, hooks, #root and a JSX compiler. Each lab can run
// on its own, including later project milestones and every reference answer.
const lab = (lesson) => ({ mode: 'react', ...lesson })
const reactDocs = (path) => 'https://react.dev/learn/' + path

// A preview frame can suppress focus without a user gesture and prevent native
// navigation. Observe the request and dispatch submit without navigating.
function checkSubmit(text, assertion) {
  return `(async () => {
    await type(q("input"), ${JSON.stringify(text)})
    const event = new Event("submit", { bubbles: true, cancelable: true })
    q("form").dispatchEvent(event)
    await wait(24)
    return event.defaultPrevented && (${assertion})
  })()`
}
function checkFocus(text) {
  return `(async () => {
    const input = q("input")
    const focus = input.focus
    let requested = false
    input.focus = function (...args) {
      requested = true
      return focus.apply(this, args)
    }
    try {
      await type(input, ${JSON.stringify(text)})
      await click(q("button"))
      return requested && input.value === ""
    } finally {
      input.focus = focus
    }
  })()`
}

const react = {
  id: 'react',
  title: 'React',
  summary: 'Turn data into a screen, respond to input and keep the UI in sync.',
  milestone: 'Build an interactive review queue',
  lessons: [
    lab({
      id: 'react-jsx',
      title: 'Render a value with JSX',
      minutes: 4,
      why: 'A badge says “3 left.” If one review closes, where should the new number come from?',
      steps: [
        'A component is a function that returns a picture of the UI. React calls it and updates the page to match.',
        'JSX lets you write markup inside JavaScript. Use `{ }` to put a JavaScript expression inside that markup.',
        'Wrap siblings in one element or a fragment, `<>…</>`. Close every tag. Write `className` for a CSS class.',
      ],
      example: `const seats = 6
const taken = 2
function App() {
  return <p>{seats - taken} spots left</p>
}
// 4 spots left`,
      task: 'Under the heading, add a paragraph that says “3 left”. Calculate it from total and done.',
      starter: `const total = 5
const done = 2

function App() {
  return <main>
    <h1>Reviews</h1>
  </main>
}`,
      hint: 'Write <p>{expression} left</p>. Which two numbers do you subtract?',
      solution: `const total = 5
const done = 2

function App() {
  return <main>
    <h1>Reviews</h1>
    <p>{total - done} left</p>
  </main>
}`,
      tests: [
        ['Keep the Reviews heading', `q("main h1")?.textContent.trim() === "Reviews"`],
        ['Show 3 left in a paragraph', `q("main p")?.textContent.trim() === "3 left"`],
        [
          'Calculate the number instead of typing it',
          `!!q("main p") && !/\\b3\\b/.test(App.toString().replace(/\\/\\/.*|\\/\\*[^]*?\\*\\//g, ""))`,
        ],
      ],
      takeaway:
        'Change done to 4 and watch the preview. When the number comes from the data, the label stays accurate.',
      docs: reactDocs('javascript-in-jsx-with-curly-braces'),
    }),
    lab({
      id: 'react-props',
      title: 'Reuse a component with props',
      minutes: 5,
      why: 'Two project cards share one layout. When the typography changes, you should only need to edit one card.',
      steps: [
        'Capitalize component names. React treats `<Badge />` as your function and `<section>` as a browser element.',
        'Attributes you pass to a component become one object called props. Read `props.label` or pull out the field with `{ label }` in the function signature.',
        'Pass text in quotes and numbers inside braces. Treat props as read-only inputs.',
      ],
      example: `function Badge({ label, count }) {
  return <span>{label} · {count}</span>
}
function App() {
  return <Badge label="Drafts" count={2} />
}`,
      task: 'Finish Card. Put its title in an h2 and its owner in a paragraph inside the article.',
      starter: `function Card({ title, owner }) {
  return <article></article>
}
function App() {
  return <>
    <Card title="Search" owner="Kai" />
    <Card title="Billing" owner="Jo" />
  </>
}`,
      hint: 'Inside the article use <h2>{title}</h2>. Use the same pattern for owner.',
      solution: `function Card({ title, owner }) {
  return <article>
    <h2>{title}</h2>
    <p>{owner}</p>
  </article>
}
function App() {
  return <>
    <Card title="Search" owner="Kai" />
    <Card title="Billing" owner="Jo" />
  </>
}`,
      tests: [
        [
          'Render Search and Billing in separate cards',
          `qa("article h2").map(el => el.textContent.trim()).join("|") === "Search|Billing"`,
        ],
        [
          'Match each owner to the right title',
          `qa("article p").map(el => el.textContent.trim()).join("|") === "Kai|Jo"`,
        ],
        [
          'Each article holds one title and one owner',
          `qa("article").length === 2 && qa("article").every(a => a.querySelectorAll("h2").length === 1 && a.querySelectorAll("p").length === 1)`,
        ],
      ],
      takeaway: 'A component owns the layout. Its caller supplies the content.',
      docs: reactDocs('passing-props-to-a-component'),
    }),
    lab({
      id: 'react-keys',
      title: 'Keep identity when rows move',
      minutes: 6,
      why: 'You check “Search” and reverse the list. If “Billing” becomes checked, React has kept the checkbox in the old position.',
      steps: [
        '`map` turns each item into an element. React uses a key on that element to recognize it among its siblings.',
        'A stable ID follows the item when it moves. An array index follows its position. The browser stores the checked state of these uncontrolled inputs on each input node.',
        'Try the starter. Check Search, then reverse. Change the key and try again.',
      ],
      example: `const links = [{ id: 20, name: "Home" }]
const items = links.map(link =>
  <li key={link.id}>{link.name}</li>
)`,
      task: 'Fix the key so a checked box stays with the same project in either order.',
      starter: keyList('index'),
      hint: 'Use key={item.id} on the outermost element returned by map. Drop the unused index.',
      solution: keyList('item.id'),
      tests: [
        [
          'Start with Search first and Billing second',
          `qa("label").map(el => el.textContent.trim()).join("|") === "Search|Billing"`,
        ],
        [
          'After reversing, the checked row is still Search',
          `(await click(q("input")), await click(q("button")), qa("label")[1].textContent.trim() === "Search" && qa("input")[1].checked && !q("input").checked)`,
        ],
        [
          'Reversing again keeps the same selection',
          `(await click(q("button")), q("input").checked && !qa("input")[1].checked)`,
        ],
      ],
      takeaway: 'Stable keys preserve each row’s identity, including its input state.',
      docs: reactDocs('rendering-lists'),
    }),
    lab({
      id: 'react-toggle',
      title: 'Remember a click with state',
      minutes: 6,
      why: 'A bookmark needs to remember whether it is selected. A regular variable inside App gets recreated on every render.',
      steps: [
        '`useState(false)` returns the current value and a function that asks React to render with a new value. Call hooks at the top level of a component.',
        'Hand `onClick` a function. React calls it later, when the user clicks. Calling the setter during render can start a loop.',
        'Keep the button name stable. Set `aria-pressed` and the visible message from the same boolean.',
      ],
      example: `const [open, setOpen] = useState(false)
function toggle() {
  setOpen(wasOpen => !wasOpen)
}
return <button onClick={toggle}>
  {open ? "Close" : "Open"}
</button>`,
      task: 'Make Bookmark toggle. Start unpressed with a “Not saved” paragraph. After one click show “Saved” and set aria-pressed to true.',
      starter: `function App() {
  return <>
    <button>Bookmark</button>
    <p>Not saved</p>
  </>
}`,
      hint: 'const [saved, setSaved] = useState(false). Pass aria-pressed={saved} and onClick={() => setSaved(s => !s)} to the button.',
      solution: `function App() {
  const [saved, setSaved] = useState(false)
  return <>
    <button aria-pressed={saved}
      onClick={() => setSaved(s => !s)}>
      Bookmark
    </button>
    <p>{saved ? "Saved" : "Not saved"}</p>
  </>
}`,
      tests: [
        [
          'Start unpressed and show Not saved',
          `q('button[aria-pressed="false"]')?.textContent.trim() === "Bookmark" && q("p").textContent.trim() === "Not saved"`,
        ],
        [
          'One click saves the bookmark',
          `(await click(q("button")), q('button[aria-pressed="true"]')?.textContent.trim() === "Bookmark" && q("p").textContent.trim() === "Saved")`,
        ],
        [
          'Another click removes the bookmark',
          `(await click(q("button")), !!q('button[aria-pressed="false"]') && q("p").textContent.trim() === "Not saved")`,
        ],
      ],
      takeaway: 'Click → update state → render the next UI. A state value stays fixed during one render.',
      docs: reactDocs('state-a-components-memory'),
    }),
    lab({
      id: 'react-search',
      title: 'Connect typing to results',
      minutes: 7,
      why: 'A search field and a result count can disagree if you save both separately. Save the text and calculate the count.',
      steps: [
        'With a controlled input, React supplies `value`. `onChange` copies the latest text from `event.target.value` into state.',
        'For matching, trim outside spaces and lowercase both sides. Let the input show exactly what the user typed.',
        'Compute a filtered list while rendering. An empty string matches every title with `includes("")`.',
      ],
      example: `const [term, setTerm] = useState("")
const key = term.trim().toLowerCase()
const hits = names.filter(name =>
  name.toLowerCase().includes(key)
)
return <label>Find
  <input value={term}
    onChange={e => setTerm(e.target.value)} />
  {hits.length} results
</label>`,
      task: 'Wire up Find and filter the list by any part of a name. Ignore case and outside spaces. Keep the original names on screen.',
      starter: `const names = ["Cart", "Card", "Inbox"]
function App() {
  const visible = names
  return <>
    <label>Find <input /></label>
    <ul>{visible.map(name =>
      <li key={name}>{name}</li>
    )}</ul>
  </>
}`,
      hint: 'const [text, setText] = useState(""). Filter with name.toLowerCase().includes(text.trim().toLowerCase()).',
      solution: `const names = ["Cart", "Card", "Inbox"]
function App() {
  const [text, setText] = useState("")
  const key = text.trim().toLowerCase()
  const visible = names.filter(name =>
    name.toLowerCase().includes(key)
  )
  return <>
    <label>Find <input value={text}
      onChange={e => setText(e.target.value)} />
    </label>
    <ul>{visible.map(name =>
      <li key={name}>{name}</li>
    )}</ul>
  </>
}`,
      tests: [
        ['Start with three names', `qa("li").length === 3 && !!q("input").labels?.length`],
        [
          'Typing “ AR ” matches Cart and Card',
          `(await type(q("input"), " AR "), q("input").value === " AR " && qa("li").map(el => el.textContent.trim()).join("|") === "Cart|Card")`,
        ],
        ['An unknown term yields zero matches', `(await type(q("input"), "zz"), qa("li").length === 0)`],
        ['Clearing the field restores the list', `(await type(q("input"), ""), qa("li").length === 3)`],
      ],
      takeaway: 'If the screen can work something out from props and state, calculate it on render.',
      docs: 'https://react.dev/reference/react-dom/components/input',
    }),
    lab({
      id: 'react-submit',
      title: 'Add an item with a form',
      minutes: 7,
      why: 'A user types a note and presses Enter. A real form lets the keyboard and the Add button use the same path.',
      steps: [
        'Listen to `onSubmit` on the form. `event.preventDefault()` keeps the current page open.',
        'Trim the text first. An early return skips blank submissions.',
        'Copy the old list with `...items` and add the new entry. Clear the field only after saving.',
      ],
      example: `function save(event) {
  event.preventDefault()
  const name = draft.trim()
  if (!name) return
  setNames(old => [...old, name])
  setDraft("")
}`,
      task: 'Finish add. Append each nonblank note, clear the field after adding, and keep earlier notes. Build a new array each time. IDs are provided.',
      starter: noteForm('    // Save the note here'),
      hint: 'After checking text.trim(), create const item = { id: next.current++, name: text.trim() }. Then setNotes(old => [...old, item]) and setText("").',
      solution: noteForm(`    const name = text.trim()
    if (!name) return
    const item = { id: next.current++, name }
    setNotes(old => [...old, item])
    setText("")`),
      tests: [
        ['Skip an all-space note', checkSubmit('  ', 'qa("li").length === 0')],
        [
          'Trim the first note and clear the field',
          checkSubmit(
            '  Check focus ',
            'q("li")?.textContent === "Check focus" && q("input").value === ""',
          ),
        ],
        [
          'Copy the list instead of changing it',
          // A local copy may use the same name, so only flag names that were not declared here.
          `(src => ![...src.matchAll(/\\b(notes|old|prev)\\.(?:push|unshift|splice)\\(/g)].some(m => !new RegExp("(?:const|let|var)\\\\s+" + m[1] + "\\\\s*=").test(src)))(App.toString())`,
        ],
        [
          'Keep both notes in order',
          checkSubmit(
            'Fix icon',
            'qa("li").map(el => el.textContent).join("|") === "Check focus|Fix icon"',
          ),
        ],
      ],
      takeaway: 'Keep user actions inside handlers. When a list changes, give React a new array.',
      docs: reactDocs('updating-arrays-in-state'),
    }),
    lab({
      id: 'react-lift',
      title: 'Coordinate two panels',
      minutes: 7,
      why: 'Two FAQ panels each track an open flag. The design asks for just one open panel at a time. Who owns that decision?',
      steps: [
        'Move a single ID into their nearest shared parent. `null` means all panels are closed.',
        'Each child gets an open flag and an event callback. Only the parent changes the selected ID.',
        'Clicking the current panel again clears that ID. Opening a different panel replaces it.',
      ],
      example: `const [selected, setSelected] = useState(null)
function choose(id) {
  setSelected(old => old === id ? null : id)
}
return <Tab active={selected === "a"}
  onSelect={() => choose("a")} />`,
      task: 'Finish App so both panels start closed. Opening one closes the other. Clicking an open panel closes it.',
      starter: panels(`  const id = null
  function toggle(name) {}`),
      hint: 'Use const [id, setId] = useState(null). Inside toggle, setId(id === name ? null : name).',
      solution: panels(`  const [id, setId] = useState(null)
  function toggle(name) {
    setId(old => old === name ? null : name)
  }`),
      tests: [
        ['Both panels begin closed', `qa('button[aria-expanded="false"]').length === 2 && !q("p")`],
        [
          'Open Cost',
          `(await click(q("button")), q("p")?.textContent === "Free" && q("button").getAttribute("aria-expanded") === "true")`,
        ],
        [
          'Open Time and close Cost',
          `(await click(qa("button")[1]), qa("p").length === 1 && q("p").textContent === "One hour" && q("button").getAttribute("aria-expanded") === "false")`,
        ],
        ['Close Time', `(await click(qa("button")[1]), !q("p"))`],
      ],
      takeaway: 'A single selected ID makes the impossible state of two open panels disappear.',
      docs: reactDocs('sharing-state-between-components'),
    }),
    lab({
      id: 'react-focus',
      title: 'Send focus back to search',
      minutes: 5,
      why: 'After clearing a query, a keyboard user should be able to type immediately without tabbing back.',
      steps: [
        '`useRef(null)` creates a stable holder. Pass it to the input as `ref`. After the element mounts, React puts the DOM node in `.current`.',
        'Keep text in state because the screen needs it. Changing a ref alone does not trigger a render.',
        'Call `.focus()` in the click handler, while the input is still on screen.',
      ],
      example: `const field = useRef(null)
return <>
  <input ref={field} />
  <button onClick={() => field.current?.focus()}>
    Jump to input
  </button>
</>`,
      task: 'Connect the input to a ref. Make Clear erase the text and put the cursor back into the input.',
      starter: focusForm('  function clear() {}', ''),
      hint: 'Declare const field = useRef(null). Add ref={field} to input. Call setText("") and field.current.focus() inside clear.',
      solution: focusForm(
        `  const field = useRef(null)
  function clear() {
    setText("")
    field.current.focus()
  }`,
        ' ref={field}',
      ),
      tests: [
        ['Clear erases the current query', `(await click(q("button")), q("input").value === "")`],
        ['Clear asks the browser to focus the input', checkFocus('Filters')],
        ['Clear works again after typing', checkFocus('Grid')],
      ],
      takeaway:
        'Use a ref for a DOM action or a value that should survive renders without repainting the UI.',
      docs: reactDocs('manipulating-the-dom-with-refs'),
    }),
    lab({
      id: 'react-cleanup',
      title: 'Clean up a subscription',
      minutes: 8,
      why: 'A shortcut still fires after its panel disappears. The browser kept the old listener alive.',
      steps: [
        'An effect connects a mounted component to something outside React, such as a browser event. This demo uses a custom event named `review`.',
        'Return a cleanup function that removes the same listener. React runs cleanup before reconnecting and when the component leaves the screen.',
        'The callback here is a stable state setter. List it as a dependency. In development, Strict Mode may run setup, cleanup and setup again to reveal leaks.',
      ],
      example: `useEffect(() => {
  function resize() { report(window.innerWidth) }
  window.addEventListener("resize", resize)
  return () => window.removeEventListener("resize", resize)
}, [report])`,
      task: 'Subscribe in Listener. Count one review per event while listening, none while paused. Resume without duplicate counts.',
      starter: subscription(`    // Listen for "review" here`),
      hint: 'Add window.addEventListener("review", track). Return () => window.removeEventListener("review", track).',
      solution: subscription(`    window.addEventListener("review", track)
    return () => window.removeEventListener("review", track)`),
      tests: [
        [
          'Count an event while listening',
          `(await wait(20), await click(q("button")), q("output").textContent === "1")`,
        ],
        [
          'Pausing removes the listener',
          `(await click(qa("button")[1]), await wait(20), await click(q("button")), q("output").textContent === "1")`,
        ],
        [
          'Resuming adds exactly one listener',
          `(await click(qa("button")[1]), await wait(20), await click(q("button")), q("output").textContent === "2")`,
        ],
      ],
      takeaway: 'Pair setup with teardown. If you subscribe, unsubscribe. If you start a timer, clear it.',
      docs: reactDocs('synchronizing-with-effects'),
    }),
    lab({
      id: 'react-queue',
      title: 'Build a review queue',
      minutes: 10,
      why: 'A reviewer needs to mark one item done, undo it, and trust the count above the list.',
      steps: [
        'Store a list of objects. On click, pass the row ID to the update function.',
        'Use `map` to return a new array. Copy the matching object with `...item`, flip its flag, and return every other item unchanged.',
        'Calculate how many remain with `filter`. Wire each toggle’s visible state and `aria-pressed` to its flag.',
      ],
      example: `setUsers(old => old.map(user =>
  user.id === id
    ? { ...user, active: !user.active }
    : user
))
const total = users.filter(u => u.active).length`,
      task: 'Show “2 left” in output. Add one toggle button per row with the item name and aria-pressed. Let each click update just that row and the count.',
      starter: queue(`  function toggle(id) {}
  return <main>
    <output />
    <ul></ul>
  </main>`),
      hint: 'Start with const left = rows.filter(row => !row.done).length. In rows.map, pass onClick={() => toggle(row.id)} and aria-pressed={row.done} to each button.',
      solution: queue(`  function toggle(id) {
    setRows(old => old.map(row =>
      row.id === id ? { ...row, done: !row.done } : row
    ))
  }
  const left = rows.filter(row => !row.done).length
  return <main>
    <output>{left} left</output>
    <ul>{rows.map(row =>
      <li key={row.id}>
        <button aria-pressed={row.done}
          onClick={() => toggle(row.id)}>
          {row.name} <span aria-hidden="true">{row.done ? "✓" : ""}</span>
        </button>
      </li>
    )}</ul>
  </main>`),
      tests: [
        [
          'Show both names and 2 left',
          `qa('li button[aria-pressed="false"]').length === 2 && q("button").textContent.includes("Icons") && qa("button")[1].textContent.includes("Forms") && q("output").textContent.trim() === "2 left"`,
        ],
        [
          'Complete just Forms',
          `(await click(qa("button")[1]), q("output").textContent.trim() === "1 left" && q("button").getAttribute("aria-pressed") === "false" && qa("button")[1].getAttribute("aria-pressed") === "true")`,
        ],
        [
          'Complete Icons too',
          `(await click(q("button")), q("output").textContent.trim() === "0 left" && qa('button[aria-pressed="true"]').length === 2)`,
        ],
        [
          'Reopen only Forms',
          `(await click(qa("button")[1]), q("output").textContent.trim() === "1 left" && q("button").getAttribute("aria-pressed") === "true" && qa("button")[1].getAttribute("aria-pressed") === "false")`,
        ],
      ],
      takeaway:
        'Explain the whole loop aloud. An ID goes up, state changes, updated props go down, and the count follows.',
      docs: reactDocs('thinking-in-react'),
    }),
  ],
}

function keyList(key) {
  const params = key === 'index' ? '(item, index)' : 'item'
  return `const items = [
  { id: "a", name: "Search" },
  { id: "b", name: "Billing" }
]
function App() {
  const [rows, setRows] = useState(items)
  return <>
    <button onClick={() => setRows([...rows].reverse())}>
      Reverse
    </button>
    {rows.map(${params} =>
      <div key={${key}}>
        <label><input type="checkbox" />{item.name}</label>
      </div>
    )}
  </>
}`
}

function noteForm(add) {
  return `function App() {
  const [text, setText] = useState("")
  const [notes, setNotes] = useState([])
  const next = useRef(1) // gives each note a unique ID
  function add(event) {
    event.preventDefault()
${add}
  }
  return <>
    <form onSubmit={add}>
      <label>Note <input value={text}
        onChange={e => setText(e.target.value)} />
      </label>
      <button type="submit">Add</button>
    </form>
    <ul>{notes.map(note =>
      <li key={note.id}>{note.name}</li>
    )}</ul>
  </>
}`
}

function panels(logic) {
  return `function Panel({ title, open, onToggle, children }) {
  return <section>
    <button aria-expanded={open} onClick={onToggle}>
      {title}
    </button>
    {open && <p>{children}</p>}
  </section>
}
function App() {
${logic}
  return <>
    <Panel title="Cost" open={id === "cost"}
      onToggle={() => toggle("cost")}>Free</Panel>
    <Panel title="Time" open={id === "time"}
      onToggle={() => toggle("time")}>One hour</Panel>
  </>
}`
}

function focusForm(logic, ref) {
  return `function App() {
  const [text, setText] = useState("Search")
${logic}
  return <>
    <label>Query <input${ref} value={text}
      onChange={e => setText(e.target.value)} />
    </label>
    <button onClick={clear}>Clear</button>
  </>
}`
}

function subscription(logic) {
  return `function Listener({ count }) {
  useEffect(() => {
    function track() { count(n => n + 1) }
${logic}
  }, [count])
  return <p>Listening</p>
}
function App() {
  const [n, setN] = useState(0)
  const [on, setOn] = useState(true)
  return <>
    <output>{n}</output>
    <button onClick={() => window.dispatchEvent(new Event("review"))}>
      Review
    </button>
    <button onClick={() => setOn(!on)}>
      {on ? "Pause" : "Resume"}
    </button>
    {on && <Listener count={setN} />}
  </>
}`
}

function queue(body) {
  return `function App() {
  const [rows, setRows] = useState([
    { id: 8, name: "Icons", done: false },
    { id: 4, name: "Forms", done: false }
  ])
${body}
}`
}

const systems = {
  id: 'systems',
  title: 'Design systems',
  summary: 'Turn a design decision into tokens, reusable components and a testable contract.',
  milestone: 'Ship an accessible component with a regression test',
  lessons: [
    lab({
      id: 'tokens-spacing',
      title: 'Name a spacing decision',
      minutes: 5,
      why: 'Design wants every card and its actions to feel less crowded. A shared token lets you change that spacing in one place.',
      steps: [
        'A design token gives a decision a name. A scale token like `--space-3` stores a raw value. A semantic token like `--card-inset` describes how to use it.',
        'In CSS a custom property starts with `--`. Read it with `var()`. Descendants normally inherit the value from a parent.',
        'In JSX, `<style>` can hold a string of CSS. The demo lets you change the shared scale without editing either component.',
      ],
      example: `.panel {
  --space-4: 16px;
  --panel-gap: var(--space-4);
  display: grid;
  gap: var(--panel-gap);
}`,
      task: 'Point --card-inset at --space-3. Use the inset for all card padding and the gap between buttons. Test Compact to see both shrink.',
      starter: tokenPanel('8px', '8px', '8px'),
      hint: 'Use --card-inset: var(--space-3) on .card. Use var(--card-inset) twice.',
      solution: tokenPanel('var(--space-3)', 'var(--card-inset)', 'var(--card-inset)'),
      tests: [
        [
          'Use 12px on every side and between actions',
          `getComputedStyle(q(".card")).padding === "12px" && getComputedStyle(q(".actions")).gap === "12px"`,
        ],
        [
          'The semantic token follows the scale',
          `getComputedStyle(q(".card")).getPropertyValue("--card-inset").trim() === "12px"`,
        ],
        [
          'Compact changes both spaces to 6px',
          `(await click(q("button")), getComputedStyle(q(".card")).padding === "6px" && getComputedStyle(q(".actions")).gap === "6px" && getComputedStyle(q(".card")).getPropertyValue("--card-inset").trim() === "6px")`,
        ],
        [
          'Padding and gap both read --card-inset',
          `(q(".card").style.setProperty("--card-inset", "20px"), getComputedStyle(q(".card")).padding === "20px" && getComputedStyle(q(".actions")).gap === "20px")`,
        ],
      ],
      takeaway:
        'A scale defines which sizes exist. A semantic token tells designers and engineers where each size belongs.',
      docs: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties',
    }),
    lab({
      id: 'tokens-theme',
      title: 'Swap a theme locally',
      minutes: 6,
      why: 'A dashboard needs a dark preview inside a light page. Copying the whole stylesheet would double your maintenance work.',
      steps: [
        'Choose token names by purpose. `--surface` is a background and `--ink` is the text on top of it.',
        'Set defaults on a parent and override them only on the subtree that changes. A shared CSS rule reads the nearest values.',
        'Always test foreground and background together. Check the focus indicator, borders and disabled states in each theme too.',
      ],
      example: `.shell { --ink: #222; --surface: white; }
.night { --ink: white; --surface: #222; }
.panel {
  color: var(--ink);
  background: var(--surface);
}`,
      task: 'Give only .night a #102030 surface with #f0f8ff ink. Keep both previews using the same .tile rule.',
      starter: themePair('/* override the two tokens */'),
      hint: 'Inside .night set --surface: #102030 and --ink: #f0f8ff. The tile reads those values.',
      solution: themePair('--surface: #102030; --ink: #f0f8ff;'),
      tests: [
        [
          'The day sample keeps its white surface and dark ink',
          `getComputedStyle(q(".tile")).backgroundColor === "rgb(255, 255, 255)" && getComputedStyle(q(".tile")).color === "rgb(16, 32, 48)"`,
        ],
        [
          'Night uses the new surface and ink',
          `getComputedStyle(q(".night .tile")).backgroundColor === "rgb(16, 32, 48)" && getComputedStyle(q(".night .tile")).color === "rgb(240, 248, 255)"`,
        ],
        [
          'The tile follows later token changes',
          `(q(".night").style.setProperty("--surface", "#444"), getComputedStyle(q(".night .tile")).backgroundColor === "rgb(68, 68, 68)")`,
        ],
      ],
      takeaway:
        'Publish token names and intent alongside the component. Teams can change the theme without touching the markup.',
      docs: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/var',
    }),
    lab({
      id: 'systems-button',
      title: 'Design a button API',
      minutes: 7,
      why: 'One product needs a primary action. Another needs a quiet action. Both need keyboard behavior and a disabled state.',
      steps: [
        'An API is the promise you make to callers. Choose one `variant` prop with named options. Two boolean props could both be true.',
        'Nested JSX arrives in `children`. A default value keeps existing callers working when you add an option.',
        'Start with a real button. Forward the remaining native props, including `disabled`, `aria-label` and `onClick`. Default to `type="button"` to avoid accidental form submission.',
      ],
      example: `function Tag({ tone = "neutral", children, ...rest }) {
  return <span data-tone={tone} {...rest}>
    {children}
  </span>
}
<Tag tone="warning" title="Needs review">Draft</Tag>`,
      task: 'Build Button. Forward children and native props. Default type to button and variant to primary. Put the variant in data-variant and preserve explicit overrides.',
      starter: buttonLab(`function Button(props) {
  return <button>Action</button>
}`),
      hint: 'Destructure { variant = "primary", type = "button", children, ...rest }. Spread {...rest} onto the native button.',
      solution: buttonLab(`function Button({ variant = "primary", type = "button",
  children, ...rest }) {
  return <button type={type} data-variant={variant} {...rest}>
    {children}
  </button>
}`),
      tests: [
        [
          'Save defaults to a primary button',
          `q('button[type="button"][data-variant="primary"]')?.textContent.trim() === "Save"`,
        ],
        ['Forward the Save click', `(await click(q("button")), q("output").textContent === "1")`],
        [
          'Share stays a quiet disabled submit button',
          `q('button[type="submit"][data-variant="quiet"]:disabled')?.textContent.trim() === "Share"`,
        ],
        [
          'Disabled Share cannot trigger the callback',
          `(await click(qa("button")[1]), q("output").textContent === "1")`,
        ],
        [
          'Other native props reach the button',
          `(() => { const box = document.createElement("div"); flushSync(() => createRoot(box).render(React.createElement(Button, { title: "Tip", "aria-label": "Close" }, "x"))); const b = box.querySelector("button"); return b?.title === "Tip" && b.getAttribute("aria-label") === "Close" })()`,
        ],
      ],
      takeaway:
        'Document defaults, accepted variants and native behavior so teams know what they can rely on.',
      docs: reactDocs('passing-props-to-a-component'),
    }),
    lab({
      id: 'systems-field',
      title: 'Connect labels and help text',
      minutes: 7,
      why: 'Copying one field twice can leave both labels pointing at the first input. The wrong field receives focus.',
      steps: [
        'Call `useId()` once per field instance. Use the ID for the input and add a suffix for its help text.',
        'Pair `htmlFor` on the visible label with `id` on the input. Connect the description with `aria-describedby`.',
        'Try both labels with a pointer. Then use a screen reader to check each name and description. Automatic checks catch only part of the experience.',
      ],
      example: `const id = useId()
return <>
  <label htmlFor={id}>Email</label>
  <input id={id} aria-describedby={id + "-help"} />
  <small id={id + "-help"}>Use a work address</small>
</>`,
      task: 'Give each Field its own label and description links. Clicking either label should focus only its own input.',
      starter: fieldPair(`  return <div>
    <label>{label}</label>
    <input />
    <small>{help}</small>
  </div>`),
      hint: 'const id = useId(). Use htmlFor={id} and id={id}. Put id + "-help" on both the small element and the input’s aria-describedby.',
      solution: fieldPair(`  const id = useId()
  const helpId = id + "-help"
  return <div>
    <label htmlFor={id}>{label}</label>
    <input id={id} aria-describedby={helpId} />
    <small id={helpId}>{help}</small>
  </div>`),
      tests: [
        [
          'Both inputs have different IDs',
          `qa("input").length === 2 && qa("input").every(el => !!el.id) && q("input").id !== qa("input")[1].id`,
        ],
        [
          'Each label targets its own field',
          `qa("label").length === 2 && qa("label").every((label, i) => label.control === qa("input")[i])`,
        ],
        [
          'Each field points to its own help text',
          `qa("small").length === 2 && qa("input").every((el, i) => document.getElementById(el.getAttribute("aria-describedby")) === qa("small")[i])`,
        ],
      ],
      takeaway: 'Use generated IDs for relationships inside a component. Use data IDs for list keys.',
      docs: 'https://react.dev/reference/react/useId',
    }),
    lab({
      id: 'systems-disclosure',
      title: 'Build a disclosure',
      minutes: 8,
      why: 'A settings page has optional help. Sighted users and screen reader users need the same answer to “Is it open?”',
      steps: [
        'A disclosure is a button that shows or hides content. Native buttons respond to Enter and Space and participate in keyboard navigation.',
        'One boolean drives `aria-expanded` on the button and `hidden` on the content. They have opposite values.',
        'Keep the panel mounted and connect it with `aria-controls` so the relationship survives collapse. Verify both instances independently.',
      ],
      example: `<button aria-expanded={open}
  aria-controls={panelId}
  onClick={() => setOpen(!open)}>
  More
</button>
<div id={panelId} hidden={!open}>Details</div>`,
      task: 'Build independent Disclosure components. Start closed, connect each button to its paragraph by ID and keep expanded and hidden in sync.',
      starter: disclosures(`  return <section>
    <button>{title}</button>
    <p>{children}</p>
  </section>`),
      hint: 'const [open, setOpen] = useState(false). Add const panelId = useId() and put that ID on the paragraph.',
      solution: disclosures(`  const [open, setOpen] = useState(false)
  const id = useId()
  return <section>
    <button type="button" aria-expanded={open}
      aria-controls={id} onClick={() => setOpen(!open)}>
      {title}
    </button>
    <p id={id} hidden={!open}>{children}</p>
  </section>`),
      tests: [
        [
          'Two closed disclosures start with hidden content',
          `qa('button[aria-expanded="false"]').length === 2 && qa("p[hidden]").length === 2`,
        ],
        [
          'Each button controls its own paragraph',
          `qa("button").every((btn, i) => document.getElementById(btn.getAttribute("aria-controls")) === qa("p")[i])`,
        ],
        [
          'Opening the second leaves the first closed',
          `(await click(qa("button")[1]), q("p").hidden && !qa("p")[1].hidden && qa("button")[1].getAttribute("aria-expanded") === "true")`,
        ],
        [
          'Close the second again',
          `(await click(qa("button")[1]), qa("p[hidden]").length === 2 && qa('button[aria-expanded="false"]').length === 2)`,
        ],
      ],
      takeaway:
        'Tab to each control, press Space and Enter, and check visible focus while the panel opens and closes.',
      docs: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/',
    }),
    lab({
      id: 'systems-contract',
      title: 'Catch a broken component',
      minutes: 9,
      why: 'A refactor left the Follow button looking correct, but it no longer tells assistive technology when it is selected. Catch the regression before release.',
      steps: [
        'Define the contract in terms a user can observe. Find the button by its role and name, check its starting state, press it, then check the next state.',
        'In this lab the harness supplies the button and an activation function. Your test should return a boolean. It runs against a working button and four broken ones.',
        'In a real project, use Testing Library to query by role and user-event for interactions. Add a keyboard check and compare screenshots of each state before releasing.',
      ],
      example: `// A project with Testing Library and jest-dom
const user = userEvent.setup()
const mute = screen.getByRole("button", { name: "Mute" })
expect(mute).toHaveAttribute("aria-pressed", "false")
await user.click(mute)
expect(mute).toHaveAttribute("aria-pressed", "true")`,
      task: 'Write verify. Require the label Follow and aria-pressed values false → true → false across two presses. Reject a wrong label, a stuck button or a one-way toggle.',
      starter: contract(`  return false`),
      hint: 'Read btn.textContent.trim() and btn.getAttribute("aria-pressed"). Return false for each mismatch. Call await press() between checks.',
      solution: contract(`  const matches = expected =>
    btn.textContent.trim() === "Follow" &&
    btn.getAttribute("aria-pressed") === expected
  if (!matches("false")) return false
  await press()
  if (!matches("true")) return false
  await press()
  return matches("false")`),
      tests: [
        [
          'Accept the working Follow button',
          `(await verify(q("button"), () => click(q("button")))) === true`,
        ],
        [
          'Reject a button that never changes',
          `(await verify(qa("button")[1], () => click(qa("button")[1]))) === false`,
        ],
        [
          'Reject a button that cannot turn off',
          `(await verify(qa("button")[2], () => click(qa("button")[2]))) === false`,
        ],
        [
          'Reject a button that starts pressed',
          `(await (async () => { const b = document.createElement("button"); b.textContent = "Follow"; b.setAttribute("aria-pressed", "true"); let n = 0; return verify(b, async () => b.setAttribute("aria-pressed", String(n++ === 0))) })()) === false`,
        ],
        [
          'Reject a mislabeled button',
          `(await verify(qa("button")[3], () => click(qa("button")[3]))) === false`,
        ],
      ],
      takeaway:
        'Before a rollout, publish the states and usage examples. Pilot with one team. Track failures, provide a migration path and keep a rollback version.',
      docs: 'https://testing-library.com/docs/queries/about/',
    }),
  ],
}

function tokenPanel(inset, padding, gap) {
  return `function App() {
  const [small, setSmall] = useState(false)
  return <>
    <style>{\`
      .card {
        --card-inset: ${inset};
        padding: ${padding};
        border: 1px solid;
      }
      .actions { display: flex; gap: ${gap}; }
    \`}</style>
    <button onClick={() => setSmall(!small)}>
      {small ? "Roomy" : "Compact"}
    </button>
    <div className="card"
      style={{ "--space-3": small ? "6px" : "12px" }}>
      <div className="actions">
        <button>Save</button><button>Cancel</button>
      </div>
    </div>
  </>
}`
}

function themePair(override) {
  return `function App() {
  return <main>
    <style>{\`
      main { --surface: #fff; --ink: #102030; }
      .night { ${override} }
      .tile {
        background: var(--surface);
        color: var(--ink);
        padding: 16px;
      }
    \`}</style>
    <div className="tile">Day</div>
    <div className="night">
      <div className="tile">Night</div>
    </div>
  </main>
}`
}

function buttonLab(component) {
  return `${component}
function App() {
  const [n, setN] = useState(0)
  const count = () => setN(n + 1)
  return <>
    <style>{\`
      [data-variant=primary] { background: #163572; color: white; }
      [data-variant=quiet] { background: transparent; }
    \`}</style>
    <Button onClick={count}>Save</Button>
    <Button variant="quiet" type="submit" disabled
      onClick={count}>Share</Button>
    <output>{n}</output>
  </>
}`
}

function fieldPair(content) {
  return `function Field({ label, help }) {
${content}
}
function App() {
  return <>
    <Field label="Name" help="Use your full name" />
    <Field label="Alias" help="Choose a short name" />
  </>
}`
}

function disclosures(content) {
  return `function Disclosure({ title, children }) {
${content}
}
function App() {
  return <>
    <Disclosure title="Size">Up to 5 MB</Disclosure>
    <Disclosure title="Format">PNG or JPG</Disclosure>
  </>
}`
}

function contract(content) {
  return `async function verify(btn, press) {
${content}
}

// Sample components for your test
function Toggle({ name = "Follow", bug }) {
  const [on, setOn] = useState(false)
  function toggle() {
    if (bug === "stuck") return
    setOn(bug === "one-way" ? true : !on)
  }
  return <button onClick={toggle} aria-pressed={on}>
    {name}
  </button>
}
function App() {
  return <>
    <style>{\`
      [aria-pressed=true] { background: #255753; color: white; }
    \`}</style>
    <Toggle />
    <Toggle bug="stuck" />
    <Toggle bug="one-way" />
    <Toggle name="Wrong" />
  </>
}`
}

// Each milestone starts from a complete working version of the previous one.
// The final solution stays portable. In a Vite project, add the useState import
// and the default export around this same source.
const projectData = `const projects = [
  { id: "c", title: "Card grid", status: "open" },
  { id: "s", title: "Search", status: "done" },
  { id: "m", title: "Card menu", status: "done" },
  { id: "k", title: "Keyboard", status: "open" }
]`

const cards = `function Card({ project }) {
  return <article>
    <h2>{project.title}</h2>
    <span>{project.status}</span>
  </article>
}`

const searchControl = `      <label>Search
        <input type="search" value={query}
          onChange={e => setQuery(e.target.value)} />
      </label>`
const statusControl = `      <label>Status
        <select value={status}
          onChange={e => setStatus(e.target.value)}>
          <option value="all">All</option>
          <option value="open">Open</option>
          <option value="done">Done</option>
        </select>
      </label>`
const resetControl = `      <button onClick={() => {
        setQuery("")
        setStatus("all")
      }}>Reset</button>`

function projectBoard(step) {
  const controls = [searchControl, statusControl, resetControl].slice(0, step - 2)
  return [
    projectData,
    '',
    cards,
    '',
    'function App() {',
    step >= 3 && '  const [query, setQuery] = useState("")',
    step >= 4 && '  const [status, setStatus] = useState("all")',
    step >= 3 && '  const key = query.trim().toLowerCase()',
    step >= 3 && '  const visible = projects.filter(p =>',
    step >= 3 && '    p.title.toLowerCase().includes(key)' + (step >= 4 ? ' &&' : ''),
    step >= 4 && '    (status === "all" || p.status === status)',
    step >= 3 && '  )',
    '  return <main>',
    step >= 6 && '    <style>{css}</style>',
    '    <h1>Project board</h1>',
    step >= 3 && '    <div className="filters">',
    ...controls,
    step >= 3 && '    </div>',
    step >= 5 && '    <output>{visible.length} of {projects.length}</output>',
    step >= 5 && '    {visible.length === 0 && <p>No matches</p>}',
    '    <section className="cards">',
    '      {' + (step >= 3 ? 'visible' : 'projects') + '.map(p => <Card key={p.id} project={p} />)}',
    '    </section>',
    '  </main>',
    '}',
  ]
    .filter((line) => line !== false)
    .join('\n')
}

function styledBoard(grid) {
  return `${projectBoard(6)}

const css = \`
  * { box-sizing: border-box; }
  body {
    color-scheme: dark;
    --surface: #222641;
    --gap: 12px;
    margin: 0;
    padding: 16px;
    font: 16px/1.5 system-ui;
    color: #f1efff;
    background: #16182a;
  }
  main { max-width: 900px; margin: auto; }
  h1 { font-size: 1.5rem; }
  h2 { font-size: 1rem; margin: 0 0 8px; }
  .filters {
    display: flex;
    align-items: end;
    flex-wrap: wrap;
    gap: var(--gap);
  }
  label { display: grid; gap: 4px; min-width: 0; }
  input, select, button {
    width: auto;
    margin: 0;
    min-width: 0;
    padding: 8px;
    background: var(--surface);
    color: inherit;
    border: 1px solid #a29bcd;
    border-radius: 8px;
    font: inherit;
  }
  button { cursor: pointer; }
  :focus-visible { outline: 3px solid #f6c177; }
  output { display: block; margin: 14px 0; }
  article {
    padding: 16px;
    border-radius: 12px;
    background: var(--surface);
    overflow-wrap: anywhere;
  }
  article span { color: #b5e9ce; }
  .cards {
${grid}
  }
\``
}

const layoutCheck = (width, check) => `(() => {
  const board = q(".cards")
  const saved = board.style.cssText
  try {
    board.style.width = "${width}px"
    const boxes = qa(".cards article").map(el => el.getBoundingClientRect())
    return boxes.length === 4 && (${check})
  } finally {
    board.style.cssText = saved
  }
})()`

const initialCards = [
  'Render the four project titles in order',
  `qa(".cards article h2").map(el => el.textContent.trim()).join("|") === "Card grid|Search|Card menu|Keyboard"`,
]
const filterCards = [
  '“ CARD ” matches both card projects',
  `(await type(q("input"), " CARD "), qa("article h2").map(el => el.textContent.trim()).join("|") === "Card grid|Card menu")`,
]
const combine = [
  'With that search, Done leaves only Card menu',
  `(await type(q("select"), "done"), qa("article").length === 1 && q("article h2").textContent.trim() === "Card menu")`,
]

const capstone = {
  id: 'capstone',
  title: 'React project board',
  summary: 'Start with an empty screen. Build, filter, test and package a responsive board for Vercel.',
  milestone: 'Build a searchable project board from scratch',
  lessons: [
    lab({
      id: 'board-setup',
      title: 'Start a React app',
      minutes: 6,
      why: 'Your team wants one place to find a project and see its status. Start with a single screen and static data. No server or login needed.',
      steps: [
        'First write the component here. This editor already mounts `App`. The next steps let you repeat the project on your computer.',
        'For a local project, install a current Node.js LTS release. In Terminal, run the commands below in an empty workspace. Open the local address that Vite prints.',
        'Follow the files. `index.html` contains the root element. `src/main.jsx` puts React there. `src/App.jsx` describes the screen. Replace the demo files with the examples in the next two lessons.',
        'In this course editor, leave out imports and exports. In each new lesson you get a working checkpoint. To rehearse, try each change from memory in your own files first.',
      ],
      example: `# Terminal
node -v
npm -v
npm create vite@latest project-board -- --template react --no-interactive
cd project-board
npm install
npm run dev`,
      task: 'Write the first screen in App. Return a main element containing an h1 that says “Project board” and an empty section with className="cards".',
      starter: `function App() {
  return null // Replace this line with your first screen
}`,
      hint: 'function App() { return <main>…</main> }. Inside main, put the heading before <section className="cards" />.',
      solution: `function App() {
  return <main>
    <h1>Project board</h1>
    <section className="cards" />
  </main>
}`,
      tests: [
        ['Give the screen a Project board heading', `q("main h1")?.textContent.trim() === "Project board"`],
        ['Reserve an empty section for the cards', `q("main section.cards")?.childElementCount === 0`],
        [
          'Only one main area and one section for cards',
          `qa("main").length === 1 && qa(".cards").length === 1`,
        ],
      ],
      takeaway:
        'The editor checks the component. To verify the local project, save an edit and watch the page update in your browser.',
      docs: 'https://vite.dev/guide/',
    }),
    lab({
      id: 'board-cards',
      title: 'Turn data into cards',
      minutes: 8,
      why: 'People need to scan four projects. A single card component keeps every title and status in the same place.',
      steps: [
        'Read one project. Its `id` identifies a row, `title` is the name, and `status` is either open or done.',
        'Define `Card` above App. Accept a `project` prop. In App, map the projects into one card per item.',
        'On your computer, replace `src/main.jsx` with the entry file below. It connects the root to App and removes the template CSS import. Keep the Vite-generated root in `index.html`.',
      ],
      example: `// src/main.jsx on your computer
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App.jsx"

createRoot(document.getElementById("root")).render(
  <StrictMode><App /></StrictMode>
)`,
      task: 'Add Card and render one article per project inside .cards. Give each article an h2 with the title and a span with the lowercase status. Keep data order.',
      starter:
        projectData +
        `

function App() {
  return <main>
    <h1>Project board</h1>
    <section className="cards" />
  </main>
}`,
      hint: 'function Card({ project }) { … }. Inside the section write {projects.map(p => <Card key={p.id} project={p} />)}.',
      solution: projectBoard(2),
      tests: [
        initialCards,
        [
          'Show the matching status on each card',
          `qa(".cards article span").map(el => el.textContent.trim()).join("|") === "open|done|done|open"`,
        ],
        [
          'One article for each project',
          `qa(".cards article").length === 4 && qa(".cards article").every(a => a.querySelector("h2") && a.querySelector("span"))`,
        ],
      ],
      takeaway: 'Add another row locally. A reusable card should render it without another line of JSX.',
      docs: 'https://react.dev/reference/react-dom/client/createRoot',
    }),
    lab({
      id: 'board-find',
      title: 'Search by title',
      minutes: 8,
      why: 'The team remembers “card” but forgets the full name. Let them narrow the board while they type.',
      steps: [
        'Add a visible label and a controlled search input above the cards. Store the raw query in App.',
        'Create a normalized copy for matching. `filter` the original data first. Then `map` the matching rows into cards.',
        'For your local `src/App.jsx`, use the import and export below around your completed editor code. Keep the cards and data in that file for now.',
      ],
      example: `// src/App.jsx on your computer
import { useState } from "react"

// Paste all your editor code here,
// including the projects, Card and App.

export default App`,
      task: 'Inside a div with className="filters", add a search input labeled Search. Match any part of a title and ignore case and outside spaces. Clearing it should show all cards.',
      starter: projectBoard(2),
      hint: 'const [query, setQuery] = useState(""). Use projects.filter(p => p.title.toLowerCase().includes(query.trim().toLowerCase())). Map the result.',
      solution: projectBoard(3),
      tests: [
        initialCards,
        [
          'Give the search input a visible Search label',
          `q('input[type="search"]')?.labels?.[0]?.textContent.trim() === "Search" && !!q(".filters input")`,
        ],
        filterCards,
        [
          'A partial search can match just one title',
          `(await type(q("input"), "Ybo"), qa("article").length === 1 && q("article h2").textContent.trim() === "Keyboard")`,
        ],
        ['Clear to restore every project', `(await type(q("input"), ""), qa("article").length === 4)`],
      ],
      takeaway:
        'Trace a keystroke aloud. The event changes query. The next render filters data and reconciles the card list.',
      docs: reactDocs('thinking-in-react'),
    }),
    lab({
      id: 'board-status',
      title: 'Combine two filters',
      minutes: 8,
      why: 'Someone wants the card work that is already done. Changing the status must keep their search intact.',
      steps: [
        'Add another controlled value. Use a native select for three mutually exclusive options.',
        'A title must match the query. A status passes if the user selected all or the project matches the chosen value.',
        'Group the status options in parentheses. Without them, an OR condition can return cards that fail the text search.',
      ],
      example: `// Both rules must pass
const visible = files.filter(file =>
  file.name.includes(term) &&
  (kind === "all" || file.kind === kind)
)`,
      task: 'Inside .filters, add a select labeled Status with values all, open and done. Start on all and combine status with the search.',
      starter: projectBoard(3),
      hint: 'const [status, setStatus] = useState("all"). Use <option value="done">Done</option>. Add && (status === "all" || p.status === status) to the filter.',
      solution: projectBoard(4),
      tests: [
        initialCards,
        [
          'Status starts on all, with all three options',
          `q(".filters select")?.value === "all" && q("select").labels?.[0]?.textContent.includes("Status") && ["all","open","done"].every(v => qa("option").some(el => el.value === v))`,
        ],
        filterCards,
        combine,
        [
          'Switching to Open keeps the search',
          `(await type(q("select"), "open"), qa("article").length === 1 && q("article h2").textContent.trim() === "Card grid")`,
        ],
        [
          'Clearing search keeps Open selected',
          `(await type(q("input"), ""), qa("article h2").map(el => el.textContent.trim()).join("|") === "Card grid|Keyboard")`,
        ],
      ],
      takeaway:
        'Test each filter alone, together, then in reverse order. The same two inputs should produce the same screen.',
      docs: 'https://react.dev/reference/react-dom/components/select',
    }),
    lab({
      id: 'board-empty',
      title: 'Recover from zero results',
      minutes: 8,
      why: 'A blank board can look broken. Show what happened, how many projects remain and a single way to start over.',
      steps: [
        'Derive the count from the filtered list. `<output>` gives a calculation a meaningful place on the page.',
        'Show a message only when the count is zero. Check `length === 0` explicitly to avoid rendering a stray number.',
        'Make one Reset button clear both filters. Keep the button mounted so keyboard focus can stay there.',
      ],
      example: `<output>{matches.length} of {all.length}</output>
{matches.length === 0 && <p>Try a different name</p>}
<button onClick={() => {
  setName("")
  setGroup("all")
}}>Reset</button>`,
      task: 'Add an output like “4 of 4”, a “No matches” paragraph only when empty, and a Reset button inside .filters that restores both fields.',
      starter: projectBoard(4),
      hint: 'Use {visible.length} of {projects.length}. Reset with setQuery("") and setStatus("all") inside the same onClick handler.',
      solution: projectBoard(5),
      tests: [
        [
          'Start at 4 of 4 with a Reset button',
          `q("output")?.textContent.trim() === "4 of 4" && q(".filters button")?.textContent.trim() === "Reset"`,
        ],
        [
          'Search + Done updates the count to 1 of 4',
          `(await type(q("input"), "card"), await type(q("select"), "done"), q("output").textContent.trim() === "1 of 4" && q("article h2").textContent.trim() === "Card menu")`,
        ],
        [
          'An empty result explains what happened',
          `(await type(q("input"), "keyboard"), !q("article") && q("output").textContent.trim() === "0 of 4" && q("p")?.textContent.trim() === "No matches")`,
        ],
        [
          'Reset clears both fields, returns all cards and removes the message',
          `(await click(q("button")), q("input").value === "" && q("select").value === "all" && !q("p") && qa("article").length === 4 && q("output").textContent.trim() === "4 of 4")`,
        ],
      ],
      takeaway:
        'An empty state is part of the product. Give the user a way out and test that recovery path.',
      docs: reactDocs('conditional-rendering'),
    }),
    lab({
      id: 'board-release',
      title: 'Make the board responsive',
      minutes: 12,
      why: 'A teammate opens your board in a narrow window. Cards should stack naturally, with room for two columns as the layout widens.',
      steps: [
        'Finish `.cards` at the end of the CSS. `auto-fit` adds columns as space allows. `min(100%, 180px)` lets a single card shrink below 180px when needed.',
        'Use `Download project` in the editor to save your solution as a Vite project. Unzip it and run `npm install` in its folder. To practice from memory, rebuild the board in a fresh `src/App.jsx` and compare.',
        'Run the local checks below. Exercise search, Done, zero results and Reset by keyboard on a narrow and wide screen. This lab checks the UI. It cannot verify your local build or deploy.',
        'For Vercel, use sample data. Check the team, project, access settings, Vite preset, `npm run build` and `dist`. A first deployment can go to production. Keep secrets out of client files. Publish only when ready.',
      ],
      example: `# Inside your project folder on your computer
npm run build
npm run preview
# Open the printed URL. Test, then press Control+C.

# Optional release with Vercel CLI installed
vercel login
vercel link
# New project? The first deploy is production.
# Existing project with production? Preview first.
vercel deploy
# For a later production release after review
vercel deploy --prod`,
      task: 'Complete the .cards rule at the bottom. Use Grid, a 12px gap and flexible columns. Fit one column at 160px and two at 400px. Keep the search and reset flow working.',
      starter: styledBoard('    /* Build the responsive grid here */'),
      hint: 'Use display: grid, gap: var(--gap) and grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)).',
      solution: styledBoard(`    display: grid;
    gap: var(--gap);
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));`),
      tests: [
        [
          'Use Grid with a 12px gap',
          `getComputedStyle(q(".cards")).display === "grid" && getComputedStyle(q(".cards")).gap === "12px"`,
        ],
        [
          'At 160px, cards stack without horizontal overflow',
          layoutCheck(
            160,
            'boxes[0].width <= 161 && boxes[1].top > boxes[0].top && board.scrollWidth <= 161',
          ),
        ],
        [
          'At 400px, fit two equal columns',
          layoutCheck(
            400,
            'boxes[0].top === boxes[1].top && boxes[2].top > boxes[0].top && Math.abs(boxes[0].width - 194) < 1 && Math.abs(boxes[1].width - 194) < 1',
          ),
        ],
        filterCards,
        combine,
        [
          'Reset recovers after an empty search',
          `(await type(q("input"), "zz"), q("p")?.textContent.trim() === "No matches" && (await click(q("button")), qa("article").length === 4 && q("output").textContent.trim() === "4 of 4"))`,
        ],
      ],
      takeaway:
        'After a release, open the actual production URL. Check access in a signed-out browser and repeat the filter tests. Keep the prior working deployment available for rollback.',
      docs: 'https://vercel.com/docs/cli/deploy',
    }),
  ],
}

export default [react, systems, capstone]
