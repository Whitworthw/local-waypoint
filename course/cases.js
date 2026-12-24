import { decision, round } from './workshop.js'
const code = (lesson) => ({ mode: 'js', ...lesson })

export default [
  {
    id: 'cases',
    since: '3.1.0',
    title: 'Customer engineering cases',
    summary: 'Break down a vague problem, tame messy data and keep a customer’s trust.',
    milestone: 'Lead a customer case, from the first question to a plan both sides accept.',
    lessons: [
      decision({
        id: 'case-break',
        title: 'Break down a vague goal',
        minutes: 7,
        why: 'A hospital says, “We want to reduce waiting times.” Decomposition interviews give you a goal like this and watch how you turn it into work.',
        steps: [
          'Say who waits, for what, and when it hurts. Draw the steps they go through.',
          'For each step, ask how long it takes, which data exists and who can change it.',
          'Choose one step where data, authority and effect meet. Describe the smallest thing that would help next month.',
        ],
        example:
          'Arrive → register → wait → nurse → wait → doctor → leave\n                    12 min          74 min\nData     times for each step, but only on paper after 8 p.m.\nPeople   shift lead decides who goes where',
        task: 'Where do you start?',
        options: [
          [
            'Predict tomorrow’s patient numbers with a machine learning model first.',
            'It could help later. It does not tell anyone what to do about the 74 minutes.',
          ],
          [
            'Build a new registration app, because every visit starts there.',
            'Registration comes first in the line, but the first wait is the short one.',
          ],
          [
            'Study the 74-minute wait with the shift lead and the timed records.',
            'It is the longest wait, there is some data, and the shift lead can act on what you learn.',
          ],
        ],
        correct: 2,
        hint: 'Where do time, data and someone who can act come together?',
        takeaway: 'Draw the steps, find the longest wait, then ask who can change it.',
        challenge: 'Take “We want fewer late deliveries” and break it down in two minutes.',
        model:
          'Late compared with what: the first promise or an updated one? A delivery is ordered, packed, picked up, driven and handed over. I would measure the delay in each step for last month’s late ones. If most of them leave the warehouse late, routes are not the problem. I would then spend a morning with the packing lead and test one change on a single dock for two weeks.',
      }),
      code({
        id: 'case-csv',
        title: 'Clean a customer’s file',
        minutes: 13,
        why: 'The customer sends an export. It has spaces, mixed capitals, empty lines, a repeated person and an amount written as “1,200.50”. This is a normal Tuesday.',
        steps: [
          'Decide what makes a row usable. Keep the rejected rows with a reason, so the customer can fix them.',
          'Normalize before you compare. Trim spaces and change emails to lowercase, or duplicates will slip through.',
          'Ask before you guess. “1.200” is one thing in Berlin and another in Boston. Files split by “;” often use a decimal comma.',
        ],
        example: `email;amount
 Ana@Example.com ;1,200.50     → ana@example.com, 1200.5
ana@example.com;80             → line 3: duplicate
ben@example.com;abc            → line 4: amount`,
        task: 'Write clean(text). The customer confirmed that commas group thousands and a dot marks decimals. The first line is a header and columns are split by “;”. Skip blank lines. Return { rows, problems }. A row is { email, amount } with a trimmed lowercase email and a number without commas. A problem is { line, reason }, where line counts from 1 with the header as line 1. The reasons, checked in this order, are "email" (no @), "amount" (not a number or empty) and "duplicate" (the email was already accepted).',
        starter: `function clean(text) {
  const rows = text.split('\\n').slice(1).map(line => {
    const [email, amount] = line.split(';')
    return { email, amount: Number(amount) }
  })
  return { rows, problems: [] }
}
const file = \`email;amount
 Ana@Example.com ;1,200.50
ana@example.com;80

ben@example.com;abc
kim@example.com;0\`
const result = clean(file)`,
        solution: `function clean(text) {
  const rows = []
  const problems = []
  const seen = new Set()
  text.split(/\\r?\\n/).forEach((raw, i) => {
    if (i === 0 || !raw.trim()) return
    const line = i + 1
    const [first = '', second = ''] = raw.split(';')
    const email = first.trim().toLowerCase()
    const digits = second.trim().replaceAll(',', '')
    const amount = Number(digits)
    if (!email.includes('@')) problems.push({ line, reason: 'email' })
    else if (digits === '' || !Number.isFinite(amount)) problems.push({ line, reason: 'amount' })
    else if (seen.has(email)) problems.push({ line, reason: 'duplicate' })
    else {
      seen.add(email)
      rows.push({ email, amount })
    }
  })
  return { rows, problems }
}
const file = \`email;amount
 Ana@Example.com ;1,200.50
ana@example.com;80

ben@example.com;abc
kim@example.com;0\`
const result = clean(file)`,
        tests: [
          [
            'Cleans emails and amounts',
            'result.rows.map(r=>r.email+r.amount).join()==="ana@example.com1200.5,kim@example.com0"&&typeof result.rows[0].amount==="number"',
          ],
          [
            'Reports problems by the line in the file',
            'result.problems.map(p=>p.line+p.reason).join()==="3duplicate,5amount"',
          ],
          [
            'An empty amount is a problem, not zero',
            '(()=>{const r=clean("email;amount\\na@b.co;\\nc@d.co");return r.rows.length===0&&r.problems.map(p=>p.line+p.reason).join()==="2amount,3amount"})()',
          ],
          [
            'Checks the amount before the duplicate, and the whole amount',
            '(()=>{const r=clean("email;amount\\na@b.co;5\\na@b.co;x\\nc@d.co;80 EUR\\n  \\nd@d.co;1,200,300");return r.problems.map(p=>p.line+p.reason).join()==="3amount,4amount"&&r.rows[1].amount===1200300})()',
          ],
          ['Checks the email first', 'clean("email;amount\\nnobody;abc").problems[0].reason==="email"'],
          [
            'A rejected row does not block a later good one',
            '(()=>{const r=clean("email;amount\\na@b.co;x\\na@b.co;5");return r.rows.length===1&&r.rows[0].amount===5&&r.problems.length===1})()',
          ],
          [
            'Works with Windows line endings and no data',
            '(()=>{const r=clean("email;amount\\r\\na@b.co;7\\r\\n");const e=clean("email;amount");return r.rows[0].amount===7&&r.problems.length===0&&e.rows.length===0&&e.problems.length===0})()',
          ],
        ],
        hint: '`Number("")` is 0, so test for the empty text first. Add an email to the set only when you accept the row.',
        takeaway: 'Never drop a row in silence. Return the good data and a list to fix.',
        challenge: 'The real file is 4 GB. What changes?',
        model:
          'I would read it line by line as a stream and write results as I go. The set of emails may not fit in memory, so I would load the rows into a database table and find duplicates there. I would run the first 10,000 lines, show the customer the problems and agree on the rules before the full run. Each run gets an ID so that I can repeat it safely.',
      }),
      code({
        id: 'case-sync',
        title: 'Compare two systems',
        minutes: 11,
        why: 'A customer’s staff list has to match your product. Someone joined, someone changed teams and someone left. You need a plan of changes before you touch anything.',
        steps: [
          'Match records by an ID that does not change. Names and emails do.',
          'Sort the differences into add, update and remove. Leave equal records alone.',
          'Show the plan first. If it removes far more people than usual, stop and ask. The export may be incomplete.',
        ],
        example: `theirs   1 Ana (Sales)   3 Kim (Support)
ours     1 Ana (Design)  2 Ben (Sales)
plan     add 3 · update 1 · remove 2`,
        task: 'Write plan(theirs, ours). Each record is { id, name, team }. Return { add, update, remove }. add and update hold the records from theirs, and remove holds IDs from ours. Only include an update if the name or team differs. Keep the order of the source lists.',
        starter: `function plan(theirs, ours) {
  return { add: theirs, update: [], remove: ours.map(p => p.id) }
}
const result = plan(
  [{ id: 1, name: 'Ana', team: 'Sales' }, { id: 3, name: 'Kim', team: 'Support' }],
  [{ id: 1, name: 'Ana', team: 'Design' }, { id: 2, name: 'Ben', team: 'Sales' }]
)`,
        solution: `function plan(theirs, ours) {
  const have = new Map(ours.map(p => [p.id, p]))
  const want = new Set(theirs.map(p => p.id))
  return {
    add: theirs.filter(p => !have.has(p.id)),
    update: theirs.filter(p => {
      const old = have.get(p.id)
      return old && (old.name !== p.name || old.team !== p.team)
    }),
    remove: ours.filter(p => !want.has(p.id)).map(p => p.id)
  }
}
const result = plan(
  [{ id: 1, name: 'Ana', team: 'Sales' }, { id: 3, name: 'Kim', team: 'Support' }],
  [{ id: 1, name: 'Ana', team: 'Design' }, { id: 2, name: 'Ben', team: 'Sales' }]
)`,
        tests: [
          [
            'Finds each kind of change',
            'result.add.map(p=>p.id).join()==="3"&&result.update.length===1&&result.update[0].team==="Sales"&&result.remove.length===1&&result.remove[0]===2',
          ],
          [
            'Equal records need no change',
            '(()=>{const p=plan([{id:1,name:"A",team:"X"}],[{team:"X",name:"A",id:1}]);return !p.add.length&&!p.update.length&&!p.remove.length})()',
          ],
          [
            'A new name is an update',
            'plan([{id:1,name:"Anna",team:"X"}],[{id:1,name:"Ana",team:"X"}]).update.length===1',
          ],
          [
            'Works with an empty side',
            'plan([],[{id:5,name:"A",team:"X"}]).remove.join()==="5"&&plan([{id:5,name:"A",team:"X"}],[]).add.length===1',
          ],
          [
            'An ID of 0 is a real ID',
            '(()=>{const p=plan([{id:0,name:"A",team:"X"}],[{id:0,name:"A",team:"Y"}]);return p.update.length===1&&p.add.length===0})()',
          ],
          [
            'Handles 20,000 records quickly',
            '(()=>{const a=Array.from({length:20000},(_,i)=>({id:i,name:"n",team:"t"}));const t=performance.now();const p=plan(a,a.slice(1));return p.add.length===1&&performance.now()-t<600})()',
          ],
        ],
        hint: 'Put our records in a `Map` by ID and their IDs in a `Set`. Each question is then one quick lookup.',
        takeaway: 'Plan, show, then apply. An empty export must never remove everyone.',
        challenge: 'The plan wants to remove 4,000 of 5,000 people. What should your tool do?',
        model:
          'It should stop and change nothing. A limit, such as 5% removals, holds the plan and sends it to a named person on both sides with the numbers and a sample. The likely reason is a broken or filtered export. When someone confirms a real change, we deactivate accounts first and delete them later, so that a mistake can be undone.',
      }),
      decision({
        id: 'case-sql',
        title: 'Spot a join that counts twice',
        minutes: 8,
        why: 'Revenue in the new report is 40% higher than in the old one. Nobody sold anything extra. The query joined two tables and repeated rows.',
        steps: [
          'A join returns one row for each matching pair. An order with three shipments becomes three rows.',
          'If you then add up the order amount, you count it three times.',
          'Group the detail table down to one row per order before you join, or check only whether a match exists. Compare row counts before and after the join.',
        ],
        example:
          'SELECT SUM(o.amount)\nFROM orders o\nJOIN shipments s ON s.order_id = o.id\n\norder 7  $100  three shipments  →  counted as $300\norder 8   $50  no shipment      →  missing',
        task: 'The report should show the revenue of orders with at least one shipment. Which query is right?',
        options: [
          [
            'SELECT SUM(amount) FROM orders o WHERE EXISTS (SELECT 1 FROM shipments s WHERE s.order_id = o.id)',
            'Each order is counted once, if at least one shipment exists.',
          ],
          [
            'SELECT SUM(DISTINCT o.amount) FROM orders o JOIN shipments s ON s.order_id = o.id',
            'Two different orders of $100 would now count as one. DISTINCT works on the amount, not on the order.',
          ],
          [
            'SELECT SUM(o.amount) FROM orders o LEFT JOIN shipments s ON s.order_id = o.id',
            'It still repeats order 7 and now adds order 8, which has no shipment.',
          ],
        ],
        correct: 0,
        hint: 'How many rows does order 7 have in each query?',
        takeaway: 'Before you add up numbers, know what one row stands for.',
        challenge: 'How do you tell the customer that last month’s report was wrong?',
        model:
          'I would call them before I send the new numbers. Last month’s revenue report counted orders with several shipments more than once. The total was about 40% too high. The orders themselves are correct. Here is the fixed report, and the check that now compares it with your accounting total each night. Who used the old number, and can I help you correct it?',
        docs: 'https://www.postgresql.org/docs/current/functions-subquery.html',
      }),
      decision({
        id: 'case-push',
        title: 'Say no to a risky request',
        minutes: 6,
        why: 'The customer’s sponsor asks you to switch the pilot on for everyone tomorrow, before the board meeting. The safety check is not finished.',
        steps: [
          'Find out what they need. It is often something to show, more than the switch itself.',
          'Describe the risk in their terms: who could be hurt, what it would cost and how likely it is.',
          'Offer something real that you can deliver by the same time, and say what has to be true for the rest.',
        ],
        example:
          'Request   on for 3,000 people tomorrow\nNeed      show progress to the board\nRisk      wrong dose advice in 2 of 200 test cases\nOffer     live demo with 20 trained staff, results so far, date',
        task: 'Which answer protects the patients and the relationship?',
        options: [
          [
            '“Our process doesn’t allow that. You’ll have to wait for approval.”',
            'It is a no without a reason. They will look for a way around you.',
          ],
          [
            '“OK, we’ll turn it on tonight and watch it closely over the weekend.”',
            'You know that it gives wrong dose advice. Watching does not protect the first patient.',
          ],
          [
            '“2 of 200 answers were unsafe. We can show the board a live demo instead.”',
            'You share the fact that matters and give them something strong for the meeting.',
          ],
        ],
        correct: 2,
        hint: 'What does the sponsor need by tomorrow?',
        takeaway: 'Say the risk plainly, then bring an offer that meets the real need.',
        challenge: 'The sponsor goes over your head to your manager. What do you do?',
        model:
          'I would tell my manager first, with the two unsafe answers in writing, the offer I made and what I need from them. I would tell the sponsor that I have shared it, so nobody is surprised. If my manager wants to go ahead, I would ask who at the customer’s side accepts the risk for patients, and I would not switch it on without the clinical lead’s approval.',
      }),
      decision({
        id: 'case-sso',
        title: 'Talk through single sign-on',
        minutes: 7,
        why: 'The pilot went well. Then the customer’s IT team asks, “Do you support SSO and SCIM?” The contract waits for your answer.',
        steps: [
          'With single sign-on (SSO), people sign in with their company account. SAML and OpenID Connect are two common standards for it.',
          'OAuth lets an app act for someone with limited rights. OpenID Connect adds sign-in on top of it.',
          'SCIM creates, updates and turns off accounts automatically. Your app still has to end open sessions and decide what each person may do.',
        ],
        example:
          'Kim opens your app\n→ your app sends Kim to the company’s sign-in page\n→ Kim signs in there, with a second factor\n→ a signed response comes back, and you verify it\n→ your app finds Kim’s account and role',
        task: 'A customer uses SSO without SCIM. Someone leaves on Monday, and IT turns off the company account. What do you tell IT?',
        options: [
          [
            '“You’re done. Without a company account, nobody can use our app.”',
            'New sign-ins stop. A session that is already open may last for days.',
          ],
          [
            '“An open session lasts until it ends. Let’s shorten it, or add SCIM and end sessions with it.”',
            'You name the gap and give two ways to make it smaller.',
          ],
          [
            '“The person’s password still works in our app, so please reset it today.”',
            'With SSO, your app should not hold a password for them at all.',
          ],
        ],
        correct: 1,
        hint: 'Which door does turning off the account close? Which one may still be open?',
        takeaway:
          'SSO controls who gets in. Session length, and SCIM that also ends sessions, control who stays in.',
        challenge: 'Explain SSO to the head of operations in four sentences.',
        model:
          'Your staff use the account they already have, so there is no extra password to forget. Your IT team keeps control, because their rules for passwords and second factors apply here too. When someone leaves, IT turns off one account and that person can no longer sign in. To end open sessions quickly and turn off the account in our app as well, we set up one more connection with your team.',
        docs: 'https://openid.net/developers/how-connect-works/',
      }),
      decision({
        id: 'case-private',
        title: 'Plan a deployment inside the customer’s network',
        minutes: 7,
        why: 'A hospital wants your product, but patient data may not leave its own network. “We’ll run it in our cloud” is no longer an answer.',
        steps: [
          'Ask what must stay, where, and why: a law, a contract or a habit. Get the rule in writing from the person who owns it.',
          'Compare the options: your cloud in their region, a separate copy for them, their own cloud account or their own servers. Each step gives them more control and gives you less to see.',
          'Plan for the day after: updates, logs without patient data, backups, who gets called at night and how you get access when they approve it.',
        ],
        example:
          'Question          Answer from the hospital\nWhat must stay?   names, notes, images\nWhich rule?       contract, section 4, owned by Dr. Osei\nMay logs leave?   counts and error codes only\nWho updates?      their team, once a month',
        task: 'It will run on their servers. What do you settle before the first install?',
        options: [
          [
            'How updates and error reports will work when you cannot log in.',
            'In your own cloud, you can look and fix. Here you need an agreed way to do both.',
          ],
          [
            'Which extra features might convince them to choose your cloud.',
            'They gave you a firm rule. Selling against it costs time and trust.',
          ],
          [
            'Nothing special, since the software is the same as in your cloud.',
            'The code may be the same. The network, the updates and the support are not.',
          ],
        ],
        correct: 0,
        hint: 'What do you rely on in your own cloud that will be missing there?',
        takeaway: 'Installing it is one day. Plan for updates and for finding out what is wrong.',
        challenge: 'The customer reports an error, but you may not see any data. How do you help?',
        model:
          'I ask for the error code, the time and the version, which they can send without patient data. We agreed on a diagnostic report that leaves out names and notes, and they read it before they send it. I try to repeat the problem here with made-up records. If that fails, we look at it together on a call, using test data on their screen. Afterward, I add whatever was missing to the report.',
      }),
      round({
        id: 'case-round',
        title: 'Mock round: a customer in trouble',
        why: 'Customer engineering interviews put you in the room with a worried customer. You need to be calm, precise and honest about what you don’t know.',
        steps: [
          'Set the timer and answer out loud, as if the customer were listening.',
          'Mark the points you covered.',
          'You pass with at least half of the points in every answer.',
        ],
        example:
          'Listen → repeat back → separate facts from guesses → next step with a time\n\n“Here’s what we know, what we don’t, and when you’ll hear from me.”',
        task: 'A shop with 200 stores uses your product to send orders to its warehouse. Since Monday, some orders never arrive.',
        prompts: [
          {
            ask: 'It is the first call. The operations director is angry. What do you say and ask?',
            minutes: 5,
            points: [
              'Acknowledged the effect on their business in one or two sentences',
              'Asked for an example order with its number and time',
              'Asked how many orders and which stores are affected',
              'Gave a time for the next update',
            ],
            model:
              'I’m sorry. Missing orders mean empty shelves in your stores, so we’ll treat this as urgent. To find it quickly, can you give me two or three missing order numbers with the time they were placed? Is it all stores or only some? How are the stores coping today? I’ll look into these orders now and call you at 11:30, even if I don’t have the answer yet.',
          },
          {
            ask: 'How do you find out where the orders are lost?',
            minutes: 6,
            points: [
              'Followed one order through each step',
              'Compared affected orders with ones that arrived',
              'Checked what changed around Monday',
              'Looked at both sides of the connection before blaming either',
            ],
            model:
              'I would take one missing order and follow its ID: created in the store, accepted by us, sent, answered by the warehouse, saved there. Then I would do the same for one that worked and look for the first difference. I would list what changed since Sunday, on our side and on theirs. Maybe large orders fail, or one store has a new version. I share what I find before I name a cause.',
          },
          {
            ask: 'You learn that the warehouse system times out and your product gives up after one try. What do you do today, and what do you do next week?',
            minutes: 5,
            points: [
              'Recovered the lost orders first',
              'Made resending safe, so that nothing arrives twice',
              'Fixed the retry and added an alert',
              'Worked with the warehouse team on the slow reply',
            ],
            model:
              'Today, I list the missing orders and send them again with their original ID, after checking with the warehouse that repeats are ignored. The director gets the list. Until the fix is live, I run this check every hour and resend what is missing. Next week, our product retries with growing waits, and an order that still fails lands in a queue that alerts someone. With the warehouse team, I look at why replies take over 30 seconds since Monday. We test it with a slow fake system before the release.',
          },
          {
            ask: 'The director asks: “How do I know this won’t happen again?”',
            minutes: 4,
            points: [
              'Did not promise that nothing will ever fail',
              'Explained what will be noticed, and how quickly',
              'Gave a check that the customer can see for themselves',
              'Named an owner and a date',
            ],
            model:
              'I can’t promise that a connection will never fail. I can promise that no order gets lost without somebody knowing. From Thursday, each failed order raises an alert within ten minutes. You will also get a daily count of orders sent and received, so you can check us. Priya owns this on our side. We will go through the first two weeks of numbers together on the 14th.',
          },
        ],
        hint: 'Separate three things in every answer: what you know, what you think and what happens next.',
        takeaway: 'Calm comes from facts, a next step and a time.',
      }),
    ],
  },
]
