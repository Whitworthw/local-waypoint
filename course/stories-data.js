// Words for the story bank: fields, themes, places to find moments, questions and two examples.
// The rules that read a story are in stories-engine.js. Nothing here is ever saved as the learner's own.
export const fields = [
  {
    id: 'situation',
    name: 'Situation',
    ask: 'What was going on?',
    help: 'Two or three sentences. Someone who has never met you should be able to follow.',
    nudges: ['Where were you, and roughly when?', 'Who was affected?', 'What wasn’t working?'],
    aim: 15,
    max: 3000,
  },
  {
    id: 'task',
    name: 'Task',
    ask: 'What was yours to do?',
    help: 'One sentence about your part. Nobody had to give it to you.',
    nudges: [
      'What did people expect of you?',
      'What did you want to be different?',
      'What was the limit: time, money, people?',
    ],
    aim: 8,
    max: 3000,
  },
  {
    id: 'action',
    name: 'Action',
    ask: 'What did you do, and why that way?',
    help: 'The longest part. Go step by step and start sentences with “I”.',
    nudges: [
      'What did you do first?',
      'What else could you have done, and why didn’t you?',
      'Who disagreed or needed convincing?',
    ],
    aim: 70,
    max: 5000,
  },
  {
    id: 'result',
    name: 'Result',
    ask: 'What changed, and how do you know?',
    help: 'A number is good. Something people could see is good, too. An honest “It didn’t work” also counts.',
    nudges: [
      'What was different a week later?',
      'Who noticed, and what did they say?',
      'What didn’t get better?',
    ],
    aim: 20,
    max: 3000,
  },
  {
    id: 'lesson',
    name: 'Learned',
    ask: 'What do you do differently now?',
    help: 'One habit is enough. The best ones showed up again later.',
    nudges: ['What would you change if it happened tomorrow?', 'Where have you used this since?'],
    aim: 10,
    max: 2000,
  },
]
export const fieldById = Object.fromEntries(fields.map((f) => [f.id, f]))

export const themes = [
  {
    id: 'conflict',
    name: 'Conflict with someone',
    tests: 'Can you describe the other side fairly and still move forward?',
    lesson: 'story-conflict',
  },
  {
    id: 'failure',
    name: 'A failure or mistake',
    tests: 'Do you own it, repair it and change something?',
    lesson: 'story-failure',
  },
  {
    id: 'lead',
    name: 'Leading without the title',
    tests: 'Can you get people to act when you can’t tell them to?',
    lesson: 'story-influence',
  },
  {
    id: 'deadline',
    name: 'A tight deadline',
    tests: 'How do you choose what comes first, and who do you tell?',
    lesson: 'lead-prioritize',
  },
  {
    id: 'ambiguity',
    name: 'An unclear goal',
    tests: 'What do you do first when nobody knows the answer?',
    lesson: 'story-ambiguity',
  },
  {
    id: 'customer',
    name: 'A customer or user',
    tests: 'Do you find out what people need, not only what they ask for?',
    lesson: 'field-discovery',
  },
  {
    id: 'manager',
    name: 'Disagreeing with a manager',
    tests: 'Do you speak up, and support the decision afterward?',
    lesson: 'story-feedback',
  },
  {
    id: 'helping',
    name: 'Helping someone',
    tests: 'Do other people get better when you’re around?',
    lesson: 'lead-feedback',
  },
  {
    id: 'learning',
    name: 'Learning something quickly',
    tests: 'How do you get useful fast in something new?',
    lesson: 'aid-learn',
  },
  {
    id: 'data',
    name: 'A decision with data',
    tests: 'Can you use numbers, and say what they don’t show?',
    lesson: 'story-impact',
  },
  {
    id: 'pride',
    name: 'Work you’re proud of',
    tests: 'What do you care about, and how well do you know your own work?',
    lesson: 'story-deep',
  },
  {
    id: 'ethics',
    name: 'Ethics or saying no',
    tests: 'Where is your line, and how do you hold it kindly?',
    lesson: 'case-push',
  },
]
export const themeById = Object.fromEntries(themes.map((t) => [t.id, t]))

// Places to look for a moment. Each prompt brings the themes it usually fits.
export const sources = [
  {
    id: 'work',
    name: 'A job',
    note: 'Any job counts, also one from years ago or outside your new field.',
    prompts: [
      ['Something broke, and you were the one who noticed', ['failure', 'customer']],
      ['You and a colleague wanted different things', ['conflict']],
      ['There was too much to do and not enough time', ['deadline']],
      ['You changed how something was done, and it stayed that way', ['lead', 'pride']],
      ['Your manager wanted one thing, and you thought it was wrong', ['manager']],
    ],
  },
  {
    id: 'volunteer',
    name: 'Volunteering',
    note: 'Clubs, schools, sports teams and neighbors all count. Unpaid work is still work.',
    prompts: [
      ['Nobody was in charge, so you got things moving', ['lead', 'ambiguity']],
      ['You worked with almost no money or time', ['deadline']],
      ['People had strong opinions, and you had to find a way through', ['conflict']],
      ['Someone could do something because you showed them how', ['helping']],
    ],
  },
  {
    id: 'study',
    name: 'Study or a course',
    note: 'A class project, a certificate or something you taught yourself.',
    prompts: [
      ['A group project went wrong, and you dealt with it', ['conflict', 'failure']],
      ['You learned something hard in a short time', ['learning', 'deadline']],
      ['You built or wrote something you’d still show today', ['pride']],
      ['Your first idea was wrong, and the evidence changed your mind', ['data', 'failure']],
    ],
  },
  {
    id: 'gap',
    name: 'A gap in work',
    note: 'You never have to share health or family details. Keep to what you did.',
    prompts: [
      ['You had to make a plan when nothing was certain', ['ambiguity']],
      ['You taught yourself something, or got back into it', ['learning']],
      ['You sorted out something complicated: a move, a claim, a budget', ['ambiguity', 'data']],
      ['You said no to something that wasn’t right for you', ['ethics']],
    ],
  },
  {
    id: 'change',
    name: 'A career change',
    note: 'The things you brought with you are often the strongest story.',
    prompts: [
      ['Something from your old field solved a problem in the new one', ['pride', 'learning']],
      ['You were the beginner in the room again', ['learning']],
      ['You talked to people to find out if the move made sense', ['data', 'ambiguity']],
      ['Someone doubted the change, and you had to explain it', ['conflict']],
    ],
  },
  {
    id: 'care',
    name: 'Caring for family',
    note: 'Share only what you’d be fine telling a stranger. “A family member” is enough.',
    prompts: [
      ['You kept several people informed and on the same page', ['lead']],
      ['You had to push back to get the right help', ['ethics', 'conflict']],
      ['You planned around a day that kept changing', ['deadline', 'ambiguity']],
      ['You learned a subject you’d never chosen', ['learning']],
    ],
  },
]

// Role families for the practice questions, and how the roles on the Careers page map to them.
export const families = [
  ['engineering', 'Engineering'],
  ['design', 'Design'],
  ['product', 'Product'],
  ['data', 'Data'],
  ['hr', 'HR'],
  ['operations', 'Operations'],
  ['planning', 'Planning'],
  ['management', 'Management'],
]
export const familyOfRole = {
  frontend: 'engineering',
  backend: 'engineering',
  ux: 'design',
  product: 'product',
  data: 'data',
  hr: 'hr',
  operations: 'operations',
  program: 'planning',
  manager: 'management',
}

// [id, question, themes, role families (empty means everyone), what a good answer shows]
export const questions = [
  // Everyone
  [
    'two-sides',
    'Tell me about a time you and a coworker wanted different things.',
    ['conflict'],
    [],
    'Their reasons sound sensible when you explain them, and you say how you both got unstuck.',
  ],
  [
    'hard-person',
    'Who has been the hardest person for you to work with, and how did you make it work?',
    ['conflict'],
    [],
    'You describe behavior, not character, and you name something that you changed.',
  ],
  [
    'went-wrong',
    'Tell me about something that went wrong because of you.',
    ['failure'],
    [],
    'The mistake fits in one sentence. The rest is about repair and what changed.',
  ],
  [
    'wish-back',
    'Which decision would you take back if you could?',
    ['failure', 'data'],
    [],
    'You explain what you knew at the time, and what you’d look at now.',
  ],
  [
    'no-authority',
    'When did you get people to do something without being their boss?',
    ['lead'],
    [],
    'You found out why they hesitated and made it easier for them.',
  ],
  [
    'nobody-asked',
    'Tell me about a problem you fixed that wasn’t your job.',
    ['lead', 'pride'],
    [],
    'It mattered to someone, and your own work didn’t suffer for it.',
  ],
  [
    'too-much',
    'Tell me about a week when you couldn’t finish everything.',
    ['deadline'],
    [],
    'You chose on purpose, told people early and can say what you dropped.',
  ],
  [
    'date-moved',
    'When did a deadline suddenly get closer? What did you do?',
    ['deadline', 'ambiguity'],
    [],
    'You cut the work to what mattered instead of only working longer.',
  ],
  [
    'no-plan',
    'Tell me about a time you had to start without clear instructions.',
    ['ambiguity'],
    [],
    'You name the most important unknown and the cheap step that answered it.',
  ],
  [
    'plan-changed',
    'When did a plan change halfway through, and how did you deal with it?',
    ['ambiguity', 'deadline'],
    [],
    'You say what you kept, what you dropped and who needed to hear it.',
  ],
  [
    'upset-person',
    'Tell me about someone who was unhappy with your work or your service.',
    ['customer', 'conflict'],
    [],
    'You listened first, and you fixed the cause as well as the mood.',
  ],
  [
    'real-need',
    'When did someone ask for one thing but need another?',
    ['customer'],
    [],
    'You can say which question or observation showed you the real need.',
  ],
  [
    'boss-wrong',
    'Tell me about a time you thought your manager was wrong.',
    ['manager'],
    [],
    'You raised it directly, with a reason, and you acted fairly once it was decided.',
  ],
  [
    'lost-debate',
    'When did you carry out a decision that you’d argued against?',
    ['manager', 'conflict'],
    [],
    'You did it properly, and you can say honestly who turned out to be right.',
  ],
  [
    'helped-grow',
    'Tell me about someone who got better at their work with your help.',
    ['helping'],
    [],
    'They did the work. You noticed what was in the way and helped with that.',
  ],
  [
    'asked-for-help',
    'When did you ask for help, and how did you go about it?',
    ['helping', 'learning'],
    [],
    'You’d already tried something, you asked early enough and the question was clear.',
  ],
  [
    'new-skill',
    'What’s something difficult you had to learn quickly?',
    ['learning'],
    [],
    'You had a method: what you learned first, what you skipped and how you tested yourself.',
  ],
  [
    'stung',
    'What feedback stung at first and then helped you?',
    ['learning', 'failure'],
    [],
    'You repeat it in plain words and show one thing that’s different now.',
  ],
  [
    'numbers-changed',
    'When did a number change your mind?',
    ['data'],
    [],
    'You say what you believed before, what you checked and what the number couldn’t tell you.',
  ],
  [
    'half-info',
    'Tell me about a decision you made without enough information.',
    ['data', 'ambiguity'],
    [],
    'You weighed how bad a wrong choice would be, and whether you could undo it.',
  ],
  [
    'most-proud',
    'Which piece of work are you most proud of, and what was your part in it?',
    ['pride'],
    [],
    'You’re specific about your own part and generous about everyone else’s.',
  ],
  [
    'lasted',
    'What have you started that kept going after you left?',
    ['pride', 'lead'],
    [],
    'It lasted because other people could run it, not because you kept pushing.',
  ],
  [
    'said-no',
    'Tell me about a time you said no at work or in a project.',
    ['ethics', 'manager'],
    [],
    'You explained the reason and offered something that you could do.',
  ],
  [
    'not-right',
    'When did something feel wrong to you, and what did you do about it?',
    ['ethics'],
    [],
    'You checked the facts, spoke to the right person and left out private details.',
  ],
  // Engineering
  [
    'eng-outage',
    'Tell me about a bug or an outage that was hard to find.',
    ['failure', 'data'],
    ['engineering'],
    'You limited the harm first. Then you narrowed it down step by step.',
  ],
  [
    'eng-tradeoff',
    'Describe a technical choice where every option had a downside.',
    ['data', 'conflict'],
    ['engineering'],
    'You compare at least two options and say what your choice cost.',
  ],
  [
    'eng-review',
    'Tell me about a code review that turned into a disagreement.',
    ['conflict', 'helping'],
    ['engineering'],
    'You separate taste from risk and keep the other person’s respect.',
  ],
  [
    'eng-old',
    'When did you have to change code that nobody understood anymore?',
    ['ambiguity', 'learning'],
    ['engineering'],
    'You made it safe to change before you changed it.',
  ],
  // Design
  [
    'des-critique',
    'Tell me about a design of yours that got strong criticism.',
    ['learning', 'conflict'],
    ['design'],
    'You went back to the goal and can say which points you used and which you didn’t.',
  ],
  [
    'des-research',
    'When did people use your design in a way you hadn’t expected?',
    ['customer', 'failure'],
    ['design'],
    'You watched what they did and changed the design, not the people.',
  ],
  [
    'des-limits',
    'Tell me about a design you had to simplify because of time or technology.',
    ['deadline', 'manager'],
    ['design'],
    'You protected the part that mattered most to the person using it.',
  ],
  // Product
  [
    'pm-kill',
    'Tell me about something you decided not to build, or to stop.',
    ['data', 'ethics'],
    ['product'],
    'You had a reason tied to the goal and told the people who wanted it.',
  ],
  [
    'pm-pull',
    'When did two important people want opposite things from you?',
    ['conflict', 'lead'],
    ['product'],
    'You brought the choice back to one shared goal and made the trade-off visible.',
  ],
  [
    'pm-flop',
    'Tell me about a launch or an idea that got less use than you’d hoped.',
    ['failure', 'customer'],
    ['product'],
    'You can say what you assumed, what people did and what you did next.',
  ],
  [
    'pm-discover',
    'How did you find out about a problem that nobody had reported?',
    ['customer', 'data'],
    ['product'],
    'You looked at behavior and talked to people, and one checked the other.',
  ],
  // Data
  [
    'data-doubt',
    'When did you find a mistake in numbers that people already used?',
    ['ethics', 'data'],
    ['data'],
    'You told them quickly, said how large the effect was and stopped it from coming back.',
  ],
  [
    'data-explain',
    'Tell me about a time you explained a result to people who don’t work with data.',
    ['data', 'helping'],
    ['data'],
    'You started with what it means for them and kept one honest warning.',
  ],
  [
    'data-unwelcome',
    'When did your analysis say something that people didn’t want to hear?',
    ['conflict', 'ethics'],
    ['data'],
    'You checked your work first, stayed calm and didn’t soften the result.',
  ],
  // HR
  [
    'hr-private',
    'Tell me about a time you had to keep something confidential under pressure.',
    ['ethics'],
    ['hr'],
    'You said clearly what you couldn’t share, and you don’t share it now either.',
  ],
  [
    'hr-unfair',
    'When did you see a process that treated people unevenly? What did you do?',
    ['ethics', 'data'],
    ['hr'],
    'You used examples or numbers, and you fixed the process for everyone.',
  ],
  [
    'hr-hard-talk',
    'Tell me about a difficult conversation you had to prepare for.',
    ['conflict', 'helping'],
    ['hr', 'management'],
    'You had the facts, said the hard part early and left room for an answer.',
  ],
  // Operations
  [
    'ops-queue',
    'Tell me about a process you made faster or simpler.',
    ['data', 'pride'],
    ['operations'],
    'You found the slowest step first, and you measured before and after.',
  ],
  [
    'ops-bad-day',
    'Describe a day when everything went wrong at once.',
    ['deadline', 'failure'],
    ['operations'],
    'You sorted by harm, gave people clear jobs and kept everyone informed.',
  ],
  [
    'ops-corner',
    'When did someone want to skip a step to save time?',
    ['ethics', 'conflict'],
    ['operations'],
    'You knew why the step was there, and you looked for a safe way to be faster.',
  ],
  // Planning
  [
    'plan-late',
    'Tell me about a project that was going to be late. When did you know?',
    ['deadline', 'failure'],
    ['planning'],
    'You told people early, with options and not only bad news.',
  ],
  [
    'plan-other-team',
    'When did your plan depend on people who had other priorities?',
    ['lead', 'conflict'],
    ['planning', 'product'],
    'You learned what they needed and gave them a clear, small request.',
  ],
  [
    'plan-risk',
    'Tell me about a risk you saw before others did.',
    ['ambiguity', 'data'],
    ['planning', 'operations'],
    'You said how likely and how bad it was, and you did something small about it.',
  ],
  // Management
  [
    'mgr-perf',
    'Tell me about someone on your team who was struggling.',
    ['helping', 'conflict'],
    ['management'],
    'You were clear about the gap, looked for the cause and followed up. You leave out names.',
  ],
  [
    'mgr-unpopular',
    'When did you have to stand behind a decision your team didn’t like?',
    ['lead', 'manager'],
    ['management'],
    'You gave the reason, listened and didn’t hide behind someone else.',
  ],
  [
    'mgr-letgo',
    'Tell me about work you handed over although you could have done it faster.',
    ['helping', 'lead'],
    ['management'],
    'You agreed on the goal and the limits, then let them find their own way.',
  ],
].map(([id, ask, themeIds, roles, shows]) => ({ id, ask, themes: themeIds, roles, shows }))
export const questionById = Object.fromEntries(questions.map((q) => [q.id, q]))

// Follow-ups. An empty list of themes fits any story.
export const followUps = [
  ['f-again', 'What would you do differently today?', []],
  ['f-know', 'How do you know that it was because of what you did?', []],
  ['f-others', 'What would the other person say about it?', ['conflict', 'manager', 'helping']],
  ['f-options', 'What else did you consider, and why did you drop it?', []],
  ['f-hardest', 'What was the hardest moment for you?', []],
  ['f-team', 'Which part was yours, and which part was the team’s?', ['lead', 'pride', 'deadline']],
  ['f-since', 'Where have you used that lesson since?', ['failure', 'learning']],
  ['f-sooner', 'Could you have noticed it earlier?', ['failure', 'deadline', 'customer']],
  ['f-smaller', 'What would you have cut with half the time?', ['deadline', 'pride', 'ambiguity']],
  ['f-wrong', 'What if you’d been wrong about that?', ['data', 'ambiguity', 'ethics', 'manager']],
].map(([id, ask, themeIds]) => ({ id, ask, themes: themeIds }))

export const marks = [
  ['question', 'I answered the question they asked'],
  ['setup', 'The background took less than 30 seconds'],
  ['mine', 'I said what I did, not only what we did'],
  ['why', 'I explained one choice and the reason for it'],
  ['result', 'I gave a result and how I know it'],
  ['stop', 'I ended on purpose and then stopped'],
]

// Themes that fit what each company says in public. The quotes come from careers-data.js.
export const companyThemes = {
  Amazon: ['customer', 'data', 'pride'],
  Google: ['data', 'ambiguity'],
  Meta: ['learning', 'ambiguity'],
  Apple: ['pride', 'conflict'],
  Netflix: ['manager', 'conflict'],
}

// Made up for this app. They have no place in the learner's own list, coverage or export.
export const examples = [
  {
    id: 'example-line',
    title: 'The Saturday pickup line',
    from: 'From volunteering, during a gap in work',
    tags: ['lead', 'data', 'ambiguity'],
    situation:
      'I was between jobs and helped at a neighborhood food pantry on Saturdays. Some families waited almost an hour, and a few gave up and left.',
    task: 'Nobody had asked me to fix it. I wanted to get the wait under 20 minutes without more volunteers.',
    action:
      'I stood by the door for two Saturdays and wrote down when people arrived and when they left. The slow part wasn’t the packing. It was finding each name on a paper list. I suggested sorting the list by pickup time instead of last name. Our coordinator, Renee, worried that regulars would get confused, so I offered a small trial: one table, one Saturday, and the old list ready as a backup. I stood at that table myself to catch problems. Two people came at the wrong time, so I added the time to our reminder message.',
    result:
      'The longest wait went from 55 minutes to about 15. I timed it the same way for three more Saturdays. A month later, Renee moved every table to the new list.',
    lesson:
      'I learned to measure before I suggest anything, and to make the first step easy to undo. Next time, I’d ask the regulars sooner.',
    works: [
      'The setup is two sentences. You know who had the problem and how bad it was.',
      'Renee’s worry sounds reasonable, and the trial answers it.',
      'The result says how it was measured.',
    ],
  },
  {
    id: 'example-date',
    title: 'Two dates for one course',
    from: 'From an office job',
    tags: ['failure', 'customer', 'deadline'],
    situation:
      'I ran the bookings for a small training company. One June, a clinic was sending 14 people to our course on safe lifting.',
    task: 'I was responsible for the room, the trainer and the confirmation.',
    action:
      'The day before, I saw that I’d given the clinic one date and the trainer another. It was my mistake. I decided to call the clinic before I had a solution, because they had shifts to cover. I told their manager, Luis, what I’d got wrong and gave him two options: another trainer on the same day, or a new date at no charge. He needed the same day. I called four trainers until one could come. Afterward, I changed how we book: one message with the date goes to both sides, and nothing is final until both have answered.',
    result:
      'The course ran the next day with all 14 people, and we paid $300 extra for the trainer. I kept a list of bookings after that. There wasn’t another mixed-up date in the next ten months.',
    lesson:
      'I learned that a plain, early call beats a perfect one that comes too late. I still send one message to both sides.',
    works: [
      'The mistake is named in one short sentence, without excuses.',
      'There’s a real choice: call now, or wait for a solution.',
      'It includes the cost. That makes the good part easier to believe.',
    ],
  },
]
