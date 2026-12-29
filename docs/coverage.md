# Interview coverage

What Local Waypoint covers for interviews at product companies, what it leaves out and what can go out of date. Last review: December 29, 2026, version 3.4.0. Run `npm run content` for the current numbers.

No course can promise complete coverage. Companies change their process, and two teams at one company can ask different things. Ask your recruiter what each round looks like.

## Rounds by role

**●** a module or more with exercises or a mock round. **◐** some lessons. **–** not covered.

| Round                                     | Front-end & UX | Design systems | Creative | Web & marketing | AI & delivery | Management |
| ----------------------------------------- | -------------- | -------------- | -------- | --------------- | ------------- | ---------- |
| Coding with data structures               | ●              | –              | –        | –               | ●             | –          |
| Coding in Python                          | –              | –              | –        | –               | ●             | –          |
| Back-end system design                    | –              | –              | –        | –               | ●             | ●          |
| SQL on sample tables                      | –              | –              | –        | ●               | ●             | –          |
| JavaScript utilities and async            | ●              | –              | –        | –               | ◐             | –          |
| UI coding in React                        | ●              | ●              | ●        | –               | –             | –          |
| CSS, browser, performance, security       | ●              | ●              | ●        | ●               | –             | –          |
| Front-end system design                   | ●              | ●              | –        | ◐               | ◐             | ●          |
| Component API and tokens                  | ◐              | ●              | ◐        | ◐               | –             | –          |
| Motion, canvas, portfolio                 | –              | ◐              | ●        | –               | –             | –          |
| Product sense and metrics                 | ●              | –              | ●        | ●               | ●             | ●          |
| Experiments and statistics                | ◐              | –              | ◐        | ●               | ◐             | ◐          |
| AI features, retrieval, tools, evaluation | –              | –              | –        | –               | ●             | –          |
| Customer cases and data cleanup           | –              | –              | –        | ◐               | ●             | –          |
| People, hiring, performance, delivery     | –              | ◐              | –        | –               | –             | ●          |
| Behavioral stories and project deep dive  | ●              | ●              | ●        | ●               | ●             | ●          |
| LinkedIn, referrals, fake offers          | ●              | ●              | ●        | ●               | ●             | ●          |
| Recruiter call, take-home, offer          | ●              | ●              | ●        | ●               | ●             | ●          |

Version 3.2.0 adds four roles:

| Round                                  | Back end | HR  | Operations | Program |
| -------------------------------------- | -------- | --- | ---------- | ------- |
| Coding, common and harder patterns     | ●        | –   | –          | –       |
| Coding in Python                       | ●        | –   | –          | –       |
| APIs and data storage                  | ●        | –   | –          | –       |
| Back-end system design                 | ●        | –   | –          | –       |
| SQL on sample tables                   | ●        | ●   | ●          | ●       |
| Role questions and a spoken mock round | ◐        | ●   | ●          | ●       |
| First 90 days, stories, job search     | ●        | ●   | ●          | ●       |

Version 3.3.0 adds practice that every role can open:

| Where                       | What you can practice                                                                                              | What it can’t do                                                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Problems                    | 90 original coding problems in 14 patterns: 20 warm-ups, 54 standard and 16 hard. JavaScript, TypeScript or Python | Fewer than large online banks. No list of what a certain company asks                                                          |
| Python                      | 19 lessons and every problem, run by a small interpreter written for this app                                      | Part of the language and of the standard library. No `async`, no `pip`, no files, no `input()`. Speed differs from real Python |
| Interview room              | Every spoken mock round and timed coding, with a clock, follow-up questions and a scorecard                        | The interviewer follows a script. It doesn’t understand your voice, and you score your own spoken answers                      |
| Rounds with an AI assistant | Six projects where an assistant suggests changes, some of them wrong                                               | The assistant is scripted. You pick prepared requests, so it doesn’t train free prompting                                      |
| Interview plan              | A schedule built from your date and a pasted job ad                                                                | It matches words from the ad. It can’t know what this company will ask                                                         |
| Story bank                  | Write, tag, trim and rehearse your own stories                                                                     | The notes check structure and length. They can’t tell whether a story is convincing                                            |
| Back-end system design      | 12 lessons and 6 mock rounds: links, notifications, a feed, tickets, a shared AI gateway and a payment ledger      | No drawing board and no running system. You compare your answer with one sample, and other designs can be just as good         |

Version 3.4.0 adds:

| Where        | What you can practice                                                                                           | What it can’t do                                                                                                    |
| ------------ | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Résumé check | Compare a résumé with a job ad, find weak lines and rewrite them. Text or .docx                                 | It knows a list of skills and simple rules. It gives no score and can’t tell what a certain company’s software does |
| Find the job | 8 lessons: where to apply, LinkedIn, showing work, referrals, messages, fake offers, follow-ups, a conversation | It never connects to LinkedIn or a job site                                                                         |

The full course opens every module to every role. A front-end engineer who applies to an AI company can add _Building with AI models_ at any time.

## What each interview module contains

| Module                          | Practice                                                                                                                                                                               | Mock round          |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Coding interviews               | Cost of a loop, lookup, sliding window, binary search, stack, tree, breadth-first search, intervals, top results, LRU cache                                                            | –                   |
| JavaScript under the hood       | Event loop, `this`, debounce, throttle, memoize, emitter, deep equality, `Promise.all`, concurrency limit, retry                                                                       | –                   |
| UI coding rounds                | Tabs, table, pagination, tree, undo, custom hook, optimistic update, error boundary, rendering, autocomplete                                                                           | –                   |
| Browser, CSS & web security     | Cascade, flex overflow, stacking, script loading, bundle size, layout loops, sessions, CORS, CSRF, XSS                                                                                 | –                   |
| Front-end system design rounds  | Scope, estimates, data shape, long feeds, live updates, chat, uploads, offline work, backend basics                                                                                    | Photo feed          |
| Back-end system design rounds   | Scope, capacity, storage choice, caching, indexes and search, consistent hashing, replication and failover, outbox and saga, queues, fan-out, rate limits, breakers                    | Six rounds          |
| Python for interviews           | Slices, text, shared lists, dictionaries, sets, comprehensions, generators, sorting, default arguments, Counter, heapq, classes, dataclasses, cached recursion, errors, cost of a line | –                   |
| Component library depth         | Contrast, token references, compound parts, controlled state, versions, adoption                                                                                                       | Select API          |
| Creative coding & motion        | Range mapping, timing, pointer smoothing, canvas, before/after slider, rendering choices, frame budget                                                                                 | Project talk        |
| Product sense & metrics         | Problem, success measure, sudden drop, RICE, sample size, confidence range, cohorts, conflicting metrics, scope, critique                                                              | Product case        |
| Marketing technology interviews | Incrementality, consent, search indexing, tag costs, briefs                                                                                                                            | Launch plan         |
| Building with AI models         | When to use a model, output checks, embeddings, combined search, sources, prompt injection, tool permissions, tool loop, streaming, testing a grader, latency, agents                  | Support assistant   |
| Customer engineering cases      | Vague goals, file cleanup, comparing systems, SQL joins, risky requests, single sign-on, private deployment                                                                            | Customer in trouble |
| Manager interviews              | Performance, letting go, promotion, hiring plan, debrief, senior conflict, on-call, remote teams, layoffs, late project, metrics, decision documents                                   | Managing people     |
| Behavioral interviews           | Story bank, structure, numbers, conflict, failure, influence, ambiguity, feedback, level, project deep dive                                                                            | Behavioral round    |
| Find the job                    | Where to apply, LinkedIn profile, showing work, who to ask, first message, fake offers, follow-ups                                                                                     | Talk with insider   |
| The interview loop              | Résumé, recruiter call, gaps, getting unstuck, take-home, portfolio, AI rules, questions, deadlines, offers                                                                            | Offer talk          |

## How it was checked

- For version 3.1.0, the sample solution of each of the 56 new code exercises passes in Chrome and in WebKit. The starting code fails.
- Plausible wrong answers were tried against the checks. Those that slipped through led to new checks. The kept ones are in `tests/check-mistakes.cjs` and `tests/check-visual-mistakes.cjs`.
- AI reviewers read 128 of the 140 lessons new in 3.1.0 for wrong facts, unclear questions and options that could also be right. Twelve were added after that and still need a second reader: `llm-hybrid`, `llm-loop`, `product-size`, `product-cohort`, `case-sso`, `case-private`, `people-exit`, `people-hire`, `people-remote`, `people-layoff`, `loop-gap` and `loop-timing`.
- No interviewer or hiring manager has reviewed the lessons yet.
- The 105 lessons, 260 questions, 24 arcade levels and 45 company situations of version 3.2.0 were checked by scripts and by the author’s own review. No second reader, HR professional or lawyer has reviewed them.
- For version 3.3.0, a second AI reviewer worked through all 9 lessons in _APIs & data storage_ and all lessons and rounds in _Back-end system design_. Every option was chosen, and every sample solution, 15 other right answers and 25 typical mistakes were run. `tests/check-scale.cjs` keeps those cases and recalculates 25 numbers from the sample answers.
- The claims in those two modules about isolation levels, locks, replication, quorums, retries, queues, idempotency keys, caching and token limits were compared with documentation from PostgreSQL, AWS, Stripe, Cassandra, Microsoft, Google’s SRE workbook, OpenAI and Anthropic. Load figures and prices in the rounds are assumptions, not measurements.
- That review added a lesson on replication and a round on an AI gateway. Another AI reviewer has since read both, recalculated their numbers and done them in the app at phone size. The same reviewer checked five newer Python lessons, all 24 Python questions and the five newest coding problems. Each of those problems was solved again from its prompt and compared on 3,000 random inputs.
- No working back-end or Python interviewer has reviewed these modules.
- For version 3.4.0, the referral figures were compared with [Ashby’s report on 38 million applications](https://www.ashbyhq.com/talent-trends-report/reports/referrals), the study on weak ties with [MIT’s summary](https://news.mit.edu/2022/weak-ties-linkedin-employment-0915), and the lesson on fake offers with advice from the [FTC](https://consumer.ftc.gov/articles/job-scams) and [LinkedIn](https://news.linkedin.com/2026/LinkedIn-Job-Search-Safety-Pulse). LinkedIn’s help pages refuse automated visits, so the note on “Open to work” relies on [Coursera’s guide](https://www.coursera.org/articles/how-to-let-recruiters-know-youre-open-on-linkedin). No recruiter has reviewed the new module or the résumé check.
- Links in the older lessons were opened by a script on December 21, 2026. Four older ones refuse automated visits, so check those by hand: two Contentful help pages, one from Microsoft Research and one from the Center for Creative Leadership.

The choice of rounds follows public hiring guides: [Amazon front-end](https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/front-end-engineer) and [Amazon manager](https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/software-development-manager) preparation, [Meta front-end](https://metacareers.com/FEE-prep-initial), [Atlassian design](https://www.atlassian.com/company/careers/resources/interviewing/design), [Asana on hiring managers](https://asana.com/inside-asana/hiring-engineering-managers-interview-process) (2019), [Ashby’s component API challenge](https://www.ashbyhq.com/resources/react-component-api-challenge) (2020) and third-party guides to forward-deployed roles, such as [this one](https://www.aced.io/courses/forward-deployed-engineering/intro-fde-interviews/fde-loop). Forward-deployed roles have few official sources, so treat that path as the least certain. The questions and scenarios are original. None are copied from a company.

## What is missing

- **A very large question bank.** The 16 hard problems cover the usual patterns. Rarer topics, such as segment trees or advanced string matching, have no lesson. Add another bank if your loop is heavy on algorithms.
- **Languages other than JavaScript, TypeScript, Python and SQL.** Java, Go, C++ and C# are common in back-end interviews and aren’t here. Before an interview in Python, also run a few programs in real Python.
- **A real database or server.** SQL runs on a small engine in the browser. API and system design lessons test functions, not a running service. Lock waits, slow replicas and a real failover have to be practiced elsewhere.
- **Parts of back-end design.** Stream processing, data warehouses, consensus algorithms, service meshes, Kubernetes, multi-region writes, gRPC and GraphQL get a mention at most. Video streaming, maps, file sync and collaborative editing have no back-end round.
- **Staff-level design.** Points marked “Senior” go beyond a working design. Leading a design across many teams or several years isn’t covered.
- **Internal company guides.** Onboarding material at Amazon, Apple, Google, Meta and Netflix isn’t public. No public preparation guide was found for their HR, operations or area manager interviews. Google’s careers pages couldn’t be read. **Careers → What was read** lists every page that was.
- **Machine learning.** No training, fine-tuning or math. The AI module and the AI gateway round are about products built on existing models. Serving your own models on GPUs isn’t covered.
- **Languages other than English.** The app has no translations of its own. Browser translation is tested in Chrome with a stand-in for the translator.
- **Accessibility and internationalization rounds.** Both run through many lessons, without a mock round of their own.
- **Native mobile, 3D and shaders.** Not covered.
- **Recruiting outside the United States.** Offer, layoff and pay lessons describe US practice.
- **A real listener.** Mock rounds rely on your own scoring. The interview room asks follow-ups from a list. Nothing here can judge tone, clarity or whether your design holds up. Practice with a person too.

## What can go out of date

The **Careers** page quotes hiring guides and 2027 surveys read on December 21, 2026. Read them again before relying on a number.

`scripts/watchlist.cjs` has the full list with dates. The most likely to change:

| Topic                                  | Lessons                | Why                                        |
| -------------------------------------- | ---------------------- | ------------------------------------------ |
| Pay ranges, salary history, vesting    | Recruiter call, offer  | State laws and market practice             |
| AI use in interviews                   | Ask about the AI rules | Each company sets its own, often per round |
| Prompt injection and tool guidance     | AI module              | OWASP list and provider features           |
| Agents, caching, structured output     | AI module              | Provider features and prices               |
| Token limits, repeated-input discounts | AI gateway round       | Provider limits and prices                 |
| Default isolation and replication      | Back-end design        | Database versions and settings             |
| React Compiler, error boundaries, refs | UI rounds, library     | React releases                             |
| Cookies, CSRF headers                  | Browser module         | Browser defaults                           |
| Consent and indexing                   | Marketing module       | Regional rules and Google’s documentation  |

Pay, layoff, leave and consent lessons are practice for a conversation. They are not legal or financial advice.
