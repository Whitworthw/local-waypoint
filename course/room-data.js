// Everything the interview room says. The interviewers are made up. room-engine.js decides when.
export const people = [
  {
    id: 'warm',
    name: 'Noor',
    style: 'Warm',
    about: 'Encourages you and explains what comes next.',
    quiet: 150,
  },
  {
    id: 'quiet',
    name: 'Anders',
    style: 'Quiet',
    about: 'Says little and takes notes. Silence isn’t a bad sign.',
    quiet: 300,
  },
  {
    id: 'fast',
    name: 'Keiko',
    style: 'Fast',
    about: 'Gets to the point and checks in often.',
    quiet: 90,
  },
]
export const personById = Object.fromEntries(people.map((p) => [p.id, p]))

// Lines by event, in the voice of each interviewer. {name}, {left} and similar parts are filled in.
export const lines = {
  hello: {
    warm: 'Hi, I’m Noor. We have {minutes} minutes and one problem. Take a moment to read it, then ask me anything that’s unclear.',
    quiet: 'Hello. Anders. One problem, {minutes} minutes. Read it first. Questions are welcome.',
    fast: 'Hi, Keiko here. One problem, {minutes} minutes. Have a quick read. What do you need to know?',
  },
  helloTalk: {
    warm: 'Hi, I’m Noor. I have {count} questions, and we have about {minutes} minutes. Answer out loud, as you would on a call. Notes are for you.',
    quiet: 'Hello. Anders. {count} questions, about {minutes} minutes. Take a breath before you answer.',
    fast: 'Hi, Keiko here. {count} questions, {minutes} minutes. Short answers are fine. I’ll ask if I need more.',
  },
  noQuestions: {
    warm: 'Nothing to ask? That’s fine, as long as you tell me what you’re assuming.',
    quiet: 'No questions. Then say what you assume.',
    fast: 'No questions? Then tell me your assumptions as you go.',
  },
  plan: {
    warm: 'Good. Before you write code, how would you go about it? A few sentences are enough.',
    quiet: 'How would you approach it?',
    fast: 'What’s your approach, and what will it cost?',
  },
  noPlan: {
    warm: 'Before you start typing, can you give me the idea in one or two sentences? It helps me follow you.',
    quiet: 'I’d like to hear the idea first.',
    fast: 'Hold on. What’s the plan?',
  },
  noPlanTwice: {
    warm: 'All right, let’s start with the code. Tell me the idea once it’s clear to you.',
    quiet: 'All right. Go ahead.',
    fast: 'Okay, code first then. Talk me through it.',
  },
  noCost: {
    warm: 'And roughly how long would that take as the input grows? A guess is fine.',
    quiet: 'And the cost?',
    fast: 'What does that cost? Best guess.',
  },
  code: {
    warm: 'Thanks, now I know where you’re going. Go ahead and write it. Keep talking while you do.',
    quiet: 'Fine. Go ahead.',
    fast: 'Okay, let’s see it. Talk while you type.',
  },
  silence: {
    warm: [
      'What are you thinking about?',
      'I’m still with you. Where are you right now?',
      'Want to talk it through?',
    ],
    quiet: ['What are you thinking about?', 'Where are you now?', 'Tell me what you’re weighing up.'],
    fast: ['What are you thinking?', 'Talk to me. What’s next?', 'Where are you stuck, if you are?'],
  },
  ranFirst: {
    warm: 'Good to see you run it before you submit. Which input worries you most?',
    quiet: 'Which other inputs would you try?',
    fast: 'Okay, it runs. What about the edges?',
  },
  unrun: {
    warm: 'You sent that without a run of your own. In an interview, walk through one small case first.',
    quiet: 'You didn’t run it first.',
    fast: 'You skipped the test run. Try one small case next time.',
  },
  failed: {
    warm: [
      'Something isn’t right yet, and that’s normal. Which input would break this?',
      'Closer. What’s different about the case that fails?',
      'Pick the smallest input that fails and walk me through it.',
    ],
    quiet: [
      'Which input would break this?',
      'Not yet. What do you expect for that case?',
      'Follow one small input, line by line.',
    ],
    fast: [
      'Doesn’t pass. Which input breaks it?',
      'Still no. What changed since the last try?',
      'Take the smallest case and trace it.',
    ],
  },
  slow: {
    warm: 'The answers look right, but it takes too long on a large input. Which step do you repeat?',
    quiet: 'Correct, but slow. Where does the time go?',
    fast: 'Right answer, too slow. What work can you skip?',
  },
  crashed: {
    warm: 'It stopped with an error. Read me the message. What does it tell you?',
    quiet: 'An error. What does it say?',
    fast: 'It crashed. What does the message say?',
  },
  passed: {
    warm: 'All cases pass. Nice work. Let’s talk about what you built.',
    quiet: 'That passes. Let’s talk about it.',
    fast: 'Passes. Good. Two questions about it.',
  },
  passedAfter: {
    warm: 'There it is. You found it and fixed it, and that’s a big part of the job. Let’s talk about it.',
    quiet: 'You found it. Let’s talk about it.',
    fast: 'Fixed. Good. Two questions about it.',
  },
  stopCode: {
    warm: 'Let’s stop the code here. You can still show me how you think about it.',
    quiet: 'We’ll leave the code there. A few questions.',
    fast: 'Let’s leave it there and talk about it.',
  },
  followUp: {
    warm: 'One more thing I’m curious about.',
    quiet: 'One more question.',
    fast: 'Last one.',
  },
  bye: {
    warm: 'That’s all from me. Thank you, I enjoyed this. Take a minute to think about how it went.',
    quiet: 'Thank you. That’s all I need.',
    fast: 'That’s it. Thanks for your time.',
  },
  half: {
    warm: 'We’re about halfway. If you have an approach, start writing, even if it isn’t the best one yet.',
    quiet: 'Half the time is gone.',
    fast: 'Halfway. Get something working first, then improve it.',
  },
  low: {
    warm: 'We have about {left} left. A simple version that works is better than a clever one that doesn’t.',
    quiet: 'About {left} left.',
    fast: '{left} left. What’s the shortest way to something that works?',
  },
  lowTalk: {
    warm: 'We have about {left} left, so keep the next answers a little shorter.',
    quiet: 'About {left} left.',
    fast: '{left} left. Main point first, please.',
  },
  over: {
    warm: 'That’s our time. Finish your thought, then let’s wrap up. In here, you can also keep going.',
    quiet: 'That’s the time. You may finish.',
    fast: 'Time’s up. Finish the thought and wrap up.',
  },
  long: {
    warm: 'I’d like to get to my other questions. What’s the one thing I should remember from this answer?',
    quiet: 'Let’s come to the end of this one.',
    fast: 'Let me stop you there. What’s the short version?',
  },
  back: {
    warm: 'Welcome back. No rush. Tell me where we were.',
    quiet: 'Welcome back. Go on when you’re ready.',
    fast: 'Welcome back. Where were we?',
  },
  help: {
    warm: 'Happy to. Here’s a thought:',
    quiet: 'A hint:',
    fast: 'Try this:',
  },
  offer: {
    warm: 'I can give you a nudge if you like. Real interviewers do that too, and it costs only a little. Use “Ask for help”.',
    quiet: 'I can give you a hint. Use “Ask for help”.',
    fast: 'Want a nudge? Use “Ask for help”. It costs a little.',
  },
  minute: {
    warm: 'Of course. Take a minute, I won’t interrupt.',
    quiet: 'Take your time.',
    fast: 'Sure. I’ll give you a moment.',
  },
  compare: {
    warm: 'Good. What speaks for each of them?',
    quiet: 'Which one is simpler?',
    fast: 'Okay. Which one is right more easily?',
  },
  unknown: {
    warm: 'I don’t have a rule for that. Make a sensible assumption and say it out loud.',
    quiet: 'You decide. Say what you assume.',
    fast: 'Your call. State the assumption and move on.',
  },
  nod: {
    warm: ['That makes sense. Go on.', 'I follow you.', 'Okay, keep going.'],
    quiet: ['Mm-hm.', 'Go on.', 'Okay.'],
    fast: ['Okay. Next?', 'Got it.', 'Fine. Go on.'],
  },
  next: {
    warm: [
      'Thank you. Next question.',
      'That helps, thanks. Let’s move on.',
      'Good, I have what I need there.',
    ],
    quiet: ['Thank you.', 'Next one.', 'All right.'],
    fast: ['Got it. Next.', 'Okay, moving on.', 'Thanks. Next one.'],
  },
}
export const quickReplies = [
  ['compare', 'I’m weighing two ways to do it.'],
  ['minute', 'Give me a minute to think.'],
  ['stuck', 'I’m stuck.'],
]

export const dimensions = {
  solving: ['Problem solving', 'How you got from the question to an approach that works.'],
  coding: ['Coding', 'Whether the code does what you said it would, in the time.'],
  checking: ['Checking your work', 'How you looked for mistakes before someone else found them.'],
  clear: ['Communication', 'Whether someone could follow you without guessing.'],
  scope: ['Framing the problem', 'What you asked and decided before you designed anything.'],
  design: ['The design', 'How complete and concrete your middle answers were.'],
  depth: ['Going deeper', 'How well you held up when the interviewer dug in.'],
  content: ['What you covered', 'How many of the points that matter came up.'],
  proof: ['Proof', 'Real situations, numbers and your own part.'],
}
// What only the learner can judge. 0 is no, 1 partly, 2 yes. The dimension gets a point for a yes.
export const selfChecks = {
  coding: [
    ['aloud', 'I said what I was thinking while I worked.', 'clear'],
    ['read', 'Someone else could read my names and structure without help.', 'coding'],
  ],
  design: [
    ['lead', 'I led the conversation instead of waiting for the next question.', 'clear'],
    ['order', 'I said where I was going before I went into detail.', 'clear'],
    ['trade', 'I gave a reason for my choices and named what they cost.', 'depth'],
  ],
  role: [
    ['short', 'I started with the main point and stopped when I was done.', 'clear'],
    ['calm', 'I sounded like myself, not like a script.', 'clear'],
    ['real', 'I used a real situation or a concrete example, not a general statement.', 'proof'],
    ['mine', 'I made clear what I did myself, or would do myself.', 'proof'],
    ['number', 'I named at least one number, date or visible result.', 'proof'],
  ],
}
export const marks = ['No', 'Partly', 'Yes']
export const readings = {
  ready: ['Ready for this level', 'If a real round went like this one, you’d have a strong case.'],
  close: ['Close', 'The base is there. One area is holding the round back.'],
  not: ['Not yet', 'This level needs more practice first. That’s useful to know before the real one.'],
  short: ['Too short to tell', 'There wasn’t enough in this round for a fair reading.'],
}
export const limits =
  'This is one round with a script, scored by simple rules and by your own answers. It can’t hear you or judge your style. Companies weigh these areas in their own way.'

// The follow-up after each question of a spoken round, by lesson and position.
export const followUps = {
  'aid-round': [
    'You have two minutes instead of five. What do you skip?',
    'The assistant insists that its version is cleaner, and it is. Does that change your answer?',
    'Which line would you look at first if this broke on the day of the sale?',
  ],
  'sql-round': [
    'The manager only has time for one question from you. Which one?',
    'A customer ordered twice on the first day. How does your query count that?',
    'The manager wants to announce the result tomorrow. What do you say?',
  ],
  'start-round': [
    'Your manager is on vacation in your first week. What changes?',
    'Tell me about a time you noticed something like that too late.',
    'How did the people on that team see it?',
  ],
  'hr-round': [
    'The director says: “I don’t have time for this.” What’s your next sentence?',
    'Sam asks you directly: “Am I about to lose my job?” What do you say?',
    'The director is your company’s best performer. Does that change anything?',
  ],
  'ops-round': [
    'The team is tired of new managers with new ideas. How do you win them over?',
    'You get money for one thing: two temporary people or a better tool. Which one?',
    'Finance asks you to give up one person now that it works. What do you answer?',
  ],
  'plan-round': [
    'A lead tells you that everything is fine, and you don’t believe it. What do you do?',
    'A leader says: “Six weeks. Find a way.” What do you say?',
    'A team starts to report everything as red to be safe. What now?',
  ],
  'design-round': [
    'You left something out. When would you bring it back in?',
    'Someone opens a shared link to one photo. Which parts load, and in which order?',
    'Two people like the same post at the same moment. What does each of them see?',
    'It’s fast on your phone now. How do you find out about everyone else’s?',
    'What would you cut if you had half the time to build it?',
  ],
  'lib-round': [
    'Two teams want opposite things. How do you decide?',
    'A year from now you have to rename one of those props. How do you do that for 40 teams?',
    'The list has 400 options. What changes for someone who can’t see it?',
    'The team doesn’t want to wait and builds its own. What do you do?',
  ],
  'motion-round': [
    'What would the project have looked like without you?',
    'Who disagreed with that decision, and what did they say?',
    'How does it feel on a phone that is four years old?',
    'Why didn’t you do that the first time?',
  ],
  'product-round': [
    'You can get only one of those answers today. Which one?',
    'A colleague says: “Then let’s make inviting someone required.” What do you say?',
    'Your chief executive prefers the option you turned down. What now?',
    'The main number goes up, and complaints go up as well. Do you keep it?',
  ],
  'mkt-round': [
    'The three countries want three different goals. How do you handle that?',
    'Half of the visitors refuse tracking. How sure can you still be?',
    'Marketing says that the large image stays. What do you offer?',
    'Someone asks whose fault it was. How do you answer?',
  ],
  'llm-round': [
    'They say: “We just want it live before the holidays.” What do you say?',
    'The customer asks why you don’t let it answer everything from the start.',
    'It makes fewer mistakes than the team, but stranger ones. Is that good enough?',
    'The same request comes in very politely, with a made-up order number. What happens?',
    'The support team is afraid for their jobs. What do you tell them?',
  ],
  'case-round': [
    'The director says: “I’ve heard that before.” How do you continue?',
    'The logs for Monday are gone. What do you use instead?',
    'Resending could deliver an order twice. How do you decide which ones to resend?',
    'They want a written promise. What would you put in it?',
  ],
  'people-round': [
    'What would you miss most about your current work?',
    'Looking back, when could you have noticed it earlier?',
    'What if there’s no bigger role for them on your team?',
    'Did anyone warn you at the time?',
    'One of them asks you to take their side. What do you say?',
    'Your team wants a decision in the first week. Do you make it?',
  ],
  'story-round': [
    'What part of your current work would you like to do more of?',
    'Would you do it the same way again?',
    'Who was unhappy with your choice, and how did you handle it?',
    'How did your manager react?',
    'What would have to change for you to stay?',
  ],
  'loop-round': [
    'They say: “I need an answer by tomorrow.” What now?',
    'They ask: “What’s the lowest number you’d accept?” What do you say?',
    'They offer a review after six months instead. How do you make that count?',
    'They come back with more money. What do you say?',
  ],
  'scale-links': [
    'Marketing wants to edit where a printed link leads. What does that change?',
    'The numbers turn out ten times higher. Which part of your API still works?',
    'The target changed a minute ago, and some people still land on the old page. Is that a bug?',
    'Someone asks for a word of their own as the code. How do you handle that?',
    'You may keep only one alert. Which one?',
  ],
  'scale-notify': [
    'One team says that all of its messages are urgent. What do you do?',
    'A team calls your API in a loop by mistake. What happens?',
    'Someone turns off messages while a campaign is on its way. Do they still get one?',
    'The provider comes back after two hours. What happens to everything that waited?',
    'How do the ten teams move over without losing a message?',
  ],
  'scale-feed': [
    'Would a feed that’s a minute late bother anyone? How would you find out?',
    'Someone scrolls while new trips arrive. What do they see?',
    'Someone unfollows a person. What happens to the trips that are already in the feed?',
    'What do people see while that post is still on its way to everyone?',
    'How would you do this for only 10,000 people?',
  ],
  'scale-tickets': [
    'The hall’s owner wants longer holds. Who loses then?',
    'Someone opens the sale in five tabs. What happens?',
    'Two people pick the same seat in the same second. Walk me through it.',
    'A buyer lost their place because the phone died. What do you do?',
    'The show is canceled the next day. What does your data need for the refunds?',
  ],
  'scale-ledger': [
    'An entry is wrong. How do you correct it?',
    'The same key arrives twice at the same moment. What does each caller get?',
    'A customer gets a refund after the worker was paid. What do the entries look like?',
    'The daily report is off by one cent. What do you do?',
    'An auditor asks for a balance from last March. How do you answer?',
  ],
}
// For rounds that have no follow-ups of their own yet.
export const genericFollowUps = {
  design: [
    'What did you assume there, and what if that’s wrong?',
    'What happens when ten times as many people use it?',
    'Which part would fail first, and how would you notice?',
    'What did you give up with that choice?',
    'What would you build first if you had one week?',
  ],
  role: [
    'What did you do yourself, and what did others do?',
    'What was the hardest part?',
    'What would you do differently today?',
    'How did you know that it worked?',
    'Who disagreed, and why?',
  ],
}

// A full loop for each role. A number is a coding round at that level. A name is a spoken round.
// '@scale' is the newest back-end design round, or the closest one if there is none.
export const loops = {
  frontend: [2, 'design-round', 1, 'lib-round', 'story-round'],
  backend: [2, '@scale', 3, 'story-round'],
  ux: ['motion-round', 'lib-round', 'product-round', 'story-round'],
  product: ['product-round', 'sql-round', 'plan-round', 'story-round'],
  program: ['plan-round', 'ops-round', '@scale', 'story-round'],
  operations: ['ops-round', 'sql-round', 'plan-round', 'story-round'],
  hr: ['hr-round', 'start-round', 'people-round', 'story-round'],
  data: ['sql-round', 'product-round', 1, 'story-round'],
  marketing: ['mkt-round', 'product-round', 'sql-round', 'story-round'],
  customer: ['case-round', 'llm-round', 'aid-round', 'story-round'],
  manager: ['people-round', '@scale', 2, 'plan-round', 'story-round'],
}
export const loopFallback = ['story-round', 'product-round', 'start-round']
