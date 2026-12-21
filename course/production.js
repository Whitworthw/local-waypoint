import { decision } from './workshop.js'
const git = 'https://git-scm.com/docs/git-merge'
const testDocs = 'https://playwright.dev/docs/best-practices'
const quality = {
  id: 'production',
  title: 'Pull requests & production quality',
  summary: 'Resolve a conflict, debug a failing check and recover a release.',
  milestone: 'Ship a small change with a test plan, release checks and a fallback.',
  lessons: [
    decision({
      id: 'quality-conflict',
      title: 'Resolve a merge conflict without losing work',
      minutes: 6,
      why: 'Two changes touch the Save button. Your branch adds a pending state. The other branch adds an accessible name. Picking one side would remove useful behavior.',
      steps: [
        'Start from a clean worktree. Read the issue, both changes and the surrounding code. Ask the other author if their intent is unclear.',
        'In a normal merge, conflict markers show two versions. Edit the final file so it preserves both behaviors and remove the markers.',
        'Stage the resolved file. Inspect the staged diff, test both requirements and finish the merge using the team’s workflow.',
      ],
      example:
        '<<<<<<< HEAD\n<button disabled={saving}><SaveIcon /></button>\n=======\n<button aria-label="Save"><SaveIcon /></button>\n>>>>>>> main',
      task: 'What should the resolved button contain?',
      options: [
        [
          'Only the disabled prop. The icon is clear enough for everyone who sees it.',
          'An icon alone may have no accessible name.',
        ],
        [
          'Only the label. Disable the whole form using CSS.',
          'CSS styling alone does not block keyboard activation or preserve the pending logic.',
        ],
        [
          'Both aria-label="Save" and disabled={saving}. Check them together.',
          'Both changes have a purpose. Verify the combined behavior.',
        ],
      ],
      correct: 2,
      hint: 'List what was true on each side. Preserve both requirements.',
      takeaway:
        'A clean merge means the intended behavior survived, not just that the markers disappeared.',
      challenge: 'Give the other author a short review request.',
      model:
        'I combined the accessible name with the pending guard. Could you check the button with your screen reader while I verify a second activation cannot duplicate the request?',
      docs: git,
    }),
    decision({
      id: 'quality-ci',
      title: 'Fix a flaky browser test',
      minutes: 6,
      why: 'A test passes on a laptop and fails during continuous integration (CI). A fixed sleep finishes before the slower machine shows the results.',
      steps: [
        'Read the first failure and compare the trace, browser, data and network timing. Reproduce with an isolated fixture.',
        'Wait for a user-observable outcome with an appropriate timeout. Locate controls by their accessible role and name when possible.',
        'Repeat under realistic slow conditions. A test should still fail if the feature breaks.',
      ],
      example:
        'await page.getByRole("button", {name:"Save"}).click()\nawait expect(page.getByRole("status")).toHaveText("Saved")',
      task: 'A test sleeps 500 ms, then reads a toast that may need two seconds. What should change first?',
      options: [
        [
          'Retry an assertion for the Saved status and isolate the test record.',
          'This waits for the intended result and keeps other tests from changing the record.',
        ],
        [
          'Sleep ten seconds after every click.',
          'This slows the suite and still relies on timing guesses.',
        ],
        [
          'Retry the entire suite until one run passes, then merge on that result.',
          'A lucky run does not explain the failure.',
        ],
      ],
      correct: 0,
      hint: 'The test should wait for a condition you can observe.',
      takeaway: 'Check what a user sees and keep failure evidence that makes the next diagnosis easier.',
      challenge: 'What should the negative test prove?',
      model:
        'Make the save fail in a controlled fixture. Verify the draft remains editable, one useful error appears and the page never reports success.',
      docs: testDocs,
    }),
    {
      id: 'quality-route',
      title: 'Turn a response into a safe screen state',
      mode: 'js',
      minutes: 8,
      why: 'An API can return an HTTP error without rejecting fetch. A blank list should mean there are no records, not that the service is down.',
      steps: [
        'Inspect the HTTP status before reading data. Route unauthenticated users to sign-in.',
        'Validate the shape of a successful payload. An empty array and missing data need different UI.',
        'Return a small set of states. Decide which actions are safe for the user in each one.',
      ],
      example: 'if (!response.ok) return "error"\nif (!Array.isArray(items)) return "error"',
      task: 'Return "sign-in" for status 401. For any other status except 200, or if items is not an array, return "error". On 200 return "empty" for [] and "ready" for a nonempty array.',
      starter: `function screen(status,items) {
  return items?.length ? "ready" : "empty"
}
const result = screen(503,[])`,
      solution: `function screen(status,items) {
  if(status===401) return "sign-in"
  if(status!==200 || !Array.isArray(items)) return "error"
  return items.length ? "ready" : "empty"
}
const result = screen(503,[])`,
      tests: [
        [
          '401 is handled before inspecting the body',
          `screen(401)==='sign-in' && screen(401, [1])==='sign-in'`,
        ],
        [
          'HTTP errors stay distinct from empty data',
          `screen(503,[])==='error'&&screen(404,[1])==='error'&&screen(403,[1])==='error'&&screen(204,[])==='error'`,
        ],
        ['Malformed data cannot pass', `[undefined,null,'x',{}].every(x=>screen(200,x)==='error')`],
        ['Good empty and populated states', `screen(200,[])==='empty'&&screen(200,[0])==='ready'`],
      ],
      hint: 'Check `status === 401` first. Then use `Array.isArray(items)` before reading length.',
      takeaway:
        'A useful error state gives people a chance to recover. An incorrect empty state can hide a service failure.',
      docs: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch',
    },
    decision({
      id: 'quality-review',
      title: 'Review a change that logs too much',
      minutes: 5,
      why: 'A teammate logs every form field to debug failed submissions. Those values can reach shared logs long after the bug is fixed.',
      steps: [
        'Read what is collected, where it goes, who can access it and how long it stays.',
        'Prefer an approved event with an error category, environment, release and a safe request reference. Use synthetic examples for screenshots.',
        'Make the review actionable. Explain the user impact and a concrete alternative, then verify the failure path.',
      ],
      example:
        'Proposed  log(formValues, responseBody)\nSmaller   log({code: "form_timeout", release, requestRef})',
      task: 'How do you handle a pull request that sends every form value to monitoring?',
      options: [
        [
          'Approve until the issue is diagnosed and promise to delete the extra logs later.',
          'Exposure begins at collection. Cleaning up downstream copies can be difficult.',
        ],
        [
          'Allow only safe diagnostic fields and test that private values never appear.',
          'The team can trace the error while reducing exposure.',
        ],
        [
          'Block all error telemetry indefinitely.',
          'Useful low-risk signals can still help identify and fix the failure.',
        ],
      ],
      correct: 1,
      hint: 'What evidence would distinguish a timeout from invalid input without logging values?',
      takeaway: 'A good review explains the risk, gives a small alternative and defines a test.',
      challenge: 'Write the actual pull request comment.',
      model:
        'Please replace the full form dump with a timeout code, release and approved request reference. It currently includes free text. Could we add a fixture with a sentinel value and verify the event omits it?',
    }),
    decision({
      id: 'quality-flag',
      title: 'Roll out a feature behind a flag',
      minutes: 6,
      why: 'A new editor works in preview. You need a safe way to learn from a small audience before making it the default.',
      steps: [
        'Keep the old path usable while the flag is active. Check both paths and shared data compatibility.',
        'Choose a stable rollout group and watch a user outcome plus error and latency guardrails. Name the rollback owner.',
        'On a breach, pause expansion and verify recovery. After success, schedule removal of old code and the temporary flag.',
      ],
      example:
        'Group    5% of eligible workspaces\nPause    save errors above 2% for 10 minutes\nSignal   3.4% for 12 minutes on new editor, 0.3% on old',
      task: 'Saved documents still work in the old editor. The pause condition is met. What is your first move?',
      options: [
        [
          'Expand the group to see if the rate averages down across more documents.',
          'That exposes more users after a known stop signal.',
        ],
        ['Delete the flag so the new path is consistent.', 'Removing the fallback makes recovery harder.'],
        [
          'Pause expansion, return people to the old editor and check recovery.',
          'This limits user impact and verifies the fallback before diagnosis continues.',
        ],
      ],
      correct: 2,
      hint: 'The team already agreed when to pause. Verify compatibility before switching.',
      takeaway: 'A flag is useful if the fallback still works and the team knows when to use it.',
      challenge: 'Name a case where switching the flag off would be insufficient.',
      model:
        'If the new editor rewrote documents into an incompatible format, the old editor might corrupt them. I would stop writes, protect the documents and use the tested compatibility plan before routing people back.',
    }),
    decision({
      id: 'quality-release',
      title: 'Write a release handoff for the next shift',
      minutes: 6,
      why: 'The person who deployed a fix is going offline. The next person needs enough evidence to decide whether to continue or recover.',
      steps: [
        'Record the issue and deployed revision. Check the actual destination and one representative user path.',
        'Separate what the build proved from what the live check proved. Include a failure case and any missing verification.',
        'Give a clear handoff with the next check, threshold, owner and fallback. Ask the next owner to acknowledge it.',
      ],
      example:
        'Revision  build-42 on 5% of workspaces\nChecked   draft, save and reopen on desktop\nMissing   mobile retry after timeout\nFallback  previous editor via flag',
      task: 'The build passed and desktop looks good. The release requires mobile retry verification. What belongs in the handoff?',
      options: [
        [
          'Keep the rollout at 5%. Share the mobile steps, expected result and rollback rule.',
          'The next shift knows what is verified and what still blocks expansion.',
        ],
        [
          'Call the release complete because CI passed and the desktop layout already looks good.',
          'CI does not prove the missing live behavior.',
        ],
        ['Post only the deployment link.', 'The link omits the unresolved risk and decision rule.'],
      ],
      correct: 0,
      hint: 'What decision will the next person need to make without you?',
      takeaway: 'A handoff should let another person reproduce the check and safely act on the result.',
      challenge: 'Write a four-line handoff.',
      model:
        'Build 42 is on 5% of workspaces. Desktop save and reopen passed. Mobile QA will interrupt a save and retry at 3 pm. Hold expansion unless one document persists and reopen works. Switch back on a duplicate or lost draft.',
    }),
  ],
}
export default [quality]
