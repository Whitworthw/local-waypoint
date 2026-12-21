import { decision, round } from './workshop.js'
const code = (lesson) => ({ mode: 'js', ...lesson })

export default [
  {
    id: 'loop',
    since: '3.1.0',
    title: 'The interview loop',
    summary:
      'Handle everything around the questions: résumé, recruiter call, take-home, AI rules and the offer.',
    milestone: 'Practice the conversation about an offer until it feels normal.',
    lessons: [
      decision({
        id: 'loop-resume',
        title: 'Write a résumé line that says something',
        minutes: 6,
        why: 'A recruiter may give your résumé less than a minute. “Responsible for front-end development” tells them nothing that sets you apart.',
        steps: [
          'Start with a verb, say what you changed and for whom, then add the result or the size.',
          'Put the work that fits this job at the top. Use the words from the job post only where they are true.',
          'Keep the layout simple, with real text and normal headings. Never list a skill that you could not discuss for five minutes.',
        ],
        example:
          'Weak     Worked on accessibility for various components.\nStrong   Rebuilt 14 form components for keyboard and screen\n         reader use. Four product teams adopted them in a year.',
        task: 'Which line would you put on a résumé for a design systems role?',
        options: [
          [
            'Passionate team player with strong React, CSS and communication skills.',
            'Anyone could write this. It names no work that they could ask you about.',
          ],
          [
            'Cut the button variants from 31 to 6 and moved five apps with a codemod.',
            'It shows the size of the problem, what you did and that teams really changed over.',
          ],
          [
            'Responsible for the component library and for supporting several product teams.',
            'It describes a job, not what you achieved in it.',
          ],
        ],
        correct: 1,
        hint: 'Which line makes you want to ask, “How did you do that?”',
        takeaway: 'Verb, change, for whom, result.',
        challenge: 'Rewrite your weakest line. Check that you can defend every word.',
        model:
          'Before: “Helped to improve website performance.” After: “Reduced the load time of the product page from about 5 to 2 seconds on a mid-range phone by resizing images and removing nine scripts.” I can explain how I measured it, which scripts I removed, who had to agree and what I would do next.',
      }),
      decision({
        id: 'loop-recruiter',
        title: 'Use the recruiter call',
        minutes: 6,
        why: 'The first call is not just small talk. The recruiter knows the steps, the level and often the budget. They also want you to do well.',
        steps: [
          'Prepare 60 seconds about yourself that fit this role, and one reason for this company that is specific.',
          'Ask about the steps, what each interview tests, who you will meet, the level, the pay range and the timeline.',
          'Ask for what you need, such as extra time, captions or a different format. You can ask without naming a diagnosis. The company may ask for a document that explains the need, so ask early.',
        ],
        example:
          'Ask   What does each round focus on?\nAsk   Which language and editor will we use?\nAsk   What is the range for this level and location?\nAsk   What is your policy on AI tools in the interviews?',
        task: 'The recruiter asks for your salary expectation. You don’t know the range yet. What do you say?',
        options: [
          [
            '“I’d like to understand the level first. What’s the pay range for it?”',
            'It is polite and direct. Check the job post first, because many states now require a range there.',
          ],
          [
            '“Money isn’t important to me. I’m sure that your offer will be fair.”',
            'You give away your position and may waste time if the range does not work.',
          ],
          [
            '“I make this much now, so anything about 10% above that would be great.”',
            'Your current pay says little about this job’s value, and it can hold the offer down. In some states, employers may not even ask for it.',
          ],
        ],
        correct: 0,
        hint: 'Who has the information you are missing?',
        takeaway: 'Come away knowing the steps, the level, the range and the rules.',
        challenge: 'Answer “Why this company?” in three sentences. No flattery.',
        model:
          'You publish the accessibility reports for your products, including the failures. I have spent two years on that kind of work and want to be somewhere that takes it seriously. The role also sits between design and engineering, which is where I do my best work.',
      }),
      decision({
        id: 'loop-gap',
        title: 'Explain a layoff or a gap',
        minutes: 5,
        why: 'Many people in tech have been laid off or have taken a break. Most interviewers want to know what happened, in a sentence, and what you want now.',
        steps: [
          'Say it plainly: “My team was cut in March, along with 40 other people.” You do not have to apologize for it.',
          'You can keep health and family private. “I took time off for a family matter, and I’m ready to work again” is enough.',
          'Then move on to what you did since and to this job. Never invent a job or stretch dates. Background checks often compare them.',
        ],
        example:
          'Layoff   “My team was cut in March.”\nBreak    “I took eight months off to care for a parent.”\nThen     “Since June, I’ve been building a small booking\n          app to get back into React.”\nNow      “You’re working on booking flows, and…”',
        task: 'You were laid off in the spring. The interviewer asks, “Why did you leave your last job?” What do you say?',
        options: [
          [
            '“I felt that it was time for something new, so I moved on in the spring.”',
            'It is not true, and a reference may tell it differently. The truth would not have hurt you.',
          ],
          [
            '“My team was cut in March. I’d like to keep working on checkout, as you do.”',
            'It is short and honest, and it leads straight to this job.',
          ],
          [
            '“Management made bad decisions for years, and in the end my team had to pay for them.”',
            'It may be true, but they mostly hear how you talk about former employers.',
          ],
        ],
        correct: 1,
        hint: 'Which answer could you repeat to three people in the same words?',
        takeaway: 'One honest sentence, then look ahead.',
        challenge: 'They ask, “What have you been doing since then?” Answer for a six-month search.',
        model:
          'I took three weeks off first, and I needed them. Since then, I have spent my mornings on the search. In the afternoons, I rebuilt the booking page of a local tennis club, because I wanted to learn more about calendars and time zones. About 60 members use it. I enjoyed working with real users again, and I would like to do that as part of a team.',
      }),
      decision({
        id: 'loop-stuck',
        title: 'Get unstuck in a live interview',
        minutes: 6,
        why: 'Your mind goes blank ten minutes into the coding task. It happens to good engineers. What you do in the next minute matters more than the pause.',
        steps: [
          'Say where you are: what works, what does not and what you expect to happen. This often brings the next idea.',
          'Make it smaller. Take the tiniest input and trace it by hand, or write the simple slow version first.',
          'Ask one specific question. Take a hint, thank them and use it. Working well with a hint is a good sign, not a defeat.',
        ],
        example:
          '“The first window is right. After I move the left side,\nthe count is one too high. I expect 2 and get 3.\nLet me trace it with just ‘aab’.”',
        task: 'The interviewer says, “What happens if the list is empty?” What is probably going on?',
        options: [
          [
            'They are making small talk while you think about the main part.',
            'Interviewers rarely say something like this by accident.',
          ],
          [
            'They want to show you that you have already failed the task.',
            'If they had given up on you, they would not point you to something you can fix.',
          ],
          [
            'They may be pointing at a bug. Trace the empty list right now.',
            'A question like this is often a hint. Try the case out loud and fix what you find.',
          ],
        ],
        correct: 2,
        hint: 'Why would they pick that example?',
        takeaway: 'Say it, shrink it, trace it, ask.',
        challenge: 'With three minutes left, your solution is not finished. What do you do?',
        model:
          'I would stop adding code and make sure that the part I have runs. Then I explain the rest: “This handles one page. For several pages, I would keep the cursor here and add the results there. I would test the empty page and a repeated item first.” I also say what I would clean up. That shows them the full solution even if it is not typed out.',
      }),
      decision({
        id: 'loop-takehome',
        title: 'Keep a take-home under control',
        minutes: 6,
        why: 'The instructions say four hours. It would be easy to spend 20. A smaller, finished solution with clear notes often makes a better impression.',
        steps: [
          'Read it twice. List what is required and ask about anything unclear in one message.',
          'Set your own limit. Build the main path first, then errors and a few tests that matter.',
          'Write a short README: how to run it, what you decided, what you left out and what you would do next. Follow the rules on AI tools, and be ready to explain each line.',
        ],
        example:
          '0:00  read, questions, plan\n0:30  build the main path\n2:15  loading, empty and error states\n3:00  three tests, keyboard check\n3:30  README, fresh install, send',
        task: 'After three and a half hours, search works but the optional dark mode is missing. What do you do?',
        options: [
          [
            'Add dark mode tonight, since extras show how motivated you are.',
            'It was optional. A tired late change can break what works, and you go over the time they set.',
          ],
          [
            'Install it fresh, write the README and list dark mode as left out.',
            'They get something that runs, along with your reasons. That is how good work is handed over.',
          ],
          [
            'Send it now without any notes, so that you stay within the four hours.',
            'You save 30 minutes and leave them guessing about your decisions.',
          ],
        ],
        correct: 1,
        hint: 'What does the reviewer need to judge your work? A company that insists on a week of free work tells you something too.',
        takeaway: 'Finish the core, prove that it runs and explain your choices.',
        challenge: 'A company asks for a take-home that would take a full week, unpaid. What do you say?',
        model:
          'Thank you, the project looks interesting. I can put about four hours into it. I would build the upload with its error states and describe the rest in the README. If you need more to decide, I would be happy to do a live session or talk through similar work. Would that work for you?',
      }),
      decision({
        id: 'loop-portfolio',
        title: 'Prepare work you can show',
        minutes: 6,
        why: 'Interviewers may open your portfolio for the first time in the meeting. Two projects that you can explain well are worth more than twelve pictures.',
        steps: [
          'Choose two or three projects that fit the role. For each one: the problem, your part, a hard decision, the result.',
          'Show the way there: a rejected version, a test, a bug. Polished final pictures look the same everywhere.',
          'Check what you may share. Remove customer data. Test links, video and sound on another computer, and bring an offline copy.',
        ],
        example:
          'Project   returns page for a shoe shop\nMy part   prototype and front end, with 1 designer\nDecision  one question per screen, tested with 6 people\nResult    31% fewer calls about returns\nHonest    we never solved exchanges',
        task: 'Your best project is confidential. What do you do?',
        options: [
          [
            'Show it anyway, but ask everybody in the room to keep it to themselves.',
            'You break a promise in front of people who are deciding whether to trust you.',
          ],
          [
            'Leave it out and mention that your very best work is unfortunately all secret.',
            'It makes them curious and gives them nothing to judge.',
          ],
          [
            'Ask what you may share, then show the same skill in a new, made-up example.',
            'They see how you think and work, and nothing confidential leaves the company.',
          ],
        ],
        correct: 2,
        hint: 'What do they need to see to judge your work?',
        takeaway: 'Few projects, your decisions, nothing you may not share.',
        challenge: 'Someone asks, “Which part of this did you do yourself?” Answer for a team project.',
        model:
          'I built the prototype and the form logic. Mira designed the screens, and I suggested the single-question flow after our first test. Another team did the server part. I was in the meetings where we agreed on the data format. If you like, I can show you the piece I found hardest: keeping the answers when someone goes back.',
      }),
      decision({
        id: 'loop-ai',
        title: 'Ask about the AI rules',
        minutes: 5,
        why: 'One company expects you to use an AI assistant in the interview. Another one treats it as cheating. You cannot tell from the outside.',
        steps: [
          'Ask before each round, in writing: “May I use AI tools, search or autocomplete?” Rules can differ between rounds.',
          'If AI is allowed, you are still responsible. Say what you ask it, read the result, test it and correct it out loud.',
          'If it is not allowed, or nobody answers, do not use it. Hidden help can end the process, even after an offer.',
        ],
        example:
          'Allowed    “I’ll ask for a first version of the parser,\n            then test empty and broken input myself.”\nUnclear    ask again, and turn it off until you know\nForbidden  close it, including autocomplete',
        task: 'AI is allowed. The assistant writes a solution that passes the example. What do you do next?',
        options: [
          [
            'Read it, explain how it works and try inputs that could break it.',
            'It shows judgment, which is what the interviewer can still learn about you.',
          ],
          [
            'Move on to the next part, because the example has passed.',
            'One example proves little. You also show that you accept code without understanding it.',
          ],
          [
            'Delete it and write everything yourself, to prove that you can do it.',
            'The rules let you use it. They probably want to see how you work with it.',
          ],
        ],
        correct: 0,
        hint: 'What can only you add at this point?',
        takeaway: 'Ask first. Then use the tool in the open and own the result.',
        challenge: 'The interviewer asks how you use AI in your daily work. What do you say?',
        model:
          'I use it for first drafts of tests, for unfamiliar error messages and for boring changes across many files. I read every line before I commit it. Last month, it suggested a check that looked right but let empty names through. My test caught it. I do not paste customer data into it, and I do not use it for decisions about people.',
      }),
      decision({
        id: 'loop-questions',
        title: 'Ask questions that help you decide',
        minutes: 5,
        why: 'The last five minutes belong to you. Good questions show interest. More importantly, they protect you from the wrong job.',
        steps: [
          'Ask each person about something they know. An engineer can tell you about releases, a manager about expectations.',
          'Ask for a recent example instead of an opinion. “How did the last disagreement about scope go?” tells you more than “How is the culture?”',
          'Listen for what is missing. If three people describe the priorities differently, follow up.',
        ],
        example:
          'Engineer   What happened after the last bad release?\nManager    What would make you say after six months,\n           “I’m glad we hired this person”?\nDesigner   When do engineers join a project?',
        task: 'Which question tells you most about the workload?',
        options: [
          ['“Do you have a good work-life balance here at the company?”', 'Almost everybody will say yes.'],
          [
            '“When did someone last work on a weekend, and what for?”',
            'It asks for a real event. The answer and the pause before it both tell you something.',
          ],
          [
            '“What are the official working hours for people on this team?”',
            'Good to know, but official hours do not show what usually happens.',
          ],
        ],
        correct: 1,
        hint: 'Which one is hard to answer with a slogan?',
        takeaway: 'Ask for the last time it happened.',
        challenge: 'Write three questions for your next interview, each for a different person.',
        model:
          'For the engineer: “How long did your last change wait for review, and why?” For the product manager: “What did you decide not to build this quarter?” For the hiring manager: “Why is this position open, and what happened with the last person who had it?” I will ask two of them the same question about the most important goal and compare.',
      }),
      decision({
        id: 'loop-timing',
        title: 'Handle a deadline and leave well',
        minutes: 6,
        why: 'One company wants an answer by Friday. Your favorite is still two interviews away. You also still have a job.',
        steps: [
          'Ask the first company for more time and name a date. A few extra days is a normal request, though some will say no.',
          'Tell the other company the truth: you have an offer and need to answer by this date. Ask what they can do. Say that they are your first choice only if they are.',
          'Ask people before you name them as references. Leave out your current manager until you are ready for them to know.',
          'Before you resign, wait for the signed written offer and for any background check or other condition. Read what it says about noncompetes, side projects and repaying a bonus. Rules differ by state, so get advice if it matters.',
        ],
        example:
          '“Thank you, I’m very interested. I’m finishing one other\nprocess and want to give you a firm answer.\nCould I have until next Wednesday?”',
        task: 'Your favorite company says yes on the phone. When do you resign?',
        options: [
          [
            'Today, so that your current team gets as much notice as possible.',
            'If the offer changes or falls through, you have no job. Your team can wait a few days.',
          ],
          [
            'After a month in the new job, once you know that you like it.',
            'Holding two jobs in secret breaks most companies’ rules and people’s trust.',
          ],
          [
            'Once the written offer is signed and its conditions are cleared.',
            'Both sides have committed. Now you can give notice with a firm last day.',
          ],
        ],
        correct: 2,
        hint: 'What can still go wrong after a friendly phone call?',
        takeaway: 'Be open about dates. Resign only when it is in writing.',
        challenge: 'Write two messages: one to your favorite company and one to your current manager.',
        model:
          'To the company: “I have an offer that I need to answer by Wednesday. You are my first choice. Is there a way to finish the last two conversations before then?” To my manager, in person first: “I have accepted another job. My last day would be the 18th. I would like to use the time to hand over the checkout work, and I have started a list. Thank you for trusting me with that project.”',
      }),
      code({
        id: 'loop-offer',
        title: 'Compare offers year by year',
        minutes: 11,
        why: 'One offer has a higher salary. Another has shares and a signing bonus. The total for the first year can hide a drop in the second.',
        steps: [
          'Write down each part: salary, target bonus, signing bonus, shares and how they vest. Vesting means that the shares become yours over time.',
          'Add it up for each year. A signing bonus usually counts once, and you may have to pay it back if you leave early. With a “cliff,” often one year, no shares are yours before that date.',
          'Shares can go up, down or be worth nothing. Compare one case without them. Stock options are different: you pay to buy them, so do not count their full value. These numbers leave out taxes and benefits. Ask a professional about your own situation.',
        ],
        example: `Salary 100,000 · bonus 10% · signing 20,000
Shares 80,000 over 4 years, 25% each

Year 1   100,000 + 10,000 + 20,000 + 20,000 = 150,000
Year 2   100,000 + 10,000          + 20,000 = 130,000`,
        task: 'Write yearly(offer). offer is { salary, bonusPercent, signing, shares, vesting }, where vesting lists the percent for each year, such as [25, 25, 25, 25]. Return a list with the total for each year in vesting. The signing bonus counts only in the first year.',
        starter: `function yearly(offer) {
  return [offer.salary + offer.signing + offer.shares]
}
const result = yearly({
  salary: 100000, bonusPercent: 10, signing: 20000,
  shares: 80000, vesting: [25, 25, 25, 25]
})`,
        solution: `function yearly(offer) {
  const base = offer.salary + offer.salary * offer.bonusPercent / 100
  return offer.vesting.map((percent, year) =>
    base + offer.shares * percent / 100 + (year === 0 ? offer.signing : 0)
  )
}
const result = yearly({
  salary: 100000, bonusPercent: 10, signing: 20000,
  shares: 80000, vesting: [25, 25, 25, 25]
})`,
        tests: [
          ['Adds up each year', 'result.join()==="150000,130000,130000,130000"'],
          [
            'Uneven vesting changes the years',
            'yearly({salary:100000,bonusPercent:0,signing:0,shares:100000,vesting:[5,15,40,40]}).join()==="105000,115000,140000,140000"',
          ],
          [
            'Works without shares',
            'yearly({salary:90000,bonusPercent:0,signing:5000,shares:0,vesting:[25,25]}).join()==="95000,90000"',
          ],
          [
            'The bonus depends on the salary only',
            'yearly({salary:50000,bonusPercent:20,signing:10000,shares:0,vesting:[100]}).join()==="70000"',
          ],
          [
            'The offer is unchanged',
            '(()=>{const o={salary:1,bonusPercent:0,signing:1,shares:0,vesting:[50,50]};yearly(o);return o.vesting.join()==="50,50"&&o.signing===1})()',
          ],
        ],
        hint: 'Work out the salary plus bonus once. Then `map` over `vesting` and add the signing bonus when the index is 0.',
        takeaway: 'Look at every year, with and without the shares.',
        challenge: 'What else belongs in the decision that this function cannot see?',
        model:
          'The people I would work with and what I would learn. Health insurance, retirement, time off, visa and commute. What happens to the shares if I leave or the company is sold. Whether the bonus was paid in the last two years. How secure the job is. I would weigh these on one page, and then ask which offer I would regret turning down.',
      }),
      round({
        id: 'loop-round',
        title: 'Mock conversation: the offer',
        why: 'Negotiating feels awkward, so many people skip it. A short, friendly conversation that you have practiced makes it much easier.',
        steps: [
          'Set the timer and say your answers out loud. Imagine a recruiter on the phone.',
          'Mark what you covered. The sample uses made-up numbers.',
          'You pass with at least half of the points in every answer.',
        ],
        example:
          'Thank them → ask for it in writing → take time → one clear request with a reason → silence\n\nPractice the silence too.',
        task: 'A company you like has made you an offer. It is a little lower than you had hoped.',
        prompts: [
          {
            ask: 'The recruiter calls: “We’d love to have you! Can you accept today?”',
            minutes: 2,
            points: [
              'Thanked them and showed real interest',
              'Did not accept or give a number on the spot',
              'Asked for the full offer in writing',
              'Agreed on a day for the answer',
            ],
            model:
              'Thank you, that is great news. I really enjoyed meeting the team, especially the design session. I would like to look at everything carefully. Could you send me the full offer in writing, with the bonus, shares and benefits? I will get back to you by Thursday afternoon. Does that work for you?',
          },
          {
            ask: 'You have read it. Ask for more.',
            minutes: 3,
            points: [
              'Repeated that you want the job',
              'Made one clear request with a number',
              'Gave a reason based on the role, the market or another offer you really have',
              'Stopped talking and waited',
            ],
            model:
              'I am excited about the role, and I would like to make this work. The one thing I would like to talk about is the salary. The position includes leading the move for four teams. For that scope, the published ranges I have seen are higher. If you could get to 128,000 instead of 118,000, I would be ready to sign this week. Is that possible?',
          },
          {
            ask: '“Unfortunately, the salary is fixed at this level.” What now?',
            minutes: 3,
            points: [
              'Stayed calm and friendly',
              'Checked whether the level itself can be discussed',
              'Asked about other parts, such as signing bonus, shares, start date or time off',
              'Did not bluff about another offer',
            ],
            model:
              'Thank you for checking. Then I have two questions. Was the level decided on the basis of the interviews, and would the scope we discussed fit the next one? If the level stays, is there room in the signing bonus or the shares? A review of my pay after six months, in writing, would also help me. What do you think is realistic?',
          },
          {
            ask: 'You decide to decline. What do you say?',
            minutes: 2,
            points: [
              'Said no clearly in the first sentences',
              'Thanked specific people',
              'Gave a short, honest reason without criticizing',
              'Left the door open',
            ],
            model:
              'Thank you for your patience. I have decided not to accept the offer. It was a hard decision, because the conversation with Dana and Luis was the best one of my search. Another role fits better with the mentoring I want to do. I would be happy to stay in touch, and I hope we can work together another time.',
          },
        ],
        hint: 'One request, one reason, then a pause. You can always say, “Let me think about that and call you tomorrow.”',
        takeaway: 'Be warm about the job and clear about the request.',
      }),
    ],
  },
]
