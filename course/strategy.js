import { decision } from './workshop.js'

const strategy = {
  id: 'strategy',
  title: 'Web strategy & team leadership',
  summary: 'Lead a portfolio of work, coach a team and communicate difficult decisions.',
  milestone: 'Give an executive readout with a decision, evidence and a follow-up.',
  lessons: [
    decision({
      id: 'strategy-outcome',
      title: 'Build a 30, 60 and 90-day plan',
      minutes: 6,
      why: 'You have inherited two web teams with a long backlog and slow publishing. Stakeholders ask for a rebuild. You need to find the constraint before making a promise.',
      steps: [
        'First 30 days, shadow authors, operators and engineers. Trace a real request from brief to release.',
        'By day 60, run one reversible improvement against a baseline. Include the cost to the team maintaining it.',
        'By day 90, use evidence to propose the next investment and share what you will stop doing.',
      ],
      example:
        'Median release time  8 days\nContent review       5 days\nImplementation       2 days\nDeployment           1 day',
      task: 'Where should you test your first improvement?',
      options: [
        [
          'Buy a new framework to make deployments faster.',
          'Even if deployment became instant, review would still dominate the timeline.',
        ],
        [
          'Pilot parallel review on a low-risk content type. Track elapsed time and corrections.',
          'This tests the largest wait and watches for quality loss.',
        ],
        [
          'Commit both teams to a full rebuild before meeting authors.',
          'The proposed solution may leave the review queue untouched.',
        ],
      ],
      correct: 1,
      hint: 'Look for waiting time. Ask what might make that delay necessary.',
      takeaway:
        'Use discovery to narrow the first investment. Make a bigger commitment only after the pilot teaches you something.',
      challenge: 'Write a one-sentence objective and two measurable outcomes.',
      model:
        'Help authors publish routine updates safely. Reduce median lead time from eight days to five in the pilot and keep the post-publish correction rate at or below baseline.',
    }),
    decision({
      id: 'strategy-capacity',
      title: 'Budget a quarter without double-booking',
      minutes: 6,
      why: 'Three partners each believe the same developer is available. A shared capacity plan makes the tradeoff visible before deadlines collide.',
      steps: [
        'Use one unit of capacity for this planning exercise. Subtract leave, existing commitments and an explicit support allowance.',
        'Separate must-do work from optional scope. Check whether scarce skills or dependencies make the rough total unrealistic.',
        'Agree on the next decision date and explain what work is being deferred. Revisit the forecast when facts change.',
      ],
      example:
        'Available  20 engineer-weeks after leave\nSupport     4\nRequired    7 accessibility fixes\nGrowth      6 experiment infrastructure\nRefresh     8 full redesign or 3 discovery',
      task: 'Accessibility and the growth experiment are commitments. Which plan fits the quarter while preserving support?',
      options: [
        [
          'Run both commitments and full redesign. Treat support as extra.',
          '7 + 6 + 8 exceeds 20 even before support. The same people cannot cover both.',
        ],
        [
          'Drop the accessibility work and add the redesign.',
          'That changes an agreed commitment without resolving it with stakeholders.',
        ],
        [
          'Plan support, accessibility, experiment infrastructure and three weeks of redesign discovery. Check the design dependency.',
          '4 + 7 + 6 + 3 fits the 20 available. The full refresh still needs a separate decision.',
        ],
      ],
      correct: 2,
      hint: 'Subtract 4 + 7 + 6 from 20. Which scope fits the remainder?',
      takeaway:
        'A plan should include operational work, dependencies and the things you are explicitly deferring.',
      challenge: 'Tell a creative director what they can expect this quarter.',
      model:
        'We can complete discovery and validate the two riskiest interactions. The full build needs five more engineer-weeks. I’ll bring a scoped option to the next planning review.',
    }),
    decision({
      id: 'strategy-vendor',
      title: 'Compare building and buying a platform',
      minutes: 6,
      why: 'A vendor offers instant personalization. The team can also build a smaller version. The first invoice misses ongoing integration and support work.',
      steps: [
        'Agree on nonnegotiable needs such as access controls, accessibility, export and a safe rollback.',
        'Compare the same time period and scope. Include support, migration, review, hosting and the cost of delayed work.',
        'Run a representative use case before committing. Test an exit path and ask who owns failures after launch.',
      ],
      example:
        'One-year example, same units\nBuy   35 license + 15 setup + 10 support = 60\nBuild 45 development + 20 maintenance = 65\nRequired  export all campaign rules in a usable form',
      task: 'The vendor is cheaper but has no demonstrated export. What do you recommend?',
      options: [
        [
          'Require an export-and-restore trial with sample campaigns before ranking the viable options.',
          'A missing requirement can outweigh a five-unit difference. The pilot checks that risk.',
        ],
        [
          'Buy immediately because the first-year total is lower.',
          'The estimate omits the impact of losing access to campaign rules.',
        ],
        [
          'Build immediately because the team prefers its own tools.',
          'Preference alone does not prove maintainability or meet the business requirement.',
        ],
      ],
      correct: 0,
      hint: 'Separate a requirement from a preference before comparing cost.',
      takeaway: 'Compare choices using the same outcomes, time horizon and constraints.',
      challenge: 'Name an observation that could reverse your recommendation.',
      model:
        'If the export round-trip preserves rules and audit history and someone owns support, the vendor becomes credible. If a required field is lost, we need a different option.',
    }),
    decision({
      id: 'strategy-coach',
      title: 'Coach repeated missed handoffs',
      minutes: 6,
      why: 'Two releases waited on an engineer’s late handoff. Jumping straight to a judgment about motivation can hide overload, unclear expectations or a skill gap.',
      steps: [
        'Prepare specific examples and the observed impact. Discuss them privately and ask what made the handoff difficult.',
        'Agree on an observable expectation and offer concrete support. Keep ownership with the person doing the work.',
        'Write down the agreement and a date to check progress. Follow the organization’s people process if problems persist.',
      ],
      example:
        'Observed   Two handoffs arrived after the QA window\nImpact     QA delayed a day each time\nNext test  Draft by noon, flag unknowns by 10\nSupport    Pair on the first test plan',
      task: 'What is the best opening for the one-on-one?',
      options: [
        [
          '“You are unreliable. Why does this keep happening?”',
          'A character judgment can make it harder to surface the actual problem.',
        ],
        [
          '“Both handoffs missed the QA window. Can you walk me through what got in the way?”',
          'It states the behavior and invites information before choosing a remedy.',
        ],
        [
          '“I’ll handle your handoffs from now on.”',
          'This removes a chance to build the skill and creates a dependency on you.',
        ],
      ],
      correct: 1,
      hint: 'Start with something both people could verify.',
      takeaway: 'Combine clear expectations with specific support and a follow-up.',
      challenge: 'Write the follow-up agreement after learning the engineer has two conflicting deadlines.',
      model:
        'I’ll move the lower-priority task today. You’ll share the test plan by noon Wednesday and flag risks by 10. We’ll review the next two handoffs together on Friday.',
    }),
    decision({
      id: 'strategy-enable',
      title: 'Roll out an AI workflow responsibly',
      minutes: 7,
      why: 'A team wants help drafting component documentation. Counting generated words says little about whether reviewers finish sooner or publish fewer mistakes.',
      steps: [
        'Pick an approved tool and a small task with synthetic or permitted inputs. Document what must stay out of prompts.',
        'Use the same test set and review rubric with and without assistance. Include corrections and checking time in the comparison.',
        'Train a second team using a worked example. Define a quality threshold, a manual fallback and an owner for reporting failures.',
      ],
      example:
        'Manual    35 minutes · 1 wrong prop in 20 examples\nAssisted  19 minutes drafting + 20 review · 3 wrong props\nGate      faster end to end with no more wrong props',
      task: 'What does the pilot support?',
      options: [
        [
          'Expand because the first draft took 19 minutes.',
          'The comparison leaves out review and corrections.',
        ],
        [
          'Reward the number of prompts used per person.',
          'Prompt count is activity. The team cares about correct documentation and elapsed time.',
        ],
        [
          'Hold the rollout. Improve the input schema and add a prop check before repeating the pilot.',
          '39 minutes exceeds 35 and error count also rose. A targeted change addresses both risks.',
        ],
      ],
      correct: 2,
      hint: 'Include review time and compare the same definition of finished.',
      takeaway: 'Measure the complete job and the quality of its output, including the human review.',
      challenge: 'Outline a 15-minute enablement session.',
      model:
        'I’ll demonstrate an approved sample, have pairs check a generated prop table against the code, and close by practicing how to flag a wrong answer and switch back to manual editing.',
      docs: 'https://developers.openai.com/api/docs/guides/evaluation-best-practices',
    }),
    decision({
      id: 'strategy-story',
      title: 'Tell a leadership story under pressure',
      minutes: 6,
      why: 'A hiring panel asks about a difficult launch. A list of tools can hide your judgment and the work other people did.',
      steps: [
        'Give the user problem and constraint in one sentence. Identify the decision you actually owned.',
        'Name two credible options and what evidence changed your mind. Credit teammates for their contributions.',
        'Close with a verified outcome, a limitation and what you changed next. Use only details you are allowed to share.',
      ],
      example:
        'Situation  A new filter hid every result on a small screen\nMy choice  Stop expansion and keep the old filter available\nTeam       Design simplified the reset. QA checked small screens.\nResult     The next test group could recover without help.',
      task: 'The team solved the bug together. You owned the launch decision. Which answer shows your contribution most clearly?',
      options: [
        [
          '“I paused rollout after watching the failure. Design and QA tested a fix. I reopened the pilot when everyone in the next session could recover.”',
          'This separates the decision from the team’s execution and gives a bounded result.',
        ],
        [
          '“I personally designed, coded and tested everything.”',
          'That overstates your contribution and gives no insight into how you led.',
        ],
        [
          '“We used modern technology and had a successful launch.”',
          'The outcome and the decision are too vague to evaluate.',
        ],
      ],
      correct: 0,
      hint: 'The panel wants your decision and how you knew it worked.',
      takeaway:
        'A strong answer makes your individual judgment and the team’s contribution easy to distinguish.',
      challenge:
        'Practice a one-minute story. Use this fictional scenario or a sanitized experience. What would you do differently now?',
      model:
        'The filter hid all results at phone width. I chose a reversible pause over a broad release. A designer made reset visible and QA added narrow-screen cases. The next test group recovered without coaching. I would include those widths in the first prototype review.',
    }),
    decision({
      id: 'strategy-brief',
      title: 'Give an executive go or hold decision',
      minutes: 7,
      why: 'An executive has 60 seconds. They need your recommendation, what is at stake and which decision requires their help.',
      steps: [
        'Lead with a specific action and the scope. Give one benefit and one risk in plain language.',
        'Separate observed results from assumptions. Identify the smallest step that reduces uncertainty.',
        'End with an owner, timing and a request. State when you will change direction.',
      ],
      example:
        'Pilot  6 of 20 teams\nOutcome  publish time fell from 8 to 5 days\nRisk  2 teams lost translated previews\nDecision  expand today or spend one week fixing previews',
      task: 'Translated previews are a launch requirement. Which recommendation is easiest to act on?',
      options: [
        [
          'List all 30 pull requests and ask stakeholders to choose a rollout date.',
          'A long inventory leaves the main decision and risks unexplained.',
        ],
        [
          'Keep the six-team pilot, restore previews for the affected teams and request one week for verification before expansion.',
          'The recommendation protects a required outcome and gives a clear next decision.',
        ],
        [
          'Expand because the average publish time improved.',
          'The average hides a known failure for two teams.',
        ],
      ],
      correct: 1,
      hint: 'A decision needs a scope, a consequence and a next check.',
      takeaway: 'Lead with a recommendation that someone can accept, challenge or fund.',
      challenge: 'Write the exact three-sentence sponsor update you would send using these figures.',
      model:
        'I recommend holding expansion for one week. Publishing fell from eight to five days in the pilot, but two teams lost translated previews. I’m asking for a platform engineer and a regional tester to restore and verify those previews before Friday’s review.',
    }),
  ],
}
export default [strategy]
