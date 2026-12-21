'use strict';

// The drills and mock interview share one editor and isolated test runner.
class CodingExercise {
  stopWorker() {
    clearTimeout(this.timeout);
    if (this.worker) this.worker.terminate();
    this.worker = null;
    if (this.runButton) this.runButton.disabled = false;
  }
  workspace(root, ...instructions) {
    const grid = make('div', undefined, 'exerciseGrid');
    const brief = make('div', undefined, 'brief');
    const pane = make('div', undefined, 'solutionPane');
    brief.append(...instructions);
    grid.append(brief, pane);
    root.append(grid);
    this.buildEditor(pane);
  }
  buildEditor(root) {
    const d = this.d;
    const editor = make('div', undefined, 'editor');
    const tool = make('div', undefined, 'tool');
    tool.append(make('span', d.factory ? 'Your handler' : 'Your solution'));
    const input = (this.editor = make('textarea'));
    input.rows = d.factory ? Math.min(10, d.solution.split('\n').length + 1) : this.editorRows || 7;
    input.spellcheck = false;
    input.autocapitalize = 'off';
    input.dataset.minRows = input.rows;
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('aria-label', 'Write your solution');
    input.placeholder = d.starter;
    input.value = this.part.draft;
    if (d.template) {
      tool.classList.add('withStarter');
      const starter = button('Insert starter', () => {
        if (input.value.trim()) return;
        input.value = d.template;
        const start = d.template.lastIndexOf('//');
        input.setSelectionRange(start, d.template.indexOf('\n', start));
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
      });
      const status = () => (starter.disabled = Boolean(input.value.trim()));
      input.addEventListener('input', status);
      status();
      tool.append(starter);
    } else tool.append(make('span', 'Leave the input unchanged'));
    input.oninput = () => {
      fitEditor();
      this.stopWorker();
      this.part.draft = input.value;
      this.save();
      this.markProgress();
      replace(this.feedback);
      this.nextButton.classList.remove('ready');
    };
    input.onkeydown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        this.run();
      }
    };
    const run = make('div', undefined, 'runrow');
    this.runButton = button('Run tests', () => this.run(), 'mockRun');
    const guide = make(
      'span',
      d.factory ? 'Return a function to handle each event.' : 'Write inside the braces. Use return.',
    );
    guide.append(make('span', '⌘ / Ctrl + Enter', 'shortcut'));
    run.append(this.runButton, guide);
    editor.append(
      tool,
      make(
        'div',
        (d.async ? 'async ' : '') +
          'function ' +
          (d.factory || 'solve') +
          '(' +
          d.params.join(', ') +
          ') {',
        'head',
      ),
      input,
      make('div', '}', 'tail'),
      run,
    );
    const actions = make('div', undefined, 'actions'),
      helpBox = make('div', undefined, 'mockHelp');
    helpBox.hidden = true;
    helpBox.id = root.closest('#drills') ? 'drillHelp' : 'mockHelp';
    function closeHelp() {
      replace(helpBox);
      helpBox.hidden = true;
      for (const b of [hint, answer]) {
        b.setAttribute('aria-expanded', 'false');
        b.textContent = b === hint ? 'Show hint' : 'See answer';
      }
    }
    const openHelp = (kind, b) => {
      const open = b.getAttribute('aria-expanded') === 'true';
      closeHelp();
      if (open) return;
      this.record(kind, { code: this.part.draft });
      helpBox.hidden = false;
      b.setAttribute('aria-expanded', 'true');
      if (kind === 'hint') {
        b.textContent = 'Hide hint';
        const read = (key) => this.record('syntax', { key });
        helpBox.append(
          make('p', d.hint),
          d.factory ? closureDocs(d, () => read('closure')) : syntaxHints(d.keys, read),
        );
      } else {
        b.textContent = 'Hide answer';
        helpBox.append(
          make('h3', 'One way to solve it'),
          make('pre', d.solution),
          make('p', d.why),
          button('Hide and try again', () => {
            closeHelp();
            input.focus();
          }),
        );
      }
      helpBox.scrollIntoView({ block: 'nearest' });
    };
    const hint = button('Show hint', () => openHelp('hint', hint)),
      answer = button('See answer', () => openHelp('answer', answer));
    for (const b of [hint, answer]) b.setAttribute('aria-controls', helpBox.id);
    closeHelp();
    const next = (this.nextButton = this.nextAction());
    actions.append(hint, answer, next);
    this.feedback = make('div', undefined, 'mockFeedback');
    this.feedback.setAttribute('role', 'status');
    root.append(editor, actions, helpBox, this.feedback);
    live?.bind(input, d);
    fitEditor();
    this.hideHelp = closeHelp;
    const runBefore = this.part.events.findLast((e) => e.type === 'run');
    if (runBefore?.code === this.part.draft) this.results(runBefore);
  }
  run() {
    this.stopWorker();
    this.hideHelp();
    const d = this.d,
      raw = this.editor.value;
    const finish = (status, message, results) => {
      this.stopWorker();
      this.record('run', { code: raw, status, message, results });
      this.results(this.part.events.at(-1));
      this.markProgress();
      tutor.sync();
      this.feedback.firstElementChild?.scrollIntoView({ block: 'nearest' });
    };
    if (!raw.trim()) return finish('empty', 'Type a return value or open the hint for syntax.');
    try {
      const worker = (this.worker = lessonWorker(d, raw));
      this.runButton.disabled = true;
      worker.onmessage = (e) => {
        if (worker !== this.worker || !validTestResults(e.data, d)) return;
        const n = e.data.filter((t) => t.pass).length;
        finish(
          n === e.data.length ? 'passed' : 'failed',
          n + ' / ' + e.data.length + ' tests passed',
          e.data.map((t) => ({ passed: t.pass, returned: t.actual ?? null, issue: t.issue || undefined })),
        );
      };
      worker.onerror = (e) => {
        e.preventDefault();
        if (worker === this.worker)
          finish(
            'syntax error',
            (e.message || 'Check your syntax.') +
              (e.lineno > 2 ? ' Check line ' + (e.lineno - 2) + ' of your answer.' : ''),
          );
      };
      this.timeout = setTimeout(() => {
        if (worker === this.worker)
          finish('time limit', 'Check whether your loop or recursive call stops. Two seconds elapsed.');
      }, 2000);
      worker.postMessage(d.cases);
    } catch {
      finish('runner unavailable', 'The code runner could not start. Your draft is still here.');
    }
  }
  results(attempt) {
    const out = this.feedback,
      passed = attempt.status === 'passed';
    out.className = 'mockFeedback ' + (passed ? 'solved' : 'retry');
    replace(out, make('h3', attempt.message));
    if (passed) out.append(make('p', this.d.why));
    if (this.nextButton) this.nextButton.classList.toggle('ready', passed);
    if (!attempt.results) return;
    const failed = attempt.results.findIndex((t) => !t.passed);
    const labels = [
      [
        'A regular query',
        'Repeated labels',
        'Blank query',
        'Spaces inside the text',
        'Nothing matches',
        'Empty list',
        'Punctuation in the query',
      ],
      [
        'Rank and cap the results',
        'Top match arrives last',
        'Preserve ties and repeats',
        'No space for results',
        'Blank query',
        'No match',
        'Empty list',
        'A match at a later word still ranks second',
      ],
    ];
    attempt.results.forEach((t, i) => {
      const [args, want] = this.d.cases[i];
      const label = this.set?.id === 'search' ? labels[this.index]?.[i] : this.d.caseLabels?.[i];
      const detail = moreAbout(
        (t.passed ? '✓ Passed' : 'Check') + ' · ' + (label || 'Case ' + (i + 1)),
        make(
          'pre',
          inputText(this.d, args) +
            '\nExpected   ' +
            fmt(want) +
            '\nReturned   ' +
            (t.returned ?? 'no value'),
        ),
      );
      if (t.issue) detail.append(make('p', t.issue));
      detail.open = i === failed;
      out.append(detail);
    });
  }
}

// The interview runs independently of the scored refresher and the morning clock.
// No user code is evaluated on the main thread.
class MockInterview extends CodingExercise {
  nextAction() {
    const last = this.index === this.set.parts.length - 1;
    return button(
      last ? 'Review & export →' : 'Next part →',
      () => (last ? go('report') : this.go(this.set, this.index + 1)),
      'mockNext',
    );
  }
  constructor() {
    super();
    this.key = 'js-ux-mock-v1';
    this.set = interviewBank[0];
    this.index = 0;
    this.data = {};
    this.started = null;
    this.unsaved = false;
    if (!fresh)
      try {
        const saved = JSON.parse(localStorage.getItem(this.key) || '{}');
        for (const set of interviewBank) {
          const session = saved?.[set.id];
          if (
            session &&
            Array.isArray(session.parts) &&
            session.parts.length === set.parts.length &&
            session.parts.every((p) => p && typeof p.draft === 'string' && Array.isArray(p.events)) &&
            Number.isFinite(session.elapsed) &&
            session.elapsed >= 0
          )
            this.data[set.id] = session;
        }
      } catch {
        this.unsaved = true;
      }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
    window.addEventListener('pagehide', () => this.leave());
  }
  get visible() {
    return !$('interview').hidden;
  }
  get session() {
    return (this.data[this.set.id] ??= {
      elapsed: 0,
      parts: this.set.parts.map(() => ({ draft: '', events: [] })),
    });
  }
  get d() {
    return this.set.parts[this.index];
  }
  get part() {
    return this.session.parts[this.index];
  }
  get elapsed() {
    return Math.min(
      2400000,
      this.session.elapsed + (this.started === null ? 0 : Math.max(0, Date.now() - this.started)),
    );
  }
  save() {
    if (fresh) return;
    try {
      if (!keep(this.key, this.data) || !this.unsaved) return;
      this.unsaved = false;
      if ($('mockSave')) $('mockSave').textContent = this.saveNote;
    } catch {
      this.unsaved = true;
      if ($('mockSave'))
        $('mockSave').textContent =
          'Keep this tab open. Storage is unavailable. Export your report before leaving.';
    }
  }
  get saveNote() {
    return fresh
      ? 'Practice round. Changes aren’t saved.'
      : this.unsaved
        ? 'Keep this tab open and export your report.'
        : 'Your drafts and attempts save in this browser.';
  }
  record(type, fields = {}) {
    this.part.events.push({ at: isoNow(), elapsedMs: this.elapsed, type, ...fields });
    this.save();
  }
  context() {
    const run = this.part.events.findLast((e) => e.type === 'run');
    return {
      phase: 'mock',
      scope: this.set.title + ' · Part ' + (this.index + 1),
      thread: 'mock-' + this.set.id + '-' + this.index,
      d: { ...this.d, useCase: this.set.scenario },
      keys: this.d.keys,
      draft: this.part.draft,
      guided: false,
      choice: null,
      run,
    };
  }
  pause() {
    if (this.started === null) return;
    this.session.elapsed = this.elapsed;
    this.started = null;
    clearInterval(this.interval);
    this.clock();
    this.save();
  }
  clock() {
    if (!this.counter) return;
    const left = 2400000 - this.elapsed;
    this.counter.textContent = clockText(Math.ceil(left / 1000));
    this.timer.textContent = !left
      ? 'Reset timer'
      : this.started !== null
        ? 'Pause'
        : this.elapsed
          ? 'Resume'
          : 'Start 40 min';
    if (!left && this.started !== null) this.pause();
  }
  timeControl() {
    if (this.started !== null) return this.pause();
    if (this.elapsed >= 2400000) {
      this.session.elapsed = 0;
      this.save();
      this.clock();
      return;
    }
    if (tutor.isOpen) tutor.close();
    this.started = Date.now();
    this.interval = setInterval(() => this.clock(), 500);
    this.clock();
  }
  leave() {
    this.stopWorker();
    this.pause();
  }
  go(set, index = 0) {
    go('interview/' + set.id + '/' + (index + 1));
  }
  open([, id, part]) {
    const set = interviewBank.find((s) => s.id === id) || this.set;
    this.stopWorker();
    if (set !== this.set) this.pause();
    if (id) this.index = /^[123]$/.test(part) ? Number(part) - 1 : 0;
    this.set = set;
    show('interview');
    const root = $('interview');
    const head = make('div', undefined, 'mockTop');
    const title = make('h1', set.title);
    title.tabIndex = -1;
    const timing = make('div', undefined, 'mockClock');
    this.counter = make('span');
    this.counter.setAttribute('role', 'timer');
    this.counter.setAttribute('aria-label', 'Practice time remaining');
    this.timer = button('Start 40 min', () => this.timeControl());
    timing.append(this.counter, this.timer);
    head.append(title, timing);
    this.clock();
    const picker = make('div', undefined, 'mockPicker');
    picker.setAttribute('role', 'group');
    picker.setAttribute('aria-label', 'Choose a question');
    interviewBank.forEach((s, i) => {
      const b = button(['Search box', 'Nested menu', 'AI result cards'][i], () => this.go(s));
      b.setAttribute('aria-pressed', String(s === set));
      picker.append(b);
    });
    const practice = make(
      'p',
      'Talk through your choices as you code. Start the timer when you’re ready.',
      'mockIntro',
    );
    const partTabs = make('div', undefined, 'mockParts');
    partTabs.setAttribute('role', 'group');
    partTabs.setAttribute('aria-label', 'Question parts');
    this.progress = [];
    set.parts.forEach((p, i) => {
      const b = button('', () => this.go(set, i));
      b.append(make('span', 'Part ' + (i + 1) + ' · ' + p.minutes + ' min'), make('strong', p.title));
      if (i === this.index) b.setAttribute('aria-current', 'step');
      this.progress.push(b);
      partTabs.append(b);
    });
    this.markProgress();
    const clarify = moreAbout(
      'What should I ask before I code?',
      ...set.clarify.map((q) => make('p', '“' + q + '”')),
    );
    const accordion = moreAbout(
      'Prepare for the full hour',
      make('p', 'First 5 minutes • Introduce yourself and ask who will use the feature.'),
      make(
        'p',
        'Next 40 minutes • Build the smallest working version first. Try a normal example and a tricky one. Explain a trade-off before moving on.',
      ),
      make(
        'p',
        'Last 15 minutes • Ask how the team decides when a new result needs a shared component. How do they measure whether the change helps people?',
      ),
      make(
        'p',
        'These are practice prompts. Close this guide before the real interview. Use your own work without AI assistance.',
      ),
    );
    const row = make('div', undefined, 'mockNav');
    row.append(picker, timing);
    replace(root, row, head, practice, partTabs);
    const lines = this.d.prompt.split(/(?<=[.!?])\s+(?=[A-Z])/);
    const rules = make('ul', undefined, 'mockRules');
    const first = lines.shift();
    for (const line of lines) rules.append(make('li', line));
    const [args, want] = this.d.cases[0];
    const sample = make('div', undefined, 'sample');
    for (const [label, value] of [
      ['What you get', inputText(this.d, args)],
      ['What to return', fmt(want)],
    ]) {
      const box = make('div');
      box.append(make('span', label, 'meta'), make('pre', value));
      sample.append(box);
    }
    const demo = moreAbout('Try the interface', interviewDemo(set, this.index));
    this.workspace(
      root,
      make('div', 'Your task', 'meta'),
      make('h3', first),
      rules,
      sample,
      demo,
      clarify,
      moreAbout('Why this matters', make('p', set.scenario)),
    );
    const extras = make('div', undefined, 'mockFollow');
    extras.append(
      make('h3', 'What the interviewer might ask next'),
      make('p', 'Say your answer out loud. Open each question to compare.'),
    );
    for (const [question, answer] of set.followups) {
      const [note, ...lines] = answer.split('\n');
      const extra = moreAbout(
        question,
        make('p', note.replace(/^\/\/ /, '')),
        make('pre', lines.join('\n')),
      );
      extra.ontoggle = () => {
        if (extra.open && extra.isConnected) this.record('follow-up', { question });
      };
      extras.append(extra);
    }
    const note = make('p', this.saveNote, 'quiet');
    note.id = 'mockSave';
    extras.append(platformPractice());
    root.append(moreAbout('Practice follow-up questions', extras), accordion);
    if (this.index !== set.parts.length - 1)
      root.append(button('Review & export practice →', () => go('report'), 'mockReport'));
    else this.nextButton.classList.add('mockReport');
    root.append(note);
    tutor.sync();
    title.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  markProgress() {
    this.progress.forEach((b, i) => {
      const p = this.session.parts[i];
      const last = p.events.findLast((e) => e.type === 'run');
      const passed = last?.status === 'passed' && last.code === p.draft;
      b.firstChild.textContent =
        (passed ? '✓ ' : '') + 'Part ' + (i + 1) + ' · ' + this.set.parts[i].minutes + ' min';
    });
  }
  report() {
    const rows = [];
    for (const set of interviewBank) {
      const session = this.data[set.id];
      if (!session) continue;
      set.parts.forEach((d, i) => {
        const part = session.parts[i];
        if (!part.events.length && !part.draft) return;
        rows.push({
          problem: set.title,
          part: i + 1,
          title: d.title,
          task: d.prompt,
          params: d.params,
          latestDraft: part.draft,
          events: part.events,
          timedMs: this.set === set ? this.elapsed : session.elapsed,
          tests: part.events.some((e) => e.type === 'run') ? d.cases : undefined,
        });
      });
    }
    return rows;
  }
}

// Short browser questions to rehearse after a timed problem.
function platformPractice() {
  const box = moreAbout('Practice six quick web questions');
  const cards = [
    [
      'How would you connect the search box to the results?',
      'Use the input event so typing, pasting and clearing all work. Keep focus in the input. Render each match as text.',
      'input.addEventListener("input", () => {\n  const matches = solve(labels, input.value);\n  list.replaceChildren(...matches.map(label => {\n    const row = document.createElement("li");\n    row.textContent = label;\n    return row;\n  }));\n  statusEl.textContent = matches.length +\n    (matches.length === 1 ? " result" : " results");\n});',
    ],
    [
      'Search stutters with 10,000 items. What do you check first?',
      'Record one keystroke in the Performance panel. Separate the time spent finding matches from the time spent drawing them. If drawing is slow, render fewer rows. If matching is slow, clean labels once when the data changes.',
      'const catalog = labels.map(label => ({\n  label, key: label.trim().toLowerCase()\n}));',
    ],
    [
      'Each tab remembers its own count. Where does that count live?',
      'A closure lets each button remember a private count. Make the counter once per button, outside the event handler.',
      'function makeCounter() {\n  let count = 0;\n  return () => ++count;\n}\nconst tap = makeCounter();\nbutton.addEventListener("click", () => {\n  button.textContent = String(tap());\n});',
    ],
    [
      'Why does the result row overflow on a narrow screen?',
      'A flex item can keep the width of its longest word. Let the label shrink and keep the action button visible. Leave the full text in the document.',
      '.row { display: flex; gap: .5rem; }\n.label { min-width: 0; overflow: hidden;\n  white-space: nowrap; text-overflow: ellipsis; }\n.action { flex: none; }',
    ],
    [
      'When would you build an index instead of scanning every row?',
      'For repeated lookups by a unique ID, build a Map once. A substring search still needs to check labels unless you build a separate text index. Update the Map when rows change.',
      'const byId = new Map(rows.map(row => [row.id, row]));\nconst selected = byId.get(activeId);',
    ],
    [
      'How would you open the menu without making it hard to use?',
      'Start with a real button. Keep aria-expanded in sync with the panel. Let Escape close the menu and return focus to the button. Keep the change instant for people who prefer less motion.',
      'function closeMenu() {\n  panel.hidden = true;\n  trigger.setAttribute("aria-expanded", "false");\n  trigger.focus();\n}\nfor (const el of [trigger, panel]) {\n  el.addEventListener("keydown", event => {\n    if (event.key === "Escape" && !panel.hidden) closeMenu();\n  });\n}',
    ],
  ];
  for (const [q, a, code] of cards) box.append(moreAbout(q, make('p', a), make('pre', code)));
  return box;
}
