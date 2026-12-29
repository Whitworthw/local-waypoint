# Development guide

Use Node.js 22.13 or newer. Run `npm ci` to install the locked dependencies. A current desktop browser is best for the code editor.

| Command                                  | What it does                                                                                                      |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `npm start`                              | Serve the app at the printed loopback address.                                                                    |
| `npm run lint`                           | Check style, unsafe code and accessible markup. `npm run format` fixes what it can.                               |
| `npm test`                               | Every check that needs no browser: content, solutions, saved work, the engines, the local server.                 |
| `npm test -- plan resume`                | Only the checks with these names. Works with `test:browser` too.                                                  |
| `npm run content`                        | Show what each role covers, which sources to recheck and common mistakes in lessons.                              |
| `npm run build`                          | Compile static assets and dependency notices in `dist/`.                                                          |
| `npm run release`                        | Build the ZIP with the offline file in `artifacts/`.                                                              |
| `npm run web -- --url https://…/`        | Build the edition for a website in `site/`.                                                                       |
| `npx playwright install chromium webkit` | Install the two browsers for integration checks.                                                                  |
| `npm run test:browser`                   | Every page and all lessons in a fresh Chromium: accessibility, translation, updates, backups, full storage, more. |
| `npm run test:browser -- --webkit`       | Repeat with WebKit.                                                                                               |

The [coding standards](standards.md) say what a change has to meet, and which of these commands checks it.

Playwright's WebKit can't be installed everywhere. On Linux, WebKitGTK is a rough stand-in. It shares the page and JavaScript engines with Safari, but it isn't Safari on an iPhone: touch, the on-screen keyboard, sharing, the microphone and storage limits need a real device. This check is optional. Install `webkit2gtk-driver` and `xvfb` from your distribution, then give it a running copy or the path of the offline file. It never runs with `npm test`.

```sh
npm start
xvfb-run -a -s "-screen 0 1600x1200x24" node tests/tools/check-engine.cjs http://127.0.0.1:4173/
```

The same check runs in a released Firefox with `--firefox`. It needs [geckodriver](https://github.com/mozilla/geckodriver/releases). Set `GECKODRIVER` and `FIREFOX` if they aren't in the usual places.

`tests/tools/webdriver.cjs` holds the driver for scripts of your own. Set `MINIBROWSER` if it can't find the MiniBrowser program. As root it turns off the browser's sandbox, so only open your own pages with it.

The browser tests start and stop their own local test server. Set `TEST_URL` to an existing, isolated development URL ending in a slash if needed. Never run automated lessons against a real learner’s browser profile. No live AI requests are required.

## Project map

- `course/catalog.js` defines the full sequence and role paths. Each lesson belongs to one module. Paths share the same lesson IDs.
- `course/app.jsx` contains navigation, search, progress, backup and settings. `course/study.jsx` handles lessons, history and help.
- `course/runner.js` runs practice JavaScript in a worker and visual exercises in a sandboxed iframe. They are learning tools. Review saved drafts before importing them.
- `course/progress.js` stores progress per browser origin and merges lesson histories by timestamp. XP is awarded once per lesson and once per completed module.
- `course/upgrade.js` runs in the page head before anything reads storage. When the version changes, it copies the earlier work once. `course/updates.jsx` shows the notice, the steps and the notes from `course/releases.js`.
- `course/round.jsx` runs spoken mock rounds. The learner scores the answers. Notes stay in the browser and no sound is recorded.
- `course/extras.js` cleans and merges everything saved besides lessons: micro tests, plans, games and pens. Its keys start with `waypoint.v1.app:`, which older versions ignore.
- `course/quiz.js` and `course/questions.js` hold the micro tests. The first option is the right one, and the app shuffles them.
- `course/arcade-engine.js` and `course/company-engine.js` are the rules of the two games, without any drawing. `arcade-field.js` moves and draws the arcade. Levels are in `arcade-levels.js`, workplace situations in `company-events.js`.
- `course/pen.js` runs playground code in a sandboxed frame with its own origin and no network. Keep `allow-same-origin` out of that frame, or code could read saved progress.
- `course/resume-engine.js` compares a résumé with a job ad and finds weak lines. It uses the word list in `plan-data.js`. `course/resume.jsx` is its page and opens Word files.
- `course/about.jsx` has the privacy text, the licenses and the button that erases everything.
- `course/translated.js` keeps the page working while a browser translates it. `course/safety.jsx` shows a way out when a page breaks.
- `course/web-edition.jsx` and `course/site/` are only used by the edition for a website.
- `course/sql.js` is a small SQL engine for the lessons. It isn’t a full database.
- `course/careers-data.js` holds what companies publish about their roles, with a link for each fact and the date it was read.
- `course/play.css` has motion, mobile layout and the pages above. Animate only `transform` and `opacity`.
- `course/team.js` and `course/workshop.js` contain fictional tickets, expected board states and feedback. The board uses no Jira credentials.
- `lab/` holds the timed refresher, drills, practice reports, mock interviews and built-in help. `scripts/practice.cjs` lists scripts in their required load order.
- `scripts/build.cjs` bundles the UI, local fonts and illustration. It injects the app name and the version from `package.json`. A build needs no secrets.
- `scripts/content.cjs` and `scripts/watchlist.cjs` help to maintain the lessons. See [Edit and add lessons](content.md).
- `tests/` covers curriculum, updates, persistence, redirects, tutor behavior, browser layouts and accessibility interactions.

## Add a lesson

[Edit and add lessons](content.md) has the steps, the templates and the rules that protect saved work. Afterward, run both kinds of tests. Check 320 px width, a laptop viewport, dark and light themes, focus mode and keyboard navigation.

Never commit learner histories, transcripts, API keys, customer data, proprietary examples or machine-specific configuration. Keep generated files in ignored output folders.

## Versioning

The app version follows [Semantic Versioning](https://semver.org/). Update the package and lockfile together with `npm version patch --no-git-tag-version` or the appropriate minor or major increment. Add the version to `course/releases.js` and `CHANGELOG.md`. The tests fail if the three differ. Recheck the rendered version in the header, Settings and Practice.

Saved work must survive an update and a step back. `course/upgrade.js` copies it before the new version writes anything, and older versions skip records they don’t know. Keep it that way: add fields, don’t change the meaning of old ones, and keep the backup format readable for the previous version. If a change can’t avoid that, write a migration and test it with real data from the last release. `tests/check-upgrade.cjs` and `tests/check-update.cjs` show how.

## Build the website

`npm run web -- --url https://example.com/practice/` writes `site/`. It works in any folder of any static host, without a server of its own. The address is needed for the link preview, because LinkedIn wants a full address for the picture. After the first visit the site opens without a connection. A new version waits until the learner chooses **Update now**.

`course/site/preview.png` is the picture in the preview. `node scripts/icons.cjs` draws it and the icons again. For GitHub Pages, choose **Settings > Pages > Source: GitHub Actions** once, then start the **Website** workflow by hand. All Pages of one account share an origin, and so their storage. Use a domain or a host with its own address if that matters.

## Package a local release

Run `npm run release` after the tests. The allowlist in `scripts/release.cjs` creates `artifacts/local-waypoint.zip` and `artifacts/SHA256SUMS`. It bundles an offline HTML file, server assets, the optional Node.js tutor and the included dependency notices. The server in the ZIP uses only Node built-ins.

Extract the ZIP in an empty directory. Open the HTML file offline, try a lesson and return from a drill. Check the optional server with `node start.cjs --offline`. Run the secret scan on both Git history and the extracted files before attaching the ZIP and checksum to the matching version tag. The hosted configuration and local user settings never belong in this archive.

The optional key prompt runs in `server/key.cjs`. An explicit save writes to the user's home folder. The browser receives an anti-forgery value when the tutor is enabled. API credentials remain in the server process. No account or telemetry service is required for offline practice.
