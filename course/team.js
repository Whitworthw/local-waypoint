import { decision } from './workshop.js'
const scrum = 'https://scrumguides.org/scrum-guide.html'
const jira = 'https://support.atlassian.com/jira-software-cloud/docs/complete-a-sprint/'
const jql = 'https://support.atlassian.com/jira-software-cloud/docs/jql-functions/'

const team = {
  id: 'team',
  title: 'Jira & Scrum in practice',
  summary: 'Take a broken checkout from the backlog through a sprint review.',
  milestone: 'Plan and close a sprint with a release decision and a retro.',
  lessons: [
    decision({
      id: 'team-story',
      title: 'Turn a report into a Jira story',
      minutes: 6,
      why: 'A shopper says “my order vanished.” A video shows a failed payment clears the cart. A specific ticket gives design, engineering and QA the same problem to solve.',
      steps: [
        'Give the ticket a short verb and an outcome. Link the bigger checkout effort as its parent if the team uses epics.',
        'Record the environment, small reproduction steps, expected result and observed result. Use a test card and a synthetic order.',
        'Write acceptance criteria someone can check. Name a failure case and what must stay unchanged.',
      ],
      example:
        'SHOP-21  Keep cart after a declined payment\nGiven  2 items in a guest cart\nWhen   the payment is declined\nThen   both items remain and retry is available\nOut    redesigning the checkout page',
      task: 'A support request says retry is confusing. Which extra acceptance criterion could a tester verify?',
      options: [
        [
          'Use a nicer animation on the checkout form so that retrying feels less confusing.',
          '“Nicer” has no shared pass condition. A loading effect cannot tell someone what to do.',
        ],
        [
          'On a decline, announce the error and let Tab reach Retry. Keep the cart.',
          'A tester can hear the error, use the keyboard and check that the two items remain.',
        ],
        [
          'Install a particular notification library.',
          'That picks a tool before defining what the shopper needs.',
        ],
      ],
      correct: 1,
      hint: 'Imagine the QA engineer has only a keyboard and a screen reader.',
      takeaway: 'A useful ticket describes the behavior a person can observe.',
      challenge: 'Write a Jira summary and a Given / When / Then check for a double click on Pay.',
      model:
        'Prevent duplicate orders. Given a valid cart and a pending payment, when the shopper activates Pay twice, then one order is created and one confirmation appears.',
      docs: 'https://www.atlassian.com/agile/project-management/user-stories',
    }),
    decision({
      id: 'team-refine',
      title: 'Split a story with dependencies',
      minutes: 6,
      why: 'A giant checkout rewrite cannot give useful feedback in one sprint. The team still needs to deliver one safe improvement.',
      steps: [
        'During refinement, ask what a shopper should be able to do when this slice ships.',
        'Draw a path from UI to API and back. Split by user outcome, including the tests and design work for that outcome.',
        'Link each dependency once. Jira shows it on both issues. In this team, “is blocked by” points to the issue that must finish first. Name an owner for each unknown.',
      ],
      example:
        'SHOP-21  Keep the cart on decline\n  is blocked by → PAY-4  Return a safe error code\n  can start now → agree on a sample error response\nNext slice → suggest another payment method',
      task: 'The API contract is unclear. Which plan lets the team learn early without pretending the integration works?',
      options: [
        [
          'Agree on an error example, prototype against it and require a real integration check.',
          'The example unblocks UI work. The live contract still needs proof.',
        ],
        [
          'Split into one sprint for CSS, one for JavaScript and one for testing the finished integration.',
          'The team waits three sprints to see whether shoppers can recover.',
        ],
        [
          'Assume every error means the card was declined.',
          'A timeout may hide a successful charge. Guessing can lead to a duplicate payment.',
        ],
      ],
      correct: 0,
      hint: 'Separate what a fixture proves from what the real service must prove.',
      takeaway: 'A usable slice can be small. Its dependency and final proof should be visible.',
      challenge: 'Write a short dependency comment for the API owner.',
      model:
        'Can you confirm the test response for a decline by Tuesday? We can start against the fixture now. We will keep SHOP-21 in review until the integration test passes.',
      docs: scrum,
    }),
    {
      id: 'team-plan',
      mode: 'board',
      title: 'Plan a sprint with limited capacity',
      minutes: 8,
      why: 'Everyone wants their feature this week. A Sprint Goal gives the team one reason to choose work.',
      steps: [
        'The Product Owner brings priorities. The Scrum Team agrees on a goal. Developers select work they expect to finish and plan how to do it.',
        'For this exercise the team forecasts 10 points based on its own history. Two points are already reserved for support. Points are relative estimates, not hours.',
        'Pick the smallest set that supports recovery, including every required dependency. A full board is not a goal.',
      ],
      example:
        'Goal  Recover from a declined payment with a keyboard\nCapacity  10 − 2 support = 8 points\nRequired  safe response → cart recovery → keyboard retry',
      task: 'Move the three required tickets into Sprint. Leave unrelated work in Backlog. The remaining budget is 8 points.',
      columns: ['Backlog', 'Sprint'],
      capacity: 8,
      cards: [
        {
          id: 'PAY-4',
          title: 'Return a safe decline code',
          points: 2,
          to: 1,
          why: 'Recovery depends on distinguishing a decline from a timeout.',
        },
        {
          id: 'SHOP-24',
          title: 'Try a new checkout banner',
          points: 3,
          to: 0,
          why: 'A banner does not help someone retry.',
        },
        {
          id: 'SHOP-21',
          title: 'Preserve the cart on decline',
          points: 3,
          to: 1,
          why: 'Shoppers need to keep what they selected.',
        },
        {
          id: 'SHOP-22',
          title: 'Announce the error and keep Retry reachable',
          points: 3,
          to: 1,
          why: 'The goal explicitly includes keyboard recovery.',
        },
        {
          id: 'SHOP-30',
          title: 'Add gift wrapping',
          points: 2,
          to: 0,
          why: 'This is independent of recovery.',
        },
      ],
      hint: 'Find the API prerequisite, the saved cart and the accessible retry. Add their estimates.',
      success: 'The three linked items total 8 points. The support buffer is still available.',
      takeaway: 'Use a forecast and a shared outcome to decide what fits.',
      challenge: 'Tell the marketing lead why the banner will wait and when to revisit it.',
      model:
        'The checkout failure is blocking purchases. We have room for the fix and its keyboard checks. I’ll bring the banner back to refinement on Thursday with a smaller option.',
      docs: scrum,
    },
    decision({
      id: 'team-query',
      title: 'Find work with JQL',
      minutes: 5,
      why: 'There are 300 tickets in the project. A saved Jira Query Language filter can show your unfinished work in active sprints.',
      steps: [
        'A clause is a field, an operator and a value. For example, `project = SHOP` limits the search to one project.',
        'Join required conditions with `AND`. `currentUser()` means the person running the search. `openSprints()` selects active sprints.',
        'Use `statusCategory != Done` to omit completed work across named statuses. Save the filter and check it against a known issue. Jira Cloud now labels projects “spaces” and issues “work items”. Existing `project` queries still work.',
      ],
      example:
        'project = SHOP AND sprint in openSprints()\nAND assignee = currentUser()\nAND statusCategory != Done\nORDER BY updated DESC',
      task: 'You need all unfinished SHOP items across the team’s active sprints, including unassigned work. Which query fits?',
      options: [
        [
          'project = SHOP AND assignee = currentUser()',
          'This hides teammates and unassigned cards. It also includes completed and future work.',
        ],
        [
          'project = SHOP OR sprint in openSprints() OR statusCategory != Done',
          'OR pulls in any SHOP item and other projects with open sprints.',
        ],
        [
          'project = SHOP AND sprint in openSprints() AND statusCategory != Done',
          'All three conditions must match. The missing assignee constraint is intentional.',
        ],
      ],
      correct: 2,
      hint: 'Check what happens to an unassigned item in the right project and sprint.',
      takeaway:
        'Start with the team’s question. Test the filter against something it should include and something it should exclude.',
      challenge: 'Adapt the example to find only unassigned open sprint work for SHOP.',
      model: 'project = SHOP AND sprint in openSprints() AND assignee IS EMPTY AND statusCategory != Done',
      docs: jql,
    }),
    {
      id: 'team-daily',
      mode: 'board',
      title: 'Run the Daily Scrum around a blocker',
      minutes: 7,
      why: 'Two people are waiting for a decision. A short planning conversation can change what the team does today.',
      steps: [
        'In Scrum, Developers use 15 minutes to inspect progress toward the goal and adjust their plan.',
        'Walk the board from nearly done to waiting. For our sample workflow the Blocked column means no useful work can continue on that card.',
        'Move each issue to reflect the evidence, then name a person and a time for the follow-up. Keep the detailed debugging outside the meeting.',
      ],
      example:
        'Goal  Restore a checkout after decline\nIn review  code ready, awaiting verification\nBlocked    waiting on an external decision\nDone       integration, keyboard checks and review passed',
      task: 'Update the board from the latest handoff. The team requires review, integration and keyboard checks for Done.',
      columns: ['In progress', 'In review', 'Blocked', 'Done'],
      cards: [
        {
          id: 'PAY-4',
          title: 'No error code agreed. API owner needed before work can continue.',
          to: 2,
          why: 'The contract is an external blocker. Name who will resolve it.',
        },
        {
          id: 'SHOP-21',
          title: 'Fixture tests pass. Pull request ready and awaiting review.',
          to: 1,
          why: 'A reviewer can act now. A passing fixture alone is insufficient for Done.',
        },
        {
          id: 'SHOP-22',
          title: 'Pair is implementing focus handling against an approved sample.',
          to: 0,
          why: 'The pair can still make progress.',
        },
        {
          id: 'SHOP-17',
          title: 'Cart count fix reviewed. Integration and keyboard checks passed.',
          to: 3,
          why: 'The ticket has met all of this team’s completion criteria.',
        },
      ],
      hint: 'Look for one decision nobody on the team can make, one review, one active pair and one verified fix.',
      success: 'The board shows one blocker and one review that can move today.',
      takeaway: 'Statuses are useful when they tell someone how to help.',
      challenge: 'Give a 20-second daily update with a change to today’s plan.',
      model:
        'The goal is at risk because PAY-4 has no confirmed response. I’ll pair with the API owner at 10. Could someone review SHOP-21 while the keyboard pair finishes? We’ll regroup at noon.',
      docs: scrum,
    },
    decision({
      id: 'team-change',
      title: 'Negotiate a mid-sprint change',
      minutes: 5,
      why: 'A launch partner needs a campaign link today. Taking every request silently makes the current forecast unreliable.',
      steps: [
        'Find out what fails if the request waits. Check urgency and who is affected.',
        'Bring the Product Owner and Developers together to adjust the work while protecting the Sprint Goal and quality.',
        'Record what moved, who agreed and when to check the decision. If the goal becomes obsolete, only the Product Owner can cancel the sprint.',
      ],
      example:
        'Request  Partner link by 4 pm\nImpact   One broken route in a scheduled email\nOption   Tested redirect using support capacity\nLater    Full landing page',
      task: 'A tested redirect takes one support point. A new page takes five. You have two support points and the checkout goal still matters. What do you do?',
      options: [
        [
          'Add the page and delete the keyboard tests to make room for the extra three points.',
          'Quality cannot be traded away silently. The keyboard outcome is central to the goal.',
        ],
        [
          'Confirm the redirect meets the need, agree on it and log the larger request.',
          'This addresses the deadline while keeping the forecast honest.',
        ],
        [
          'Cancel the sprint as the engineering lead.',
          'The goal is still relevant. Sprint cancellation belongs to the Product Owner.',
        ],
      ],
      correct: 1,
      hint: 'Ask which outcome is urgent and how small the response can be.',
      takeaway: 'Trade scope openly and keep the quality bar intact.',
      challenge: 'Write the change record as a short team message.',
      model:
        'Partner link is broken. We agreed on a tested redirect before 4 pm using one support point. Checkout recovery stays on track. The full page goes to the next refinement.',
      docs: scrum,
    }),
    decision({
      id: 'team-review',
      title: 'Hand a change to design and QA',
      minutes: 6,
      why: 'A reviewer has a branch link and no instructions. They need to know what changed, how to reproduce the original problem and which risks remain.',
      steps: [
        'Link the pull request, Jira ticket and access-controlled preview. List the fixture and exact steps.',
        'Check loading, empty, failure and retry states across keyboard, touch and narrow screens. Record what you actually tested.',
        'Acceptance criteria describe this ticket. The Definition of Done sets a quality bar for every increment. Track both.',
      ],
      example:
        'SHOP-22 · test checkout only\n1  Choose Decline, then Pay\n2  Listen for the error once\n3  Tab to Retry and press Enter\nExpected  Cart unchanged, one confirmation on success',
      task: 'The pointer path works. QA hears the decline twice and cannot reach Retry. How should the team record it?',
      options: [
        [
          'Close the ticket because the visual design matches and the pointer path works.',
          'The agreed interaction fails. Matching a screenshot is insufficient.',
        ],
        ['Publish and check analytics next month.', 'Known blockers should be addressed before rollout.'],
        [
          'Keep it open, attach the steps, assign a fix and ask QA to retest.',
          'A reviewer can now tell whether the fix actually resolves the defect.',
        ],
      ],
      correct: 2,
      hint: 'Read the original acceptance criteria again.',
      takeaway: 'A clear handoff makes verification repeatable.',
      challenge: 'Write a bug report with expected and actual behavior. Include a retest step.',
      model:
        'On the test checkout, choose Decline and press Pay with Enter. Expected one announcement and a reachable Retry button. Actual two announcements and focus on the page body. After the fix, repeat using only the keyboard.',
      docs: 'https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html',
    }),
    {
      id: 'team-close',
      mode: 'board',
      title: 'Close a sprint and run a retro',
      minutes: 8,
      why: 'The demo looks good, but one ticket still fails keyboard checks. Closing a sprint should tell the truth about what is usable.',
      steps: [
        'At the Sprint Review, inspect the working result with stakeholders and adapt the next priorities. Say what remains at risk.',
        'On this Jira board only the rightmost column is complete. Move unfinished work back for ordering or into an agreed future sprint. The board’s mapping must reflect the team’s Definition of Done.',
        'At the retrospective, choose one team improvement, an owner and a date to evaluate it.',
      ],
      example:
        'Review  Cart preserved, keyboard retry still blocked\nDecision  Hold the combined release\nRetro  Pair with QA on day 1 of the next sprint\nSignal  Keyboard issues found before code review',
      task: 'Prepare the closeout. The team agreed to put only the unresolved keyboard fix in the next sprint. Return unprioritized requests to the backlog. Mark verified work Done.',
      columns: ['Review', 'Backlog', 'Next sprint', 'Done'],
      cards: [
        {
          id: 'PAY-4',
          title: 'Safe decline code integrated. All required checks passed.',
          to: 3,
          why: 'This meets the completion criteria.',
        },
        {
          id: 'SHOP-22',
          title: 'Keyboard retry fails. Owner and next sprint agreed.',
          to: 2,
          why: 'An unfinished fix needs a visible new plan. It cannot receive completion credit.',
        },
        {
          id: 'SHOP-24',
          title: 'New banner request. No priority decision.',
          to: 1,
          why: 'This request still needs refinement and ordering.',
        },
        {
          id: 'SHOP-21',
          title: 'Cart recovery verified with the real test API. All checks passed.',
          to: 3,
          why: 'The cart itself is verified. Release readiness for the entire flow is a separate decision.',
        },
      ],
      hint: 'Two tickets satisfy the quality checks. Only one unfinished item has a confirmed slot.',
      success: 'Two items are Done. The goal is incomplete until keyboard retry works.',
      takeaway: 'Report the outcome, then change one part of how the team works.',
      challenge: 'Give a review update and write a retro action with an owner and a measure.',
      model:
        'Cart recovery and error codes passed. We’re holding rollout because keyboard users still cannot retry. Next sprint the UI lead and QA will test with a keyboard on day one. We’ll compare when the first access issue was found.',
      docs: jira,
    },
  ],
}
export default [team]
