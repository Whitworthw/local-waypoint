import { decision, round } from './workshop.js'

export default [
  {
    id: 'onboarding',
    since: '3.2.0',
    title: 'Your first 90 days',
    summary: 'Start a job well: learn the place, ship something small, ask good questions and build trust.',
    milestone: 'Walk your manager through a 90-day plan and what you learned.',
    lessons: [
      decision({
        id: 'start-plan',
        title: 'Plan your first 90 days',
        minutes: 6,
        why: 'New people often try to impress in week one with a big idea. What builds trust is learning fast and finishing something useful.',
        steps: [
          'Days 1 to 30: learn. Meet people, read, set up your tools and finish one small task.',
          'Days 31 to 60: contribute. Own a piece of work with some help.',
          'Days 61 to 90: own. Run something end to end and suggest one improvement.',
          'Ask your manager in week one: “What would make you say, in three months, that hiring me was a good decision?”',
        ],
        example: `Day 30   I can explain what we do and for whom. One small change is live.
Day 60   I own the weekly report. I needed two reviews, not five.
Day 90   I led the export fix and wrote the guide I was missing.`,
        task: 'It’s your third day. You see that the release process is slow and you know a better one from your last job. What do you do?',
        options: [
          [
            'Write it down, go through one release yourself, then ask why it’s built like this.',
            'You learn the reasons and win allies. In week six your proposal will fit the real problem.',
          ],
          [
            'Present the better process at Friday’s team meeting, while your view is fresh.',
            'You don’t know yet why it works this way. A proposal without that history often sounds like criticism.',
          ],
          [
            'Say nothing, because new people shouldn’t comment on how the team works.',
            'Your fresh eyes are valuable. Keep notes and bring them up once you understand the context.',
          ],
        ],
        correct: 0,
        hint: 'What do you need to know before your idea can be right for this team?',
        takeaway: 'Learn, contribute, own. Agree with your manager on what each stage looks like.',
        challenge: 'Your manager has no onboarding plan for you. What do you send them on day two?',
        model:
          'Here’s a first draft of my plan. By day 30 I’d like to know our customers and main systems and to have one small change live. By day 60 I’d like to own one recurring piece of work. By day 90, one project. Could you correct it and name five people I should meet? I’ll bring it to our weekly talk, so we can see whether I’m on track.',
        docs: 'https://handbook.gitlab.com/handbook/people-group/general-onboarding/',
      }),
      decision({
        id: 'start-map',
        title: 'Learn who decides what',
        minutes: 5,
        why: 'The org chart shows who reports to whom. It doesn’t show who gets asked before anything ships.',
        steps: [
          'Ask each person you meet the same four questions: What do you own? What do you need from my team? What went wrong last time? Who else should I talk to?',
          'Draw a simple map: who decides, who gives input, who has to know.',
          'Keep a list of words and abbreviations. Offer it to the next new person.',
        ],
        example: `Pricing page change
Decides   Lena, product
Input     Omar (legal), Ivy (support)
Informed  Sales, every Tuesday
Surprise  Nobody ships in the last week of a quarter`,
        task: 'You have a 30-minute first meeting with someone from the support team. How do you use it best?',
        options: [
          [
            'Explain your background and what you plan to change.',
            'It’s about you. You leave without knowing what their day looks like.',
          ],
          [
            'Go through the org chart with them, to be sure that you have all names and titles right.',
            'You can read that yourself. Use the time for what isn’t written down.',
          ],
          [
            'Ask what customers complain about most and how your team could help.',
            'You learn a real problem and show that you’ll listen. Both pay off within weeks.',
          ],
        ],
        correct: 2,
        hint: 'What does this person know that no document says?',
        takeaway: 'Ask everyone the same few questions, and map who decides.',
        challenge: 'Write the message that asks a busy colleague for a first meeting.',
        model:
          'Hi Omar, I joined the web team on Monday. Lena said you know better than anyone what goes wrong when we change prices. Could I have 20 minutes this week or next? I’d like to know what you own and what you need from us. If it’s easier, I can send you three questions in writing.',
      }),
      decision({
        id: 'start-ship',
        title: 'Finish something small in week one',
        minutes: 5,
        why: 'Meta described its engineering bootcamp years ago: new engineers fix real bugs early, with a mentor. Small real work teaches more than reading.',
        steps: [
          'Choose something real, small and safe. A typo, a broken link or a confusing message all count.',
          'The goal is the path, not the change: tools, review, release, and seeing it live.',
          'Write down every place where you got stuck. Then fix the guide. That’s your second contribution.',
        ],
        example: `Mon   Laptop, access, first build
Tue   Picked: wrong date format in an email
Wed   Change ready, asked for a review
Thu   Two comments fixed, live at 2 pm
Fri   Added three missing steps to the setup guide`,
        task: 'Your manager offers three starter tasks. Which one do you take first?',
        options: [
          [
            'Redesign the settings page, a big item that everyone will notice.',
            'It needs decisions and history you don’t have. After three weeks there may be nothing to show.',
          ],
          [
            'Fix the wrong unit in the monthly report. Two people asked for it.',
            'It’s real, small and wanted. You learn the whole path from a request to a finished result.',
          ],
          [
            'Read all of the documentation first, and choose a task in week three when you know enough.',
            'You’ll forget most of what you read without a use for it. A small task shows you what to read.',
          ],
        ],
        correct: 1,
        hint: 'Which one can be finished by Friday and still matters to someone?',
        takeaway: 'Ship something small and real, then improve the path for the next person.',
        challenge: 'You’re not an engineer. What’s your version of a small first delivery?',
        model:
          'In people operations, I’d take one question that new hires keep asking and turn the answer into a short page. In operations, I’d fix one step of a weekly report. In program management, I’d take over the notes and open actions of one meeting. Each is done in a week, helps someone and shows me how things get approved.',
        docs: 'https://engineering.fb.com/2009/11/19/production-engineering/facebook-engineering-bootcamp/',
      }),
      decision({
        id: 'start-ask',
        title: 'Ask for help so that people like helping',
        minutes: 5,
        why: 'Waiting too long costs a day. Asking too early costs someone else’s focus. A simple rule solves both.',
        steps: [
          'Set a limit, such as 20 minutes of trying. Then ask.',
          'Say what you want to achieve, what you tried and what happened. Paste the exact error.',
          'Ask in the team’s channel unless it’s private. Others learn too, and more people can answer.',
          'When you have the answer, write it where the next person will look.',
        ],
        example: `Trying to: run the shop locally
Tried:     setup guide, steps 1–6, twice
Got:       “port 5432 already in use” at step 5
I think:   an old database is running. OK to stop it?`,
        task: 'You’ve been stuck on access to a tool for 40 minutes. How do you ask?',
        options: [
          [
            '“Hi! Quick question, are you around?”',
            'The person has to answer before they know what it’s about. That adds a wait to every step.',
          ],
          [
            '“Nothing works here, and the documentation is out of date. Can someone please set up my account properly?”',
            'It sounds like blame and doesn’t say which tool or which error.',
          ],
          [
            '“I can’t open Atlas. It says ‘no role’. I requested ‘viewer’ at 9. Is that the right role?”',
            'One message holds the goal, the error, what you did and a question that takes ten seconds to answer.',
          ],
        ],
        correct: 2,
        hint: 'Could someone answer without asking you anything back?',
        takeaway: 'Try for a set time, then ask with goal, attempt, result and guess.',
        challenge: 'You asked the same question twice this month. What do you do about it?',
        model:
          'I’d own it and say, “You explained this to me before, sorry. I’m writing it down now.” Then I’d put it in my notes with a word I’d search for, and in the team guide if it’s missing there. Asking twice happens to everyone. A note that I can find again keeps it from happening a third time.',
      }),
      decision({
        id: 'start-manager',
        title: 'Use the weekly talk with your manager',
        minutes: 5,
        why: 'Your one-on-one isn’t a status report. It’s the one meeting that is about you, and you own the agenda.',
        steps: [
          'Send three points the day before: something you need, something you’re unsure about, something you learned.',
          'Bring a problem with your suggestion. “I’d do X, because Y. Anything I’m missing?”',
          'Ask for feedback on one concrete thing: “How was my summary in yesterday’s review?”',
          'Agree how they like bad news. The answer is nearly always “early”.',
        ],
        example: `1  Need    A decision on the export format by Thursday
2  Unsure  Ben and I disagree on the test plan. My view is…
3  Learned Finance closes on day 3, so our report was always late
   Ask     What’s one thing I should do differently?`,
        task: 'You’ll miss Friday’s deadline by about two days. It’s Tuesday. When do you tell your manager?',
        options: [
          [
            'Now, with the reason and two ways to handle it.',
            'On Tuesday there are still choices, such as less scope, more help or a new date.',
          ],
          [
            'On Friday, together with an exact new date and a full explanation.',
            'By then nobody can help or adjust. The delay is now a surprise.',
          ],
          [
            'Only if they ask. You may still be able to catch up by working in the evenings.',
            'Hope isn’t a plan. If it fails, you’ve hidden a risk that you knew about for three days.',
          ],
        ],
        correct: 0,
        hint: 'On which day do people still have options?',
        takeaway: 'Own the agenda, bring a suggestion, and share bad news while it can still be fixed.',
        challenge: 'Your manager cancels your one-on-one for the third time. What do you write?',
        model:
          'I know that this month is full. I need 15 minutes this week for two things: a decision on the export format, which blocks us from Thursday, and feedback on my first month. Would Wednesday at 9 work, or shall I send you both in writing? I’m also happy to move our regular time to a quieter day.',
      }),
      decision({
        id: 'start-culture',
        title: 'Read a company’s values as instructions',
        minutes: 6,
        why: 'Many large companies publish how they want to work. Interviewers may ask about it, and colleagues use the same words every day.',
        steps: [
          'Amazon lists 16 Leadership Principles and asks candidates for examples of them. Netflix describes giving context instead of control. Apple says that experts lead experts.',
          'Translate each value into something you can see. “Disagree openly” means that a plan gets questions before it starts, not after.',
          'Watch what people do when it’s hard. Which value wins when two of them collide?',
        ],
        example: `Value        “Context, not control” (Netflix)
Looks like   You get the goal and the numbers, not a task list
Your part    Decide, tell people, own the result
Risk         You guess instead of asking for missing context`,
        task: 'You work at a company that values deciding quickly and disagreeing openly. A plan you doubt is about to be approved. What fits?',
        options: [
          [
            'Stay quiet in the meeting, then tell two colleagues over lunch what will go wrong.',
            'The people who decide never hear it, and it weakens the team once the plan starts.',
          ],
          [
            'Say what worries you and what would change your mind. Then support the decision.',
            'That’s what “disagree, then commit” means. Your concern is heard, and the team can move.',
          ],
          [
            'Ask for two more weeks of analysis, so that everybody can feel comfortable with it.',
            'Fast companies accept some risk. Ask for time only when the decision can’t be undone.',
          ],
        ],
        correct: 1,
        hint: 'What helps the group decide well and then move?',
        takeaway: 'Turn each value into a behavior you can see, and prepare one honest example for each.',
        challenge:
          'Choose a company you’d like to work for. Pick one published value and tell a true story that shows it.',
        model:
          'For Amazon’s Customer Obsession: our help page had good scores, but three customers in one week misread the same step. I called two of them and watched them use it. The step made sense to us, and to nobody else. I rewrote it that day, and questions about it fell from about ten a week to two.',
        docs: 'https://jobs.netflix.com/culture',
      }),
      decision({
        id: 'start-remote',
        title: 'Be visible without being loud',
        minutes: 5,
        why: 'In a remote or mixed team, work that nobody can see looks like no work. Status messages all day aren’t the answer.',
        steps: [
          'Write things down where the team works: the ticket, the document, the channel.',
          'Send one short weekly update: done, next, blocked, and what you need.',
          'Say when you’re available, and protect some hours for deep work.',
          'Move a long text discussion to a call after about ten messages. Then write down the result.',
        ],
        example: `Done     Export works for all regions. Time is down from 40 s to 6 s.
Next     Error messages, ready for review Wednesday
Blocked  Need the legal text from Omar by Tuesday
FYI      Offline Thursday afternoon`,
        task: 'You finished a hard fix that took four days. Nobody noticed. What’s the best way to share it?',
        options: [
          [
            'Share what changed for users, one number and what others can reuse.',
            'It’s useful to the reader, and it shows the value of your work without bragging.',
          ],
          [
            'Post how many hours it took and how hard it was.',
            'Effort is hard to judge from outside. People care about what’s different now.',
          ],
          [
            'Wait for the yearly review and mention it there, so that you don’t look self-important.',
            'By then you’ll both have forgotten the details, and others may solve the same problem again.',
          ],
        ],
        correct: 0,
        hint: 'What would you want to read if a colleague had done it?',
        takeaway: 'Write it down where people work, and report results, not hours.',
        challenge:
          'Start a “work log” today. Which three things from the last month belong in it, with a number each?',
        model:
          'First, I shortened the weekly report from three hours to 40 minutes with a saved query. Second, I trained two new colleagues, and both were answering tickets alone after eight days. Third, I found a billing mistake that affected 31 customers, and all of them got their money back within a week.',
        docs: 'https://handbook.gitlab.com/handbook/company/culture/all-remote/',
      }),
      round({
        id: 'start-round',
        title: 'Mock round: your 90-day review',
        why: 'The same questions come up in final interviews: “What would you do in your first 90 days?”',
        steps: [
          'Think of a job you want. Answer out loud as if you were sitting there.',
          'Use concrete people, dates and results. “I’ll learn a lot” is not a plan.',
          'Mark only what you said. Cover at least half of each to pass.',
        ],
        example: 'Learn → contribute → own. Each with a result that someone else can see.',
        hint: 'Name one thing you’d finish in the first two weeks.',
        takeaway: 'A good plan names people, a small early result and a way to find out that you’re wrong.',
        task: 'Your future manager asks how you’d start. Pick the role you’re aiming for.',
        prompts: [
          {
            ask: 'What would your first 30 days look like?',
            minutes: 4,
            points: [
              'Named the people or groups to meet and why',
              'Included one small result, not only learning',
              'Asked what success means to the manager',
              'Said what you would not change yet',
            ],
            model:
              'In week one I’d ask you what a good first quarter looks like and who I should meet. I’d talk to about ten people, including two from support, because they know what hurts. In week two I’d finish one small thing from the backlog to learn the whole path. I’d write down ideas for changes but wouldn’t propose big ones until I know why things are the way they are.',
          },
          {
            ask: 'How would you know by day 60 that you’re on the wrong track?',
            minutes: 3,
            points: [
              'Named a concrete warning sign',
              'Planned a regular check with the manager',
              'Asked colleagues for feedback, not only the manager',
              'Said what you’d do next',
            ],
            model:
              'One sign would be that my work keeps coming back with the same comments. Another is that nobody asks me anything. I’d ask you every two weeks what to do differently, and I’d ask two teammates after my first bigger delivery. If I’m off track, I’d cut my list to the one or two things that matter most to you and show progress each week.',
          },
          {
            ask: 'Tell me about a time you joined a new team or project. What would you do differently?',
            minutes: 4,
            points: [
              'Told one real situation with a result',
              'Admitted a mistake without blaming others',
              'Said what changed in how you work',
              'Connected it to this job',
            ],
            model:
              'When I joined my last team, I rebuilt a report in my second week because it looked messy. Two departments depended on the old layout, and I had to restore it the next day. It was embarrassing. Since then I ask who uses something before I change it. Here, I’d find out who reads each report before I touch one.',
          },
        ],
      }),
    ],
  },
]
