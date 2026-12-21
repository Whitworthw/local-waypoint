import { decision, round } from './workshop.js'
const code = (lesson) => ({ mode: 'js', ...lesson })

export default [
  {
    id: 'product',
    since: '3.1.0',
    title: 'Product sense & metrics',
    summary: 'Find the problem worth solving, choose a measure and defend a launch decision.',
    milestone: 'Talk through a product case, from a vague goal to a launch decision.',
    lessons: [
      decision({
        id: 'product-problem',
        title: 'Find the problem first',
        minutes: 6,
        why: 'An interviewer asks, “How would you improve a calendar app?” Listing features is easy. Choosing one person with one real problem is the skill.',
        steps: [
          'Name two or three groups of people and pick one. Say why: reach, unmet need or fit with the company’s goal.',
          'Describe a moment when the product lets that person down. Make it specific enough to picture.',
          'Only then offer ideas. Compare them by how much they help that person and what they cost.',
        ],
        example:
          'Group    team leads who book across time zones\nMoment   finds a slot, then learns it is 9 p.m. for one person\nToday    counts hours by hand or asks in chat\nWorth    happens weekly, delays decisions by days',
        task: 'Which opening gives the rest of the answer the strongest base?',
        options: [
          [
            '“I’d add AI scheduling, dark mode, better colors and a mobile widget.”',
            'It is a list without a person or a problem. Nobody can tell which idea matters.',
          ],
          [
            '“Everyone uses calendars, so I’d improve the experience for all users.”',
            'It is hard to test an idea against “everyone.” Different groups need opposite things.',
          ],
          [
            '“I’d start with team leads who book across time zones. Here’s why.”',
            'A clear group makes the later choices easy to test: does this help them book a fair time?',
          ],
        ],
        correct: 2,
        hint: 'Which opening lets you say no to an idea later?',
        takeaway: 'One person, one moment, one problem. Then ideas.',
        challenge: 'Give the first 60 seconds for “Improve the grocery checkout at a store.”',
        model:
          'I will focus on parents who shop with a small child after work. The stressful moment is bagging while the child gets restless and people wait behind them. I would first check how often it happens and how long it takes. If that is the real problem, I would compare a wider family lane with scanning items while shopping, before I think about a new app.',
      }),
      decision({
        id: 'product-metric',
        title: 'Choose a success measure',
        minutes: 6,
        why: 'You add saved searches. Clicks on the new button go up. That tells you people saw a new button.',
        steps: [
          'Describe success as something a person gets done. Then find a number that follows it.',
          'Pick one main measure. Add guardrails, the numbers that must not get worse, such as errors, speed or unsubscribes.',
          'Give the time window and who counts. “Active users” means nothing until you define active.',
        ],
        example:
          'Goal       people find a home without starting over\nMain       share of searchers who open a listing\n           from a saved search within 14 days\nGuardrail  alert emails turned off, page speed\nNot enough  number of saved searches created',
        task: 'Which is the best main measure for the saved searches feature?',
        options: [
          [
            'The number of people who click the Save button in the first week.',
            'It measures curiosity. Someone can save a search and never come back.',
          ],
          [
            'The share of searchers who return through a saved search and open a listing.',
            'It follows the value: people come back and find something without starting over.',
          ],
          [
            'Total company revenue for the quarter after the launch.',
            'It matters, but too many other things move it. You could not learn whether this feature worked.',
          ],
        ],
        correct: 1,
        hint: 'What would still be true if people only clicked out of curiosity?',
        takeaway: 'Measure the value received. Protect it with guardrails.',
        challenge: 'Choose a main measure and two guardrails for an “undo send” feature in email.',
        model:
          'Main: the share of undone messages that are edited and sent again within ten minutes, because that suggests a mistake was fixed. Guardrails: the delay before mail arrives, and the number of messages people believe they sent but did not. I would also ask a few people, since a feature like this can bring peace of mind without being used.',
      }),
      decision({
        id: 'product-drop',
        title: 'Investigate a sudden drop',
        minutes: 7,
        why: '“Sign-ups fell 12% yesterday. What happened?” The interviewer wants an order of questions, not a lucky guess.',
        steps: [
          'Ask whether it is real. Check the tracking, late data, holidays and the same day last week.',
          'Cut it into parts: platform, country, traffic source, new or returning, step in the flow. A drop in one place tells you where to look.',
          'Then line it up with changes: a release, an experiment, a campaign that ended, an outage at a partner.',
        ],
        example:
          'Sign-ups vs last Tuesday\n  Web         +1%\n  iPhone       0%\n  Android    −48%\nAndroid release 8.2 went to everyone yesterday',
        task: 'What is the best next step?',
        options: [
          [
            'Follow sign-up on Android 8.2 step by step and compare with 8.1.',
            'The drop is in one place and starts with one change. This test can confirm or rule it out quickly.',
          ],
          [
            'Start a survey to ask people why they did not sign up.',
            'It takes days, and people who hit an error may never see it.',
          ],
          [
            'Raise the ad budget to bring the total back to normal.',
            'You would pay to send more people into a flow that may be broken.',
          ],
        ],
        correct: 0,
        hint: 'Where is the drop, and what changed there?',
        takeaway: 'Is it real? Where is it? What changed there?',
        challenge: 'The step-by-step check finds nothing wrong on your phone. What now?',
        model:
          'I would compare step completion by phone model, system version, language and network in the data. I would look at crash and error logs for 8.2. If the gap is on older devices, I would test one of those. Meanwhile I would ask the release owner to stop the rollout of 8.2, so nobody else gets it. People who already have it need a new version or a switch on our server.',
      }),
      code({
        id: 'product-rank',
        title: 'Score ideas with RICE',
        minutes: 8,
        why: 'Six people have six favorite ideas. A shared score does not decide for you. It shows where your assumptions differ.',
        steps: [
          'RICE stands for reach, impact, confidence and effort. The score is reach × impact × confidence ÷ effort.',
          'Reach counts people in a set period. Impact is a rough scale, such as 0.5, 1, 2 or 3. Confidence is a share, such as 0.8. Effort is in person-weeks.',
          'Talk about the inputs more than the total. Low confidence often means “do a small test,” not “never.”',
        ],
        example: `Undo      4,000 × 1 × 0.8 ÷ 2 = 1,600
Redesign  9,000 × 2 × 0.3 ÷ 9 =   600`,
        task: 'Write rank(ideas). Return a new list, best score first, where each item is { name, score } and the score is rounded to a whole number. Compare the exact scores, not the rounded ones. If scores tie, the idea with less effort goes first.',
        starter: `function rank(ideas) {
  return ideas.map(i => ({ name: i.name, score: i.reach }))
}
const result = rank([
  { name: 'Redesign', reach: 9000, impact: 2, confidence: 0.3, effort: 9 },
  { name: 'Undo', reach: 4000, impact: 1, confidence: 0.8, effort: 2 }
])`,
        solution: `function rank(ideas) {
  return ideas
    .map(idea => ({ ...idea, exact: idea.reach * idea.impact * idea.confidence / idea.effort }))
    .sort((a, b) => b.exact - a.exact || a.effort - b.effort)
    .map(({ name, exact }) => ({ name, score: Math.round(exact) }))
}
const result = rank([
  { name: 'Redesign', reach: 9000, impact: 2, confidence: 0.3, effort: 9 },
  { name: 'Undo', reach: 4000, impact: 1, confidence: 0.8, effort: 2 }
])`,
        tests: [
          [
            'The best score comes first',
            'result.map(i=>i.name+i.score).join()==="Undo1600,Redesign600"&&Object.keys(result[0]).length===2',
          ],
          [
            'Less effort breaks a tie',
            'rank([{name:"big",reach:200,impact:1,confidence:1,effort:4},{name:"small",reach:100,impact:1,confidence:1,effort:2}]).map(i=>i.name).join()==="small,big"',
          ],
          [
            'Scores are rounded to the nearest whole number',
            'rank([{name:"a",reach:11,impact:1,confidence:1,effort:4},{name:"b",reach:9,impact:1,confidence:1,effort:4}]).map(i=>i.score).join()==="3,2"',
          ],
          [
            'Close scores are compared before rounding',
            'rank([{name:"a",reach:100.2,impact:1,confidence:1,effort:1},{name:"b",reach:200.8,impact:1,confidence:1,effort:2}]).map(i=>i.name).join()==="b,a"',
          ],
          [
            'The input keeps its order',
            '(()=>{const l=[{name:"a",reach:1,impact:1,confidence:1,effort:1},{name:"b",reach:9,impact:1,confidence:1,effort:1}];rank(l);return l[0].name==="a"&&Object.keys(l[0]).length===5})()',
          ],
          ['No ideas gives an empty list', 'rank([]).length===0'],
        ],
        hint: 'Work out the exact score first, sort by it, then round in the last step.',
        takeaway: 'A score starts the conversation. The assumptions behind it finish it.',
      }),
      code({
        id: 'product-size',
        title: 'Work out how long a test needs',
        minutes: 10,
        why: 'Someone wants to test a change that might add half a point. With your traffic, that test would run for four months. It is better to know before you start.',
        steps: [
          'Choose the smallest change that would matter. That is a business question, not a math question.',
          'A common rule of thumb for each version is 16 × rate × (1 − rate) ÷ change². It finds a real change of that size about 80% of the time, with a 5% chance of a false alarm.',
          'If that takes too long, test a bolder change, pick a step that more people reach, or decide without a test and say so.',
        ],
        example: `Rate 5%, 4,000 visitors a week

Change of 1 point      16 × 0.05 × 0.95 ÷ 0.01²  =  7,600 each,  4 weeks
Change of ½ point      16 × 0.05 × 0.95 ÷ 0.005² = 30,400 each, 16 weeks`,
        task: 'Write planTest({ rate, change, visitors }). rate and change are shares, such as 0.05 and 0.01, and visitors is the number of people per week in the whole test. Return { each, weeks }. each is the number of people per version from the rule of thumb, rounded to a whole number. weeks is the number of full weeks until both versions have enough people.',
        starter: `function planTest({ rate, change, visitors }) {
  const each = Math.round(rate / change)
  return { each, weeks: each / visitors }
}
const result = planTest({ rate: 0.05, change: 0.01, visitors: 4000 })`,
        solution: `function planTest({ rate, change, visitors }) {
  const each = Math.round(16 * rate * (1 - rate) / change ** 2)
  return { each, weeks: Math.ceil(2 * each / visitors) }
}
const result = planTest({ rate: 0.05, change: 0.01, visitors: 4000 })`,
        tests: [
          ['Finds the group size', 'result.each===7600'],
          ['Counts both versions and rounds up to full weeks', 'result.weeks===4'],
          [
            'Half the change needs four times the people',
            '(()=>{const p=planTest({rate:.05,change:.005,visitors:4000});return p.each===30400&&p.weeks===16})()',
          ],
          [
            'A common event needs fewer people',
            'planTest({rate:.5,change:.05,visitors:10000}).each===1600&&planTest({rate:.5,change:.05,visitors:10000}).weeks===1',
          ],
          ['An exact fit is not rounded up', 'planTest({rate:.5,change:.1,visitors:800}).weeks===1'],
        ],
        hint: 'Work out each first. Two versions need twice that many people, and `Math.ceil` rounds up to a full week.',
        takeaway: 'Decide what is worth finding. Then check whether you have the people to find it.',
        challenge: 'Your test would need 16 weeks. What do you suggest?',
        model:
          'I would not run it for 16 weeks. The product, the season and the visitors would change in that time. We could try a bolder version, because a change of one point needs a quarter of the people. We could measure a step that more people reach, such as starting the form. Or we launch it because it is easy to undo, and we watch for harm. Then I would call that a judgment and not a proven win.',
      }),
      code({
        id: 'product-interval',
        title: 'Put a range around a result',
        minutes: 11,
        why: 'Version B converts 6% and version A 5%. Is that a win or luck? A range shows how much the numbers can really tell you.',
        steps: [
          'The difference is the rate of B minus the rate of A. In points, 6% − 5% is one percentage point, not 1%.',
          'For large groups, the standard error is √(pA(1−pA)/nA + pB(1−pB)/nB). About 95% of ranges built as difference ± 1.96 × standard error contain the true difference.',
          'If the range includes 0, you cannot tell which is better yet. This only holds for a fixed plan. Stopping as soon as it looks good breaks the math.',
        ],
        example: `A  50 of 1,000   5.0%
B  60 of 1,000   6.0%
difference  +1.0 points
range       −1.0 to +3.0 points   can’t tell yet`,
        task: 'Write compare(a, b). Each is { people, wins }. Return { diff, low, high, clear } as shares, not percent. clear is true only when the whole range is above 0 or below 0.',
        starter: `function compare(a, b) {
  const diff = b.wins / b.people - a.wins / a.people
  return { diff, low: diff, high: diff, clear: true }
}
const result = compare({ people: 1000, wins: 50 }, { people: 1000, wins: 60 })`,
        solution: `function compare(a, b) {
  const pA = a.wins / a.people
  const pB = b.wins / b.people
  const diff = pB - pA
  const error = Math.sqrt(pA * (1 - pA) / a.people + pB * (1 - pB) / b.people)
  const low = diff - 1.96 * error
  const high = diff + 1.96 * error
  return { diff, low, high, clear: low > 0 || high < 0 }
}
const result = compare({ people: 1000, wins: 50 }, { people: 1000, wins: 60 })`,
        tests: [
          ['The difference is B minus A', 'Math.abs(result.diff-0.01)<1e-9'],
          [
            'The range matches the formula',
            'Math.abs(result.low+0.0099785)<1e-6&&Math.abs(result.high-0.0299785)<1e-6',
          ],
          ['A range that includes 0 is not clear', 'result.clear===false'],
          [
            'Ten times the people makes the same rates clear',
            'compare({people:10000,wins:500},{people:10000,wins:600}).clear===true',
          ],
          [
            'A clear loss is also clear',
            '(()=>{const r=compare({people:10000,wins:600},{people:10000,wins:500});return r.clear===true&&r.high<0})()',
          ],
          [
            'Groups can have different sizes',
            '(()=>{const r=compare({people:9000,wins:450},{people:1000,wins:60});return Math.abs(r.diff-0.01)<1e-9&&Math.abs(r.high-r.low-0.0307858)<1e-6})()',
          ],
        ],
        hint: 'Work out both rates, then the error. `clear` is `low > 0 || high < 0`.',
        takeaway: 'Report the difference with its range. “Can’t tell yet” is a real result.',
        challenge: 'Your manager sees +1 point and wants to launch today. What do you say?',
        model:
          'The best guess is one point better, but the data also fits one point worse. We planned for 10,000 people per version and have 1,000. I suggest that we let the test finish. If waiting is expensive and going back is easy, we can choose to launch anyway, as long as we call it a judgment and not a proven win.',
        docs: 'https://www.itl.nist.gov/div898/handbook/prc/section3/prc33.htm',
      }),
      code({
        id: 'product-cohort',
        title: 'See who comes back',
        minutes: 11,
        why: 'The number of active people grows each month. It can still be true that almost everyone leaves after two weeks, as long as enough new people arrive.',
        steps: [
          'A cohort is a group that started in the same period. Retention is the share of that group that came back later.',
          'Read one group from left to right. If the shares level off, some people found lasting value. If they keep falling toward zero, new sign-ups are hiding the loss.',
          'Compare only what has had time to happen. Last week’s group has no week four yet.',
        ],
        example: `Started    Week 0    1      2      3
May 4       100%    40%    31%    30%
May 11      100%    42%    33%     —
May 18      100%    58%     —      —`,
        task: 'Write retention(people, start, now). Each person is { start, active }, where start is the number of the week they joined and active lists the weeks in which they used the product. Look only at people who joined in week start. Return the share of them who were active in that week, the next week and so on up to week now. If nobody joined that week, return an empty list. A week may be listed twice.',
        starter: `function retention(people, start, now) {
  return people.map(p => p.active.length / (now - start + 1))
}
const people = [
  { start: 1, active: [1, 2, 3] },
  { start: 1, active: [1, 1, 3] },
  { start: 1, active: [1] },
  { start: 1, active: [1, 2] },
  { start: 2, active: [2, 3] }
]
const result = retention(people, 1, 3)`,
        solution: `function retention(people, start, now) {
  const group = people.filter(p => p.start === start)
  if (!group.length) return []
  return Array.from({ length: now - start + 1 }, (_, n) =>
    group.filter(p => p.active.includes(start + n)).length / group.length
  )
}
const people = [
  { start: 1, active: [1, 2, 3] },
  { start: 1, active: [1, 1, 3] },
  { start: 1, active: [1] },
  { start: 1, active: [1, 2] },
  { start: 2, active: [2, 3] }
]
const result = retention(people, 1, 3)`,
        tests: [
          ['Follows one group and counts each person once', 'result.join()==="1,0.5,0.5"'],
          [
            'A later group has fewer weeks',
            '(()=>{const r=retention(people,2,3);return r.length===2&&r.join()==="1,1"})()',
          ],
          ['A week without anyone is 0', 'retention([{start:1,active:[1]}],1,3).join()==="1,0,0"'],
          [
            'People can come back after a break',
            'retention([{start:4,active:[4,6]},{start:4,active:[4]}],4,6).join()==="1,0,0.5"',
          ],
          ['Nobody joined, so there is nothing to show', 'retention(people,9,9).length===0'],
        ],
        hint: 'Filter the group first. Then build one entry per week with `Array.from({ length }, (_, n) => …)`.',
        takeaway: 'Totals show growth. Cohorts show whether people stay.',
        challenge:
          'Week-one retention rose from 42% to 58% for the newest group. What do you check before you celebrate?',
        model:
          'I check whether it is the same kind of group. A campaign or one large customer can change who signs up. I check the size, since 58% of 19 people is only 11. Then I wait for weeks two and three, because a reminder email can bring people back once without giving them a reason to stay. If the next two groups look the same, I believe it.',
      }),
      decision({
        id: 'product-conflict',
        title: 'Decide when metrics disagree',
        minutes: 7,
        why: 'A new home page raises time in the app by 9%. Support messages rise by 15%. Both numbers are real.',
        steps: [
          'Go back to what the product is for. More time is good in a game and may be bad in a banking app.',
          'Look for one story that explains both numbers. People who are lost also spend more time.',
          'Decide with the guardrail you agreed on earlier. If you had none, say so and set one before the next test.',
        ],
        example:
          'Banking app, new home page\n  Time in app           +9%\n  “Can’t find transfer” +15% messages\n  Transfers completed   −4%',
        task: 'What do you recommend?',
        options: [
          [
            'Launch it, because engagement is the measure most teams report.',
            'Here people stay longer and finish less. Time is not the value.',
          ],
          [
            'Launch it and hire more support people to handle the messages.',
            'You would pay to carry a problem that the page itself creates.',
          ],
          [
            'Hold it, make transfers easy to find again and run the test once more.',
            'Fewer completed transfers and the messages point to the same cause. It can be fixed.',
          ],
        ],
        correct: 2,
        hint: 'What do people open a banking app to do?',
        takeaway: 'Ask which number stands for the person’s goal. Trust that one first.',
        challenge: 'The design lead is proud of the page. Give them the news in three sentences.',
        model:
          'People spend more time on the new page, and one thing is getting in their way. Transfers dropped 4%, and the messages say the button is hard to find. Can we spend an hour together on where transfer belongs, then test again next week?',
      }),
      decision({
        id: 'product-tradeoff',
        title: 'Cut scope without cutting value',
        minutes: 6,
        why: 'The launch is in three weeks and the plan needs six. An even cut from every feature leaves you with six half-finished ones.',
        steps: [
          'Write the one thing a person must be able to do on launch day. Keep every step that it needs.',
          'Move the rest later, or do it by hand at first. Say what people will miss.',
          'Do not cut accessibility, data safety or the way back. Those cost much more to add afterward.',
        ],
        example:
          'Must    invite a teammate, accept, see the shared board\nLater   roles, bulk invite, custom email\nBy hand removing people, through support at first\nKeep    keyboard access, audit log, undo',
        task: 'Which plan gives a new team value in three weeks?',
        options: [
          [
            'Ship invite, accept and the shared board. Handle removals by hand.',
            'A team can start working together. The rare case has a slower path that still works.',
          ],
          [
            'Ship roles, bulk invite and the custom email. Add accept later.',
            'Many polished parts and no way to finish the job.',
          ],
          [
            'Ship everything on time by skipping the tests and the keyboard support.',
            'The cuts are invisible in a demo and expensive for real people.',
          ],
        ],
        correct: 0,
        hint: 'Walk through launch day as the first customer. Where would you get stuck?',
        takeaway: 'Keep one full path. Cut whole features, not the quality of the path.',
        challenge: 'Sales has promised bulk invite to one large customer. What do you offer?',
        model:
          'I would ask how many people they need to invite and by when. If it is 200 people once, we can import a list for them in an hour. That keeps the promise without building a feature in the launch window. I would write down that we did it, so we learn how many customers ask for the same thing.',
      }),
      decision({
        id: 'product-critique',
        title: 'Critique a product you use',
        minutes: 6,
        why: '“Tell me about a product you admire and what you would change.” Interviewers use it to hear how you think about goals, people and limits.',
        steps: [
          'Say who it is for and what it helps them do. Praise one decision and explain why it works.',
          'Pick one problem that matters to those people. Give the likely reason the team made that choice.',
          'Suggest a change, what it would cost and how you would find out whether it helped.',
        ],
        example:
          'Transit app\nWorks     shows the next train before asking for a destination\nProblem   a delay alert arrives after I have left home\nWhy       alerts may wait until the operator confirms them\nChange    “may be late” with a clear level of confidence',
        task: 'Which critique would tell an interviewer the most?',
        options: [
          [
            '“The colors look dated and the menu should be redesigned from scratch.”',
            'It is a matter of taste without a person, a goal or a reason.',
          ],
          [
            '“The delay alert comes too late for commuters. I’d test an early warning.”',
            'It names a person, a moment and a change you could test.',
          ],
          [
            '“Honestly, it’s perfect. I use it every day and wouldn’t change a single thing.”',
            'You miss the chance to show judgment. Every product has a tradeoff to discuss.',
          ],
        ],
        correct: 1,
        hint: 'Which one could the team act on next week?',
        takeaway: 'Goal, good decision, real problem, likely reason, testable change.',
        challenge: 'Prepare your own two-minute critique. Use a product from your daily life.',
        model:
          'A shared grocery list helps my household shop without texting. I admire that a checked item stays visible for a while, because mistakes are easy to undo. The problem is that two people can buy the same thing before the lists sync. The team may have kept it simple on purpose. I would show “Sam is shopping now” and measure how often an item is checked twice.',
      }),
      round({
        id: 'product-round',
        title: 'Mock round: a product case',
        why: 'Product rounds are common for front-end, design engineering and management roles. You get a goal, and you have to give it a shape.',
        steps: [
          'Set the timer and answer out loud. A pause to think is fine. Say what you are thinking about.',
          'Open the scoring list and mark only what you said.',
          'Reach at least half of the points in each answer to pass.',
        ],
        example:
          'Goal → person → moment → options → choice → measure → risk\n\nA summary at the end: “I’d start with X for Y, measure Z, and stop if W.”',
        task: 'Your company makes a calendar for teams. Half of all new teams stop using it within two weeks.',
        prompts: [
          {
            ask: 'What would you want to learn before suggesting anything?',
            minutes: 4,
            points: [
              'Asked how “stop using” is defined and whether the data is right',
              'Compared teams that stay with teams that leave',
              'Looked for the step or the day when teams drop out',
              'Planned to talk to a few people who left',
            ],
            model:
              'I would check what counts as stopping, for example nobody creating an event for seven days, and whether the tracking is right. I would compare the first days of teams that stay and leave: size, invites sent, calendars connected. If most leave after day one, it is a setup problem. If they fade in week two, it is about habit. I would call five teams that left, because the numbers show where, not why.',
          },
          {
            ask: 'You learn that teams who invite a second person on day one usually stay. What does that tell you, and what does it not?',
            minutes: 4,
            points: [
              'Said that it is a link, not proof of a cause',
              'Gave another explanation, such as motivated teams doing more of everything',
              'Turned it into a test',
              'Avoided forcing people to invite others',
            ],
            model:
              'It suggests that a calendar is worth more once a teammate is in it. It could also be that keen teams invite people and would have stayed anyway. I would test it: show half of new teams an easy way to invite someone when they create a shared event. If more teams stay, and not only more invites are sent, the link was real. I would not block anyone who wants to try it alone first.',
          },
          {
            ask: 'Give two or three options and choose one.',
            minutes: 5,
            points: [
              'Offered options that differ in kind, not only in detail',
              'Compared them by help, cost and risk',
              'Chose one and gave a reason',
              'Said what you would not build yet',
            ],
            model:
              'One, ask for an invite when someone creates an event with a teammate’s name. Two, fill a new calendar with the team’s public holidays and an example week. Three, a setup call for larger teams. I would start with the first. It appears at a moment when a second person clearly helps, and we can build it in a week or two. The risk is that it annoys people, so we ask only once. The second is cheap but does not bring in a teammate. I would leave the setup call until we know which teams need it.',
          },
          {
            ask: 'How will you know whether it worked, and when would you stop?',
            minutes: 4,
            points: [
              'Named one main measure tied to teams staying',
              'Added at least one guardrail',
              'Set the time window and the size of the test before starting',
              'Said which result would make you stop or go back',
            ],
            model:
              'Main measure: the share of new teams with activity from two people in week two. Guardrails: invites marked as unwanted, and the share of people who finish creating an event. We would agree on the group size, let new teams join for two weeks and follow each one for two more. If creating events drops by more than two points, we stop. If nothing moves, we go back to the interviews.',
          },
        ],
        hint: 'Return to the person: a team lead on day one. What do they need before they can bring in a teammate?',
        takeaway:
          'Learn where people struggle, choose one bet and decide in advance how you will judge it.',
      }),
    ],
  },
]
