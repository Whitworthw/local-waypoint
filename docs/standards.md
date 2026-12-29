# Coding standards

These rules are strict on purpose. The app runs offline for people who can't call support, and an update reaches them only when they fetch it. A change is ready when every rule below holds.

```sh
npm run lint           # style, unsafe code, accessibility of the markup. No warnings allowed
npm test               # logic, content, saved work and the local server
npm run test:browser   # every page and lesson in a real browser
```

[GitHub runs the same three](../.github/workflows/check.yml) for each pull request. **Checked** means that one of them fails when the rule is broken. **Reviewed** means that a person has to look.

## 1. Saved work is never lost

| Rule                                                                                                                  |                                           |
| --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Published lesson IDs stay forever. Rename one only through `renamed` in `course/catalog.js`.                          | Checked: `check-catalog`, `check-content` |
| Work survives an update, and a step back to the last version. Add fields. Never change what an old one means.         | Checked: `check-upgrade`, `check-update`  |
| Everything read from storage or a file is cleaned first. New kinds of data get a cleaner and a merger in `extras.js`. | Checked: `check-extras`, `check-recovery` |
| Full or blocked storage shows a message and never an empty page.                                                      | Checked: `check-recovery`                 |
| “Erase all my data” removes every key the app writes. A new key starts with `waypoint.`                               | Checked: `check-resume-page`              |

## 2. Private and offline

| Rule                                                                                                        |                                                  |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| The offline file makes no request. Its content policy blocks all of them.                                   | Checked: `check-portable`                        |
| Only the tutor on the local server talks to the network, after the learner sets it up and sends a question. | Checked: `check-server`, `check-tutor`           |
| No analytics, cookies, remote fonts or remote scripts.                                                      | Checked by the content policy, reviewed          |
| Learner code runs in a worker or a frame without `allow-same-origin`, with a time limit.                    | Checked: `check-judge`, `check-studio`, reviewed |
| No `eval`, `new Function` or HTML from a string in the page. Text goes in as text.                          | Checked: lint, reviewed for `innerHTML`          |
| Résumé, plan and stories never go into a tutor request or a study report.                                   | Checked: `check-resume-page`, reviewed           |
| No secrets, personal paths or learner files in Git. `.gitignore` covers the usual ones.                     | Reviewed, with a secret scan before a release    |

## 3. Usable by everyone

| Rule                                                                                                               |                                        |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| WCAG 2.2 AA in dark and light, at 390 and 1280 px.                                                                 | Checked: `check-a11y`, lint            |
| No page scrolls sideways. Look at 320 px too.                                                                      | Checked at 390 px, reviewed at 320     |
| Everything works with a keyboard. Focus is visible, never under a bar, and moves to the new heading on a new page. | Checked: `check-a11y`, `check-browser` |
| Touch targets are at least 44 px high.                                                                             | Checked at 24 px, reviewed at 44       |
| Animate only `transform` and `opacity`, and stop when the learner or the device asks for less motion.              | Reviewed                               |
| Pages keep working while a browser translates them. Code carries `translate="no"`.                                 | Checked: `check-translate`             |
| Keys typed in a Japanese, Chinese or Korean keyboard don't trigger actions. Test `isComposing` on Enter.           | Reviewed                               |

## 4. Content is true

| Rule                                                                                       |                                            |
| ------------------------------------------------------------------------------------------ | ------------------------------------------ |
| Every solution passes its checks. A wrong answer that looks right fails them.              | Checked: `check-lessons`, `check-mistakes` |
| A fact about a company, a law or a study has a link and the date it was read.              | Reviewed, listed by `npm run content`      |
| Say what isn't known. No made-up numbers, scores or promises about jobs.                   | Reviewed                                   |
| Lessons on law, pay or health say which country they describe and that they aren't advice. | Reviewed                                   |
| Plain words, short sentences, US English. Buttons say what they do.                        | Checked in part: `check-readable`          |

[Edit and add lessons](content.md) has the details.

## 5. Code reads easily

- ES modules in `course/`, CommonJS in `.cjs` files, plain scripts in `lab/`. Prettier decides the format. (Checked)
- `const` first, `let` when needed, never `var`. Strict equality, except `== null`. No unused names. (Checked)
- Logic that doesn't need a page goes into its own file without React or `document`, such as `plan-engine.js`. Its test runs in Node. (Reviewed)
- Names are whole words. A comment says why, not what. (Reviewed)
- An empty `catch` is only for storage or features that a browser may refuse. Everything else shows the learner what happened and what to do. (Reviewed)
- A new dependency needs a reason, a license that allows sharing and a look at its size. The offline file has to stay one file. (Reviewed. The build fails without a license text)

Known gap: ESLint's `react-hooks/exhaustive-deps` is off. About 30 effects leave out a value, most of them because the component starts again with a new `key`. Check each one before you turn the rule on.

## 6. A change is finished when

1. A test fails without it and passes with it.
2. The three commands above pass, with no test skipped or loosened to get there.
3. You looked at the page on a phone width and a laptop width, in both themes.
4. `course/releases.js` and `CHANGELOG.md` tell learners what changed, if they can notice it.
