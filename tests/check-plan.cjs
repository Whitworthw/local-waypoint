'use strict'
// The job ad reader and the plan engine. The ads are made up for these tests.
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const engine = require('../course/plan-engine.js')
const data = require('../course/plan-data.js')
const { clean } = require('../course/extras.js')
const { lessonById, lessons, byUnit } = require('../course/catalog.js')
const { roles } = require('../course/careers-data.js')
const { readAd, buildPlan, readiness, calendar, dayNumber, isoDay, startOf } = engine

// The best of three, because other programs may be using the same computer.
const fastest = (run) =>
  Math.min(
    ...[1, 2, 3].map(() => {
      readAd('')
      const from = performance.now()
      run()
      return performance.now() - from
    }),
  )

const ads = {
  frontend: {
    text: `Senior Front-End Engineer
Tidewater Travel · Remote within the US

About us
Tidewater helps small ferry companies sell tickets online. We're a team of 40.

What you'll do
• Build booking flows used by thousands of travelers a day
• Work with designers to grow our component library
• Review code and mentor two junior engineers

What you'll bring
• 5+ years of experience building web applications
• Deep knowledge of React, TypeScript and modern CSS
• A habit of testing with the keyboard and a screen reader
• Experience with automated tests (Jest, Playwright)

Nice to have
• React Native
• GraphQL
• You've worked with Next.js

Benefits
• Dental, vision and a learning budget
• A company retreat in the spring`,
    role: 'frontend',
    level: 'senior',
    years: 5,
    must: ['react', 'typescript', 'css', 'accessibility', 'testing'],
    nice: ['nextjs'],
    mentioned: ['design-systems', 'git'],
    gaps: ['react-native', 'graphql'],
    not: ['java', 'privacy'],
  },
  backend: {
    text: `Backend Engineer (Payments)

Ledgerline moves money for independent shops. When something breaks, we don't react with blame. The rest of the team will help you.

RESPONSIBILITIES
- Design and run REST APIs in Go and Python
- Own services from design to on-call
- Keep webhooks and background jobs safe to retry

MINIMUM QUALIFICATIONS
- 3 years of experience with Go, Java or C#
- Strong SQL and PostgreSQL, including query optimization
- You understand distributed systems and caching

PREFERRED QUALIFICATIONS
- Kubernetes, Terraform and AWS
- Kafka or another message queue`,
    role: 'backend',
    level: 'mid',
    years: 3,
    must: ['sql', 'databases', 'system-design', 'caching'],
    nice: ['jobs'],
    mentioned: ['apis', 'python', 'reliability'],
    gaps: ['go', 'java', 'csharp', 'containers', 'terraform', 'cloud', 'streams'],
    not: ['react', 'cpp', 'r-lang'],
  },
  fullstack: {
    text: `We're hiring a Full-Stack Developer at Plum Clinic Software. You'll build features end to end, from a Postgres table to a React screen. Requirements: at least 2 years of experience with JavaScript or TypeScript, Node.js and React. You write tests and you care about security. Bonus: experience with Docker, Vue or healthcare. We use GitHub Actions for continuous integration. Salary: $95,000 to $125,000. Apply with a short note about something you shipped.`,
    role: 'backend',
    level: 'mid',
    years: 2,
    must: ['javascript', 'typescript', 'node', 'react'],
    gaps: ['containers', 'other-frameworks'],
    not: ['go', 'swift'],
  },
  data: {
    text: `Data Analyst, Growth

About the role
You'll answer questions for our product and marketing teams, and tell them when the data can't.

You have
* 2-4 years of experience in an analytics role
* Advanced SQL (joins, window functions, CTEs)
* R or Python for analysis
* Experience with A/B testing and basic statistics
* Built dashboards in Tableau or Looker
* Excel skills that make colleagues jealous

Even better
* dbt, Snowflake or BigQuery
* You've worked with product managers on retention

We offer
* Hybrid work, two days in our Denver office`,
    role: 'data',
    level: 'mid',
    years: 2,
    must: ['sql', 'python', 'experiments', 'data-analysis'],
    nice: ['metrics'],
    gaps: ['r-lang', 'bi-tools', 'spreadsheets', 'data-pipelines', 'warehouse'],
    not: ['product-sense'],
  },
  designEngineer: {
    text: `Design Engineer
Marlow & Finch — Portland or remote

You sit between design and engineering. One day you prototype an interaction in code, the next you ship a new part of our design system.

What we're looking for
– A portfolio with two or three pieces you can explain in depth
– Strong HTML, CSS and JavaScript, plus React
– A feel for motion design and typography
– You know WCAG and test for accessibility
– Fluent in Figma

Extra credit
– WebGL or Three.js
– Swift or SwiftUI prototypes`,
    role: 'ux',
    level: '',
    must: ['css', 'javascript', 'react', 'motion', 'accessibility', 'portfolio'],
    nice: ['prototyping'],
    mentioned: ['design-systems'],
    gaps: ['design-tools', 'swift'],
    not: ['go'],
  },
  product: {
    text: `Product Manager, Scheduling

At Harbor Rota we make shift planning less painful for hospitals. You'll report to the Head of Product and work with an engineering manager, two designers and six engineers.

In this role you will
- Talk to customers every week and turn what you learn into a clear roadmap
- Write short product requirements and say no with reasons
- Choose success metrics and run A/B tests

Requirements
- 4+ years as a product manager in B2B software
- Excellent written communication
- Comfortable with SQL
- You can influence without authority

You'll go far here if you enjoy ambiguity. MBA not required.`,
    role: 'product',
    level: 'mid',
    years: 4,
    must: ['writing', 'sql', 'stakeholders'],
    mentioned: ['product-sense', 'prioritization', 'experiments', 'metrics'],
    not: ['go', 'people-management'],
  },
  manager: {
    text: `Engineering Manager, Checkout

What you'll do
- Lead a team of eight engineers, with weekly one-to-ones and honest feedback
- Own hiring for the team together with your recruiter
- Plan each quarter with product and design
- Run incident reviews that lead to real fixes

Who you are
- 3+ years of people management, and 6+ years as a software engineer before or alongside it
- You've handled performance management with care
- You can hold your own in a system design discussion
- You've coached senior engineers

Tech stack: Kotlin, React, PostgreSQL, Kubernetes on Google Cloud`,
    role: 'manager',
    level: '',
    years: 6,
    must: ['people-management', 'system-design', 'coaching', 'react'],
    mentioned: ['hiring'],
    gaps: ['kotlin', 'containers', 'cloud'],
  },
  hr: {
    text: `HR Business Partner

The role
Partner with leaders of our warehouse and office teams (about 350 people). You'll guide managers through performance reviews, reorganizations and difficult conversations.

Requirements
• 5 years in human resources, including employee relations and workplace investigations
• Working knowledge of US employment law (FMLA, ADA)
• Experience with an HRIS such as Workday
• You handle confidential information with discretion
• SHRM-CP preferred

Bachelor's degree or equivalent experience`,
    role: 'hr',
    level: 'senior',
    years: 5,
    must: ['employee-relations', 'privacy'],
    mentioned: ['change'],
    gaps: ['employment-law', 'hr-systems', 'certificates', 'degree'],
    not: ['go'],
  },
  recruiter: {
    text: `Technical Recruiter (contract, 6 months)

You'll run searches for engineers from first message to signed offer.

What you'll do
- Full-cycle recruiting for 8 to 12 open roles
- Source passive candidates and keep a healthy talent pipeline
- Coach hiring managers on structured interviews
- Report on time to hire and pass-through rates every week

You have
- 2+ years of recruiting experience, ideally in tech
- Used Greenhouse or another applicant tracking system
- Clear, kind communication with candidates

You don't need to code, but you can explain the difference between Java and JavaScript.`,
    role: 'hr',
    level: 'mid',
    years: 2,
    must: ['hiring'],
    mentioned: ['recruiting-funnel', 'coaching'],
    gaps: ['hr-systems'],
  },
  operations: {
    text: `Business Operations Manager – Northwind Bikes

Our repair orders doubled this year and our processes didn't keep up. Come and fix that.

Key responsibilities
* Map how a repair moves through our shops, find the bottlenecks and remove them
* Set service levels with our suppliers and track them
* Forecast demand and staffing for the summer peak
* Own the operations budget

Your profile
* 6+ years in operations, consulting or a similar role
* You're good with spreadsheets and comfortable with SQL
* Lean Six Sigma green belt is a plus
* You stay calm when a delivery goes missing`,
    role: 'operations',
    level: 'senior',
    years: 6,
    must: ['sql'],
    nice: ['process'],
    mentioned: ['service-levels', 'vendors', 'forecasting', 'finance'],
    gaps: ['spreadsheets', 'certificates'],
  },
  program: {
    text: `Job title: Technical Program Manager II
Location: Austin, TX

SUMMARY
You will bring four teams to one launch date and make sure that nobody is surprised.

BASIC QUALIFICATIONS
- 5+ years of technical program management experience
- Managed cross-team dependencies and risks on projects longer than six months
- Experience with Agile or Scrum, and with Jira
- Can discuss system design with senior engineers

PREFERRED QUALIFICATIONS
- PMP certification
- Worked with machine learning teams`,
    role: 'program',
    level: 'senior',
    years: 5,
    must: ['program-planning', 'risk', 'agile', 'system-design'],
    gaps: ['certificates', 'machine-learning'],
  },
  forward: {
    text: `Forward-Deployed Engineer

We build AI agents for insurance companies. You'll be embedded with customers and make our product work inside their systems.

You'll
- Turn a vague goal into a pilot with a clear result
- Integrate with customer systems through REST APIs and SSO
- Write evals before you ship a prompt
- Give demos to people who've seen too many demos

You might be a fit if you
- Have 3+ years of experience as a software engineer
- Know Python well and have shipped something with LLMs
- Like travel (about 30%)
- Have used Claude Code, Cursor or similar tools

Rust is a plus.`,
    role: 'customer',
    level: 'mid',
    years: 3,
    must: ['python', 'ai-apps', 'ai-tools'],
    mentioned: ['integrations', 'apis', 'security', 'demos', 'customer-discovery'],
    gaps: ['rust'],
  },
  marketing: {
    text: `Marketing Technologist

You'll own the tools between our website and our campaigns.

Responsibilities
- Run Google Tag Manager and GA4, and retire tags that nobody uses
- Set up A/B tests on landing pages with the growth team
- Keep consent and GDPR rules in order
- Improve technical SEO and Core Web Vitals with our developers

Qualifications
- 3+ years in marketing operations or web analytics
- HTML, CSS and enough JavaScript to debug a tag
- Experience with HubSpot, Marketo or Salesforce
- Headless CMS experience preferred`,
    role: 'marketing',
    level: 'mid',
    years: 3,
    must: ['web-analytics', 'css', 'javascript'],
    nice: ['cms'],
    mentioned: ['experiments', 'privacy', 'seo', 'web-performance'],
    gaps: ['crm'],
  },
  ios: {
    text: `iOS Engineer

You'll build our app in Swift and SwiftUI for nurses who have ten seconds to spare.

Requirements
- 4+ years of experience with Swift
- Experience with REST and offline storage
- We move at a swift pace, and we rest too`,
    role: 'backend',
    years: 4,
    level: 'mid',
    must: ['apis'],
    gaps: ['swift'],
  },
  shouted: {
    text: `JUNIOR WEB DEVELOPER WANTED
MUST HAVE: HTML, CSS, JAVASCRIPT, REACT, GO, REST
READY TO GO THE EXTRA MILE AND LEARN THE REST ON THE JOB
APPLY NOW, FULL-TIME POSITION, SALARY 60K. WE ARE A SMALL TEAM AND WE ARE GROWING FAST. ALL EXPERIENCE COUNTS, EVEN FROM A BOOTCAMP. YOU WILL WORK IN OUR OFFICE.`,
    role: 'frontend',
    level: 'junior',
    must: ['css', 'javascript', 'react', 'apis'],
    gaps: ['go'],
  },
}
for (const [name, ad] of Object.entries(ads)) {
  const got = readAd(ad.text)
  const by = Object.fromEntries([...got.skills, ...got.gaps].map((s) => [s.id, s]))
  const note =
    name +
    '\n' +
    JSON.stringify([...got.skills, ...got.gaps].map((s) => [s.id, s.level, s.words.join('/')]))
  assert.equal(got.kind, 'ok', note)
  assert.equal(got.role, ad.role, name + ' role: ' + got.role + ', ' + got.roleWhy)
  assert.equal(got.level, ad.level, name + ' level: ' + got.level + ', ' + got.levelWhy)
  if ('years' in ad) assert.equal(got.years, ad.years, name + ' years')
  for (const level of ['must', 'nice', 'mentioned'])
    for (const id of ad[level] || []) assert.equal(by[id]?.level, level, id + ' in ' + note)
  for (const id of ad.gaps || [])
    assert.ok(
      got.gaps.some((g) => g.id === id),
      id + ' missing in ' + note,
    )
  for (const id of ad.not || []) assert.ok(!by[id], id + ' is wrong in ' + note)
  // Every match shows words that are really in the ad.
  for (const s of [...got.skills, ...got.gaps]) {
    assert.ok(s.words.length, note)
    for (const w of s.words)
      assert.ok(ad.text.replace(/\s+/g, ' ').toLowerCase().includes(w.toLowerCase()), w)
  }
  if (process.argv.includes('--show'))
    console.log(note + '\n' + [got.role, got.level, got.years, got.levelWhy].join(' | ') + '\n')
}
// Words that only explain something else don’t become a must.
assert.equal(readAd(ads.recruiter.text).skills.find((s) => s.id === 'javascript').level, 'mentioned')

// Ads in the style of 2026 and 2027, with headings in their own words and the interview rounds named.
// Lists are ids separated by spaces. `plan` is the order in which the plan practices the rounds.
const recent = {
  frontend: {
    text: `Front-End Engineer II, Checkout
Copperleaf Market
Remote (US time zones) | Full-time | $138,000 – $165,000

Copperleaf is the ordering platform behind 3,000 independent grocery stores. Our checkout handles the Friday rush, so small things matter: a button that jumps, a label a screen reader skips, an extra 200 ms.

What you'll be doing
- Own the checkout and cart in our Next.js app, from the first sketch to the numbers a month later
- Pair with our designer Imani on empty states, errors and slow connections
- Keep Largest Contentful Paint and INP healthy on cheap phones
- Use AI coding agents where they help, and read every line before it ships

What we're looking for
- 3+ years building production web apps with React and TypeScript
- You can explain what the browser does between a click and a painted frame
- Comfort with REST or GraphQL APIs and with state that lives in more than one place
- You write tests that fail for the right reason (we use Vitest and Playwright)
- WCAG 2.2 is something you've worked with, not only heard of

Nice to have
- Experience with payments or subscriptions
- Some Node.js

How we interview
1. A 30 minute call with our recruiter
2. A 60 minute live coding round. You may use an AI assistant, and we'll talk about what you accept and reject
3. A front-end system design conversation
4. Two behavioral conversations with people you'd work with

Copperleaf is an equal opportunity employer.`,
    role: 'frontend',
    level: 'mid',
    years: 3,
    must: 'react typescript accessibility testing apis',
    nice: 'node',
    mentioned: 'nextjs web-performance ai-tools',
    gaps: 'graphql',
    no: 'cms system-design',
    rounds: 'recruiter coding assist design behavioral',
    plan: 'coding design behavioral role',
  },
  fullstack: {
    text: `Full Stack Software Engineer

About Lanternfish
We make scheduling software for physical therapy clinics. 28 people, profitable, five years old.

The job
You'll take features from a rough idea to production. Our app is TypeScript everywhere: React on the front, Node and Postgres on the back, deployed on AWS with Terraform. Most weeks you'll touch all of it.

You'll fit in well if you have
* 4 or more years of professional software development experience
* Solid knowledge of TypeScript, React and relational databases
* An eye for security. We store health data and follow HIPAA
* Shipped something you had to support yourself

Bonus points
* Redis, background jobs or webhooks
* You've mentored someone

Interview process: intro call, take-home exercise (max. 3 hours, paid), system design session, team conversation.

Pay: $150k-$180k plus equity. We don't sponsor visas at this time.`,
    role: 'backend',
    level: 'mid',
    years: 4,
    must: 'typescript react databases security',
    nice: 'jobs coaching',
    mentioned: 'node sql',
    gaps: 'cloud terraform streams clearance',
    no: 'system-design demos',
    rounds: 'recruiter takehome design behavioral',
    plan: 'design behavioral coding role',
  },
  backend: {
    text: `Sr. Backend Engineer - Ledger Platform (Java / Kotlin)
Location: Toronto, ON (hybrid, 2 days) 
Req ID: 20418

Join the group that keeps every balance correct at Pinegate Pay.

Responsibilities:
• Design, build and operate event-driven microservices handling 40k transactions per second
• Model data in PostgreSQL and DynamoDB, and defend those choices in design reviews
• Improve our on-call: better alerts, fewer pages, clear runbooks
• Mentor engineers through design docs and code review

Qualifications:
• 6+ years of backend development in Java, Kotlin or Go
• Expertise with Kafka and idempotent processing
• Hands-on experience with Kubernetes on GCP
• Strong grasp of concurrency, consistency and failure modes in distributed systems
• Bachelor's degree in Computer Science or equivalent practical experience

Preferred:
• Experience with payments, ledgers or reconciliation
• Datadog, OpenTelemetry

The interview loop has two algorithm rounds in CoderPad, one system design round and one leadership round.`,
    role: 'backend',
    level: 'senior',
    years: 6,
    must: 'system-design jobs',
    nice: 'reliability',
    mentioned: 'databases coaching git',
    gaps: 'java kotlin go streams containers cloud nosql degree',
    no: 'portfolio algorithms leadership',
    rounds: 'coding design behavioral',
    plan: 'coding design behavioral role',
  },
  python: {
    text: `Data Engineer (Python)

Thistle Energy forecasts demand for 90 small utilities. Our models are only as good as the data behind them, and that's where you come in.

In this role, you'll:
- Build and maintain pipelines with Python, Airflow and dbt that load meter readings every 15 minutes
- Write SQL that other people can read, and tests that catch bad data before a customer does
- Work with data scientists to bring notebooks into production
- Tune queries and costs in Snowflake

You bring:
- 3-5 years as a data engineer or software engineer working mostly in Python
- Advanced SQL, including window functions and incremental models
- Experience with pandas, pytest and Git
- Good habits around data quality, lineage and documentation

We'd love to see:
- Spark or Kafka
- Knowledge of the energy industry

Our process: a recruiter screen, a SQL and Python exercise on CodeSignal, a pipeline design interview, and a values interview.`,
    role: 'backend',
    level: 'mid',
    years: 3,
    must: 'python sql testing git data-quality',
    gaps: 'data-pipelines warehouse streams',
    no: 'forecasting system-design',
    rounds: 'recruiter coding sql design behavioral',
    plan: 'role coding design behavioral',
  },
  analytics: {
    text: `Senior Product Analyst
Brightwater Learning (Hybrid – Chicago)

Your mission: help our product squads make better bets.

What you will do
– Define success metrics with product managers before a feature ships
– Design and read A/B tests, and say so when a result is inconclusive
– Build self-serve dashboards in Looker, so fewer questions land on your desk
– Present findings to executives who have ten minutes

What you will need
– 5+ years in product analytics or data analytics
– Expert SQL; Python or R for deeper analysis
– Solid statistics: confidence intervals, power, common traps
– A history of changing a decision with data

Interview steps: SQL live exercise, case study presentation, stakeholder interview, hiring manager.

Compensation: $125,000 - $150,000 base + bonus.`,
    role: 'data',
    level: 'senior',
    years: 5,
    must: 'sql python experiments data-analysis',
    mentioned: 'metrics stakeholders demos',
    gaps: 'bi-tools',
    no: 'hiring',
    rounds: 'sql portfolio case behavioral',
    plan: 'role behavioral',
  },
  product: {
    text: `Product Designer (Mobile)

Who we are
Juniper Loop helps families split the work at home. Two million people open our app every week, on iOS and Android.

What you'll own
• The whole flow, from messy research to polished UI
• Prototypes in Figma, and in code when Figma isn't enough
• Weekly usability tests with parents and caregivers
• Critique: you give it kindly and take it well

What we hope you have
• 4+ years designing consumer products
• A portfolio that shows how you think, with the dead ends left in
• Strong interaction design and typography
• You've worked inside a design system and know when to bend it
• Comfortable using AI prototyping tools, and honest about their limits

The process
Portfolio review → app critique → whiteboard exercise → meet the team`,
    role: 'ux',
    level: 'mid',
    years: 4,
    must: 'portfolio motion design-systems ai-tools',
    mentioned: 'prototyping ux-research',
    gaps: 'design-tools',
    no: 'swift kotlin',
    rounds: 'portfolio case behavioral',
    plan: 'role behavioral',
  },
  systems: {
    text: `Staff Design Systems Engineer
Kestrel Health | Remote, Canada & US

Kestrel's design system, Perch, serves 14 product teams. You'll be its technical lead.

Key Responsibilities
- Set the direction for tokens, component APIs and versioning
- Build accessible components in React and Web Components with TypeScript
- Run office hours, write the docs and help teams migrate
- Keep Figma libraries and code in step together with design

Minimum Qualifications
- 8+ years in front-end development, 3+ on a shared component library
- Deep understanding of ARIA patterns, keyboard behavior and CSS architecture
- Storybook, visual regression testing and semantic versioning
- Proven ability to influence without authority

Preferred Qualifications
- Healthcare experience
- Experience with multi-brand theming`,
    role: 'frontend',
    level: 'lead',
    years: 8,
    must: 'design-systems accessibility css stakeholders testing',
    mentioned: 'react typescript apis',
    gaps: 'design-tools',
    plan: 'coding behavioral design role',
  },
  hr: {
    text: `People Partner / HRBP – Engineering & Product
Marrow & Pike, Boston MA

You'll be the first person our engineering leaders call: about a new org chart, a tense team, or a manager who's out of their depth.

What you'll do
• Coach managers on feedback, performance conversations and growth
• Lead compensation reviews and calibration twice a year
• Look into complaints fairly and document what you find
• Use engagement survey data and attrition numbers to spot trouble early
• Support reorganizations, from the first draft to the last hard conversation

What you'll need
• 6+ years of HR experience, at least 3 as an HR business partner to a technology group
• Sound knowledge of Massachusetts and federal employment law
• Experience in Workday
• Judgment, warmth and discretion

SPHR or SHRM-SCP a plus. You'll interview with a recruiter, two engineering directors and the CPO. One round is a role play.`,
    role: 'hr',
    level: 'senior',
    years: 6,
    must: 'employee-relations privacy',
    mentioned: 'coaching people-management people-programs people-data change',
    gaps: 'employment-law hr-systems certificates',
    rounds: 'recruiter behavioral case',
    plan: 'behavioral role',
  },
  recruiter: {
    text: `Senior GTM Recruiter
Fernwheel (Series B, 180 people)

We need a full-cycle recruiter to hire account executives and sales engineers across North America.

What the work looks like
- Run intake meetings and push back on wish lists
- Build pipeline yourself: 60% of our hires come from outbound sourcing
- Own the offer stage, from pre-close to signature
- Bring weekly funnel data to sales leadership and explain it plainly
- Keep scorecards honest and debriefs short

You have
- 5+ years of recruiting, in-house or at an agency
- Hired for quota-carrying roles
- Worked in Ashby, Greenhouse or Lever, plus LinkedIn Recruiter
- Used AI sourcing tools with care about bias and local rules

Compensation: OTE $140-160k.`,
    role: 'hr',
    level: 'senior',
    years: 5,
    must: 'hiring recruiting-funnel ai-tools',
    gaps: 'hr-systems',
    no: 'ci-cd web-analytics stakeholders metrics',
    plan: 'behavioral role',
  },
  operations: {
    text: `Operations Manager, Last-Mile Delivery
Shift: Tue-Sat, on site in Reno, NV

About the job
You run the building between 5 a.m. and 2 p.m. 60 people, 11,000 parcels, one clock.

Duties
* Lead shift huddles, set staffing and rebalance work through the day
* Track throughput, on-time delivery and safety incidents, and act on them the same day
* Find the root cause of repeat problems and fix the process, not the person
* Manage relationships with three carriers and a temp agency
* Own the site's labor budget

Requirements
* 3 years leading teams in a warehouse, logistics or manufacturing setting
* Comfortable with Excel (lookups, pivot tables) and a WMS
* Lean or Six Sigma training preferred
* Able to stand for long periods and lift up to 50 lbs
* High school diploma or GED

Benefits
* Medical, dental and vision from day one, 401(k) with match`,
    role: 'operations',
    level: 'mid',
    years: 3,
    must: 'people-management forecasting',
    nice: 'process',
    mentioned: 'service-levels vendors finance incidents',
    gaps: 'spreadsheets erp safety',
    no: 'debugging privacy',
    plan: 'behavioral role',
  },
  program: {
    text: `Senior Program Manager, Product Launches

The team
Our Portfolio Office sits between hardware, firmware, app and support at Osier Home, maker of smart heating controls.

What you will be responsible for
- One integrated plan across four teams and two contract manufacturers
- A weekly status that leaders can read in a minute
- Risks: finding them early, giving each an owner, escalating without drama
- Launch readiness reviews and go/no-go decisions
- Better habits: lighter meetings, clearer decisions

Your background
- 7+ years managing complex, cross-functional programs
- You've shipped physical products or regulated software
- Fluent in Jira, Smartsheet and spreadsheets
- PMP or PgMP desirable
- Excellent written and verbal communication`,
    role: 'program',
    level: 'senior',
    years: 7,
    must: 'program-planning stakeholders agile writing',
    mentioned: 'risk',
    gaps: 'spreadsheets certificates',
    no: 'portfolio attribution',
    plan: 'behavioral role',
  },
  manager: {
    text: `Engineering Manager – Growth & Identity
Tamarind (San Francisco, 3 days in the office)

You'll manage two teams, 11 engineers in total, who own sign-up, login and billing.

You will
• Hire, coach and retain a diverse group of engineers
• Turn company OKRs into quarterly roadmaps with product and design
• Stay close enough to the code to ask good questions in design reviews
• Run a calm on-call rotation and blameless post-incident reviews
• Handle under-performance early and fairly

You have
• 4+ years managing software engineers, including a manager or tech lead
• 5+ years of hands-on engineering, ideally with Python, React and AWS
• Led teams through a reorg or a big migration
• Changed how a team works with AI tools, and measured whether it helped

Interviews: people management, system design, project retrospective, cross-functional partner, and a coding round that's lighter than for engineers.`,
    role: 'manager',
    level: '',
    years: 5,
    must: 'people-management change ai-tools',
    nice: 'python react',
    mentioned: 'hiring goals prioritization reliability incidents',
    gaps: 'cloud',
    no: 'portfolio',
    rounds: 'coding design portfolio case behavioral',
    plan: 'role design behavioral coding',
  },
  legal: {
    text: `JOB ANNOUNCEMENT NO. 27-0091

POSITION TITLE: BUSINESS SYSTEMS ANALYST III          GRADE: 11
AGENCY: Department of Public Works, County of Alder Falls
CLOSING DATE: February 26, 2027       APPOINTMENT: Permanent, exempt

NOTICE TO APPLICANTS: This position is subject to the collective bargaining agreement between the County and Local 512. Applicants must be authorized to work in the United States. The County participates in E-Verify. Selected candidates must pass a criminal history check and a drug screen in accordance with County Code 4.12.080 and applicable federal and state law.

GENERAL DESCRIPTION OF DUTIES | Under general supervision, the incumbent gathers and documents business requirements, maps current and future processes, writes user stories and acceptance criteria, coordinates user acceptance testing, and prepares reports for division management using SQL and Power BI. Performs related duties as assigned.

KNOWLEDGE, SKILLS AND ABILITIES | Knowledge of: requirements elicitation techniques; relational databases; principles of project management. Ability to: communicate clearly orally and in writing; facilitate workshops with staff at all levels; analyze data and draw sound conclusions.

MINIMUM QUALIFICATIONS | A bachelor's degree in business administration, information systems or a related field AND four (4) years of progressively responsible experience as a business analyst; OR an equivalent combination of education and experience.

SELECTION PROCESS | Application review, written exercise (90 minutes), structured panel interview.

EQUAL EMPLOYMENT OPPORTUNITY: The County does not discriminate on the basis of race, color, religion, sex, sexual orientation, gender identity, national origin, age, disability, genetic information, marital status, veteran status or any other status protected by law. The County complies with the Americans with Disabilities Act (ADA), the Family and Medical Leave Act (FMLA) and the Age Discrimination in Employment Act. Reasonable accommodation requests must be made in writing to Human Resources at least five business days before the examination. Your privacy: information you submit is handled under the California Consumer Privacy Act (CCPA) where applicable. False statements may lead to disqualification or dismissal. We maintain a drug-free workplace and a secure web portal with encryption and single sign-on.`,
    role: 'data',
    level: 'mid',
    years: 4,
    must: 'databases customer-discovery data-analysis program-planning',
    mentioned: 'sql agile process',
    gaps: 'bi-tools degree clearance',
    no: 'privacy security',
    rounds: 'takehome behavioral',
    plan: 'behavioral role',
  },
}
for (const [name, ad] of Object.entries(recent)) {
  const got = readAd(ad.text)
  const by = Object.fromEntries([...got.skills, ...got.gaps].map((x) => [x.id, x]))
  const ids = (key) => (ad[key] || '').split(' ').filter(Boolean)
  const note = name + '\n' + JSON.stringify(Object.values(by).map((x) => [x.id, x.level, ...x.words]))
  assert.deepEqual([got.kind, got.role, got.level, got.years], ['ok', ad.role, ad.level, ad.years], note)
  for (const level of ['must', 'nice', 'mentioned'])
    for (const id of ids(level)) assert.equal(by[id]?.level, level, id + ' in ' + note)
  for (const id of ids('gaps'))
    assert.ok(
      got.gaps.some((g) => g.id === id),
      id + ' missing in ' + note,
    )
  for (const id of ids('no')) assert.ok(!by[id], id + ' is wrong in ' + note)
  assert.deepEqual(got.rounds.map((r) => r.id).sort(), ids('rounds').sort(), name + ' rounds')
  for (const r of got.rounds) assert.ok(ad.text.includes(r.word) && ad.text.includes(r.line), r.word)
  const plan = { role: got.role, ad: ad.text, skills: got.skills.map((x) => x.id) }
  assert.deepEqual(engine.roundsFor(plan).rounds, ids('plan'), name + ' plan')
}
// An ad that says nothing leads to no guesses.
{
  const got = readAd(`Founding Something at a stealth startup 🚀

We're three people with a big idea, a little funding and a lot of coffee. We're looking for someone who can wear many hats: talk to users in the morning, ship in the afternoon, and fix the invoice printer at night.

You're curious, fast and kind. You don't need a job description. Titles are made up anyway.

Remote ok. Equity for sure. Salary we'll figure out. Send us something you made.`)
  assert.deepEqual([got.kind, got.role, got.level, got.rounds, got.gaps], ['short', '', '', [], []])
}
// The learner’s own choice of rounds beats the ad and the role.
{
  const plan = { role: 'frontend', ad: recent.frontend.text, skills: ['react'] }
  const rounds = (...own) => engine.roundsFor({ ...plan, skills: [...plan.skills, ...own] })
  assert.equal(rounds().assist, true)
  assert.deepEqual(rounds('no-round-design').rounds, ['coding', 'behavioral', 'role'])
  assert.equal(rounds('no-round-coding').coding, null)
  assert.equal(engine.roundsFor({ role: 'hr', skills: [] }).coding, null)
  assert.equal(engine.roundsFor({ role: 'hr', skills: ['round-coding'] }).coding.level, 1)
  assert.equal(engine.roundsFor({ role: 'frontend', skills: ['no-round-coding'] }).assist, false)
  const none = engine.allRounds.map((k) => 'no-round-' + k)
  assert.deepEqual(rounds(...none).rounds, [])
}

// Texts that say little or nothing.
assert.equal(readAd('').kind, 'empty')
assert.equal(readAd('   \n ').kind, 'empty')
assert.equal(readAd(null).kind, 'empty')
const tiny = readAd('Office Manager. Full-time. Apply by email.')
assert.equal(tiny.kind, 'short')
assert.equal(tiny.role, 'operations')
const recipe = readAd(
  `Slow Tomato Sauce. Chop two onions and go easy on the salt. Let the sauce reduce for an hour, then rest it for ten minutes. React quickly if it starts to stick, and give it a swift stir. Serve with pasta, a little basil and C batteries for the radio. My family has made this for 30 years.`,
)
assert.equal(recipe.kind, 'other')
assert.deepEqual([recipe.skills, recipe.gaps, recipe.role], [[], [], ''])

// Small words with two meanings.
const inside = (line) => {
  const r = readAd(
    'Software Engineer\nRequirements\n- Experience with a team, a role and skills you will grow\n- ' + line,
  )
  return [...r.skills, ...r.gaps].map((s) => s.id)
}
const has = (line, ...ids) =>
  ids.forEach((id) => assert.ok(inside(line).includes(id), id + ' not in “' + line + '”: ' + inside(line)))
const hasNot = (line, ...ids) =>
  ids.forEach((id) => assert.ok(!inside(line).includes(id), id + ' wrongly in “' + line + '”'))
has('Languages: Go, Rust', 'go', 'rust')
has('Experience with Go', 'go')
has('Services written in Go.', 'go')
has('python, go or java', 'go', 'java', 'python')
has('Golang', 'go')
has('Go', 'go')
has('Go developer with taste', 'go')
hasNot('Go above and beyond for customers', 'go')
hasNot('Go home on time', 'go')
hasNot('You take products from idea to go-to-market', 'go')
hasNot('Ready to go live every week', 'go')
has('R, SQL and Python', 'r-lang')
has('Python/R', 'r-lang')
has('Proficiency in R', 'r-lang')
hasNot('Work with our R&D group', 'r-lang')
hasNot('Vitamin C and Series C funding', 'cpp', 'r-lang')
has('C# and .NET Core', 'csharp')
hasNot('C# and .NET Core', 'cpp')
has('C++ or C', 'cpp')
hasNot('C++ or C', 'csharp')
has('React Native', 'react-native')
hasNot('React Native', 'react')
has('React and React Native', 'react', 'react-native')
hasNot('You react to feedback well', 'react')
has('NoSQL stores such as MongoDB', 'nosql')
hasNot('NoSQL stores such as MongoDB', 'sql')
has('MySQL', 'sql', 'databases')
has('JavaScript', 'javascript')
hasNot('JavaScript', 'java')
has('Java', 'java')
hasNot('Java', 'javascript')
has('REST and GraphQL', 'apis', 'graphql')
has('graphql/rest', 'apis')
hasNot('You help the rest of the company', 'apis')
hasNot('Rest and recharge every summer', 'apis')
has('RESTful APIs', 'apis')
has('Swift or Kotlin', 'swift', 'kotlin')
hasNot('A swift answer matters', 'swift')
hasNot('Swift communication with partners', 'swift')
has('Excel and PowerPoint', 'spreadsheets')
hasNot('You excel at writing', 'spreadsheets')
hasNot('Excel in a small team', 'spreadsheets')
hasNot('An excellent, scalable attitude', 'spreadsheets', 'scala')
has('Spring Boot', 'java')
hasNot('You can start in Spring 2027', 'java')
hasNot('No React experience needed', 'react')
hasNot('We don’t use Kubernetes', 'containers')
has('Not only React but also Vue', 'react', 'other-frameworks')
has('Node/Express', 'node')
has('Languages: Go, R', 'go', 'r-lang')
hasNot('Express interest by Friday', 'node')
const optional = readAd(
  'Web Developer\nRequirements\n- Experience with your team and role\n- TypeScript is not required, but a plus',
)
assert.equal(optional.skills.find((s) => s.id === 'typescript').level, 'nice')
assert.equal(
  readAd(
    'Data Analyst\nYou will work with senior stakeholders. Requirements: experience, skills, team spirit.',
  ).level,
  '',
)
assert.equal(
  readAd(
    'Product Designer\nWe have built software for 20 years. The role needs experience, skills and a team player.',
  ).years,
  0,
)
// Long, strange and hostile text finishes fast.
for (const text of [
  'a'.repeat(12000),
  'Go, '.repeat(3000),
  '('.repeat(9000),
  'React '.repeat(2000),
  '\u0000\ufffd🎉 job role team'.repeat(300),
]) {
  const took = fastest(() => readAd(text + ' '))
  assert.ok(took < 1500, text.slice(0, 20) + ' took ' + took)
}

// The word lists point at real things.
const late = ['scale', 'pyprep']
for (const s of data.skills) {
  assert.match(s.id, /^[a-z0-9-]{1,60}$/)
  for (const id of s.lessons) assert.ok(lessonById[id], s.id + ' names ' + id)
  for (const m of s.modules) assert.ok(byUnit[m] || late.includes(m), s.id + ' names ' + m)
}
for (const g of data.gaps) {
  assert.ok(!engine.skillById[g.id], g.id)
  assert.ok(!g.near || engine.skillById[g.near], g.id)
  assert.match(g.advice, /\.$/)
}
for (const id of [...data.everyone, ...data.coders]) assert.ok(lessonById[id], id)
for (const r of roles)
  assert.ok(data.roleRounds[r.id] && data.hints[r.id] && data.titles.some((t) => t.role === r.id), r.id)

// ---- The plan
const HOUR = 3600000
const names = [
  'lookup',
  'pointers',
  'window',
  'stack',
  'search',
  'linked',
  'trees',
  'graphs',
  'heaps',
  'intervals',
  'backtrack',
  'dynamic',
  'grids',
  'design',
]
const problems = names.flatMap((pattern) =>
  [1, 1, 2, 2, 2, 3].map((level, i) => ({
    id: `${pattern}-${i}`,
    title: `${pattern} ${i}`,
    pattern,
    level,
    minutes: [0, 12, 22, 35][level],
  })),
)
const opts = { problems }
const blank = () => ({
  records: Object.fromEntries(lessons.map((l) => [l.id, {}])),
  extras: Object.fromEntries(
    ['quick', 'problems', 'room', 'assist', 'stories', 'plan'].map((n) => [n, clean(n, {})]),
  ),
})
const make = (patch) => clean('plan', { role: 'frontend', minutes: 30, started: '2027-01-04', ...patch })
const build = (plan, state, day) => buildPlan(plan, state, day, opts)
const budgetOk = (d, minutes) => d.minutes <= minutes + 2 || d.items.some((x) => x.kind === 'mock')

// Other time zones only need one role.
for (const role of process.env.PLAN_ZONE ? roles.slice(0, 1) : roles)
  for (const minutes of [15, 30, 60, 90])
    for (const [date, today] of [
      ['2027-01-05', '2027-01-04'],
      ['2027-01-06', '2027-01-04'],
      ['2027-01-09', '2027-01-04'],
      ['2027-01-25', '2027-01-04'],
      ['2027-07-03', '2027-01-04'],
      ['', '2027-01-04'],
    ]) {
      const plan = make({ role: role.id, minutes, date })
      const p = build(plan, blank(), today)
      const label = [role.id, minutes, date].join(' ')
      assert.equal(p.days.length, date ? dayNumber(date) - dayNumber(today) : 28, label)
      const once = new Set()
      p.days.forEach((d, i) => {
        assert.equal(d.date, isoDay(dayNumber(today) + i))
        assert.ok(d.items.length, label + ' has an empty day ' + d.date)
        assert.ok(budgetOk(d, minutes), label + ' day ' + d.date + ' has ' + d.minutes + ' min')
        assert.equal(
          new Set(d.items.map((x) => x.id)).size,
          d.items.length,
          label + ' repeats on ' + d.date,
        )
        for (const x of d.items) {
          assert.ok(
            x.minutes > 0 && x.title && !/undefined|NaN/.test(x.title + x.note + x.href),
            label + JSON.stringify(x),
          )
          if (['lesson', 'problem', 'story'].includes(x.kind) && !/^Finish/.test(x.title)) {
            assert.ok(!once.has(x.id), label + ' plans twice: ' + x.id)
            once.add(x.id)
          }
          if (x.kind === 'mock')
            assert.ok(!(date && i === p.days.length - 1), label + ' ends with a mock round')
        }
      })
      if (date) {
        const end = p.days.at(-1)
        assert.equal(end.kind, 'calm')
        assert.ok(end.minutes <= Math.min(30, minutes), label + ' last day ' + end.minutes)
        assert.ok(end.items.every((x) => ['own', 'check', 'tell', 'story'].includes(x.kind)))
      }
      if (p.days.length >= 14)
        for (let w = 0; w + 7 <= p.days.length - 7; w += 7)
          assert.equal(
            p.days.slice(w, w + 7).filter((d) => d.kind === 'light').length,
            1,
            label + ' week ' + w,
          )
      // Nothing disappears: a core lesson is planned, or it is named as left out.
      const core = engine.studyList(plan).filter((l) => l.group === 1)
      for (const l of core)
        assert.ok(once.has('lesson-' + l.id) !== p.left.core.includes(l.id), label + ' lost ' + l.id)
      assert.deepEqual(build(plan, blank(), today), p, label + ' differs')
    }

// More rounds near the date.
{
  const p = build(make({ date: '2027-04-04', minutes: 60 }), blank(), '2027-01-04')
  const count = (list) => list.filter((d) => d.kind === 'mock').length
  assert.ok(count(p.days.slice(-14)) > count(p.days.slice(0, 14)) + 1)
  const kinds = new Set(p.days.flatMap((d) => d.items.filter((x) => x.kind === 'mock').map((x) => x.round)))
  assert.deepEqual([...kinds].sort(), ['assist', 'behavioral', 'coding', 'design', 'role'])
  assert.ok(p.days.flatMap((d) => d.items).some((x) => x.kind === 'test'))
  // A pattern’s lesson comes before its first problem.
  const order = p.days.flatMap((d) => d.items.map((x) => x.id))
  assert.ok(order.indexOf('lesson-code-pairs') < order.indexOf('problem-lookup-0'))
  assert.equal(p.left.core.length, 0)
}
// A tight plan says what it leaves out, and more minutes help.
{
  const plan = make({ date: '2027-01-09', minutes: 15 })
  const p = build(plan, blank(), '2027-01-04')
  assert.ok(p.left.core.length > 5)
  assert.ok(build({ ...plan, minutes: 90 }, blank(), '2027-01-04').left.core.length < p.left.core.length)
  const month = make({ date: '2027-01-25', minutes: 15 })
  const enough = engine.enoughMinutes(month, blank(), '2027-01-04', opts)
  if (enough) assert.equal(build({ ...month, minutes: enough }, blank(), '2027-01-04').left.core.length, 0)
}
// The ad changes the plan, and a skill that was removed leaves it.
{
  const ad = ads.product.text
  const ids = readAd(ad).skills.map((s) => s.id)
  const withAd = make({ role: 'product', ad, skills: ids })
  const core = (plan) =>
    engine
      .studyList(plan)
      .filter((l) => l.group === 1)
      .map((l) => l.id)
  assert.ok(core(withAd).includes('sql-filter'))
  assert.ok(!core({ ...withAd, skills: ids.filter((x) => x !== 'sql') }).includes('sql-filter'))
  assert.ok(core({ ...withAd, skills: [...ids, 'react'] }).includes('react-props'))
  assert.equal(engine.roundsFor(withAd).coding, null)
  assert.ok(engine.roundsFor({ ...withAd, skills: [...ids, 'algorithms'] }).coding)
}

// Someone does part of the plan, misses days and comes back. Time runs from day to day.
function act(state, item, at) {
  const { extras, records } = state
  if (item.kind === 'lesson' && !/^Start/.test(item.title))
    records[item.lesson] = { passed: at, events: [{ type: 'check', ok: true, feedback: '', at }] }
  else if (item.kind === 'lesson')
    records[item.lesson] = { events: [{ type: 'check', ok: false, feedback: '', at }] }
  if (item.kind === 'problem' && !/^Start/.test(item.title))
    extras.problems.solved[item.problem] = { at, lang: 'js', hints: 0, again: 0 }
  if (item.kind === 'problem' && /^Start/.test(item.title))
    extras.problems.drafts[item.problem + ':js'] = { code: 'x', at }
  if (item.kind === 'story')
    extras.stories.items.push({
      id: 's' + at,
      situation: 'A',
      action: 'I did it',
      result: 'It worked',
      at,
      tags: [],
    })
  if (item.kind === 'tell')
    extras.stories.runs.push({ at, question: '', story: '', seconds: 90, marks: [] })
  if (item.kind === 'mock' && item.round === 'assist') extras.assist.done['a' + at] = { at, score: 70 }
  else if (item.kind === 'mock')
    extras.room.runs.push({
      at,
      kind: item.round === 'behavioral' ? 'role' : item.round,
      topic: item.href.split('/')[1],
      scores: { clarity: 3 },
      minutes: 20,
    })
  if (item.kind === 'test')
    extras.quick.runs.push({ at, kind: 'test', unit: item.unit, right: 5, total: 6 })
  if (item.kind === 'check') extras.quick.runs.push({ at, kind: 'check', unit: '', right: 5, total: 5 })
}
for (const [minutes, skip] of [
  [30, () => false],
  [15, () => false],
  [60, (n) => n % 3 === 0],
]) {
  const plan = make({ date: '2027-03-22', minutes })
  const state = blank()
  let mocks = 0
  let stuck = 0
  for (let n = dayNumber(plan.started); n < dayNumber(plan.date); n++) {
    const today = isoDay(n)
    const p = build(plan, state, today)
    assert.equal(p.days[0].date, today)
    if (skip(n)) continue
    let at = startOf(today) + 9 * HOUR
    for (const x of p.days[0].items) {
      assert.equal(x.done, false, today + ' ' + x.id)
      if (x.manual) plan.done.push(x.manual)
      act(state, x, (at += 60000))
      if (x.kind === 'mock') mocks++
    }
    const after = build(plan, state, today)
    // Today’s list keeps its items while they get done.
    assert.deepEqual(
      after.days[0].items.map((x) => x.id),
      p.days[0].items.map((x) => x.id),
    )
    const open = after.days[0].items.filter((x) => !x.done)
    for (const x of open) assert.match(x.title, /^Start/, today + ' ' + x.title)
    stuck = open.length ? stuck + 1 : 0
    assert.ok(stuck < 3, 'the same long item stays open')
  }
  const p = build(plan, state, isoDay(dayNumber(plan.date) - 1))
  if (minutes > 15) assert.equal(p.core.done, p.core.total)
  assert.ok(mocks >= 10, 'only ' + mocks + ' rounds')
  const scores = readiness(plan, state, isoDay(dayNumber(plan.date) - 1), opts)
  for (const r of scores) assert.ok(r.score >= 40 && r.score <= 100, JSON.stringify(r))
}
// Readiness starts at zero and names what it counts.
for (const role of roles)
  for (const r of readiness(make({ role: role.id }), blank(), '2027-01-04', opts)) {
    assert.equal(r.score, 0)
    assert.ok(r.parts.length > 1 && r.next[0] && r.next[1].startsWith('#'))
  }

// Interview today, in the past, and saved data that makes no sense.
assert.equal(build(make({ date: '2027-01-04' }), blank(), '2027-01-04').mode, 'today')
assert.equal(build(make({ date: '2027-01-03' }), blank(), '2027-01-04').mode, 'past')
assert.equal(build(make({ date: '2027-02-31' }), blank(), '2027-01-04').mode, 'rolling')
assert.equal(build(make({ date: '2031-01-01' }), blank(), '2027-01-04').days.length, 365)
assert.equal(buildPlan(clean('plan', {}), blank(), '2027-01-04'), null)
assert.equal(buildPlan(make({ role: 'wizard' }), blank(), '2027-01-04'), null)
assert.ok(build(make({ skills: ['nope', 'react'] }), blank(), '2027-01-04').days.length)
assert.ok(buildPlan(make({}), { records: {}, extras: {} }, '2027-01-04').days.length)
assert.equal(engine.validDay('2028-02-29'), true)
assert.equal(engine.validDay('2027-02-29'), false)

// The whole plan is made quickly enough to do it on every visit.
{
  const plan = make({ date: '2027-07-03', role: 'backend', minutes: 90 })
  const took = fastest(() => build(plan, blank(), '2027-01-04'))
  assert.ok(took < 400, 'slow: ' + took)
}

// ---- Calendar file
const unfold = (ics) => ics.replace(/\r\n /g, '')
// Read a file the way RFC 5545 describes it, and refuse everything else.
function strict(ics) {
  assert.ok(ics.endsWith('\r\n') && !/\r(?!\n)|(?<!\r)\n/.test(ics), 'line ends')
  const raw = ics.split('\r\n').slice(0, -1)
  for (const l of raw) assert.ok(l && Buffer.byteLength(l) <= 75 && Buffer.from(l).toString() === l, l)
  const rows = unfold(ics).split('\r\n').slice(0, -1)
  const events = []
  let open = null
  const head = {}
  for (const row of rows) {
    const [, name, param, value] = /^([A-Z-]+)((?:;[A-Z]+=[A-Z]+)*):(.*)$/u.exec(row) || assert.fail(row)
    assert.ok(!/[\u0000-\u0008\u000a-\u001f\u007f]/.test(value), 'control character in ' + row)
    if (name === 'BEGIN' && value === 'VEVENT') open = {}
    else if (name === 'END' && value === 'VEVENT') {
      events.push(open)
      open = null
    } else if (name !== 'BEGIN' && name !== 'END') {
      const target = open || head
      assert.ok(!(name in target), name + ' twice')
      target[name] = value
      if (open) target[name + 'param'] = param
    }
  }
  assert.deepEqual([rows[0], rows.at(-1), open], ['BEGIN:VCALENDAR', 'END:VCALENDAR', null])
  assert.ok(head.VERSION === '2.0' && head.PRODID)
  assert.equal(new Set(events.map((e) => e.UID)).size, events.length)
  for (const e of events) {
    assert.match(e.DTSTAMP, /^\d{8}T\d{6}Z$/)
    assert.match(e.SEQUENCE, /^\d{1,9}$/)
    assert.ok(e.UID && e.SUMMARY)
    const day = e.DTSTARTparam === ';VALUE=DATE'
    assert.equal(e.DTENDparam, e.DTSTARTparam)
    for (const v of [e.DTSTART, e.DTEND]) assert.match(v, day ? /^\d{8}$/ : /^\d{8}T\d{6}Z$/)
    assert.ok(e.DTEND > e.DTSTART)
    for (const t of [e.SUMMARY, e.DESCRIPTION])
      assert.ok(!/(?<!\\)(?:\\\\)*[,;]|\\(?![\\;,nN])/.test(t.replace(/\\[\\;,nN]/g, '')), t)
  }
  return events
}
{
  // Clock changes, the end of a year and a leap day, with and without a time, and an awful company name.
  const company = 'A\\B; C, “Größe” \r\n\t\u0007👩🏽‍💻 ' + '日本語'.repeat(40)
  for (const [from, to] of [
    ['2026-12-28', '2027-01-05'],
    ['2027-03-10', '2027-03-31'],
    ['2027-10-29', '2027-11-09'],
    ['2028-02-26', '2028-03-02'],
  ])
    for (const time of ['', '00:00', '02:30', '23:45']) {
      const p = build(make({ date: to, started: from }), blank(), from)
      const events = strict(calendar(p, { company, time }))
      assert.equal(events.length, dayNumber(to) - dayNumber(from) + 1)
      assert.ok(!('METHOD' in events[0]))
    }
  // The interview is in the short file too, and it keeps its name when the date moves.
  const interview = (date) =>
    strict(calendar(build(make({ date }), blank(), '2027-01-04'), { days: 14 })).find(
      (e) => e.SUMMARY.startsWith('Interview:') || e.SUMMARY === 'Interview',
    )
  assert.equal(interview('2027-02-20').DTSTART, '20270220')
  assert.equal(interview('2027-02-20').UID, interview('2027-03-01').UID)
}
// Every link in a plan leads to something that exists, and long plans use every part of the app.
{
  const { problemById } = require('../course/bank/index.js')
  const works = (href) => {
    const [page, a, b] = href.slice(1).split('/')
    if (page === 'learn') return !!lessonById[a]
    if (page === 'problems') return !a || !!problemById[a]
    if (page === 'quick') return !a || a === 'check' || (a === 'test' && !!byUnit[b])
    if (page === 'room') return a === 'coding' ? /^[123]$/.test(b) : lessonById[a]?.mode === 'round'
    return ['stories', 'assist'].includes(href.slice(1))
  }
  const all = Object.fromEntries(
    Object.values({ ...ads, ...recent }).map((ad) => [ad.text, readAd(ad.text)]),
  )
  for (const [ad, r] of Object.entries(process.env.PLAN_ZONE ? {} : all)) {
    const plan = make({
      role: r.role,
      ad,
      skills: r.skills.map((x) => x.id),
      date: '2027-04-04',
      minutes: 60,
    })
    const p = buildPlan(plan, blank(), '2027-01-04')
    const items = p.days.flatMap((d) => d.items)
    for (const x of items) assert.ok(x.href ? works(x.href) : x.manual, x.id + ' ' + x.href)
    for (const x of readiness(plan, blank(), '2027-01-04')) assert.ok(works(x.next[1]), x.next[1])
    const pages = new Set(items.map((x) => x.href.slice(1).split('/')[0]))
    for (const page of ['learn', 'quick', 'room', 'stories']) assert.ok(pages.has(page), page)
    assert.equal(pages.has('problems') && pages.has('assist'), p.coding, r.role)
    const units = new Set(items.filter((x) => x.lesson).map((x) => lessonById[x.lesson].unit))
    if (r.skills.some((x) => x.id === 'python')) assert.ok(units.has('pyprep'))
    if (r.role === 'backend')
      assert.ok(units.has('scale') && items.some((x) => /^#room\/scale-/.test(x.href)))
    for (const x of r.rounds)
      for (const id of engine.roundById[x.id].lessons)
        assert.ok(
          items.some((y) => y.lesson === id),
          id + ' for ' + x.id,
        )
  }
}
{
  const p = build(make({ date: '2027-03-20', minutes: 30 }), blank(), '2027-03-08')
  const now = Date.UTC(2027, 2, 8, 15)
  const ics = calendar(p, { company: 'Hart, Lund; “Söhne” 🎈', now })
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n') && ics.endsWith('END:VCALENDAR\r\n'))
  assert.ok(!/[^\r]\n/.test(ics))
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line)
  assert.ok(!ics.includes('\ufffd'))
  const text = unfold(ics)
  assert.equal(text.match(/BEGIN:VEVENT/g).length, 13)
  assert.equal(text.match(/END:VEVENT/g).length, 13)
  const ids = text.match(/^UID:.*$/gm)
  assert.equal(new Set(ids).size, 13)
  assert.ok(text.includes('SUMMARY:Interview: Hart\\, Lund\\; “Söhne” 🎈'))
  assert.ok(text.includes('DTSTART;VALUE=DATE:20270320\r\nDTEND;VALUE=DATE:20270321'))
  assert.equal(calendar(p, { now }), calendar(p, { now }))
  const timed = unfold(calendar(p, { time: '18:30', now }))
  const starts = [...timed.matchAll(/^DTSTART:(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)00Z$/gm)]
  assert.equal(starts.length, 12)
  // 18:30 stays 18:30 on both sides of a clock change.
  for (const [, y, m, d, h, min] of starts) {
    const local = new Date(Date.UTC(+y, m - 1, +d, +h, +min))
    assert.deepEqual([local.getHours(), local.getMinutes()], [18, 30])
  }
  assert.equal(unfold(calendar(p, { time: '99:99', now })).includes('T'.repeat(1) + '990000'), false)
}
// Days are the same in places that change their clocks on different dates, some of them at midnight.
if (!process.env.PLAN_ZONE) {
  for (const TZ of [
    'America/New_York',
    'America/Santiago',
    'Pacific/Apia',
    'Asia/Kolkata',
    'Europe/Berlin',
    'UTC',
  ])
    execFileSync(process.execPath, [__filename], {
      env: { ...process.env, TZ, PLAN_ZONE: TZ },
      stdio: ['ignore', 'ignore', 'inherit'],
    })
}
for (let n = dayNumber('2026-12-22'); n < dayNumber('2028-01-10'); n++) {
  const from = startOf(isoDay(n))
  assert.equal(engine.localDay(from), isoDay(n))
  assert.equal(engine.localDay(startOf(isoDay(n + 1)) - 1), isoDay(n))
  assert.equal(engine.weekday(n), new Date(from + 12 * HOUR).getDay())
}
console.log(
  `PASS plan: ${Object.keys(ads).length + Object.keys(recent).length + 3} job ads, ${roles.length} roles, dates, readiness and calendar`,
)
