# Development guide

Use Node.js 22.13 or newer. Run `npm ci` to install the locked dependencies. A current desktop browser is best for the code editor.

| Command | What it does |
| --- | --- |
| `npm start` | Serve the app at the printed loopback address. |
| `npm test` | Check the catalog, solution cases, drill coverage, privacy controls and tutor requests with synthetic inputs. |
| `npm run build` | Compile static assets and dependency notices in `dist/`. |
| `npx playwright install chromium webkit` | Install the two browsers for integration checks. |
| `npm run test:browser` | Open a disposable local server and a fresh Chromium profile. Run every lesson, test role switching, keyboard focus, XP, backups, drill navigation, work in two tabs, full storage and known wrong answers. |
| `npm run test:browser -- --webkit` | Repeat with WebKit. |

The browser tests start and stop their own local test server. Set `TEST_URL` to an existing, isolated development URL ending in a slash if needed. Never run automated lessons against a real learner’s browser profile. No live AI requests are required.

## Project map

- `course/catalog.js` defines the full sequence and role paths. Each lesson belongs to one module. Paths share the same lesson IDs.
- `course/app.jsx` contains navigation, search, progress, backup and settings. `course/study.jsx` handles lessons, history and help.
- `course/runner.js` runs practice JavaScript in a worker and visual exercises in a sandboxed iframe. They are learning tools. Review saved drafts before importing them.
- `course/progress.js` stores progress per browser origin and merges lesson histories by timestamp. XP is awarded once per lesson and once per completed module.
- `course/team.js` and `course/workshop.js` contain fictional tickets, expected board states and feedback. The board uses no Jira credentials.
- `lab/` holds the timed refresher, drills, practice reports, mock interviews and built-in help. `scripts/practice.cjs` lists scripts in their required load order.
- `scripts/build.cjs` bundles the UI, local fonts and illustration. It injects the app name and the version from `package.json`. A build needs no secrets.
- `tests/` covers curriculum, persistence, redirects, tutor behavior, browser layouts and accessibility interactions.

## Add a lesson

1. Pick a stable, unique, lowercase lesson ID. Keep published IDs stable across releases. Choose a fictional problem and a single learner outcome.
2. Write the reason, a worked example, short steps, one task, a hint and the key takeaway. Link public documentation when useful. Credit sources and preserve their licenses.
3. For a scenario, use `decision` with an explanation beside every option. Include a short follow-up and a sample answer. For a coding challenge, supply a starter, a working solution and observable checks including an edge case. For a board, define the allowed columns and each card’s expected destination.
4. A new module needs an entry in the catalog, an icon and a place in at least one role. The final lesson is the milestone. If adding a drill topic, update the lab’s topic registry and coverage tests.
5. Run both kinds of tests. Check 320 px width, a laptop viewport, dark and light themes, focus mode and keyboard navigation. Try a partially completed backup from the previous version.

Never commit learner histories, transcripts, API keys, customer data, proprietary examples or machine-specific configuration. Keep generated files in ignored output folders.

## Versioning

The app version follows [Semantic Versioning](https://semver.org/). Update the package and lockfile together with `npm version patch --no-git-tag-version` or the appropriate minor or major increment. Review the changelog and recheck the rendered version in the header, Settings and Practice. Keep the storage schema version independent. If a change breaks backup compatibility, provide and test a migration first.

## Package a local release

Run `npm run release` after the tests. The allowlist in `scripts/release.cjs` creates `artifacts/local-waypoint.zip` and `artifacts/SHA256SUMS`. It bundles an offline HTML file, server assets, the optional Node.js tutor and the included dependency notices. The server in the ZIP uses only Node built-ins.

Extract the ZIP in an empty directory. Open the HTML file offline, try a lesson and return from a drill. Check the optional server with `node start.cjs --offline`. Run the secret scan on both Git history and the extracted files before attaching the ZIP and checksum to the matching version tag. The hosted configuration and local user settings never belong in this archive.

The optional key prompt runs in `server/key.cjs`. An explicit save writes to the user's home folder. The browser receives an anti-forgery value when the tutor is enabled. API credentials remain in the server process. No account or telemetry service is required for offline practice.
