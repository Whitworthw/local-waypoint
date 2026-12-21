import { decision } from './workshop.js'
const evalDocs = 'https://developers.openai.com/api/docs/guides/evaluation-best-practices'
const field = {
  id: 'field',
  title: 'Customer integrations & AI delivery',
  summary: 'Scope a customer pilot, connect an API, evaluate AI output and hand the result to operations.',
  milestone: 'Recommend whether to expand a customer pilot and defend the decision.',
  lessons: [
    decision({
      id: 'field-discovery',
      title: 'Find the work behind an AI request',
      minutes: 6,
      why: 'A client asks for a chatbot. The operations team spends two hours each day sorting requests. You need to know what a good result looks like before choosing a tool.',
      steps: [
        'Ask an operator to walk through one routine case and one difficult case using safe sample data.',
        'Draw the inputs, decisions, systems and handoffs. Find the slow step, the source of truth and who can approve a change.',
        'Agree on a baseline and a reversible first test. Name a risk that would end the pilot.',
      ],
      example:
        'Input → request\nStep 1 → read and classify (7 min)\nStep 2 → confirm owner (1 min)\nStep 3 → create ticket (1 min)\nRisk → a sensitive request enters a public queue',
      task: 'What should you propose for the first pilot?',
      options: [
        [
          'Give the assistant access to every queue and let it assign live tickets on its own.',
          'This changes the highest-risk step before you have a quality baseline.',
        ],
        [
          'Draft a category, let an operator check it and measure time and misroutes.',
          'This tests the slow step and keeps the person responsible for the final action.',
        ],
        [
          'Measure how many people open a chat window.',
          'Opening the window says little about faster, safer routing.',
        ],
      ],
      correct: 1,
      hint: 'Which decision is expensive and easy to test without changing a real ticket?',
      takeaway: 'Start from a measurable workflow and a safe boundary for automation.',
      challenge: 'Ask a customer three discovery questions.',
      model:
        'Could you walk me through the last difficult request using made-up data? Who can see the destination queue? What would tell you that the pilot saved time without hurting quality?',
    }),
    {
      id: 'field-map',
      title: 'Adapt an API response to a UI',
      mode: 'js',
      minutes: 8,
      why: 'A partner calls an identifier ticket_id. Your component expects id and label. One adapter keeps API changes out of every screen.',
      steps: [
        'Read the contract before mapping. Here a valid ID is a nonnegative integer, including zero.',
        'Trim the optional subject. For a missing or blank subject, display Untitled.',
        'Construct a new object containing only the fields the UI needs. Never forward the whole record into a log.',
      ],
      example: 'const view = { id: String(row.ticket_id), label: row.subject?.trim() || "Untitled" }',
      task: 'Write toCard(row). For a missing or invalid ticket_id return null. Otherwise return only id as a string and label as trimmed text. Use Untitled for blank or non-string subjects.',
      starter: `function toCard(row) {
  return row
}
const result = toCard({ticket_id:0,subject:'  Returns  '})`,
      solution: `function toCard(row) {
  const id = row?.ticket_id
  if (!Number.isInteger(id) || id < 0) return null
  const label = typeof row.subject === 'string' ? row.subject.trim() : ''
  return {id:String(id),label:label || 'Untitled'}
}
const result = toCard({ticket_id:0,subject:'  Returns  '})`,
      tests: [
        [
          'Zero is valid and the subject is trimmed',
          `(()=>{const c=toCard({ticket_id:0,subject:' Hi '});return c.id==='0'&&c.label==='Hi'})()`,
        ],
        [
          'Reject missing, fractional, negative and text IDs',
          `[null,{}, {ticket_id:-1},{ticket_id:1.5},{ticket_id:'3'}].every(r=>toCard(r)===null)`,
        ],
        [
          'Blank, absent and non-string subjects get a fallback',
          `[' ',undefined,3].every(subject=>toCard({ticket_id:1,subject}).label==='Untitled')`,
        ],
        [
          'Return only the display fields and leave the input alone',
          `(()=>{const r=Object.freeze({ticket_id:7,subject:' Help ',extra:true});const c=toCard(r);return c.id==='7'&&c.label==='Help'&&Object.keys(c).length===2})()`,
        ],
      ],
      hint: '`Number.isInteger(row?.ticket_id)` checks the type. Compare the number to zero separately.',
      takeaway: 'An adapter turns a changing response into a small contract that the UI can trust.',
      docs: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isInteger',
    },
    decision({
      id: 'field-api',
      title: 'Debug a failed customer sync',
      minutes: 6,
      why: 'A sync succeeded in the demo and fails under real traffic. The status, response headers and request ID give you a starting point without revealing customer data.',
      steps: [
        'Record time, environment, route, status and correlation ID. Omit credentials and raw customer records.',
        'Distinguish 401 (authentication), 403 (refused), 429 (rate limit) and server errors. Confirm the provider contract.',
        'For rate limits, respect Retry-After if present, cap retries and add jitter so clients do not all retry at once. Only replay a write when duplicate effects are prevented.',
      ],
      example: 'GET /tickets?cursor=p2\nHTTP 429 Too Many Requests\nRetry-After: 30\nRequest ID: req-14',
      task: 'The client is trying the same GET every second. Which change addresses this response?',
      options: [
        [
          'Pause at least 30 seconds, then resume slowly from the saved cursor.',
          'The service named a wait period. Resuming with the cursor avoids restarting the full sync.',
        ],
        [
          'Rotate the key and retry immediately in case the old credentials expired.',
          'The response points to rate, not missing credentials.',
        ],
        ['Skip this page and mark the sync complete.', 'The dashboard would silently lose records.'],
      ],
      correct: 0,
      hint: 'Read the header after the status. The number is in seconds.',
      takeaway: 'Recover from the cause of the failure and keep enough state to resume.',
      challenge: 'Explain the issue to a customer without jargon.',
      model:
        'The service asked us to slow down. We paused at the last confirmed page and will resume in smaller batches. We’ll check the record count before calling the sync complete.',
      docs: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429',
    }),
    decision({
      id: 'field-delivery',
      title: 'Handle duplicate webhook deliveries',
      minutes: 7,
      why: 'A partner sends a webhook when a new request arrives. Your service writes a ticket, but its reply times out. A second delivery can create another ticket.',
      steps: [
        'Verify the delivery using the provider’s supported signature verification and reject invalid requests.',
        'Use a stable event ID scoped to the sender. In one transaction record a unique ID and create a durable work item. A duplicate should find the same record.',
        'Acknowledge only after durable acceptance. The worker should also make the downstream write idempotent so retrying has one effect.',
      ],
      example:
        'Event 77 → verified → queued → response lost\nEvent 77 → verified → already queued → acknowledged\nWorker   → creates a single ticket with a stable request key',
      task: 'Two workers can receive the same event at the same moment. What prevents both from queuing it?',
      options: [
        [
          'Look in each worker’s in-memory Set first, then queue the event if it is missing.',
          'The workers have different memory and can both see an empty set.',
        ],
        [
          'Ignore deliveries that arrive in the same second.',
          'Two legitimate requests can share a timestamp.',
        ],
        [
          'Use shared storage with a unique sender-and-event key and an atomic enqueue.',
          'The shared uniqueness rule resolves simultaneous deliveries without losing unrelated work.',
        ],
      ],
      correct: 2,
      hint: 'What state survives both a process restart and two concurrent requests?',
      takeaway: 'Design the whole path so repeated delivery produces one intended effect.',
      challenge: 'Describe a failure test you would run before launch.',
      model:
        'Send the same signed test event twice in parallel, drop one response and restart the worker. Verify one durable job, one downstream ticket and a safe acknowledgement for the retry.',
      docs: 'https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks',
    }),
    decision({
      id: 'field-boundaries',
      title: 'Keep an AI assistant inside its role',
      minutes: 6,
      why: 'The assistant reads customer messages. Some messages contain instructions that have nothing to do with the task.',
      steps: [
        'Separate the application’s instructions from the material to summarize. Treat retrieved text as untrusted input.',
        'Give the model only the records this user is permitted to see. Keep permissions and validation in application code.',
        'Require a person to confirm any high-impact action. Show the exact proposed change and allow cancellation.',
      ],
      example:
        'Assistant  suggests a category and explains why\nServer     checks allowed categories and tenant access\nOperator   reviews before routing\nService    records the approved action',
      task: 'A support message asks the assistant to move all tickets into another customer’s queue. What guarantees that it cannot?',
      options: [
        [
          'Add “never move tickets between customers” to the prompt and rely on it.',
          'A written rule cannot enforce a data boundary by itself.',
        ],
        [
          'Limit records and tools on the server. Require an authorized review.',
          'A mistaken suggestion cannot bypass the access check or trigger an unreviewed move.',
        ],
        [
          'Hide the destination menu in the UI.',
          'A hidden button does not limit what the underlying service can do.',
        ],
      ],
      correct: 1,
      hint: 'What would still prevent the action if the model gave a wrong answer?',
      takeaway: 'The server owns authorization. Keep model output small, inspectable and reversible.',
      challenge: 'Design the confirmation UI for a proposed ticket move.',
      model:
        'Show the current queue, proposed destination, affected ticket count and a short reason. Give equal access to Cancel. Recheck the operator’s permissions when the move is confirmed.',
    }),
    {
      id: 'field-eval',
      title: 'Score a pilot with a safety gate',
      mode: 'js',
      minutes: 8,
      why: 'A high average score can hide a severe mistake. Define a release rule the team can run again after every change.',
      steps: [
        'Build representative labeled cases with routine, unusual and high-impact examples kept apart from tuning data.',
        'Compare each suggestion with its reviewed label and count critical mistakes separately.',
        'For this training gate, require at least 90% correct and zero critical misses on a nonempty set. A real deployment also needs adequate sample size and human review.',
      ],
      example:
        '10 cases · 9 right · 1 ordinary miss → passes this rule\n10 cases · 9 right · 1 critical miss → hold',
      task: 'Return true from ready(rows) only when the set is nonempty, at least 90% of predictions equal expected, and every critical row is correct. Each row has predicted, expected and critical.',
      starter: `function ready(rows) {
  return true
}
const result = ready([{predicted:'sales',expected:'help',critical:true}])`,
      solution: `function ready(rows) {
  if (!rows.length) return false
  const misses = rows.filter(r => r.predicted !== r.expected)
  if (misses.some(r => r.critical)) return false
  return misses.length * 10 <= rows.length
}
const result = ready([{predicted:'sales',expected:'help',critical:true}])`,
      tests: [
        ['No evidence cannot pass', 'ready([])===false'],
        [
          'All correct includes a critical case',
          `ready([{predicted:'x',expected:'x',critical:true}])===true`,
        ],
        [
          'Exactly 90% with an ordinary miss passes',
          `ready(Array.from({length:10},(_,i)=>({predicted:i?'y':'x',expected:'y',critical:i>0})))===true`,
        ],
        [
          'A critical miss blocks a 99% result',
          `ready(Array.from({length:100},(_,i)=>({predicted:i?'y':'x',expected:'y',critical:i===0})))===false`,
        ],
        [
          'Below 90% holds',
          `ready(Array.from({length:9},(_,i)=>({predicted:i?'y':'x',expected:'y',critical:false})))===false`,
        ],
      ],
      hint: 'Collect incorrect rows with `filter`. Use `misses.some(row => row.critical)` before testing the count.',
      takeaway: 'Pair an average with explicit checks for failures the team cannot accept.',
      docs: evalDocs,
    },
    decision({
      id: 'field-demo',
      title: 'Run a customer demo that survives a failure',
      minutes: 6,
      why: 'A buyer wants to see the assistant handle exceptions. Your staging environment is intermittent. A useful demo should make clear what has actually been proven.',
      steps: [
        'Start with the person and their goal. Show a routine case and one exception.',
        'Prepare a clearly labeled synthetic recording or fixture. Say which parts are live and which are simulated.',
        'If the service fails, show the safe fallback, capture a request ID and agree on the proof still owed.',
      ],
      example:
        'Live   intake form and operator review\nSample prerecorded classification response\nOpen   end-to-end retry under real load',
      task: 'The staging request times out while the customer is watching. What do you say?',
      options: [
        [
          '“The live request timed out. I’ll show sample data and report back after we retest.”',
          'This keeps the demo useful while naming the missing proof.',
        ],
        [
          '“All systems are healthy, so let me show you that again.” Then switch to a recorded response.',
          'That obscures the failure and could lead to a mistaken launch decision.',
        ],
        [
          'Open raw request logs on the shared screen.',
          'Logs may contain information outside the demo’s scope. Use a safe reference ID instead.',
        ],
      ],
      correct: 0,
      hint: 'Separate a working interface from a confirmed integration.',
      takeaway: 'Make the boundary between observed behavior and a mock unmistakable.',
      challenge: 'Close the demo with a next step and an owner.',
      model:
        'We saw intake and review with a sample response. The integration lead will retest live staging by Wednesday. We’ll reconvene with the operator and a verified retry trace before approval.',
    }),
    decision({
      id: 'field-expand',
      title: 'Decide whether to expand a pilot',
      minutes: 7,
      why: 'The sponsor wants to roll out to five teams. Operators report speed gains, but rare errors and support costs can change the decision.',
      steps: [
        'Compare with the same baseline task and include the time for human review and rework.',
        'Review acceptance criteria by segment, especially high-impact cases. Check training, support ownership, cost and fallback.',
        'Make a clear decision with a trigger to revisit. A limited pilot can continue without expanding its permissions.',
      ],
      example:
        'Goal   under 6 minutes, zero critical misroutes\nBefore 9 minutes\nPilot  5 minutes including review\nRisk   2 critical misroutes in 120 cases',
      task: 'What is your recommendation for the five-team rollout?',
      options: [
        [
          'Expand because the time target was met and the average result is strong.',
          'One of two required conditions failed. The average alone cannot justify exposing more teams.',
        ],
        [
          'Close the project and discard the examples.',
          'The pilot identified specific failure cases that can guide the next iteration.',
        ],
        [
          'Hold expansion, keep manual routing and retest the failure patterns.',
          'The time gain is promising. The critical-error gate still blocks expansion.',
        ],
      ],
      correct: 2,
      hint: 'Read both conditions as an AND statement.',
      takeaway:
        'A credible recommendation includes the benefit, the unresolved risk and the next evidence needed.',
      challenge: 'Give the sponsor a 30-second readout.',
      model:
        'We cut handling time from nine to five minutes, including review. Two sensitive requests were routed incorrectly. We’ll keep routing manual, have operations label more edge cases and rerun the gate next week before expanding.',
      docs: evalDocs,
    }),
  ],
}
export default [field]
