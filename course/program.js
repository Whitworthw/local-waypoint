import { decision, round } from './workshop.js'

export default [
  {
    id: 'program',
    since: '3.2.0',
    title: 'Program & project planning',
    summary: 'Turn a goal into a plan that survives other teams, risks, delays and honest status updates.',
    milestone: 'Rescue a late program and tell the leaders what they need to hear.',
    lessons: [
      decision({
        id: 'plan-goal',
        title: 'Set goals that you can grade',
        minutes: 6,
        why: 'Google’s public guide on OKRs asks for a few objectives, each with about three measurable results. A task list isn’t a goal.',
        steps: [
          'The objective says what you want to be true. The key results say how you’ll know.',
          'Write results, not activities. “Launch the page” is an activity. “30% finish sign-up” is a result.',
          'Grade each one from 0 to 1.0 at the end. For ambitious goals, about 0.6 to 0.7 is healthy.',
          'Keep the grade out of performance reviews. Otherwise people set easy goals.',
        ],
        example: `Objective   New customers succeed in their first week
KR 1        Finished setup: from 41% to 65%
KR 2        Setup questions to support: from 300 to 120 a month
KR 3        Time to the first report: from 3 days to 1`,
        task: 'Which one is the best key result?',
        options: [
          [
            'Hold eight training sessions and publish the new help center by the end of March.',
            'You could finish both and help nobody. They’re activities.',
          ],
          [
            'Customers finish their first report within one day, down from three.',
            'It has a start, a target and a change that customers feel. The team chooses how to get there.',
          ],
          [
            'Improve the onboarding experience significantly for all of our new customers.',
            'Nobody can say in March whether “significantly” happened.',
          ],
        ],
        correct: 1,
        hint: 'Which one can fail, even if everyone was busy?',
        takeaway: 'Few objectives, measurable results, honest grades.',
        challenge:
          'Rewrite this as an objective with two key results: “Migrate to the new billing system by June.”',
        model:
          'Objective: customers can trust every invoice. Key result one: wrong invoices fall from 2.1% to under 0.3% by the end of June. Key result two: closing the month takes two days instead of six. The migration is how we get there. If we found a better way, we’d still reach the goal.',
        docs: 'https://rework.withgoogle.com/en/guides/set-goals-with-okrs',
      }),
      decision({
        id: 'plan-break',
        title: 'Break the work into pieces that finish',
        minutes: 6,
        why: '“90% done” can last for months. Small pieces that are either finished or not tell you the truth.',
        steps: [
          'Start from the end: what must be true on the last day? Work backward.',
          'Cut into pieces of a few days, each with a result someone can check.',
          'Do the risky piece early. If it fails, you still have time.',
          'Find the longest chain of pieces that depend on each other. That chain sets the date.',
        ],
        example: `Contract signed  →  data access  →  import  →  test  →  launch
     10 d              5 d            8 d       4 d      1 d   = 28 days
Help pages  6 d
Training    9 d                     ← not on the longest chain`,
        task: 'In the example, a leader offers you one extra person. Where would they shorten the date?',
        options: [
          [
            'On the import, if the work can be split between two people.',
            'It’s on the longest chain. Every day saved there moves the launch, until another chain is longer.',
          ],
          [
            'On the training, since nine days is long for one person.',
            'Training runs alongside. Even at zero days, the launch would stay on day 28.',
          ],
          [
            'Spread across all tasks, so that everything gets done a little faster.',
            'Most of the help would land on tasks that don’t decide the date.',
          ],
        ],
        correct: 0,
        hint: 'Which chain adds up to the launch date?',
        takeaway: 'Small checkable pieces, risky ones first, and a close eye on the longest chain.',
        challenge: 'The contract step takes 10 days because of legal review. What can you do?',
        model:
          'I’d ask legal which clauses take the time, since most contracts have two or three. We could start from their standard text, or begin with test data while they review, so that the import doesn’t wait. I’d book their time now for the exact day the draft arrives. I wouldn’t ask them to hurry without giving them something that makes it easier.',
      }),
      decision({
        id: 'plan-depend',
        title: 'Get another team to deliver',
        minutes: 6,
        why: 'A program manager rarely has authority over the people who do the work. Dates that nobody agreed to aren’t dates.',
        steps: [
          'Say what you need, by when and why. Then ask what it costs them.',
          'Get a named person and a date in writing, set by them and not by you.',
          'Agree on an early sign, such as a first version two weeks before.',
          'When goals collide, bring both managers one question with two options.',
        ],
        example: `Need      Customer export with “region” field
By        March 14, first version March 1
Why       Launch in Canada can't be billed without it
Owner     Priya (data team), agreed Jan 20
If late   We launch with a manual list, 4 h of work a day`,
        task: 'The other team said yes in a meeting. A week later their plan doesn’t mention your item. What now?',
        options: [
          [
            'Escalate to their director at once, so that it gets the priority that it deserves.',
            'It might be a simple oversight. Going over someone’s head costs trust you’ll need later.',
          ],
          [
            'Trust the yes from the meeting and check again when the date gets close.',
            'By then the only options left are bad ones.',
          ],
          [
            'Ask their lead directly: is it planned, who has it, and what would have to give?',
            'You find out quickly whether it’s an oversight or a conflict. Both can still be solved.',
          ],
        ],
        correct: 2,
        hint: 'What don’t you know yet?',
        takeaway: 'A promise has a name, a date and an early check. Ask first, escalate with options.',
        challenge: 'Both teams have good reasons and no room. Write the message to both managers.',
        model:
          'We need a decision by Thursday. The data team can do either the region field or the audit export before March 14, not both. Without the region field, the launch in Canada needs four hours of manual work a day. Without the audit export, we’d miss a legal deadline on March 31. Priya and I recommend the audit first and the region field by March 28, with manual work until then. Do you agree?',
      }),
      decision({
        id: 'plan-risk',
        title: 'Keep a risk list that’s useful',
        minutes: 5,
        why: 'Most projects have a risk list that was written once and never opened. The surprise that hurts is usually on it.',
        steps: [
          'Write each risk as cause and effect: “If X happens, then Y.”',
          'Rate how likely it is and how bad it would be. Work on the ones that are high in both.',
          'For each, choose: avoid it, make it smaller, hand it over or accept it. Name an owner.',
          'Add a sign that tells you it’s starting. Look at the list every week.',
        ],
        example: `If the supplier's test takes longer than 2 weeks, we miss the launch.
Likely: medium   Bad: high   Owner: Omar
Smaller:  send samples Feb 1 instead of Feb 15
Sign:     no lab date by Jan 25`,
        task: 'Which entry helps the team most?',
        options: [
          [
            '“There’s a risk of delays because of resources and other priorities.”',
            'It’s true for every project in the world, and nobody can act on it.',
          ],
          [
            '“If Ana’s visa isn’t there by Feb 1, training slips a week. Ben is preparing as backup.”',
            'It has a cause, a date, an effect and something that’s already being done.',
          ],
          [
            '“Launch may fail. Probability 15%, impact 9, score 1.35, status amber, trend stable.”',
            'It looks precise but doesn’t say what could happen or what anyone should do.',
          ],
        ],
        correct: 1,
        hint: 'After reading it, does someone know what to do on Monday?',
        takeaway: 'If this, then that, an owner, an early sign. Read it every week.',
        challenge:
          'Do a “pre-mortem”: it’s six months from now and your project failed. Name three reasons.',
        model:
          'First, the sales team kept selling the old version because nobody changed their targets. Second, our only person who knew the old data left in month two. Third, we tested with ten clean customers, and the real data had duplicates. So this week I’ll talk to sales about targets, have Ben learn the old data with Ana, and test with the worst customer file that we have.',
      }),
      decision({
        id: 'plan-status',
        title: 'Write a status leaders can use',
        minutes: 5,
        why: 'A project that’s green for ten weeks and then suddenly red was never green. Honest yellow gets help in time.',
        steps: [
          'First line: on track, at risk or late, and the date.',
          'Then what changed since last time, the biggest risk and what you need from the reader.',
          'Leave out activities. “Had five meetings” tells nobody anything.',
          'Define the colors once. Yellow means that you’ll miss the date unless something changes.',
        ],
        example: `At risk: launch March 14, now more likely March 21
Changed   Lab test failed on one of four samples
Doing     New sample arrives Thursday, second lab booked
Need      Approval for $4,000 by Wednesday (Lena)`,
        task: 'You’re a week behind, but you might catch up. What color do you report?',
        options: [
          [
            'Green, because you’ve got a plan to catch up and don’t want to cause worry.',
            'If the plan fails, everyone finds out a week before launch, and asks why you hid it.',
          ],
          [
            'Red, so that you get as much attention and as many extra people as possible.',
            'If everything is red, red stops meaning anything.',
          ],
          [
            'Yellow, with the plan, the date when you’ll know, and what would help.',
            'People can help or prepare, and you’ve kept their trust either way.',
          ],
        ],
        correct: 2,
        hint: 'What would you want to know if you had promised the date to a customer?',
        takeaway: 'Color, change, risk, request. Report trouble while someone can still help.',
        challenge:
          'Your manager asks you to change yellow to green before the board meeting. What do you say?',
        model:
          'I understand that yellow raises questions. I can’t call it green, because today we’d miss the date. What I can do is make the yellow stronger: one sentence on the cause, the plan and the day we’ll know. Then the board sees that it’s under control. If you see a fact that I’ve got wrong, tell me and I’ll change it.',
      }),
      decision({
        id: 'plan-writing',
        title: 'Write one page that gets a decision',
        minutes: 6,
        why: 'Amazon’s public interview guide says that several business roles include a writing exercise. Clear writing shows clear thinking.',
        steps: [
          'Start with the decision you want and by when.',
          'Give the facts that matter, with numbers. Say where they come from.',
          'Show two or three real options with costs. Say which one you’d choose and why.',
          'Name the best argument against your own proposal.',
        ],
        example: `Decision   Close the Reno warehouse by June? Needed by Feb 10.
Facts      It ships 9% of orders and costs 21% of the budget.
Options    Close / keep / rent out half
We suggest Close. Saves $1.1M a year, delivery +1 day for 4% of customers
Against    Two of our largest customers are in that 4%.`,
        task: 'You have one page. Your draft starts with the history of the warehouse since 2016. What do you do?',
        options: [
          [
            'Start with the decision and the numbers, and link to the history.',
            'The reader knows after ten seconds what you want. Those who need background can get it.',
          ],
          [
            'Keep it, because the reader needs the full background to understand the proposal.',
            'Many readers will stop before the decision. They may know the history already.',
          ],
          [
            'Turn it into eight slides, so that there’s enough space for the history and the numbers.',
            'More space hides unclear thinking. The order is the problem, not the length.',
          ],
        ],
        correct: 0,
        hint: 'What must the reader know if they read only two lines?',
        takeaway: 'Decision first, facts with sources, real options, and the best argument against you.',
        challenge: 'Take a decision from your life or work and write its first two lines.',
        model:
          'I propose that we stop the Friday report from March 1. Four of the 22 people who get it have opened it since October, and it takes me three hours a week. Those four need two numbers from it, and I’d put them on the team page.',
        docs: 'https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/program-manager',
      }),
      round({
        id: 'plan-round',
        title: 'Mock round: rescue a program',
        why: 'Program rounds ask how you handle many teams, missing facts and bad news. They want order and honesty more than speed.',
        steps: [
          'Answer out loud. Say what you’d find out and what you’d decide.',
          'Name people and dates, even if you invent them.',
          'Mark only what you said. Cover at least half of each to pass.',
        ],
        example:
          'What must be true → what’s really done → longest chain → options → decision → new promise',
        hint: 'Before you promise a new date, find out why the old one failed.',
        takeaway: 'Find the truth, offer real options, get one decision, then keep a promise you can keep.',
        task: 'You take over a program with five teams. The launch is in six weeks. The status has been green for months, but in your first week two teams tell you that they’re far behind.',
        prompts: [
          {
            ask: 'How do you find out where things really stand?',
            minutes: 4,
            points: [
              'Talked to the people doing the work, not only the leads',
              'Asked to see finished results, not percentages',
              'Mapped what depends on what',
              'Made it safe to tell the truth',
            ],
            model:
              'I’d spend two days with the five teams and ask each one to show me what works today, not how much is done. I’d draw which piece waits for which. I’d start by saying that I’m not looking for who caused this. I’d also ask each team, “What do you know that the status doesn’t say?” In my experience, people have been waiting for that question.',
          },
          {
            ask: 'The honest date is ten weeks, not six. What do you bring to the leaders?',
            minutes: 4,
            points: [
              'Told them quickly, with the reason in one sentence',
              'Offered options with different scope, dates or costs',
              'Recommended one of them',
              'Said what they have to decide and by when',
            ],
            model:
              'I’d ask for 20 minutes this week. We won’t make March 14 with the full scope, because the import depends on a contract that was signed four weeks late. Option one: launch on March 14 for existing customers only. Option two: everything on April 11. Option three: March 28 with two extra people for the import. I recommend the first, since 80% of the value is there. I need your decision by Friday.',
          },
          {
            ask: 'How do you make sure that it isn’t green for months again?',
            minutes: 3,
            points: [
              'Defined colors with clear rules',
              'Checked finished pieces every week',
              'Thanked people for bad news early',
              'Looked back at the end and shared what was learned',
            ],
            model:
              'Every week each team shows one finished piece. If it isn’t shown, it isn’t done. Yellow means that we’ll miss the date unless something changes, and yellow gets help, not questions about guilt. The first time someone brings me bad news early, I’ll thank them in front of the group. After the launch, we’ll take an hour to write down the three things we’d do differently.',
          },
        ],
        docs: 'https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/technical-program-manager',
      }),
    ],
  },
]
