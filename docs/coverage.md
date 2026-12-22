# Interview coverage

What Local Waypoint covers for interviews at product companies, what it leaves out and what can go out of date. Last review: December 21, 2026, version 3.2.0. Run `npm run content` for the current numbers.

No course can promise complete coverage. Companies change their process, and two teams at one company can ask different things. Ask your recruiter what each round looks like.

## Rounds by role

**●** a module or more with exercises or a mock round. **◐** some lessons. **–** not covered.

| Round                                     | Front-end & UX | Design systems | Creative | Web & marketing | AI & delivery | Management |
| ----------------------------------------- | -------------- | -------------- | -------- | --------------- | ------------- | ---------- |
| Coding with data structures               | ●              | –              | –        | –               | ●             | –          |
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
| Recruiter call, take-home, offer          | ●              | ●              | ●        | ●               | ●             | ●          |

Version 3.2.0 adds four roles:

| Round                                  | Back end | HR  | Operations | Program |
| -------------------------------------- | -------- | --- | ---------- | ------- |
| Coding, common and harder patterns     | ●        | –   | –          | –       |
| API, data and system design            | ●        | –   | –          | –       |
| SQL on sample tables                   | ●        | –   | ●          | ◐       |
| Role questions and a spoken mock round | ◐        | ●   | ●          | ●       |
| First 90 days, stories, job search     | ●        | ●   | ●          | ●       |

The full course opens every module to every role. A front-end engineer who applies to an AI company can add _Building with AI models_ at any time.

## What each interview module contains

| Module                          | Practice                                                                                                                                                              | Mock round          |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Coding interviews               | Cost of a loop, lookup, sliding window, binary search, stack, tree, breadth-first search, intervals, top results, LRU cache                                           | –                   |
| JavaScript under the hood       | Event loop, `this`, debounce, throttle, memoize, emitter, deep equality, `Promise.all`, concurrency limit, retry                                                      | –                   |
| UI coding rounds                | Tabs, table, pagination, tree, undo, custom hook, optimistic update, error boundary, rendering, autocomplete                                                          | –                   |
| Browser, CSS & web security     | Cascade, flex overflow, stacking, script loading, bundle size, layout loops, sessions, CORS, CSRF, XSS                                                                | –                   |
| Front-end system design rounds  | Scope, estimates, data shape, long feeds, live updates, chat, uploads, offline work, backend basics                                                                   | Photo feed          |
| Component library depth         | Contrast, token references, compound parts, controlled state, versions, adoption                                                                                      | Select API          |
| Creative coding & motion        | Range mapping, timing, pointer smoothing, canvas, before/after slider, rendering choices, frame budget                                                                | Project talk        |
| Product sense & metrics         | Problem, success measure, sudden drop, RICE, sample size, confidence range, cohorts, conflicting metrics, scope, critique                                             | Product case        |
| Marketing technology interviews | Incrementality, consent, search indexing, tag costs, briefs                                                                                                           | Launch plan         |
| Building with AI models         | When to use a model, output checks, embeddings, combined search, sources, prompt injection, tool permissions, tool loop, streaming, testing a grader, latency, agents | Support assistant   |
| Customer engineering cases      | Vague goals, file cleanup, comparing systems, SQL joins, risky requests, single sign-on, private deployment                                                           | Customer in trouble |
| Manager interviews              | Performance, letting go, promotion, hiring plan, debrief, senior conflict, on-call, remote teams, layoffs, late project, metrics, decision documents                  | Managing people     |
| Behavioral interviews           | Story bank, structure, numbers, conflict, failure, influence, ambiguity, feedback, level, project deep dive                                                           | Behavioral round    |
| The interview loop              | Résumé, recruiter call, gaps, getting unstuck, take-home, portfolio, AI rules, questions, deadlines, offers                                                           | Offer talk          |

## How it was checked

- The sample solution of each of the 56 new code exercises passes in Chrome and in WebKit. The starting code fails.
- Plausible wrong answers were tried against the checks. Those that slipped through led to new checks. The kept ones are in `tests/check-mistakes.cjs` and `tests/check-visual-mistakes.cjs`.
- AI reviewers read 128 of the 140 new lessons for wrong facts, unclear questions and options that could also be right. Twelve were added after that and still need a second reader: `llm-hybrid`, `llm-loop`, `product-size`, `product-cohort`, `case-sso`, `case-private`, `people-exit`, `people-hire`, `people-remote`, `people-layoff`, `loop-gap` and `loop-timing`.
- No interviewer or hiring manager has reviewed the lessons yet.
- The 105 lessons, 260 questions, 24 arcade levels and 45 company situations of version 3.2.0 were checked by scripts and by the author’s own review. No second reader, HR professional or lawyer has reviewed them.
- Links were opened by a script on December 21, 2026. Four older ones refuse automated visits, so check those by hand: two Contentful help pages, one from Microsoft Research and one from the Center for Creative Leadership.

The choice of rounds follows public hiring guides: [Amazon front-end](https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/front-end-engineer) and [Amazon manager](https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/software-development-manager) preparation, [Meta front-end](https://metacareers.com/FEE-prep-initial), [Atlassian design](https://www.atlassian.com/company/careers/resources/interviewing/design), [Asana on hiring managers](https://asana.com/inside-asana/hiring-engineering-managers-interview-process) (2019), [Ashby’s component API challenge](https://www.ashbyhq.com/resources/react-component-api-challenge) (2020) and third-party guides to forward-deployed roles, such as [this one](https://www.aced.io/courses/forward-deployed-engineering/intro-fde-interviews/fde-loop). Forward-deployed roles have few official sources, so treat that path as the least certain. The questions and scenarios are original. None are copied from a company.

## What is missing

- **The hardest algorithms.** _Harder coding patterns_ covers heaps, topological sort, backtracking, tries, union-find and dynamic programming once each. Add a larger question bank if your loop is heavy on algorithms.
- **Languages other than JavaScript, TypeScript and SQL.** Python and Java are common in back-end and delivery interviews. Meta’s guide doesn’t list plain JavaScript.
- **A real database or server.** SQL runs on a small engine in the browser. API lessons test functions, not a running service.
- **Internal company guides.** Onboarding material at Amazon, Apple, Google, Meta and Netflix isn’t public. No public preparation guide was found for their HR, operations or area manager interviews. Google’s careers pages couldn’t be read. **Careers → What was read** lists every page that was.
- **Machine learning.** No training, fine-tuning or math. The AI module is about products built on existing models.
- **Accessibility and internationalization rounds.** Both run through many lessons, without a mock round of their own.
- **Native mobile, 3D and shaders.** Not covered.
- **Recruiting outside the United States.** Offer, layoff and pay lessons describe US practice.
- **A real listener.** Mock rounds rely on your own scoring. Nothing here can judge tone, clarity or a live follow-up. Practice with a person too.

## What can go out of date

The **Careers** page quotes hiring guides and 2027 surveys read on December 21, 2026. Read them again before relying on a number.

`scripts/watchlist.cjs` has the full list with dates. The most likely to change:

| Topic                                  | Lessons                | Why                                        |
| -------------------------------------- | ---------------------- | ------------------------------------------ |
| Pay ranges, salary history, vesting    | Recruiter call, offer  | State laws and market practice             |
| AI use in interviews                   | Ask about the AI rules | Each company sets its own, often per round |
| Prompt injection and tool guidance     | AI module              | OWASP list and provider features           |
| Agents, caching, structured output     | AI module              | Provider features and prices               |
| React Compiler, error boundaries, refs | UI rounds, library     | React releases                             |
| Cookies, CSRF headers                  | Browser module         | Browser defaults                           |
| Consent and indexing                   | Marketing module       | Regional rules and Google’s documentation  |

Pay, layoff, leave and consent lessons are practice for a conversation. They are not legal or financial advice.
