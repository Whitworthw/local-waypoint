import { decision, round } from './workshop.js'

export default [
  {
    id: 'behavioral',
    since: '3.1.0',
    title: 'Behavioral interviews',
    summary: 'Turn your real work into short, honest stories that answer the question.',
    milestone: 'Get through a full behavioral round with your own examples.',
    lessons: [
      {
        id: 'story-bank',
        page: ['stories', 'Open your story bank'],
        mode: 'board',
        board: 'Story bank',
        title: 'Build a story bank',
        minutes: 9,
        why: '“Tell me about a time…” is hard to answer on the spot. Six to eight prepared stories cover most of these questions, because one story can answer several.',
        steps: [
          'List real moments: a conflict, a failure, a project you owned, an unclear goal, a time you changed someone’s mind and a time you helped someone grow.',
          'For each one, write down the situation, your decision, the result and what you learned, in one line each.',
          'Match the story to what the question tests. A good story about teamwork can be the wrong answer to a question about failure.',
        ],
        example:
          '“Tell me about a time you failed.”\nTests    owning a mistake, learning from it\nNeeds    your mistake, its effect, what changed\nAvoid    “I work too hard”',
        task: 'Sort these six notes by the question that each one answers best.',
        columns: ['Unsorted', 'Conflict', 'Failure', 'Ownership'],
        cards: [
          {
            id: 'Note 1',
            title:
              'I shipped a price change without a second check. 60 orders were wrong. I called the customers and added a review step.',
            to: 2,
            why: 'You made the mistake, it had an effect, and something changed because of it.',
          },
          {
            id: 'Note 2',
            title:
              'A designer and I disagreed about a hidden menu. We tested both versions with five people and used hers.',
            to: 1,
            why: 'Two people want different things and find a fair way to decide. You did not even have to win.',
          },
          {
            id: 'Note 3',
            title:
              'Nobody looked after the slow test suite. I measured it, got two hours a week for it and cut it from 40 to 12 minutes.',
            to: 3,
            why: 'Nobody asked you to. You saw a problem and stayed with it until it was solved.',
          },
          {
            id: 'Note 4',
            title:
              'Sales had promised a date without asking us. I met with them, we agreed on a smaller version and on a weekly check.',
            to: 1,
            why: 'The core is a disagreement between teams and how you worked it out.',
          },
          {
            id: 'Note 5',
            title:
              'I underestimated a migration by six weeks and said so too late. Now I share a range and update it every Friday.',
            to: 2,
            why: 'It is honest about your own misjudgment and shows what you do differently today.',
          },
          {
            id: 'Note 6',
            title:
              'After another team’s release, support got 30 calls about one button. I took it on, fixed it that day and wrote to each caller.',
            to: 3,
            why: 'You took responsibility for the result, beyond your own task.',
          },
        ],
        success: 'You can see what each story shows. Now write six notes of your own in the same format.',
        hint: 'Ask what the note mainly shows: two sides, your mistake, or a problem that you took on.',
        takeaway: 'Prepare stories, not answers. Then choose the one that fits.',
        challenge:
          'Write three notes from your own work, one for each column. The story bank on the Careers page helps you turn them into full stories.',
        model:
          'Conflict: I wanted to delay a release and the producer did not. We listed the three open problems and fixed the one that could lose data. Failure: I did not ask who used an old report and turned it off, and finance missed a deadline. Now I ask first and wait two weeks. Ownership: new people needed three days to set up their computers, so I wrote a script, and now it takes an hour.',
      },
      decision({
        id: 'story-shape',
        title: 'Give the story a shape',
        minutes: 6,
        why: 'Many answers spend two minutes on the background and ten seconds on what the person did. Interviewers need it the other way around.',
        steps: [
          'STAR stands for situation, task, action and result. Keep situation and task to about 20 seconds together.',
          'Give most of the time to your actions and the reasons for them. End with the result and one thing you learned.',
          'Aim for about two minutes, then stop. The interviewer will ask about the part they need.',
        ],
        example:
          'Situation  15 s   Checkout errors doubled after a release.\nTask        5 s   I was on call.\nAction     70 s   Compared, rolled back, found the cause, told support.\nResult     20 s   Working again in 25 minutes. New check caught two more since.',
        task: 'Your answer to “Tell me about a tough bug” has run for 90 seconds and you are still explaining the system. What do you do?',
        options: [
          [
            'Finish the background first, because the story makes no sense without it.',
            'You will use up the time before you reach your own work.',
          ],
          [
            'Speak faster so that the rest of the story still fits into the time.',
            'It gets harder to follow, and the balance is still wrong.',
          ],
          [
            'Say “the key part is what I did next” and go straight to your actions.',
            'You help the interviewer get what they need. They can ask about the system if it matters.',
          ],
        ],
        correct: 2,
        hint: 'Which part tells them how you work?',
        takeaway: 'Short setup, long action, clear result. Then stop.',
        challenge: 'Tell the checkout story in under two minutes. Record yourself once.',
        model:
          'Checkout errors doubled right after a release, and I was on call. I compared the errors by browser and saw that only Safari was affected. Since customers could not pay, I rolled back first and told support what to say. Then I found the cause: a date format that Safari read differently. I fixed it and added a test in Safari. Customers could pay again after 25 minutes, and the real fix went out the next day. That test has caught two similar bugs since. I learned to test date handling in each browser.',
      }),
      decision({
        id: 'story-impact',
        title: 'Give numbers you can stand behind',
        minutes: 6,
        why: '“I improved conversion by 40%” sounds impressive until someone asks, “How did you measure that?”',
        steps: [
          'Use the best number that you can explain: time saved, errors avoided, people helped. Say where it comes from.',
          'If you did not measure it, say so. Give a range or describe what changed.',
          'Say what others contributed. Do not share confidential figures. A relative change is usually fine.',
        ],
        example:
          'Weak     “I made the site 10x faster.”\nBetter   “The product page went from about 5 to 2 seconds\n          on a mid-range phone. We measured it in the lab.\n          Sales rose too, but a campaign started that week.”',
        task: 'You rebuilt a form with a teammate. Completed forms rose from 60% to 72%. There was no test. What do you say?',
        options: [
          [
            '“A teammate and I rebuilt it, and completions went from 60 to 72%. Part of it may be other causes.”',
            'The number is real, you share the credit and you say what it cannot prove. That builds trust.',
          ],
          [
            '“I increased completed forms by 20% on my own with a full redesign of the entire form page.”',
            'The math is defensible, but you leave out your teammate and claim a cause you cannot show.',
          ],
          [
            '“It went really well. I don’t have any numbers, but everyone at the company was happy with it.”',
            'You do have a number. Leaving it out makes your work look smaller than it was.',
          ],
        ],
        correct: 0,
        hint: 'Which answer would survive two follow-up questions?',
        takeaway: 'A modest number you can explain beats a large one you cannot.',
        challenge: 'You have no numbers for a project at all. How do you show its effect?',
        model:
          'I would describe the before and after. Support used to forward this question to us several times a week. After the change, I remember one in two months. I did not track it exactly. Three teams copied the pattern without being asked. If I did it again, I would count the questions for two weeks before the change.',
      }),
      decision({
        id: 'story-conflict',
        title: 'Answer “Tell me about a conflict”',
        minutes: 6,
        why: 'The interviewer listens for one thing: can you describe the other person fairly, even today?',
        steps: [
          'Choose a real disagreement about work. A personal feud or “I never have conflicts” does not help.',
          'Explain their view so well that they would agree with your description. Then say what you did to move forward.',
          'End with the result and the relationship afterward. It is fine if they turned out to be right.',
        ],
        example:
          'Me      wanted to wait and fix the export\nPriya   had promised a customer the date\nMove    asked what the customer needed on day one\nResult  shipped without the export, added it 9 days later\nAfter   she asks me earlier now',
        task: 'Which sentence belongs in this answer?',
        options: [
          [
            '“Priya never really understood the technical side of the problem.”',
            'You put her down, and the interviewer wonders how you will talk about them.',
          ],
          [
            '“Priya had given her word, and the customer had planned around it.”',
            'You show that she had a good reason. That makes your solution more believable.',
          ],
          [
            '“In the end I just did what Priya wanted, because I like to keep the peace.”',
            'It sounds friendly, but it does not show how you deal with a disagreement.',
          ],
        ],
        correct: 1,
        hint: 'Would Priya nod if she heard it?',
        takeaway: 'Describe the other side fairly. Then show how you both moved forward.',
        challenge: 'Tell a conflict story in which the other person was right.',
        model:
          'I wanted to rewrite our date picker. My teammate Sam thought we should repair it. I was sure of myself, so I asked for two days to compare both. The repair took four hours and fixed every reported bug. My rewrite would have taken three weeks. I said in the team meeting that Sam was right. Since then, I estimate the repair before I propose a rewrite.',
      }),
      decision({
        id: 'story-failure',
        title: 'Talk about a real failure',
        minutes: 6,
        why: '“My biggest failure is that I care too much” ends the conversation. A real mistake, told calmly, usually earns respect.',
        steps: [
          'Pick a mistake that mattered and was yours. Leave out ones that raise serious doubts about your honesty or safety.',
          'Say it in one sentence, without excuses. Then explain the effect and what you did about it.',
          'Finish with what changed, and give proof that it lasted, such as a later project.',
        ],
        example:
          'Mistake  I changed a shared component without telling anyone.\nEffect   Two teams’ pages broke on a Friday.\nRepair   Rolled back within the hour, called both teams.\nSince    A preview for every team. No repeat in 14 months.',
        task: 'The interviewer asks, “What would your manager say about it?” How do you answer?',
        options: [
          [
            '“She’d say that it could have happened to anyone in my position.”',
            'You move away from the responsibility that you had just taken.',
          ],
          [
            '“I’m not sure. We never really talked about it after that week.”',
            'It may be honest, but it suggests that nobody learned anything together.',
          ],
          [
            '“That I should have asked first. And that I called the teams myself.”',
            'It repeats the mistake plainly and adds what you did well.',
          ],
        ],
        correct: 2,
        hint: 'Which answer still owns the mistake?',
        takeaway: 'One sentence for the mistake. The rest for what you did and changed.',
        challenge: 'Write the first sentence of your failure story. No “but,” no “we.”',
        model:
          'Examples: “I told a customer that the feature was ready before I had tried it with their data.” “I noticed that our estimate was wrong in week two and said it in week five.” Each one names the mistake, says who made it and makes the listener want to know what happened next.',
      }),
      decision({
        id: 'story-influence',
        title: 'Lead without the title',
        minutes: 6,
        why: 'Senior roles ask how you got people to change something when you could not tell them to. “I convinced everyone with data” is rarely the full story.',
        steps: [
          'Start with what the other team wanted and why your idea was extra work for them.',
          'Show what you did to lower that cost: a small trial, help with the first change, a problem of theirs that you solved.',
          'Say what you gave up. Influence without a compromise often sounds invented.',
        ],
        example:
          'Goal      one error format across five teams\nTheir view  “It works. Why touch it?”\nMove      converted one service with them, on their worst error\nResult    support found causes in minutes, two teams asked to be next',
        task: 'What is the most convincing next line in this story?',
        options: [
          [
            '“Then the last two teams kept their format, and I built a small adapter.”',
            'It shows a realistic end and your judgment about what was worth pushing for.',
          ],
          [
            '“Then their managers told them that they had to switch by June.”',
            'That was authority from above. The question asked for your influence.',
          ],
          [
            '“Then everyone saw that I had been right from the very beginning.”',
            'It turns the story into a win over people you will need again.',
          ],
        ],
        correct: 0,
        hint: 'Which ending sounds like a real company?',
        takeaway: 'Make it easy, show it on their problem and accept a good enough result.',
        challenge: 'You have one meeting with a team that does not want your change. Plan it.',
        model:
          'I would open with their problem: “You spent two days on that outage last week.” Then I ask how they find the cause today, and listen. I show the same outage with the new format, using their own logs. I offer to convert one service with them on Thursday and to undo it if it does not help. I leave with one small yes and not a promise for everything.',
      }),
      decision({
        id: 'story-ambiguity',
        title: 'Show how you act when things are unclear',
        minutes: 6,
        why: '“Tell me about a time when the goal was unclear.” The answer should show how you made a small part clear, and then the next.',
        steps: [
          'Say what was unclear: the goal, the owner, the data or the technology. They need different first steps.',
          'Explain which question you answered first and why that one. A cheap test beats a long discussion.',
          'Tell how you kept people informed and when you changed direction.',
        ],
        example:
          'Request    “Do something with AI for support.”\nUnclear    which problem, who decides\nFirst      read 100 tickets with a support agent in one day\nFound      41 asked “Where is my order?”\nThen       a two-week trial for that one question',
        task: 'Why is reading 100 tickets a good first step to talk about?',
        options: [
          [
            'It shows that you work hard and do not mind boring tasks.',
            'Effort is not the point. The step matters because of what it answered.',
          ],
          [
            'It took one day and turned a vague wish into a specific problem.',
            'You found the most useful unknown and removed it cheaply.',
          ],
          [
            'It gave you a data set that you could use to train a model later on.',
            'That jumps to a solution. At that point, nobody knew which problem to solve.',
          ],
        ],
        correct: 1,
        hint: 'What did you know on the second day that you did not know on the first?',
        takeaway: 'Name the unknown, answer the most useful one cheaply and share what you find.',
        challenge: 'Your trial shows that the idea does not work. How do you tell this story?',
        model:
          'We tried it for two weeks. It answered 70% of the order questions, but the delivery data was a day old, so many answers were wrong. I recommended that we stop, and that we fix the delivery data first. It cost ten working days and saved us a project of about four months. Three months later, with live data, a simple status page solved most of it.',
      }),
      decision({
        id: 'story-feedback',
        title: 'Talk about hard feedback',
        minutes: 6,
        why: 'Interviewers ask what feedback you got and what you did with it. “I should delegate more” is safe, and they have heard it 50 times.',
        steps: [
          'Choose feedback that stung a little and was at least partly true. Repeat it in the other person’s words.',
          'Say how you reacted at first, honestly. Then explain what you tried.',
          'Show how you know that it changed: ask the same person later, or describe a new situation.',
        ],
        example:
          'Feedback  “You answer before people finish talking.”\nFirst     I felt attacked and explained myself\nTried     wrote questions down, let two people speak before me\nCheck     asked the same colleague after six weeks',
        task: 'They ask, “Do you still do it?” What is the best answer?',
        options: [
          [
            '“No, I fixed that completely. It’s no longer a problem for me.”',
            'Habits rarely disappear completely. A follow-up question will make this shaky.',
          ],
          [
            '“Yes, that’s just how I am, but the people who know me are used to it.”',
            'You sound as if you had given up and left it for others to deal with.',
          ],
          [
            '“When I’m stressed, sometimes. I ask someone to give me a signal.”',
            'It is honest, and it shows that you know when it happens and have a way to handle it.',
          ],
        ],
        correct: 2,
        hint: 'Which answer would your colleague confirm?',
        takeaway: 'The words, your reaction, the change, the proof.',
        challenge: 'You disagreed with a piece of feedback. How do you talk about it?',
        model:
          'My manager said that I was too careful with releases. I asked for examples and she named two delays. In one case, she was right: I was waiting for a check that nobody needed. In the other, we had found a serious bug. We agreed on a list of what blocks a release. I release faster now, and we no longer have to argue about it each time.',
      }),
      decision({
        id: 'story-level',
        title: 'Match the story to the level',
        minutes: 6,
        why: 'The same story can sound junior or senior. The difference is what you noticed, who it affected and how long the result lasted.',
        steps: [
          'Mid level: you solved a clear problem well and asked for help at the right time.',
          'Senior: you found the real problem, chose between options and helped others to be effective.',
          'Staff or manager: you changed how several teams work, and it continued without you. Companies use levels differently, so ask for the expectations.',
        ],
        example:
          'Mid      I fixed the slow search.\nSenior   I found that four pages had the same cause, fixed\n         the shared part and showed the team how to test it.\nStaff    I set a speed budget with three teams. A year later,\n         they still keep it, and I am no longer involved.',
        task: 'You are applying for a senior role. Which detail helps most in the search story?',
        options: [
          [
            'Why you fixed the shared part rather than each page on its own.',
            'It shows that you saw the pattern and made a choice others benefit from.',
          ],
          [
            'Which profiler you used and each setting you changed in it.',
            'It is good for a follow-up. By itself, it shows how you work with a tool.',
          ],
          [
            'How many hours you spent on it over the two weekends.',
            'Effort does not show judgment, and it may raise questions about how you plan.',
          ],
        ],
        correct: 0,
        hint: 'What does a senior see beyond the first slow page?',
        takeaway: 'Raise the level through scope and choices. Never by exaggerating.',
        challenge: 'You did senior work without the title. How do you say that?',
        model:
          'My title was front-end developer. For the last year, I led the move to the new checkout: I split the work, agreed on the interface with the payment team and reviewed the plans of two colleagues. My manager handled performance reviews and hiring. I am looking for a role where that is the job from the start.',
      }),
      decision({
        id: 'story-deep',
        title: 'Survive a project deep dive',
        minutes: 7,
        why: '“Tell me about something you built.” For the next 40 minutes, the interviewer keeps asking why. They want to know what you did and how well you understand it.',
        steps: [
          'Choose a project where you made decisions, ideally one that had a problem. Know its numbers and one diagram you can draw.',
          'Say “I” for your work and “we” for the team’s. Be ready for “What would you change?” and “What happens with ten times the load?”',
          'If you don’t know, say so, and then say how you would find out. Guessing is easy to notice.',
        ],
        example:
          'Two minutes   customer, problem, result, my part\nDiagram       five boxes, one arrow I can defend\nDecision      queue or direct call, and why\nFailure       what broke, how we noticed, what changed',
        task: 'They ask, “Why did you choose that database?” The team chose it before you joined. What do you say?',
        options: [
          [
            '“It scales better than the other databases on the market.”',
            'It is a claim you cannot support, and the next question will show that.',
          ],
          [
            '“It was there when I joined. Here is where it fit, and where it hurt.”',
            'It is honest and still shows that you understand the choice and its cost.',
          ],
          [
            '“I’d rather talk about the front end, because I did most of my work there.”',
            'You avoid the question. They may think that you never looked beyond your own part.',
          ],
        ],
        correct: 1,
        hint: 'You can be honest about who decided and still show judgment.',
        takeaway: 'Own your part, credit the rest and know why things are the way they are.',
        challenge: 'Prepare your two-minute opening for a project of your own.',
        model:
          'A logistics customer lost about 40 orders a week between two systems. I was the engineer on site for ten weeks. I found that a timeout in one system led to silent drops. I designed a retry with a unique ID per order and built a daily report. A colleague did the server part. Lost orders fell to zero or one a week. I would like to show you the retry, since that was the hardest part.',
      }),
      round({
        id: 'story-round',
        title: 'Mock round: behavioral interview',
        why: 'Behavioral rounds move quickly: a question every five to eight minutes, with follow-ups. Practice choosing a story and ending it.',
        steps: [
          'Use your own stories. Take up to 20 seconds to choose one. Saying “Let me think of a good example” is fine.',
          'Answer each question out loud in about two minutes, then score yourself strictly.',
          'You pass with at least half of the points in every answer.',
        ],
        example: 'Choose the story → 20 s setup → what I did and why → result → what I learned → stop',
        task: 'Imagine a friendly interviewer who takes notes and asks “Why?” a lot.',
        prompts: [
          {
            ask: 'Tell me about yourself.',
            minutes: 3,
            points: [
              'Stayed under two minutes',
              'Started with the present, not with school',
              'Chose two or three points that fit this role',
              'Ended with why you are talking to this company',
            ],
            model:
              'I am a front-end engineer. For the past three years I have worked on the checkout of an online shop, mostly on speed and accessibility. The work I am most proud of is making payment work with a keyboard, which I did together with two customers who are blind. Before that, I built marketing sites, so I also know the publishing side. I am here because you are building a design system for several products, and that is the part of my work I want to do more of.',
          },
          {
            ask: 'Tell me about a time you disagreed with a decision.',
            minutes: 3,
            points: [
              'Explained the other view fairly',
              'Said what you did to be heard',
              'Showed how you acted after the decision',
              'Gave the result, including who was right',
            ],
            model:
              'My lead wanted to build our own charts. I thought that a library would be enough. I wrote down both options with cost and risks, and he brought up one that I had missed: we needed to print them exactly. We built our own. I supported it and wrote the tests for printing. It took two weeks longer than planned, and printing works perfectly. For that requirement he was right. I now ask about unusual requirements first.',
          },
          {
            ask: 'Tell me about a time you had too much to do.',
            minutes: 3,
            points: [
              'Said how you decided what came first',
              'Told someone early that not everything would fit',
              'Named what you did not do',
              'Described the effect of that choice',
            ],
            model:
              'In one week I had a release, a sick teammate and a customer demo. I listed what would hurt people if it slipped. The release fixed wrong invoices, so it came first. On Monday I told the product manager that the new filter would move by a week, and why. For the demo, I used the version from the week before. The invoices were right on Thursday. The filter came eight days later, and nobody was surprised.',
          },
          {
            ask: 'Tell me about something you did that nobody asked for.',
            minutes: 3,
            points: [
              'Explained why the problem mattered',
              'Checked that it did not hurt your main work',
              'Said what you did yourself',
              'Showed that it lasted',
            ],
            model:
              'New colleagues kept asking the same ten questions, and setup took them three days. I kept a list for a month, then wrote short answers with links, about two hours in total. I asked the next new person to correct whatever was unclear. That has become a tradition: each new colleague improves the page. Setup now takes one day. My name is not on it anymore, and that is how I wanted it.',
          },
          {
            ask: 'Why do you want to leave your current job?',
            minutes: 2,
            points: [
              'Stayed honest and brief',
              'Spoke fairly about the current employer',
              'Said what you are looking for, and connected it to this role',
            ],
            model:
              'I have learned a lot there, and I like the people. The product is stable now, and most of the work is maintenance. I would like to build something from an early stage again, close to designers. Your team has done two launches this year and is hiring for the third. That is the kind of work I am looking for.',
          },
        ],
        hint: 'If no story fits, say what is closest: “I haven’t had exactly that, but something similar happened when…”',
        takeaway: 'Choose quickly, tell it honestly, stop on time.',
      }),
    ],
  },
]
