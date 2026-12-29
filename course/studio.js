import { decision } from './workshop.js'
const accessDocs = 'https://www.w3.org/WAI/test-evaluate/involving-users/'
const tokensDocs = 'https://www.designtokens.org/tr/2025.10/format/'
const dialogDocs = 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/'

const studio = {
  id: 'studio',
  title: 'Creative prototypes & design systems',
  summary: 'Pick the right prototype, test it with people and turn it into a reusable interaction.',
  milestone: 'Make a defensible decision about graduating a prototype into the shared library.',
  lessons: [
    decision({
      id: 'studio-scope',
      title: 'Choose what a prototype must prove',
      minutes: 5,
      why: 'A designer proposes a command palette for a large editor. The open question is whether people discover it and can recover from a wrong choice.',
      steps: [
        'Name one observable task. Define what a participant should be able to do without coaching.',
        'Use a sketch to test language, a clickable mock for navigation or a coded prototype for timing and focus.',
        'Fake expensive dependencies with labeled sample data. State what the prototype does and does not prove.',
      ],
      example:
        'Task    Find Export, then cancel without losing work\nRisk    Keyboard focus jumps away from the editor\nReal    Tab, Escape, focus return\nMocked  File export',
      task: 'Which prototype can answer whether keyboard users can cancel and return to their last control?',
      options: [
        [
          'An autoplay video with a cursor moving through every step of the flow.',
          'People cannot try their own key sequence in a video.',
        ],
        [
          'A coded dialog with real focus behavior and a simulated export.',
          'Keyboard behavior is the uncertain part. A working export service can wait.',
        ],
        [
          'A working export endpoint with no interface.',
          'An endpoint cannot show what happens to keyboard focus.',
        ],
      ],
      correct: 1,
      hint: 'Make the risky interaction real first.',
      takeaway: 'Build the cheapest thing that can answer the actual question.',
      challenge: 'Write a short test prompt that avoids describing the controls.',
      model:
        'You want a copy of your design. Start exporting it, then change your mind and return to editing. Talk me through anything you hesitate over.',
      docs: accessDocs,
    }),
    {
      mode: 'html',
      id: 'studio-dialog',
      title: 'Prototype a keyboard-safe dialog',
      minutes: 10,
      why: 'After canceling a preview, a keyboard user should be back on the button that opened it. A native modal dialog handles much of the focus behavior for you.',
      steps: [
        'Label the dialog from its visible heading with `aria-labelledby`. Keep the native close button inside it.',
        'Call `showModal()` from the trigger. Opening a modal this way keeps the background out of the current interaction.',
        'Use `close()` to dismiss it. Browsers usually return focus to the element that had it. Safari may not focus a clicked button, so also call `trigger.focus()` in the close event. Check Escape manually in the preview.',
      ],
      example: 'trigger.onclick = () => panel.showModal()\npanel.onclose = () => trigger.focus()',
      task: 'Connect Preview and Cancel. Use a modal dialog labeled by the heading with id title. After closing, return focus to Preview.',
      starter: `<button id="launch">Preview</button>
<dialog>
  <h2 id="title">Export design</h2>
  <button id="cancel">Cancel</button>
</dialog>
<script>
  const panel = document.querySelector('dialog')
  const trigger = document.querySelector('#launch')
  // Wire up the buttons and restore focus
</script>`,
      solution: `<button id="launch">Preview</button>
<dialog aria-labelledby="title">
  <h2 id="title">Export design</h2>
  <button id="cancel">Cancel</button>
</dialog>
<script>
  const panel = document.querySelector('dialog')
  const trigger = document.querySelector('#launch')
  trigger.onclick = () => panel.showModal()
  document.querySelector('#cancel').onclick = () => panel.close()
  panel.onclose = () => trigger.focus()
</script>`,
      tests: [
        [
          'The dialog starts closed and points to its heading',
          `!q('dialog').open&&q('dialog').getAttribute('aria-labelledby')==='title'&&q('dialog #title').textContent.trim().length>0`,
        ],
        // A sandboxed background frame in WebKit can suppress focus without a user gesture.
        // Verify the interaction contract here and test keyboard focus in the visible preview too.
        [
          'Preview opens a modal containing Cancel',
          `(async()=>{await click(q('#launch'));return q('dialog').matches(':modal')&&q('dialog').contains(q('#cancel'))})()`,
        ],
        [
          'Cancel closes and requests focus on Preview',
          `(async()=>{
           const launch=q('#launch'),original=launch.focus
           let requested=false
           launch.focus=function(...args){requested=true;return original.apply(this,args)}
           try {
             await click(q('#cancel'))
             const panel=q('dialog')
             if(panel.open) return false
             // Browsers may defer native close events in hidden frames.
             // Exercise the handler directly only after real dismissal.
             if(!requested && document.activeElement!==launch) panel.dispatchEvent(new Event('close'))
             return requested || document.activeElement===launch
           }finally { launch.focus=original }
         })()`,
        ],
      ],
      hint: 'Use `trigger.onclick = () => panel.showModal()`. Set `panel.onclose` once. Use `trigger.focus()` inside it.',
      takeaway: 'When the temporary surface disappears, restore the user’s place.',
      docs: dialogDocs,
    },
    decision({
      id: 'studio-motion',
      title: 'Design motion with a quiet alternative',
      minutes: 5,
      why: 'A prototype slides an entire dashboard in after every filter change. It looks polished in a demo and feels exhausting in everyday use.',
      steps: [
        'Decide what needs to be noticed. Often a count and a stable layout are enough.',
        'Make the static result complete and readable. Add short motion only when the user has no reduced-motion preference.',
        'Test both settings, repeated interactions and keyboard focus. Avoid waiting for animation events before enabling controls.',
      ],
      example:
        '@media (prefers-reduced-motion: no-preference) {\n  .card { transition: opacity 140ms ease-out }\n}',
      task: 'The animation is the only sign that a card moved. Which revision works across motion preferences?',
      options: [
        [
          'Shorten the same full-screen slide for every user.',
          'Fast movement can still be uncomfortable and the result still depends on motion.',
        ],
        [
          'Keep the motion but hide the animation setting from the settings menu.',
          'This ignores a preference the browser already makes available.',
        ],
        [
          'Update and announce the status. Make any movement optional.',
          'State and status convey the change even if the animation never runs.',
        ],
      ],
      correct: 2,
      hint: 'Imagine the first and last frame with nothing between them.',
      takeaway: 'Motion can help someone follow a change. The result should stand on its own.',
      challenge: 'Describe how you would test the quiet version.',
      model:
        'I would turn on reduced motion, move a card by keyboard, verify the new column and one announcement, then repeat quickly and confirm focus stays usable.',
      docs: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion',
    }),
    {
      mode: 'react',
      id: 'studio-status',
      title: 'Give a prototype live feedback',
      minutes: 8,
      why: 'A click changes an icon. A screen reader user may hear nothing if the only feedback is visual.',
      steps: [
        'Keep a status region mounted before the first update. A native button already supports keyboard activation.',
        'Store the count in state and update from the previous value. Derive the label from the count.',
        'Update just the status text. Leave focus on the control and listen for repeated or missing announcements in a real screen reader.',
      ],
      example: '<span role="status">{message}</span>',
      task: 'Build a Save button and a persistent role="status" element. Start at "0 saved". Each activation adds one. Keep the same status node and the same button.',
      starter: `function App() {
  return <button>Save</button>
}`,
      solution: `function App() {
  const [count,setCount]=useState(0)
  return <div>
    <button onClick={()=>setCount(n=>n+1)}>Save</button>
    <span role="status">{count} saved</span>
  </div>
}`,
      tests: [
        [
          'Button and status are present before the first click',
          `q('button').textContent.trim()==='Save'&&q('[role=status]').textContent.trim()==='0 saved'`,
        ],
        [
          'Two updates keep the same status node and button',
          `(async()=>{
          const b=q('button'),s=q('[role=status]')
          b.focus()
          const canFocus=document.activeElement===b
          await click(b)
          if(s.textContent.trim()!=='1 saved')return false
          await click(b)
          return s===q('[role=status]')&&s.textContent.trim()==='2 saved'&&b===q('button')&&(!canFocus||document.activeElement===b)
        })()`,
        ],
        ['One button and one status', `qa('button').length===1&&qa('[role=status]').length===1`],
      ],
      hint: '`const [count, setCount] = useState(0)` gives you the number and an updater. Put `setCount(n => n + 1)` in the click handler.',
      takeaway: 'A DOM check can verify the region. Actual announcements still need a listening test.',
      docs: 'https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html',
    },
    decision({
      id: 'studio-observe',
      title: 'Turn usability notes into a decision',
      minutes: 6,
      why: 'Four of five participants finish an export. Two ask what “commit” means. You need to show what happened without pretending a small study represents everyone.',
      steps: [
        'Separate observation from interpretation. Write what the person did and where they paused.',
        'Compare the pattern to the task goal and harm. A single severe failure can justify urgent action.',
        'Propose a small change, a follow-up task and a criterion for improvement. Include people who use assistive technology.',
      ],
      example:
        'Observed  Two people asked what “commit” means\nPossible cause  Label suggests a permanent change\nNext test  Compare “Save draft” with the existing label',
      task: 'How should you report this finding?',
      options: [
        [
          '“Two of five people asked what Commit means. We’ll test Save draft next.”',
          'This separates the observed signal from the proposed fix.',
        ],
        [
          '“40% of all customers misunderstand the platform, so we should rename Commit.”',
          'You observed five people in a specific task and cannot support a population claim.',
        ],
        [
          '“The label is fine because a majority finished.”',
          'Completion alone misses confusion and the severity of an unintended action.',
        ],
      ],
      correct: 0,
      hint: 'Use only evidence from the session, then propose a test.',
      takeaway: 'A useful research readout lets a team see both the evidence and its limits.',
      challenge: 'Give the designer one follow-up question for a participant.',
      model: 'What did you expect would happen when you chose that action?',
      docs: accessDocs,
    }),
    decision({
      id: 'studio-migration',
      title: 'Move a design token across products',
      minutes: 7,
      why: 'A palette color used by buttons is also used by charts. Changing the raw value could damage the contrast of a chart that nobody thought to test.',
      steps: [
        'Inventory consumers in design files and code. Distinguish a raw value, a semantic purpose and a component-specific reference.',
        'Create a purpose-based token, resolve it for each theme and map the component to it. Keep old names temporarily if existing consumers need them.',
        'Compare actual focus, contrast and disabled states. Provide migration instructions, a deprecation date and a way to measure remaining usage.',
      ],
      example:
        'palette.violet.600 → action.primary → button.background\npalette.violet.600 → chart.series.2\nGoal  Change actions while charts stay stable',
      task: 'A brand update should affect only primary actions. Which change has the smallest safe impact?',
      options: [
        [
          'Replace every violet literal across all products in one release.',
          'Equal colors can serve different purposes. This changes charts too.',
        ],
        [
          'Give each team a different hard-coded override.',
          'The teams will have to repeat the migration at the next refresh.',
        ],
        [
          'Remap the action token in each theme. Check component states.',
          'The action role changes independently and the chart mapping stays stable.',
        ],
      ],
      correct: 2,
      hint: 'Find the first reference shared by actions but not charts.',
      takeaway: 'Name tokens by purpose so a change can follow design intent.',
      challenge: 'Write a migration note that tells teams how to verify their update.',
      model:
        'Replace the old primary fill with action.primary. Compare light, dark, focus, disabled and high-contrast states. Report remaining legacy usages before the next major release.',
      docs: tokensDocs,
    }),
    decision({
      id: 'studio-graduate',
      title: 'Decide when a prototype becomes a component',
      minutes: 7,
      why: 'Three teams want the prototype’s new picker. Their data sizes and keyboard requirements differ. A shared component becomes a promise to support those teams.',
      steps: [
        'Collect the repeated user behavior and list the differences. Share the smallest stable behavior first.',
        'Agree with design on states and names. Document value, events, keyboard behavior, loading and recovery. Keep fetching outside the visual component.',
        'Pilot with two different consumers. Require a test matrix, named maintainer, release plan and way to roll back before broad adoption.',
      ],
      example:
        'Shared   input, active option, selection and focus\nProduct  data source, permissions, ranking and copy\nProof    keyboard, screen reader, empty state, 500 options',
      task: 'One team searches remotely, another filters locally. Which pilot contract gives you useful evidence?',
      options: [
        [
          'Place one team’s service credentials inside the browser component so both can search.',
          'A shared control cannot protect service credentials, and the other team has a different data source.',
        ],
        [
          'Pass in options and loading state, emit events and test both integrations.',
          'The boundary preserves one interaction while allowing two data sources.',
        ],
        [
          'Publish the exact demo as stable and collect problems later.',
          'A staged pilot can expose support needs before many teams depend on the API.',
        ],
      ],
      correct: 1,
      hint: 'Which behavior should be the same in both products?',
      takeaway: 'A reusable component needs evidence of fit, documentation and ownership.',
      challenge: 'Make the case to a skeptical engineering lead in three sentences.',
      model:
        'Both teams are solving the same keyboard and focus problems. We’ll share that logic and let them own their data. We’ll compare integration effort and accessibility defects in two pilots before committing everyone.',
      docs: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/',
    }),
  ],
}
export default [studio]
