import { decision } from './workshop.js'
const modelDocs = 'https://www.contentful.com/help/content-models/content-modelling-basics/'
const eventsDocs = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set'

const growth = {
  id: 'growth',
  title: 'Web platforms & growth',
  summary: 'Run a multilingual campaign from content schema to launch metrics.',
  milestone: 'Make a launch decision from a funnel, an experiment and a rollback plan.',
  lessons: [
    decision({
      id: 'growth-content',
      title: 'Design a headless CMS model',
      minutes: 6,
      why: 'Editors need to launch 30 partner pages without asking an engineer to paste HTML each time. A headless CMS stores content. The front end decides how to display it.',
      steps: [
        'Sketch three pages. Circle the fields they share, such as headline, call to action and illustration.',
        'Define a content type with fields, limits and references. Keep meaning in the content and style in the component.',
        'Test a long headline, a missing optional image and an unsafe URL. Check accessibility in preview before publishing.',
      ],
      example:
        'Campaign\n  headline      required text, up to 80 characters\n  action        reference to a validated link\n  illustration  optional asset with text alternative\n  theme         light | dark',
      task: 'The same event signup link appears on 30 pages and changes monthly. How should editors manage it?',
      options: [
        [
          'Copy the entire button markup onto each page so editors can change it there.',
          'Copies drift, and changing the component would require 30 edits.',
        ],
        [
          'Keep the URL in the CSS theme file.',
          'This hides a content change behind an engineering release.',
        ],
        [
          'Reference one link entry from every page and preview the affected pages.',
          'One edit updates the references. A dependency preview shows the full effect.',
        ],
      ],
      correct: 2,
      hint: 'Count how many edits a URL change should require.',
      takeaway: 'Reuse shared content deliberately. Preview every consumer of a shared change.',
      challenge: 'Sketch the link type and give two validation rules.',
      model:
        'Link has a label and a destination. Require a meaningful label and allow only reviewed HTTPS hosts or known internal routes. Test translated labels at narrow widths.',
      docs: modelDocs,
    }),
    decision({
      id: 'growth-localize',
      title: 'Launch across locales',
      minutes: 5,
      why: 'A checkout promotion approved in one market may be unavailable in another. A fallback chooses what to show when a translation is missing.',
      steps: [
        'Separate language, region and market eligibility. A translated label does not prove the offer is valid there.',
        'Decide a fallback per field. Neutral descriptions may fall back. A required price or reviewed offer must follow its own approval rule.',
        'Preview a long translation and a right-to-left layout. Give each market an owner and a clear publish gate.',
      ],
      example:
        'Locale   Headline    Offer             Publish\nen-US    Ready       Approved          Yes\nfr-FR    Ready       Pending review    No\nar-AE    Draft       Missing           No',
      task: 'The French headline is ready. The campaign requires a locally approved price, which is missing. What should go live?',
      options: [
        [
          'Keep the last approved French page. Ship approved markets separately.',
          'The current page stays usable while the unapproved promotion remains out of view.',
        ],
        [
          'Use the English price everywhere and translate the offer once it is approved.',
          'Language fallback cannot confirm currency, eligibility or review.',
        ],
        [
          'Hide the price only with CSS.',
          'The unapproved value can still be present in delivered data and other layouts.',
        ],
      ],
      correct: 0,
      hint: 'Separate safe display defaults from fields that require approval.',
      takeaway: 'Make a fallback policy explicit before building it into the renderer.',
      challenge: 'Give an editor a three-step preflight check.',
      model:
        'Choose the target market in preview. Verify offer, destination and currency with the regional reviewer. Check text wrapping and keyboard order on a narrow viewport.',
      docs: 'https://www.contentful.com/help/localization/',
    }),
    decision({
      id: 'growth-discovery',
      title: 'Move pages without breaking discovery',
      minutes: 6,
      why: 'A redesign changes 200 URLs. Old links still live in emails, bookmarks and search results.',
      steps: [
        'Inventory old URLs and rank them by traffic and business importance. Map each page to a destination with the same intent.',
        'For a permanent move, point the old address directly to its new equivalent. Update internal links, the canonical URL and the sitemap together.',
        'Check responses and rendered content before launch. Monitor missing pages, redirect chains and qualified traffic afterward.',
      ],
      example:
        'Old   /guides/start\n308 → /learn/start\n200   Start guide with a self-referencing canonical\nTest  the old bookmark, a shared link and the sitemap',
      task: 'The top linked guide was renamed. The new page has equivalent content. What should happen to its old URL?',
      options: [
        [
          'Redirect all old pages to the home page so visitors can look for the guide.',
          'Visitors expecting the guide now have to search again.',
        ],
        [
          'Permanently redirect it to the new guide in one hop and check it.',
          'The mapping preserves the visitor’s intent and avoids a chain.',
        ],
        ['Remove it and rely on a new sitemap.', 'A sitemap cannot repair an existing bookmark or email.'],
      ],
      correct: 1,
      hint: 'Follow the link from an old newsletter.',
      takeaway: 'Measure migrations by whether old entry points still lead to useful destinations.',
      challenge: 'Name three signals that would make you halt the rollout.',
      model:
        'Top landing pages return errors, two redirects form a loop, or verified signups fall sharply on migrated paths while the comparison group stays steady.',
      docs: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/308',
    }),
    decision({
      id: 'growth-speed',
      title: 'Diagnose a slow campaign hero',
      minutes: 6,
      why: 'A beautiful campaign feels blank for nearly three seconds on a phone. Largest Contentful Paint (LCP) helps locate when the largest visible content first appears.',
      steps: [
        'Confirm which element is the LCP candidate on real devices. Look at field data and reproduce a slow visit in a lab.',
        'Read the network waterfall. Separate server wait, resource discovery delay, download and render delay.',
        'Change one bottleneck. Verify both the performance result and visual quality at different sizes.',
      ],
      example:
        '0.3 s  HTML arrives\n2.4 s  Script finally creates the hero image\n2.7 s  Image loaded\n2.9 s  Hero visible',
      task: 'Which change best addresses the biggest delay in this trace?',
      options: [
        [
          'Compress the image to save half its download time.',
          'That saves about 0.15 seconds. The browser spends much longer waiting to discover the image.',
        ],
        [
          'Lazy-load the top hero after the visitor scrolls to free up the connection.',
          'The hero is already visible. Deferring its request can make the wait longer.',
        ],
        [
          'Put a responsive image in the initial HTML so its request starts sooner.',
          'The browser can now find the image without waiting for the script.',
        ],
      ],
      correct: 2,
      hint: 'Which gap is longest? Look at the time before the request starts.',
      takeaway: 'Use the trace to choose a fix. Check the result with real users.',
      challenge: 'What else could get worse if you preload every image?',
      model:
        'Other critical resources compete for bandwidth. I would prioritize only the measured hero and confirm the page remains responsive under a slow connection.',
      docs: 'https://web.dev/articles/optimize-lcp',
    }),
    {
      mode: 'js',
      id: 'growth-events',
      title: 'Count a conversion only once',
      minutes: 8,
      why: 'A confirmation can render twice. Counting page renders makes a campaign look more successful than it is.',
      steps: [
        'Define the conversion as a confirmed signup with permission to measure. A button click is a separate event.',
        'Use a `Set` of stable signup IDs to remove retries. Check permission before adding an ID.',
        'Return a number for the dashboard. Keep personal fields out of the payload. A production pipeline also needs deduplication across batches.',
      ],
      example: 'const seen = new Set()\nseen.add("s1")\nseen.add("s1")\nseen.size  // 1',
      task: 'Return the number of distinct nonempty string IDs on signup events with consent exactly true. Ignore other events, missing IDs and repeats.',
      starter: `function conversions(events) {
  return events.length
}
const result = conversions([
  {type:'signup',id:'s1',consent:true},
  {type:'signup',id:'s1',consent:true}
])`,
      solution: `function conversions(events) {
  const ids = new Set()
  for (const e of events) {
    if (e.type === 'signup' && e.consent === true &&
        typeof e.id === 'string' && e.id.length > 0) ids.add(e.id)
  }
  return ids.size
}
const result = conversions([
  {type:'signup',id:'s1',consent:true},
  {type:'signup',id:'s1',consent:true}
])`,
      tests: [
        ['No data gives zero', 'conversions([])===0'],
        [
          'Two copies of one confirmation count once',
          `conversions([{type:'signup',id:'s1',consent:true},{type:'signup',id:'s1',consent:true}])===1`,
        ],
        [
          'Ignore clicks, opt-outs and unclear permission',
          `conversions([{type:'click',id:'a',consent:true},{type:'signup',id:'b',consent:false},{type:'signup',id:'c',consent:'yes'}])===0`,
        ],
        [
          'Skip missing or invalid IDs',
          `conversions([{type:'signup',consent:true},{type:'signup',id:'',consent:true},{type:'signup',id:42,consent:true}])===0`,
        ],
        [
          'A repeat later in the list counts once',
          `conversions([{type:'signup',id:'s1',consent:true},{type:'signup',id:'s2',consent:true},{type:'signup',id:'s1',consent:true}])===2`,
        ],
        [
          'A later permitted event can count',
          `conversions([{type:'signup',id:'x'},{type:'signup',id:'x',consent:true},{type:'signup',id:'y',consent:true}])===2`,
        ],
      ],
      hint: 'Start with `const ids = new Set()`. Call `ids.add(event.id)` for allowed events. Read `ids.size`.',
      takeaway: 'Define the outcome and the identity you are counting before writing a metric.',
      docs: eventsDocs,
    },
    decision({
      id: 'growth-funnel',
      title: 'Read a funnel without fooling yourself',
      minutes: 6,
      why: 'Paid traffic doubled. Signups increased too. You still need to know whether more visitors reached the outcome.',
      steps: [
        'Choose one population and a time window. Count distinct eligible visitors at each step.',
        'Divide completions by visitors for the overall rate. Divide by starts to examine the form itself.',
        'Compare like groups such as device and traffic source. A trend alone cannot prove what caused it.',
      ],
      example:
        'Week      Visitors   Started   Completed\nBefore    1,000      200       100\nAfter     2,000      300       120',
      task: 'Which observation can you support from these numbers?',
      options: [
        [
          'Completions rose 20%, but visitor conversion fell from 10% to 6%.',
          '120 is 20 more than 100. The overall rate fell four percentage points. Completion among starters also fell from 50% to 40%.',
        ],
        [
          'The campaign improved the overall rate by 20%.',
          'That figure describes the count. The denominator also changed.',
        ],
        [
          'The form redesign caused every lost signup, so restoring it will fix the rate.',
          'The source mix could have changed. We need more evidence to assign cause.',
        ],
      ],
      correct: 0,
      hint: 'Compare 100 / 1,000 with 120 / 2,000.',
      takeaway: 'Give the numerator, denominator and date window with a headline metric.',
      challenge: 'What would you tell a growth lead in one sentence?',
      model:
        'We gained 20 signups on twice the traffic, so I’ll compare the form by channel and device and verify event coverage before recommending a redesign.',
    }),
    decision({
      id: 'growth-experiment',
      title: 'Spot a broken A/B test',
      minutes: 6,
      why: 'A new page appears to win. If the groups were measured differently, the difference may come from the test itself.',
      steps: [
        'Define who qualifies, a stable unit for assignment and one primary outcome before launch. Add guardrails for errors and accessibility.',
        'Check the expected split and the observed exposure counts. A large mismatch can signal assignment or logging issues.',
        'Investigate data quality before interpreting lift. Follow a planned sample size and stopping rule rather than checking for a win every hour.',
      ],
      example:
        'Plan  50 / 50 random split by visitor\nSeen  A 8,000 visitors · B 2,000 visitors\nRates A 6% · B 8%\nAlert  Variant B logs after client JavaScript loads',
      task: 'What is the next responsible decision?',
      options: [
        [
          'Roll out B because 8% is higher than 6% and the sample is large enough.',
          'Visitors who never loaded the script may be missing from B.',
        ],
        [
          'Compare both logs, repair the mismatch and rerun the agreed plan.',
          'This checks whether both denominators capture the same population.',
        ],
        [
          'Delete visitors from A until both groups have the same size.',
          'Balancing counts afterward does not recover the missing people or their outcomes.',
        ],
      ],
      correct: 1,
      hint: 'Ask who could be missing from the denominator in B.',
      takeaway: 'A fair comparison depends on trustworthy assignment and measurement.',
      challenge: 'Write a two-line status update for a sponsor.',
      model:
        'We cannot call a result yet because the exposure split is 8,000 to 2,000 and the plan was 50/50. We will audit the two logging paths and hold rollout until we can trust the comparison.',
      docs: 'https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/diagnosing-sample-ratio-mismatch-in-a-b-testing/',
    }),
    decision({
      id: 'growth-launch',
      title: 'Lead a campaign launch',
      minutes: 7,
      why: 'A campaign includes a CMS entry, cached HTML, an analytics tag and a handoff to a customer relationship management system (CRM). Reverting code alone may leave a broken form.',
      steps: [
        'List each change, its owner and how to restore it. Keep the approved entry and the previous build available.',
        'Run a synthetic lead through the entire flow. Confirm the CRM has one record and analytics has one allowed event.',
        'Release to a small audience. Agree in advance when to pause, who decides and how pending leads will be reconciled.',
      ],
      example:
        'Expected  one confirmation → one CRM record\nCanary    30 confirmations → 19 CRM records\nRule      pause on any unexplained missed lead\nFallback  previous form and saved CMS revision',
      task: 'The front end shows successful submits but the receiving system is missing leads. Which plan protects visitors?',
      options: [
        [
          'Send all 30 again immediately.',
          'Already delivered records could be duplicated. Identify which ones are missing first.',
        ],
        [
          'Keep sending traffic because the page has no error message and submits succeed.',
          'The successful interface hides an incomplete journey.',
        ],
        [
          'Pause, restore the verified path and replay only the confirmed misses.',
          'This stops more loss and checks the downstream result.',
        ],
      ],
      correct: 2,
      hint: 'Follow an individual submission after the thank-you page.',
      takeaway: 'For a launch, success means the intended downstream outcome happened once.',
      challenge: 'Give the incident lead a concise update with the next check.',
      model:
        'We paused at 30 submissions because only 19 reached the CRM. The web lead is restoring the approved form. Operations will match receipt IDs before replay. We’ll verify a synthetic lead and update in 15 minutes.',
    }),
  ],
}
export default [growth]
