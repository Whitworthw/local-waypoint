# Changelog

## 3.4.0

### Added

- 8 lessons and 7 micro-test questions in a new module, **Find the job**: where to apply, a LinkedIn profile, showing your work, referrals, messages, fake offers, follow-ups and a mock conversation.
- **Careers → Résumé check**: paste a résumé or open a .docx file and compare it with a job ad. It finds missing words and weak lines, gives no score and sends nothing.
- **About and privacy**: what the app stores, the licenses and a button that erases everything it saved.
- A license: MIT for the code, CC BY-NC 4.0 for the lessons.
- A web edition that works on phones and offline, for anyone who wants to host the app: `npm run web`.
- A recovery screen that offers a backup if a page fails.
- [Coding standards](docs/standards.md) with a linter, an accessibility check of 68 views, checks for browser translation and a workflow that runs them on each pull request.

### Fixed

- Translating the page in the browser could freeze a page or leave it empty.
- With a keyboard, the focused button could be hidden under the menu bar on small screens.
- Search and problem pages reacted to Enter while someone was still composing a Japanese, Chinese or Korean word.
- Seven lessons had only two checks. They now have three.
- A Python program that keeps large lists without end could fill several gigabytes. It now stops much earlier.
- In **This week**, the circle for today sat lower than the other days.

## 3.3.0

### Added

- 37 lessons in two new modules: back-end system design and Python for interviews.
- 41 micro-test questions for these two modules.
- **Practice → Coding problems**: 90 original problems in 14 patterns. Solve them in JavaScript, TypeScript or Python.
- Python runs in the browser, offline, in a small interpreter written for this app. It covers the parts of Python used in interviews, not the whole language. [What it supports](docs/python.md).
- **Interview room**: timed rounds, follow-up questions and a scorecard.
- **Rounds with an AI assistant**: six projects where a scripted assistant helps and is sometimes wrong.
- **Interview plan**: a schedule built from your date and a pasted job ad.
- **Story bank**: write, trim and rehearse your stories out loud. Recordings stay on your computer and are gone when you leave the page.
- Ten more company situations in Runway.

### Changed

- Corrected facts and stricter checks in the lessons added in 3.2.0.

## 3.2.0

### Added

- 105 lessons in 12 new modules: TypeScript, testing, working with AI coding tools, APIs and data storage, SQL and data analysis, harder coding patterns, two on the Vercel platform (22 lessons), your first 90 days, HR, business operations and program planning. The 31 earlier modules keep their lessons and saved work.
- Four role paths: back end, HR, operations and program planning.
- SQL lessons run your query in the browser against small sample tables.
- **Practice → Micro tests**: 260 questions, 42 of them on Vercel. A 60-second check, a test for each module and a cram that repeats what you missed.
- **Today**: a short plan for 2, 10 or 25 minutes, an optional timer and lessons in small steps. **How this works** lists the research on learning with ADHD behind it, and what it doesn't prove.
- **Comet Coder**: 24 arcade levels about programming, with a relaxed mode without a timer.
- **Runway**: run a small company for a year, with 45 situations from real workplaces and a report card.
- **Playground**: your own HTML, CSS, JavaScript, React and TypeScript with a console. Code runs in a sandbox that can't reach your progress or the network.
- **Careers**: eleven roles with the skills, public hiring guides and a four-week plan. It names what wasn't public.
- Settings for calm motion, sound and hiding scores.

### Changed

- Phones get a bottom bar, larger targets and full-screen lessons, games and playground.
- Pages, dialogs and results move briefly. The system setting for less motion turns that off.

## 3.1.0

### Added

- 140 lessons in 14 new modules for interviews: coding patterns, JavaScript utilities, UI rounds, browser and security questions, front-end system design, design system rounds, creative technology rounds, product sense, marketing technology, AI features, customer cases, engineering management, behavioral stories and the job search. The 17 earlier modules keep their order, lessons and saved work.
- Mock rounds for spoken interviews, with a timer, notes, a scoring checklist and a sample answer for every question.
- Every role path ends with the interview practice that fits it. Four new badges.
- **Settings → Updates and what's new** shows this copy's version, the update steps and the release notes. Nothing is checked or downloaded by the app.
- After an update, the app keeps one copy of the work saved by the earlier version. You can put it back from the same screen.
- **Save backup** now holds the course and the practice lab in one file. Version 3.0.0 can still load its course part, and backups made by 3.0.0 load here.
- `node start.cjs --version` prints the version of a copy.
- `npm run content` reports what each role covers and which sources are due for a check, and prints a starting point for a new lesson.
- Guides for [updating](docs/updating.md), [editing lessons](docs/content.md) and [interview coverage](docs/coverage.md).

### Changed

- Finished milestones and badges stay earned when an update adds lessons.
- Work on lessons from a newer version is kept and included in backups when an older copy opens it.
- A saved answer that no longer fits a changed lesson is skipped. The notes, code and pass around it stay.

### Fixed

- Search takes the cursor when it opens, matches words in any order and says when nothing matches.
- Keyboard focus moves to the new heading after navigation and returns to the button that opened a dialog.
- Two tabs on the same practice exercise no longer overwrite each other's draft.
- A long attempt history no longer slows down typing. Past attempts load when opened.
- A damaged array practice record no longer blocks the practice lab.
- The full storage warning in Practice clears once saving works again.
- React errors in the offline file use plain words instead of a number and web address.
- Importing a file that isn't a backup explains which file to choose.
- Adds missing control names, underlines links inside text and raises code contrast in light mode.
- Loading a full course backup in the practice lab says where it belongs.
- A question typed to the tutor survives when the tab reloads to pick up work from another tab.
- Endless loops in module scripts are stopped in HTML exercises too.
- Safari no longer slows down the hidden checks until a longer React exercise runs out of time.
- Progress steps, "Learning path" and "Expand all" are easier to tap. Lab headings follow a logical order.

### Course content

- Checks in 10 lessons, 9 drills, 2 array exercises and 5 mock interview tasks reject answers that used to slip through.
- Multiple-choice answers no longer stand out as the longest option.
- Two examples now run when pasted. The menu example closes with Escape from its button too.
- Updates the TypeScript, Vercel deployment, Jira and design token guidance and three reference links.

## 3.0.0

- Introduces six role paths alongside the full 17-module course. Shared lessons carry XP and completion across paths.
- Adds 44 lessons on team delivery, production quality, web platforms, design systems, creative technology, customer integrations, AI pilots and leadership.
- Adds three interactive sprint boards with capacity checks, blockers and closeout decisions.
- Keeps existing course progress, practice credit, saved work and transferable backups.
- Shows the edition and version in the main app, Settings and the practice lab.
- Uses fictional examples, local fonts and generic profile controls.
- Adds the double-click offline download and an optional local server for a learner's own API key.
