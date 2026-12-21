import { decision, round } from './workshop.js'
const code = (lesson) => ({ mode: 'js', ...lesson })
const google = 'https://developers.google.com/search/docs/crawling-indexing/'

export default [
  {
    id: 'market',
    since: '3.1.0',
    title: 'Marketing technology interviews',
    summary: 'Explain what caused a result, respect consent and keep the site fast and easy to find.',
    milestone: 'Defend a measurement plan in front of marketing, legal and engineering.',
    lessons: [
      decision({
        id: 'mkt-incremental',
        title: 'Separate credit from cause',
        minutes: 7,
        why: 'The ad dashboard claims 900 sales from people who searched for your brand name. Many of them were already on their way to you.',
        steps: [
          'Attribution gives credit to a click or a view. It follows a rule, such as “the last click wins.”',
          'Incrementality asks what would have happened without the ad. You need a comparison group to answer it.',
          'Hold back the ad in some regions or for some people, compare the results, and give a range.',
        ],
        example:
          'Four-week test, 20 similar regions\n              With ads   Without ads\nVisits          52,000       50,500\nSales            2,080        2,020\nDashboard credit   900            —',
        task: 'The regions were alike before the test. What can you say about the ads?',
        options: [
          [
            'They brought 900 sales, because the dashboard tracks each click.',
            'It tracks clicks. The regions without ads sold almost as much.',
          ],
          [
            'The best estimate is 60 extra sales, and that number needs a range.',
            'Similar regions give the fairest estimate. Chance alone could move it by about 125 either way, so zero is still possible.',
          ],
          [
            'They do nothing at all, because the sales were similar in both groups.',
            'You saw a small difference. Without a range, you cannot rule out a small effect.',
          ],
        ],
        correct: 1,
        hint: 'What would the regions with ads have sold without them?',
        takeaway: 'Attribution divides credit. Only a comparison shows what changed.',
        challenge: 'The team wants to stop the test early because “we’re losing sales.” What do you say?',
        model:
          'We agreed on four weeks because sales swing a lot from week to week. If we stop on a bad day, we will learn nothing and still have paid for it. The most we could lose is small: half of the regions, for two more weeks. If sales fall below the limit that we set at the start, we stop. Otherwise we finish.',
      }),
      code({
        id: 'mkt-consent',
        title: 'Hold tags until there is consent',
        minutes: 11,
        why: 'A visitor says no to marketing cookies, and the ad tag has already loaded. “We’ll fix it later” is not an answer that legal wants to hear.',
        steps: [
          'Give each tag a purpose, such as measurement or marketing. Nothing that needs consent runs before there is a choice.',
          'Keep early events in a queue. Send them only for purposes that the visitor allows, and drop the rest.',
          'People can change their mind. Taking back consent must be as easy as giving it. Rules differ by region, so legal decides which purposes need consent.',
        ],
        example: `track('measurement', 'page')      waits
track('marketing', 'offer')       waits
choose(['measurement'])           sends page, drops offer
track('marketing', 'click')       dropped`,
        task: 'Finish createTracker(send). track(purpose, event) waits until choose(allowed) has been called. choose sends waiting events for allowed purposes in order and drops the others. Later events follow the latest choice.',
        starter: `function createTracker(send) {
  return {
    track(purpose, event) {
      send(event)
    },
    choose(allowed) {}
  }
}
const sent = []
const tracker = createTracker(e => sent.push(e))
tracker.track('measurement', 'page')
tracker.track('marketing', 'offer')
const before = sent.length
tracker.choose(['measurement'])
tracker.track('marketing', 'click')
const result = { before, sent }`,
        solution: `function createTracker(send) {
  let allowed = null
  let waiting = []
  return {
    track(purpose, event) {
      if (allowed === null) waiting.push({ purpose, event })
      else if (allowed.includes(purpose)) send(event)
    },
    choose(purposes) {
      allowed = [...purposes]
      const queue = waiting
      waiting = []
      for (const item of queue) if (allowed.includes(item.purpose)) send(item.event)
    }
  }
}
const sent = []
const tracker = createTracker(e => sent.push(e))
tracker.track('measurement', 'page')
tracker.track('marketing', 'offer')
const before = sent.length
tracker.choose(['measurement'])
tracker.track('marketing', 'click')
const result = { before, sent }`,
        tests: [
          ['Nothing is sent before a choice', 'result.before===0'],
          ['Only allowed events are sent', 'result.sent.join()==="page"'],
          [
            'Waiting events keep their order and go out once',
            '(()=>{const s=[];const t=createTracker(e=>s.push(e));t.track("a",1);t.track("b",2);t.track("a",3);t.choose(["a","b"]);t.choose(["a","b"]);return s.join()==="1,2,3"})()',
          ],
          [
            'Dropped events do not come back after a later yes',
            '(()=>{const s=[];const t=createTracker(e=>s.push(e));t.track("a",1);t.choose([]);t.choose(["a"]);t.track("a",2);return s.join()==="2"})()',
          ],
          [
            'Taking back consent stops new events',
            '(()=>{const s=[];const t=createTracker(e=>s.push(e));t.choose(["a"]);t.track("a",1);t.choose([]);t.track("a",2);return s.join()==="1"})()',
          ],
          [
            'Two trackers are independent',
            '(()=>{const s=[];const x=createTracker(e=>s.push(e)),y=createTracker(e=>s.push(e));x.choose(["a"]);y.track("a",1);return s.length===0})()',
          ],
        ],
        hint: 'Start with `allowed = null` for “no choice yet.” An empty list means that the visitor said no.',
        takeaway: '“Not asked yet” and “no” are different states. Neither one sends anything.',
        challenge: 'How would you prove to legal that this works on the live site?',
        model:
          'I would open the site as a new visitor and record every network request before the choice, after No, after Yes, and after changing back. An automated test repeats this on each release and fails if a marketing host appears too early. I would share the recording and the list of tags with their purpose and owner, and let legal check whether the purposes are right.',
      }),
      decision({
        id: 'mkt-index',
        title: 'Control what search engines show',
        minutes: 7,
        why: 'An old campaign page still appears in search results. A teammate blocks it in `robots.txt`, and weeks later it is still there.',
        steps: [
          '`robots.txt` asks crawlers not to fetch a page. The address can still appear in results if other sites link to it.',
          'A `noindex` rule asks search engines not to show the page. They can only obey it if they are allowed to fetch the page and read it.',
          '`rel="canonical"` names the preferred address among near copies. Search engines treat it as a strong hint. For a page that moved, use a permanent redirect.',
        ],
        example:
          'Blocked in robots.txt + noindex   crawler never sees noindex\nAllowed + noindex                 page drops out over time\nMoved                             301 to the new address\nSame product, ?color=red          canonical to the main address',
        task: 'The old page must stay online for partners but leave the search results. What do you do?',
        options: [
          [
            'Block it in robots.txt and add noindex, so both rules protect it.',
            'The block hides the noindex. The two rules work against each other.',
          ],
          [
            'Set its canonical address to the home page and wait.',
            'The pages are not copies of each other, so search engines may ignore the hint.',
          ],
          [
            'Allow crawling and add noindex to the page.',
            'Crawlers can read the rule, and partners can still open the link.',
          ],
        ],
        correct: 2,
        hint: 'How does the search engine find out about the noindex?',
        takeaway: 'A crawler has to read a page before it can follow the rule on it.',
        challenge: 'The page contains private partner prices. Does your answer change?',
        model:
          'Yes. noindex only asks search engines not to show a page. Anyone with the link can still read it. Private prices need a sign-in that the server checks. I would also remove the page from search results through the search engine’s own tools, since old copies can stay visible for a while, and tell the partner manager what was public.',
        docs: google + 'block-indexing',
      }),
      decision({
        id: 'mkt-tags',
        title: 'Give each tag a cost and an owner',
        minutes: 6,
        why: 'The site loads 23 third-party scripts. Nobody knows who asked for seven of them, and the page feels slow.',
        steps: [
          'List each tag with its purpose, owner, data it collects and date of the last review.',
          'Measure the page with and without a tag, on a slow phone. Look at main-thread time as well as size.',
          'Remove what nobody owns, load the rest later, and set a budget. A new tag has to fit.',
        ],
        example:
          'Tag              Main thread   Owner      Last used\nChat               420 ms      Support    today\nHeat map           610 ms      nobody     14 months ago\nAd conversion       90 ms      Growth     today',
        task: 'What do you do first?',
        options: [
          [
            'Turn off the heat map, tell the teams and watch for a week.',
            'It costs the most and nobody uses it. You can turn it back on if someone needs it.',
          ],
          [
            'Load all three with async so that none of them blocks the page.',
            'async helps the download. The scripts still take their time on the main thread.',
          ],
          [
            'Remove the chat, because support can use email instead.',
            'It has an owner and people use it today. Loading it when someone opens it would be a better trade.',
          ],
        ],
        correct: 0,
        hint: 'Compare cost with who would miss it.',
        takeaway: 'No owner, no tag. Every script has to earn its milliseconds.',
        challenge: 'Marketing asks for one more tag before a launch on Friday. How do you answer?',
        model:
          'Tell me what decision it helps you make, who owns it and when we can remove it. I will test it today on a mid-range phone. If it fits in our budget and legal has approved the data it collects, it can go live on Friday after the page is interactive. If it does not fit, we choose together what to switch off or measure on the server instead.',
        docs: 'https://web.dev/articles/optimizing-content-efficiency-loading-third-party-javascript',
      }),
      decision({
        id: 'mkt-brief',
        title: 'Challenge a brief politely',
        minutes: 6,
        why: 'The brief says, “Build a microsite, launch in ten days.” It lists colors and pages. It does not say who it is for or how anyone will know that it worked.',
        steps: [
          'Start with the goal behind the request. What should be different after the campaign?',
          'Offer the smallest thing that could reach that goal, along with what it leaves out.',
          'Agree on one measure, an owner and an end date before you start to build. Write it in the brief.',
        ],
        example:
          'Request   a microsite with six pages\nGoal      80 qualified demo requests by March 31\nSmaller   one landing page in the CMS, two versions\nMissing   who follows up, what counts as qualified',
        task: 'What do you say in the kickoff?',
        options: [
          [
            '“We can’t build a microsite in ten days. Please send us a more realistic brief.”',
            'It is a dead end. They still have a goal and now they have no partner.',
          ],
          [
            '“For 80 demo requests, one page can be live in four days. Who follows up?”',
            'You keep the goal, offer a faster path and raise the question that nobody has answered.',
          ],
          [
            '“Sure, we’ll start with the six pages and work out tracking later.”',
            'You accept a solution before anyone agrees on the problem. Later, nobody can say whether it worked.',
          ],
        ],
        correct: 1,
        hint: 'Which reply moves the goal forward today?',
        takeaway: 'Say yes to the goal, then negotiate the solution.',
        challenge: 'The brand lead insists on the microsite. How do you find a way forward?',
        model:
          'I would ask what a separate site does that a page cannot. Perhaps it is the freedom to look different. Then we could give the landing page its own art direction and address. If a separate site is still needed, I would write down the extra cost: hosting, consent, search visibility and who looks after it in a year. The brand lead can decide with that in view.',
      }),
      round({
        id: 'mkt-round',
        title: 'Mock round: plan and measure a launch',
        why: 'Web and marketing technology interviews often use one campaign as the thread. You move between the business, the data and the browser.',
        steps: [
          'Set the timer and answer out loud. Picture a marketing director and an engineer across the table.',
          'Mark the points you covered.',
          'You pass with at least half of the points in every answer.',
        ],
        example:
          'Goal → audience → page → measure → consent → speed → after the launch\n\nSay it in words both people understand.',
        task: 'Your company launches a product in three countries next month. You own the web part.',
        prompts: [
          {
            ask: 'What do you need to know before you plan anything?',
            minutes: 4,
            points: [
              'Asked for the business goal and one main measure',
              'Asked who the audience is and what they should do',
              'Asked about languages, legal rules and dates per country',
              'Asked who approves and who maintains the page',
            ],
            model:
              'What should be true a month after the launch, and which number shows it? Who are we talking to, and what is the one thing they should do? Which languages are ready, and who checks the translations? What do the three legal teams need for consent and claims, and what is the date in each country? Who gives the final approval, and who updates the page after we have moved on?',
          },
          {
            ask: 'How will you measure whether the launch worked?',
            minutes: 5,
            points: [
              'Defined the main action and how it is counted once',
              'Separated attribution from the real effect',
              'Proposed a comparison, such as a region or a period',
              'Dealt with visitors who refuse tracking',
            ],
            model:
              'The main measure is qualified trials, counted on the server when a trial starts, with one ID each. Channel reports help us to move the budget, but they only divide credit. To see the effect, we hold back the ads in some regions of each country for four weeks, compare the trials and give a range. Some people refuse tracking. We count their trials, without linking them to an ad.',
          },
          {
            ask: 'Two days before the launch, the page takes 6 seconds to show its main image on a phone. What do you do?',
            minutes: 5,
            points: [
              'Measured where the time goes before changing things',
              'Named likely causes, such as image size, late discovery or scripts',
              'Chose the smallest safe fix for the date',
              'Planned the follow-up',
            ],
            model:
              'I would record a load on a mid-range phone and split the time: server, discovery, download, render. If the image is 3 MB and only found after a script runs, I would put it in the HTML, export the right sizes and give it high priority. I would move the chat and heat map after the first interaction. Then I would measure again. A shared image pipeline goes on the list for after the launch.',
          },
          {
            ask: 'The launch missed its goal by 30%. How do you present that?',
            minutes: 4,
            points: [
              'Started with the result, without excuses',
              'Showed where people dropped out',
              'Separated what is known from what is a guess',
              'Recommended a next step with an owner',
            ],
            model:
              'We reached 70% of the goal: 350 trials out of 500. Visits were as planned. In two countries, people start the form as expected. In the third, which carries most of the goal, half of them leave at the phone number field. We know where they leave. We believe that the required number is the reason. I suggest we make it optional there next week, compare for two weeks and report back on the 20th. Mara owns the form change.',
          },
        ],
        hint: 'Move from the goal to the page to the number. If you get lost, ask what the marketing director has to decide.',
        takeaway:
          'Agree on the goal, prove the effect, protect the visitor and tell the truth about the result.',
      }),
    ],
  },
]
