import { decision, round } from './workshop.js'

export default [
  {
    id: 'find',
    since: '3.4.0',
    title: 'Find the job',
    summary: 'Choose where to apply, let people find you, ask for a referral and spot a fake offer.',
    milestone: 'Have a short, useful conversation with someone who works where you want to work.',
    lessons: [
      decision({
        id: 'find-target',
        title: 'Choose where to apply',
        minutes: 6,
        why: 'Forty quick applications feel like progress. Ten that fit give you time to adapt your résumé, find a person to talk to and prepare.',
        steps: [
          'Write down what you need: the kind of work, the level, the place, the pay and one thing you won’t accept.',
          'In the ad, separate what the job can’t do without from what would be nice. You rarely need every line.',
          'For each job that fits, note why you, why them and one person you could ask. If you can’t fill in the first two, leave it.',
        ],
        example:
          'Job       front-end engineer, booking site\nMust      React, accessible forms\nNice      GraphQL, travel experience\nWhy me    rebuilt checkout forms for keyboard use\nWhy them  they publish their accessibility bugs\nAsk       Noor, worked with me until last year',
        task: 'You have two hours tonight and you found four ads. Which one gets the time?',
        options: [
          [
            'All four get the same résumé, so that you don’t miss a chance.',
            'Each one gets half an hour and none shows why you fit. A recruiter compares you with people who took the time.',
          ],
          [
            'The most famous company, although two of its three must-haves are missing.',
            'You can still try one day. Tonight your time does more where you can show what they need.',
          ],
          [
            'The one where you can prove both must-haves, though you lack a nice-to-have.',
            'You can show what the job depends on. One missing extra is normal.',
          ],
        ],
        correct: 2,
        hint: 'What does each job depend on, and where can you prove it?',
        takeaway: 'Fewer applications, each with a reason.',
        challenge: 'Say in two sentences why you fit a job you like. Use one thing you did as proof.',
        model:
          'The job is about forms that everyone can use, and that’s what I did for the last two years. I rebuilt the checkout of a shoe shop so that it works with a keyboard and a screen reader, and the number of abandoned orders went down.',
      }),
      decision({
        id: 'find-profile',
        title: 'Let recruiters find you on LinkedIn',
        minutes: 7,
        why: 'Recruiters search for a job title and skills. Your headline shows up next to your name, so it decides whether they open the rest.',
        steps: [
          'Put the job you want and what you’re good at in the headline. Use words from ads for that job, if they’re true for you.',
          'Start the About section with what you do and one result. Add the skills you want to be asked about, and how to reach you.',
          'Check that dates and titles match your résumé. Pin one piece of work that people can open.',
          '“Open to work” can be shown to recruiters only. LinkedIn says that it can’t guarantee your own company won’t see it.',
        ],
        example:
          'Before   Problem solver | Coffee lover | Open to opportunities\nAfter    Front-end engineer, React and accessible design systems',
        docs: 'https://www.coursera.org/articles/how-to-let-recruiters-know-youre-open-on-linkedin',
        task: 'You want a job as a data analyst after five years in store operations. Which headline works best?',
        options: [
          [
            'Data analyst | SQL and dashboards | 5 years in store operations',
            'It names the job, the skills to search for and what sets you apart. All of it has to be true.',
          ],
          [
            'Passionate, data-driven professional looking for a new challenge',
            'Nobody searches for these words, and they say nothing about your work.',
          ],
          [
            'Senior data analyst and machine learning expert at a large retailer',
            'It names a job you haven’t had. The first question in a call will show it.',
          ],
        ],
        correct: 0,
        hint: 'Which words would a recruiter type into the search?',
        takeaway: 'The job, the skills, the proof. In words people search for.',
        challenge: 'Say the first two sentences of your About section out loud.',
        model:
          'I turn store data into decisions. In my last job I built the report that showed which deliveries came late, and we cut empty shelves by a fifth in one season.',
      }),
      decision({
        id: 'find-show',
        title: 'Show your work without bragging',
        minutes: 6,
        why: 'A short post about something you built tells people more than a list of skills. It also gives others a reason to write to you.',
        steps: [
          'Start with the problem in one sentence that anyone understands. Then say what you tried, and what surprised you.',
          'Show it: a picture, a short video or a link that opens without an account. Describe the picture in its alt text.',
          'Name the people who helped and say what isn’t finished. Leave out customer names, internal numbers and secrets.',
          'End with one real question. Then answer the people who reply.',
        ],
        example:
          'Our form lost what people had typed when they went back.\nI fixed it by saving each step. The hard part: deciding when to forget it again.\nHere’s a 20-second video. How long would you keep a half-filled form?',
        task: 'You finished a side project. Which first line makes people read on?',
        options: [
          [
            'I’m humbled and thrilled to announce my latest groundbreaking project!',
            'Readers learn how you feel, not what you made. They scroll on.',
          ],
          [
            'I kept forgetting which plants I had watered, so I built a one-button app.',
            'It’s a small problem people know, and they want to see the solution.',
          ],
          [
            'React, TypeScript, Vite, IndexedDB and a service worker, all in one app.',
            'It helps a few people, who still don’t know what the app is for. Put the tools further down.',
          ],
        ],
        correct: 1,
        hint: 'Which line would make sense to someone outside your field?',
        takeaway: 'Problem, what you tried, what you learned, one question.',
        challenge: 'Tell the story of one thing you built in four sentences.',
        model:
          'My father couldn’t read the bus times on his phone, so I made a page that shows only the next two buses, very large. I thought the font size was the problem. It was the login. Now it opens without one, and he uses it every day.',
      }),
      decision({
        id: 'find-ask',
        title: 'Find the right person to ask',
        minutes: 7,
        why: 'In hiring data from 2021 to 2024, about 40 of 100 referred applications led to an interview, and about 3 of 100 from the open form. Referred people may also fit better, so a referral helps but doesn’t replace the fit.',
        steps: [
          'Look at people you once worked or studied with, not only close friends. In a study of 20 million LinkedIn members, moderately weak ties led to more new jobs than close ones.',
          'Ask someone who has seen your work. A stranger’s referral says little.',
          'Ask before you apply. Some companies only count a referral that comes before the application.',
          'Make it easy to say no. They put their name next to yours.',
        ],
        example:
          'Close friend     knows the same people and the same jobs as you\nFormer colleague works somewhere else, has seen your work   ← start here\nStranger         can tell you about the team, not about you',
        docs: 'https://www.ashbyhq.com/talent-trends-report/reports/referrals',
        task: 'You found a job you like. Who do you write to first?',
        options: [
          [
            'The head of the company, because a yes from the top counts most.',
            'They don’t know you and will hand it on, if they see it at all.',
          ],
          [
            'Everyone on LinkedIn who works there, with the same friendly message.',
            'People there talk to each other. The same text twice makes you look careless.',
          ],
          [
            'A former colleague who works there now, though you last spoke two years ago.',
            'They’ve seen your work and know the company. Two years is no reason not to write.',
          ],
        ],
        correct: 2,
        hint: 'Who can say something true about your work?',
        takeaway: 'Ask someone who has seen your work, before you apply.',
        challenge: 'Name three people from an earlier job or course. What did each of them see you do?',
        model:
          'Noor saw me calm down an angry customer and fix the bug the same day. Ben and I wrote the test plan for the new shop together. Ines was in my SQL course, and we solved the last project as a team. I’ll write to Noor first, because she works where I want to apply.',
      }),
      decision({
        id: 'find-message',
        title: 'Write a message that gets an answer',
        minutes: 7,
        why: 'Most people like to help if it takes them two minutes. A long message or a vague one makes work, so it waits and is forgotten.',
        steps: [
          'Say how you know each other or why you chose them. One sentence.',
          'Say which job it is, with the link, and why it fits you. Two sentences.',
          'Ask for one small thing they can answer on the phone. Offer an easy way out.',
          'No answer after a week? Send one friendly reminder, then leave it.',
        ],
        example:
          'Hi Noor, we worked on the returns page together at Alder.\nYour team is looking for a front-end engineer: [link]. I’ve spent the last\ntwo years on accessible forms, which the ad asks for.\nWould you feel comfortable referring me? If not, that’s fine. I’d also be\nglad to hear what the team is like.',
        task: 'You write to someone you don’t know, who has the job you want. What do you ask for?',
        options: [
          [
            '“Could you refer me? My résumé is attached and I’m a fast learner.”',
            'They can’t vouch for someone they’ve never met. You ask for the biggest favor first.',
          ],
          [
            '“How did you get from support to product? I’m trying the same step.”',
            'It’s one question that they can answer in two minutes, and it shows that you read their profile.',
          ],
          [
            '“Can I pick your brain sometime? I have lots of questions about it.”',
            'They don’t know what you want or how long it takes, so they put it off.',
          ],
        ],
        correct: 1,
        hint: 'Which one could they answer while waiting for the bus?',
        takeaway: 'Who you are, why them, one small question, an easy way out.',
        challenge: 'Say your message out loud. Could the other person answer it in two minutes?',
        model:
          'Hi Sam, I read your post about moving from support to product. I’m in support now and I’ve started to write the weekly report on what customers ask for. What was the first product task that someone trusted you with? A short answer would already help me a lot.',
      }),
      {
        id: 'find-scam',
        mode: 'board',
        board: 'Messages about jobs',
        title: 'Spot a fake job offer',
        minutes: 8,
        why: 'Fake recruiters copy real companies and write to people who need a job. They want your money, your documents or your accounts.',
        steps: [
          'Look the job up on the company’s own website. Type the address yourself, or call a number you found there.',
          'Search for the name of the company or the person together with “scam”.',
          'Honest employers never ask you to pay to get a job. If they send you a check and want part of the money back, it’s a fraud.',
          'Give your Social Security number or bank details only after a real, signed offer that you have checked.',
          'Talk to someone you trust before you say yes. A real employer can wait a day.',
        ],
        example:
          'Real      a link to the job on the company’s website, a call with a person\nCheck     a recruiter you don’t know, a small agency, a new company\nFraud     pay first, buy equipment first, keep it secret, decide now',
        docs: 'https://consumer.ftc.gov/articles/job-scams',
        task: 'Sort these six messages. Which ones may be real once you’ve checked them, and where do you stop?',
        columns: ['Unsorted', 'Check, then reply', 'Stop'],
        cards: [
          {
            id: 'Message 1',
            title:
              '“You’re hired! We’ll mail a check for your laptop. Send what’s left to our supplier today.”',
            to: 2,
            why: 'The check bounces later, and the money you sent is gone.',
          },
          {
            id: 'Message 2',
            title:
              '“I recruit for Alder. The job is on our careers page, number 4471. Do you have 20 minutes this week?”',
            to: 1,
            why: 'You can look up the number on the company’s own website before you answer.',
          },
          {
            id: 'Message 3',
            title: '“Remote job, $400 a day, 1 hour. Reply YES and we’ll go on by private chat.”',
            to: 2,
            why: 'Big pay for little work, no company, and a move to another app right away.',
          },
          {
            id: 'Message 4',
            title:
              '“I work for a small agency. Our client wants to stay unnamed for now. I can tell you more on a call.”',
            to: 1,
            why: 'Agencies do this. Look up the agency, and share no documents until you know the client.',
          },
          {
            id: 'Message 5',
            title:
              '“Before the interview, we need a photo of your ID and your bank account for the payroll file.”',
            to: 2,
            why: 'Nobody needs your bank account before there’s a job. This is how identities get stolen.',
          },
          {
            id: 'Message 6',
            title:
              '“The training costs $150. You’ll get it back with your first pay, but the place is only free until tonight.”',
            to: 2,
            why: 'You pay to get a job, and they rush you. Either one is enough to stop.',
          },
        ],
        success:
          'You stopped where someone wanted money, documents or speed, and you check the rest yourself.',
        hint: 'Who pays whom? What do they want to have before you’ve talked to anyone?',
        takeaway: 'Never pay to get a job. Check it on the company’s own website.',
        challenge: 'A friend is excited about an offer that sounds like message 1. What do you say?',
        model:
          'I’d be happy for you, and I want to be sure it’s real. Let’s find the company’s number on its own website and ask about the job together. Please don’t cash the check or send anything until we’ve talked to them. If you’ve already sent money, call your bank now. You can also report it at ReportFraud.ftc.gov. This happens to smart people, and it isn’t your fault.',
      },
      {
        id: 'find-track',
        mode: 'js',
        title: 'Know when to follow up',
        minutes: 10,
        why: 'After ten applications nobody remembers who has answered. A small list tells you what to do next, and you don’t have to check your inbox all day.',
        steps: [
          'For each application, note the company, the day you sent it, whether they answered and whether you’ve reminded them.',
          'A week without an answer is a good time for one short reminder. One is enough.',
          'Look at the list on two fixed days a week, not every hour.',
        ],
        example:
          'const waited = 20 - 5   // 15 days\nconst due = waited >= 7  // true\n\n// Today is day 20.\n// Alder  sent day 5   no answer  → remind\n// Birch  sent day 16  no answer  → wait\n// Cedar  sent day 2   answered   → nothing to do',
        task: 'Write followUps(list, today). Return the names of the companies to remind: no answer, not reminded yet and sent at least 7 days ago. Put the one that has waited longest first, and leave list as it is.',
        starter: `function followUps(list, today) {
  return list.map((item) => item.company)
}
const result = followUps([
  { company: 'Birch', sent: 16, answered: false, reminded: false },
  { company: 'Elm', sent: 12, answered: false, reminded: false },
  { company: 'Alder', sent: 5, answered: false, reminded: false },
  { company: 'Cedar', sent: 2, answered: true, reminded: false }
], 20)`,
        solution: `function followUps(list, today) {
  return list
    .filter((item) => !item.answered && !item.reminded && today - item.sent >= 7)
    .sort((a, b) => a.sent - b.sent)
    .map((item) => item.company)
}
const result = followUps([
  { company: 'Birch', sent: 16, answered: false, reminded: false },
  { company: 'Elm', sent: 12, answered: false, reminded: false },
  { company: 'Alder', sent: 5, answered: false, reminded: false },
  { company: 'Cedar', sent: 2, answered: true, reminded: false }
], 20)`,
        tests: [
          ['Lists who to remind, longest wait first', 'result.join()==="Alder,Elm"'],
          [
            'Exactly 7 days is long enough',
            'followUps([{company:"A",sent:3,answered:false,reminded:false}],10).join()==="A"',
          ],
          [
            '6 days is too early',
            'followUps([{company:"A",sent:4,answered:false,reminded:false}],10).length===0',
          ],
          [
            'Nobody gets a second reminder',
            'followUps([{company:"A",sent:1,answered:false,reminded:true}],30).length===0',
          ],
          [
            'The list keeps its order',
            '(()=>{const l=[{company:"A",sent:9,answered:false,reminded:false},{company:"B",sent:1,answered:false,reminded:false}];followUps(l,30);return l[0].company==="A"&&l.length===2})()',
          ],
        ],
        hint: 'Use `filter` for the three conditions, `sort` by the day it was sent, then `map` to the name. `filter` makes a new list, so sorting it is safe.',
        takeaway: 'One reminder after a week. The list remembers, so you don’t have to.',
        challenge: 'Say a reminder out loud that takes less than 15 seconds.',
        model:
          'Hi Dana, I applied for the front-end job last Monday and I’m still very interested. Is there anything else you need from me? Thank you, and have a good week.',
      },
      round({
        id: 'find-round',
        title: 'Mock conversation: 15 minutes with an insider',
        why: 'Someone who works there can tell you what the ad doesn’t. If the talk goes well, they may offer to refer you without being asked.',
        steps: [
          'Set the timer and say your answers out loud. Imagine a video call with someone you don’t know well.',
          'You asked for the talk, so you lead it and you end it on time.',
          'You pass with at least half of the points in every answer.',
        ],
        example:
          'Thank them → who you are, in 30 seconds → 3 questions → one next step → end on time\n\nThey should talk more than you do.',
        task: 'Robin works as an engineer at a company you like and has agreed to talk for 15 minutes. You found an open job there.',
        prompts: [
          {
            ask: 'Robin joins the call: “Hi! So, what can I do for you?”',
            minutes: 2,
            points: [
              'Thanked them for the time',
              'Said who you are in two or three sentences',
              'Said what you’d like to find out',
              'Kept an eye on the 15 minutes',
            ],
            model:
              'Hi Robin, thank you for taking the time. I’m a front-end engineer, and for the last two years I’ve mostly built forms for a travel company. I saw that your team is hiring, and I’d like to understand what the work is really like before I apply. I have three questions, and I’ll make sure we’re done in 15 minutes.',
          },
          {
            ask: 'Ask your three questions.',
            minutes: 3,
            points: [
              'Asked about their own experience, not what’s on the website',
              'Asked what’s hard about the work',
              'Asked what people who do well there have in common',
              'Asked one question at a time and left room for the answer',
            ],
            model:
              'What did you work on last week, and how much of it was planned? … Thank you. What’s the hardest part of your job that the ad wouldn’t mention? … That’s helpful. And when someone new does really well on your team, what do they do differently from others?',
          },
          {
            ask: 'Robin says: “You should apply! What are you good at?”',
            minutes: 2,
            points: [
              'Chose one strength that fits the job',
              'Gave one example with a result',
              'Connected it to something Robin said',
              'Stopped after about a minute',
            ],
            model:
              'I’m good at making complicated forms simple. At my last company people gave up on a booking form with nine steps. I watched five of them use it, cut it down to four steps, and one third fewer people left. You said that your team struggles with the settings page, and that sounds like the same kind of problem.',
          },
          {
            ask: 'The time is almost up. How do you end the call?',
            minutes: 2,
            points: [
              'Watched the time and said so',
              'Asked for a referral only as an open question, with an easy way to say no',
              'Asked who else would be good to talk to',
              'Thanked them and said what you’ll do next',
            ],
            model:
              'We have two minutes left, so one last thing. I’d like to apply this week. If you’d feel comfortable referring me, I’d be grateful, and if it’s too early for that, I completely understand. Is there anyone else I should talk to? Thank you, Robin. The part about the settings page really helped. I’ll let you know how it goes.',
          },
        ],
        hint: 'Write down three questions before the call. If you get stuck, ask, “What did you wish you had known before you started?”',
        takeaway: 'Be curious first. Ask for the referral last, and make “no” easy.',
      }),
    ],
  },
]
