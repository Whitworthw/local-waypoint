import cart from './assist-cart.js'
import logs from './assist-logs.js'
import access from './assist-access.js'
import queue from './assist-queue.js'
import booking from './assist-booking.js'
import cache from './assist-cache.js'

export const scenarios = [cart, logs, access, queue, booking, cache]
export const scenarioById = Object.fromEntries(scenarios.map((s) => [s.id, s]))
export const levels = { 1: 'A good start', 2: 'Trickier', 3: 'Demanding' }

// What is public about these rounds. Every page was read on the date in `readOn`.
export const readOn = 'December 22, 2026'
export const said = [
  {
    who: 'Canva',
    when: 'June and October 2025',
    text: 'Back-end and front-end candidates solve a realistic, open problem with the AI tools they like. Canva looks at how you clear up requirements, judge what the tool writes and own the result.',
    links: [
      ['The announcement', 'https://www.canva.dev/blog/engineering/yes-you-can-use-ai-in-our-interviews'],
      ['How to do well', 'https://www.canva.dev/blog/engineering/ai-interview-success/'],
    ],
  },
  {
    who: 'Datadog',
    when: 'May 2026',
    text: 'Some roles have an interview in which AI is expected, and you’re told in advance. Be ready to explain how and why you used it. In every other live interview, AI isn’t allowed.',
    links: [
      [
        'AI guidelines',
        'https://careers.datadoghq.com/candidate-experience/interviewing-at-datadog-ai-guidelines/',
      ],
    ],
  },
  {
    who: 'Google',
    when: 'May 2026',
    text: 'Google confirmed a pilot for software engineering interviews in which candidates use Gemini. It didn’t publish how the round is judged.',
    links: [
      [
        'Entrepreneur, with Google’s statement',
        'https://www.entrepreneur.com/business-news/google-is-testing-a-new-rule-transform-job-interviews',
      ],
    ],
  },
  {
    who: 'Meta',
    when: 'October 2025',
    text: 'Meta’s recruiting team and two engineers describe a pilot in which candidates run real code and have an AI assistant at hand.',
    links: [
      [
        'CoderPad, with quotes from Meta',
        'https://coderpad.io/blog/hiring-developers/ai-in-the-interview-is-not-cheating-it-is-the-job-according-to-meta/',
      ],
    ],
  },
  {
    who: 'Shopify',
    when: 'July 2025 and April 2026',
    text: 'The head of engineering says that AI is welcome in coding interviews, and that he likes to ask candidates what they think of the code it wrote. He also says nobody knows yet how to judge this well.',
    links: [
      [
        'The Pragmatic Engineer',
        'https://newsletter.pragmaticengineer.com/p/how-ai-is-changing-software-engineering',
      ],
      [
        'CoderPad interview',
        'https://coderpad.io/blog/hiring-developers/in-the-ai-era-shopify-is-investing-in-junior-engineers-not-cutting-them/',
      ],
    ],
  },
  {
    who: 'LinkedIn',
    when: 'no date on the page',
    text: 'Live interviews are without AI, unless the recruiting team tells you beforehand that it’s part of the format.',
    links: [['AI guide for candidates', 'https://careers.linkedin.com/Howwehire/ai-usage']],
  },
]
export const reported = [
  {
    who: 'Google',
    when: 'May 2026',
    text: 'An internal document seen by Business Insider describes a code comprehension round: read, debug and improve existing code. It names prompting, checking the output and debugging as criteria. The pilot was planned for the second half of 2026, for early and mid-career roles in some US teams.',
    links: [
      [
        'Moneywise on Yahoo Finance',
        'https://finance.yahoo.com/sectors/technology/articles/asking-kid-math-test-without-151500986.html',
      ],
    ],
  },
  {
    who: 'Meta',
    when: 'February 2026',
    text: 'A prep company, partly from talks with candidates: 60 minutes, one project with several files, and three phases from a bug to a feature to speed. The assistant sees the files but can’t edit them. One candidate was marked down for leaning on it too much.',
    links: [['Hello Interview', 'https://www.hellointerview.com/blog/meta-ai-enabled-coding']],
  },
]
