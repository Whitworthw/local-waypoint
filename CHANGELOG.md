# Changelog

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
