// What companies say in public about their roles and interviews. Every fact comes from a page in
// `sources`, read on the date below. Change the date only after reading the pages again.
export const readOn = '2026-12-22'
const amazon = 'https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/'
export const sources = {
  amazonSde: ['Amazon', 'Software engineer II', amazon + 'software-development-engineer-ii'],
  amazonFee: ['Amazon', 'Front-end engineer', amazon + 'front-end-engineer'],
  amazonTopics: ['Amazon', 'Software topics', amazon + 'software-development-topics'],
  amazonSdm: ['Amazon', 'Engineering manager', amazon + 'software-development-manager'],
  amazonPm: ['Amazon', 'Product manager', amazon + 'product-manager'],
  amazonPmt: ['Amazon', 'Technical product manager', amazon + 'product-manager-technical'],
  amazonProgram: ['Amazon', 'Program manager', amazon + 'program-manager'],
  amazonTpm: ['Amazon', 'Technical program manager', amazon + 'technical-program-manager'],
  amazonBie: ['Amazon', 'Business intelligence engineer', amazon + 'business-intelligence-engineer'],
  amazonCsm: ['Amazon', 'Customer success manager', amazon + 'customer-success-manager'],
  amazonMarketing: ['Amazon', 'Marketing manager', amazon + 'marketing-manager'],
  amazonVendor: ['Amazon', 'Vendor manager', amazon + 'vendor-manager'],
  amazonUx: ['Amazon', 'User experience', amazon + 'user-experience'],
  amazonField: [
    'Amazon',
    'Field manager assessment for graduates',
    'https://atoz.amazon/en-us/jobs/hiring-process/online-assessment/university/field-manager',
  ],
  amazonLp: ['Amazon', 'Leadership principles', 'https://atoz.amazon/en-us/discover/leadership-principles'],
  metaHiring: ['Meta', 'Hiring process', 'https://www.metacareers.com/hiring-process'],
  metaBootcamp: [
    'Meta',
    'Engineering bootcamp (2009)',
    'https://engineering.fb.com/2009/11/19/production-engineering/facebook-engineering-bootcamp/',
  ],
  appleTips: ['Apple', 'Interview tips', 'https://www.apple.com/careers/us/interview_tips.html'],
  appleWork: ['Apple', 'Work at Apple', 'https://www.apple.com/careers/us/work-at-apple.html'],
  appleCorporate: [
    'Apple',
    'Corporate functions',
    'https://www.apple.com/careers/us/work-at-apple/teams/corporate-functions.html',
  ],
  appleOperations: [
    'Apple',
    'Operations and supply chain',
    'https://www.apple.com/careers/us/work-at-apple/teams/operations-and-supply-chain.html',
  ],
  netflix: ['Netflix', 'Culture', 'https://jobs.netflix.com/culture'],
  googleProcess: [
    'Google',
    'How we hire',
    'https://www.google.com/about/careers/applications/how-we-hire/',
  ],
  googleTips: [
    'Google',
    'Interview tips',
    'https://www.google.com/about/careers/applications/interview-tips',
  ],
  googleHiring: [
    'Google',
    'Structured interviewing',
    'https://rework.withgoogle.com/intl/en/guides/a-guide-to-structured-interviewing-for-better-hiring-practices',
  ],
  googleOkr: ['Google', 'Goals with OKRs', 'https://rework.withgoogle.com/en/guides/set-goals-with-okrs'],
  googleEng: ['Google', 'Engineering practices', 'https://google.github.io/eng-practices/'],
  googleSre: ['Google', 'Site reliability book', 'https://sre.google/sre-book/table-of-contents/'],
  microsoft: ['Microsoft', 'Hiring tips', 'https://careers.microsoft.com/v2/global/en/hiring-tips'],
  microsoftInterview: [
    'Microsoft',
    'Interview tips',
    'https://careers.microsoft.com/v2/global/en/hiring-tips/interview-tips.html',
  ],
  microsoftTech: [
    'Microsoft',
    'Technical interviews',
    'https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing.html',
  ],
  gitlab: ['GitLab', 'People group handbook', 'https://handbook.gitlab.com/handbook/people-group/'],
  gitlabHr: [
    'GitLab',
    'People business partner',
    'https://handbook.gitlab.com/job-description-library/people-group/people-business-partner/',
  ],
}
export const market = [
  {
    n: '67%',
    text: 'of 311 surveyed employers say their entry-level staff use AI at work. The AI skill they value most is judgment about using it.',
    from: 'NACE, 2027 outlook',
    url: 'https://www.naceweb.org/job-market/trends-and-predictions/employers-want-ai-skills-but-draw-lines-around-ai-use',
    lesson: 'aid-judge',
  },
  {
    n: '47%',
    text: 'of them don’t accept AI in a job search at all. Of those who do, nearly all still reject it in an interview or assessment.',
    from: 'NACE, 2027 outlook',
    url: 'https://www.naceweb.org/job-market/trends-and-predictions/employers-want-ai-skills-but-draw-lines-around-ai-use',
    lesson: 'loop-ai',
  },
  {
    n: '59%',
    text: 'of employers put more weight on soft skills, such as judgment and adapting to change. Real stories from your work can show both.',
    from: 'ZipRecruiter, 2027',
    url: 'https://www.ziprecruiter-research.org/economic-insights-research/2027-labor-market-predictions',
    lesson: 'story-bank',
  },
  {
    n: '31%',
    text: 'of employers raised the experience they ask for in entry-level jobs. If you’re short on it, a finished project gives you something to show.',
    from: 'ZipRecruiter, 2027',
    url: 'https://www.ziprecruiter-research.org/economic-insights-research/2027-labor-market-predictions',
    lesson: 'loop-portfolio',
  },
]
const amazonLoop =
  'A 60-minute phone screen, a writing exercise two days before the main day, then five interviews of 55 minutes. You hear back within five business days.'
export const roles = [
  {
    id: 'frontend',
    name: 'Front-end engineer',
    group: 'Engineering',
    path: 'frontend',
    does: 'Builds what people see and touch, and keeps it fast, clear and usable for everyone.',
    skills: [
      ['Explain and write JavaScript without help', 'util-order', 'utilities'],
      ['Build a working React screen in 45 minutes', 'ui-plan', 'interfaces'],
      ['Solve the common coding patterns', 'code-clarify', 'coding'],
      ['Design a front-end system out loud', 'design-scope', 'design'],
      ['Test it, also with a keyboard', 'test-access', 'testing'],
    ],
    rounds: [
      [
        'Amazon',
        '90 minutes with two coding questions, 20 minutes of design scenarios and a short work style survey. Then a 60-minute phone screen and four interviews of 55 minutes. At least one question is about front-end system design. Your code should be correct, not a sketch.',
        'amazonFee',
      ],
      [
        'Meta',
        'Some interviews include a built-in AI assistant. You can practice in the same tool first. Outside AI tools aren’t allowed. The whole process usually takes two to three months.',
        'metaHiring',
      ],
    ],
    task: 'Rebuild one screen of an app you like. Write down three things you left out and why.',
  },
  {
    id: 'backend',
    name: 'Back-end & full-stack engineer',
    group: 'Engineering',
    path: 'backend',
    does: 'Builds the services, data and rules behind the screen, and keeps them running.',
    skills: [
      ['Design an API that survives retries', 'api-idempotent', 'backend'],
      ['Read and write SQL', 'sql-filter', 'analysis'],
      ['Solve coding questions, also the harder ones', 'pat-spot', 'patterns'],
      ['Write Python without looking things up', 'py-values', 'pyprep'],
      ['Design a service out loud, with numbers', 'scale-scope', 'scale'],
      ['Ship, watch and roll back', 'vercel-preview', 'vercel'],
    ],
    rounds: [
      [
        'Amazon',
        'The topics include data structures, algorithms, coding, object-oriented design, databases, distributed computing and operating systems.',
        'amazonTopics',
      ],
      [
        'Amazon, engineer II',
        'An online assessment with two coding questions in 90 minutes, system design scenarios and a work style survey. Then four interviews of 55 minutes.',
        'amazonSde',
      ],
      [
        'Meta',
        'For the coding interview with AI, the listed languages are Python, Java, TypeScript, C++, C#, Kotlin, Swift, Rust and Go. Plain JavaScript isn’t among them, so ask, or practice with types.',
        'metaHiring',
      ],
      [
        'Microsoft',
        'Technical rounds are short, about 45 minutes. You write code that runs, in the language you know best, and you’re expected to test it.',
        'microsoftTech',
      ],
    ],
    task: 'Build a small API with a database, a limit for each user and one test that fails without the limit.',
  },
  {
    id: 'ux',
    name: 'Designer & design engineer',
    group: 'Product, design & data',
    path: 'systems',
    does: 'Turns a problem into something people understand, and keeps it consistent across a product.',
    skills: [
      ['Tell the story of a project, with the trade-offs', 'loop-portfolio', 'loop'],
      ['Critique a screen by its goal', 'product-critique', 'product'],
      ['Build parts that others can use', 'lib-compound', 'library'],
      ['Get contrast, focus and states right', 'lib-contrast', 'library'],
      ['Use motion for a reason', 'motion-time', 'motion'],
    ],
    rounds: [
      [
        'Amazon',
        'A portfolio review, a practical exercise and one-to-one interviews about how you work. Each takes 60 minutes.',
        'amazonUx',
      ],
      [
        'Apple',
        'Expect open questions about past work. Some roles add a presentation, a case study or an exercise. Your recruiter can arrange accommodations.',
        'appleTips',
      ],
    ],
    task: 'Cut your portfolio to two projects. For each, name one decision that you’d change now.',
  },
  {
    id: 'product',
    name: 'Product manager',
    group: 'Product, design & data',
    path: 'program',
    does: 'Decides which problem is worth solving, and proves that it was solved.',
    skills: [
      ['Start from the problem', 'product-problem', 'product'],
      ['Find out why a number dropped', 'product-drop', 'product'],
      ['Choose, and say what you won’t do', 'product-tradeoff', 'product'],
      ['Write so that people can decide', 'plan-writing', 'program'],
      ['Work with engineers', 'team-story', 'team'],
    ],
    rounds: [
      ['Amazon', amazonLoop + ' Expect two or three behavioral questions in each one.', 'amazonPm'],
      [
        'Amazon, technical',
        'Half of the phone screen is about building technical products from start to finish. Later interviews look at technical depth and work with partners.',
        'amazonPmt',
      ],
      [
        'Google',
        'Everyone on the panel uses the same scoring guide. Some roles ask for a small project or a case study. The whole process typically takes six to eight weeks.',
        'googleProcess',
      ],
    ],
    task: 'Write one page about a product you use: the problem, who has it, one number and one thing to stop.',
  },
  {
    id: 'program',
    name: 'Program manager & planning',
    group: 'Operations & planning',
    path: 'program',
    does: 'Gets many teams to one date, and finds the risks before they find you.',
    skills: [
      ['Turn a wish into a goal you can check', 'plan-goal', 'program'],
      ['Break work down and find what depends on what', 'plan-depend', 'program'],
      ['Report bad news early', 'plan-status', 'program'],
      ['Influence people who don’t report to you', 'story-influence', 'behavioral'],
      ['Run a process that others can follow', 'ops-process', 'bizops'],
    ],
    rounds: [
      ['Amazon', amazonLoop + ' About half of the phone screen is behavioral.', 'amazonProgram'],
      ['Amazon, technical', 'Expect at least one question about system design.', 'amazonTpm'],
      [
        'Google',
        'Not an interview guide, but useful: its goals guide suggests three to five objectives with about three results each. Reaching 60 to 70% is the sweet spot.',
        'googleOkr',
      ],
    ],
    task: 'Plan a real event or move. Write the goal, five risks and a status note in five lines.',
  },
  {
    id: 'operations',
    name: 'Business operations',
    group: 'Operations & planning',
    path: 'operations',
    does: 'Finds where work gets stuck, fixes the process and shows the difference in numbers.',
    skills: [
      ['Map a process and find the pile', 'ops-process', 'bizops'],
      ['Set a service level that means something', 'ops-slo', 'bizops'],
      ['Lead an incident calmly', 'ops-incident', 'bizops'],
      ['Turn demand into people and hours', 'ops-forecast', 'bizops'],
      ['Answer questions with SQL', 'sql-group', 'analysis'],
    ],
    rounds: [
      [
        'Google',
        'The site reliability book is public. Its chapters on toil, incidents and reviews without blame are useful far outside engineering.',
        'googleSre',
      ],
      [
        'Amazon',
        'Students and graduates who apply as field managers take a 60-minute online assessment. About half of it is work with metrics. Have a calculator and paper ready.',
        'amazonField',
      ],
      [
        'Amazon, vendor manager',
        'A related business role with a public guide: an online assessment, then five interviews of 55 minutes.',
        'amazonVendor',
      ],
      [
        'Apple',
        'Its operations page describes the teams, from planning to logistics. It doesn’t describe the interviews.',
        'appleOperations',
      ],
    ],
    gap: 'We found no public guide to the interviews for experienced operations or area managers at these companies. Ask your recruiter for the rounds.',
    task: 'Time one thing that you do every week. Draw the steps, remove one and time it again.',
  },
  {
    id: 'hr',
    name: 'HR & people operations',
    group: 'People & business',
    path: 'hr',
    does: 'Hires fairly, helps people start well and handles hard moments by the book and with care.',
    skills: [
      ['Run an interview that’s fair and useful', 'hr-structured', 'peopleops'],
      ['Handle a complaint in the right order', 'hr-complaint', 'peopleops'],
      ['Plan the first weeks of a new colleague', 'hr-onboard', 'peopleops'],
      ['Know what AI may decide in hiring', 'hr-ai', 'peopleops'],
      ['Read people data without fooling yourself', 'hr-metrics', 'peopleops'],
    ],
    rounds: [
      [
        'Google',
        'Same questions, a scoring guide and trained interviewers. In Google’s own data, ready-made questions and guides save about 40 minutes per interview, and rejected candidates were happier with the process.',
        'googleHiring',
      ],
      [
        'GitLab',
        'Not one of the largest companies, but its people handbook is open to everyone. It shows how a people team works day to day.',
        'gitlab',
      ],
      [
        'GitLab, HR partner',
        'The job page lists the steps: 30 minutes with a recruiter, 50 with a director and 50 with people team members, then the leaders you’d support. It also shows what each level is responsible for.',
        'gitlabHr',
      ],
      [
        'Apple',
        'The people team covers business partners, pay, employee relations, support, recruiting and training. Use the list to decide which part fits you.',
        'appleCorporate',
      ],
    ],
    gap: 'We found no HR interview guide from Amazon, Apple, Google, Meta or Netflix. Use GitLab’s page, the general guides and the mock round here.',
    task: 'Write five questions and a scoring guide for a role you know. Try them on a friend.',
  },
  {
    id: 'data',
    name: 'Data & business analyst',
    group: 'Product, design & data',
    path: 'operations',
    does: 'Turns a vague question into a number people can trust, and says what it doesn’t show.',
    skills: [
      ['Join, group and filter without help', 'sql-join', 'analysis'],
      ['Use window functions', 'sql-window', 'analysis'],
      ['Check a result before you send it', 'sql-sanity', 'analysis'],
      ['Read an experiment', 'product-interval', 'product'],
      ['Explain it to someone in a hurry', 'plan-writing', 'program'],
    ],
    rounds: [
      [
        'Amazon',
        'An online assessment with an SQL challenge, questions about working with SQL and a work style survey. You get seven days. Later rounds look at analysis, visualization and business needs.',
        'amazonBie',
      ],
    ],
    task: 'Take a public data set. Ask one question, answer it with SQL and write down what could be wrong.',
  },
  {
    id: 'marketing',
    name: 'Marketing & web growth',
    group: 'People & business',
    path: 'marketing',
    does: 'Brings the right people to a product and knows which part of it worked.',
    skills: [
      ['Tell real growth from luck', 'mkt-incremental', 'market'],
      ['Design a test and read it', 'growth-experiment', 'growth'],
      ['Write a brief that others can work with', 'mkt-brief', 'market'],
      ['Make pages fast and easy to find', 'mkt-index', 'market'],
      ['Follow people through a funnel', 'sql-funnel', 'analysis'],
    ],
    rounds: [
      [
        'Amazon',
        'An online assessment, a writing exercise and five interviews of 60 minutes.',
        'amazonMarketing',
      ],
    ],
    task: 'Pick a campaign you’ve seen. Write how you’d find out whether it brought anyone who wouldn’t have come anyway.',
  },
  {
    id: 'customer',
    name: 'Customer success & AI delivery',
    group: 'People & business',
    path: 'delivery',
    does: 'Gets a customer from “We bought it” to “It works for us”.',
    skills: [
      ['Find the need behind the request', 'field-discovery', 'field'],
      ['Connect systems and clean up data', 'case-csv', 'cases'],
      ['Say no and keep the customer', 'case-push', 'cases'],
      ['Judge whether an AI answer is good enough', 'field-eval', 'field'],
      ['Run a demo that survives a failure', 'field-demo', 'field'],
    ],
    rounds: [
      [
        'Amazon',
        'Four to five interviews of 60 minutes. These managers support companies that sell on Amazon, so the job is only partly like customer success in software.',
        'amazonCsm',
      ],
      [
        'Microsoft',
        'Usually two to four conversations of up to an hour. Prepare real examples. Use AI to prepare if you like, but not in the interview unless they say you can.',
        'microsoftInterview',
      ],
    ],
    task: 'Interview someone about a task they hate. Write their need in one sentence without naming a tool.',
  },
  {
    id: 'manager',
    name: 'Engineering manager',
    group: 'Engineering',
    path: 'management',
    does: 'Builds the team that builds the product, and is responsible for both.',
    skills: [
      ['Handle weak performance early', 'people-perf', 'people'],
      ['Plan with real capacity', 'strategy-capacity', 'strategy'],
      ['Hire, and decide together', 'people-debrief', 'people'],
      ['Lead through an incident', 'lead-incident', 'leadership'],
      ['Explain a system you’re responsible for', 'design-scope', 'design'],
    ],
    rounds: [
      [
        'Amazon',
        amazonLoop +
          ' Half of the phone screen is about system design, and at least one later question is too.',
        'amazonSdm',
      ],
      [
        'Netflix',
        'Managers give context instead of orders, and one informed person decides. Read about its keeper test before you talk to them: would a manager fight to keep this person?',
        'netflix',
      ],
    ],
    task: 'Write down your last three hard conversations with people: what you said, and what you’d say now.',
  },
]
export const roleById = Object.fromEntries(roles.map((r) => [r.id, r]))
export const weeks = [
  [
    'Week 1',
    'Find the gaps',
    'Take the micro tests for the skills above. Mark the two weakest, and collect eight stories from your work.',
    ['story-bank', 'loop-resume'],
  ],
  [
    'Week 2',
    'Fix the two weakest',
    'One lesson and one micro test a day. Say each answer out loud, too.',
    ['story-shape', 'loop-stuck'],
  ],
  [
    'Week 3',
    'Practice under time',
    'Do the mock rounds with a clock. Do one with a real person who asks follow-up questions.',
    ['story-round', 'loop-ai'],
  ],
  [
    'Week 4',
    'Look like the real thing',
    'Ask your recruiter about the rounds, the tools and the AI rules. Repeat what you missed, and sleep.',
    ['loop-questions', 'loop-offer'],
  ],
]
export const cultures = [
  [
    'Amazon',
    'Sixteen leadership principles shape every interview. Bring two stories for each of the ones that fit the role, with numbers.',
    'amazonLp',
    'story-impact',
  ],
  [
    'Google',
    'Interviews are structured, and AI help isn’t allowed in them. If a question is unclear, ask, or take a moment to think. Bring examples with data.',
    'googleTips',
    'story-shape',
  ],
  [
    'Meta',
    'In 2009, Meta described a bootcamp in which new engineers ship early. Today some interviews include AI, so practice checking its work.',
    'metaBootcamp',
    'aid-review',
  ],
  [
    'Apple',
    'It’s organized by expertise, not by product. Know your subject deeply and be ready to debate it.',
    'appleWork',
    'story-deep',
  ],
  [
    'Netflix',
    'High freedom, high expectations. People are asked to seek other views before a decision and to commit after it.',
    'netflix',
    'story-conflict',
  ],
]
export const missing = [
  'Internal onboarding guides at all five companies. They aren’t public, so nobody outside can honestly claim to teach them.',
  'Netflix’s own interview guide. We found its culture page, but no public page about the interview steps.',
  'Interview guides for HR and for experienced operations or area managers. None was found at these five companies.',
  'Apple’s interview steps by role. Its pages describe the teams and give general tips, but no rounds.',
  'Amazon’s rule on AI in interviews. The pages we read don’t mention one, so ask your recruiter.',
]
