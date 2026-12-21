'use strict';

// These are authored examples only. Learner submissions run in the same
// time-limited Web Worker as the other coding exercises.
const drillBank = {
  ...coreReps,
  ...sliceReps,
  ...asyncReps,
  ...findReps,
  ...orderReps,
  ...valueReps,
  uiClosures: uiClosureCards,
};
const drillName = (key) =>
  key === 'uiClosures' ? 'Closure crash course' : key === 'ternary' ? 'Ternary ? :' : topics[key].label;
const drillPrompt = (key, n) => (key === 'uiClosures' ? uiClosureCards[n].title : drillBank[key][n][0]);
const drillClues = {
  map: [
    'Think about a single bar. What calculation turns 5 into 10? Return that calculation for each height.',
    'A page is an object. Which property holds the text you want for one menu button?',
    'Add a string after each number. Put the unit in quotes.',
    'Call trim() on one name at a time. The callback should return the cleaned name.',
    'The callback can take a second argument, the index. How do you change 0 into step 1?',
    'Use a question mark to choose a label for one flag. Either choice should give you text.',
    'Read count from each folder. Use ?? to fill in the default only when you need it.',
    'Try an arrow that returns an object. Wrap the object in parentheses so JavaScript knows to return it.',
    'Copy the tab with ...tab, then give active a new value based on an ID comparison.',
    'Break the chain into steps. Can you read the profile, the name and its first letter safely before you uppercase it?',
  ],
  filter: [
    'Ask one yes-or-no question about each count. Should a count of 0 stay?',
    'A price equal to the budget should pass. Which comparison includes that boundary?',
    'Return the unread flag from the callback. The message itself stays in the list when that flag is true.',
    'Describe the IDs you want to keep. Compare each one with closed.',
    'Check the length after trimming. Use that check only to decide whether the tag stays.',
    'Test for null directly. What would happen to a zero if you used Boolean instead?',
    'The second argument is the index. Which indexes have no remainder after dividing by two?',
    'Use includes() on the muted list. Flip its answer to show posts from everyone else.',
    'Check both ends of the range. Use && so both checks must pass.',
    'Clean up the query once. For each name, compare lowercase text using includes().',
  ],
  reduce: [
    'Imagine an empty receipt. Start with 0, then add the next price to the total each time.',
    'What amount should already be on the receipt before you add the first price?',
    'The second argument inside your callback is a folder. Which field can you add to a number?',
    'Each true adds 1. What should a false add so the count stays the same?',
    'Which starting number leaves the first zoom factor unchanged when you multiply?',
    'Keep the larger of two heights, the best so far and the one you just reached.',
    'Carry the winning label. Only replace it if the next label is longer.',
    'Find the cost of one row first. Add that amount to the running total.',
    'Start with an empty object. Use square brackets around the ID to set a key, then return the object.',
    'Look up the count for this status. What value should you start from the first time you see it?',
  ],
};

function drillSource(fn) {
  const [, asyncMark, paramText, body] = fn
    .toString()
    .trim()
    .match(/^(async\s+)?\(([^)]*)\)\s*=>\s*([\s\S]+)$/);
  const params = paramText.split(',').map((s) => s.trim());
  const block = body.startsWith('{');
  const code = block ? body.slice(1, -1) : body;
  const lines = code.trimEnd().split('\n');
  // Strip the indentation of the question bank, preserving nested blocks.
  const indent = Math.min(
    ...lines.filter((s) => s.trim() !== '' && /^\s/.test(s)).map((s) => s.search(/\S/)),
  );
  const clean = lines
    .map((s) => s.replace(/^\s+/, (spaces) => spaces.slice(indent)))
    .join('\n')
    .trim();
  return { params, async: !!asyncMark, solution: block ? clean : 'return ' + clean + ';' };
}
async function drillTask(key, n) {
  if (key === 'uiClosures') return closureTask(n);
  const [prompt, fn, inputs, why] = drillBank[key][n];
  const source = drillSource(fn);
  const cases = await Promise.all(
    inputs.map(async (args) => [args, await fn(...JSON.parse(JSON.stringify(args)))]),
  );
  const extras = [
    'optional',
    'nullish',
    'spread',
    'trim',
    'toLowerCase',
    'indexOf',
    'splice',
    'slice',
    'map',
    'filter',
    'join',
  ];
  const signs = { optional: '?.', nullish: '??', spread: '...' };
  const keys = [
    key,
    ...extras.filter((k) => k !== key && source.solution.includes(signs[k] || '.' + k + '(')).slice(0, 2),
  ];
  return {
    ...source,
    title: drillName(key),
    prompt,
    keys,
    cases,
    why,
    caseLabels: ['Example', 'Another input', 'One more check'],
    starter: '// Practice ' + drillName(key) + '. Remember to return the result.',
    hint: drillClues[key]?.[n] || why,
    useCase: prompt,
  };
}

function validDrillData(data) {
  return (
    data &&
    Object.hasOwn(drillBank, data.last) &&
    data.topics &&
    typeof data.topics === 'object' &&
    !Array.isArray(data.topics) &&
    Object.entries(data.topics).every(
      ([key, rounds]) =>
        Object.hasOwn(drillBank, key) &&
        Array.isArray(rounds) &&
        rounds.length &&
        rounds.every(
          (r) =>
            typeof r?.done === 'boolean' &&
            Number.isInteger(r.index) &&
            r.index >= 0 &&
            Array.isArray(r.parts) &&
            r.index < r.parts.length &&
            r.parts.length <= 10 &&
            new Set(r.parts.map((p) => p?.n)).size === r.parts.length &&
            r.parts.every(
              (p) =>
                Number.isInteger(p?.n) &&
                p.n >= 0 &&
                p.n < 10 &&
                typeof p.draft === 'string' &&
                Array.isArray(p.events) &&
                p.events.every(
                  (e) =>
                    typeof e?.type === 'string' &&
                    typeof e.at === 'string' &&
                    (e.type !== 'run' ||
                      (typeof e.code === 'string' &&
                        typeof e.message === 'string' &&
                        typeof e.status === 'string')) &&
                    (e.results === undefined ||
                      (Array.isArray(e.results) &&
                        e.results.length === 3 &&
                        e.results.every((t) => typeof t?.passed === 'boolean'))),
                ) &&
                (!p.events.some((e) => e.results) ||
                  (Array.isArray(p.tests) &&
                    p.tests.length === 3 &&
                    p.tests.every((t) => Array.isArray(t) && t.length === 2))),
            ),
        ),
    )
  );
}

function drillScore(part) {
  const runs = part.events.filter((e) => e.type === 'run');
  const last = runs.at(-1);
  const passed = last?.status === 'passed' && last.code === part.draft;
  const firstPass = part.events.findIndex((e) => e.type === 'run' && e.status === 'passed');
  const help = part.events
    .slice(0, firstPass < 0 ? undefined : firstPass)
    .some(
      (e) =>
        ['hint', 'answer', 'skip', 'tutor'].includes(e.type) ||
        (e.type === 'run' && e.status !== 'runner unavailable'),
    );
  return {
    passed,
    review: !passed || help,
    touched: part.events.some((e) => ['skip', 'run'].includes(e.type)),
  };
}

class DrillTrainer extends CodingExercise {
  constructor() {
    super();
    this.key = 'js-method-practice-v1';
    this.data = { last: 'map', topics: {} };
    this.editorRows = 4;
    this.renderId = 0;
    if (!fresh)
      try {
        const raw = localStorage.getItem(this.key);
        if (raw) {
          const data = JSON.parse(raw);
          if (validDrillData(data)) this.data = data;
          else this.unsaved = true;
        }
      } catch {
        this.unsaved = true;
      }
    // A separate tab may be working on a different skill. Keep those rounds
    // when saving the next keystroke here, without replacing an active editor.
    window.addEventListener('storage', (e) => {
      if (fresh || e.key !== this.key || !e.newValue) return;
      try {
        const data = JSON.parse(e.newValue);
        if (!validDrillData(data)) return;
        if (!this.visible) this.data = data;
        else {
          for (const [topic, rounds] of Object.entries(data.topics)) {
            if (topic !== this.topic) this.data.topics[topic] = rounds;
          }
          // Both tabs have this skill open. Reload it on return, see course.js.
          const same = JSON.stringify(data.topics[this.topic]) === JSON.stringify(this.rounds);
          if (!same && !this.unsaved) expire(this.key);
        }
      } catch {}
    });
  }
  get visible() {
    return !!$('drills') && !$('drills').hidden;
  }
  get topic() {
    return this.data.last;
  }
  get rounds() {
    return this.data.topics[this.topic];
  }
  get round() {
    return this.rounds.at(-1);
  }
  get part() {
    return this.round.parts[this.round.index];
  }
  save() {
    if (fresh) return;
    try {
      if (!keep(this.key, this.data) || !this.unsaved) return;
      this.unsaved = false;
      if ($('drillSave')) $('drillSave').textContent = this.saveNote;
    } catch {
      this.unsaved = true;
      if ($('drillSave'))
        $('drillSave').textContent = 'Storage is full. Keep this tab open and export your report.';
    }
  }
  get saveNote() {
    return fresh
      ? 'Practice round. Changes aren’t saved.'
      : this.unsaved
        ? 'Keep this tab open and export your report.'
        : 'Your place, drafts and results save in this browser.';
  }
  record(type, fields = {}) {
    if (this.round.done) return;
    this.part.events.push({ at: isoNow(), type, ...fields });
    if (fields.results) this.part.tests = this.d.cases;
    this.save();
  }
  context() {
    const key = this.topic;
    const base = {
      drill: true,
      thread: 'drills-' + key + '-' + this.part.n,
      keys: this.d.keys,
      guided: false,
      choice: null,
    };
    return {
      ...base,
      phase: 'mock',
      scope: drillName(key) + ' · Question ' + (this.part.n + 1),
      d: this.d,
      draft: this.part.draft,
      run: this.part.events.findLast((e) => e.type === 'run'),
    };
  }
  start(order = drillBank[this.topic].map((_, n) => n)) {
    this.rounds.push({ done: false, index: 0, parts: order.map((n) => ({ n, draft: '', events: [] })) });
    return this.render();
  }
  open(key) {
    if (Object.hasOwn(drillBank, key)) this.data.last = key;
    if (!this.rounds) {
      this.data.topics[this.topic] = [];
      return this.start();
    }
    return this.render();
  }
  jump(i) {
    this.round.index = i;
    this.round.done = false;
    return this.render();
  }
  nextAction() {
    return button('Next →', () => this.advance(), 'mockNext');
  }
  nextIndex() {
    const { parts, index } = this.round;
    for (let step = 1; step < parts.length; step++) {
      const i = (index + step) % parts.length;
      if (!drillScore(parts[i]).touched) return i;
    }
    return -1;
  }
  advance() {
    if (!drillScore(this.part).passed) this.record('skip', { code: this.part.draft });
    const next = this.nextIndex();
    if (next !== -1) return this.jump(next);
    this.round.done = true;
    return this.render();
  }
  markProgress() {
    const { parts, index, done } = this.round;
    const scores = parts.map(drillScore);
    const count = scores.filter((s) => s.passed).length;
    this.count.textContent = count + ' / ' + parts.length + ' passed';
    this.buttons.forEach((b, i) => {
      const { passed, touched } = scores[i];
      const state = passed ? 'passed' : touched || done ? 'review' : 'new';
      const label = i + 1;
      b.dataset.state = state;
      b.textContent = (passed ? '✓ ' : state === 'review' ? '↻ ' : '') + label;
      b.setAttribute('aria-label', 'Rep ' + label + ', ' + state);
      if (i === index && !done) b.setAttribute('aria-current', 'step');
    });
    if (done) return;
    const passed = scores[index].passed;
    this.nextButton.textContent =
      this.nextIndex() === -1
        ? passed
          ? 'See results →'
          : 'Skip & finish →'
        : passed
          ? 'Next rep →'
          : 'Skip →';
    this.nextButton.classList.toggle('ready', passed);
  }
  picker() {
    const label = make('label', undefined, 'drillSelect');
    label.append(make('span', 'Choose a skill', 'sr'));
    const select = make('select');
    for (const [name, group] of [['UI crash courses', ['uiClosures']], ...topicGroups]) {
      const options = make('optgroup');
      options.label = name;
      for (const k of group.includes('nullish') ? [...group, 'ternary'] : group) {
        const latest = this.data.topics[k]?.at(-1);
        const progress =
          latest && k !== this.topic
            ? ' · ' + latest.parts.filter((p) => drillScore(p).passed).length + '/' + latest.parts.length
            : '';
        const option = make('option', drillName(k) + progress);
        option.value = k;
        option.selected = k === this.topic;
        options.append(option);
      }
      select.append(options);
    }
    select.onchange = () => go('drills/' + select.value);
    label.append(select);
    return label;
  }
  async render() {
    this.stopWorker();
    const id = ++this.renderId,
      hash = location.hash,
      key = this.topic;
    const { parts, index, done } = this.round;
    this.save();
    const task = await drillTask(key, this.part.n);
    if (id !== this.renderId || location.hash !== hash) return;
    this.d = task;
    show('drills');
    const root = $('drills');
    const top = make('div', undefined, 'drillTop');
    const h = make(
      'h1',
      done ? drillName(key) + ' results' : task.factory ? drillName(key) : 'Practice ' + drillName(key),
      'sr',
    );
    h.tabIndex = -1;
    top.append(h, this.picker());
    const line = make('div', undefined, 'drillLine');
    this.count = make('strong');
    line.append(
      make(
        'span',
        done ? 'Results' : (parts.length === 10 ? 'Rep ' : 'Retry ') + (index + 1) + ' of ' + parts.length,
        'meta',
      ),
      this.count,
    );
    const tabs = make('div', undefined, 'drillSteps');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Jump to a question');
    this.buttons = parts.map((p, i) => {
      const b = button('', () => this.jump(i));
      b.title = drillPrompt(key, p.n);
      tabs.append(b);
      return b;
    });
    top.append(tabs, line);
    replace(root, top);
    if (done) this.finish(root);
    else if (task.factory) this.workspace(root, ...closureBrief(task, this.part.n));
    else {
      const sample = make('div', undefined, 'sample');
      const [args, expected] = task.cases[0];
      for (const [label, text] of [
        ['What you get', inputText(task, args)],
        ['What to return', fmt(expected)],
      ]) {
        const box = make('div');
        box.append(make('span', label, 'meta'), make('pre', text));
        sample.append(box);
      }
      const why = moreAbout('See a visual example', conceptVisual(key));
      this.workspace(
        root,
        make('div', 'Your task', 'meta'),
        make('h2', task.prompt),
        sample,
        make('p', topics[key]?.summary || hintSyntax[key].read, 'methodReminder'),
        why,
      );
    }
    this.markProgress();
    const note = make('p', this.saveNote, 'quiet');
    note.id = 'drillSave';
    const foot = make('div', undefined, 'drillFooter');
    foot.append(
      note,
      button('Practice report →', () => go('report'), 'mockReport'),
    );
    root.append(foot);
    tutor.sync();
    const focus = root.querySelector('h2') || h;
    focus.tabIndex = -1;
    focus.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  finish(root) {
    const parts = this.round.parts;
    const retry = parts.filter((p) => drillScore(p).review);
    const clean = parts.length - retry.length;
    const box = make('div', undefined, 'drillResult');
    const actions = make('div', undefined, 'actions');
    box.append(
      make(
        'h2',
        clean === parts.length
          ? clean === 1
            ? 'Got it on your first try'
            : 'All ' + clean + ' on your first try'
          : clean + ' of ' + parts.length + ' on your first try',
      ),
      make(
        'p',
        retry.length
          ? 'Try the questions you missed, skipped or got help with before passing. Your previous work stays in the report.'
          : 'You solved this set without help. Pick another skill above or do these again.',
      ),
    );
    if (retry.length)
      actions.append(
        button('Retry missed (' + retry.length + ')', () => this.start(retry.map((p) => p.n)), 'drillLink'),
      );
    actions.append(button('Practice all 10 again', () => this.start(), retry.length ? '' : 'drillLink'));
    box.append(actions);
    parts.forEach((p, i) => {
      const score = drillScore(p);
      const status = !score.review ? '✓ First try' : score.passed ? '✓ With practice' : '↻ Try again';
      const row = make('div', undefined, 'drillItem');
      row.append(
        make('strong', status),
        button(i + 1 + '. ' + drillPrompt(this.topic, p.n), () => this.jump(i)),
      );
      box.append(row);
    });
    root.append(box);
  }
  report() {
    const rows = [];
    for (const [key, rounds] of Object.entries(this.data.topics))
      rounds.forEach((r, j) =>
        r.parts.forEach((p) => {
          if (!p.draft && !p.events.length) return;
          const item = drillBank[key][p.n];
          const { params, async, factory } = item.factory ? item : drillSource(item[1]);
          const task = item.factory ? item.title + ' · ' + item.prompt : item[0];
          rows.push({
            problem: drillName(key),
            part: p.n + 1,
            round: j + 1,
            task,
            params,
            async,
            factory,
            latestDraft: p.draft,
            events: p.events,
            tests: p.tests,
            ...drillScore(p),
          });
        }),
      );
    return rows;
  }
}
