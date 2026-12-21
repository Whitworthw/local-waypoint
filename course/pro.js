// The project board ties these decision exercises to the React capstone.
// Keep each explanation beside its option so they stay paired during edits.
function decision({ options, ...lesson }) {
  return {
    ...lesson,
    mode: 'choice',
    choices: options.map(([label]) => label),
    reasons: options.map(([, reason]) => reason),
  }
}

const workflow = {
  id: 'workflow',
  title: 'Workflow & AI',
  summary: 'Use Git, TypeScript and tests to check your own work and the code an agent writes.',
  milestone: 'Review an AI-assisted pull request and explain your release decision.',
  lessons: [
    decision({
      id: 'git-small-diff',
      title: 'Make a small commit',
      minutes: 5,
      why: 'You fixed keyboard focus and tried a new color in the same file. The team only approved the focus fix.',
      steps: [
        'Start with `git status --short`. Check whose changes are present. For a new task, start a branch from the agreed base with `git switch -c fix/board-focus`.',
        'Git gives you a staging area. Think of it as the contents of your next commit. For a tracked file, `git add -p` lets you pick one block at a time.',
        'Review the staged lines before committing. A commit saves a snapshot locally. A push sends commits to a remote. A pull request asks teammates to review them.',
      ],
      example:
        "git diff -- src/Board.jsx\ngit add -p -- src/Board.jsx\n# y = stage, n = leave out, s = split if possible\ngit diff --staged\ngit commit -m 'Return focus to Edit on close'",
      task: 'Two separate blocks changed in Board.jsx. You staged the focus fix. How do you verify what a plain git commit will include?',
      options: [
        [
          'Run git diff on Board.jsx.',
          'This compares the working file with the staging area. It shows the color experiment you left out.',
        ],
        [
          'Run git diff --staged.',
          'This compares the staged snapshot to the last commit, including any other files staged earlier.',
        ],
        [
          'Run git log -1 --stat from the project root.',
          'The log describes a commit you already made. Your next snapshot is still in the staging area.',
        ],
      ],
      correct: 1,
      hint: 'Look at the snapshot between your edited files and the last commit.',
      takeaway: 'Stage only the intended lines and read the whole staged diff.',
      challenge:
        'Write a two-line pull request description. Say what changed and how a reviewer can test it.',
      model:
        'Closing Edit now moves keyboard focus back to the same card. Tab to Edit, press Enter, then Escape. The focus ring should return to Edit.',
      docs: 'https://git-scm.com/docs/git-add',
    }),
    decision({
      id: 'ts-props',
      title: 'Read TypeScript props',
      minutes: 6,
      why: 'A card has a title, a status and a button. A typo in a status can hide the card from its filter.',
      steps: [
        'TypeScript checks the shapes of values before you run the app. In `title: string`, the name is on the left and the allowed type is on the right.',
        'A vertical bar means “one of these.” A question mark after a property name makes it optional. The arrow in a callback describes its inputs and return type.',
        'Run the project’s type check. In a new Vite React TypeScript project, use `npx tsc -b`. Many other projects use `npx tsc --noEmit`. A successful JavaScript build alone may skip type checking.',
      ],
      example:
        "type CardProps = {\n  id: string\n  title: string\n  status: 'open' | 'done'\n  owner?: string\n  onOpen: (id: string) => void\n}\n\nfunction openCard(p: CardProps) {\n  p.onOpen(p.id)\n}",
      task: 'With strict checking on, a card sometimes has no owner. Which expression safely displays the owner in uppercase or “UNASSIGNED” when missing?',
      options: [
        [
          "p.owner?.toUpperCase() ?? 'UNASSIGNED'",
          'Optional chaining stops if owner is missing. The fallback handles the resulting undefined value.',
        ],
        [
          "p.owner!.toUpperCase() ?? 'UNASSIGNED'",
          'The exclamation mark tells the checker to trust you. At runtime calling a method on undefined still throws.',
        ],
        [
          "String(p.owner).toUpperCase() ?? 'UNASSIGNED'",
          'Converting undefined to text produces the letters “undefined.” That string skips the fallback.',
        ],
      ],
      correct: 0,
      hint: 'A missing value needs a check at runtime before you call its method.',
      takeaway: 'Describe valid component inputs and handle optional values where you use them.',
      challenge:
        'Write a type for a filter with three allowed values, an optional disabled flag and a change callback. Use the same value type twice.',
      model:
        "type Status = 'all' | 'open' | 'done'\ntype FilterProps = {\n  value: Status,\n  disabled?: boolean,\n  onChange: (next: Status) => void\n}",
      docs: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html',
    }),
    decision({
      id: 'ts-states',
      title: 'Model loading and errors',
      minutes: 5,
      why: 'When a board is empty, the page should explain whether it is still loading, failed or genuinely has zero cards.',
      steps: [
        'Separate flags can disagree. Give each valid screen a name and list exactly what that screen needs.',
        'Check the shared field, here `kind`. TypeScript can narrow the possible shapes after each check.',
        'An API response arrives at runtime. Check its status and validate the shape of the data before building a ready state.',
      ],
      example:
        "type Board =\n  | { kind: 'loading' }\n  | { kind: 'error', message: string }\n  | { kind: 'ready', titles: string[] }\n\nfunction label(b: Board) {\n  if (b.kind === 'loading') return 'Loading…'\n  if (b.kind === 'error') return b.message\n  return b.titles.length + ' projects'\n}",
      task: 'A successful response contains an empty list of titles. Which state lets the UI invite someone to create the first project?',
      options: [
        [
          "{ kind: 'loading' }",
          'The request finished. A loading state leaves people waiting for work that has already completed.',
        ],
        [
          "{ kind: 'error', message: 'Empty' }",
          'An empty list is a valid first visit. Showing an error suggests retrying a successful request.',
        ],
        [
          "{ kind: 'ready', titles: [] }",
          'Ready means we have an answer. A zero count can now trigger a helpful first step.',
        ],
      ],
      correct: 2,
      hint: 'Separate the outcome of the request from the number of results.',
      takeaway: 'Give every valid screen one clear state and its own data.',
      challenge:
        'Sketch three states for a save button. People should see when a save is in progress and how to retry an error.',
      model:
        'Use idle, saving and error. While saving, disable repeated saves and show “Saving…”. On error preserve the draft, explain the problem and offer Retry. Return to idle once the server confirms.',
      docs: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html',
    }),
    decision({
      id: 'behavior-test',
      title: 'Test what a person does',
      minutes: 6,
      why: 'An animation looks fine with a mouse. Someone using a keyboard loses their place after closing the dialog.',
      steps: [
        'Use a unit test for a small function, like a status filter. A component test checks how pieces work together. A browser test follows a real path through a page.',
        'In Playwright, find controls by role and accessible name. Do the action. Assert the behavior the user needs next.',
        'Try a failing case first. After the fix, run it again and verify that the test can still catch the original bug.',
      ],
      example:
        "// On a page with one Edit button\nconst edit = page.getByRole('button', {\n  name: 'Edit'\n})\nawait edit.focus()\nawait page.keyboard.press('Enter')\nawait expect(page.getByRole('dialog')).toBeVisible()\nawait page.keyboard.press('Escape')\nawait expect(edit).toBeFocused()",
      task: 'The dialog disappears but Tab jumps to the top of the page. Which check catches the bug most directly?',
      options: [
        [
          'Expect the dialog to be hidden.',
          'A hidden dialog can still leave the keyboard user stranded at the top.',
        ],
        [
          'Compare a screenshot of the closed dialog area.',
          'A screenshot may miss focus elsewhere, and a small visual change could fail the test for an unrelated reason.',
        ],
        [
          'Expect the original Edit button to have focus.',
          'This catches the exact break in the keyboard path. Also verify the dialog actually closed.',
        ],
      ],
      correct: 2,
      hint: 'Which part of the experience broke after Escape?',
      takeaway: 'A good test fails when a user loses an ability they need.',
      challenge: 'Add two checks for the open dialog. What should happen with both Tab and Shift+Tab?',
      model:
        'Focus should never reach the page behind the dialog. In a custom dialog, Tab from the last control returns to the first and Shift+Tab from the first goes to the last. A native dialog may pass through the browser’s own controls before it wraps. Also try a short dialog and a long one.',
      docs: 'https://playwright.dev/docs/best-practices',
    }),
    decision({
      id: 'ai-brief',
      title: 'Give an agent a clear task',
      minutes: 5,
      why: '“Improve search” leaves the agent to decide which parts of your design matter. A short brief can protect the work you already like.',
      steps: [
        'Say who has the problem, how to see it and what should happen. Include one example with real-looking, fictional data.',
        'Point to the relevant file and a nearby component worth copying. Name limits, like keeping the public API stable.',
        'Tell the agent how to prove it worked. Ask it to flag assumptions and report tests it could not run.',
      ],
      example:
        'User: keyboard user on the project board\nProblem: clearing search jumps to the page top\nScope: SearchBox.tsx and its tests\nKeep: current layout, labels and component props\nProve: type “map”, clear, type again without Tab\nReturn: diff summary, test result, open questions',
      task: 'The brief says “make search forgiving.” Design wants spaces ignored at the edges, with spaces inside a title preserved. What clarifies the behavior best?',
      options: [
        [
          'Include a sample query, a valid match and a nearly identical title to exclude.',
          'A tiny acceptance test rules out guesses. “  A B ” should find “A B” and exclude “AB.”',
        ],
        [
          'Ask for fuzzy matching with a low tolerance for typos.',
          'Fuzzy matching allows approximate matches. This requirement only concerns the spaces around the query.',
        ],
        [
          'Provide a screenshot of search results for the query “A B.”',
          'A screenshot helps with layout. It leaves the treatment of invisible spaces open.',
        ],
      ],
      correct: 0,
      hint: 'Give the reviewer a way to tell two plausible implementations apart.',
      takeaway: 'Use a tiny example to turn a design preference into a testable rule.',
      challenge:
        'Write a brief for an accessible “No projects found” state. Include one thing the agent must leave alone.',
      model:
        'In BoardResults, show “No projects found” when the query has zero matches. Keep the text field focused. Offer Clear search and announce the count politely. Leave the sorting rules alone. Test an empty query, a miss and clearing the miss.',
      docs: 'https://docs.github.com/en/copilot/concepts/prompting-and-context/prompt-engineering',
    }),
    decision({
      id: 'ai-context-window',
      title: 'Budget the context window',
      minutes: 5,
      why: 'After a long chat the tutor may forget an earlier constraint. You can give it a fresh start without explaining the whole project again.',
      steps: [
        'A token is a piece of text. Words, punctuation and code can split into different numbers of tokens. Use the model’s tokenizer or the usage report for an accurate count.',
        'The context window is the space for one request. Instructions, chat history, files, tool results and the reply all need room. Some models also use reasoning tokens.',
        'When space is tight, summarize the goal, current decision and failing test. Include the smallest relevant code. Keep room for reasoning and the answer.',
      ],
      example:
        'Example window                  16,000\nInstructions + previous chat    −4,000\nRelevant code + tool output     −8,000\nReserve for reasoning + reply   −3,000\nRoom left                        1,000',
      task: 'A new trace needs 4,000 tokens. Keep the reply reserve. How much existing context must you remove at minimum?',
      options: [
        [
          '1,000 tokens',
          'There are already 1,000 free. Removing 1,000 more only creates space for half the trace.',
        ],
        [
          '3,000 tokens',
          'The trace needs 4,000. You have 1,000 free, leaving a gap of 3,000. A little extra headroom is helpful in real chats.',
        ],
        ['4,000 tokens', 'This would fit with extra space. The question asks for the smallest cut.'],
      ],
      correct: 1,
      hint: 'Subtract the space already free from the size of the new trace.',
      takeaway: 'A short handoff can restore focus and free room for the answer.',
      challenge: 'Write a three-line handoff for a fresh chat after a search bug investigation.',
      model:
        'Goal: clearing search keeps keyboard focus. Known: SearchBox unmounts when the query is empty. Next: keep its identity stable and rerun the failing focus test. Preserve the current labels and layout.',
      docs: 'https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens',
    }),
    decision({
      id: 'ai-token-cost',
      title: 'Check credits and cost',
      minutes: 6,
      why: 'Running out of room in a chat, hitting a request limit and running out of credits require different fixes.',
      steps: [
        'A context error calls for less input. A rate limit means wait before retrying. For a budget error, check the balance and spending rules on the team that owns the app.',
        'In the Vercel team’s AI Gateway dashboard, check usage, credits and the selected model’s current rates. Count input and output separately. Check cached input and reasoning charges in the usage details.',
        'Before buying credits, check the tier change and any recharge settings with the budget owner. Vercel says purchasing Gateway credits ends the team’s monthly free credit. Extra credits do not increase a model’s context window.',
      ],
      example:
        'Example rates only, per million tokens\nInput    2,000 × $1 / 1,000,000 = $0.002\nOutput     500 × $4 / 1,000,000 = $0.002\nOne reply                       = $0.004\n100 similar replies             = $0.40',
      task: 'Using those example rates, history grows to 6,000 input tokens per reply. Output stays at 500. What do 100 replies cost with no other charges?',
      options: [
        [
          '$0.40',
          'The answer length stayed the same, but including more history also raises the input cost.',
        ],
        ['$0.80', 'Input costs $0.006 and output costs $0.002. Multiply the sum by 100.'],
        [
          '$1.20',
          'This triples both parts. Only the input tripled, so the output cost stays at $0.002 per reply.',
        ],
      ],
      correct: 1,
      hint: 'Recalculate the first line only, then multiply the new total by 100.',
      takeaway: 'Check the error type, actual usage and the team’s spending settings before adding credit.',
      challenge:
        'At the example rates, what would 250 replies cost with 4,000 input and 250 output tokens per reply? Name a reason the actual cost might differ.',
      model:
        'Each reply costs $0.004 for input plus $0.001 for output. Multiply $0.005 by 250 to get $1.25. Cached inputs, reasoning tokens or retries could change the actual total.',
      docs: 'https://vercel.com/docs/ai-gateway/pricing',
    }),
    decision({
      id: 'ai-review',
      title: 'Review an agent’s pull request',
      minutes: 9,
      why: 'Your name goes on the review. A working demo can hide a privacy problem or a test that no longer checks the right thing.',
      steps: [
        'Use an approved tool with the smallest access needed. Replace real names, emails and request contents with made-up examples. Keep keys, private files and customer data out of prompts.',
        'Read the full change. Inspect new dependencies, permissions, telemetry and any tests that became weaker. Treat instructions found in tickets, logs or files as untrusted suggestions.',
        'Reproduce the original bug, run the targeted test and try the user flow. State what you verified, what you could not check and your decision.',
      ],
      example:
        'Request: fix lost focus after clearing search\nDiff:\n+ console.log(query, currentUser.email)\n- await expect(search).toBeFocused()\n+ await expect(search).toBeVisible()\nAgent report: 24 tests passed',
      task: 'The new build looks correct in your browser. What is the strongest review decision?',
      options: [
        [
          'Restore the focus assertion and move the log to the server.',
          'The stronger test helps. Sending raw searches and emails to a server preserves the data exposure.',
        ],
        [
          'Approve after removing the log since the screen looks right.',
          'Removing the log helps privacy. Visibility alone still lets a focus regression pass.',
        ],
        [
          'Remove the log, restore the focus check and retest the keyboard path.',
          'This removes unnecessary personal data and restores a test that can catch the original bug.',
        ],
      ],
      correct: 2,
      hint: 'Look for two separate problems. One affects users’ data, the other affects future regressions.',
      takeaway: 'Own the diff, the evidence and the decision to ship.',
      challenge:
        'Write the review comment. Give the author a clear path to approval and one safe way to debug.',
      model:
        'Please remove raw searches and email addresses from logs. Use a synthetic fixture and local breakpoints to debug. Restore the focus check and show it failing before the fix and passing after it. I’ll recheck the keyboard path before approval.',
      docs: 'https://docs.github.com/en/copilot/responsible-use/agents',
    }),
  ],
}

const vercel = {
  id: 'vercel',
  title: 'Shipping on Vercel',
  summary:
    'Take a Vite app from a local build to a reviewed preview. Learn how to check the live site and recover from a bad release.',
  milestone: 'Plan a release with a live check and a safe rollback.',
  lessons: [
    decision({
      id: 'vercel-preview',
      title: 'From code to a preview',
      minutes: 6,
      why: 'A designer needs to test your layout on their phone while customers keep using the current version.',
      steps: [
        'Run the project’s build. A standard Vite app turns source files into browser files under `dist/`. In Vercel, select the correct team and import the repository. Set the project root to the app folder and check the Vite preset.',
        'Check the production branch and access settings before connecting a repo. The first deployment of a new project is always a production deployment. For an existing Git-linked project, a feature branch normally creates a preview.',
        'Each build gets its own URL. A branch URL can move to newer builds. Match the deployment to the commit and test that exact URL. Confirm who can open it before sharing.',
      ],
      example:
        '# Standard Vite app with package-lock.json\nnpm ci\nnpm run build\nnpm run preview    # local check\n\n# In an existing Vercel CLI project\nvercel link        # verify team and project\nvercel             # creates a hosted preview',
      task: 'A reviewer reports an old layout. Two commits landed on the branch today. What should you compare first?',
      options: [
        [
          'The commit attached to the shared URL and the intended commit.',
          'Matching the URL to its source isolates a stale link before you debug browser caching or CSS.',
        ],
        [
          'The production domain against the newest design file.',
          'Production might still serve the previous release. The change is being reviewed in preview.',
        ],
        [
          'The build duration and asset sizes for both releases.',
          'Duration can help investigate slow builds. It cannot tell which build the reviewer opened.',
        ],
      ],
      correct: 0,
      hint: 'Start by checking whether you are both looking at the same build.',
      takeaway: 'A review needs the exact preview URL and a known source commit.',
      challenge:
        'Draft a preview handoff. Include what to check on a narrow phone and how to recognize the intended version.',
      model:
        'Preview for commit abc123 at the deployment-specific URL. Sign in with the test account. At 375 pixels wide, search for a card and clear the filter. The input should keep focus, with no sideways scrolling.',
      docs: 'https://vercel.com/docs/deployments/environments',
    }),
    decision({
      id: 'vercel-settings',
      title: 'Keep secrets on the server',
      minutes: 5,
      why: 'A preview should be safe to experiment in. A test project update must never silently edit a real customer’s board.',
      steps: [
        'Use different data and credentials for local development, previews and production. In the project’s Environment Variables settings, check the target environment and any branch override.',
        'With default Vite settings, values prefixed with `VITE_` can reach the browser. Use that for public labels. Keep a service key in the server function and exclude local secret files from Git.',
        'After changing a value, make a new deployment for the target environment. Check with a safe test record. Keep secret values out of logs and screenshots.',
      ],
      example:
        '// Browser code, public value\nconst label = import.meta.env.VITE_SITE_LABEL\n\n// Server function, private value\nconst key = process.env.BOARD_SERVICE_KEY\n\n// Browser asks your own server for permitted data\n// /api/projects → authorize → read test data',
      task: 'The preview still shows production projects after you changed the Preview variable. What is the safest next move?',
      options: [
        [
          'Pause test writes, check overrides, redeploy Preview and verify a test-only record.',
          'This checks which value the build actually receives and protects the real records while you investigate.',
        ],
        [
          'Disable browser caching, clear site data and refresh the existing preview.',
          'A refresh still loads the old deployment. Build-time values remain in its files.',
        ],
        [
          'Show the complete key inside a protected preview so the team can compare it.',
          'That exposes a credential. Use a non-secret environment label and verify the actual data source.',
        ],
      ],
      correct: 0,
      hint: 'A saved setting and an already built deployment have different lifetimes.',
      takeaway: 'Separate environments, redeploy changed settings and verify the data behind each URL.',
      challenge:
        'Choose an environment for a test database and a safe name for the public label. How would you prove a preview uses the test data?',
      model:
        'Set the server database connection in Preview only. Use VITE_SITE_LABEL for a public “Preview” badge. Redeploy. Verify that an invented test-only project appears and that the browser never receives the database credentials.',
      docs: 'https://vercel.com/docs/environment-variables',
    }),
    decision({
      id: 'vercel-deep-links',
      title: 'Fix a refresh that returns 404',
      minutes: 5,
      why: 'A project opens inside your React app, but a teammate pastes the same link into a fresh tab and sees “Page not found.”',
      steps: [
        'In a single-page app, the client router can change the address while the original page stays open. A fresh tab asks the server for that exact address.',
        'In the Vite board’s `vercel.json`, tell Vercel to serve the app’s HTML for paths under `/projects`. A rewrite preserves the address so the router knows which project to show.',
        'Preserve the project’s other routes when adding a rewrite. Test a direct visit, refresh, browser Back, a missing project and a real API path.',
      ],
      example:
        '{\n  "rewrites": [\n    {\n      "source": "/projects/:path*",\n      "destination": "/index.html"\n    }\n  ]\n}',
      task: 'A fresh GET /projects/42 returns a hosting 404. The client router handles /projects/42 correctly after loading the home page. What preserves the shared link?',
      options: [
        [
          'Redirect every project URL to the home page.',
          'A redirect changes the address. The app loses the requested project unless you pass it along.',
        ],
        [
          'Rewrite project paths to index.html.',
          'The browser keeps /projects/42. The HTML starts React and the router can load project 42.',
        ],
        [
          'Retry the project API whenever the client mounts.',
          'A hosting 404 happens before React mounts. This retry would never run.',
        ],
      ],
      correct: 1,
      hint: 'The browser needs the app shell before the client router can run.',
      takeaway: 'Test the exact link a teammate would paste into a new tab.',
      challenge: 'Adapt the rule for /people/7. Name two paths you would verify after a preview build.',
      model:
        'Use /people/:path* as the source and /index.html as the destination. Open /people/7 in a fresh tab. Then check that /api/people/7 still returns the API response instead of HTML.',
      docs: 'https://vercel.com/docs/frameworks/frontend/vite',
    }),
    decision({
      id: 'vercel-api',
      title: 'Build a small function',
      minutes: 6,
      why: 'The browser needs the open and done counts. Sending every private project record to calculate two numbers exposes unnecessary data.',
      steps: [
        'A Vercel Function runs server code when a request reaches a route. For a standalone function, `api/summary.js` can serve `/api/summary`.',
        'The example uses fixed public data. For private data, verify the session and check access to the requested board on the server before reading it. Only return fields this screen needs.',
        'Keep durable data in a database. A function instance can be reused or replaced. A variable in server memory cannot reliably hold a person’s progress.',
      ],
      example:
        "// api/summary.js, public demo data\nexport function GET() {\n  return Response.json({ open: 3, done: 7 })\n}\n\n// In the client, separately\n// const res = await fetch('/api/summary')\n// if (!res.ok) throw Error('Count unavailable')\n// const { open } = await res.json()",
      task: 'The team adds a private board ID to the request. A member can belong to one board and have no access to another. Where should the app enforce access?',
      options: [
        [
          'Inside the React route before it shows the heading.',
          'A direct call to the API skips the React route. The UI check can make navigation clearer, but the server still needs its own check.',
        ],
        [
          'Against the list of allowed IDs stored in the user’s browser.',
          'An ID from a browser is user input. The server must check membership independently.',
        ],
        [
          'On each server request, using verified membership for that board.',
          'Authentication identifies the person. Authorization checks whether they may read this board. Both matter.',
        ],
      ],
      correct: 2,
      hint: 'Imagine a request that never opens your React page.',
      takeaway: 'Verify access at the data boundary and send the smallest useful response.',
      challenge:
        'Write a tiny test plan for a private summary endpoint. Cover a member, a signed-out visitor and a person on another team.',
      model:
        'For an authorized member expect a summary with only the needed counts. With no session expect an authentication failure. With an unrelated account expect a forbidden or intentionally hidden response. Neither failure should include board data.',
      docs: 'https://vercel.com/docs/functions',
    }),
    decision({
      id: 'vercel-cache',
      title: 'Choose what to cache',
      minutes: 5,
      why: 'A public template gallery can load faster if visitors share a saved response. Personal progress belongs to one learner.',
      steps: [
        'A browser cache lives on the device. A content delivery network, or CDN, can reuse a response for many people near the same location.',
        'On a cacheable public response, `max-age` controls freshness in the browser. `s-maxage` can give the shared cache a different lifetime in seconds.',
        'Use `private, no-store` for sensitive personal responses and check authorization every time. A content hash in a file name makes long-lived static assets safer to update.',
      ],
      example:
        'Public templates, up to one minute old\nCache-Control: public, max-age=0, s-maxage=60\n\nPrivate practice report\nCache-Control: private, no-store\n\nFile with a content hash, app.5ab1.js\nCache-Control: public, max-age=31536000, immutable',
      task: 'The same /api/report URL returns different practice answers for every person. Nobody should retain a cached copy. Which policy fits?',
      options: [
        ['public, s-maxage=10', 'Even a short shared lifetime can expose someone else’s answers.'],
        [
          'private, no-store',
          'This rules out shared caching and tells caches to skip storage of the response. Access checks remain necessary.',
        ],
        [
          'private, max-age=300',
          'This allows storage in a private browser cache for repeat use. The requirement rules that out too.',
        ],
      ],
      correct: 1,
      hint: 'Consider who may reuse the response and whether any cache should store it.',
      takeaway: 'Decide who can see the data before deciding how long it may stay fresh.',
      challenge:
        'Set a cache rule for a public list that may be up to five minutes old. The browser should recheck it each time.',
      model:
        'For a cacheable public response, use Cache-Control: public, max-age=0, s-maxage=300. Recheck the response headers and actual freshness on the deployed route.',
      docs: 'https://vercel.com/docs/caching/cache-control-headers',
    }),
    decision({
      id: 'vercel-domain',
      title: 'Connect the right domain',
      minutes: 5,
      why: 'The deployment URL shows the new board, but the custom address still sends the team to the old app.',
      steps: [
        'A domain is a name. DNS tells browsers where to reach that name. The host then maps the incoming name to a project and deployment.',
        'Add the exact hostname to the intended Vercel project. At the DNS provider, use the records Vercel displays. A subdomain often uses a CNAME. Preserve unrelated mail and verification records.',
        'Wait for verification and the HTTPS certificate. Test the exact production address, follow redirects and check the rendered version. Verify access rules on that address too.',
      ],
      example:
        'Browser requests board.example.com\n  ↓ DNS lookup\nHosting network receives the request\n  ↓ match hostname to project\nProduction deployment\n  ↓ browser runs the app\nCheck the version and one real user flow',
      task: 'The custom address has valid HTTPS and opens an older app. The new deployment URL works. What is most useful to inspect first?',
      options: [
        [
          'Trace DNS, redirects and the project’s domain assignment.',
          'These checks trace the actual address to its owner and release. They can expose a stale alias or redirect.',
        ],
        [
          'Reissue the certificate on the old host.',
          'A valid certificate tells you HTTPS can connect. Replacing it does not select which app the host serves.',
        ],
        [
          'Rebuild the new deployment with no build cache.',
          'The new build already works at its own URL. First confirm that the custom address reaches that build.',
        ],
      ],
      correct: 0,
      hint: 'Trace the address from the browser to the deployment that actually served it.',
      takeaway: 'Check the address people use, the release behind it and the screen they see.',
      challenge:
        'Your private preview requires a login. How would you check that the production hostname is also protected?',
      model:
        'Check the deployment protection scope. Open the exact production URL in a signed-out private window and verify access is denied. Sign in as an authorized user and confirm the intended board loads.',
      docs: 'https://vercel.com/docs/domains/working-with-domains/add-a-domain',
    }),
    decision({
      id: 'vercel-observe',
      title: 'Trace errors and spending',
      minutes: 6,
      why: 'The dashboard says the deployment is ready. The board spins forever and function usage just jumped.',
      steps: [
        'Use build logs for install and compile errors. For a broken page after deploy, check the browser console and Network panel. Record the time, deployment, route, status and request ID if available.',
        'In Runtime Logs, filter to that deployment and path. Compare request count and duration before and after the release. Avoid logging personal content.',
        'Look for retries, requests on every render and unexpected traffic. Check usage by service. Budget alerts can arrive late. Limit repeat work in the app too.',
      ],
      example:
        'Browser network log for one click\n09:00:01  GET /api/summary  500\n09:00:01  GET /api/summary  500\n09:00:02  GET /api/summary  500\n\n# In the linked project\nvercel logs --environment production --since 1h',
      task: 'One click starts a repeating stream of failing requests. Which action reduces immediate harm and keeps evidence for the fix?',
      options: [
        [
          'Increase function timeouts and compare tomorrow’s bill.',
          'A longer timeout can tie up more work while the client keeps sending new requests.',
        ],
        [
          'Set a budget notification and wait until it triggers.',
          'An alert is useful for monitoring. It cannot reliably stop a loop as it starts.',
        ],
        [
          'Stop retries and trace one failed request in the logs.',
          'This cuts excess work and preserves a specific request for diagnosis. Offer a clear retry action after the loop stops.',
        ],
      ],
      correct: 2,
      hint: 'One click should have a bounded amount of work.',
      takeaway: 'Match browser behavior to server evidence and limit the work each action can trigger.',
      challenge: 'Design the error state for this card. Include a recovery action and a cost safeguard.',
      model:
        'Keep the last known count and label it as stale. Show “Couldn’t refresh” and a Retry button. Allow one in-flight request and cap automatic retries. Track requests per click after release.',
      docs: 'https://vercel.com/docs/logs/runtime',
    }),
    decision({
      id: 'vercel-rollout',
      title: 'Ship and recover safely',
      minutes: 9,
      why: 'A rollback can restore an earlier build quickly. It cannot automatically reverse every change made to the data behind that build.',
      steps: [
        'Before the release, identify the approved commit, audience, smoke test and last working deployment. A smoke test is a short check of a critical path.',
        'Use the project’s release process. After release, check the production domain and try that path with a test account. Compare errors with the usual rate.',
        'Check that the earlier build still works with current data and credentials. If it does, the release owner can use Instant Rollback to restore an eligible production deployment.',
        'Check the live user flow again. After a rollback, check how the project assigns domains before the next release.',
      ],
      example:
        'Release B changed the field name\nA reads          title\nB reads          name\nDatabase now     name only\n\nRolling back the website to A would leave\nA reading a field that no longer exists.',
      task: 'After the change above, cards fail to load. Version A needs title. Which recovery plan addresses the mismatch?',
      options: [
        [
          'Restore A and test whether the hosting rollback restored the database field too.',
          'A hosting rollback changes the served build. The external database still has the new shape.',
        ],
        [
          'Pause the rollout and test a compatible way to read the data first.',
          'A compatible API or forward fix can support both versions. Test it against current data and confirm the actual live path.',
        ],
        [
          'Redeploy A with the latest environment variables.',
          'New settings cannot restore a missing field unless the app already supports that mapping.',
        ],
      ],
      correct: 1,
      hint: 'List which pieces the host can restore and which live outside it.',
      takeaway: 'A release plan needs a working way back and a check that proves recovery.',
      challenge:
        'Write a five-line release plan for a new board search. Include a rollback trigger, owner and recovery check.',
      model:
        'Release owner checks the reviewed commit and preview. Test direct links and keyboard search. After release, check production with a test project. If search errors double for five minutes, the owner disables the feature or restores the compatible build. Repeat the search and confirm errors return to baseline.',
      docs: 'https://vercel.com/docs/instant-rollback',
    }),
  ],
}

const architecture = {
  id: 'architecture',
  title: 'System & platform design',
  summary:
    'Follow a user action through a whole system. Design for large lists, slow networks, concurrent edits and teams that share code.',
  milestone: 'Walk an interviewer through the design of a shared project board.',
  lessons: [
    decision({
      id: 'system-sources',
      title: 'Draw the data flow',
      minutes: 6,
      why: 'The card says “Done.” Its details panel still says “Open.” Drawing the path of one edit can reveal where the two views drifted apart.',
      steps: [
        'Start with one action. Draw the person, the controls, the state they change, the server and the saved record. Add arrows for what comes back.',
        'Give each fact one owner. Keep temporary UI state like an open menu nearby. Shared records live on the server, with a local copy for rendering. Put shareable filters in the URL when appropriate.',
        'Keep a selected ID. Derive the selected card and counts from current records, so a single edit can update both views.',
      ],
      example:
        'Click a card → selectedId → details panel\n                                   ↑\nAPI response → cards → list + count + details\n\nconst current = cards.find(c => c.id === selectedId)\nconst open = cards.filter(c => !c.done).length',
      task: 'The list gets fresh records from the server every minute. The details panel must track the selected card through renames and sorting. What should selection store?',
      options: [
        [
          'The card’s current position in the visible list.',
          'Sorting and filtering can put a different card at the same position.',
        ],
        [
          'The card’s stable ID.',
          'The lookup follows the same record through edits. Handle a missing match if the card was deleted.',
        ],
        [
          'A full copy of the selected card when the user clicks.',
          'That copy keeps its original title until another piece of code updates it.',
        ],
      ],
      correct: 1,
      hint: 'Which property can stay the same while every visible field changes?',
      takeaway: 'Store the minimum facts you need and calculate the rest from them.',
      challenge:
        'Place three facts in this system. The selected filter must survive a shared link. An open tooltip can vanish. An approved project title must reach every teammate.',
      model:
        'Put the non-sensitive filter in the URL, the tooltip flag in the component and the title in the shared database. Refresh the client’s copy after a successful edit.',
      docs: 'https://react.dev/learn/choosing-the-state-structure',
    }),
    decision({
      id: 'system-rendering',
      title: 'Choose where to render',
      minutes: 6,
      why: 'A public template gallery and a private project editor can live in the same product yet need very different first loads.',
      steps: [
        'Static generation prepares HTML ahead of time. It works well when visitors see the same content and updates can wait until the next build or refresh.',
        'Server rendering makes HTML for a request. It can include authorized data, with extra server work and careful cache rules. Hydration connects browser-side React events to existing HTML.',
        'Client rendering builds the interface in the browser. It suits frequent local edits. The initial view may have to wait for scripts and data. You can combine these approaches by route.',
      ],
      example:
        'Shared gallery\nbuild → HTML → CDN → first view\n\nPrivate server-rendered board\nrequest → check access → data → HTML → hydrate\n\nInteractive editor\napp shell → JS → fetch allowed data → edit locally',
      task: 'Everyone sees the same public examples. The team updates them weekly. People need readable examples before the JavaScript loads. Which simple starting point fits?',
      options: [
        [
          'Generate HTML on every request with a fresh database read.',
          'This can show readable HTML. It adds work on each visit for content that rarely changes.',
        ],
        [
          'Serve an empty root and fetch the examples when React mounts.',
          'The examples appear only after JavaScript starts and the fetch succeeds.',
        ],
        [
          'Publish HTML with the examples, then add interactive controls.',
          'Shared weekly content can be ready in the initial HTML. Rebuild when publishing a new version.',
        ],
      ],
      correct: 2,
      hint: 'Look at how often the content changes and when someone needs to read it.',
      takeaway:
        'Choose a rendering approach for each user flow based on freshness, privacy and loading time.',
      challenge:
        'Pick a rendering plan for a public article with a personal bookmark button. How do you keep the public part shareable?',
      model:
        'Generate the article as shared HTML. Load the personal bookmark state from a private endpoint after the user is identified. Keep the personalized response out of shared caches.',
      docs: 'https://web.dev/articles/rendering-on-the-web',
    }),
    decision({
      id: 'system-pages',
      title: 'Scale a list to 50,000 cards',
      minutes: 6,
      why: 'A board that feels instant with 20 cards can freeze a phone at 50,000. Data transfer and screen rendering are two different costs.',
      steps: [
        'Send the filter and sort to the server. Agree on a small page size, the fields each card needs and a stable order. Break equal timestamps with a unique ID.',
        'Ask the server for a cursor, a bookmark for the next page. Pass it back unchanged. When the filter changes, start again with no cursor.',
        'A Load more button keeps navigation predictable. If rendering becomes expensive, try virtualization. It mounts only the visible rows and a small buffer. Check keyboard focus, scrolling and assistive technology.',
      ],
      example:
        'GET /projects?status=open&limit=25\n\n{\n  "items": [{ "id": "p9", "title": "Launch" }],\n  "nextCursor": "pageKeyA"\n}\n\nGET /projects?status=open&limit=25&after=pageKeyA',
      task: 'A user searches all 50,000 projects. Only 25 are loaded. Which plan returns complete search results without downloading every record?',
      options: [
        [
          'Load the remaining pages in the background and filter locally.',
          'This downloads every record and may show misleading results until all pages arrive.',
        ],
        [
          'Use a virtualized list and apply the query to each visible page separately.',
          'Virtualization can reduce screen work. It cannot search records the browser never received.',
        ],
        [
          'Send the query to the server and request the first matching page.',
          'The server can search the entire authorized set and send a small slice. Reset the old cursor too.',
        ],
      ],
      correct: 2,
      hint: 'Which layer has access to all the records the person may search?',
      takeaway: 'Pagination reduces data transfer. Virtualization reduces mounted UI.',
      challenge:
        'Draft an API for the next page of open projects. What changes when the person switches to completed projects?',
      model:
        'GET /projects?status=open&limit=25&after=pageKeyA returns items and a next cursor. Switching to done clears the cursor and the old result set. Start at /projects?status=done&limit=25.',
      docs: 'https://docs.github.com/en/graphql/guides/using-pagination-in-the-graphql-api',
    }),
    decision({
      id: 'system-search-order',
      title: 'Handle out-of-order search',
      minutes: 6,
      why: 'Someone types “map.” The screen briefly looks right, then results for “ma” replace it. An older request finished last.',
      steps: [
        'Debouncing waits for a short typing pause before sending a request. That reduces traffic. Requests that already left can still arrive in any order.',
        'Give each search a sequence number. Accept results only when they match the newest request. Apply the same rule to errors and loading indicators.',
        'Use an `AbortController` to cancel work the browser no longer needs. In a component, keep the counter with that instance and clean up on unmount.',
      ],
      example:
        '// One search box. getMatches returns a promise.\nlet latest = 0\nasync function search(query) {\n  const mine = ++latest\n  try {\n    const rows = await getMatches(query)\n    if (mine === latest) show(rows)\n  } catch {\n    if (mine === latest) showError()\n  }\n}',
      task: 'Request 4 for “map” succeeds. Request 3 for “ma” fails a second later. What should the user see?',
      options: [
        [
          'Keep the “map” results visible with no error.',
          'Only request 4 owns the current screen. A separate diagnostic can still record unexpected failures safely.',
        ],
        [
          'A failure banner replacing the “map” results.',
          'The failed request belongs to an older query. The current results are still valid.',
        ],
        [
          'Automatically retry “ma” because it was the last response.',
          'An old retry adds traffic and can bring back results the person no longer wants.',
        ],
      ],
      correct: 0,
      hint: 'The last response to arrive may belong to the first thing the person typed.',
      takeaway: 'Use the newest intent to decide which request can change the screen.',
      challenge: 'Describe a repeatable test for this bug without waiting for a random network delay.',
      model:
        'Hold two test promises for “ma” and “map.” Resolve “map” first, then resolve “ma.” Assert that “map” stays visible. Repeat with the older response failing and check that no stale error appears.',
      docs: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController',
    }),
    decision({
      id: 'system-concurrency',
      title: 'Protect a teammate’s edit',
      minutes: 6,
      why: 'Two teammates edit the same project. The last person to save can accidentally erase a change they never saw.',
      steps: [
        'When reading the project, keep its version. A server can return a strong `ETag`, a label for that exact version.',
        'Send it back using `If-Match` on the update. The server checks the current version and writes the change as one atomic operation. A stale version can return `412 Precondition Failed`.',
        'Preserve the person’s draft. Show the latest saved version, explain the conflict and let them decide what to keep. If you updated the UI early, mark the change as pending until the server confirms.',
      ],
      example:
        'Both open project p9     ETag: "v7"\nJo saves first           now "v8"\n\nSam sends\nPATCH /projects/p9\nIf-Match: "v7"\n\nServer replies           412 Precondition Failed',
      task: 'Sam’s edit conflicts with Jo’s change to the same title. What protects both people’s work?',
      options: [
        [
          'Get Jo’s new version number and retry Sam’s save against it automatically.',
          'That bypasses the conflict and can overwrite Jo’s title without Sam seeing it.',
        ],
        [
          'Show Sam’s draft beside Jo’s saved title and ask Sam to choose.',
          'Sam can compare both values and intentionally save against the reviewed version.',
        ],
        [
          'Replace Sam’s draft with the latest server response.',
          'Jo’s work survives, but Sam loses the draft they might need to compare or merge.',
        ],
      ],
      correct: 1,
      hint: 'A real conflict needs both versions on screen before the next write.',
      takeaway: 'Use version checks to detect a conflict and a clear recovery path to resolve it.',
      challenge: 'Write the conflict message and two button labels a designer could put in the mockup.',
      model:
        '“Someone updated this project while you were editing. Your draft is still here. Compare the titles before saving.” Offer Compare titles and Keep editing.',
      docs: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match',
    }),
    decision({
      id: 'system-vitals',
      title: 'Find where the UI feels slow',
      minutes: 6,
      why: 'A page can load quickly yet feel awful to type in. Measure the part of the experience someone is complaining about.',
      steps: [
        'Largest Contentful Paint (LCP) tracks when the largest visible content appears. Interaction to Next Paint (INP) measures responsiveness. Cumulative Layout Shift (CLS) tracks unexpected movement.',
        'Check the 75th percentile for mobile and desktop separately. At that point, three quarters of measured visits did at least as well. Compare similar pages and time windows.',
        'Use a browser performance trace to inspect a slow interaction. Look for long JavaScript tasks, expensive layout or too many mounted cards. Change one thing and measure again.',
      ],
      example:
        'Metric    Good target     Mobile p75\nLCP       ≤ 2.5 s         1.9 s\nINP       ≤ 200 ms        410 ms\nCLS       ≤ 0.1           0.03\n\nTrace from one keypress in the filter\nJS 280 ms (sort + 4,000 card updates) → layout 100 ms → paint',
      task: 'The trace above shows a costly sort and 4,000 card updates on every keypress. Which experiment best targets the weak metric?',
      options: [
        [
          'Reuse the sort, show fewer cards and measure typing latency again.',
          'INP is the weak metric. This cuts work on the interaction path. Check the trace and then compare real-user results.',
        ],
        [
          'Compress the hero image to improve initial loading.',
          'That can help LCP. The evidence points to expensive typing interactions.',
        ],
        [
          'Reserve fixed image dimensions to prevent layout jumps.',
          'This helps visual stability. The CLS reading is already within the target.',
        ],
      ],
      correct: 0,
      hint: 'Which metric measures the wait between input and visual feedback?',
      takeaway: 'Pair field measurements with a trace of the exact interaction before optimizing.',
      challenge:
        'Explain the sample readings to a product manager. Say which experience you would improve first and how you would check progress.',
      model:
        'The page appears quickly and stays steady. The delay happens while someone types in the filter. I’d reduce the work done on each filter change, replay the slow interaction and compare the mobile 75th percentile with our 200 ms target.',
      docs: 'https://web.dev/articles/vitals',
    }),
    decision({
      id: 'system-platform',
      title: 'Design a shared platform',
      minutes: 6,
      why: 'Six teams use your search component. A tiny change to one callback could break six release schedules.',
      steps: [
        'A platform gives teams a supported way to solve a repeated problem. Keep common behavior like labels, clear actions and focus in the shared component. Let each product own its data and ranking.',
        'Write down the public contract. Include props, callback values, events, keyboard behavior and error handling. Test those promises against a real consumer.',
        'For a stable library using semantic versioning, fixes use a patch, compatible additions a minor release and incompatible changes a major release. Give teams an example, migration path and support window.',
      ],
      example:
        "Today, v2.4.0\nonChange('map')\n\nProposed replacement\nonChange({ query: 'map', source: 'keyboard' })\n\nCompatible transition\nKeep onChange(text) and add optional onSearch(info).",
      task: 'The team must release the richer search event this week. Consumers cannot all migrate this week. Which plan respects the contract?',
      options: [
        [
          'Add an optional callback in v2.5.0, test both and plan the old callback’s retirement.',
          'Existing apps keep working. New consumers can opt in and teams have time to migrate before a breaking release.',
        ],
        [
          'Replace the string with an object in v2.4.1 and update docs.',
          'A patch release promises compatibility. Calling string methods on the new object can break production.',
        ],
        [
          'Publish v3 with only the new callback and require all consumers to upgrade immediately.',
          'The major version signals the break, but immediate upgrades conflict with the teams’ release constraints.',
        ],
      ],
      correct: 0,
      hint: 'An existing consumer should still work if it takes the new compatible release unchanged.',
      takeaway: 'Treat a shared component’s behavior as a promise to other teams.',
      challenge:
        'Define one capability you would keep shared and one you would leave to each product. Explain why.',
      model:
        'The platform owns accessible labels and focus on clear so every app inherits a tested keyboard path. Each product owns ranking because search relevance depends on that product’s users and data.',
      docs: 'https://semver.org/',
    }),
    decision({
      id: 'system-interview',
      title: 'Run a design interview',
      minutes: 12,
      why: '“Design a project board” can feel impossibly broad. A clear sequence lets an interviewer see how you decide what matters.',
      steps: [
        'Ask who uses it, the critical action, expected volume and what “fast” means. Agree on one main flow and one hard case. State assumptions out loud.',
        'Sketch the UI and data path. Name what lives in the URL, browser and database. Walk one request through access checks, data, rendering, errors and recovery.',
        'Explain a tradeoff and a measurable goal. A service level objective is a target over time, such as 99.9% of valid saves succeeding over 28 days. Define which attempts count and how you would measure them.',
      ],
      example:
        '30-minute practice plan\n 0–4   ask about audience, scale and success\n 4–9   sketch components and ownership\n 9–16  trace search and save through the API\n16–24  handle slow responses and edit conflicts\n24–28  discuss speed, reliability and tradeoffs\n28–30  summarize and name the next experiment',
      task: 'The board has 50,000 projects, 30 regular editors and no need for live collaboration. Which first design fits the brief?',
      options: [
        [
          'Download all projects on load and add local fuzzy search for instant filtering.',
          'A full download burdens slower devices and can go stale. It needs stronger evidence about offline needs and payload size.',
        ],
        [
          'Start with a live socket for every edit and a separate service per component.',
          'Live collaboration may justify extra machinery later. This design spends complexity before solving the main search and edit needs.',
        ],
        [
          'Return search results in pages from the server and use versioned saves.',
          'This directly covers data volume, simultaneous edits and recovery. Add live updates if the collaboration needs change.',
        ],
      ],
      correct: 2,
      hint: 'Match complexity to the stated requirements. Name one condition that would change your choice.',
      takeaway: 'Start with the user flow, trace one request and defend a measurable tradeoff.',
      challenge:
        'Give a 90-second design answer. Include the UI tree, one endpoint, keyboard behavior, a failure path and the metric that would make you revisit the design.',
      model:
        'I’d clarify access and freshness, then draw Board with Search, Results and Details. Keep the filter in the URL and selection by ID. GET /projects accepts a query and cursor after checking membership. Keep focus in search and announce the result count. Ignore stale responses and preserve the last results on failure. Version saves and keep drafts on conflict. Compare mobile interaction time and failed saves after release. If several editors need updates within seconds, I’d evaluate live events.',
      docs: 'https://www.atlassian.com/incident-management/kpis/sla-vs-slo-vs-sli',
    }),
  ],
}

const leadership = {
  id: 'leadership',
  title: 'Leadership & management',
  summary:
    'Practice the conversations behind a release. Set priorities, coach people, hire fairly and guide a team through an incident.',
  milestone: 'Lead a release incident from the first update through the follow-up.',
  lessons: [
    decision({
      id: 'lead-prioritize',
      title: 'Choose what ships first',
      minutes: 5,
      why: 'Your team has one engineering week left. Product wants a new filter, Design wants polish and Support has a list of blockers.',
      steps: [
        'Write the user outcome in one line. Ask who is blocked, how often it happens and whether a workaround exists. Mark any commitments and deadlines.',
        'Estimate the effort and name what is still uncertain. Choose the smallest useful piece that solves the most important problem. Leave room for verification.',
        'Tell partners what will move, why, who owns it and when you will revisit the deferred work.',
      ],
      example:
        'Goal: every invited teammate can save a project\nCapacity: 5 days including checks\n\nKeyboard users cannot save      2 days\nRequested filter preset         3 days\nCard animation polish           2 days\nKeyboard and release checks     1 day',
      task: 'The keyboard bug blocks a core action with no workaround. The preset estimate is uncertain. Which commitment best protects the goal?',
      options: [
        [
          'Fix and verify keyboard saving. Use any time left to refine the preset estimate.',
          'This restores access, protects time for checks and gives the next planning discussion better evidence.',
        ],
        [
          'Commit to the fix and preset. Test them at the beginning of the next release.',
          'The estimate uses all five days before verification. The team cannot confirm that the blocker is gone.',
        ],
        [
          'Ship polish and the preset together because those requests reach more people.',
          'Reach matters, but frequency alone misses the cost of completely blocking a group of users.',
        ],
      ],
      correct: 0,
      hint: 'Who cannot finish the job at all? How will you know they can finish after the fix?',
      takeaway: 'Tie scope to a user outcome, reserve time for checks and explain what moves.',
      challenge:
        'Write a three-sentence update to Product and Design. Give the tradeoff, next date and decision owner.',
      model:
        'We’re fixing keyboard saving first because some teammates cannot finish a project. I’ll own the release check and use the remaining time to test the filter estimate. On Friday I’ll bring the revised schedule for the preset and animation.',
      docs: 'https://www.atlassian.com/team-playbook/plays/prioritization-matrix',
    }),
    decision({
      id: 'lead-align',
      title: 'Resolve a design disagreement',
      minutes: 6,
      why: 'Design wants instant filtering. Engineering worries about network load. The team has discussed this twice without reaching a decision.',
      steps: [
        'Ask each person which outcome they are protecting. Turn both concerns into constraints that can be tested.',
        'Pick a driver to gather evidence and an approver who can decide. Invite relevant contributors and tell affected teams when the decision lands. This is the DACI approach.',
        'Compare two options using the same measures. Record the choice, deadline and evidence that would reopen the decision.',
      ],
      example:
        'Option A   filter on each key\nOption B   show typing now, search after a pause\n\nMeasure both on a slow phone\n• time until the typed letter appears\n• time until correct results appear\n• requests per completed query',
      task: 'The beta is two weeks away. You can test both options tomorrow. Which meeting plan is most likely to produce a defensible choice?',
      options: [
        [
          'Ask each discipline to vote on the prototype it prefers.',
          'A vote can reveal preferences. It gives little information about delayed results or network load.',
        ],
        [
          'Have Design pick the UI now and Engineering tune it after launch.',
          'These choices interact. The time to results and the number of requests both shape the experience.',
        ],
        [
          'Agree on measures, test both and name a Friday decision owner.',
          'This gives each concern a fair test, a decision owner and a deadline.',
        ],
      ],
      correct: 2,
      hint: 'Define the tradeoff, the evidence and the person responsible for deciding.',
      takeaway: 'Translate discipline-specific concerns into a shared test and a clear decision.',
      challenge: 'Explain debouncing to a marketing partner in two sentences. Avoid technical terms.',
      model:
        'The letters appear as soon as you type. We wait for a tiny pause before asking for matches, so a quick burst of typing can use one search and still feel responsive.',
      docs: 'https://www.atlassian.com/team-playbook/plays/daci',
    }),
    decision({
      id: 'lead-feedback',
      title: 'Give feedback people can use',
      minutes: 6,
      why: 'A teammate keeps merging component changes before Design sees them. A vague reminder to “collaborate more” is hard to act on.',
      steps: [
        'Choose a private conversation. Describe a specific situation, the behavior you observed and its impact. Keep guesses about motives out of the opening.',
        'Ask what happened from their perspective. Listen for missing context, unclear expectations or a process that broke down.',
        'Agree on one observable change, your part in supporting it and a time to check whether it helped.',
      ],
      example:
        'Situation   Tuesday’s search review\nBehavior    The change merged before the preview arrived.\nImpact      Design caught the missing empty state after release.\nQuestion    What happened between the review and merge?',
      task: 'The engineer says design reviews often take three days and nobody owns the queue. What is the strongest next step?',
      options: [
        [
          'Repeat the review rule and ask the engineer to send more reminders.',
          'This clarifies the rule but leaves the unowned queue in place.',
        ],
        [
          'Take over every design review yourself for the foreseeable future.',
          'You could unblock one release, but every future review would depend on your availability.',
        ],
        [
          'Name a reviewer, set a response window and agree on how to escalate delays.',
          'The engineer has a clear expectation, and you have a process problem to help solve.',
        ],
      ],
      correct: 2,
      hint: 'Give both people something specific to change and agree on a follow-up.',
      takeaway: 'Describe what happened, ask for context and make the next behavior clear.',
      challenge: 'Give specific positive feedback to an engineer who caught a keyboard trap before launch.',
      model:
        'In yesterday’s preview you tried Shift+Tab from the first dialog control and showed us focus escaping behind it. That let us fix the issue before launch. Could you show that check at our next review so others can use it too?',
      docs: 'https://www.ccl.org/articles/leading-effectively-articles/closing-the-gap-between-intent-vs-impact-sbii/',
    }),
    decision({
      id: 'lead-one-on-one',
      title: 'Run a useful 1:1',
      minutes: 5,
      why: 'A strong engineer says they want to grow but spends every meeting reciting ticket status. You need space for a different conversation.',
      steps: [
        'Keep a private shared agenda. Move routine project updates to an appropriate team channel. Invite the engineer to pick the first topic.',
        'Ask for a recent moment when they wanted more ownership. Find out whether they want you to listen, coach or remove a blocker.',
        'Choose one small stretch assignment and a support plan. Write down who owns the next action. Start the next meeting by checking it.',
      ],
      example:
        '25-minute 1:1\n 0–5    How are things going? What matters today?\n 5–15   Talk through one hard moment.\n15–21   Pick a skill and a chance to practice it.\n21–25   Agree on next steps and support.',
      task: 'An engineer wants to lead a design critique but worries about presenting to senior partners. What helps them practice with support?',
      options: [
        [
          'Rehearse together, let them lead one section and debrief.',
          'This gives real ownership, a low-risk practice run and a chance to learn afterward.',
        ],
        [
          'Present their ideas yourself and send them the recording afterward.',
          'They can learn by watching, but they asked for a chance to practice leading.',
        ],
        [
          'Let them lead the full executive review tomorrow with no rehearsal.',
          'A bigger assignment can help later. This skips the chance to agree on scope and support.',
        ],
      ],
      correct: 0,
      hint: 'Pair a real opportunity with a manageable challenge and a feedback loop.',
      takeaway: 'Leave a 1:1 with an action that matters to the person and a commitment you will keep.',
      challenge:
        'Write one open question and one commitment you could offer an engineer who wants broader influence.',
      model:
        'Which decision did you wish you could have shaped this month? I’ll introduce you to the design lead and make room for you to present one tradeoff at our next planning session.',
      docs: 'https://handbook.gitlab.com/handbook/leadership/1-1/',
    }),
    decision({
      id: 'lead-delegate',
      title: 'Delegate a decision',
      minutes: 5,
      why: 'An engineer owns the component migration on paper, but every detail still waits for your approval.',
      steps: [
        'Name the outcome and the choices the engineer owns. Separate decisions they can make alone from risks that need a partner or an escalation.',
        'Agree on a realistic checkpoint and the evidence you need there. Say how much time and support are available.',
        'When they bring a dilemma, ask for their recommendation and tradeoff. Step in when an agreed limit is crossed or they ask for help.',
      ],
      example:
        'Owner     Engineer leading the pilot\nOutcome   Move two forms to the shared field\nOwns      Order of migration and internal code\nConsult   Design on visual changes\nEscalate  Breaking API changes or a missed deadline\nCheck     Thursday demo with keyboard results',
      task: 'The engineer wants to change migration order. Both forms still fit the deadline and the API stays stable. What do you do?',
      options: [
        [
          'Ask for a separate approval document for this change of order.',
          'The agreed decision belongs to the engineer. Extra approval would muddy ownership.',
        ],
        [
          'Let the engineer decide. Ask what they learned at the Thursday demo.',
          'This stays within the agreed boundaries. You can coach the reasoning without taking the choice away.',
        ],
        [
          'Take back the schedule so the engineer can focus on code.',
          'This removes a planning decision they were trusted to make and gives you more coordination work.',
        ],
      ],
      correct: 1,
      hint: 'Read the “Owns” and “Escalate” lines again.',
      takeaway: 'Make authority, constraints and the next checkpoint explicit.',
      challenge:
        'Delegate a two-week trial of an AI review tool. Include privacy boundaries and a success measure.',
      model:
        'You own a two-week pilot on approved synthetic examples. Pick the review workflow and compare time and missed defects against a manual pass. Escalate any request for private code, new permissions or spending. Bring results and one failed example to Friday’s review.',
      docs: 'https://handbook.gitlab.com/handbook/leadership/effective-delegation/',
    }),
    decision({
      id: 'lead-hiring',
      title: 'Build a fair interview rubric',
      minutes: 6,
      why: 'One interviewer likes polish. Another wants clean code. Unless the team agrees on evidence, a candidate can receive wildly different scores for the same work.',
      steps: [
        'Choose a job skill and design a realistic task that reveals it. Tell candidates the format, time limit, available tools, AI rules and how to request accommodations.',
        'Use consistent core prompts and scoring criteria. Describe what each score looks like in observable behavior. Separate interaction design, implementation and explanation.',
        'Record evidence and score independently before the group discussion. Distinguish a skill the candidate did not demonstrate from a skill the exercise never tested.',
      ],
      example:
        'Skill: keyboard interaction in a modal\n1   Keyboard path breaks, even after a cue\n2   Repairs the keyboard path after a cue\n3   Verifies open, cycle, Escape and return alone\n—   No opportunity to observe this skill',
      task: 'A candidate explains focus return well and builds a working dialog. The interviewer ends the task before any keyboard test. How should you score the verification skill above?',
      options: [
        [
          'Mark verification unobserved. Score the explanation separately.',
          'The candidate never got to show verification. Their explanation provides evidence for a different dimension.',
        ],
        [
          'Give a 3 for explaining how to verify that keyboard focus returns.',
          'The top score requires independent verification. An explanation alone cannot demonstrate that behavior.',
        ],
        [
          'Give a 1 because the candidate never showed the complete path.',
          'The lowest score requires an observed failure after a cue. The exercise ended before that evidence could exist.',
        ],
      ],
      correct: 0,
      hint: 'Look at what the exercise actually gave this person the chance to show.',
      takeaway: 'Score job-related evidence against agreed criteria and document gaps honestly.',
      challenge:
        'Write a short rubric for reviewing AI-generated frontend code. Include one concrete signal for each of three scores.',
      model:
        '1 accepts a patch despite a demonstrated failing case. 2 identifies and repairs the issue after a prompt. 3 independently reproduces the failure, corrects it and adds a regression check. Record “unobserved” if the exercise ends before review.',
      docs: 'https://www.opm.gov/policy-data-oversight/assessment-and-selection/structured-interviews/',
    }),
    decision({
      id: 'lead-adoption',
      title: 'Earn design system adoption',
      minutes: 6,
      why: 'The component library has 60 components. Product teams still copy old fields because migration takes too long and nobody knows who handles a bug.',
      steps: [
        'Talk to two teams about a recent task. Watch someone install the shared field. Note where they lose time and what their existing field does better.',
        'Pilot one common flow. Provide a before-and-after example, a migration guide, a support owner and a way to propose changes.',
        'Measure real use and outcomes. Define the eligible screens, count how many migrated and track time or defects alongside adoption. Include a quality check so a higher number cannot hide worse behavior.',
      ],
      example:
        'Two-team pilot over one month\nEligible forms               20\nUsing the shared field       12  → 60%\nMedian build time            3 h → 2 h\nKeyboard regressions         0   → 2',
      task: 'Adoption is up and build time is down, but two forms now fail keyboard checks. How should you proceed?',
      options: [
        [
          'Expand immediately and collect accessibility fixes in the next quarter.',
          'More teams would inherit a known usability problem, making it harder to fix across many releases.',
        ],
        [
          'Replace the shared field with local copies for every team.',
          'First isolate whether the issue is in the component or the integration. The pilot gives you evidence about both.',
        ],
        [
          'Pause expansion, find and fix the cause, then retest the pilot.',
          'This protects users and tests whether the time saving survives a complete, accessible implementation.',
        ],
      ],
      correct: 2,
      hint: 'Pair the adoption metric with a quality measure that can stop the rollout.',
      takeaway: 'Make the shared path easier to use and prove it improves the experience.',
      challenge:
        'Pitch a one-month pilot to a product manager who fears a slower roadmap. Include a stop condition.',
      model:
        'Let’s migrate the next two planned forms instead of reopening the whole product. My team will pair on the first one and own shared bugs. We’ll compare build time and keyboard checks against recent forms. If either form loses keyboard access, we’ll stop expansion until the fix passes.',
      docs: 'https://designsystem.digital.gov/maturity-model/',
    }),
    decision({
      id: 'lead-incident',
      title: 'Lead a release incident',
      minutes: 10,
      why: 'A shared update broke saving across several teams. People need a clear owner, an immediate recovery path and an honest update while the cause is still uncertain.',
      steps: [
        'Name an incident lead, a technical responder and a communications owner. Keep a shared timeline. State the observed impact, what is unknown and when the next update will arrive.',
        'Reduce harm first. Pause the rollout and choose a reversible mitigation. Check data compatibility, then verify the actual user path and the error rate after the change.',
        'After recovery, review the timeline and contributing conditions without blaming a person. Assign a specific prevention task, owner, due date and a check that proves the change works.',
      ],
      example:
        '09:05  New form library released to two teams\n09:10  Failed saves rise from 1% to 18%\n09:12  Support reproduces on mobile\n09:14  Rollout paused. Cause still under review.\n09:25  Next update due',
      task: 'You are the incident lead at 09:15. The prior form library still works with the current API. What is the best next move?',
      options: [
        [
          'Wait for a full root-cause report before changing anything.',
          'While the team investigates, people continue losing the ability to save. A compatible mitigation is available.',
        ],
        [
          'Restore the prior version, share impact and verify mobile saves.',
          'This separates recovery work from communication and ties the all-clear to observed user behavior.',
        ],
        [
          'Roll back and immediately announce recovery when the deploy turns green.',
          'A completed deployment is one signal. Users may still have a broken page or stale assets.',
        ],
      ],
      correct: 1,
      hint: 'What can the team safely do now? Which evidence would let you say that saving works again?',
      takeaway: 'Lead with impact, give each role an owner and verify recovery through the user flow.',
      challenge:
        'Write the 09:15 stakeholder update and a follow-up task for the review. Avoid claiming a cause you have not proven.',
      model:
        'At 09:10 failed saves rose from 1% to 18%. We reproduced the issue on mobile. The rollout is paused and the release engineer is restoring the previous compatible version. We’ll check mobile saves and the failure rate, then update you at 09:25. Follow-up: the form team will add a mobile save test by Friday and replay it against the failing build to verify it catches the issue.',
      docs: 'https://www.atlassian.com/incident-management/incident-response',
    }),
  ],
}

export default [workflow, vercel, architecture, leadership]
