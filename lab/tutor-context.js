'use strict';

// Associate a hint with the question that was on screen when it was asked.
// The coding task and the prediction can use different parts of JavaScript.
function tutorHintKeys(c) {
  if (c.cram) return [c.cram.key];
  if (c.phase === 'mock') return c.keys;
  if (c.d) return hintKeysFor(c.d, c.phase === 'predict');
  if (c.card) return conceptNames(c.card.dataset.topic);
  return c.keys || [];
}

function tutorRequestsHint(q) {
  const words = q.trim().toLowerCase().replace(/[’']/g, '');
  return (
    (/\b(?:hints?|clues?|nudge)\b/.test(words) &&
      !/\b(?:no|without|dont want|dont need) (?:a |any )?(?:hints?|clues?|nudge)\b/.test(words)) ||
    /^(?:im stuck|help me (?:start|get started)|where (?:do|should) i start)[.!? ]*$/.test(words)
  );
}

// Only build data for the current question. No saved journal or whole-session
// transcript is added to chat messages.
function lessonContext(c, q) {
  const { phase, scope, d, run, draft, choice } = c;
  const context = { phase, scope, topics: c.keys };
  const current = topics[c.keys?.[0]];
  if (current) context.uiGoal = current.useCase;
  // Supply reference facts for ambiguous punctuation without revealing a prediction.
  if (/\?\?|\?\.|(?:^|\s)\?\s|\b(?:ternary|nullish|optional chaining)\b/i.test(q))
    context.syntaxNotes =
      'test ? a : b is the long-standing conditional operator. Only the chosen branch is evaluated. ES2020 added ?. for optional chaining and ?? for nullish defaults. Only null and undefined are nullish.';
  if (phase === 'cram' && c.cram) {
    context.phase = 'predict';
    context.uiGoal = c.cram.useCase;
    context.exercise = c.cram.prompt;
    context.snippet = c.cram.code;
    if (c.answer)
      Object.assign(context, {
        choice: c.cram.values[c.answer.choice],
        correct: c.cram.correct,
        explanation: c.cram.why,
      });
    else context.choice = 'No choice made yet.';
  } else if (phase === 'predict') {
    context.uiGoal = d.predictionUse;
    context.syntaxCue = d.readCode;
    context.exercise = d.recall;
    context.snippet = d.snippet;
    if (choice === null) context.choice = 'No choice made yet.';
    else
      Object.assign(context, {
        choice: d.choices[choice],
        correct: d.choices[d.correct],
        explanation: d.explain,
      });
  } else if (phase === 'code' || phase === 'mock') {
    Object.assign(context, {
      phase: 'code',
      uiGoal: d.useCase || context.uiGoal,
      exercise: d.prompt,
      parameters: d.params,
      async: Boolean(d.async),
      rule: 'Write the function body only. Keep inputs unchanged.',
      example: d.cases[0],
    });
    if (d.factory)
      Object.assign(context, {
        rule:
          'Write only the body of ' +
          d.factory +
          '(' +
          d.params.join(', ') +
          '). Return a function ' +
          d.handler +
          '(' +
          d.eventParams.join(', ') +
          '). The final test argument is the list of calls to the returned handler. It is never passed to the outer function.',
        remember: d.memory,
        example: { calls: closureCalls(d, d.cases[0][0]), returns: d.cases[0][1] },
      });
    if (c.exampleStep) context.currentExampleStep = c.exampleStep;
    if (run) {
      context.testStatus = run.status;
      context.changedSinceRun = run.code !== draft;
      context.feedback = run.message?.slice(0, 300);
      const specific = q.match(/\b(?:case|test)\s*#?(\d+)/i);
      const i = specific ? Number(specific[1]) - 1 : run.results?.findIndex((r) => !r.passed);
      const test = run.results?.[i];
      if (test && d.cases[i]) {
        const [args, expected] = d.cases[i];
        context.test = {
          number: i + 1,
          scenario: d.caseLabels?.[i],
          args,
          expected,
          actual: test.returned?.slice(0, 400),
          issue: test.issue?.slice(0, 250),
          passed: test.passed,
        };
      }
    }
    if (c.guided && choice !== null && /prediction|guess|choice|snippet/i.test(q))
      context.prediction = { snippet: d.snippet, chosen: d.choices[choice], explanation: d.explain };
    context.draft = draft.slice(0, 2050) + (draft.length > 2050 ? '\n[rest omitted]' : '');
  } else if (phase === 'review') {
    context.review = reviewAdvice();
    if (c.card)
      context.recallCard = {
        topic: c.card.dataset.topic,
        question: c.card.querySelector('h2').textContent,
        snippet: c.card.querySelector('pre').textContent,
        answerShown: !!$('cramAnswer').childElementCount,
      };
  } else if (phase === 'trace') {
    context.uiGoal = $('traceArea').querySelector('.useCase')?.textContent;
    context.step = $('traceArea').innerText?.slice(0, 950);
  } else if (phase === 'reference') {
    const topic = topics[c.keys[0]];
    context.reference = { summary: topic.summary, syntax: topic.syntax, example: topic.uiExample };
    if (comparisonKeys.includes(c.keys[0])) context.array = library.values;
  }
  // Preserve valid JSON, even if newlines or quotes expand a long draft.
  let json = JSON.stringify(context);
  if (json.length > 3900 && context.test) {
    delete context.example;
    json = JSON.stringify(context);
  }
  while (json.length > 3900 && context.draft?.length > 64) {
    const keep = Math.min(context.draft.length - 64, 3900 - json.length + context.draft.length - 20);
    context.draft = context.draft.slice(0, Math.max(0, keep)) + '\n[rest omitted]';
    json = JSON.stringify(context);
  }
  return json.length <= 3900
    ? json
    : JSON.stringify({ phase, scope, exercise: context.exercise, excerpt: json.slice(0, 1000) });
}

async function askGateway(question, c, thread, signal) {
  const history = thread
    .filter((t) => t.source === 'GPT-6 Luna')
    .slice(-3)
    .map((turn) => ({ question: turn.question.slice(0, 360), answer: turn.answer.slice(0, 650) }));
  const request = { question, context: lessonContext(c, question), history };
  if (/\bsk-[a-z0-9_-]{16,}/i.test(JSON.stringify(request))) {
    const error = new Error('Sensitive input');
    error.code = 'sensitive';
    throw error;
  }
  // Default Fetch mode preserves Origin in WebKit with a no-referrer policy. Reject redirects.
  const result = await fetch('/api/tutor', {
    method: 'POST',
    redirect: 'error',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-JS-Practice': 'tutor',
      'X-Waypoint-Session': globalThis.document?.documentElement?.dataset?.session || '',
    },
    body: JSON.stringify(request),
    signal: AbortSignal.any([signal, AbortSignal.timeout(27000)]),
  });
  if (!result.ok || result.redirected || result.headers?.get('content-type')?.includes('text/html')) {
    const error = new Error('Tutor unavailable');
    error.status = result.ok ? 401 : result.status;
    if (!result.ok)
      try {
        error.code = (await result.json()).error;
      } catch {}
    throw error;
  }
  const { answer, model } = await result.json();
  if (model !== 'gpt-6-luna' || typeof answer !== 'string' || !answer.trim())
    throw new Error('Invalid reply');
  return {
    text: answer,
    source: 'GPT-6 Luna',
    topic: conceptNames(question)[0] || c.previousTopic || c.keys[0],
  };
}
