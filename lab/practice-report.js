'use strict';

const isoNow = () => new Date(Date.now()).toISOString();
const elapsedText = (ms) => clockText(Math.floor(ms / 1000));
const logLabels = {
  tutor: 'Tutor question',
  prediction: 'Prediction',
  hint: 'Hint opened',
  answer: 'Solution viewed',
  reminder: 'Example opened',
  docs: 'JSDoc opened',
  trace: 'Walkthrough opened',
  reference: 'Reference opened',
  exampleStep: 'Worked example',
  demo: 'Tried the interface',
  syntax: 'Syntax checked',
  draft: 'Unrun draft',
  reset: 'Editor reset',
  skip: 'Moved on before passing',
  run: 'Run tests',
  restored: 'Earlier saved progress',
};

// Read completed exchanges from the tutor at export time. Never copy the
// transcript into the event journal or into the separate Move progress file.
function savedExchanges(key) {
  const thread = tutor.chats[key];
  if (!Array.isArray(thread)) return [];
  return thread
    .filter((t) => typeof t?.question === 'string' && typeof t.answer === 'string')
    .map(
      ({
        question,
        answer,
        hintKeys,
        source,
        phase,
        topic,
        askedAt,
        afterAttempt,
        testStatus,
        editedSinceRun,
        reviewTopic,
      }) => ({
        question,
        answer:
          hintKeys && typeof tutorHintTranscript === 'function'
            ? tutorHintTranscript({ answer, hintKeys })
            : answer,
        source,
        phase,
        topic,
        askedAt,
        afterAttempt,
        testStatus,
        editedSinceRun,
        reviewTopic,
      }),
    );
}

function otherConversations() {
  const locations = [
    ...(typeof drillBank === 'undefined'
      ? []
      : Object.keys(tutor.chats).flatMap((id) => {
          const [prefix, key, rep] = id.split('-');
          return prefix === 'drills' && Object.hasOwn(drillBank, key) && drillBank[key][+rep]
            ? [[id, '10 reps · ' + drillName(key) + ' · Question ' + (+rep + 1)]]
            : [];
        })),
    ...traceLabels.map((label, i) => ['trace-' + i, 'Step through · ' + label]),
    ...(typeof interviewBank === 'undefined'
      ? []
      : interviewBank.flatMap((set) =>
          set.parts.map((d, i) => [
            'mock-' + set.id + '-' + i,
            'Mock interview · ' + set.title + ' · ' + d.title,
          ]),
        )),
    ...Object.entries(topics).map(([key, t]) => ['reference-' + key, 'Quick reference · ' + t.label]),
    ...(typeof cramBank === 'undefined'
      ? []
      : Object.keys(cramBank).map((k) => ['cram-' + k, '10 min cram · ' + cramLabel(k)])),
    ['cram', '10 min cram'],
    ['modern', 'What’s new'],
    ['review', 'Session review'],
  ];
  return locations
    .map(([key, section]) => ({ section, turns: savedExchanges(key) }))
    .filter((c) => c.turns.length);
}

// The existing draft/score keys remain compatible with earlier versions.
// Only explicit practice actions and code checkpoints go in this separate log.
class PracticeJournal {
  constructor() {
    this.key = 'js-practice-history-v1';
    this.storageWarning = false;
    this.notes = {};
    this.includeTutorChats = true;
    this.pending = null;
    this.data = { guided: this.empty(), arrays: this.empty() };
    let loaded = false;
    if (!fresh) {
      try {
        const data = JSON.parse(localStorage.getItem(this.key) || 'null');
        if (data && [data.guided, data.arrays].every((b) => b && Array.isArray(b.events))) {
          this.data = data;
          loaded = true;
        }
      } catch {
        this.warn();
      }
    }
    if (!loaded) {
      this.importPrior('guided', guidedLessons, coach.state);
      this.importPrior('arrays', lessons, { drafts });
    }
    for (const bank of Object.values(this.data)) {
      for (const e of bank.events) {
        if (e.type === 'run' && e.status === 'running') e.status = 'interrupted';
      }
    }
    if (this.data.guided.events.length || this.data.arrays.events.length) this.save();
    window.addEventListener('pagehide', () => this.checkpoint());
  }

  empty() {
    return { trackingSince: isoNow(), events: [] };
  }
  resetGuided() {
    this.data.guided = this.empty();
    this.save();
  }
  importPrior(bank, items, state) {
    items.forEach((d, i) => {
      const oldCode = state.drafts[i];
      const earlierPass = bank === 'guided' ? state.passed[i] : seen.has(i) ? true : undefined;
      const choice = state.answers?.[i];
      if (!oldCode && earlierPass === undefined && choice === undefined && !state.revealed?.[i]) return;
      this.data[bank].events.push({
        round: i + 1,
        type: 'restored',
        at: null,
        code: oldCode,
        prediction: choice === undefined ? undefined : d.choices[choice],
        passed: earlierPass,
        solutionViewed: Boolean(state.revealed?.[i]),
      });
    });
  }
  warn() {
    this.storageWarning = true;
    for (const id of ['guidedStorage', 'storage', 'logWarning']) {
      this.notes[id] ??= $(id).textContent;
      $(id).hidden = false;
      $(id).textContent = 'Browser storage unavailable. Download your report before closing this tab.';
    }
  }
  recovered() {
    this.storageWarning = false;
    for (const [id, text] of Object.entries(this.notes)) $(id).textContent = text;
    $('logWarning').hidden = true;
  }
  save() {
    if (fresh) return;
    try {
      if (keep(this.key, this.data) && this.storageWarning) this.recovered();
    } catch {
      this.warn();
    }
  }
  record(type, fields = {}) {
    const bank = guided ? 'guided' : 'arrays';
    const event = {
      round: 1 + (guided ? coach.state.index : current),
      type,
      at: isoNow(),
      timerMs: guided ? coach.elapsed : undefined,
      ...fields,
    };
    this.data[bank].events.push(event);
    this.save();
    return event;
  }
  checkpoint() {
    if ($('practice').hidden || $('coding').hidden) return;
    const bank = guided ? 'guided' : 'arrays';
    const round = 1 + (guided ? coach.state.index : current);
    const raw = code.value;
    if (!raw.trim()) return;
    const last = this.data[bank].events.findLast((e) => e.round === round && e.code !== undefined);
    if (last?.code !== raw) this.record('draft', { code: raw });
  }
  help(type, topic) {
    this.checkpoint();
    this.record(type, { topic });
  }
  beginRun(raw) {
    this.pending = this.record('run', { code: raw, status: 'running' });
  }
  endRun(status, message, tests) {
    if (!this.pending) return;
    const e = this.pending;
    this.pending = null;
    e.status = status;
    e.finishedAt = isoNow();
    if (message) e.message = message;
    if (tests)
      e.results = tests.map((t) => ({
        passed: t.pass === true,
        returned: t.actual ?? null,
        issue: t.issue || undefined,
        truncated: t.truncated || undefined,
      }));
    this.save();
  }

  exercise(bank, d, i, includeChats) {
    const timed = bank === 'guided';
    const state = coach.state;
    const events = this.data[bank].events.filter((e) => e.round === i + 1);
    const prior = events.find((e) => e.type === 'restored');
    const runs = events.filter((e) => e.type === 'run');
    const last = runs.at(-1);
    const finalCode = (timed ? state.drafts : drafts)[i] ?? '';
    const finalTested = Boolean(
      last && last.code === finalCode && ['passed', 'failed'].includes(last.status),
    );
    const choice = timed ? state.answers[i] : undefined;
    const prediction = timed
      ? {
          useCase: d.predictionUse,
          question: d.recall,
          snippet: d.snippet,
          options: d.choices,
          chosen: choice === undefined ? null : d.choices[choice],
          correct: choice === undefined ? null : d.choices[d.correct],
          matched: choice === undefined ? null : choice === d.correct,
          explanation: choice === undefined ? undefined : d.explain,
        }
      : undefined;
    const solutionViewed = Boolean(
      (timed && state.revealed[i]) || events.some((e) => e.type === 'answer' || e.solutionViewed),
    );
    const hintCount = events.filter((e) => e.type === 'hint').length;
    const conversation = savedExchanges(bank + '-' + i);
    const tutorQuestions = Math.max(conversation.length, events.filter((e) => e.type === 'tutor').length);
    const passed = timed ? state.passed[i] === true : seen.has(i);
    let status = finalCode.trim() ? 'Untested draft' : 'No code submitted';
    if (last?.code === finalCode) status = last.status;
    else if (!last && prior && prior.code === finalCode && prior.passed !== undefined)
      status = prior.passed
        ? timed
          ? 'Passed before tracking'
          : 'Earlier pass, draft unverified'
        : 'Earlier failed check';
    const focus = [];
    if (prediction?.matched === false) focus.push('Missed the prediction');
    if (timed && prediction.matched === null) focus.push('Prediction unanswered');
    if (
      !passed ||
      status === 'Untested draft' ||
      (last && last.code !== finalCode) ||
      (last && last.status !== 'passed')
    )
      focus.push(status === 'Untested draft' ? 'Test the latest draft' : 'Finish the code challenge');
    else if (runs.some((e) => ['failed', 'syntax error', 'time limit'].includes(e.status)))
      focus.push('Passed after a retry');
    if (solutionViewed) focus.push('Solution viewed');
    else if (hintCount) focus.push('Hint used');
    return {
      round: i + 1,
      topic: timed ? topicLabels[i] : d.method,
      title: d.title,
      timedMs: timed ? coach.timesAt(coach.elapsed)[i] || 0 : undefined,
      prediction,
      useCase: d.useCase,
      task: d.prompt,
      signature: (d.async ? 'async ' : '') + 'function solve(' + d.params.join(', ') + ')',
      finalCode,
      finalCodeStatus: status,
      finalCodeTested: finalTested,
      passed,
      solutionViewed,
      hintCount,
      tutorQuestions,
      tutorConversation: includeChats && conversation.length ? conversation : undefined,
      savedExchanges: conversation.length,
      runCount: runs.length,
      focus,
      testCases: runs.length
        ? d.cases.map(([args, expected], k) => ({
            case: k + 1,
            scenario: d.caseLabels[k],
            input: Object.fromEntries(d.params.map((p, j) => [p, args[j]])),
            expected,
          }))
        : [],
      events,
    };
  }
  build(includeChats = this.includeTutorChats) {
    const rounds = guidedLessons.map((d, i) => this.exercise('guided', d, i, includeChats));
    const arrays = lessons
      .map((d, i) => this.exercise('arrays', d, i, includeChats))
      .filter((r) => r.events.length || r.finalCode || r.passed || r.savedExchanges);
    const extra = otherConversations();
    const otherCount = extra.reduce((sum, c) => sum + c.turns.length, 0);
    const all = [...rounds, ...arrays];
    const used = rounds.filter((r) => r.prediction.matched !== null);
    const mockInterviews = typeof mock === 'undefined' || !mock ? [] : mock.report();
    const methodPractice = typeof drills === 'undefined' || !drills ? [] : drills.report();
    const extraRuns = [...mockInterviews, ...methodPractice].reduce(
      (sum, r) => sum + r.events.filter((e) => e.type === 'run').length,
      0,
    );
    return {
      version: 2,
      generatedAt: isoNow(),
      trackingSince: this.data.guided.trackingSince,
      includeTutorChats: includeChats,
      otherTutorConversations: includeChats ? extra : undefined,
      hasEarlierProgress: all.some((r) => r.events.some((e) => e.type === 'restored')),
      summary: {
        rounds: rounds.length,
        complete: rounds.filter((r) => r.prediction.matched !== null && r.passed).length,
        timedMs: coach.elapsed,
        unallocatedMs: Math.max(0, coach.elapsed - rounds.reduce((sum, r) => sum + r.timedMs, 0)),
        predictionsAnswered: used.length,
        predictionsCorrect: used.filter((r) => r.prediction.matched).length,
        codePassed: rounds.filter((r) => r.passed).length,
        recordedRuns: all.reduce((sum, r) => sum + r.runCount, extraRuns),
        tutorQuestions: all.reduce((sum, r) => sum + r.tutorQuestions, otherCount),
        savedExchanges: all.reduce((sum, r) => sum + r.savedExchanges, otherCount),
        arrayExercises: arrays.length,
      },
      guided: rounds,
      arrayPractice: arrays,
      mockInterviews,
      methodPractice,
      cramSessions: typeof morning === 'undefined' ? [] : morning.report(),
      arrayTrackingSince: arrays.length ? this.data.arrays.trackingSince : undefined,
    };
  }
}

function reviewPriorities(report) {
  const items = [...report.guided, ...report.arrayPractice];
  return items
    .filter((r) => r.focus.length && (r.events.length || r.finalCode || r.passed))
    .map((r) => ({
      topic: r.topic,
      title: r.title,
      reasons: r.focus,
      priority:
        (!r.passed ? 4 : 0) + (r.prediction?.matched === false ? 2 : 0) + (r.solutionViewed ? 1 : 0),
    }))
    .sort((a, b) => b.priority - a.priority);
}

function reportOverview(report) {
  const s = report.summary;
  const lines = [
    'JavaScript practice report',
    'Generated ' + report.generatedAt,
    'Guided tracking since ' + report.trackingSince,
    '',
    s.complete +
      ' of ' +
      s.rounds +
      ' guided rounds complete  ·  ' +
      elapsedText(s.timedMs) +
      ' on the timer',
    s.predictionsCorrect +
      ' correct predictions out of ' +
      s.predictionsAnswered +
      ' answered  ·  ' +
      s.codePassed +
      ' of ' +
      s.rounds +
      ' code challenges passed',
    s.recordedRuns + ' recorded test runs across all practice',
    ...(report.methodPractice?.length
      ? [report.methodPractice.length + ' questions practiced in 10 reps']
      : []),
    ...(report.mockInterviews?.length
      ? [report.mockInterviews.length + ' mock interview parts practiced']
      : []),
    'Time by round excludes pauses and work after the 30-minute timer expired.',
  ];
  if (s.tutorQuestions) {
    lines.push(
      s.tutorQuestions + ' tutor ' + (s.tutorQuestions === 1 ? 'question' : 'questions') + ' recorded.',
    );
    if (!report.includeTutorChats) lines.push('Tutor conversations excluded from this export.');
    else {
      if (s.tutorQuestions > s.savedExchanges)
        lines.push('Some earlier questions have no saved conversation.');
      const groups = [...report.guided, ...report.arrayPractice]
        .filter((r) => r.savedExchanges)
        .map((r) => ({ name: r.title, count: r.savedExchanges }));
      for (const c of report.otherTutorConversations)
        groups.push({ name: c.section, count: c.turns.length });
      if (groups.length) {
        lines.push('', 'Where I asked for help');
        for (const g of groups.sort((a, b) => b.count - a.count))
          lines.push('• ' + g.name + '  ·  ' + g.count + (g.count === 1 ? ' question' : ' questions'));
      }
    }
  }
  if (s.unallocatedMs)
    lines.push(elapsedText(s.unallocatedMs) + ' on the timer predates per-round timing.');
  if (s.arrayExercises)
    lines.push(
      s.arrayExercises +
        ' separate array exercises included. Array history is tracked separately from the timed session.',
    );
  if (report.hasEarlierProgress)
    lines.push(
      'Earlier saved work is included where available. Attempts and help use before tracking may be missing.',
    );
  const focus = reviewPriorities(report);
  if (focus.length) {
    lines.push('', 'Topics to revisit');
    for (const item of focus) lines.push('• ' + item.title + '  ·  ' + item.reasons.join(', '));
  }
  return lines.join('\n');
}

function transcriptText(turns) {
  const phases = { predict: 'Predict', code: 'Write code', mock: 'Mock interview', drill: '10 reps' };
  return turns
    .map((turn, i) => {
      const context = ['Question ' + (i + 1), phases[turn.phase], turn.reviewTopic];
      if (turn.afterAttempt)
        context.push('After attempt ' + turn.afterAttempt + ' (' + turn.testStatus + ')');
      if (turn.editedSinceRun) context.push('Draft edited since the test');
      if (turn.askedAt) context.push(turn.askedAt);
      return [
        context.filter(Boolean).join('  ·  '),
        'You',
        turn.question,
        'Tutor' + (turn.source ? ' · ' + turn.source : ''),
        turn.answer,
      ].join('\n');
    })
    .join('\n\n');
}

function reportExercise(r) {
  const lines = [
    (r.prediction ? 'Round ' : 'Array exercise ') + String(r.round).padStart(2, '0') + '  ·  ' + r.title,
    r.topic +
      '  ·  ' +
      r.finalCodeStatus +
      '  ·  ' +
      r.runCount +
      ' recorded runs' +
      (r.prediction ? '  ·  ' + elapsedText(r.timedMs) + ' timed' : ''),
  ];
  const q = r.prediction;
  if (q) {
    if (q.useCase) lines.push('', 'Predict    ' + q.useCase);
    lines.push(q.question, q.snippet, 'Choices    ' + q.options.join('  |  '));
    if (q.chosen !== null)
      lines.push(
        'My answer  ' + q.chosen + (q.matched ? '  ✓' : '  ×'),
        'Correct    ' + q.correct,
        q.explanation,
      );
    else lines.push('Prediction unanswered');
  }
  if (r.useCase) lines.push('', 'Write code    ' + r.useCase);
  lines.push('Task    ' + r.task, r.signature);
  if (r.focus.length) lines.push('Review    ' + r.focus.join(' · '));
  if (r.testCases.length) {
    lines.push('Test inputs and expected values');
    for (const t of r.testCases)
      lines.push(
        '  #' +
          t.case +
          '  ' +
          t.scenario +
          '  ·  ' +
          JSON.stringify(t.input) +
          '  →  ' +
          JSON.stringify(t.expected),
      );
  }
  let count = 0,
    printedCode;
  for (const e of r.events) {
    const when = e.at ? e.at + '  ·  ' : '';
    let title = logLabels[e.type] || e.type;
    if (e.type === 'run') title = 'Attempt ' + ++count + '  ·  ' + e.status;
    lines.push(when + title + (e.topic ? '  ·  ' + e.topic : ''));
    if (e.type === 'restored') {
      if (e.passed !== undefined) lines.push(e.passed ? 'Earlier pass recorded.' : 'Earlier check failed.');
      if (e.solutionViewed) lines.push('Solution previously viewed.');
    }
    if (e.type === 'prediction') lines.push('Selected ' + e.choice);
    if (e.code !== undefined) {
      if (e.type === 'run' || e.code !== printedCode) lines.push(e.code || '(empty editor)');
      printedCode = e.code;
    }
    if (e.message) lines.push(e.message);
    if (e.results)
      e.results.forEach((result, i) => {
        const actual = result.returned ?? '(no value)';
        lines.push(
          '  #' +
            (i + 1) +
            '  ' +
            (result.passed ? 'PASS' : 'FAIL') +
            '  Returned ' +
            actual +
            (result.truncated ? '  [shortened]' : '') +
            (result.issue ? '  ·  ' + result.issue : ''),
        );
      });
  }
  if (r.finalCode && r.finalCode !== printedCode) lines.push('Latest editor contents', r.finalCode);
  else if (!r.finalCode && printedCode) lines.push('The editor is now empty.');
  if (r.tutorConversation) lines.push('', 'Tutor conversation', transcriptText(r.tutorConversation));
  return lines.join('\n');
}

function reportSections(report) {
  const sections = [reportOverview(report), ...report.guided.map(reportExercise)];
  const coding = [...(report.mockInterviews || []), ...(report.methodPractice || [])].map((m) => {
    const lines = m.round
      ? [
          '10 reps · ' + m.problem + ' · Set ' + m.round + ' · Question ' + m.part,
          m.passed ? (m.review ? 'Passed with practice' : 'Passed on first try') : 'Not passed',
          m.task,
          (m.async ? 'async ' : '') + (m.factory || 'solve') + '(' + m.params.join(', ') + ')',
        ]
      : [
          'Mock interview · ' + m.problem + ' · Part ' + m.part,
          m.title + ' · ' + elapsedText(m.timedMs) + ' on the problem clock',
          m.task,
          'solve(' + m.params.join(', ') + ')',
        ];
    for (const e of m.events) {
      lines.push(
        e.at + ' · ' + (e.type === 'run' ? e.message : e.type + ' ' + (e.key || e.question || '')),
      );
      if (e.code !== undefined) lines.push(e.code || '(empty editor)');
      e.results?.forEach((r, i) => {
        const [args, want] = m.tests[i];
        lines.push(
          '  ' +
            (r.passed ? 'PASS' : 'FAIL') +
            '  ' +
            JSON.stringify(args) +
            '  Expected ' +
            fmt(want) +
            '  Returned ' +
            (r.returned ?? 'no value') +
            (r.issue ? '  ' + r.issue : ''),
        );
      });
    }
    if (m.latestDraft !== m.events.findLast((e) => e.code !== undefined)?.code && m.latestDraft)
      lines.push('Latest draft', m.latestDraft);
    return lines.join('\n');
  });
  sections.splice(1, 0, ...coding);
  if (report.arrayPractice.length)
    sections.push(
      'Additional array practice\nTracking since ' + report.arrayTrackingSince,
      ...report.arrayPractice.map(reportExercise),
    );
  for (const run of report.cramSessions || []) {
    const lines = [
      '10 min cram · ' + run.startedAt,
      run.status + ' · ' + elapsedText(run.elapsedMs) + ' active',
      run.correct + ' correct · ' + run.unanswered + ' unanswered',
      run.topics.join(' · '),
    ];
    run.attempts.forEach((a, i) => {
      lines.push('', i + 1 + '. ' + a.topic + ' · ' + (a.useCase || a.prompt));
      if (a.useCase) lines.push(a.prompt);
      lines.push(
        a.snippet,
        'My answer  ' + a.selected + (a.correct ? '  ✓' : '  ×'),
        'Correct    ' + a.expected,
        a.why,
      );
    });
    sections.push(lines.join('\n'));
  }
  for (const c of report.otherTutorConversations || [])
    sections.push('Tutor conversation · ' + c.section + '\n' + transcriptText(c.turns));
  return sections;
}

function preparePrint(report) {
  const area = $('printArea');
  replace(area);
  for (const section of reportSections(report)) {
    const [title, ...body] = section.split('\n');
    const block = make('section');
    block.append(make('h2', title), make('pre', body.join('\n')));
    area.append(block);
  }
}

function downloadPractice(content, extension, generatedAt) {
  const type = extension === 'json' ? 'application/json' : 'text/plain';
  const url = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }));
  const link = make('a');
  link.href = url;
  link.download = 'JavaScript-practice-' + generatedAt.slice(0, 19).replaceAll(':', '-') + 'Z.' + extension;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

async function copyPractice(text, preview, notice) {
  // Async clipboard access isn't available on every page, such as one served over
  // plain HTTP. Keep a selectable preview as a final fallback.
  const success = 'Copied. Paste it into ChatGPT for feedback.';
  if (navigator.clipboard?.writeText)
    try {
      await navigator.clipboard.writeText(text);
      notice.textContent = success;
      return;
    } catch {}
  const buffer = make('textarea');
  buffer.className = 'copyBuffer';
  buffer.readOnly = true;
  buffer.value = text;
  document.body.append(buffer);
  const focus = document.activeElement;
  let copied = false;
  try {
    buffer.focus({ preventScroll: true });
    buffer.select();
    copied = Boolean(document.execCommand?.('copy'));
  } catch {
  } finally {
    buffer.remove();
    focus?.focus({ preventScroll: true });
  }
  if (copied) {
    notice.textContent = success;
    return;
  }
  preview.parentElement.open = true;
  const selection = window.getSelection(),
    range = document.createRange();
  range.selectNodeContents(preview);
  selection.removeAllRanges();
  selection.addRange(range);
  notice.textContent = 'Report selected. Press ⌘C or Ctrl+C to copy it.';
}

// Keep each mode's own scoring rules. A retry set and its original set both
// appear in the export, while mock parts keep only their current draft.
function reportActivity(report) {
  const {
    summary: s,
    methodPractice: reps,
    mockInterviews: mocks,
    arrayPractice: arrays,
    cramSessions: cram,
  } = report;
  const list = make('ul', undefined, 'reviewActivity');
  list.setAttribute('aria-label', 'What you practiced');
  const count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
  function topicsOf(names) {
    const namesSeen = [...new Set(names)];
    return (
      namesSeen.slice(0, 2).join(', ') +
      (namesSeen.length > 2 ? ' + ' + (namesSeen.length - 2) + ' more' : '')
    );
  }
  function add(mode, detail, result, complete = false) {
    const row = make('li');
    row.append(
      make('strong', mode),
      make('span', detail),
      make('b', result, complete ? 'activityComplete' : ''),
    );
    list.append(row);
  }
  if (reps.length) {
    const passed = reps.filter((r) => r.passed).length;
    add(
      '10 reps',
      topicsOf(reps.map((r) => r.problem)),
      passed + ' of ' + count(reps.length, 'rep') + ' passed',
      passed === reps.length,
    );
  }
  if (
    s.predictionsAnswered ||
    s.codePassed ||
    s.timedMs ||
    report.guided.some((r) => r.runCount || r.finalCode)
  ) {
    add(
      'Refresher',
      elapsedText(s.timedMs) + ' practiced',
      s.complete + ' of ' + s.rounds + ' rounds done',
      s.complete === s.rounds,
    );
  }
  if (mocks.length) {
    const passed = mocks.filter((m) => {
      const last = m.events.findLast((e) => e.type === 'run');
      return last?.status === 'passed' && last.code === m.latestDraft;
    }).length;
    add(
      'Mock interview',
      topicsOf(mocks.map((m) => m.problem)),
      passed + ' of ' + count(mocks.length, 'part') + ' passed',
      passed === mocks.length,
    );
  }
  if (arrays.length) {
    const runs = arrays.reduce((n, r) => n + r.runCount, 0);
    add(
      'Array practice',
      topicsOf(arrays.map((r) => r.title)),
      count(arrays.length, 'exercise') + ' · ' + count(runs, 'run'),
    );
  }
  if (cram.length) {
    const answered = cram.reduce((n, r) => n + r.attempts.length, 0);
    const correct = cram.reduce((n, r) => n + r.correct, 0);
    add(
      '10 min cram',
      count(cram.length, 'session'),
      answered ? correct + ' of ' + answered + ' correct' : 'No answers yet',
      answered > 0 && correct === answered,
    );
  }
  return list.children.length
    ? list
    : make(
        'p',
        s.tutorQuestions
          ? 'Your tutor activity is saved. Practice results appear here once you start an exercise.'
          : 'Answer a question or run your code to see your results here.',
        'reviewEmpty',
      );
}

function appendReport(root, report) {
  const summary = report.summary;
  const box = make('section', undefined, 'sharePanel');
  const heading = make('h2', 'Save or share');
  const meta = make(
    'div',
    summary.recordedRuns
      ? summary.recordedRuns + ' test ' + (summary.recordedRuns === 1 ? 'run' : 'runs')
      : '',
    'reportMeta',
  );
  const top = make('div', undefined, 'shareTop');
  top.append(heading, meta);
  const intro = make(
    'p',
    'Share the text file with ChatGPT for feedback on your answers, drafts and test results.',
  );
  const option = make('label', undefined, 'reportChats');
  const toggle = make('input');
  toggle.type = 'checkbox';
  toggle.id = 'includeTutorChats';
  toggle.checked = report.includeTutorChats;
  const count = make('span');
  option.append(toggle, 'Include tutor conversations', count);
  const buttons = make('div', undefined, 'reportActions');
  const notice = make('div', undefined, 'shareNotice');
  notice.setAttribute('role', 'status');
  const details = make('details', undefined, 'reportDetails');
  let text;
  const preview = make('pre');
  preview.id = 'reportPreview';
  preview.tabIndex = 0;
  function refresh(next) {
    report = next;
    const n = report.summary.savedExchanges;
    count.textContent = n + (n === 1 ? ' exchange' : ' exchanges');
    text = reportSections(report).join('\n\n' + '─'.repeat(42) + '\n\n');
    preview.textContent = text;
    notice.textContent = '';
    replace($('printArea'));
  }
  refresh(report);
  toggle.onchange = () => {
    journal.includeTutorChats = toggle.checked;
    if (tutor.isOpen) $('tutorStatus').textContent = tutor.disclosure;
    refresh(journal.build());
  };
  // Review chat can change while this panel is open. Update all exports in place.
  journal.refreshReport = () => {
    if (box.isConnected && !root.hidden) refresh(journal.build());
  };
  details.append(make('summary', 'Preview the full report'), preview);
  details.open = summary.complete === summary.rounds || summary.timedMs >= duration;
  function action(id, label, fn) {
    const el = button(label, fn);
    el.id = id;
    buttons.append(el);
  }
  function download(extension) {
    try {
      downloadPractice(
        extension === 'json' ? JSON.stringify(report, null, 2) : text,
        extension,
        report.generatedAt,
      );
      notice.textContent = 'Check your browser’s downloads for the .' + extension + ' file.';
    } catch {
      notice.textContent = 'The download could not start. Use Copy report or Print instead.';
    }
  }
  action('downloadReport', 'Download report (.txt)', () => download('txt'));
  action('copyReport', 'Copy report', () => copyPractice(text, preview, notice));
  action('printReport', 'Print / Save PDF', () => {
    preparePrint(report);
    window.print();
  });
  action('downloadJson', 'Download JSON', () => download('json'));
  box.append(top, intro, option, buttons, notice);
  if (report.hasEarlierProgress)
    box.append(
      make(
        'p',
        'Includes earlier saved answers and drafts. Only new runs have a full attempt history.',
        'oldData',
      ),
    );
  const privacy =
    fresh || journal.storageWarning ? 'Available in this tab only. ' : 'Stored in this browser. ';
  box.append(make('p', privacy + 'Preview before sharing.', 'privacyLine'), details);
  root.append(box);
  const focus = reviewPriorities(report);
  if (focus.length) {
    const goals = make('div', undefined, 'reviewGoals');
    goals.append(make('h3', 'What to revisit'));
    for (const item of focus.slice(0, 3)) {
      const row = make('p');
      row.append(make('strong', item.title), ' · ' + item.reasons.join(' · '));
      goals.append(row);
    }
    root.append(goals);
  }
}

function appendCram(root, report) {
  // Multiple exercises can point to one concept. Give it just one card.
  const cards = {
    map: [
      'Filter + map',
      'A chart doubles scores above 2. What heights do the bars get?',
      '[1, 4, 3].filter(score => score > 2)\n  .map(score => score * 2)',
      '[8, 6]',
      'filter keeps 4 and 3. Then map doubles each one.',
    ],
    reduce: [
      'Reduce',
      'Shipping costs $10. What’s the total for a $4 item and a $1 item?',
      '[4, 1].reduce((sum, price) => sum + price, 10)',
      '15',
      'Start with $10 for shipping. Add $4 to get $14, then $1 to reach $15.',
    ],
    splice: [
      'Move with splice',
      'Someone drags tab 7. Where does it land?',
      'const tabs = [2, 7, 9];\nconst [moved] = tabs.splice(1, 1);\ntabs.splice(0, 0, moved);\ntabs',
      'Index 0 → [7, 2, 9]',
      'The first call lifts out 7. The second puts it first and removes zero tabs.',
    ],
    arrows: [
      'Arrow functions',
      'A zoom button calls double(4). What width comes back?',
      'const double = width => { width * 2 };\ndouble(4)',
      'undefined',
      'The braces need a return. Without it, the new width never reaches the button.',
    ],
    optional: [
      'Optional chaining',
      'A green dot marks an active user. Should it light up?',
      'const user = { active: false };\nuser?.active ?? true',
      'false',
      'The saved value is false, so the dot stays off. Only null or undefined would trigger the backup.',
    ],
    counts: [
      'Map keys',
      'A menu stores labels by ID. How many IDs does it remember?',
      'const labels = new Map();\nlabels.set(5, "Shop").set("5", "Help");\nlabels.size',
      '2',
      'Map gives the number 5 and the text "5" separate spots.',
    ],
    sort: [
      'Sort + slice',
      'A price list has room for two items. Which prices show up?',
      '[9, 11, 2].sort().slice(0, 2)',
      '[11, 2]',
      'By default, sort reads prices as text. The first digit of 11 comes before 2.',
    ],
    set: [
      'Set',
      'A badge counts selected photos once each. What number does it show?',
      'new Set([3, 8, 3, 8]).size',
      '2',
      'Only photos 3 and 8 are selected. Repeat IDs leave the count alone.',
    ],
    closure: [
      'Closures',
      'The price changes before checkout. Which price does read() show?',
      'let price = 4;\nconst read = () => price;\nprice = 7;\nread()',
      '7',
      'The function reads the price when checkout calls it. By then the price has changed to 7.',
    ],
    async: [
      'Async',
      'Two inboxes each get a message. What counts do their badges show?',
      'const add = async n => n + 1;\nawait Promise.all([add(8), add(2)])',
      '[9, 3]',
      'Each count goes up by 1. Promise.all keeps the inboxes in order even if the second finishes first.',
    ],
    swap: [
      'Destructuring',
      'Two panels trade cards. Which card ends up in panel b?',
      'let a = 3, b = 6;\n[a, b] = [b, a];\nb',
      '3',
      'JavaScript reads both cards before moving either one. Panel b gets the old value of a.',
    ],
    remainder: [
      'Remainder',
      'A gallery has 3 photos. From position 0, go back 8 steps. What does % give before wrapping?',
      '-8 % 3',
      '-2',
      'Two full laps leave 2 steps backward. Add 3 to the negative remainder to get position 1.',
    ],
  };
  const scores = new Map([
    ['map', 0],
    ['reduce', 0],
    ['splice', 0],
  ]);
  function rank(rounds, keys) {
    for (const r of rounds) {
      const key = keys[r.round - 1];
      const failed = r.events.filter(
        (e) => e.type === 'run' && ['failed', 'syntax error', 'time limit'].includes(e.status),
      ).length;
      const score =
        (r.prediction?.matched === false ? 6 : 0) +
        Math.min(failed, 3) * (r.passed ? 1 : 4) +
        Math.min(r.tutorQuestions, 4) +
        Math.min(r.hintCount, 2) +
        (r.solutionViewed ? 2 : 0);
      if (score && cards[key]) scores.set(key, (scores.get(key) || 0) + score);
    }
  }
  rank(report.guided, [
    'arrows',
    'optional',
    'map',
    'reduce',
    'counts',
    'sort',
    'splice',
    'set',
    'closure',
    'async',
  ]);
  rank(report.arrayPractice, [
    'map',
    'map',
    'reduce',
    'reduce',
    'sort',
    'splice',
    'splice',
    'swap',
    'remainder',
    'set',
  ]);
  const deck = [...scores]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([key]) => cards[key]);
  const box = make('section', undefined, 'cram'),
    prompt = make('div'),
    answer = make('div', undefined, 'cramAnswer');
  box.setAttribute('aria-label', 'Quick recall');
  prompt.setAttribute('aria-live', 'polite');
  prompt.setAttribute('aria-atomic', 'true');
  answer.id = 'cramAnswer';
  answer.setAttribute('role', 'status');
  let i = 0;
  const prev = button('Previous', () => show(i - 1)),
    next = button('Next', () => show(i + 1));
  const reveal = button('Show answer', () => toggle(!answer.hasChildNodes()));
  reveal.setAttribute('aria-controls', answer.id);
  function toggle(open) {
    const [, , , value, tip] = deck[i];
    reveal.setAttribute('aria-expanded', String(open));
    reveal.textContent = open ? 'Hide answer' : 'Show answer';
    replace(answer);
    if (open) answer.append(make('code', value), make('p', tip));
  }
  function show(index) {
    i = index;
    const [topic, question, source] = deck[i];
    box.dataset.topic = topic;
    box.dataset.hint = deck[i][4];
    replace(
      prompt,
      make('p', 'Quick recall · ' + (i + 1) + ' of ' + deck.length + ' · ' + topic),
      make('h2', question),
      make('pre', source),
    );
    toggle(false);
    if (box.isConnected) tutor.sync();
    prev.disabled = i === 0;
    next.disabled = i === deck.length - 1;
    if (box.isConnected) reveal.focus({ preventScroll: true });
  }
  const actions = make('div', undefined, 'cramActions');
  actions.append(reveal, prev, next);
  box.append(prompt, actions, answer);
  show(0);
  root.append(box);
}
