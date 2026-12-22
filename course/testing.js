import { decision } from './workshop.js'

const js = (l) => ({ mode: 'js', ...l })

export default [
  {
    id: 'testing',
    since: '3.2.0',
    title: 'Testing & debugging',
    summary: 'Find a cause instead of guessing, and write tests that fail for the right reason.',
    milestone: 'Take a bug report to a fix, with a test that keeps it fixed.',
    lessons: [
      decision({
        id: 'test-method',
        title: 'Debug with a method',
        minutes: 5,
        why: 'Changing things until it works sometimes works. You won’t know why, and the bug comes back.',
        steps: [
          'Make it happen again, with the fewest steps you can find.',
          'Read the whole error and the first line of your own code that it names.',
          'Guess one cause. Think of a check that would prove you wrong, and do that check.',
          'Change one thing at a time. Then write a test that fails without your fix.',
        ],
        example: `Report    “Checkout is broken”
Repeat    Only with a discount code, only on the second click
Guess     The first click’s request is still running
Check     Network panel: two requests, the second returns 409
Cause     The button isn’t disabled while saving`,
        task: 'Users say that totals are sometimes wrong. You can’t reproduce it. What do you do first?',
        options: [
          [
            'Get one real wrong order and compare its input with a correct one.',
            'A concrete case turns “sometimes” into a difference that you can test, such as a discount or a currency.',
          ],
          [
            'Rewrite the total calculation, since it’s old and nobody likes it.',
            'You might fix it or add a second bug. Without a failing case, you can’t tell.',
          ],
          [
            'Add extra logging to every function in the checkout and wait for new reports.',
            'It may help later. You already have affected orders, so start with the evidence you have.',
          ],
        ],
        correct: 0,
        hint: '“Sometimes” means that something differs. How do you find out what?',
        takeaway: 'Reproduce, read, guess once, check. Then change one thing.',
        challenge: 'Describe a bug you fixed. What was your first guess, and what proved it wrong?',
        model:
          'Dates in a report were off by one for some customers. I first blamed the export. When I compared a good and a bad row, every bad one came from a time zone west of London. The date was parsed as midnight UTC and shown in local time. I parsed the parts as a local date and added a test that runs in two time zones.',
      }),
      js({
        id: 'test-assert',
        title: 'Write a test that can fail',
        minutes: 8,
        why: 'A test that passes for broken code is worse than none, because people trust it.',
        steps: [
          'Arrange the input, act once, then check the result. One idea per test.',
          'Test the edges: empty, one, the exact limit, just past the limit.',
          'Break the code on purpose. If your tests still pass, they’re not testing that part.',
        ],
        example: `const cases = [
  { input: [], want: 0 },
  { input: [5], want: 5 },
  { input: [5, 7], want: 12 },
]
cases.every((c) => sum(c.input) === c.want)`,
        task: 'Shipping is free from $50. Below that it costs $5, and an empty cart costs 0. Fill the cases list so that your tests pass for correct code and catch every broken version.',
        starter: `// Each case: { total, want }
const cases = [
  { total: 80, want: 0 },
]

const passes = (shipping) => cases.every((c) => shipping(c.total) === c.want)

const correct = (total) => (total === 0 || total >= 50 ? 0 : 5)
const result = passes(correct)`,
        solution: `// Each case: { total, want }
const cases = [
  { total: 0, want: 0 },
  { total: 1, want: 5 },
  { total: 49.99, want: 5 },
  { total: 50, want: 0 },
  { total: 80, want: 0 },
]

const passes = (shipping) => cases.every((c) => shipping(c.total) === c.want)

const correct = (total) => (total === 0 || total >= 50 ? 0 : 5)
const result = passes(correct)`,
        tests: [
          ['Your cases pass for correct code', 'passes(t=>t===0||t>=50?0:5)===true'],
          ['They catch free shipping for everyone', 'passes(()=>0)===false'],
          ['They catch “over 50” instead of “from 50”', 'passes(t=>t===0||t>50?0:5)===false'],
          ['They catch a charge on an empty cart', 'passes(t=>t>=50?0:5)===false'],
          ['They catch a limit that rounds', 'passes(t=>t===0||Math.round(t)>=50?0:5)===false'],
        ],
        hint: 'Add one case for each rule and one on each side of the limit: 49.99 and 50.',
        takeaway: 'Test the limit itself and both sides of it. Then break the code to see the test fail.',
        docs: 'https://nodejs.org/api/test.html',
      }),
      decision({
        id: 'test-level',
        title: 'Choose the cheapest test that catches it',
        minutes: 5,
        why: 'A team had 400 browser tests that took 50 minutes. People stopped waiting for them and merged anyway.',
        steps: [
          'A unit test checks one piece of logic in milliseconds. Use many for rules and edge cases.',
          'An integration test checks parts working together, such as a form with its validation or a query with a real database.',
          'An end-to-end test drives the real app in a browser. Keep a few for the paths that earn money.',
        ],
        example: `Tax is rounded per line         → unit
The form shows server errors    → integration
A new customer can pay          → end to end`,
        task: 'A discount has 14 rules. How do you test it?',
        options: [
          [
            'Write 14 browser tests, because only those show what a customer really sees.',
            'They’d be slow and break for unrelated reasons. The rules don’t need a browser.',
          ],
          [
            'Cover the 14 rules with unit tests, and check one discount in a browser test.',
            'The rules run in milliseconds, and one full run proves that the page uses them.',
          ],
          [
            'Replace the discount module with a fake in all tests, so that they never break.',
            'Then nothing tests the discount. Fake what you don’t own, not what you’re checking.',
          ],
        ],
        correct: 1,
        hint: 'Which part changes 14 times, and which part has to work once?',
        takeaway: 'Test rules low, connections in the middle and a few key journeys at the top.',
        challenge: 'Your team’s test run takes 50 minutes. What’s your plan?',
        model:
          'I’d list the slowest tests and what each one protects. Rules tested through the browser move down to unit tests. I’d keep about ten journeys, such as sign-up and payment, and run them in parallel. Tests that fail at random get fixed or removed within a week. My goal would be an answer in under ten minutes.',
        docs: 'https://playwright.dev/docs/best-practices',
      }),
      js({
        id: 'test-flaky',
        title: 'Fix a test that fails at random',
        minutes: 8,
        why: 'After the third random failure, people press “run again” without reading. The next real bug goes out.',
        steps: [
          'Random failures come from time, order, shared data, the network or chance.',
          'Don’t wait a fixed time. Wait for the thing you need, up to a limit.',
          'Pass the clock in as an argument, so that a test can choose the time.',
        ],
        example: `// Flaky: 200 ms is enough on your laptop, not on a busy server
await wait(200); check()

// Steady: continues as soon as it's true
await until(() => list.length === 3)`,
        task: 'Write until(check, limit). Try check about every 5 ms and finish as soon as it returns true. After limit milliseconds, throw an Error with the text "Timed out".',
        starter: `const wait = (ms) => new Promise((done) => setTimeout(done, ms))

async function until(check, limit = 1000) {
  await wait(50)
  return check()
}

const start = Date.now()
const result = until(() => Date.now() - start > 80).then(() => 'ready')`,
        solution: `const wait = (ms) => new Promise((done) => setTimeout(done, ms))

async function until(check, limit = 1000) {
  const end = Date.now() + limit
  while (!(await check())) {
    if (Date.now() > end) throw new Error('Timed out')
    await wait(5)
  }
}

const start = Date.now()
const result = until(() => Date.now() - start > 80).then(() => 'ready')`,
        tests: [
          [
            'Waits until the check is true',
            '(async()=>{let ok=false;setTimeout(()=>ok=true,90);await until(()=>ok,800);return ok})()',
          ],
          [
            'Continues right away when it’s already true',
            '(async()=>{const t=Date.now();await until(()=>true);return Date.now()-t<30})()',
          ],
          [
            'Gives up with a clear error',
            '(async()=>{const t=Date.now();try{await until(()=>false,60);return false}catch(e){return /Timed out/.test(e.message)&&Date.now()-t<500}})()',
          ],
          [
            'Accepts an async check',
            '(async()=>{let n=0;await until(async()=>++n>=3,800);return n===3})()',
          ],
        ],
        hint: 'Loop while the check is false. In each turn, compare the time with the end, then wait briefly.',
        takeaway: 'Wait for a condition, not for a duration, and give up with a clear message.',
      }),
      {
        id: 'test-access',
        mode: 'html',
        title: 'Test like someone with a keyboard',
        minutes: 8,
        why: 'Automated tools find some accessibility problems. Many of the worst ones take 30 seconds with the Tab key.',
        steps: [
          'Put the mouse away. Can you reach every control, see where you are and activate it?',
          'Use a real `<button>`. A `<div>` with a click handler can’t be reached or announced.',
          'An icon needs a text name. An error needs to be connected to its field.',
        ],
        example: `<button type="button" aria-label="Remove Mug">×</button>

<input id="code" aria-describedby="code-error" aria-invalid="true">
<p id="code-error">Use 6 digits</p>`,
        task: 'Fix the cart row. The × must be a real button named “Remove Mug”. The input needs a visible label, “Quantity”. The row should still disappear after a click.',
        starter: `<div id="row">
  <strong>Mug</strong>
  <input id="qty" value="1">
  <div id="remove">×</div>
</div>
<script>
  document.querySelector('#remove').addEventListener('click', () => {
    document.querySelector('#row').remove()
  })
</script>`,
        solution: `<div id="row">
  <strong>Mug</strong>
  <label for="qty">Quantity</label>
  <input id="qty" value="1">
  <button id="remove" type="button" aria-label="Remove Mug">×</button>
</div>
<script>
  document.querySelector('#remove').addEventListener('click', () => {
    document.querySelector('#row').remove()
  })
</script>`,
        tests: [
          ['The × is a real button', 'q("#row button")!==null'],
          [
            'Its name is Remove Mug',
            '(()=>{const b=q("#row button").cloneNode(true);b.querySelectorAll("[aria-hidden=true]").forEach(x=>x.remove());return (b.getAttribute("aria-label")||b.textContent).replace(/\\s+/g," ").trim()==="Remove Mug"})()',
          ],
          [
            'The input has the label Quantity',
            '/^quantity:?$/i.test(q("#qty").labels[0]?.textContent.replace(/\\s+/g," ").trim())',
          ],
          ['You can see the label', 'q("#qty").labels[0].getBoundingClientRect().width>10'],
          [
            'Click still removes the row',
            '(async()=>{await click(q("#row button"));return q("#row")===null})()',
          ],
        ],
        hint: 'Change `<div id="remove">` to a button and keep the id. Add `<label for="qty">`.',
        takeaway: 'Real controls and real labels give you keyboard and screen reader support for free.',
        docs: 'https://www.w3.org/WAI/test-evaluate/preliminary/',
      },
      decision({
        id: 'test-bisect',
        title: 'Find the change that broke it',
        minutes: 5,
        why: 'It worked on Monday. There have been 64 commits since. You can find the one that broke it in six checks.',
        steps: [
          'Take one version that works and one that doesn’t. Test the one in the middle.',
          'Half of the commits are ruled out each time: 64, 32, 16, 8, 4, 2, 1.',
          '`git bisect start`, `git bisect bad`, `git bisect good <commit>`. Git picks each middle one for you.',
          '`git bisect run <command>` does all of it, if your command fails for the bug.',
        ],
        example: `git bisect start
git bisect bad                 # now is broken
git bisect good monday-tag     # this worked
git bisect run npm test -- cart.test.js
# → 4f1c9e2 is the first bad commit`,
        task: 'Bisect lands on a commit that upgrades a library and touches 300 lines. Production is broken right now. What’s next?',
        options: [
          [
            'Revert that commit, confirm that production recovers, then find the cause calmly.',
            'The revert is a known good state. You can test the upgrade again without pressure.',
          ],
          [
            'Read all 300 lines until you understand the exact cause, then write a careful fix.',
            'You should understand it, but customers are waiting while you read.',
          ],
          [
            'Ask the author to fix it, since they know the change best.',
            'They may help, but they could be asleep. Restoring service doesn’t need them.',
          ],
        ],
        correct: 0,
        hint: 'Which step helps customers soonest?',
        takeaway: 'Halve the search, restore service, then explain the cause.',
        challenge: 'The revert conflicts with newer commits. What now?',
        model:
          'I’d check whether we can redeploy the last good build instead, because that needs no merge. If newer commits changed the database, that may not be safe, so I’d ask someone who knows them. Otherwise I’d make a small fix on top of the current version and have one person review it. I’d write down the time of each step for the review later.',
        docs: 'https://git-scm.com/docs/git-bisect',
      }),
      js({
        id: 'test-report',
        title: 'From bug report to regression test',
        minutes: 10,
        why: 'Reviewers trust a fix that comes with a test. This is also a common debugging round: broken code, a report and 30 minutes.',
        steps: [
          'Turn the report into an input and an expected output.',
          'Read the code with that input. Write down each value.',
          'Fix the cause. Then look for the same mistake close by.',
        ],
        example: `Report   “My January report includes a sale from February 1.”
Input    from 2027-01-01, to 2027-02-01
Want     The end day is not included
Cause    day <= to should be day < to`,
        task: 'The report says: “Our June total is missing the 1st, and two calls in a row give different totals.” Fix monthTotal. It adds the sales of one month, such as "2027-06", and must not change its input.',
        starter: `function monthTotal(sales, month) {
  let total = 0
  const sorted = sales.sort((a, b) => a.day.localeCompare(b.day))
  while (sorted.length) {
    const sale = sorted.shift()
    if (sale.day > month + '-01' && sale.day < month + '-31') total += sale.amount
  }
  return total
}

const june = [
  { day: '2027-06-01', amount: 10 },
  { day: '2027-06-30', amount: 5 },
  { day: '2027-07-01', amount: 99 },
]
const result = [monthTotal(june, '2027-06'), monthTotal(june, '2027-06')]`,
        solution: `function monthTotal(sales, month) {
  return sales
    .filter((sale) => sale.day.startsWith(month + '-'))
    .reduce((total, sale) => total + sale.amount, 0)
}

const june = [
  { day: '2027-06-01', amount: 10 },
  { day: '2027-06-30', amount: 5 },
  { day: '2027-07-01', amount: 99 },
]
const result = [monthTotal(june, '2027-06'), monthTotal(june, '2027-06')]`,
        tests: [
          ['Includes the first day', 'monthTotal([{day:"2027-06-01",amount:10}],"2027-06")===10'],
          [
            'Two calls give the same total',
            '(()=>{const s=[{day:"2027-06-02",amount:4}];return monthTotal(s,"2027-06")===4&&monthTotal(s,"2027-06")===4&&s.length===1})()',
          ],
          [
            'Includes the 31st, the same mistake at the other end',
            'monthTotal([{day:"2027-07-31",amount:7}],"2027-07")===7',
          ],
          [
            'Leaves other months out',
            'monthTotal([{day:"2027-07-01",amount:9},{day:"2026-06-10",amount:9}],"2027-06")===0',
          ],
          [
            'Keeps the order of the input',
            '(()=>{const s=[{day:"2027-06-09",amount:1},{day:"2027-06-02",amount:1}];monthTotal(s,"2027-06");return s[0].day==="2027-06-09"})()',
          ],
        ],
        hint: '`sort` and `shift` both change the list that was passed in. You need neither of them for a sum.',
        takeaway: 'Reproduce with one input, fix the cause, check its neighbors and keep the test.',
      }),
    ],
  },
]
