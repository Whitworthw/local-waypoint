import { decision } from './workshop.js'

// Checked against Vercel's documentation in December 2026.
// Limits, plans and beta labels change. Keep numbers out of the graded answers.
const docs = (path) => 'https://vercel.com/docs/' + path

const platform = {
  id: 'platform',
  since: '3.2.0',
  title: 'Vercel caching, compute & data',
  summary:
    'Choose how each page renders, where code runs and where data lives. Practice cache rules, background work and scheduled jobs.',
  milestone: 'Match each part of a product to the right Vercel capability.',
  lessons: [
    decision({
      id: 'platform-rendering',
      title: 'Pick a rendering strategy',
      minutes: 6,
      why: 'A store has 40,000 product pages. Prices change a few times a day, and rebuilding the whole site for each change takes too long.',
      steps: [
        'A static page is built once and served from the CDN. It is fast, but a content change needs a new build.',
        'A dynamic page runs a function on each request. Use it when the response depends on the person or must be current.',
        'Incremental Static Regeneration, or ISR, serves a saved page and refreshes it in the background. Your framework must support it, as Next.js, SvelteKit, Nuxt and Astro do.',
      ],
      example:
        '// Next.js App Router, app/products/[id]/page.jsx\nexport const revalidate = 3600   // refresh at most hourly\n\n// First visit after an hour\n// 1. visitor gets the saved page now\n// 2. Vercel regenerates it in the background\n// 3. later visitors get the new page',
      task: 'Product pages look the same to everyone, and a price may be up to an hour old. The cart is personal. Which plan fits?',
      options: [
        [
          'Build every product page and the cart as static files.',
          'Each price change would need a full build, and a shared static file cannot hold one person’s cart.',
        ],
        [
          'Render product pages and the cart fresh on every request.',
          'This works, but it runs a function for thousands of identical pages that could come from the cache.',
        ],
        [
          'Use ISR for product pages and render the cart per request.',
          'Visitors share saved product pages that refresh within the allowed hour. The cart stays personal and current.',
        ],
      ],
      correct: 2,
      hint: 'Ask two questions of each page. Is it the same for everyone? How old may it be?',
      takeaway: 'Choose rendering page by page, based on who sees it and how fresh it must be.',
      challenge:
        'A background refresh fails because the pricing service is down. What do visitors see, and what would you monitor?',
      model:
        'Vercel keeps serving the last good page and retries soon after. Shoppers can still browse, but prices may be out of date. I would alert on failed refreshes and confirm the price again at checkout.',
      docs: docs('incremental-static-regeneration'),
    }),
    {
      id: 'platform-tags',
      mode: 'js',
      title: 'Tag a cached response',
      minutes: 8,
      why: 'One product appears on several cached pages. A tag lets you refresh all of them when the product changes.',
      steps: [
        '`Vercel-CDN-Cache-Control` sets how long Vercel’s CDN may keep a response. It leaves the browser’s own cache rule alone.',
        '`Vercel-Cache-Tag` takes a list separated by commas. Give each response a narrow tag for the item and a broad tag for the group.',
        'Tags do not turn caching on. Personal responses need `private, no-store` and no shared cache header.',
      ],
      example:
        "// An article response, cached for ten minutes\nreturn Response.json(article, {\n  headers: {\n    'Vercel-CDN-Cache-Control': 'public, max-age=600',\n    'Vercel-Cache-Tag': 'article-8,articles'\n  }\n})",
      task: 'Finish cacheHeaders. A public product is cached on the CDN for 3600 seconds with the tags product-ID and products, in that order. A personal response returns only Cache-Control set to private, no-store.',
      starter:
        "function cacheHeaders({ id, personal }) {\n  return {\n    'Vercel-CDN-Cache-Control': 'public, max-age=3600',\n    'Vercel-Cache-Tag': 'products'\n  }\n}\n\nconst result = cacheHeaders({ id: 42, personal: false })",
      solution:
        "function cacheHeaders({ id, personal }) {\n  if (personal) return { 'Cache-Control': 'private, no-store' }\n  return {\n    'Vercel-CDN-Cache-Control': 'public, max-age=3600',\n    'Vercel-Cache-Tag': `product-${id},products`\n  }\n}\n\nconst result = cacheHeaders({ id: 42, personal: false })",
      tests: [
        [
          'A public product has its own tag and the group tag',
          'cacheHeaders({id:7,personal:false})["Vercel-Cache-Tag"].split(",").map(s=>s.trim()).join("|") === "product-7|products"',
        ],
        [
          'A public product is cached on the CDN for an hour',
          '/public/.test(cacheHeaders({id:7,personal:false})["Vercel-CDN-Cache-Control"]) && /(max-age|s-maxage)=3600\\b/.test(cacheHeaders({id:7,personal:false})["Vercel-CDN-Cache-Control"])',
        ],
        [
          'A personal response is never stored',
          '/private/.test(cacheHeaders({id:7,personal:true})["Cache-Control"]) && /no-store/.test(cacheHeaders({id:7,personal:true})["Cache-Control"])',
        ],
        [
          'A personal response has no shared cache header or tag',
          'Object.keys(cacheHeaders({id:7,personal:true})).join() === "Cache-Control"',
        ],
      ],
      hint: 'Handle the personal response first and return early. Then build the item tag with a template literal.',
      takeaway:
        'Use a narrow tag for one item, a broad tag for the group and no shared cache for personal data.',
      docs: docs('caching/cdn-cache/purge'),
    },
    decision({
      id: 'platform-purge',
      title: 'Refresh the cache under load',
      minutes: 6,
      why: 'An editor fixes a typo in a product name during the busiest hour of a sale. The change should appear soon without slowing the site.',
      steps: [
        'Invalidating a tag marks its responses as stale. The next visitor gets the saved copy while Vercel refreshes it in the background.',
        'Deleting a tag removes the saved copy. The next visitor waits for a new response, and many visitors at once can overload the source.',
        'Purge the narrowest tag that covers the change. One product rarely justifies refreshing the whole catalog.',
      ],
      example:
        '# In the linked project\nvercel cache invalidate --tag article-8\n\n# Visitors wait for a fresh copy after this one\nvercel cache dangerously-delete --tag article-8',
      task: 'Product 42 appears on six cached pages. The typo is harmless, and thousands of people are on the site. What should you run?',
      options: [
        [
          'Invalidate the product-42 tag and let the pages refresh.',
          'Only the six affected pages refresh. Visitors keep getting fast responses while that happens.',
        ],
        [
          'Delete the products tag so no page can show the old name.',
          'This drops every product at once. Many visitors would wait while the database rebuilds the whole catalog.',
        ],
        [
          'Redeploy the site so every page starts with an empty cache.',
          'A build is slow for a one-word change, and the new deployment has to fill its cache during the rush.',
        ],
      ],
      correct: 0,
      hint: 'A few more seconds of the old name are fine. A slow checkout is not.',
      takeaway: 'Invalidate a narrow tag by default. Delete only when nobody may see the old copy again.',
      challenge:
        'A page exposes a customer’s phone number by mistake. Would you still invalidate? Explain the order of your steps.',
      model:
        'No. Invalidating could show the old copy one more time. I would fix the source first, then delete the tag, check the page in a signed-out window and look for other pages that share the data.',
      docs: docs('caching/cdn-cache/purge'),
    }),
    decision({
      id: 'platform-images',
      title: 'Optimize the right images',
      minutes: 5,
      why: 'A gallery sends 4 MB photos to phones. Someone turns on optimization for every image, including tiny icons, and usage climbs.',
      steps: [
        'Image Optimization resizes an image, converts it to a modern format and caches each version on the CDN.',
        'Large photos and user uploads benefit most. Skip icons under 10 KB, SVG files and animated GIFs.',
        'Allow only the image sources you use. A broad pattern lets other people’s images run through your project.',
      ],
      example:
        "// next.config.js\nmodule.exports = {\n  images: {\n    remotePatterns: [{\n      protocol: 'https',\n      hostname: 'images.example.com',\n      pathname: '/team-7/**'\n    }]\n  }\n}",
      task: 'A page has large uploaded photos on a shared image host and a row of 2 KB SVG icons. Which setup fits?',
      options: [
        [
          'Optimize the photos and icons, and allow every path on the shared image host.',
          'The icons gain nothing. Anyone with an account on that host could run images through your project.',
        ],
        [
          'Optimize the photos, limit the path to your account and serve icons as they are.',
          'The photos shrink for each screen size. The narrow path blocks strangers’ images, and the icons are already small.',
        ],
        [
          'Serve the original photos and icons, and give both a long browser cache lifetime.',
          'A long cache helps on a second visit. The first visit on a phone still downloads every full-size photo.',
        ],
      ],
      correct: 1,
      hint: 'Decide separately which files benefit and which sources you trust.',
      takeaway: 'Optimize large images from sources you control, and leave small vector files alone.',
      challenge:
        'You replaced a remote photo at the same URL, but the old one still appears after a redeploy. Explain why and name a fix.',
      model:
        'A redeploy does not clear optimized versions of a remote image. I would invalidate the cache for that source image, then check the page. Giving each new upload its own file name prevents the problem.',
      docs: docs('image-optimization'),
    }),
    decision({
      id: 'platform-routing',
      title: 'Use a rule or run code',
      minutes: 6,
      why: 'The team put every redirect into middleware. Now code runs for each image, font and page before the cache is even checked.',
      steps: [
        'If a pattern can describe the decision, use a redirect or rewrite rule in `vercel.json`. The CDN applies it without running your code.',
        'Routing Middleware runs your code before the cache lookup. Use it for logic a rule cannot express, such as verifying a signed token.',
        'Without a matcher, middleware runs on every request, including static files. List only the paths that need it.',
      ],
      example:
        '{\n  "redirects": [\n    {\n      "source": "/help/:path*",\n      "destination": "/support/:path*",\n      "permanent": true\n    }\n  ]\n}',
      task: 'Old /blog links should move to /articles. Pages under /account need a signed session token verified before they load. What do you set up?',
      options: [
        [
          'A redirect rule for /blog and middleware that matches only /account paths.',
          'The CDN handles the pattern without code. Token verification runs only where it is needed.',
        ],
        [
          'One middleware function that runs on every path and handles both jobs.',
          'It would work, but it adds code to every request. The blog move is a simple pattern that needs none.',
        ],
        [
          'Two rules in vercel.json, with /account checking that a session cookie exists.',
          'A rule can see that a cookie is present. It cannot tell a valid token from an expired or forged one.',
        ],
      ],
      correct: 0,
      hint: 'Which job needs to verify something, and which only needs to match a path?',
      takeaway: 'Use a rule for a pattern and matched middleware for logic.',
      challenge:
        'Should /api/account trust that middleware already checked the session? Give your answer and one test.',
      model:
        'No. The API should verify the session and the person’s access where it reads the data, in case a matcher misses a path. I would call the API directly with no session and expect it to refuse.',
      docs: docs('routing-middleware'),
    }),
    decision({
      id: 'platform-fluid',
      title: 'Find data shared by accident',
      minutes: 7,
      why: 'Two people load their dashboards at the same moment. One of them briefly sees the other person’s name.',
      steps: [
        'With Fluid compute, one function instance can handle several requests at once. This cuts cold starts and time spent idle.',
        'A variable outside the handler belongs to the instance, so requests can share it. Database clients and public settings are fine there.',
        'Anything about one person belongs inside the handler. While one request waits at an `await`, another can change shared variables.',
      ],
      example:
        'let user                          // shared by the instance\n\nexport async function GET(request) {\n  user = await getUser(request)   // request A, then B\n  const items = await getItems(user.id)\n  return Response.json({ name: user.name, items })\n}',
      task: 'In the example, request B sets user while request A waits for getItems. What is the right fix?',
      options: [
        [
          'Set user back to null after each response is sent.',
          'The two requests still overlap, so B can replace the value while A waits. Clearing it can also break B.',
        ],
        [
          'Add more memory so each request gets its own instance.',
          'Memory size does not promise one request per instance. The shared variable is still a bug.',
        ],
        [
          'Declare user inside GET so each request has its own.',
          'A local variable belongs to one call. Overlapping requests can no longer read or replace each other’s user.',
        ],
      ],
      correct: 2,
      hint: 'Look at where the variable is declared and how many requests can reach it.',
      takeaway: 'Share connections across requests. Keep each person’s data inside the handler.',
      challenge: 'Describe a test that would catch this bug before release.',
      model:
        'Send two requests at the same time as different test users and add a short delay to the items query. Repeat many times and check that each response holds only its own user’s name and items.',
      docs: docs('fluid-compute'),
    }),
    decision({
      id: 'platform-region',
      title: 'Move code closer to data',
      minutes: 6,
      why: 'Visitors in Paris wait on a page even though the database is in nearby Frankfurt. The function runs in Washington, D.C., the default for new projects.',
      steps: [
        'Every query is a round trip between the function and the database. Queries that run one after another add up.',
        'Choose a function region near the data it reads most. You can set a default for the project and override it for one function.',
        'Static files already come from a CDN location near the visitor. The function region affects code that runs on a request.',
      ],
      example:
        'Example round trips\nParis → Washington: 80 ms\nWashington → Frankfurt: 90 ms\nParis → Frankfurt: 10 ms\nInside Frankfurt: 1 ms\n\nToday, with 4 queries in a row\n80 + 4 × 90 = 440 ms',
      task: 'Using the example numbers, you move the function to Frankfurt and keep the four queries in a row. About how much network time remains?',
      options: [
        [
          '94 ms',
          'This counts one trip to Washington and the short queries. After the move, no request goes through Washington.',
        ],
        [
          '14 ms',
          'The visitor’s trip takes 10 ms and the four nearby queries take 1 ms each. Work inside the database is extra.',
        ],
        [
          '370 ms',
          'This shortens the visitor’s trip but keeps the slow queries. The function now sits next to the database.',
        ],
      ],
      correct: 1,
      hint: 'Replace both numbers in the formula, the visitor’s trip and the trip for each query.',
      takeaway:
        'Put functions near their data, then reduce the number of queries that wait for each other.',
      challenge:
        'Half your visitors are in Tokyo and the only database is in Frankfurt. Would adding a Tokyo function region help? Explain.',
      model:
        'Not on its own. A Tokyo function would cross the world for every query, which is worse when queries run in a row. I would keep the function near the database and cache shared data. A read replica in Tokyo could justify a second region.',
      docs: docs('functions/configuring-functions/region'),
    }),
    decision({
      id: 'platform-storage',
      title: 'Choose where data lives',
      minutes: 6,
      why: 'A team saved project records in a settings store because reads were fast. Then two people edited at once and an update disappeared.',
      steps: [
        'Vercel Blob stores files such as photos and reports. Choose a private store for files that need a sign-in.',
        'Global Config, once called Edge Config, holds small settings that are read often and changed rarely. A change can take several seconds to reach every region.',
        'Records that people edit, search or join belong in a database. The Vercel Marketplace offers providers such as Neon, Supabase and Upstash.',
      ],
      example:
        "import { get } from '@vercel/global-config'\n\n// Read a setting without a deployment or a database\nexport async function GET() {\n  const open = await get('signupsOpen')\n  return Response.json({ open })\n}",
      task: 'An app has profile photos, a maintenance switch and projects shared by team members. Where should each one go?',
      options: [
        [
          'Photos in the database, the switch in Blob and projects in Global Config.',
          'Global Config suits rare changes, so frequent project edits are a poor match. Blob suits files, not a switch.',
        ],
        [
          'Photos in Blob, the switch in an environment variable and projects in Blob.',
          'Changing the variable needs a new deployment. Files also make it hard to search projects or check membership.',
        ],
        [
          'Photos in Blob, the switch in Global Config and projects in a database.',
          'Each kind of data matches its use. Files are served as files, the switch is quick to read and edits are safe.',
        ],
      ],
      correct: 2,
      hint: 'For each item, ask if it is a file, a setting that rarely changes or a record people edit.',
      takeaway: 'Match storage to the shape of the data and how often it changes.',
      challenge:
        'Someone wants to keep a live stock count in Global Config because reads are fast. What would you tell them?',
      model:
        'Stock changes with every order, and a new value can take several seconds to reach every region. Two buyers could both see the last item. Keep the count in a database and update it in a transaction at checkout.',
      docs: docs('storage'),
    }),
    decision({
      id: 'platform-background',
      title: 'Move slow work off the request',
      minutes: 7,
      why: 'A signup form waits for a welcome email, a CRM update and an analytics event. If one service is slow, the person watches a spinner.',
      steps: [
        '`waitUntil` lets a function finish a short task after it responds. The task shares the function’s time limit and has no automatic retry.',
        'Vercel Queues stores a message and delivers it again if the worker fails. It suits separate jobs that must get done. Queues was in beta in December 2026.',
        'Vercel Workflows saves the result of each step. Use it for several steps, long waits or a human approval.',
      ],
      example:
        "import { sleep } from 'workflow'\n\nexport async function trial(userId) {\n  'use workflow'\n  await sendWelcome(userId)\n  await sleep('3 days')      // survives a deployment\n  await sendReminder(userId)\n}",
      task: 'After an order, you must charge the card, wait up to two days for a manager’s approval, then ship. Which tool fits the whole job?',
      options: [
        [
          'A workflow with a saved result for each step',
          'It can pause for the approval and resume later. A finished step, such as the charge, keeps its saved result.',
        ],
        [
          'A function that passes the job to waitUntil',
          'The task ends when the function reaches its time limit. It cannot wait two days or resume after a failure.',
        ],
        [
          'A queue message that is retried until approved',
          'Retries are for failed work. Using them to wait for a person repeats the job and gives no clear progress.',
        ],
      ],
      correct: 0,
      hint: 'Count the steps and look for the longest wait.',
      takeaway:
        'Use waitUntil for short extras, a queue for jobs that need retries and a workflow for steps that wait.',
      challenge:
        'Assign the signup form’s three tasks: the welcome email, the CRM update and the analytics event. Explain each choice.',
      model:
        'The analytics event can use waitUntil, because losing one is acceptable. The email and CRM update each go on a queue so a failure is retried without blocking signup. The form responds as soon as the account is saved and the messages are accepted.',
      docs: docs('background-workers'),
    }),
    decision({
      id: 'platform-duplicates',
      title: 'Handle a job that runs twice',
      minutes: 7,
      why: 'A worker sends a receipt, then crashes before confirming the message. The queue does its job and delivers the message again.',
      steps: [
        'Vercel Queues promises delivery at least once. That means a message can arrive more than once.',
        'An idempotent job has the same result if it runs again. A stable key, such as the order ID, lets a service recognize the repeat.',
        'A key created during the job changes on every attempt, so it cannot identify a repeat.',
      ],
      example:
        "import { handleCallback } from '@vercel/queue'\n\nexport const POST = handleCallback(async order => {\n  await email.send({\n    to: order.email,\n    template: 'receipt'\n  })\n  // A crash here means the message comes back\n})",
      task: 'The email service ignores a request that repeats an idempotency key. Which change stops a second receipt?',
      options: [
        [
          'Send a new random key each time the worker starts.',
          'The second attempt gets a different key, so the email service treats it as a new receipt.',
        ],
        [
          'Send the key receipt-ORDER_ID with every attempt.',
          'Every delivery for the order carries the same key, so the email service can ignore the repeat.',
        ],
        [
          'Catch every error so the queue sees a success.',
          'This hides real failures, and some receipts would never go out. A crash can still cause a repeat.',
        ],
      ],
      correct: 1,
      hint: 'What stays the same between the first delivery and the second?',
      takeaway: 'Expect repeats, and give each piece of work a key that never changes.',
      challenge:
        'Your worker adds loyalty points in your own database. How would you make a repeated message safe there?',
      model:
        'Record the order ID in a table with a unique constraint and add the points in the same transaction. If the message comes back, the insert conflicts, no points are added and the worker reports success.',
      docs: docs('queues'),
    }),
    {
      id: 'platform-schedule',
      mode: 'js',
      title: 'Protect a scheduled route',
      minutes: 8,
      why: 'A nightly cleanup runs at a public URL. Anyone who finds the address could start it unless the route checks who is calling.',
      steps: [
        'When a Vercel Schedule or a Cron Job calls a path, it sends your `CRON_SECRET` in the `Authorization` header as `Bearer` plus the value.',
        'Compare the whole header. If the secret was never set, refuse the request instead of comparing with the text “undefined”.',
        'Schedules is the newer option and was in beta in December 2026. It can also call a private function, which has no public URL to protect.',
      ],
      example:
        "const request = new Request('https://example.com/api/report', {\n  headers: { authorization: 'Bearer demo-value' }\n})\n\nrequest.headers.get('authorization')  // \"Bearer demo-value\"\nnew Response('Not found', { status: 404 }).status  // 404",
      task: 'Finish cleanup. Return status 401 unless the secret exists and the Authorization header is exactly Bearer, a space and the secret. Otherwise call run once and return status 200.',
      starter:
        "async function cleanup(request, secret, run) {\n  const header = request.headers.get('authorization')\n  await run()\n  return new Response('Done')\n}\n\nconst request = new Request('https://example.com/api/cleanup')\nconst result = cleanup(request, 'demo-value', () => {}).then(r => r.status)",
      solution:
        "async function cleanup(request, secret, run) {\n  const header = request.headers.get('authorization')\n  if (!secret || header !== `Bearer ${secret}`) {\n    return new Response('Unauthorized', { status: 401 })\n  }\n  await run()\n  return new Response('Done')\n}\n\nconst request = new Request('https://example.com/api/cleanup')\nconst result = cleanup(request, 'demo-value', () => {}).then(r => r.status)",
      tests: [
        [
          'The right secret runs the job once and returns 200',
          'await (async()=>{let n=0;const r=await cleanup(new Request("https://example.com",{headers:{authorization:"Bearer s1"}}),"s1",()=>{n++});return r.status===200&&n===1})()',
        ],
        [
          'A missing header returns 401 and does not run the job',
          'await (async()=>{let n=0;const r=await cleanup(new Request("https://example.com"),"s1",()=>{n++});return r.status===401&&n===0})()',
        ],
        [
          'A wrong or partial secret is refused',
          'await (async()=>{let n=0;for(const v of ["Bearer s2","Bearer s10","s1"]){const r=await cleanup(new Request("https://example.com",{headers:{authorization:v}}),"s1",()=>{n++});if(r.status!==401)return false}return n===0})()',
        ],
        [
          'An unset secret refuses “Bearer undefined”',
          'await (async()=>{let n=0;const r=await cleanup(new Request("https://example.com",{headers:{authorization:"Bearer undefined"}}),undefined,()=>{n++});return r.status===401&&n===0})()',
        ],
      ],
      hint: 'Return early when `!secret` is true or the header differs from the expected text. Put `run()` after that check.',
      takeaway: 'Refuse first, then do the work. A missing secret must never count as a match.',
      docs: docs('schedules/handle-runs'),
    },
    decision({
      id: 'platform-design',
      title: 'Design an app on the platform',
      minutes: 10,
      why: 'An interviewer describes a product and asks how you would run it on Vercel. A strong answer connects each choice to a need.',
      steps: [
        'List the parts and what each one needs. Note who sees it, how fresh it must be, how long it runs and what happens if it fails.',
        'Start with the simplest option that meets the need. Add a queue, workflow or middleware only when you can name the reason.',
        'Name the main risk of each choice and how you would check it.',
      ],
      example:
        'Event site\nEvent pages: same for everyone, so ISR with a tag\nTicket list: personal, so a function with no shared cache\nPoster: large image, so Image Optimization\nReminders: daily, so a schedule that queues emails\nTicket data: edited often, so a database near the functions',
      task: 'A course site has public lesson pages that change weekly, personal progress and a certificate PDF that takes two minutes to create and must not be lost. Which design fits?',
      options: [
        [
          'Serve lessons with ISR, keep progress in a database and queue the PDF, then store it in private Blob.',
          'Lessons are fast and fresh enough. Progress stays personal, and a failed PDF job is retried and then saved.',
        ],
        [
          'Render lessons per request, keep progress in Global Config and create the PDF with waitUntil.',
          'Lessons rarely change, so this wastes work. Progress changes too often for that store, and a failed PDF is lost.',
        ],
        [
          'Serve lessons with ISR, cache progress on the CDN and create the PDF during the request.',
          'ISR fits the lessons. A shared cache can expose progress, and the student has to wait two minutes for a PDF.',
        ],
      ],
      correct: 0,
      hint: 'Check one part at a time and rule out a design as soon as one part fails.',
      takeaway:
        'Explain each choice by who sees it, how fresh it is, how long it runs and how it recovers.',
      challenge:
        'Present the design in one minute. Include one tradeoff and one thing you would measure after launch.',
      model:
        'Lesson pages use ISR because everyone sees the same content and it changes weekly. Progress lives in a database, and the server checks access on every request. Certificates go through a queue so a failure is retried, with the order recorded so a repeat does not create two. The tradeoff is that the PDF arrives a few minutes later. I would measure lesson load time on phones and the age of the oldest certificate job.',
      docs: docs('fundamentals/what-is-compute'),
    }),
  ],
}

const operate = {
  id: 'operate',
  since: '3.2.0',
  title: 'Vercel security, releases & AI',
  summary:
    'Protect previews, limit abuse and release in stages. Add model fallbacks, run untrusted code safely and control spending.',
  milestone: 'Keep a live product safe, measured and within budget.',
  lessons: [
    decision({
      id: 'operate-protection',
      title: 'Test a protected preview',
      minutes: 6,
      why: 'Browser tests pass on your computer. In CI, every test lands on a Vercel sign-in page because previews are protected.',
      steps: [
        'Deployment Protection has a method, such as Vercel Authentication, and a scope. Standard Protection covers previews but leaves production domains public.',
        'Protection Bypass for Automation creates a secret for the project. Tools send it in the `x-vercel-protection-bypass` header.',
        'The secret opens every deployment in the project until you revoke it. Store it as a CI secret and keep it out of logs and browser code.',
      ],
      example:
        'curl https://your-preview.vercel.app/api/health \\\n  -H "x-vercel-protection-bypass: $VERCEL_AUTOMATION_BYPASS_SECRET"\n\n# From a linked project, the CLI adds access for you\nvercel curl /api/health --deployment <preview-url>',
      task: 'The preview contains unreleased work. How should the CI tests reach it?',
      options: [
        [
          'Turn protection off while the tests run, then turn it back on.',
          'Anyone with a link could open the preview during that time. A failed job might also leave it open.',
        ],
        [
          'Add the bypass secret to the app as a public VITE_ variable.',
          'That puts the secret in the browser files. Anyone who can read them could open every protected deployment.',
        ],
        [
          'Send the bypass header from a secret stored in the CI system.',
          'The tests get in while people without access stay out. You can revoke the secret if it leaks.',
        ],
      ],
      correct: 2,
      hint: 'Only the test runner needs a way in.',
      takeaway: 'Keep previews protected and give automation its own secret that you can revoke.',
      challenge:
        'A teammate assumes Standard Protection also hides the production site. Correct them and suggest a check.',
      model:
        'Standard Protection leaves production domains public. To restrict production too, choose All Deployments. Then open the production address in a signed-out private window and confirm it asks for access.',
      docs: docs('deployment-protection'),
    }),
    decision({
      id: 'operate-rate-limit',
      title: 'Roll out a rate limit',
      minutes: 6,
      why: 'One script calls your chat route hundreds of times a minute. A careless limit could also block an office where 200 people share one IP address.',
      steps: [
        'A Vercel Firewall rule can limit matching requests in a time window. It acts before your function runs, so blocked calls do no work there.',
        'Start with the Log action. It shows what the rule would match without blocking anyone.',
        'Counts are kept separately in each region, so the total can go over your number. Use a check in your app for a strict quota per user.',
      ],
      example:
        'Rule: limit the chat API\nIf      Request path equals /api/chat\nCount   by IP address, 60-second window\nLimit   30 requests\nThen    Log   (later: 429 Too Many Requests)',
      task: 'You drafted the rule above, and real customers use this route all day. What should you do next?',
      options: [
        [
          'Publish it with the Deny action and loosen it if customers complain.',
          'Real customers become the test. Many people who are blocked will leave without telling you.',
        ],
        [
          'Publish it with Log, study who matches, then switch to a 429 response.',
          'You see the effect on real traffic first. Then you can enforce a limit that spares normal use.',
        ],
        [
          'Raise the function’s time limit so it can absorb the extra requests.',
          'Slower failures still cost money. The script can keep sending as many requests as it wants.',
        ],
      ],
      correct: 1,
      hint: 'How could you find out who would be blocked without blocking them?',
      takeaway: 'Observe a firewall rule on real traffic before you enforce it.',
      challenge:
        'The logs show one office with 200 people behind a single IP address. How would you protect the route without blocking them?',
      model:
        'Count by signed-in user in the app, because the person is a fairer key than the address. Keep a higher IP limit in the firewall to stop floods. Return a 429 with a clear message and a time to retry.',
      docs: docs('vercel-firewall/vercel-waf/rate-limiting'),
    }),
    decision({
      id: 'operate-bots',
      title: 'Stop bots at signup',
      minutes: 6,
      why: 'Hundreds of fake accounts arrive each hour. They use real browsers, and each request comes from a different IP address.',
      steps: [
        'A rate limit counts by a key such as an IP address. It does little when every request uses a new one.',
        'BotID runs an invisible check in the browser. Your server calls `checkBotId()` before doing the protected work.',
        'List each protected route in the browser setup and check it on the server. If you miss the browser step, real people are treated as bots.',
      ],
      example:
        "import { checkBotId } from 'botid/server'\n\nexport async function POST(request) {\n  const { isBot } = await checkBotId()\n  if (isBot) return new Response('Denied', { status: 403 })\n  return createAccount(await request.json())\n}",
      task: 'Which change targets this attack and keeps signup easy for real people?',
      options: [
        [
          'Limit signups to one per IP address each day in the firewall.',
          'The bots already use a new address each time. People who share an office or phone network get blocked.',
        ],
        [
          'Hide the signup button until the page detects a mouse movement.',
          'Bots can call the route directly or fake movement. Keyboard and touch users could be locked out.',
        ],
        [
          'Add BotID to the signup page and check the result on the server.',
          'It judges how the browser behaves, so new IP addresses do not help the bots. People see no puzzle.',
        ],
      ],
      correct: 2,
      hint: 'Find the signal the attacker cannot change by switching addresses.',
      takeaway: 'Pick the defense that matches the attack, and enforce it on the server.',
      challenge:
        'A partner’s trusted script also creates accounts through this route. What would you change?',
      model:
        'Give the partner a separate route with its own credentials, limits and logs. If they must share the route, add a narrow firewall bypass for them. Keep the BotID check in place for everyone else.',
      docs: docs('botid'),
    }),
    {
      id: 'operate-monorepo',
      mode: 'js',
      title: 'Skip builds that did not change',
      minutes: 8,
      why: 'One repository holds a web app, an admin app and shared components. A typo fix in the admin app should not rebuild the web app.',
      steps: [
        'Each app is its own Vercel project with its own root directory. For supported GitHub workspaces, Vercel can skip unaffected projects for you.',
        'An Ignored Build Step is your own command. Exit code 1 continues the build, and exit code 0 skips it.',
        'Include the shared folders the app uses. Match whole folder names, because `apps/web` is also the start of `apps/web-admin`.',
      ],
      example:
        "'docs/setup.md'.startsWith('docs/')      // true\n'docs-old/setup.md'.startsWith('docs/')  // false\n\n['a.md', 'b.js'].some(f => f.endsWith('.js'))  // true\n\n// Exit code 1 = build, 0 = skip",
      task: 'Finish exitCode for the web app. Return 1 to build if any changed file is inside apps/web or packages/ui. Return 0 to skip.',
      starter:
        "function exitCode(changedFiles) {\n  const changed = changedFiles.some(file => file.startsWith('apps/web'))\n  return changed ? 0 : 1\n}\n\nconst result = exitCode(['apps/web/src/App.jsx'])",
      solution:
        "function exitCode(changedFiles) {\n  const folders = ['apps/web/', 'packages/ui/']\n  const changed = changedFiles.some(file =>\n    folders.some(folder => file.startsWith(folder))\n  )\n  return changed ? 1 : 0\n}\n\nconst result = exitCode(['apps/web/src/App.jsx'])",
      tests: [
        ['A web app change builds', 'exitCode(["README.md","apps/web/src/App.jsx"]) === 1'],
        ['A shared component change builds', 'exitCode(["packages/ui/Button.jsx"]) === 1'],
        ['An admin app change is skipped', 'exitCode(["apps/web-admin/src/App.jsx"]) === 0'],
        ['A folder with a similar name is skipped', 'exitCode(["packages/ui-docs/intro.md"]) === 0'],
        [
          'Unrelated or empty changes are skipped',
          'exitCode(["docs/setup.md"]) === 0 && exitCode([]) === 0',
        ],
      ],
      hint: 'End each folder with a slash. Then check the exit codes, which are the reverse of what many people expect.',
      takeaway: 'Exit code 1 builds and 0 skips. Include shared code, or a real change may never ship.',
      docs: docs('monorepos'),
    },
    decision({
      id: 'operate-skew',
      title: 'Support tabs left open',
      minutes: 7,
      why: 'You rename a form field and deploy. People who opened the page an hour ago press Save, and the new API rejects their request.',
      steps: [
        'Version skew means the browser runs old code while the server runs new code. It is most common right after a release.',
        'Skew Protection sends requests from an open page to the deployment that served it, up to a maximum age. It needs a Pro or Enterprise plan.',
        'Coverage depends on the framework. Next.js adds the deployment ID to its own requests, but your own `fetch()` calls go to the latest version.',
      ],
      example:
        "// Old page, still open in a tab\nfetch('/api/profile', {\n  method: 'POST',\n  body: JSON.stringify({ fullName: 'Ada' })\n})\n\n// The new API expects { name: 'Ada' }",
      task: 'Skew Protection is on in a Next.js app, but the call above still fails in old tabs. What explains it?',
      options: [
        [
          'The custom fetch has no deployment ID, so the new API handles it.',
          'Next.js adds the ID only to requests it makes itself. This call reaches the latest deployment.',
        ],
        [
          'The browser cached the old API response and shows it again.',
          'A POST like this is sent to the server. The failure is a new API that receives the old field name.',
        ],
        [
          'Skew Protection works only after each visitor reloads the page.',
          'It is meant for pages that have not reloaded. A full reload loads the latest version anyway.',
        ],
      ],
      correct: 0,
      hint: 'Ask who wrote the request, the framework or you.',
      takeaway: 'Know which requests are pinned, and keep your own API compatible with recent versions.',
      challenge: 'Plan the field rename so that it works even without Skew Protection.',
      model:
        'First release an API that accepts both fullName and name. Then release the page that sends name. Watch how often fullName still arrives, and remove support once old tabs are no longer sending it.',
      docs: docs('skew-protection'),
    }),
    decision({
      id: 'operate-rolling',
      title: 'Read a staged release',
      minutes: 7,
      why: 'A Rolling Release sends 10% of visitors to a new version. The numbers look different, and you have to advance, hold or stop.',
      steps: [
        'A Rolling Release moves traffic to a new deployment in stages. Visitors in the same group keep getting the same version during a stage.',
        'Compare rates between the two versions. The new one gets less traffic, so fewer total errors can still mean a worse version.',
        'Aborting sends traffic back to the earlier deployment. Changing the settings affects only future releases. Database changes are not undone.',
      ],
      example:
        'Stage 1, 10% of visitors\nCurrent: 90,000 requests, 360 errors (0.4%)\nNew: 10,000 requests, 400 errors (4.0%)\n\nBoth versions use the same database.\nNo database changes are in this release.',
      task: 'The errors come from the new checkout page. What should the release owner do?',
      options: [
        [
          'Advance to 50% so there is more data to compare.',
          'The new version already fails ten times as often over 10,000 requests. More traffic means more failed checkouts.',
        ],
        [
          'Abort the release and confirm the error rate recovers.',
          'Traffic returns to the earlier version. With no database change, it should work as it did before.',
        ],
        [
          'Turn off Rolling Releases in the project settings.',
          'That changes only future releases. The current one keeps sending visitors to the broken checkout.',
        ],
      ],
      correct: 1,
      hint: 'Compare the two percentages, then ask which action helps the visitors affected right now.',
      takeaway: 'Judge a staged release by rates, and agree on the stop rule before it starts.',
      challenge:
        'Write a stop rule for the next checkout release. Include a number, a time window and an owner.',
      model:
        'If the new version’s checkout error rate is more than twice the current rate for five minutes, with at least 1,000 requests, the release owner aborts. They confirm a test purchase, tell support and save the logs before anyone tries again.',
      docs: docs('rolling-releases'),
    }),
    decision({
      id: 'operate-gateway',
      title: 'Plan for a model outage',
      minutes: 7,
      why: 'Your support assistant depends on one AI model. When that model goes down, every customer sees an error.',
      steps: [
        'AI Gateway gives your app one way to call models from many companies. The same model may be offered by several providers.',
        '`order` sets which providers to try first for a model. `models` lists different models to try if every provider for the first one fails.',
        'A backup model can answer differently. Run your quality checks on it before you need it.',
      ],
      example:
        "const { text } = await generateText({\n  model: 'maker-a/large',\n  prompt,\n  providerOptions: {\n    gateway: {\n      order: ['provider-1', 'provider-2']\n    }\n  }\n})",
      task: 'With the setup above, every provider of maker-a/large goes down. Which change keeps the assistant working next time?',
      options: [
        [
          'Add a models list with a backup you have tested.',
          'If every provider for the first model fails, the gateway moves to the backup, whose answers you have checked.',
        ],
        [
          'Reverse the order so provider-2 is tried first.',
          'This changes which provider goes first. All of them were down, so no order would have worked.',
        ],
        [
          'Retry the same model until a provider responds.',
          'Customers wait while requests pile up. Retries can help with a brief error but not with a long outage.',
        ],
      ],
      correct: 0,
      hint: 'Did one provider fail, or was the model unavailable everywhere?',
      takeaway: 'Use order for providers of one model and models for tested backups.',
      challenge:
        'The backup model writes longer answers and sometimes skips the required source link. What would you do before relying on it?',
      model:
        'Run the same test questions on both models and score accuracy, length and source links. Adjust the prompt, and have the server reject an answer with no link. If the backup still fails, show help articles during an outage instead.',
      docs: docs('ai-gateway/models-and-providers/model-fallbacks'),
    }),
    decision({
      id: 'operate-sandbox',
      title: 'Run code you do not trust',
      minutes: 7,
      why: 'Customers want to upload a spreadsheet and let an AI agent write Python to analyze it. Nobody has reviewed that code before it runs.',
      steps: [
        'Code inside your function can read what the function can read, including environment variables and database access.',
        'Vercel Sandbox runs code in a separate Linux virtual machine with its own files. It starts for a task and can be stopped afterward.',
        'Isolation is one layer. Copy in only the needed file, limit network access, set a timeout and keep your keys outside.',
      ],
      example:
        "import { Sandbox } from '@vercel/sandbox'\n\nconst sandbox = await Sandbox.create({\n  networkPolicy: 'deny-all'   // no outbound traffic\n})\n// copy in one file, run the script, read the result\nawait sandbox.stop()",
      task: 'The script needs one uploaded file and no internet access. Which setup limits the damage from a harmful script?',
      options: [
        [
          'Run it in your function after a model reviews it for harmful code.',
          'A reviewer can miss something. The script would still run beside your keys and your database connection.',
        ],
        [
          'Run it in a sandbox that has your production environment variables.',
          'The machine is separate, but you handed over the keys. The script could use them if it can reach the network.',
        ],
        [
          'Run it in a sandbox with only that file, no network and a timeout.',
          'A harmful script finds one file, has nowhere to send it and stops when the time is up.',
        ],
      ],
      correct: 2,
      hint: 'Assume the script is harmful. What could it read, and where could it send it?',
      takeaway: 'Isolate untrusted code, then limit its files, network, time and secrets.',
      challenge:
        'The script now needs one public package from npm. How would you allow that and keep most of the protection?',
      model:
        'Allow only the npm registry while the package installs, then block the network before the customer’s file is copied in and the script runs. A prepared image with the package already installed would avoid the network step.',
      docs: docs('sandbox'),
    }),
    decision({
      id: 'operate-measure',
      title: 'Use the right measurement',
      minutes: 6,
      why: 'Checkout feels instant on your laptop. Customers say it is slow on their phones, and three dashboards show three different things.',
      steps: [
        'Speed Insights shows how pages perform for real visitors, using measures such as Largest Contentful Paint. Detailed measures and breakdowns can need a paid tier.',
        'Web Analytics shows visits, pages, referrers and custom events. Runtime Logs show what your server code did on a request.',
        'The 75th percentile, or P75, means three out of four results were this fast or faster. An average can hide a slow group.',
      ],
      example:
        'Largest Contentful Paint on /checkout, P75\nDesktop: 1.6 s\nMobile: 5.2 s\n\nServer response time for the same period\nDesktop: 180 ms\nMobile: 190 ms',
      task: 'Based on the example, where should you look next?',
      options: [
        [
          'In Runtime Logs, for a slow database query on the checkout route.',
          'The server responds in about the same time for both groups. It does not explain a gap of several seconds.',
        ],
        [
          'In the mobile page load, for large images and scripts that block it.',
          'The delay appears after the server responds and mostly on phones. That points to work in the browser.',
        ],
        [
          'In Web Analytics, for a drop in the number of mobile visitors.',
          'Visitor numbers may show the effect on the business. They do not tell you what makes the page slow.',
        ],
      ],
      correct: 1,
      hint: 'Find the number that differs between the groups and the number that stays the same.',
      takeaway: 'Use real visitor data to find who is slow, then compare server time with browser time.',
      challenge:
        'You shrink the main image. Explain how you would show that the change helped real people on phones.',
      model:
        'Record the mobile P75 for checkout over a normal week before the change. After release, compare a similar week with enough visits. Check that desktop did not get worse and that completed checkouts held steady or improved.',
      docs: docs('speed-insights'),
    }),
    decision({
      id: 'operate-spend',
      title: 'Control cost without an outage',
      minutes: 10,
      why: 'A looping script runs up a large bill over a weekend. The team had a budget and assumed it would stop the spending.',
      steps: [
        'A Vercel budget sends alerts at set points. On its own, it does not stop usage.',
        'You can choose to pause production when a budget is reached. Visitors then get an error page until you resume each project. Checks run every few minutes, so some extra usage can still occur.',
        'AI Gateway has its own budgets. At the limit it refuses new requests, though calls already running can go slightly over. Pausing a project does not stop calls made with a Gateway key.',
      ],
      example:
        'Three controls\nTeam budget: alerts, or pauses production if you choose\nAI Gateway budget: caps spending on model calls\nLimit in your app: 20 questions per user each day\n\nThe public site takes orders all weekend.',
      task: 'The site must stay online, and AI spending needs a cap that stops new calls. Which plan meets both needs?',
      options: [
        [
          'Use a team budget that pauses production as soon as the amount is reached.',
          'This takes the store offline, and other apps or scripts with a Gateway key can keep spending.',
        ],
        [
          'Use a team budget with alerts only and ask the owner to watch their email.',
          'Alerts do not cap anything. A loop can run for hours before someone reads the message.',
        ],
        [
          'Use team budget alerts, an AI Gateway budget and a daily limit per user.',
          'The site keeps taking orders. Model spending has its own cap, and one person cannot use it all up.',
        ],
      ],
      correct: 2,
      hint: 'Check each plan twice. Does the site stay up? Does something actually stop AI spending?',
      takeaway: 'Know which controls alert, which ones stop usage and what visitors see when they do.',
      challenge:
        'Write a short plan for the next cost spike. Include who gets the alert, the first check and how the assistant behaves at its cap.',
      model:
        'The on-call engineer and the billing owner get the alert. First, compare requests and AI calls by project with the same day last week. If one client is looping, limit it in the firewall and keep a sample of the logs. At the cap, the assistant shows help articles and a contact link while the rest of the site keeps working.',
      docs: docs('spend-management'),
    }),
  ],
}

export default [platform, operate]
