import { decision } from './workshop.js'
const lab = (lesson) => ({ mode: 'react', ...lesson })
const reactDocs = (path) => 'https://react.dev/' + path
const aria = (path) => 'https://www.w3.org/WAI/ARIA/apg/patterns/' + path
const press =
  'const press=async(el,k)=>{el.dispatchEvent(new KeyboardEvent("keydown",{key:k,bubbles:true,cancelable:true}));await wait(24)};'
// A background frame can refuse focus. Record the request as well as the result.
const watchFocus =
  'const real=HTMLElement.prototype.focus;let asked=null;HTMLElement.prototype.focus=function(...a){asked=this;return real.apply(this,a)};'
const unwatch = 'HTMLElement.prototype.focus=real;'
const byText = 'const btn=t=>qa("button").find(b=>b.textContent.includes(t));'

export default [
  {
    id: 'interfaces',
    since: '3.1.0',
    title: 'UI coding rounds',
    summary:
      'Build the components that fill a 45-minute round, with state, keyboard support and edge cases.',
    milestone: 'Build an autocomplete that works with a mouse, a keyboard and a screen reader.',
    lessons: [
      decision({
        id: 'ui-plan',
        title: 'Plan a 45-minute build',
        minutes: 5,
        why: '“Build a tabs component” sounds small. Many candidates run out of time while styling the first tab.',
        steps: [
          'Spend three minutes on the contract: data shape, what can change and what the keyboard should do.',
          'Get a plain version working end to end. Say what you are leaving out and why.',
          'Then add keyboard support, empty and long content, and one test. Leave styling for last.',
        ],
        example:
          ' 0–3   data, states, keyboard\n 3–15  working tabs, no styles\n15–28  arrow keys, roles, focus\n28–38  long labels, no tabs, disabled tab\n38–45  clean up, test, name what is missing',
        task: 'You are 15 minutes in. Clicking a tab works. What is the best next step?',
        options: [
          [
            'Add arrow keys and the right roles, then try it without a mouse.',
            'This finishes the behavior people depend on. It is also what separates tabs from a row of buttons.',
          ],
          [
            'Animate the underline between tabs to show a polished result early.',
            'Motion is a nice finish. Right now a keyboard user cannot use the component as expected.',
          ],
          [
            'Split the code into five files with a shared context to show structure.',
            'One small component does not need it yet. You would spend time without changing what works.',
          ],
        ],
        correct: 0,
        hint: 'Which choice changes who can use the component?',
        takeaway: 'Working, then usable by everyone, then tidy, then pretty.',
        challenge: 'You have five minutes left and a known bug. What do you say?',
        model:
          'The selection is wrong after a tab is removed, because I store its position. I would store the tab’s ID instead and fall back to the first tab. I will make that change now, since it is two lines. With more time I would add a test that removes the selected tab, and check long labels at a narrow width.',
      }),
      lab({
        id: 'ui-tabs',
        title: 'Build tabs with arrow keys',
        minutes: 13,
        why: 'A keyboard user presses Tab once to reach a set of tabs, uses the arrow keys to move between them, then presses Tab again to go into the panel.',
        steps: [
          'Use `role="tablist"`, `tab` and `tabpanel`. Mark the current tab with `aria-selected`.',
          'Give the selected tab `tabIndex={0}` and the rest `-1`. Only one tab is then in the page’s Tab order. This is called a roving tabindex.',
          'On an arrow key, select the next tab, wrap at the ends and move focus to it.',
        ],
        example: `<div role="tablist" aria-label="Plan">
  <button role="tab" aria-selected={true} tabIndex={0}>Plan</button>
  <button role="tab" aria-selected={false} tabIndex={-1}>Team</button>
</div>
<div role="tabpanel">…</div>`,
        task: 'Finish the tabs. Clicking a tab or pressing ArrowRight and ArrowLeft selects it, with wrapping. Set aria-selected and a roving tabIndex, and move focus on an arrow key. Show the selected text in one tabpanel. Give each tab an id, and point the panel’s aria-labelledby at the selected one.',
        starter: `const tabs = [
  { id: 'plan', label: 'Plan', text: 'Ship on Friday' },
  { id: 'team', label: 'Team', text: 'Ana and Ben' },
  { id: 'risk', label: 'Risk', text: 'Slow imports' }
]

function App() {
  const [selected, setSelected] = useState('plan')
  const current = tabs.find(t => t.id === selected)
  return <main>
    <div>
      {tabs.map(t => <button key={t.id}>{t.label}</button>)}
    </div>
    <div>{current.text}</div>
  </main>
}`,
        solution: `const tabs = [
  { id: 'plan', label: 'Plan', text: 'Ship on Friday' },
  { id: 'team', label: 'Team', text: 'Ana and Ben' },
  { id: 'risk', label: 'Risk', text: 'Slow imports' }
]

function App() {
  const [selected, setSelected] = useState('plan')
  const buttons = useRef({})
  const current = tabs.find(t => t.id === selected)
  function move(e) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const i = tabs.indexOf(current)
    const next = tabs[(i + step + tabs.length) % tabs.length]
    setSelected(next.id)
    buttons.current[next.id].focus()
  }
  return <main>
    <div role="tablist" aria-label="Project" onKeyDown={move}>
      {tabs.map(t => <button
        key={t.id}
        id={'tab-' + t.id}
        ref={el => { buttons.current[t.id] = el }}
        role="tab"
        aria-selected={t.id === selected}
        aria-controls="panel"
        tabIndex={t.id === selected ? 0 : -1}
        onClick={() => setSelected(t.id)}
      >{t.label}</button>)}
    </div>
    <div role="tabpanel" id="panel" aria-labelledby={'tab-' + selected} tabIndex={0}>{current.text}</div>
  </main>
}`,
        tests: [
          [
            'Roles are in place and the first tab is selected',
            'q("[role=tablist]")&&qa("[role=tab]").length===3&&qa("[role=tabpanel]").length===1&&qa("[role=tab]").map(t=>t.getAttribute("aria-selected")).join()==="true,false,false"',
          ],
          [
            'Clicking shows the panel',
            '(async()=>{await click(qa("[role=tab]")[1]);return q("[role=tabpanel]").textContent.trim()==="Ana and Ben"})()',
          ],
          [
            'Only the selected tab is in the Tab order',
            'qa("[role=tab]").map(t=>t.tabIndex).join()==="-1,0,-1"',
          ],
          [
            'Arrow keys move, wrap and take focus along',
            `(async()=>{${press}${watchFocus}try{await press(qa('[role=tab]')[1],'ArrowRight');const third=asked===qa('[role=tab]')[2]&&q('[role=tabpanel]').textContent.trim()==='Slow imports';await press(qa('[role=tab]')[2],'ArrowRight');const wrap=qa('[role=tab]')[0].getAttribute('aria-selected')==='true'&&asked===qa('[role=tab]')[0];await press(qa('[role=tab]')[0],'ArrowLeft');return third&&wrap&&qa('[role=tab]')[2].getAttribute('aria-selected')==='true'}finally{${unwatch}}})()`,
          ],
          [
            'Other keys leave the selection alone',
            `(async()=>{${press}await press(qa('[role=tab]')[2],'a');return qa('[role=tab]')[2].getAttribute('aria-selected')==='true'})()`,
          ],
          [
            'The panel is named by the selected tab',
            '(()=>{const t=qa("[role=tab]")[2],p=q("[role=tabpanel]");return !!t.id&&p.getAttribute("aria-labelledby")===t.id})()',
          ],
        ],
        hint: 'Work out the next position with `(i + step + tabs.length) % tabs.length`. Keep the buttons in a ref so you can call `focus()` on the next one.',
        takeaway: 'One Tab stop for the group. Arrow keys inside it.',
        challenge: 'When should the arrow keys only move focus and wait for Enter before switching?',
        model:
          'When showing a panel is slow or has side effects, such as loading a large report. Then the arrows move focus and Enter or Space selects. If the panels are already loaded, switching right away saves a key press.',
        docs: aria('tabs/'),
      }),
      lab({
        id: 'ui-table',
        title: 'Sort a table by its headers',
        minutes: 11,
        why: 'Support wants to sort tickets by name or by age. A sort button must also tell a screen reader which column is active and in which direction.',
        steps: [
          'Store two small facts: the column and the direction. Work out the sorted rows from them while rendering.',
          'Put a real `<button>` inside each `<th>`. Set `aria-sort` on the active header only.',
          'Compare numbers as numbers and text with `localeCompare`. Copy the rows before you sort, because `sort` changes the original.',
        ],
        example: `<th aria-sort="ascending">
  <button>Age</button>
</th>`,
        task: 'Clicking a header sorts by that column, smallest or A first. Clicking the active header again reverses it. Start in the original order with no aria-sort. Set aria-sort to ascending or descending on the active header only.',
        starter: `const tickets = [
  { name: 'Export', age: 9 },
  { name: 'Avatar', age: 30 },
  { name: 'Login', age: 2 }
]
const columns = [['name', 'Name'], ['age', 'Age']]

function App() {
  return <table>
    <thead><tr>
      {columns.map(([key, label]) => <th key={key}>{label}</th>)}
    </tr></thead>
    <tbody>
      {tickets.map(t => <tr key={t.name}><td>{t.name}</td><td>{t.age}</td></tr>)}
    </tbody>
  </table>
}`,
        solution: `const tickets = [
  { name: 'Export', age: 9 },
  { name: 'Avatar', age: 30 },
  { name: 'Login', age: 2 }
]
const columns = [['name', 'Name'], ['age', 'Age']]
const compare = (a, b) => typeof a === 'number' ? a - b : a.localeCompare(b)

function App() {
  const [sort, setSort] = useState(null)
  const rows = sort
    ? tickets.toSorted((a, b) => sort.step * compare(a[sort.key], b[sort.key]))
    : tickets
  const choose = key =>
    setSort({ key, step: sort?.key === key ? -sort.step : 1 })
  return <table>
    <thead><tr>
      {columns.map(([key, label]) => <th
        key={key}
        aria-sort={sort?.key === key ? (sort.step === 1 ? 'ascending' : 'descending') : undefined}
      >
        <button onClick={() => choose(key)}>{label}</button>
      </th>)}
    </tr></thead>
    <tbody>
      {rows.map(t => <tr key={t.name}><td>{t.name}</td><td>{t.age}</td></tr>)}
    </tbody>
  </table>
}`,
        tests: [
          [
            'Starts in the original order with a button in each header',
            'qa("tbody tr").map(r=>r.cells[0].textContent).join()==="Export,Avatar,Login"&&qa("th button").length===2&&!q("th[aria-sort=ascending],th[aria-sort=descending]")',
          ],
          [
            'Sorts age as a number',
            '(async()=>{await click(qa("th button")[1]);return qa("tbody tr").map(r=>r.cells[1].textContent).join()==="2,9,30"&&qa("th")[1].getAttribute("aria-sort")==="ascending"})()',
          ],
          [
            'A second click reverses the column',
            '(async()=>{await click(qa("th button")[1]);return qa("tbody tr").map(r=>r.cells[1].textContent).join()==="30,9,2"&&qa("th")[1].getAttribute("aria-sort")==="descending"})()',
          ],
          [
            'A new column starts with A and takes over aria-sort',
            '(async()=>{await click(qa("th button")[0]);const age=qa("th")[1].getAttribute("aria-sort");return qa("tbody tr").map(r=>r.cells[0].textContent).join()==="Avatar,Export,Login"&&qa("th")[0].getAttribute("aria-sort")==="ascending"&&(!age||age==="none")})()',
          ],
          ['The original data is unchanged', 'tickets.map(t=>t.name).join()==="Export,Avatar,Login"'],
        ],
        hint: 'Store `{ key, step }` with a step of 1 or -1. Multiply the comparison by the step to reverse it.',
        takeaway: 'Store the choice, not the sorted copy.',
        docs: aria('table/examples/sortable-table/'),
      }),
      lab({
        id: 'ui-pages',
        title: 'Page through filtered results',
        minutes: 10,
        why: 'Someone on page 3 types a filter that leaves two results. The list looks empty because page 3 no longer exists.',
        steps: [
          'Work out the filtered list, the number of pages and the visible slice from the query and the page. None of them need their own state.',
          'When the filter changes, go back to page 1 in the same event handler.',
          'Disable Previous and Next at the ends. Announce the position in words, such as “Page 2 of 3.”',
        ],
        example: `const pages = Math.max(1, Math.ceil(found.length / size))
const visible = found.slice((page - 1) * size, page * size)`,
        task: 'Filter by the typed text, ignoring case, and show two results per page. Previous and Next change the page and are disabled at the ends. Show “Page 1 of 3” in the status. Typing returns to page 1. No results still shows “Page 1 of 1”.',
        starter: `const files = ['Map', 'Roadmap', 'Notes', 'Budget', 'Site map']
const size = 2

function App() {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  return <main>
    <label>Filter <input value={query} onChange={e => setQuery(e.target.value)} /></label>
    <ul>{files.map(f => <li key={f}>{f}</li>)}</ul>
    <button>Previous</button>
    <button>Next</button>
    <p role="status"></p>
  </main>
}`,
        solution: `const files = ['Map', 'Roadmap', 'Notes', 'Budget', 'Site map']
const size = 2

function App() {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const found = files.filter(f => f.toLowerCase().includes(query.trim().toLowerCase()))
  const pages = Math.max(1, Math.ceil(found.length / size))
  const visible = found.slice((page - 1) * size, page * size)
  function search(e) {
    setQuery(e.target.value)
    setPage(1)
  }
  return <main>
    <label>Filter <input value={query} onChange={search} /></label>
    <ul>{visible.map(f => <li key={f}>{f}</li>)}</ul>
    <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
    <button disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
    <p role="status">Page {page} of {pages}</p>
  </main>
}`,
        tests: [
          [
            'Shows the first two of five',
            'qa("li").map(x=>x.textContent).join()==="Map,Roadmap"&&q("[role=status]").textContent.includes("Page 1 of 3")&&qa("button")[0].disabled',
          ],
          [
            'Next reaches the last page and stops',
            '(async()=>{await click(qa("button")[1]);await click(qa("button")[1]);return qa("li").map(x=>x.textContent).join()==="Site map"&&qa("button")[1].disabled&&!qa("button")[0].disabled})()',
          ],
          [
            'Typing on page 3 returns to page 1',
            '(async()=>{await type(q("input"),"MAP");return qa("li").map(x=>x.textContent).join()==="Map,Roadmap"&&q("[role=status]").textContent.includes("Page 1 of 2")})()',
          ],
          [
            'No results is still one page',
            '(async()=>{await type(q("input"),"zzz");return qa("li").length===0&&q("[role=status]").textContent.includes("Page 1 of 1")&&qa("button").every(b=>b.disabled)})()',
          ],
          [
            'Clearing the filter brings everything back',
            '(async()=>{await type(q("input"),"");return q("[role=status]").textContent.includes("Page 1 of 3")&&qa("li").length===2})()',
          ],
        ],
        hint: 'Call `setPage(1)` in the same handler that sets the query. An effect would render the wrong page first and then render again.',
        takeaway: 'When one choice invalidates another, change both in the same event.',
        docs: reactDocs('learn/you-might-not-need-an-effect'),
      }),
      lab({
        id: 'ui-tree',
        title: 'Render a folder tree',
        minutes: 11,
        why: 'A file list can go any number of levels deep. One component that renders itself handles every level.',
        steps: [
          'Write a component for one item. If the item is a folder and it is open, render the same component for each child.',
          'Use a `<button>` with `aria-expanded` for a folder. Use nested lists, so the structure is in the HTML.',
          'Keep the open state inside each folder’s component when nothing else needs it. Move it up if you need “Expand all.”',
        ],
        example: `function Item({ item }) {
  return <li>
    {item.name}
    {item.children && <ul>…an Item for each child…</ul>}
  </li>
}`,
        task: 'Render every item as nested lists. Folders are buttons that start closed, set aria-expanded and show their children when open. Files are plain text. An empty folder that is open says “Empty”.',
        starter: `const files = [
  { name: 'src', children: [
    { name: 'App.jsx' },
    { name: 'parts', children: [{ name: 'Tabs.jsx' }] },
    { name: 'drafts', children: [] }
  ] },
  { name: 'README.md' }
]

function Item({ item }) {
  return <li>{item.name}</li>
}
function App() {
  return <ul>{files.map(f => <Item key={f.name} item={f} />)}</ul>
}`,
        solution: `const files = [
  { name: 'src', children: [
    { name: 'App.jsx' },
    { name: 'parts', children: [{ name: 'Tabs.jsx' }] },
    { name: 'drafts', children: [] }
  ] },
  { name: 'README.md' }
]

function Item({ item }) {
  const [open, setOpen] = useState(false)
  if (!item.children) return <li>{item.name}</li>
  return <li>
    <button aria-expanded={open} onClick={() => setOpen(!open)}>{item.name}</button>
    {open && (item.children.length
      ? <ul>{item.children.map(c => <Item key={c.name} item={c} />)}</ul>
      : <p>Empty</p>)}
  </li>
}
function App() {
  return <ul>{files.map(f => <Item key={f.name} item={f} />)}</ul>
}`,
        tests: [
          [
            'Starts closed with files as text',
            'qa("button").length===1&&q("button").getAttribute("aria-expanded")==="false"&&document.querySelector("#root").textContent.includes("README.md")&&!document.querySelector("#root").textContent.includes("App.jsx")',
          ],
          [
            'Opening a folder shows its children in a nested list',
            '(async()=>{await click(qa("button")[0]);return qa("button")[0].getAttribute("aria-expanded")==="true"&&!!q("li li")&&qa("button").length===3&&document.querySelector("#root").textContent.includes("App.jsx")})()',
          ],
          [
            'Works at the next level',
            `(async()=>{${byText}await click(btn('parts'));return !!q('li li li')&&q('li li li').textContent.includes('Tabs.jsx')})()`,
          ],
          [
            'An empty folder says so',
            `(async()=>{${byText}await click(btn('drafts'));return document.querySelector('#root').textContent.includes('Empty')&&btn('drafts').getAttribute('aria-expanded')==='true'})()`,
          ],
          [
            'Closing hides everything below',
            '(async()=>{await click(qa("button")[0]);return qa("button").length===1&&!q("li li")})()',
          ],
        ],
        hint: 'Inside `Item`, render `<Item>` for each child. An empty list is still an object, so `item.children` is truthy for an empty folder.',
        takeaway: 'Recursive data, recursive component.',
        challenge: 'Product asks for “Expand all.” What changes?',
        model:
          'Each folder owns its open state today, so nothing outside can change it. I would keep one Set of open folder paths in App and pass it down. Expand all adds every path. I would use the full path as the key, because two folders in different places can share a name.',
        docs: aria('disclosure/'),
      }),
      lab({
        id: 'ui-reducer',
        title: 'Add undo with a reducer',
        minutes: 12,
        why: 'A layout tool needs undo and redo. Three pieces of state change together on every action. A reducer puts those rules in one place that you can test without a screen.',
        steps: [
          'Keep `past`, `present` and `future`. A reducer takes the state and an action and returns the next state.',
          'A change moves the present into the past and clears the future. After an undo, a new change starts a new branch.',
          'Undo and redo with nothing to do return the same state.',
        ],
        example: `            past      present  future
add         [0]       1        []
add         [0, 1]    2        []
undo        [0]       1        [2]
add         [0, 1]    2        []      redo is gone`,
        task: 'Finish the reducer for the actions add, undo and redo. Add increases present by 1. Disable Undo and Redo when they have nothing to do.',
        starter: `const start = { past: [], present: 0, future: [] }
function reducer(state, action) {
  if (action.type === 'add') return { ...state, present: state.present + 1 }
  return state
}

function App() {
  const [state, dispatch] = useReducer(reducer, start)
  return <main>
    <output>{state.present}</output>
    <button onClick={() => dispatch({ type: 'add' })}>Add</button>
    <button onClick={() => dispatch({ type: 'undo' })}>Undo</button>
    <button onClick={() => dispatch({ type: 'redo' })}>Redo</button>
  </main>
}`,
        solution: `const start = { past: [], present: 0, future: [] }
function reducer(state, action) {
  const { past, present, future } = state
  if (action.type === 'add') return { past: [...past, present], present: present + 1, future: [] }
  if (action.type === 'undo' && past.length)
    return { past: past.slice(0, -1), present: past.at(-1), future: [present, ...future] }
  if (action.type === 'redo' && future.length)
    return { past: [...past, present], present: future[0], future: future.slice(1) }
  return state
}

function App() {
  const [state, dispatch] = useReducer(reducer, start)
  return <main>
    <output>{state.present}</output>
    <button onClick={() => dispatch({ type: 'add' })}>Add</button>
    <button disabled={!state.past.length} onClick={() => dispatch({ type: 'undo' })}>Undo</button>
    <button disabled={!state.future.length} onClick={() => dispatch({ type: 'redo' })}>Redo</button>
  </main>
}`,
        tests: [
          [
            'Undo goes back one step',
            '(async()=>{const [a,u]=qa("button");await click(a);await click(a);await click(u);return q("output").textContent==="1"})()',
          ],
          [
            'Redo goes forward again, then stops',
            '(async()=>{const r=qa("button")[2];await click(r);return q("output").textContent==="2"&&r.disabled})()',
          ],
          [
            'A new change clears redo',
            '(async()=>{const [a,u,r]=qa("button");await click(u);await click(u);await click(a);return q("output").textContent==="1"&&r.disabled})()',
          ],
          [
            'Undo stops at the start',
            '(async()=>{const u=qa("button")[1];await click(u);return q("output").textContent==="0"&&u.disabled})()',
          ],
          [
            'The reducer never edits its input',
            '(()=>{const s=Object.freeze({past:Object.freeze([1]),present:2,future:Object.freeze([3])});const a=reducer(s,{type:"add"}),u=reducer(s,{type:"undo"}),r=reducer(s,{type:"redo"});return a.future.length===0&&u.present===1&&u.future.join()==="2,3"&&r.present===3&&r.past.join()==="1,2"&&reducer(start,{type:"undo"})===start})()',
          ],
        ],
        hint: 'Undo takes the last item of `past` and puts the present at the front of `future`. Redo does the reverse. Copy the arrays.',
        takeaway: 'Use a reducer when several values must change together by named rules.',
        docs: reactDocs('learn/extracting-state-logic-into-a-reducer'),
      }),
      lab({
        id: 'ui-hook',
        title: 'Extract a custom hook',
        minutes: 9,
        why: 'Three search boxes copy the same timer code, and one forgot to clean up. A custom hook gives the behavior a name and one place to fix it.',
        steps: [
          'A custom hook is a function whose name starts with `use` and that calls other hooks. Each component that calls it gets its own state.',
          'Set a timer in an effect when the value changes. Copy the value into state when the timer ends.',
          'Return a cleanup function that clears the timer. React runs it before the next effect and when the component goes away.',
        ],
        example: `const slow = useDelayed(query, 300)
// query:  s  se  sea
// slow:                sea`,
        task: 'Write useDelayed(value, ms). It returns the first value at once. After that, it returns a new value only when value has stayed the same for ms milliseconds.',
        starter: `function useDelayed(value, ms) {
  return value
}

function App() {
  const [query, setQuery] = useState('')
  const slow = useDelayed(query, 120)
  return <main>
    <input aria-label="Search" value={query} onChange={e => setQuery(e.target.value)} />
    <p role="status">Searching for: {slow}</p>
  </main>
}`,
        solution: `function useDelayed(value, ms) {
  const [delayed, setDelayed] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDelayed(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return delayed
}

function App() {
  const [query, setQuery] = useState('')
  const slow = useDelayed(query, 120)
  return <main>
    <input aria-label="Search" value={query} onChange={e => setQuery(e.target.value)} />
    <p role="status">Searching for: {slow}</p>
  </main>
}`,
        tests: [
          [
            'Typing updates the box first and the search later',
            '(async()=>{await type(q("input"),"s");const now=q("[role=status]").textContent;await wait(260);return q("input").value==="s"&&now.trim()==="Searching for:"&&q("[role=status]").textContent==="Searching for: s"})()',
          ],
          [
            'A burst only searches for the last value',
            '(async()=>{const seen=new Set();const o=new MutationObserver(()=>seen.add(q("[role=status]").textContent));o.observe(q("[role=status]"),{childList:true,characterData:true,subtree:true});for(const t of ["se","sea","seat"])await type(q("input"),t);await wait(300);o.disconnect();return [...seen].join("|")==="Searching for: seat"})()',
          ],
          [
            'The first value is there at once',
            '(async()=>{const box=document.createElement("div");document.body.append(box);const Probe=()=>React.createElement("i",null,useDelayed("ready",5000));const root=createRoot(box);flushSync(()=>root.render(React.createElement(Probe)));const ok=box.textContent==="ready";root.unmount();box.remove();return ok})()',
          ],
        ],
        hint: 'Start with `useState(value)`. In the effect, set a timer and return `() => clearTimeout(timer)`. List value and ms as dependencies.',
        takeaway:
          'Name the behavior, not the mechanism. Every effect that starts something should stop it.',
        docs: reactDocs('learn/reusing-logic-with-custom-hooks'),
      }),
      lab({
        id: 'ui-optimistic',
        title: 'Update first, then recover',
        minutes: 11,
        why: 'A like button that waits for the server feels broken on a train. Show the change right away, and put it back if the save fails.',
        steps: [
          'Change the screen first. Remember that a save is running.',
          'If the save fails, undo the change and tell the person. Silent rollbacks look like a bug.',
          'Block a second click while the first save runs, or decide which one wins. Never leave the button stuck.',
        ],
        example: `click       ♥ Liked       (at once)
server ok   ♥ Liked
server no   ♡ Like        “Couldn’t save. Try again.”`,
        task: 'On click, switch between Like and Liked at once and set aria-pressed. Ignore clicks while a save runs. If save(liked) fails, go back to the earlier state and show “Couldn’t save. Try again.” in an alert. Clear the alert on the next click.',
        starter: `let online = true
function save(liked) {
  return new Promise((done, fail) =>
    setTimeout(() => online ? done() : fail(Error('Offline')), 40))
}

function App() {
  const [liked, setLiked] = useState(false)
  async function toggle() {
    await save(!liked)
    setLiked(!liked)
  }
  return <main>
    <button aria-pressed={liked} onClick={toggle}>{liked ? 'Liked' : 'Like'}</button>
    <label><input type="checkbox" onChange={e => { online = !e.target.checked }} /> Offline</label>
  </main>
}`,
        solution: `let online = true
function save(liked) {
  return new Promise((done, fail) =>
    setTimeout(() => online ? done() : fail(Error('Offline')), 40))
}

function App() {
  const [liked, setLiked] = useState(false)
  const [error, setError] = useState('')
  const saving = useRef(false)
  async function toggle() {
    if (saving.current) return
    saving.current = true
    setError('')
    setLiked(!liked)
    try {
      await save(!liked)
    } catch {
      setLiked(liked)
      setError('Couldn’t save. Try again.')
    } finally {
      saving.current = false
    }
  }
  return <main>
    <button aria-pressed={liked} onClick={toggle}>{liked ? 'Liked' : 'Like'}</button>
    <label><input type="checkbox" onChange={e => { online = !e.target.checked }} /> Offline</label>
    {error && <p role="alert">{error}</p>}
  </main>
}`,
        tests: [
          [
            'The change shows before the save ends',
            '(async()=>{online=true;const b=q("button");b.click();await wait(12);const now=b.textContent;await wait(90);return now==="Liked"&&b.textContent==="Liked"&&b.getAttribute("aria-pressed")==="true"&&!q("[role=alert]")})()',
          ],
          [
            'A failed save goes back and says so',
            '(async()=>{online=false;const b=q("button");b.click();await wait(12);const now=b.textContent;await wait(90);return now==="Like"&&b.textContent==="Liked"&&q("[role=alert]")?.textContent.includes("Couldn")})()',
          ],
          [
            'The next try works and clears the message',
            '(async()=>{online=true;const b=q("button");b.click();await wait(12);const cleared=!q("[role=alert]");await wait(90);return cleared&&b.textContent==="Like"})()',
          ],
          [
            'A second click during a save is ignored',
            '(async()=>{const b=q("button");b.click();await wait(12);b.click();await wait(140);return b.textContent==="Liked"})()',
          ],
        ],
        hint: 'Use a ref for “a save is running,” since a state value would not change until the next render. Put `saving.current = false` in `finally`.',
        takeaway: 'Being optimistic is a promise to clean up. Plan the failure first.',
        challenge: 'Would you use this pattern for “Transfer $500”?',
        model:
          'No. Showing success before the bank confirms would mislead someone about their money. I would disable the button, show that the transfer is running and wait for the real result. The optimistic pattern fits small, reversible actions that almost always succeed.',
        docs: reactDocs('reference/react/useOptimistic'),
      }),
      lab({
        id: 'ui-boundary',
        title: 'Contain a crash',
        minutes: 9,
        why: 'One broken chart takes the whole dashboard down to a blank page. An error boundary keeps the damage inside one panel.',
        steps: [
          'If a component throws while rendering, React removes the tree up to the nearest error boundary. Without one, it removes everything.',
          'A boundary is a class with `static getDerivedStateFromError`. Function components have no built-in equivalent.',
          'It does not catch errors in event handlers or after an `await`, unless they happen inside a `startTransition` from `useTransition`. Handle the others where they happen.',
        ],
        example: `<Boundary>
  <Chart />     // throws → only this panel changes
</Boundary>
<Notes />       // still here`,
        task: 'Finish Boundary. When a child throws, show “This panel couldn’t load.” and a Retry button. Retry renders the children again. Wrap only the Chart, so Notes stays visible.',
        starter: `let broken = true
function Chart() {
  if (broken) throw Error('No data')
  return <p>Chart ready</p>
}
class Boundary extends React.Component {
  render() {
    return this.props.children
  }
}
function App() {
  return <main>
    <Chart />
    <p>Notes</p>
  </main>
}`,
        solution: `let broken = true
function Chart() {
  if (broken) throw Error('No data')
  return <p>Chart ready</p>
}
class Boundary extends React.Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return <div role="alert">
      <p>This panel couldn’t load.</p>
      <button onClick={() => { this.setState({ failed: false }) }}>Retry</button>
    </div>
  }
}
function App() {
  return <main>
    <Boundary><Chart /></Boundary>
    <p>Notes</p>
  </main>
}`,
        tests: [
          [
            'The rest of the page survives',
            'document.querySelector("#root").textContent.includes("Notes")&&document.querySelector("#root").textContent.includes("This panel couldn")',
          ],
          [
            'Retry while it is still broken shows the message again',
            '(async()=>{await click(q("button"));return document.querySelector("#root").textContent.includes("This panel couldn")&&!!q("button")})()',
          ],
          [
            'Retry works once the cause is fixed',
            '(async()=>{broken=false;await click(q("button"));const t=document.querySelector("#root").textContent;return t.includes("Chart ready")&&t.includes("Notes")&&!t.includes("couldn")})()',
          ],
        ],
        hint: 'Return `{ failed: true }` from `static getDerivedStateFromError`. Retry sets `failed` back to false.',
        takeaway: 'Put a boundary around each part that can fail on its own.',
        challenge: 'Where would you place boundaries in a dashboard with six panels?',
        model:
          'One around each panel, so one failure leaves five working. One more around the whole page as a last resort, with a reload button. I would report each error with the panel’s name and the release version, and avoid retrying in a loop.',
        docs: reactDocs('reference/react/Component'),
      }),
      lab({
        id: 'ui-memo',
        title: 'Stop a wasted render',
        minutes: 10,
        why: 'Typing a note feels slow because every letter renders 500 rows again, even though no row changed.',
        steps: [
          'By default, when a component renders, its children render too. `React.memo` skips a child when its props are the same as last time.',
          'A new function or object on every render counts as a new prop. `useCallback` keeps the same function between renders.',
          'Measure first. Memoizing cheap components adds code for little gain. Moving the typing state into its own small component can solve it without any memo.',
        ],
        example: `const Row = React.memo(function Row({ item, onPick }) { … })
const pick = useCallback(id => setPicked(id), [])
<Row item={item} onPick={pick} />`,
        task: 'Typing in the note must not render any Row again. Picking a row still works and renders only the rows whose picked value changed. Keep the render counter in Row.',
        starter: `let renders = 0
const items = [1, 2, 3, 4]
function Row({ id, picked, onPick }) {
  renders++
  return <li><button aria-pressed={picked} onClick={() => onPick(id)}>Item {id}</button></li>
}

function App() {
  const [note, setNote] = useState('')
  const [picked, setPicked] = useState(null)
  const pick = id => setPicked(id)
  return <main>
    <input aria-label="Note" value={note} onChange={e => setNote(e.target.value)} />
    <ul>{items.map(id => <Row key={id} id={id} picked={id === picked} onPick={pick} />)}</ul>
  </main>
}`,
        solution: `let renders = 0
const items = [1, 2, 3, 4]
const Row = React.memo(function Row({ id, picked, onPick }) {
  renders++
  return <li><button aria-pressed={picked} onClick={() => onPick(id)}>Item {id}</button></li>
})

function App() {
  const [note, setNote] = useState('')
  const [picked, setPicked] = useState(null)
  const pick = useCallback(id => setPicked(id), [])
  return <main>
    <input aria-label="Note" value={note} onChange={e => setNote(e.target.value)} />
    <ul>{items.map(id => <Row key={id} id={id} picked={id === picked} onPick={pick} />)}</ul>
  </main>
}`,
        tests: [
          ['Each row renders at first', 'renders>=4&&qa("li button").length===4'],
          [
            'Typing renders no rows',
            '(async()=>{renders=0;await type(q("input"),"a");await type(q("input"),"ab");return renders===0&&q("input").value==="ab"})()',
          ],
          [
            'Picking renders one row',
            '(async()=>{renders=0;await click(qa("li button")[1]);return renders===1&&qa("li button")[1].getAttribute("aria-pressed")==="true"})()',
          ],
          [
            'Changing the pick renders two rows',
            '(async()=>{renders=0;await click(qa("li button")[3]);return renders===2&&qa("li button").map(b=>b.getAttribute("aria-pressed")).join()==="false,false,false,true"})()',
          ],
        ],
        hint: 'Wrap Row in `React.memo`. Then ask which prop is still new every time App renders.',
        takeaway: 'Memo works only when every prop stays the same. Check them all.',
        challenge: 'Your teammate’s build uses React Compiler. What would you still check?',
        model:
          'The compiler adds much of this memoization for code that follows the Rules of React, so I would not write it by hand first. I would still profile the slow interaction. If the list is long, rendering fewer rows helps more than memoizing thousands of them.',
        docs: reactDocs('reference/react/memo'),
      }),
      lab({
        id: 'ui-autocomplete',
        title: 'Build an autocomplete',
        minutes: 18,
        why: 'This is one of the most common UI rounds. It combines filtering, a popup, keyboard control and words for people who cannot see the list.',
        steps: [
          'Focus stays in the input. `aria-activedescendant` points at the highlighted option, so a screen reader announces it without moving focus.',
          'The input has `role="combobox"`, `aria-expanded` and `aria-controls`. The popup is a `listbox` with `option` children that have IDs.',
          'Down and Up move the highlight and wrap. Enter chooses. Escape closes. Typing opens the list again and clears the highlight.',
        ],
        example: `<input role="combobox" aria-expanded={true}
  aria-controls="cities" aria-activedescendant="city-0" />
<ul role="listbox" id="cities">
  <li role="option" id="city-0" aria-selected={true}>Lima</li>
</ul>`,
        task: 'Show the cities that contain the typed text, ignoring case. Show no list for blank text or no matches. Support ArrowDown, ArrowUp, Enter, Escape and clicking. The highlight wraps at both ends. Choosing a city fills the input and closes the list. Enter with nothing highlighted does nothing.',
        starter: `const cities = ['Lima', 'Lisbon', 'Berlin', 'Oslo']

function App() {
  const [text, setText] = useState('')
  const found = cities.filter(c => c.includes(text))
  return <main>
    <label>City <input value={text} onChange={e => setText(e.target.value)} /></label>
    <ul>{found.map(c => <li key={c}>{c}</li>)}</ul>
  </main>
}`,
        solution: `const cities = ['Lima', 'Lisbon', 'Berlin', 'Oslo']

function App() {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const term = text.trim().toLowerCase()
  const found = term ? cities.filter(c => c.toLowerCase().includes(term)) : []
  const shown = open && found.length > 0
  function choose(city) {
    setText(city)
    setOpen(false)
    setActive(-1)
  }
  function edit(e) {
    setText(e.target.value)
    setOpen(true)
    setActive(-1)
  }
  function onKeyDown(e) {
    if (e.key === 'Escape') {
      setOpen(false)
      setActive(-1)
    } else if (e.key === 'ArrowDown' && found.length) {
      e.preventDefault()
      setOpen(true)
      setActive((active + 1) % found.length)
    } else if (e.key === 'ArrowUp' && found.length) {
      e.preventDefault()
      setOpen(true)
      setActive(active <= 0 ? found.length - 1 : active - 1)
    } else if (e.key === 'Enter' && shown && active >= 0) {
      e.preventDefault()
      choose(found[active])
    }
  }
  return <main>
    <label>City <input
      role="combobox"
      aria-expanded={shown}
      aria-controls="cities"
      aria-autocomplete="list"
      aria-activedescendant={shown && active >= 0 ? 'city-' + active : undefined}
      autoComplete="off"
      value={text}
      onChange={edit}
      onKeyDown={onKeyDown}
      onBlur={() => { setOpen(false); setActive(-1) }}
    /></label>
    {shown && <ul role="listbox" id="cities" aria-label="Cities">
      {found.map((c, i) => <li
        key={c}
        id={'city-' + i}
        role="option"
        aria-selected={i === active}
        style={{ background: i === active ? '#ded9ff' : undefined }}
        onMouseDown={e => e.preventDefault()}
        onClick={() => choose(c)}
      >{c}</li>)}
    </ul>}
  </main>
}`,
        tests: [
          [
            'Starts closed, then opens with matches in any case',
            '(async()=>{const i=q("input");const shut=!q("[role=listbox]")&&i.getAttribute("role")==="combobox"&&i.getAttribute("aria-expanded")==="false";await type(i,"LI");return shut&&i.getAttribute("aria-expanded")==="true"&&qa("[role=option]").map(o=>o.textContent).join()==="Lima,Lisbon,Berlin"&&q("[role=listbox]").id===i.getAttribute("aria-controls")})()',
          ],
          [
            'Enter with no highlight does nothing',
            `(async()=>{${press}await press(q('input'),'Enter');return q('input').value==='LI'&&!!q('[role=listbox]')&&!q('input').getAttribute('aria-activedescendant')})()`,
          ],
          [
            'Down highlights the first option and links it to the input',
            `(async()=>{${press}await press(q('input'),'ArrowDown');const o=qa('[role=option]')[0];return !!o.id&&q('input').getAttribute('aria-activedescendant')===o.id&&o.getAttribute('aria-selected')==='true'&&qa('[aria-selected=true]').length===1})()`,
          ],
          [
            'The highlight wraps at both ends and Enter chooses',
            `(async()=>{${press}const on=n=>qa('[role=option]')[n].getAttribute('aria-selected')==='true';await press(q('input'),'ArrowUp');const last=on(2);await press(q('input'),'ArrowDown');const first=on(0);await press(q('input'),'ArrowUp');await press(q('input'),'Enter');return last&&first&&q('input').value==='Berlin'&&!q('[role=listbox]')&&q('input').getAttribute('aria-expanded')==='false'})()`,
          ],
          [
            'Escape closes and keeps the text',
            `(async()=>{${press}await type(q('input'),'o');const open=!!q('[role=listbox]');await press(q('input'),'Escape');return open&&!q('[role=listbox]')&&q('input').value==='o'})()`,
          ],
          [
            'Clicking an option chooses it',
            '(async()=>{await type(q("input"),"os");await click(qa("[role=option]")[0]);return q("input").value==="Oslo"&&!q("[role=listbox]")})()',
          ],
          [
            'Typing again clears the old highlight',
            `(async()=>{${press}await type(q('input'),'l');await press(q('input'),'ArrowDown');await type(q('input'),'li');return !q('input').getAttribute('aria-activedescendant')&&!q('[aria-selected=true]')})()`,
          ],
          [
            'Blank text and no matches show no list',
            '(async()=>{await type(q("input"),"zzz");const none=!q("[role=listbox]")&&q("input").getAttribute("aria-expanded")==="false";await type(q("input"),"   ");return none&&!q("[role=listbox]")})()',
          ],
        ],
        hint: 'Keep three things in state: text, open and the highlighted position (-1 for none). Everything else follows from them. Close the list on blur, and call `preventDefault` on an option’s mousedown so that a click keeps the focus.',
        takeaway: 'Settle the states and keys on paper first. The code then writes itself.',
        challenge: 'Now the cities come from a server. Name four things you would add.',
        model:
          'I would wait for a pause in typing, cancel or ignore older requests, and show loading and error states without closing the list. I would announce the number of results in a live region. I would also cap the list, say when there are more results, and cache recent searches for a short time.',
        docs: aria('combobox/'),
      }),
    ],
  },
]
