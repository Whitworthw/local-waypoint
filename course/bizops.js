import { decision, round } from './workshop.js'

export default [
  {
    id: 'bizops',
    since: '3.2.0',
    title: 'Business operations',
    summary: 'Keep a business running: processes, service goals, money, suppliers and calm in an incident.',
    milestone: 'Take over a messy operation and improve it with numbers.',
    lessons: [
      decision({
        id: 'ops-process',
        title: 'Find the bottleneck',
        minutes: 6,
        why: 'A process moves only as fast as its slowest step. Speeding up any other step just builds a bigger pile in front of it.',
        steps: [
          'Walk through one real case and write down each step, who does it and how long it takes.',
          'Separate working time from waiting time. Most delay is waiting.',
          'Find the step with the pile in front of it. Improve that one, then look again.',
        ],
        example: `Refund request   work     wait     can do per day
Read ticket      4 min    1 h      120
Check order      6 min    2 h       80
Approve          2 min    3 days    15   ← pile of 45
Pay out          3 min    1 h      160`,
        task: 'Customers wait more than three days for a refund. Which change helps most?',
        options: [
          [
            'Hire a second person to read tickets, since that’s where every request starts.',
            'Tickets would arrive at the approval step sooner and wait there just as long.',
          ],
          [
            'Buy software that shortens the order check from six minutes to one.',
            'Five minutes saved per case in a process that takes days. Nobody would notice.',
          ],
          [
            'Let the support team approve refunds under $50 themselves.',
            'Approval handles 15 a day. If most refunds are small, they skip the pile completely.',
          ],
        ],
        correct: 2,
        hint: 'Where is the pile?',
        takeaway: 'Follow one case, find the pile, fix that step and check where the pile moves.',
        challenge:
          'The approver worries about abuse if support approves small refunds. What do you propose?',
        model:
          'Let’s try it for four weeks with a limit of $50 per refund and two per customer. You check ten random ones each week. If more than one looks wrong, we pause and talk. Last quarter, 80% of requests were under $50, so you’d get about three a day instead of 15, and those are the ones that need your judgment.',
      }),
      decision({
        id: 'ops-slo',
        title: 'Decide how good is good enough',
        minutes: 6,
        why: '“It should always work” costs a fortune and is never true. Google’s public book on reliability sets a target below 100% on purpose.',
        steps: [
          'Measure what customers notice: orders shipped on time, pages that load, calls answered.',
          'Set a target that keeps them happy. 99.9% of a 30-day month allows about 43 minutes of downtime.',
          'What’s left over is a budget for errors. While there’s budget, take risks and change things. When it’s used up, make things stable first.',
        ],
        example: `Target   99.9% of 1,000,000 requests succeed
Budget   1,000 failures a month
Used     640 by day 12   → slow down risky changes`,
        task: 'Your service goal was met every month this year with 100%. The team ships once a quarter, “to be safe”. What do you conclude?',
        options: [
          [
            'There’s unused room for risk. Ship smaller changes more often and watch the budget.',
            'Perfect numbers with rare releases may mean that customers wait for improvements to get safety they never asked for.',
          ],
          [
            'The goal is too low, so raise it to 99.99%, because the team can clearly do it.',
            'It would make the team even more careful. Do customers need that?',
          ],
          [
            'Everything is going well, so change nothing and hold the team up as an example.',
            'Reliable, yes. But customers wait three months for each improvement.',
          ],
        ],
        correct: 0,
        hint: 'What is an error budget for?',
        takeaway: 'Set a target that customers need, then spend the difference on moving faster.',
        challenge: 'Explain to a sales leader why you don’t promise 100%.',
        model:
          'Nobody can keep that promise, and the customer’s own internet may fail more often than we do. We promise 99.9%, which is at most about 43 minutes in a month. Each extra nine usually costs a lot more, and that money would come out of features you’re asking for. If a customer needs more, let’s talk about what an outage costs them and price it.',
        docs: 'https://sre.google/sre-book/service-level-objectives/',
      }),
      decision({
        id: 'ops-runbook',
        title: 'Write a runbook someone can use at 3 am',
        minutes: 5,
        why: 'The one person who knows how to fix it is on a plane. A good runbook lets a tired colleague do it.',
        steps: [
          'Start with the sign: what does the person see that brought them here?',
          'Give steps that can be copied, with the result they should see after each.',
          'Say when to stop and whom to call.',
          'Test it with someone who has never done it. Watch and don’t help.',
        ],
        example: `Orders stopped arriving
1  Open the queue page. Normal: under 50. Over 500? Go to 2.
2  Press “Restart worker”. The number should fall within 2 minutes.
3  Not falling? Don’t restart again. Call the on-call engineer.
Last tested: Jan 12, by Ivy`,
        task: 'A new colleague tries your runbook and gets stuck at step 3: “Check whether the queue looks healthy.” What do you change?',
        options: [
          [
            'Add a chapter at the start that explains how the queue works in detail.',
            'It’s useful for training. At 3 am, nobody reads a chapter.',
          ],
          [
            'Replace it with the exact page, the normal range and what to do outside it.',
            '“Healthy” is something that only experts can see. A number works for everybody.',
          ],
          [
            'Have the colleague trained, because the runbook is meant for experienced people.',
            'The next new person would get stuck at the same place.',
          ],
        ],
        correct: 1,
        hint: 'What does the person need at that moment to go on?',
        takeaway: 'Signs, steps, expected results, a stopping point. Tested by someone new.',
        challenge: 'Write the first three lines of a runbook for something that only you know how to do.',
        model:
          'Monthly invoice run fails with “locked period”. 1: Open Settings, then Periods. Last month should say “open”. 2: If it says “locked”, ask Finance in their channel to open it. Don’t open it yourself. 3: When it says “open”, press Run again. You should see “214 invoices created”, give or take 20.',
        docs: 'https://sre.google/sre-book/being-on-call/',
      }),
      decision({
        id: 'ops-toil',
        title: 'Choose what to automate',
        minutes: 5,
        why: 'Google calls it toil: manual, repeated work that grows with the business and leaves nothing better behind. Its reliability teams aim to keep it below half of their time.',
        steps: [
          'List the repeated tasks with minutes per time and times per month.',
          'Try in this order: stop doing it, simplify it, automate it.',
          'Compare what you save in a year with the time to build it and keep it working.',
        ],
        example: `Copy numbers into slides   45 min × 4 per month   = 36 h a year
Reset passwords             3 min × 200 per month = 120 h a year
Yearly audit export        5 h × 1 per year       = 5 h a year`,
        task: 'Look at the three tasks. Building any automation takes about 20 hours. Where do you start?',
        options: [
          [
            'Password resets, with a self-service page.',
            'It saves the most, grows with every new person, and people get help in seconds.',
          ],
          [
            'The slides, because everyone finds them the most annoying.',
            'It would pay off within a year. But first ask who still reads the slides, and look at the bigger item.',
          ],
          [
            'The audit export, since five hours at once is the longest single task on the list.',
            'It would take four years to pay off, and the format may change by then.',
          ],
        ],
        correct: 0,
        hint: 'Multiply before you decide.',
        takeaway:
          'Stop, simplify, automate, in that order. Start where minutes times frequency is highest.',
        challenge:
          'Someone automated a report with an AI tool. How do you decide whether you can trust it?',
        model:
          'I’d run it next to the manual version for four weeks and compare every number. I’d want to know what it does when data is missing: does it stop or invent something? Someone has to own it, and it needs a simple check, such as a total that has to match the source. If a wrong number would reach customers, a person still looks before it’s sent.',
        docs: 'https://sre.google/sre-book/eliminating-toil/',
      }),
      decision({
        id: 'ops-incident',
        title: 'Run an incident calmly',
        minutes: 6,
        why: 'Ten people in a call, all talking, nobody deciding. Clear roles help more than extra people.',
        steps: [
          'One person leads and decides. They don’t fix anything themselves.',
          'One person fixes, with helpers. One writes to customers and leaders at fixed times.',
          'Stop the damage first. Find the cause later.',
          'Keep a log with times. You’ll need it for the review.',
        ],
        example: `14:02  Payments fail for about 30% of customers. Ivy leads.
14:05  Omar fixes, Lena writes updates. Next update 14:30.
14:19  Rolled back the 13:50 release.
14:24  Failures back to normal. Watching until 15:00.`,
        task: 'You lead an incident. The director joins and asks for the root cause every few minutes. What do you say?',
        options: [
          [
            '“We don’t know yet. Please stop interrupting, we’re trying to work here.”',
            'It’s honest but gives them nothing. They’ll ask someone else on the team next.',
          ],
          [
            '“It’s probably the database, we had something similar in March and it took two hours.”',
            'A guess turns into a fact on the way to the CEO.',
          ],
          [
            '“Three in ten payments fail. We’re rolling back now. Next update from Lena at 14:30.”',
            'It says what’s happening, what you’re doing and when they’ll hear more. The team can work.',
          ],
        ],
        correct: 2,
        hint: 'What does the director need in order to stop asking?',
        takeaway: 'One leader, clear roles, fixed update times. Restore first, explain later.',
        challenge: 'Write the customer message for this incident at 14:30.',
        model:
          'Between 13:50 and 14:24, about three in ten payments failed. Payments are working again now. If yours failed, you can safely try again. We’ve checked that no failed payment was charged. We’re watching closely and will share what happened by tomorrow at noon. We’re sorry for the trouble.',
        docs: 'https://sre.google/sre-book/managing-incidents/',
      }),
      decision({
        id: 'ops-postmortem',
        title: 'Learn without blaming',
        minutes: 6,
        why: 'If the review ends with “Sam should be more careful”, the next Sam will make the same mistake, and will hide it.',
        steps: [
          'Write the timeline with facts: what people saw and what they did.',
          'Ask why it made sense at the time. People act on what they know in that moment.',
          'Find several causes. What let the mistake through, and why did it take so long to notice?',
          'End with a few actions, each with an owner and a date. Check them.',
        ],
        example: `Weak    “Sam deleted the wrong table. Reminded everyone to be careful.”
Better  “The test and live windows look the same. Deleting needs no
         confirmation. The backup took 5 hours to load.
         → Red frame in live (Omar, Feb 3)
         → Confirm by typing the table name (Ivy, Feb 10)”`,
        task: 'Your list has 17 action items. What do you do?',
        options: [
          [
            'Keep all 17, because each one would make a repeat less likely.',
            'Most would never be done, and the important ones would drown among them.',
          ],
          [
            'Choose the three that would have changed the outcome most, with owners and dates.',
            'Three finished actions beat 17 good intentions. Put the rest on the normal list.',
          ],
          [
            'Assign all of them to the person who caused it, so that they learn the most from it.',
            'It’s a punishment by another name. Next time, people will keep quiet.',
          ],
        ],
        correct: 1,
        hint: 'Which actions will really be finished?',
        takeaway: 'Facts, several causes, a few actions with owners. No names as causes.',
        challenge: 'A leader asks in the review: “So whose fault was it?” What do you say?',
        model:
          'Sam ran the command, and Sam told us within two minutes, which saved us an hour. The more useful question is why one command could do this at all. The windows looked the same, and nothing asked for a confirmation. Anyone in the team could have done it. If we fix those two things, it’s far less likely to happen again, whoever is on shift.',
        docs: 'https://sre.google/sre-book/postmortem-culture/',
      }),
      decision({
        id: 'ops-money',
        title: 'Read a simple profit statement',
        minutes: 7,
        why: 'Every operations decision ends in money. You don’t need to be an accountant, but you need the ideas behind these few lines.',
        steps: [
          'Revenue minus the direct cost of what you sold is gross profit.',
          'Gross profit minus salaries, rent and marketing is operating profit.',
          'Unit economics ask: do we earn money on one more order?',
          'Profit isn’t cash. A profitable company can run out of money if customers pay late.',
        ],
        example: `One order
Price                  $40
Food and packing      −$22
Delivery               −$9
Payment fee            −$1
Left per order          $8    → 20% of the price
Fixed costs: $40,000 a month → 5,000 orders to break even`,
        task: 'Look at the example. Marketing wants to offer $10 off every order to grow quickly. What do you say?',
        options: [
          [
            'Do it. More orders will cover the fixed costs sooner.',
            'Each order would lose $2. More orders would mean a bigger loss.',
          ],
          [
            'Never give discounts, since they always teach people to wait for the next one.',
            'That can happen, but a first-order offer can pay off. Do the math with the return rate.',
          ],
          [
            'Not for every order. Offer it once to new customers if enough of them come back.',
            'One order loses $2. The second and later ones earn $8 each. Then it depends on how many return.',
          ],
        ],
        correct: 2,
        hint: 'How much is left per order after the discount?',
        takeaway: 'Know what’s left per unit before you try to grow it.',
        challenge: 'Delivery costs go up by $3 per order. Name three options and pick one.',
        model:
          'We’d keep $5 instead of $8, so break-even moves from 5,000 to 8,000 orders. We could raise the price by $3, set a minimum order, or combine deliveries into two time windows. I’d test the time windows in one city first, because customers don’t pay more, and measure cost per order and complaints for four weeks.',
      }),
      decision({
        id: 'ops-forecast',
        title: 'Plan people and stock for a peak',
        minutes: 6,
        why: 'Planning for the average means that you fail on the busiest day, and that’s the day customers remember.',
        steps: [
          'Start with last year’s same weeks, then adjust for growth and known events.',
          'Turn demand into work: orders times minutes divided by productive hours per person.',
          'Give a range and name the assumption that matters most.',
          'Decide early what you’ll do if demand is 30% higher or lower.',
        ],
        example: `Normal day     600 tickets
Peak week      × 1.8 last year, business grew by 10%
Forecast       600 × 1.8 × 1.1 ≈ 1,190 a day
Work           1,190 × 6 min = 119 h
People         119 h ÷ 6 productive h ≈ 20`,
        task: 'You have 14 people for the peak week in the example. It’s six weeks away. What’s the best plan?',
        options: [
          [
            'Combine three people borrowed from other teams, paid overtime and fewer avoidable tickets.',
            'It fits the short time, can be undone and also lowers the demand itself.',
          ],
          [
            'Hire six permanent people now, so that you’re ready for every peak from now on.',
            'After the peak you’d have six people too many, and six weeks is short for hiring and training.',
          ],
          [
            'Tell the 14 people about it in time, so that they can prepare for a demanding week.',
            'They’d be 40% over what they can do. Good will doesn’t answer 350 tickets a day.',
          ],
        ],
        correct: 0,
        hint: 'You can raise capacity or lower demand. How quickly does each work?',
        takeaway: 'Turn demand into hours, give a range, and mix quick capacity with less demand.',
        challenge: 'How would you lower the number of tickets before the peak?',
        model:
          'I’d sort last year’s peak tickets by reason. “Where’s my order?” is usually the largest. I’d send a tracking message before people ask and put the delivery dates on the product page. If that’s 30% of tickets and we avoid half of them, it’s about 180 a day less, or three people. I’d test it four weeks before the peak.',
      }),
      round({
        id: 'ops-round',
        title: 'Mock round: fix an operation',
        why: 'Operations interviews give you a mess and watch how you bring order into it: numbers first, then people, then change.',
        steps: [
          'Answer out loud with a structure: understand, measure, decide, check.',
          'Do the math in the open and say your assumptions.',
          'Mark only what you said. Cover at least half of each to pass.',
        ],
        example:
          'What does good mean? → follow one case → find the pile → try small → measure → write it down',
        hint: 'Talk to the people who do the work before you suggest a change.',
        takeaway: 'Numbers, the people who do the work, one change at a time, and a check afterward.',
        task: 'You take over returns at an online shop. It takes 16 days to refund a customer. The promise is 7. The team has eight people and a pile of 2,400 returns.',
        prompts: [
          {
            ask: 'What do you do in the first week?',
            minutes: 4,
            points: [
              'Followed real returns from start to end',
              'Asked the team what slows them down',
              'Measured waiting time and capacity per step',
              'Asked what the delay costs in money or complaints',
            ],
            model:
              'I’d follow ten returns from the parcel to the refund and work one shift with the team. For each step I’d write down how many come in, how many go out and how long they wait. I’d ask the team which cases they hate. I’d also ask support how many contacts are about late refunds, because that tells me what 16 days cost us.',
          },
          {
            ask: 'About 300 returns arrive each day, and the team finishes 320. How long until the pile is gone, and is that OK?',
            minutes: 3,
            points: [
              'Calculated 20 a day, or about 120 days',
              'Said that this is far too slow',
              'Offered at least two ways to go faster',
              'Kept the oldest or most urgent cases in mind',
            ],
            model:
              'We clear 20 more than we receive, so 2,400 would take 120 working days. That’s too slow. If we refunded items under $30 as soon as the parcel is scanned, and that’s half of them, those would need little more than a spot check. I’d also add two temporary people for four weeks. I’d start with the oldest cases, because those customers are the most upset.',
          },
          {
            ask: 'Two months later you’re at six days. How do you keep it there?',
            minutes: 3,
            points: [
              'Set a target and a warning level',
              'Named an owner for the number',
              'Wrote the process down and tested it with a new person',
              'Planned for the next peak',
            ],
            model:
              'I’d put one number on the wall: the age of the oldest return. At five days it’s yellow, and the team lead moves people. At seven I get a call. The new steps are in a runbook that our newest colleague has tested. Every month we look at the most common reasons for returns with the product team. And I’d plan January now, because that’s when returns double.',
          },
        ],
      }),
    ],
  },
]
