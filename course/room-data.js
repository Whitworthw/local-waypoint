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
    quiet: 'About {left} left. Simple is fine.',
    fast: '{left} left. What’s the shortest way to something that works?',
  },
  lowTried: {
    warm: 'We have about {left} left. Take the smallest input that fails and follow only that one.',
    quiet: 'About {left} left. One failing input is enough to look at.',
    fast: '{left} left. Pick one failing input and fix just that.',
  },
  lowExplain: {
    warm: 'We have about {left} left, and that’s enough for these last questions.',
    quiet: 'About {left} left. That’s enough.',
    fast: '{left} left. Plenty for this.',
  },
  lowTalk: {
    warm: 'We have about {left} left and {open} to go, so give me the main points first.',
    quiet: 'About {left}, {open} to go. Main points first.',
    fast: '{left} left, {open} to go. Main point first, please.',
  },
  lowLast: {
    warm: 'We have about {left} left. That’s enough to finish this one calmly.',
    quiet: 'About {left} left, for this one question.',
    fast: '{left} left, and this is the last one. You’re fine.',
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
  longLast: {
    warm: 'I don’t want to cut you off, but what’s the one thing I should remember from this answer?',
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
  // A clarifying question in a round that isn't about a case.
  yours: {
    warm: 'Take it the way that fits your own experience. Any real example is fine.',
    quiet: 'As you understand it.',
    fast: 'Your pick. Just make it a real one.',
  },
  // Said together with the follow-up, depending on how the answer went.
  brief: {
    warm: 'Thanks. That was quick, so let me dig a little.',
    quiet: 'Short. A bit more, please.',
    fast: 'Quick, I like that. Now some depth.',
  },
  rambled: {
    warm: 'Thank you, there was a lot in that. A shorter one now.',
    quiet: 'Thank you. Now in two sentences.',
    fast: 'Okay. Short answer this time.',
  },
  curious: {
    warm: 'Good that you asked before you answered.',
    quiet: 'Good question earlier.',
    fast: 'Good that you checked first.',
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
// The first question after the code, by what happened. {what} is an input such as 'an empty list'.
export const lookBacks = {
  slow: 'Your first version was too slow. Which work did the final one stop repeating?',
  input: 'It failed on {what} first. How could you have found that before you submitted?',
  error: 'It stopped with an error first. How did you find the line, and what was wrong?',
  failed: 'Your first try missed some cases. What did you misread or overlook?',
  hint: 'You took a hint and used it. Say the idea again in your own words, as if I had never seen it.',
  changed: 'You expected {cost} before you coded. Does that still hold for what you wrote?',
  clean: 'It passed the first time. Which part were you least sure about?',
  openSlow: 'Your answers were right, but slow. Which step would you speed up first, and with what?',
  openFailed: 'Your best try passed {passed} of {total} cases. What would you look at next?',
  openError: 'The code still stops with an error. What would you try next?',
  openCode: 'You didn’t get to submit. What works already, and what’s left?',
  openPlan: 'There’s no code yet. Walk me through your idea with the first example.',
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
export const basis = {
  coding:
    'The app saw your code, your runs, your questions and the time. It can’t hear you, so “Your mark” shows what you judged yourself.',
  talk: 'The app saw only the time, your notes and what you typed. Everything you said out loud is your own mark, so this is as honest as you were.',
}
export const marks = ['No', 'Partly', 'Yes']
export const readings = {
  ready: ['Ready for this level', 'If a real round went like this one, you’d have a strong case.'],
  close: ['Almost there', 'The base is there. One area is holding the round back.'],
  strong: ['A strong round', 'By your own marks, you covered what matters and held up when it got harder.'],
  not: ['Not yet', 'This level needs more practice first. That’s useful to know before the real one.'],
  short: ['Too short to tell', 'There wasn’t enough in this round for a fair reading.'],
}
export const limits =
  'This is practice with a script and simple rules. Real interviewers also judge style and depth, and each company weighs these areas in its own way.'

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
  'find-round': [
    'Robin asks: “Why do you want to leave your job?” What do you say?',
    'Robin’s answer sounds like a lot of overtime. How do you ask about it?',
    'Robin asks what you’re not good at yet. What do you say?',
    'Robin says that they’d rather not refer you. How do you react?',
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

// A second set for the same questions, so that a repeated round doesn't repeat its follow-ups.
export const moreFollowUps = {
  'aid-round': [
    'You find the right file, but you don’t understand one function in it. What do you do?',
    'You accept part of its change. How do you make sure that the rest didn’t slip in?',
    'I change the rule to 5 per order instead of per customer. What do you have to touch?',
  ],
  'sql-round': [
    'What if the email had gone only to people who agreed to get news? Would your comparison still hold?',
    'Some customers joined three days ago. Do they belong in your table?',
    'Each group has 200 people. Do you still say the same thing?',
  ],
  'start-round': [
    'In week two you find out that the job is different from the ad. What do you do?',
    'Your manager says that all is well, and a colleague says that it isn’t. Whom do you ask next?',
    'What would your colleagues from that time say about your first month?',
  ],
  'hr-round': [
    'The director sends the notice anyway, on Thursday evening. What do you do on Friday?',
    'Two weeks later the director says that nothing has improved. What do you ask to see?',
    'A team member asks you in private to keep this quiet. What can you promise, and what not?',
  ],
  'ops-round': [
    'One person tells you that a colleague is the real problem. What do you do with that?',
    'Two people are out sick next week. What does that do to your number?',
    'The number stays at six days, but complaints go up. What do you look at?',
  ],
  'plan-round': [
    'You have two days until the next status meeting. Whom do you talk to first?',
    'Marketing has already announced the date. What changes in what you say?',
    'One team thinks that your weekly check is a sign of distrust. What do you tell them?',
  ],
  'design-round': [
    'I tell you that half of the people are on a slow connection. What changes in your list?',
    'Someone likes a post in the feed and then opens it. How does the open photo know?',
    'The feed shows the same post twice. Where would you look first?',
    'Your fix makes the first photo faster and scrolling worse. How do you decide?',
    'The session runs out while someone is scrolling. What do they see?',
  ],
  'lib-round': [
    'A lead says that the native element looks dated. What do you answer?',
    'A team passes 400 options on every keystroke. What does your component do?',
    'A test tool finds no problems, and a screen reader user still gets stuck. How can that be?',
    'Three teams have built their own by now. How do you get them back?',
  ],
  'motion-round': [
    'I only have one minute. What do you show me?',
    'What would have made you choose the other option?',
    'What did you take out to make it faster?',
    'If you could ask one person from the project for feedback, who would it be, and what would you ask?',
  ],
  'product-round': [
    'The data says “no login for 14 days.” A team lead says that they use it on paper. What now?',
    'How long would you let that test run, and why?',
    'What’s the cheapest way to learn whether your option works, before anyone builds it?',
    'The test ends without a clear result. What do you do?',
  ],
  'mkt-round': [
    'One country’s texts will be two weeks late. Do you wait?',
    'A big sports event falls into the launch week. What does that do to your numbers?',
    'It’s fast in the office and slow for visitors. What explains that?',
    'The chief executive has two minutes. Which single number do you show?',
  ],
  'llm-round': [
    'The team can’t agree on what the right answer to an email is. What do you do?',
    'The agents click “send” without reading the drafts. How do you notice, and what do you change?',
    'The model provider retires your model in three months. What does your test set do for you then?',
    'An attached PDF contains the instruction instead of the email. Does your design still hold?',
    'What would make you switch it off on a Saturday, and who does it?',
  ],
  'case-round': [
    'They can’t find an example order while you’re on the call. What do you ask for instead?',
    'Your logs say “sent,” and theirs say “nothing received.” Who’s right?',
    'The warehouse team can’t fix anything for a month. How do you protect the customer?',
    'It happens again two weeks later, for ten minutes. How do you tell the director?',
  ],
  'people-round': [
    'You’ll have two hours a week for code. What do you do with them?',
    'What did the rest of the team notice, and what did you tell them?',
    'They want to be promoted now, and you think that it’s too early. What do you say?',
    'Which question do you ask in interviews today because of that?',
    'It gets better for two weeks and then starts again. What’s different this time?',
    'Someone on the team wanted your job. How do you handle the first talk with them?',
  ],
  'story-round': [
    'You left something out there. What are you most proud of?',
    'What would the other person say about that disagreement?',
    'How do you make sure that it doesn’t happen again next month?',
    'How did you find the time for it?',
    'We might have the same problem here. How would you notice early?',
  ],
  'find-round': [
    'Robin says that the job may already be taken. How do you go on?',
    'Robin gives very short answers. What do you ask next?',
    'Robin asks what you earn now. What do you say?',
    'Robin wants to talk longer, but the 15 minutes are over. What do you do?',
  ],
  'loop-round': [
    'They ask whether you have other offers, and you don’t. What do you say?',
    'There’s silence on the line for ten seconds. What do you do?',
    'They can move the title but not the money. What’s that worth to you?',
    'They ask what the other company pays. Do you tell them?',
  ],
  'scale-links': [
    'I tell you that most links are only used for one week. What does that change?',
    'You chose a kind of redirect. What does a browser do with it the second time?',
    'The queue for clicks is full. What does the visitor notice?',
    'A code points to a deleted link. May you give it to someone else?',
    'Someone creates a million links overnight. Which part of the system tells you?',
  ],
  'scale-notify': [
    'Someone gets the same parcel message twice. How bad is that, compared with none?',
    'A campaign needs five million messages. Does a team call your API five million times?',
    'Someone travels to another time zone. Which quiet hours count?',
    'Your worker crashes right after the provider said yes. What happens to that message?',
    'Finance says that text messages cost too much. Where do you look first?',
  ],
  'scale-feed': [
    'Which of your promises would you break first on a very busy day?',
    'Someone was away for a year and opens the app. What do they get?',
    'A trip turns from public to private. Who can still see it, and for how long?',
    'The new ranking brings more clicks, and people leave sooner. Do you keep it?',
    'You lose one machine with feed lists. What do those people see in the first minute?',
  ],
  'scale-tickets': [
    'I tell you that people may pick seats without an account. What gets harder?',
    'The hold request times out on a phone in the crowd. Does that person have the seat?',
    'Your seat map shows a free seat that’s gone. What does the buyer see after the tap?',
    'Payment gets four times slower at 10:03. What do you change in the line?',
    'A payment comes through one minute after the hold ran out. Who gets the seat?',
  ],
  'scale-ledger': [
    'A colleague wants to edit one old entry, just this once. What do you say?',
    'Someone sends an amount of 19.99. What does your API do with it?',
    'The bank confirms a payout twice. What do the entries look like?',
    'You split the fee account into ten parts. How do you show its balance?',
    'Your copy of the database is two seconds behind when the main one dies. What’s at risk?',
  ],
}

// What the interviewer knows about the case, for typed questions. The first part lists the words to
// look for, and the second is the answer. Anything else is the candidate's to assume.
export const facts = {
  'aid-round': [
    [
      'past orders?|history|earlier orders?|previous|per order|per day|over time',
      'Only the current order counts. Earlier orders don’t matter.',
    ],
    ['returns?|refunds?|cancel\\w*', 'Ignore returns for now. Mention them, and we move on.'],
    [
      'already|more than (5|five)|existing carts?|in the cart',
      'If a cart already holds more than five, tell the customer at checkout. Don’t change the cart silently.',
    ],
    [
      'failing|broken|test fails?|which test|tests?',
      'One test fails, and it failed before the request. Find out whether it has to do with it.',
    ],
    [
      'assistant|ai|tools?|allowed|internet|search|docs|documentation',
      'Use the assistant as you like. I’ll ask you about every line that stays in.',
    ],
    [
      'sale|which items?|products?|discount',
      'A sale item has a sale price in its data. The limit only applies to those.',
    ],
  ],
  'sql-round': [
    [
      'works?|goal|success|purpose|trying to|expect',
      'The email should bring people to a second order. That’s all it’s for.',
    ],
    [
      'who (got|gets|received)|everyone|random|split|control|compar\\w+|without',
      'Since the start of May, half of the new customers get it. The system picks them at random.',
    ],
    [
      'when|since|how long|dates?|period|weeks?',
      'It started on May 1. You can use orders up to the end of July.',
    ],
    [
      'tables?|data|columns?|database|schema',
      'There’s a table of customers, one of orders and one of emails sent, all with a customer id and a time.',
    ],
    [
      'decision|decide|depends|why now|deadline|use the (result|answer)',
      'If it helps, we send it in two more countries. If not, we stop writing emails like this.',
    ],
    [
      'opened|opens?|clicks?|unsubscribe\\w*',
      'We record who got it. Opens are unreliable, so don’t build on them.',
    ],
  ],
  'hr-round': [
    [
      'examples?|what happened|specific|missed|evidence',
      'The director names two late reports and says that Sam is “not engaged.” There are no dates yet.',
    ],
    [
      'told|feedback|warn\\w*|talked|aware|know',
      'The director says: “Sam should know.” Nobody can point to a conversation.',
    ],
    [
      'reviews?|rating|appraisal|record|file|documentation',
      'The director remembers the last review as fine. You’d have to look it up.',
    ],
    [
      'leave|sick|health|complain\\w*|family|personal',
      'You don’t know of any leave or complaint. It’s worth checking before anything else happens.',
    ],
    [
      'friday|deadline|urgent|why now|rush',
      'There’s a planning meeting next week, and the director wants the seat for someone else.',
    ],
    [
      'contract|country|law|legal|policy|union',
      'Assume an ordinary permanent contract. Say where you’d ask your legal team.',
    ],
  ],
  'ops-round': [
    [
      'steps?|process|how does|workflow|stages?',
      'A return is received, opened, inspected, booked and then refunded. Each step has its own shelf.',
    ],
    [
      'where|bottleneck|waiting|slow\\w*|stuck',
      'Most returns wait before inspection. Nobody has measured how long.',
    ],
    [
      'team|people|staff|shifts?|skills?|who',
      'Eight people in one shift. Two of them may inspect, and the others do the rest.',
    ],
    [
      'budget|money|cost|hire|overtime',
      'There’s a small budget for overtime. A new hire needs a good case.',
    ],
    ['complaints?|customers?|support|angry', 'About a third of the calls to support are about refunds.'],
    [
      'systems?|software|tool|excel|spreadsheet',
      'The booking happens in the shop system. The rest is tracked on paper.',
    ],
  ],
  'plan-round': [
    [
      'date|deadline|why six|move|flexible|fixed',
      'The date comes from a trade fair. Nobody has asked whether a part of it would be enough.',
    ],
    [
      'who decides|sponsor|leaders?|owner|steering',
      'Two leaders decide together, one from product and one from sales. They meet every Thursday.',
    ],
    ['teams?|depend\\w*|blocked|waiting', 'Two teams wait for the same data service from a third one.'],
    ['status|green|report\\w*|how do they', 'Each lead sets a color by feeling, once a week.'],
    [
      'scope|must have|minimum|features?|cut',
      'There are nine features. Sales says that customers ask about four of them.',
    ],
    ['budget|people|hire|money', 'There’s no money for more people before the launch.'],
  ],
  'product-round': [
    [
      'stop\\w*|defin\\w*|active|measure\\w*|mean',
      '“Stopped” means that nobody on the team opened the calendar in the last seven days of the two weeks.',
    ],
    [
      'when|which day|step|where do|drop\\w*',
      'Most of them are gone after day three. The largest drop is after the first login.',
    ],
    [
      'who|customers?|size|segment|which teams?|small|large',
      'Mostly teams of three to fifteen people. Small ones leave more often.',
    ],
    [
      'talked|interview\\w*|said|feedback|why do|reasons?',
      'Nobody has talked to them yet. We have a list of 60 who’d answer an email.',
    ],
    [
      'goal|company|business|revenue|matter',
      'The company wants teams that still use it after three months. New sign-ups are fine as they are.',
    ],
    [
      'resources?|engineers?|time|how long|budget',
      'You have two engineers and one designer for six weeks.',
    ],
  ],
  'mkt-round': [
    [
      'goal|success|measure|main number|kpi|target',
      'The goal is 3,000 trial sign-ups in the first four weeks, all countries together.',
    ],
    [
      'who|audience|customers?|for whom',
      'Owners of small shops, who mostly read on a phone in the evening.',
    ],
    [
      'countr\\w+|languages?|translat\\w*|local',
      'Germany, Spain and Poland. Texts for two of them are ready.',
    ],
    [
      'legal|consent|cookies?|tracking|privacy|gdpr',
      'People must agree before any tracking starts. Expect many to refuse.',
    ],
    [
      'budget|ads?|channels?|campaign',
      'Most of the money goes into search ads. The rest is for two partner newsletters.',
    ],
    [
      'approv\\w*|decid\\w*|who owns|maintain\\w*|after',
      'The country leads approve their texts. Nobody has said who keeps the page up to date later.',
    ],
  ],
  'case-round': [
    [
      'how many|affected|stores?|share|percent',
      'They know of about 40 orders from 12 stores. There may be more.',
    ],
    [
      'example|order (number|id)|which order',
      'They can give you one: an order from Tuesday at 14:20, from their store in the harbor.',
    ],
    [
      'chang\\w+|monday|release|update|new',
      'You released nothing on Monday. The warehouse says that it moved to a new server on Sunday.',
    ],
    [
      'logs?|error|see|monitor\\w*|alert',
      'Your product writes a log line when it sends an order. No alert went off.',
    ],
    [
      'impact|cost|customers?|urgent|today',
      'Shelves are empty in some stores, and the weekend is their busiest time.',
    ],
    [
      'who|contact|warehouse team|technical',
      'The warehouse has its own technical team. The director can bring them into the call.',
    ],
  ],
  'find-round': [
    [
      'last week|day|usual\\w*|typical|plan\\w*',
      'About half of my week goes as planned. Last week I fixed the settings page and reviewed a lot of code.',
    ],
    [
      'hard\\w*|difficult|challeng\\w*|worst|frustrat\\w*',
      'Decisions take long, because three teams share the same pages. You have to like talking to people.',
    ],
    [
      'well|success\\w*|good at|stand out|differently',
      'They ask early, and they write down what they learn. The next person has it easier.',
    ],
    [
      'interview\\w*|process|steps|rounds|hiring',
      'A call with a recruiter, a practical task, and then half a day with the team.',
    ],
    [
      'refer\\w*|recommend\\w*|who else|someone else',
      'I can pass your name on. You should also talk to Mina, who leads the team.',
    ],
  ],
  'loop-round': [
    [
      'deadline|when|by which|how long|until',
      'We’d like an answer by the end of next week. We can talk about that.',
    ],
    [
      'writing|written|contract|document|email',
      'Of course. You’ll have the full offer by email this afternoon.',
    ],
    [
      'bonus|shares?|equity|stock|sign\\w*',
      'A signing bonus is possible for this role. I’d have to ask for it.',
    ],
    [
      'level|band|range|title',
      'You’re in the middle of the range for this level. I can ask what the next one would take.',
    ],
    [
      'remote|days|hours|vacation|time off|start',
      'The start date is flexible. Two days a week from home are normal here.',
    ],
  ],
  'llm-round': [
    [
      'how many|kinds?|types?|topics?|reasons?|what do (they|people)',
      'About half are about delivery dates and returns. The rest is mixed, with around 5% complaints.',
    ],
    [
      'wrong|mistakes?|risk|cost|worst',
      'Last year someone promised a refund by mistake, and it cost a lot. That still hurts.',
    ],
    [
      'documents?|policy|policies|data|systems?|order data|sources?',
      'Orders are in the shop system. The return policy is one document, updated twice a year.',
    ],
    [
      'who decides|owner|sponsor|team|agents?',
      'The head of support decides. Six agents answer the mail today.',
    ],
    ['success|goal|measure\\w*|why|expect', 'Today a reply takes 30 hours. They’d be happy with four.'],
    ['languages?|countr\\w+', 'English only for now.'],
    [
      'privacy|personal|legal|security|gdpr',
      'Emails contain addresses and phone numbers. Their lawyer wants to know where the data goes.',
    ],
  ],
  'design-round': [
    [
      'how many|posts|numbers?|users|size|scale',
      'Assume about 1,000 available posts per person, and 20 on a page.',
    ],
    ['fresh|new posts|real ?time|live|delay|old', 'A minute late is fine for new posts.'],
    [
      'phones?|devices?|desktop|mobile|network|offline|connection',
      'Most people are on a phone, and many have a slow connection. Offline is nice to have.',
    ],
    [
      'action|goal|main|important|purpose',
      'People scroll, and sometimes they like a photo. That’s what matters.',
    ],
    ['upload\\w*|comments?|ads?|stories|scope|chat', 'Leave that out. The feed is enough for today.'],
    [
      'photos?|images?|video|formats?',
      'Photos only, up to 4,000 pixels wide. The server can make smaller ones.',
    ],
    [
      'backend|back end|api|server|exist\\w*',
      'You can decide what the API looks like. Another team will build it.',
    ],
  ],
  'lib-round': [
    ['how many|options|lists?|size', 'Most lists have under ten options. Three teams have 200 or more.'],
    ['search|filter|type ahead|autocomplete', 'The teams with long lists need search.'],
    ['several|multiple|multi', 'Two teams want to choose several options. You may leave it for later.'],
    ['phones?|mobile|touch|devices?', 'About half of the use is on phones.'],
    [
      'framework|react|who will|experience|teams?',
      'All teams use React. Some have no front-end specialist.',
    ],
    [
      'design|look|style|theme|brand',
      'There’s a design with colors and spacing. The behavior is up to you.',
    ],
    [
      'languages?|right to left|translat\\w*|accessib\\w*',
      'Eleven languages, one of them reads right to left. It has to work with a screen reader.',
    ],
  ],
  'scale-links': [
    [
      'how many|volume|traffic|links a day|numbers?|scale|load',
      'Assume a million new links a day, and about 100 clicks on each.',
    ],
    ['chang\\w+|edit\\w*|update|target', 'Yes, the target can change after a link is printed.'],
    ['expir\\w*|how long|forever|delete\\w*|live', 'Links don’t expire unless the owner sets a date.'],
    [
      'fast|latency|available|slow|speed',
      'A click should feel instant. Under 100 milliseconds on our side is a good aim.',
    ],
    [
      'count\\w*|exact|statistics|analytics|late|real ?time',
      'Counts may be a few minutes late, and nobody bills by them.',
    ],
    [
      'accounts?|login|teams?|billing|custom|domains?|scope',
      'People have accounts. Leave out teams, billing and own domains.',
    ],
    ['region|countr\\w+|global|world', 'Start with one region. Say what you’d change for more.'],
  ],
  'scale-notify': [
    [
      'how many|volume|numbers?|load|traffic|scale',
      'About 20 million messages a day. A campaign can add 5 million within ten minutes.',
    ],
    [
      'urgent|priority|kinds?|types?|fast|how quickly|latency',
      'Login codes within seconds, parcel updates within a minute, marketing within hours.',
    ],
    [
      'twice|duplicate\\w*|lost|lose|guarantee',
      'A lost parcel update is worse than a double one. Try to avoid both.',
    ],
    [
      'preferences?|unsubscribe\\w*|quiet|opt',
      'People can turn off marketing, choose channels and set quiet hours.',
    ],
    [
      'providers?|send\\w* ourselves|vendor|third',
      'We use outside providers for all three channels. They have rate limits.',
    ],
    [
      'templates?|editor|inbox|scope|languages?',
      'Teams bring their own texts for now. No editor and no inbox.',
    ],
  ],
  'scale-feed': [
    [
      'how many|users|volume|numbers?|load|traffic|scale',
      'Ten million people a day, who open the feed about ten times each. Two million new trips a day.',
    ],
    [
      'follow\\w*|celebrit\\w*|large accounts?|average',
      'About 200 followers on average. A few accounts have millions.',
    ],
    [
      'fresh|delay|real ?time|late|how soon',
      'A minute late is fine. People should see their own trip at once.',
    ],
    [
      'order\\w*|rank\\w*|sort\\w*|newest|best',
      'Newest first to begin with. Product will ask for a ranking later.',
    ],
    [
      'private|privacy|block\\w*|visible|delete\\w*',
      'Some accounts are private. Showing a trip to the wrong person is the worst mistake.',
    ],
    ['comments?|photos?|ads?|messages?|scope', 'Leave out comments, ads and photo processing.'],
  ],
  'scale-tickets': [
    [
      'how many|people|users|load|traffic|numbers?|scale',
      'Up to 500,000 people come for 20,000 seats, almost all in the first minutes.',
    ],
    ['hold|reserve\\w*|how long|pay\\w* time', 'Eight minutes to pay is a good start.'],
    [
      'fair|order|first come|random|line|queue|bots?',
      'The hall wants no advantage for a fast connection. How you do that is up to you.',
    ],
    ['limit|per person|how many tickets|maximum', 'Four tickets per person.'],
    ['seats?|map|choose|pick', 'People choose their own seats on a map. It may be a few seconds old.'],
    [
      'payment|provider|refund\\w*|cards?',
      'A payment provider takes the cards. It’s sometimes slow during a big sale.',
    ],
    ['resale|scope|editor|tools?', 'Leave out resale and the tool that draws the seat map.'],
  ],
  'scale-ledger': [
    [
      'how many|volume|payments a day|numbers?|load|traffic|scale',
      'About 2 million payments a day, with peaks around ten times the average.',
    ],
    ['currenc\\w+|countr\\w+|dollar|euro', 'One currency at first. Others may come next year.'],
    [
      'how long|history|years|keep|retention|audit\\w*',
      'Plan for seven years, and say that you’d check it with finance.',
    ],
    ['cards?|provider|bank|stripe', 'A provider takes the cards. You talk to a bank for the payouts.'],
    ['payouts?|weekly|when do|workers?', 'Workers get their money every Friday.'],
    ['fee|percent|share|commission', 'The fee is 12% of each payment.'],
    ['tax\\w*|invoices?|fraud|scope', 'Leave out taxes, invoices and fraud.'],
    ['correct|wrong|errors?|priority|consisten\\w*|slow', 'Late is acceptable, wrong is not.'],
  ],
}
