# Edit and add lessons

All lessons are plain text in `course/*.js`. Change a file, run the checks and look at the lesson. No database or CMS is involved.

```sh
npm run content        # what each role covers, what to recheck, common mistakes
npm test               # every solution, every wrong answer, every version rule
npm start              # look at it
```

## Fix a lesson

Search for a sentence from it in `course/`, then edit. These changes are safe for saved work: wording, hints, examples, links, tests, a better solution.

Two changes need care:

- **Reordering the options of a choice lesson.** Saved answers store the position. Put a new option last, or accept that a learner may see another option selected in an unfinished lesson.
- **Changing what the task asks for.** Saved code may no longer pass. The pass and the XP stay.

## Add a lesson

1. Print a starting point: `npm run content -- new choice my-lesson`. Use `code` for an exercise and `round` for a spoken mock round.
2. Paste it into a module in `course/` and fill it in.
3. Run `npm run content` and `npm test`.

A good lesson has one outcome and a realistic situation. Give each wrong option its own reason. Keep options about the same length, so that the right one doesn't stand out. A code exercise needs at least three checks, one of them for an edge case. Think of a wrong answer that looks right, make sure the checks refuse it and add it to `tests/check-mistakes.cjs`.

## Add a module

Give it `since` with the version it ships in, then add it to `course/catalog.js`: the import, the sequence and at least one role. Add an icon in `course/shared.jsx`. The last lesson is the milestone.

## IDs are permanent

Progress is saved under the lesson ID. Never reuse, rename or remove a published ID. `tests/lessons-3.0.0.txt` lists the ones from 3.0.0, and the tests fail if one disappears.

If you have to rename one, add the old and new ID to `renamed` in `course/catalog.js`. The saved work then moves to the new ID.

The practice lab in `lab/` has a stricter rule. Version 3.0.0 refuses a lab backup that names a drill topic or a mock interview it doesn't know. New topics there would break going back, so new content belongs in `course/`.

## Keep facts current

`scripts/watchlist.cjs` lists the lessons that depend on something a vendor, a browser or a law can change, with the date of the last check. `npm run content` shows the ones that are older than 180 days. Open the source, fix the lesson if needed and change the date.

## Ship the change

1. Set the version in `package.json` and `package-lock.json`: `npm version patch --no-git-tag-version`. Use `minor` for new lessons.
2. Add an entry at the top of `course/releases.js`, in a learner's words. The app shows it after the update.
3. Add the same version to `CHANGELOG.md`.
4. Run `npm test` and `npm run test:browser`, then `npm run release`.

The tests fail if the versions differ or the number of new lessons in the notes is wrong. Publishing the ZIP is a separate, manual step.
