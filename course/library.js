import { decision, round } from './workshop.js'
const code = (lesson) => ({ mode: 'js', ...lesson })
const lab = (lesson) => ({ mode: 'react', ...lesson })

export default [
  {
    id: 'library',
    since: '3.1.0',
    title: 'Component library depth',
    summary:
      'Design component APIs, resolve tokens, check contrast and change things without breaking teams.',
    milestone: 'Present a component API and defend it in a design system interview.',
    lessons: [
      code({
        id: 'lib-contrast',
        title: 'Calculate color contrast',
        minutes: 11,
        why: 'A brand team picks a light gray for text. “It’s hard to read” starts an argument. A number settles it.',
        steps: [
          'The Web Content Accessibility Guidelines (WCAG) ask for a contrast of at least 4.5 to 1 for normal text at level AA. Large text needs 3 to 1.',
          'Turn each channel from 0–255 into 0–1, then undo the screen’s curve. Add them up with the weights 0.2126 red, 0.7152 green and 0.0722 blue. The result is the relative luminance.',
          'The ratio is (lighter + 0.05) ÷ (darker + 0.05). It runs from 1 to 21.',
        ],
        example: `channel c = value / 255
c ≤ 0.04045   c / 12.92
otherwise     ((c + 0.055) / 1.055) ** 2.4

#767676 on white   4.54   passes for normal text
#777777 on white   4.48   fails`,
        task: 'Write contrast(a, b) for colors like #1a2b3c. Return the exact ratio. The order of the colors must not matter.',
        starter: `function contrast(a, b) {
  return 1
}
const result = contrast('#767676', '#ffffff').toFixed(2)`,
        solution: `function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}
const result = contrast('#767676', '#ffffff').toFixed(2)`,
        tests: [
          ['Black on white is 21', 'Math.abs(contrast("#000000","#ffffff")-21)<1e-6'],
          [
            '#767676 on white passes, #777777 fails',
            'contrast("#767676","#ffffff")>=4.5&&contrast("#777777","#ffffff")<4.5',
          ],
          ['The order does not matter', 'contrast("#123456","#fedcba")===contrast("#fedcba","#123456")'],
          ['The same color is 1', 'Math.abs(contrast("#4a90d9","#4a90d9")-1)<1e-9'],
          [
            'Green looks brighter than blue',
            'contrast("#00ff00","#000000")>15&&contrast("#0000ff","#000000")<2.5',
          ],
          ['Capital letters work', 'Math.abs(contrast("#FFFFFF","#000000")-21)<1e-6'],
        ],
        hint: 'Write a `luminance` helper for one color. `parseInt("ff", 16)` gives 255. Sort the two results so the lighter one comes first.',
        takeaway: 'Check contrast for each pair of text and background, in every theme.',
        challenge:
          'The ratio passes and someone still finds the text hard to read. What else could be wrong?',
        model:
          'The ratio does not consider thin strokes, small sizes, long lines or a busy photo behind the text. Hover, disabled and focus states may use other pairs. I would look at it on a real phone in daylight, at 200% zoom and in high contrast mode, and ask the person what they were trying to read.',
        docs: 'https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio',
      }),
      code({
        id: 'lib-tokens',
        title: 'Resolve token references',
        minutes: 10,
        why: 'A button uses `button.background`, which points to `color.action`, which points to `violet.600`. A build step has to follow the chain to a real value.',
        steps: [
          'Base tokens hold raw values. Semantic tokens say what a value is for. Component tokens are optional and point to semantic ones.',
          'Write a reference as `{color.action}`. Follow it until you reach a plain value.',
          'Watch for two mistakes: a name that does not exist, and a loop. Report the name, so people can fix it.',
        ],
        example: `{
  'violet.600': '#6d4aff',
  'color.action': '{violet.600}',
  'button.background': '{color.action}'
}
button.background → #6d4aff`,
        task: 'Write resolve(tokens, name). Follow references written as {other.name} and return the final value. Throw an Error whose message contains the name when a token is missing, and an Error whose message contains “loop” when references go in a circle.',
        starter: `function resolve(tokens, name) {
  return tokens[name]
}
const result = resolve({
  'violet.600': '#6d4aff',
  'color.action': '{violet.600}',
  'button.background': '{color.action}'
}, 'button.background')`,
        solution: `function resolve(tokens, name, seen = []) {
  if (seen.includes(name)) throw Error('Token loop: ' + [...seen, name].join(' → '))
  if (!Object.hasOwn(tokens, name)) throw Error('Unknown token: ' + name)
  const value = tokens[name]
  const next = typeof value === 'string' && value.match(/^\\{(.+)\\}$/)
  return next ? resolve(tokens, next[1], [...seen, name]) : value
}
const result = resolve({
  'violet.600': '#6d4aff',
  'color.action': '{violet.600}',
  'button.background': '{color.action}'
}, 'button.background')`,
        tests: [
          ['Follows two references', 'result==="#6d4aff"'],
          ['Returns a plain value, including 0', 'resolve({"space.0":0,gap:"{space.0}"},"gap")===0'],
          [
            'Names the missing token',
            '(()=>{try{resolve({a:"{color.gone}"},"a");return false}catch(e){return e.message.includes("color.gone")}})()',
          ],
          [
            'Reports a loop',
            '(()=>{try{resolve({a:"{b}",b:"{a}"},"a");return false}catch(e){return /loop/i.test(e.message)}})()',
          ],
          [
            'Reports a token that points to itself',
            '(()=>{try{resolve({a:"{a}"},"a");return false}catch(e){return /loop/i.test(e.message)}})()',
          ],
          [
            'Built-in names are not tokens',
            '(()=>{try{resolve({},"constructor");return false}catch(e){return e.message.includes("constructor")}})()',
          ],
        ],
        hint: 'Pass a list of the names you have visited to the next call. If the name is already in it, you have a loop.',
        takeaway: 'Let components point to meaning, and let one place decide the value.',
        docs: 'https://www.designtokens.org/tr/2025.10/format/',
      }),
      lab({
        id: 'lib-compound',
        title: 'Compose a component from parts',
        minutes: 13,
        why: 'An accordion with 14 props still cannot put an icon in one title. When people compose the parts themselves, they can fill them with anything.',
        steps: [
          'The parent holds the shared state and provides it through context. The parts read it, so nobody has to pass it along.',
          'The people who use it decide the order and the content. The library keeps the behavior and the accessibility links.',
          'Throw a clear error when a part is used outside its parent. That saves a teammate an hour.',
        ],
        example: `<Accordion>
  <Item id="ship" title={<>Shipping <Badge /></>}>
    Two days
  </Item>
</Accordion>`,
        task: 'Finish Item with the context. Only one item is open at a time, and clicking an open item closes it. The title is a button inside an h3, with aria-expanded and aria-controls pointing to its content. An Item outside an Accordion throws “Item must be inside Accordion”.',
        starter: `const AccordionContext = React.createContext(null)
function Accordion({ children }) {
  const [open, setOpen] = useState(null)
  return <div>{children}</div>
}
function Item({ id, title, children }) {
  return <section>
    <h3>{title}</h3>
    <div>{children}</div>
  </section>
}

function App() {
  return <Accordion>
    <Item id="ship" title="Shipping">Two days</Item>
    <Item id="back" title={<>Returns <em>free</em></>}>Within 30 days</Item>
  </Accordion>
}`,
        solution: `const AccordionContext = React.createContext(null)
function Accordion({ children }) {
  const [open, setOpen] = useState(null)
  return <AccordionContext value={{ open, setOpen }}>
    <div>{children}</div>
  </AccordionContext>
}
function Item({ id, title, children }) {
  const group = React.useContext(AccordionContext)
  if (!group) throw Error('Item must be inside Accordion')
  const shown = group.open === id
  return <section>
    <h3>
      <button
        aria-expanded={shown}
        aria-controls={'content-' + id}
        onClick={() => group.setOpen(shown ? null : id)}
      >{title}</button>
    </h3>
    <div id={'content-' + id} hidden={!shown}>{children}</div>
  </section>
}

function App() {
  return <Accordion>
    <Item id="ship" title="Shipping">Two days</Item>
    <Item id="back" title={<>Returns <em>free</em></>}>Within 30 days</Item>
  </Accordion>
}`,
        tests: [
          [
            'Starts closed, with each title as a button in a heading',
            'qa("h3 button").length===2&&qa("h3 button").every(b=>b.getAttribute("aria-expanded")==="false")&&!!q("h3 button em")',
          ],
          [
            'Opens the content that the button controls',
            '(async()=>{const b=qa("h3 button")[0];await click(b);const c=document.getElementById(b.getAttribute("aria-controls"));return b.getAttribute("aria-expanded")==="true"&&c.textContent==="Two days"&&c.offsetParent!==null})()',
          ],
          [
            'Opening another item closes the first',
            '(async()=>{const [a,b]=qa("h3 button");await click(b);const first=document.getElementById(a.getAttribute("aria-controls"));return a.getAttribute("aria-expanded")==="false"&&b.getAttribute("aria-expanded")==="true"&&(!first||first.offsetParent===null)})()',
          ],
          [
            'Clicking an open item closes it',
            '(async()=>{const b=qa("h3 button")[1];await click(b);return b.getAttribute("aria-expanded")==="false"})()',
          ],
          [
            'An item outside gives a clear error',
            '(async()=>{const box=document.createElement("div");let message="";const root=createRoot(box,{onUncaughtError:e=>{message=e.message}});try{flushSync(()=>root.render(React.createElement(Item,{id:"x",title:"X"},"x")))}catch(e){message=e.message}await wait(20);root.unmount();return message.includes("Item must be inside Accordion")})()',
          ],
        ],
        hint: 'Provide `{ open, setOpen }` from Accordion. In Item, read it with `React.useContext`. In React 19 you can render the context itself as the provider.',
        takeaway: 'Share behavior through the parent. Let people own the content.',
        challenge: 'When is one component with a few props the better choice?',
        model:
          'When every use looks the same and the content is plain text, an `items` list is shorter and harder to get wrong. I would start there. Once two teams ask for different content in the title, composition is cheaper than adding a prop for each request. I would check existing use before I choose.',
        docs: 'https://react.dev/reference/react/createContext',
      }),
      lab({
        id: 'lib-controlled',
        title: 'Support controlled and uncontrolled use',
        minutes: 11,
        why: 'One team wants a switch that just works. Another needs to hold its value in a form. A shared component should serve both, as `<input>` does.',
        steps: [
          'Uncontrolled: the component keeps its own state and starts from `defaultOn`.',
          'Controlled: the parent passes `on`. The component shows that value and only asks for a change with `onChange`.',
          'Decide with `on !== undefined`, because `false` is a real value. In both cases, call `onChange` with the next value.',
        ],
        example: `<Switch defaultOn label="Sound" />
<Switch on={muted} onChange={setMuted} label="Mute" />`,
        task: 'Finish Switch. Without on, it manages itself from defaultOn. With on, it always shows on and never changes by itself. Both call onChange with the next value if it is given. Use a button with role="switch" and aria-checked.',
        starter: `function Switch({ on, defaultOn = false, onChange, label }) {
  const [own, setOwn] = useState(on || defaultOn)
  return <button role="switch" aria-checked={own} onClick={() => setOwn(!own)}>{label}</button>
}

const log = []
function App() {
  const [muted, setMuted] = useState(false)
  return <main>
    <Switch defaultOn label="Sound" onChange={v => log.push(v)} />
    <Switch on={muted} onChange={setMuted} label="Mute" />
    <Switch on={false} label="Locked" />
    <p role="status">{muted ? 'Muted' : 'Audible'}</p>
  </main>
}`,
        solution: `function Switch({ on, defaultOn = false, onChange, label }) {
  const [own, setOwn] = useState(defaultOn)
  const controlled = on !== undefined
  const value = controlled ? on : own
  function toggle() {
    if (!controlled) setOwn(!value)
    onChange?.(!value)
  }
  return <button role="switch" aria-checked={value} onClick={toggle}>{label}</button>
}

const log = []
function App() {
  const [muted, setMuted] = useState(false)
  return <main>
    <Switch defaultOn label="Sound" onChange={v => log.push(v)} />
    <Switch on={muted} onChange={setMuted} label="Mute" />
    <Switch on={false} label="Locked" />
    <p role="status">{muted ? 'Muted' : 'Audible'}</p>
  </main>
}`,
        tests: [
          [
            'Starts from defaultOn or on',
            'qa("[role=switch]").map(s=>s.getAttribute("aria-checked")).join()==="true,false,false"',
          ],
          [
            'Uncontrolled use changes itself and reports the next value',
            '(async()=>{await click(qa("[role=switch]")[0]);await click(qa("[role=switch]")[0]);return log.join()==="false,true"&&qa("[role=switch]")[0].getAttribute("aria-checked")==="true"})()',
          ],
          [
            'Controlled use follows the parent',
            '(async()=>{await click(qa("[role=switch]")[1]);return qa("[role=switch]")[1].getAttribute("aria-checked")==="true"&&q("[role=status]").textContent==="Muted"})()',
          ],
          [
            'A fixed value never moves',
            '(async()=>{await click(qa("[role=switch]")[2]);return qa("[role=switch]")[2].getAttribute("aria-checked")==="false"})()',
          ],
        ],
        hint: 'Work out one `value` first: `on !== undefined ? on : own`. Show it and use it to calculate the next one.',
        takeaway: 'One source of truth at a time: the parent’s value if there is one, your own if not.',
        docs: 'https://react.dev/learn/sharing-state-between-components',
      }),
      decision({
        id: 'lib-version',
        title: 'Name a breaking change',
        minutes: 6,
        why: 'You rename a prop, tidy the spacing and fix a focus bug. Forty teams depend on you. The version number tells them how careful to be.',
        steps: [
          'Semantic Versioning: a major release may break existing use, a minor one adds something, a patch fixes something.',
          'In a component library, the contract is more than the props. It includes the HTML, the accessible names, the tokens and any size that people rely on.',
          'Before you remove something, add the new way, mark the old one as deprecated, offer an automatic change and give a date.',
        ],
        example:
          '4.6  adds “tone”, keeps “color”, warns in development\n4.6  codemod: color="red" → tone="danger"\n…    watch how many uses of “color” are left\n5.0  removes “color”',
        task: 'You change the Button’s default height from 40 to 44 pixels. No prop changes. What do you release?',
        options: [
          [
            'A patch, because the code people wrote still compiles.',
            'Toolbars and tables may shift in 40 products after a routine update.',
          ],
          [
            'A minor release with the new size as an option, and the default in the next major.',
            'Teams can move when they are ready. The change that affects everyone is announced.',
          ],
          [
            'A major release today, with no option to keep the old height for now.',
            'The number is honest, but teams that cannot update their layouts miss every other fix.',
          ],
        ],
        correct: 1,
        hint: 'What would a team notice if it updated without reading the notes?',
        takeaway: 'If an update can surprise a product, treat it as breaking.',
        challenge: 'Write the release note for the new height.',
        model:
          'Button: a new 44-pixel size that is easier to tap. Add `size="comfortable"` to use it today. It becomes the default in version 5, planned for March. Check toolbars and table rows, where the extra 4 pixels may wrap. To keep 40 pixels after that, set `size="compact"`. The guide has screenshots of both.',
        docs: 'https://semver.org/',
      }),
      decision({
        id: 'lib-measure',
        title: 'Measure a design system honestly',
        minutes: 6,
        why: 'A chart says that 85% of teams “use the design system.” One of those teams imports a single icon.',
        steps: [
          'Say what counts. Coverage is the share of buttons, fields or screens that come from the library, not the number of installs.',
          'Look at the workarounds: overridden styles, copies of components, old versions. They show what the library lacks.',
          'Add results that people outside the team care about, such as accessibility bugs or the time to build a form. Ask teams how it feels, too.',
        ],
        example:
          'Installed          85% of teams\nFields from us     41% of all form fields\nOverrides          212, of which 130 change density\nField a11y bugs    9 per 100 fields (custom 31)',
        task: 'You have one quarter. What do these numbers suggest?',
        options: [
          [
            'Announce 85% adoption and start on a new chart component.',
            'The large number hides that most form fields are still custom.',
          ],
          [
            'Block every release that uses an override until the team removes it.',
            'The overrides tell you about a missing feature. Blocking them hides it and costs you trust.',
          ],
          [
            'Add a dense option to fields, then help teams move their forms.',
            'Most overrides ask for density, coverage is low, and your fields have fewer accessibility bugs.',
          ],
        ],
        correct: 2,
        hint: 'What are the 130 overrides asking for?',
        takeaway: 'Overrides are feedback. Count them, read them, then build what they ask for.',
        challenge: 'A director asks why the company needs a design system team. Answer in 30 seconds.',
        model:
          'Our form fields have about a third of the accessibility bugs of custom ones, and each fix reaches every team in one update. Today 41% of fields benefit. The next quarter is about moving more forms over, starting with a dense layout, because 130 of our 212 overrides change density. I will bring you the coverage and the bug count at the end.',
      }),
      round({
        id: 'lib-round',
        title: 'Mock round: design a Select API',
        why: 'Design system interviews often ask you to design a component on paper. They want to see how you weigh flexibility, simplicity and accessibility.',
        steps: [
          'Set the timer. Write short examples of how someone would use the component, then talk through them.',
          'Mark what you covered in the scoring list.',
          'You pass with at least half of the points in every answer.',
        ],
        example:
          'Start with use, not with the inside:\n\n<Select label="Country" options={countries} … />\n\nThen test it with the hardest real case you know.',
        task: 'Your company needs one Select component for 40 product teams. Some lists have 4 options, some have 400.',
        prompts: [
          {
            ask: 'What do you want to know first?',
            minutes: 4,
            points: [
              'Asked about real uses: how many options, search, groups, several choices',
              'Asked who will use it and how much front-end experience they have',
              'Considered the native select element first',
              'Asked about phones, forms and languages',
            ],
            model:
              'I would collect ten selects from our products and sort them. How many options do they have? Who needs search, icons or several choices? Does the native element cover the simple ones? It works on phones and in forms without any help. How comfortable are the teams with React? I would leave several choices out of the first version if only two teams need them.',
          },
          {
            ask: 'Write the code a team would use for the simple case and for a harder one.',
            minutes: 7,
            points: [
              'Kept the simple case to a few props, with a required label',
              'Supported controlled and uncontrolled use',
              'Let people change how an option looks without rebuilding the behavior',
              'Avoided a separate boolean prop for each variation',
            ],
            model:
              '`<Select label="Size" options={sizes} defaultValue="m" name="size" />` covers most uses. For control, pass `value` and `onChange`. For a custom option, compose it: `<Select label="Owner"><Option value="ana"><Avatar /> Ana</Option></Select>`. The label is required, so nobody forgets it. `status="error"` with a `message` replaces a row of booleans.',
          },
          {
            ask: 'How does it work for someone who uses a keyboard or a screen reader?',
            minutes: 5,
            points: [
              'Described the keys: arrows, Enter, Escape and typing to find an option',
              'Connected the label, help text and error to the control',
              'Described where the focus goes on opening and closing',
              'Planned tests with real assistive technology',
            ],
            model:
              'It follows the combobox pattern. The arrows move, Enter chooses, Escape closes and typing jumps to an option. The focus stays on the control, and the active option is announced. Help and error text are linked with aria-describedby. After choosing, the focus is still on the control. Automated checks run on each change, and we test each release with VoiceOver and NVDA.',
          },
          {
            ask: 'A team needs a “Create new” row in the list, by next week. What do you do?',
            minutes: 4,
            points: [
              'Asked about the need behind the request',
              'Offered something that unblocks them now',
              'Checked whether other teams need the same',
              'Explained how it would become part of the library',
            ],
            model:
              'I would ask when people need it and what happens after they click. This week they could put a “Create new” button next to the select, which is also easier to find. If three teams want it in the list, I would write a short proposal for a footer slot, with its keyboard behavior, and build it together with them. I would not add a one-off prop that we have to support forever.',
          },
        ],
        hint: 'Write how it is used before you explain how it works. Then try your own API with the 400-option case.',
        takeaway: 'Make the common case short, the hard case possible and the label required.',
        docs: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/',
      }),
    ],
  },
]
