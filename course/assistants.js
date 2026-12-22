import { decision, round } from './workshop.js'

export default [
  {
    id: 'assistants',
    since: '3.2.0',
    title: 'Working with AI coding tools',
    summary: 'Give clear tasks, check what comes back and show an interviewer how you decide.',
    milestone: 'Work through an AI-assisted interview and explain every decision you make.',
    lessons: [
      decision({
        id: 'aid-judge',
        title: 'Decide what to hand over',
        minutes: 5,
        why: 'In a survey of 311 employers for 2027, the AI skill they wanted most was judgment about when to use it, ahead of any single tool.',
        steps: [
          'Hand over work that you can check quickly: a first draft, test cases, a rename across files, an explanation of old code.',
          'Keep work where a mistake is hard to see or hard to undo: access rules, money, deletions, a promise to a customer.',
          'Ask two questions. How would I notice if this is wrong? What does it cost if I don’t?',
        ],
        example: `Easy to check, cheap to fix     → hand it over
Hard to check, cheap to fix     → hand over, test well
Easy to check, costly to fix    → use it, review every line
Hard to check, costly to fix    → do it yourself, ask for critique`,
        task: 'You have four tasks this afternoon. Which one is the best fit for an assistant working mostly alone?',
        options: [
          [
            'Decide which customer accounts to delete to meet a privacy request.',
            'A mistake can’t be undone, and the assistant doesn’t know the legal context.',
          ],
          [
            'Choose how the new billing system calculates partial refunds, then build it.',
            'That’s a business rule with money attached. People have to agree on it first.',
          ],
          [
            'Convert 30 test files to the new test runner.',
            'It’s repetitive, and the tests themselves show whether it worked.',
          ],
        ],
        correct: 2,
        hint: 'Which result can you verify in two minutes?',
        takeaway: 'Hand over what you can check. Keep what you can’t check or can’t undo.',
        challenge: 'An interviewer asks: “How do you use AI in your work?” Answer with one real example.',
        model:
          'Last month I had to add input checks to 12 forms. I wrote the first one myself, then asked an assistant to follow that pattern for the rest. I read each change and ran our tests. It got one wrong, because the postal code rule was only for the US. It saved me most of a day, and I kept the decisions about rules myself.',
        docs: 'https://www.naceweb.org/job-market/trends-and-predictions/employers-want-ai-skills-but-draw-lines-around-ai-use',
      }),
      decision({
        id: 'aid-brief',
        title: 'Write a task it can finish',
        minutes: 5,
        why: '“Make the table faster” got a rewrite in a new library. The assistant wasn’t wrong. The request was.',
        steps: [
          'Say the goal, the place in the code and what must not change.',
          'Name a check that proves it’s done, such as a command and the expected result.',
          'Point to one good example in your own code. It says more than a page of rules.',
          'Ask for a plan first when more than a few files are involved.',
        ],
        example: `Goal      Sorting the orders table takes 2 s with 5,000 rows. Get it under 200 ms.
Where     src/orders/Table.jsx
Keep      The columns, the keyboard behavior, no new packages
Done when npm test passes and scripts/bench-table.js prints under 200
Example   src/users/Table.jsx already does this`,
        task: 'Which request is most likely to come back right the first time?',
        options: [
          [
            '“Please carefully improve the quality of the sign-up form, following best practices, and make it perfect.”',
            'There’s no goal, no limit and no check. “Best practices” can mean anything.',
          ],
          [
            '“In Signup.jsx, show the server’s error under its field, like Login.jsx does. Don’t change validation. signup.test.js should pass.”',
            'It has a place, a pattern to copy, a limit and a way to check.',
          ],
          [
            '“Fix the sign-up form. It’s broken for some users and we need it today, so please be quick about it.”',
            'It doesn’t say what breaks or for whom. The first step would be a guess.',
          ],
        ],
        correct: 1,
        hint: 'Could a new colleague do this without asking you anything?',
        takeaway: 'Goal, place, limits, check. A good request reads like a good ticket.',
        challenge: 'Rewrite this request: “Add dark mode.”',
        model:
          'Add a dark theme to the settings page only. Our colors are variables in tokens.css, so add dark values there and switch with data-theme on the html element. Follow the system setting by default. Keep the layout as it is. Text needs a contrast of at least 4.5 to 1. Start with a plan and the list of files you’d change.',
      }),
      {
        id: 'aid-review',
        mode: 'js',
        title: 'Review generated code',
        minutes: 9,
        why: 'Generated code looks tidy, so people read it less carefully. The mistakes hide in edge cases, not in style.',
        steps: [
          'Read it as if a stranger wrote it. What happens with nothing, one, a duplicate, a tie?',
          'Check that it really does what the comment says.',
          'Check that every function and package it uses exists and does what you think.',
          'Run it with an input that you chose, not only with the example it gave you.',
        ],
        example: `// "Returns the median"
const median = (list) => list.sort()[Math.floor(list.length / 2)]

[1, 2, 10].sort()  // [1, 10, 2] because sort compares text
even length?       // needs the middle two
empty list?        // undefined`,
        task: 'An assistant wrote topSpenders. It should return the names of the n people with the highest totals, adding up repeat orders, highest first. Ties go in alphabetical order. The input must not change. Find and fix the mistakes.',
        starter: `// Returns the names of the n highest spenders. Handles repeat orders.
function topSpenders(orders, n) {
  const totals = {}
  for (const { name, amount } of orders) {
    totals[name] = totals[name] || 0 + amount
  }
  return Object.keys(totals)
    .sort((a, b) => totals[a] - totals[b])
    .slice(n)
}

const result = topSpenders(
  [
    { name: 'Bo', amount: 30 },
    { name: 'Ana', amount: 20 },
    { name: 'Ana', amount: 20 },
    { name: 'Cy', amount: 30 },
  ],
  2,
)`,
        solution: `// Returns the names of the n highest spenders. Handles repeat orders.
function topSpenders(orders, n) {
  const totals = new Map()
  for (const { name, amount } of orders) {
    totals.set(name, (totals.get(name) ?? 0) + amount)
  }
  return [...totals]
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
    .slice(0, n)
    .map(([name]) => name)
}

const result = topSpenders(
  [
    { name: 'Bo', amount: 30 },
    { name: 'Ana', amount: 20 },
    { name: 'Ana', amount: 20 },
    { name: 'Cy', amount: 30 },
  ],
  2,
)`,
        tests: [
          [
            'Adds repeat orders',
            'topSpenders([{name:"Bo",amount:30},{name:"Ana",amount:20},{name:"Ana",amount:20}],1).join()==="Ana"',
          ],
          [
            'Highest first',
            'topSpenders([{name:"a",amount:1},{name:"b",amount:3},{name:"c",amount:2}],3).join()==="b,c,a"',
          ],
          [
            'Returns only n names',
            'topSpenders([{name:"a",amount:1},{name:"b",amount:3},{name:"c",amount:2}],2).length===2',
          ],
          [
            'Ties are alphabetical',
            'topSpenders([{name:"Cy",amount:5},{name:"Bo",amount:5}],2).join()==="Bo,Cy"',
          ],
          ['Asking for more than there are is fine', 'topSpenders([{name:"a",amount:1}],9).join()==="a"'],
          [
            'Leaves the orders alone',
            '(()=>{const o=[{name:"a",amount:1},{name:"b",amount:3}];topSpenders(o,1);return JSON.stringify(o)===\'[{"name":"a","amount":1},{"name":"b","amount":3}]\'})()',
          ],
        ],
        hint: 'Four problems: `|| 0 + amount` never adds a repeat, the sort runs upward, ties are ignored, and `slice(n)` drops the first n.',
        takeaway: 'Test generated code with inputs you picked: empty, repeated, tied and too few.',
      },
      decision({
        id: 'aid-agent',
        title: 'Give an agent a safe place to work',
        minutes: 6,
        why: 'An agent that can run commands can also run the wrong one. Set limits before it starts, not after.',
        steps: [
          'Let it work on a branch or a copy. Then the worst case is throwing the branch away.',
          'Give it only the access it needs. Keep production passwords out of its reach.',
          'Text in a web page, a ticket or a log can contain instructions. Treat what it reads as data.',
          'Small steps with a commit after each make a review possible.',
        ],
        example: `Allowed      read the repo, edit on a branch, run tests
Ask first    install a package, change the database, push
Never        production data, payments, messages to customers`,
        task: 'An agent will fix 40 lint errors overnight. Which setup do you choose?',
        options: [
          [
            'Full access to your machine, so that nothing blocks it while you’re asleep.',
            'Nothing blocks a mistake either, and you’d find out in the morning.',
          ],
          [
            'Read-only access. It lists the changes, and you type all 40 in the morning.',
            'It’s safe, and it wastes the benefit. These changes are easy to check and undo.',
          ],
          [
            'A separate branch, lint and test commands allowed, everything else asks first.',
            'It can finish the job and check its own work. Anything unusual waits for you.',
          ],
        ],
        correct: 2,
        hint: 'What is the smallest access that still gets the job done?',
        takeaway:
          'A branch, few permissions, small commits, and a person before anything that can’t be undone.',
        challenge: 'In the morning you find one commit with 2,000 changed lines. What do you do?',
        model:
          'I wouldn’t merge it, because I can’t review that. I’d look at what kinds of changes there are and split them: automatic formatting in one commit, real logic changes separate. If I can’t split it, I’d throw it away and run it again with one rule at a time. Next time I’d ask for one commit per rule from the start.',
      }),
      decision({
        id: 'aid-rules',
        title: 'Follow the rules on AI in hiring',
        minutes: 5,
        why: 'Rules differ. In the same 2027 survey, 47% of employers called it unacceptable to use AI in the job search, while some technical interviews now include an assistant.',
        steps: [
          'Ask the recruiter what is allowed, in writing, for each step.',
          'Employers who accept AI mostly mean research, editing your résumé and preparing. Almost none accept it during a live interview unless they provide it.',
          'If the interview has a built-in assistant, use that one only. Practice with an assistant beforehand.',
          'Never submit something that you can’t explain without it.',
        ],
        example: `“Thanks for the details. Two quick questions:
May I use an AI assistant for the take-home?
If yes, should I note where I used it?”`,
        task: 'The take-home instructions don’t mention AI. You’d like to use an assistant for the tests. What do you do?',
        options: [
          [
            'Ask before you start, then note what you used it for.',
            'You get a clear answer, and a short note shows how you work.',
          ],
          [
            'Use it. If they minded, they’d have said so.',
            'They may simply have forgotten to say it. If you’re asked later, it looks as if you hid something.',
          ],
          [
            'Avoid it and write in your submission that you never use AI tools for any of your work.',
            'Most employers want to see good judgment with AI. That claim could count against you.',
          ],
        ],
        correct: 0,
        hint: 'Which option would you be happy to explain in the next round?',
        takeaway: 'Ask, follow the answer and be able to explain every line.',
        challenge: 'The interviewer asks why you chose a library that your assistant suggested. Answer.',
        model:
          'It suggested two. I chose this one because it’s small, still maintained and works without a build step. I read its main file, since it’s only 200 lines. I turned down the first suggestion, because its last release was four years ago. If the app grew, I’d write that part myself.',
        docs: 'https://www.metacareers.com/hiring-process',
      }),
      decision({
        id: 'aid-learn',
        title: 'Learn faster without skipping the learning',
        minutes: 5,
        why: 'Reading a perfect answer feels like learning. Then the interview starts and the page is empty.',
        steps: [
          'Try first, even for five minutes. A wrong attempt makes the explanation stick.',
          'Ask for a hint or a question, not for the solution.',
          'Close the answer and write it again from memory. Do it again tomorrow.',
        ],
        example: `Instead of  “Write a debounce function”
Ask         “Here’s my debounce. It fires twice. Don’t fix it.
             Ask me two questions that help me find out why.”`,
        task: 'You’re stuck on a practice problem after ten minutes. Which move teaches you the most?',
        options: [
          [
            'Ask for the full solution and read it carefully twice.',
            'It makes sense while you read. Tomorrow you’ll recognize it but probably not be able to write it.',
          ],
          [
            'Ask for the next small hint, finish it yourself, then redo it tomorrow.',
            'You still do the thinking, and doing it again from memory makes it last.',
          ],
          [
            'Keep going alone for as long as it takes, because struggling is the best way to learn.',
            'Some struggle helps. After a while you only practice being stuck.',
          ],
        ],
        correct: 1,
        hint: 'Which option makes you produce the answer?',
        takeaway: 'Try, get a hint, finish it yourself, repeat from memory.',
        challenge: 'Write the prompt you’ll use the next time you’re stuck.',
        model:
          'I’m practicing for an interview, so don’t give me the solution. Here’s the problem and my attempt. Tell me whether my approach can work. If not, ask me one question that points to the reason. Wait for my answer before you say more.',
      }),
      round({
        id: 'aid-round',
        title: 'Mock round: an AI-assisted interview',
        why: 'Some companies now give you an assistant in the interview. They watch how you lead it, what you check and what you turn down.',
        steps: [
          'Open an assistant if you have one, or imagine its answers. Speak your thoughts out loud.',
          'Before each request, say what you expect. After each answer, say how you check it.',
          'Mark only what you said. Cover at least half of each to pass.',
        ],
        example: 'Understand → plan → ask for one piece → read → test → explain',
        hint: 'Silence while the assistant writes is wasted time. Say what you’ll check next.',
        takeaway: 'You lead, it types. Say what you expect, check it, and explain the result.',
        task: 'You get a small web shop with a failing test and a request: “Add a limit of 5 per customer for sale items.” An assistant is built into the editor.',
        prompts: [
          {
            ask: 'You have never seen this code. What do you do in the first five minutes?',
            minutes: 3,
            points: [
              'Ran the tests or the app before changing anything',
              'Asked questions about the rule, such as past orders or returns',
              'Used the assistant to find the right place, then opened the file',
              'Said a short plan out loud',
            ],
            model:
              'I’d run the tests first to see what fails today. Then I’d ask you whether the limit counts per order or for the whole sale, and whether returns count. I’d ask the assistant where the cart total is checked and open that file to confirm. My plan is: understand the failing test, add the rule next to the stock check, then test the limit.',
          },
          {
            ask: 'The assistant suggests a 90-line change that also reorganizes the cart. How do you respond?',
            minutes: 3,
            points: [
              'Turned down the part that wasn’t asked for',
              'Asked for a smaller change or wrote it by hand',
              'Explained the risk of mixing the two',
              'Checked at least one edge case, such as exactly 5',
            ],
            model:
              'I wouldn’t accept that. The reorganization may be a good idea, but it makes this change hard to review. I’d ask for only the limit check, in the function I name, with the same error format as the stock check. Then I’d read it with 4, 5 and 6 items, and with 3 in the cart plus 3 more.',
          },
          {
            ask: 'All tests pass. How do you convince the interviewer that it’s right?',
            minutes: 4,
            points: [
              'Showed a new test that fails without the change',
              'Named something the tests don’t cover',
              'Said which parts the assistant wrote and what was changed',
              'Said what to watch or improve after release',
            ],
            model:
              'I added a test for the fifth and the sixth item. If I remove the check, it fails, so it tests the right thing. The assistant wrote the first version, and I changed the message and the case where the item is already in the cart. We don’t cover two orders at the same moment. For that, the check has to run in the database too, and I’d do it before a big sale.',
          },
        ],
        docs: 'https://www.metacareers.com/hiring-process',
      }),
    ],
  },
]
