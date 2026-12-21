'use strict';

const duration = guidedLessons.reduce((t, d) => t + d.minutes, 0) * 60000;
const clockText = (seconds) =>
  [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');
const topicLabels = [
  'Arrow functions',
  'Optional chaining',
  'Filter & map',
  'Reduce',
  'Counting with Map',
  'Sort & slice',
  'Move with splice',
  'Sets & loops',
  'Closures',
  'Async & await',
];
const newSession = () => ({
  index: 0,
  phase: 'predict',
  elapsed: 0,
  roundTimes: {},
  answers: {},
  drafts: {},
  passed: {},
  revealed: {},
});

function paintSnippet(source) {
  const root = $('snippet');
  replace(root);
  for (const line of source.split('\n')) root.append(make('span', line, 'line'));
}

class Refresher {
  constructor() {
    this.key = 'js-refresher-30-v1';
    this.state = newSession();
    this.startedAt = null;
    this.interval = null;
    if (fresh) $('guidedStorage').textContent = 'Practice round. Changes aren’t saved.';
    else
      try {
        const data = JSON.parse(localStorage.getItem(this.key) || 'null');
        if (
          data &&
          Number.isInteger(data.index) &&
          guidedLessons[data.index] &&
          ['predict', 'code', 'review'].includes(data.phase) &&
          Number.isFinite(data.elapsed) &&
          ['answers', 'drafts', 'passed', 'revealed'].every((k) => data[k] && typeof data[k] === 'object')
        )
          this.state = data;
      } catch {
        $('guidedStorage').textContent = 'Progress is available for this visit.';
      }

    this.state.roundTimes ||= {};
    $('timeControl').onclick = () => {
      tutor.autoResume = false;
      this.running ? this.pause() : this.start();
      tutor.clockLabel();
    };
    $('predictTab').onclick = () => this.open(this.state.index, 'predict');
    $('codeTab').onclick = () => this.open(this.state.index, 'code');
    $('jump').onchange = () => this.open(Number($('jump').value));
    $('reviewBtn').onclick = () => {
      if (this.state.phase === 'review') this.open(this.state.index);
      else this.open(this.state.index, 'review');
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
    window.addEventListener('pagehide', () => this.pause());
    document.addEventListener('keydown', (e) => {
      if (e.target.closest?.('#tutorPanel,nav') || tutor.isOpen || $('moreTools').open) return;
      if (
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        $('practice').hidden ||
        $('predict').hidden ||
        !/^[123]$/.test(e.key)
      )
        return;
      if (e.target.closest?.('select,input,textarea,[contenteditable]')) return;
      e.preventDefault();
      this.pick(Number(e.key) - 1);
    });
  }

  get lesson() {
    return guidedLessons[this.state.index];
  }
  get running() {
    return this.startedAt !== null;
  }
  get elapsed() {
    const sinceStart = this.running ? Math.max(0, Date.now() - this.startedAt) : 0;
    return Math.min(duration, this.state.elapsed + sinceStart);
  }
  get nextLabel() {
    return this.state.index === guidedLessons.length - 1 ? 'Finish & review →' : 'Next round →';
  }
  timesAt(elapsed) {
    const times = { ...this.state.roundTimes };
    const i = this.state.index;
    times[i] = (times[i] || 0) + Math.max(0, elapsed - this.state.elapsed);
    return times;
  }
  settleTime() {
    if (!this.running) return;
    const elapsed = this.elapsed;
    this.state.roundTimes = this.timesAt(elapsed);
    this.state.elapsed = elapsed;
    this.startedAt = Date.now();
  }
  save() {
    if (fresh) return;
    try {
      const elapsed = this.elapsed;
      localStorage.setItem(
        this.key,
        JSON.stringify({ ...this.state, elapsed, roundTimes: this.timesAt(elapsed) }),
      );
    } catch {
      journal.warn();
    }
  }
  start() {
    if (this.running || this.elapsed >= duration || this.state.phase === 'review') return;
    this.startedAt = Date.now();
    if (!$('predict').hidden) $('instructions').textContent = '';
    this.updateClock();
    this.interval = setInterval(() => {
      if (this.elapsed >= duration) this.pause();
      else this.updateClock();
    }, 500);
  }
  // Starting a new run is automatic. A deliberate pause stays in effect.
  begin() {
    if (!this.running && !this.state.elapsed) {
      if (tutor.isOpen) tutor.autoResume = true;
      else this.start();
      tutor.clockLabel();
    }
  }
  pause() {
    if (!this.running) return;
    this.settleTime();
    this.startedAt = null;
    clearInterval(this.interval);
    this.updateClock();
    this.save();
  }
  updateClock() {
    const left = duration - this.elapsed;
    const review = this.state.phase === 'review';
    $('timeLeft').textContent = clockText(Math.ceil(left / 1000));
    $('ringTime').setAttribute('stroke-dashoffset', 100 * (1 - left / duration));
    $('timeLabel').textContent = !left
      ? 'Time’s up'
      : this.running || !this.state.elapsed
        ? 'Time left'
        : 'Paused';
    $('timeControl').hidden = !left || review;
    $('timeControl').textContent = this.running ? 'Pause' : this.state.elapsed ? 'Resume' : 'Start';
    const tip = $('timeNote');
    if (!left && !review) {
      tip.hidden = false;
      replace(
        tip,
        make('span', '30 minutes complete. Keep practicing or see your results.'),
        button('Open report →', () => this.open(this.state.index, 'review')),
      );
    } else tip.hidden = true;
  }
  answered(i) {
    return Object.hasOwn(this.state.answers, i);
  }
  complete(i) {
    return this.answered(i) && this.state.passed[i];
  }
  open(index, phase) {
    journal.checkpoint();
    this.settleTime();
    if (phase !== 'review' && $('practice').hidden && !['#refresher', ''].includes(location.hash))
      history.replaceState(null, '', '#refresher');
    this.state.index = index;
    if (phase === 'review' && location.hash !== '#refresher') history.replaceState(null, '', '#refresher');
    this.state.phase = phase || (this.answered(index) ? 'code' : 'predict');
    this.render(true);
    this.save();
  }
  advance() {
    if (this.state.index === guidedLessons.length - 1) this.open(this.state.index, 'review');
    else this.open(this.state.index + 1);
  }
  progress() {
    const { index, phase, passed } = this.state;
    const count = guidedLessons.filter((d, i) => this.complete(i)).length;
    $('guidedCount').textContent = count + ' / ' + guidedLessons.length + ' done';
    const list = $('steps'),
      track = $('guidedProgress'),
      jump = $('jump');
    replace(list);
    replace(track);
    replace(jump);
    const groups = { 0: 'Syntax', 2: 'Arrays & data', 7: 'State & async' };
    guidedLessons.forEach((d, i) => {
      if (groups[i]) list.append(make('div', groups[i], 'group'));
      const active = phase !== 'review' && index === i;
      const done = this.complete(i);
      const partial = this.answered(i) || passed[i];
      const item = button('', () => this.open(i), done ? 'done' : partial ? 'partial' : '');
      item.append(
        make('span', done ? '✓' : num(i), 'mark'),
        make('span', topicLabels[i]),
        make('small', d.minutes + 'm'),
      );
      if (active) item.setAttribute('aria-current', 'step');
      item.setAttribute(
        'aria-label',
        topicLabels[i] +
          ', ' +
          d.minutes +
          ' minutes' +
          (done ? ', complete' : partial ? ', in progress' : ''),
      );
      list.append(item);
      track.append(make('span', undefined, done ? 'done' : partial ? 'partial' : active ? 'active' : ''));
      const option = make('option', (done ? '✓ ' : num(i) + '  ') + topicLabels[i]);
      option.value = i;
      jump.append(option);
    });
    jump.value = index;
    $('reviewBtn').textContent = phase === 'review' ? 'Back to practice' : 'Review & export';
    $('next').textContent =
      passed[index] || index === guidedLessons.length - 1 ? this.nextLabel : 'Skip for now →';
    $('next').classList.toggle('ready', Boolean(passed[index]));
  }
  render(focus = false) {
    const { index, phase, drafts } = this.state;
    const d = this.lesson;
    clearResults();
    if (phase === 'review') this.pause();
    show('refresher');
    this.updateClock();
    this.progress();
    if (phase === 'review') {
      this.review(focus);
      $('reviewBtn').onclick = () => this.open(this.state.index, this.lastPhase);
      if (lastStudy !== 'refresher') {
        $('reviewBtn').textContent = '← Back to ' + studyLabel(lastStudy);
        $('reviewBtn').onclick = () => go(lastStudy);
      }
      tutor.sync();
      return;
    }
    $('reviewBtn').onclick = () => this.open(this.state.index, 'review');
    this.lastPhase = phase;
    const predicting = phase === 'predict';
    $('roundHead').hidden = false;
    $('roundMeta').textContent = 'Round ' + num(index) + ' / 10  ·  ' + d.minutes + ' min';
    $('predictTab').setAttribute('aria-pressed', String(predicting));
    $('codeTab').setAttribute('aria-pressed', String(!predicting));
    $('predict').hidden = !predicting;
    $('coding').hidden = predicting;
    tutor.sync();
    if (predicting) {
      $('predictNotes').parentElement.open = false;
      lessonNotes($('predictNotes'), guidedTopics[index]);
      this.question();
      if (focus) $('ask').focus({ preventScroll: true });
    } else {
      populateEditor(
        d,
        drafts[index],
        walkIndices.includes(index) ? 4 + walkIndices.indexOf(index) : undefined,
      );
      if (focus) $('title').focus({ preventScroll: true });
    }
  }
  pick(choice) {
    const { index } = this.state;
    if (this.answered(index)) return;
    this.begin();
    this.state.answers[index] = choice;
    tutor.sync();
    journal.record('prediction', {
      choice: this.lesson.choices[choice],
      correct: choice === this.lesson.correct,
    });
    this.progress();
    this.save();
    this.question();
    const cta = $('response').querySelector('button');
    cta.focus({ preventScroll: true });
    cta.scrollIntoView({ block: 'nearest' });
  }
  question() {
    const d = this.lesson,
      { index, answers } = this.state;
    const answered = this.answered(index),
      selected = answers[index];
    $('predictionUse').textContent = d.predictionUse;
    $('ask').textContent = d.recall;
    $('instructions').textContent =
      index === 0 && !answered && !this.state.elapsed && !this.running
        ? 'Your first answer starts the 30-minute timer.'
        : '';
    $('topicName').textContent = topicLabels[index];
    paintSnippet(d.snippet);
    replace($('readCode'), make('strong', 'How to read it'), document.createTextNode(d.readCode));
    replace($('choices'));
    replace($('response'));
    $('choices').classList.toggle(
      'wide',
      d.choices.some((s) => s.length > 17),
    );
    document.querySelector('.pickLabel span').hidden = answered;
    d.choices.forEach((value, i) => {
      const right = answered && i === d.correct;
      const wrong = answered && selected === i && !right;
      const option = button('', () => this.pick(i), right ? 'right' : wrong ? 'wrong' : '');
      option.disabled = answered;
      option.append(make('kbd', right ? '✓' : wrong ? '×' : String(i + 1)), make('code', value));
      if (i === selected) option.append(make('span', 'Your choice', 'sr'));
      $('choices').append(option);
    });
    const result = $('response');
    result.className = '';
    if (!answered) return;
    const ok = selected === d.correct;
    result.className = ok ? 'correct' : 'correction';
    result.append(
      make('h3', ok ? 'That’s right.' : 'The answer is ' + d.choices[d.correct] + '.'),
      make('p', d.explain),
    );
    if (d.tip !== d.explain) result.append(make('p', d.tip, 'takeaway'));
    const next = button('Write code →', () => this.open(index, 'code'), 'goCode');
    result.append(next);
  }
  edit(value) {
    this.begin();
    const { index, drafts, passed } = this.state;
    drafts[index] = value;
    if (passed[index]) {
      delete passed[index];
      this.progress();
    }
    this.save();
  }
  usedAnswer() {
    this.state.revealed[this.state.index] = true;
    this.save();
  }
  result(ok) {
    this.state.passed[this.state.index] = ok;
    this.progress();
    this.save();
  }
  review(focus) {
    const root = $('review'),
      { answers, passed, revealed } = this.state;
    const missing = guidedLessons.findIndex((d, i) => !this.complete(i));
    const report = journal.build();
    root.hidden = false;
    const heading = make('h1', missing === -1 ? 'All ten rounds complete' : 'Practice report');
    heading.tabIndex = -1;
    replace(root, heading, reportActivity(report));
    appendReport(root, report);
    const rounds = make('details', undefined, 'roundReview');
    rounds.open = Boolean(
      report.summary.predictionsAnswered ||
      report.summary.codePassed ||
      report.guided.some((r) => r.finalCode),
    );
    rounds.append(make('summary', '30-minute refresher rounds'));
    const scores = make('div', undefined, 'scores');
    for (const [value, label] of [
      [report.summary.predictionsCorrect + ' / ' + guidedLessons.length, 'Predictions correct'],
      [report.summary.codePassed + ' / ' + guidedLessons.length, 'Code challenges passed'],
      [elapsedText(report.summary.timedMs), 'Time practiced'],
    ]) {
      const metric = make('div');
      metric.append(make('strong', value), make('span', label));
      scores.append(metric);
    }
    rounds.append(scores);
    const actions = make('div', undefined, 'reviewActions');
    if (missing !== -1)
      actions.append(
        button(
          rounds.open ? 'Continue refresher →' : 'Start refresher →',
          () => {
            this.open(missing);
            this.start();
          },
          'goCode',
        ),
      );
    actions.append(
      button('Reset refresher', () => {
        if (
          !confirm(
            'Start a new refresher and erase this session’s answers, code, tutor chats and history? Download the report first to keep it. Your array practice stays saved.',
          )
        )
          return;
        tutor.resetGuided();
        journal.resetGuided();
        this.state = newSession();
        this.open(0);
      }),
    );
    const list = make('div', undefined, 'resultsList');
    guidedLessons.forEach((d, i) => {
      const item = make('div', undefined, 'resultRow');
      const prediction = this.answered(i) ? (answers[i] === d.correct ? 'Correct' : 'Missed') : 'Predict';
      const check = passed[i] ? 'Passed' : this.state.drafts[i] ? 'Retry code' : 'Write code';
      const text = make('div');
      text.append(make('strong', num(i) + '  ' + topicLabels[i]));
      if (revealed[i]) text.append(make('small', 'Solution viewed'));
      const guess = button(prediction, () => this.open(i, 'predict'));
      const drill = button(check, () => this.open(i, 'code'));
      guess.setAttribute('aria-label', topicLabels[i] + ', prediction, ' + prediction);
      drill.setAttribute('aria-label', topicLabels[i] + ', code, ' + check);
      item.append(text, guess, drill);
      list.append(item);
    });
    rounds.append(actions, list);
    root.append(rounds);
    appendCram(root, report);
    root.append(button('Open 10 min cram →', () => go('cram'), 'reportLink'));
    if (focus) heading.focus({ preventScroll: true });
  }
}

// Use each exercise’s own example so intermediate values agree with the editor.
const walkIndices = [2, 3, 6];
function workedTrace(mode) {
  const index = walkIndices[mode - 4];
  const [args, expected] = guidedLessons[index].cases[0];
  if (index === 2) {
    const [lines] = args;
    const trimmed = lines.map((line) => line.trim());
    const nonempty = trimmed.filter(Boolean);
    const quote = (items) => items.map((x) => JSON.stringify(x));
    return {
      heading: 'Clean the labels before numbering',
      start: quote(lines),
      steps: [
        [
          'Pasted labels',
          quote(lines),
          [1],
          'The middle label looks empty. JavaScript still counts the spaces as text, so remove them first.',
        ],
        [
          'map · remove extra spaces',
          quote(trimmed),
          [1],
          'The middle label is now empty. It still takes up one spot.',
        ],
        [
          'filter · drop blanks',
          quote(nonempty),
          [1],
          'Remove the empty label. Help is now second in the list, so the numbers will have no gap.',
        ],
        [
          'map · number from 1',
          expected,
          [0, 1],
          'Positions start at 0. Add 1 so the first menu item reads “1. Home”.',
        ],
      ],
    };
  }
  if (index === 3) {
    const [rows, fee] = args;
    let total = fee;
    return {
      heading: 'Follow the running total in cents',
      start: rows.map((row) => row.cents + '¢ × ' + row.qty),
      steps: [
        [
          'Starting fee',
          [fee + '¢'],
          [0],
          'Start with the fee. If the cart is empty, that’s the whole total.',
        ],
        ...rows.map(({ cents, qty }, i) => {
          const prior = total;
          total += cents * qty;
          return [
            'After row ' + (i + 1),
            [total + '¢'],
            [0],
            prior +
              ' + (' +
              cents +
              ' × ' +
              qty +
              ') = ' +
              total +
              '. ' +
              (i + 1 === rows.length
                ? 'Return the final total. The fee was included once.'
                : 'Start the next row with this total.'),
          ];
        }),
      ],
    };
  }
  const [tabs, drag, target] = args;
  const original = tabs.indexOf(target);
  const rest = tabs.filter((id) => id !== drag);
  const targetIndex = rest.indexOf(target);
  return {
    heading: 'Move ' + drag + ' immediately before ' + target,
    start: tabs,
    steps: [
      [
        'Find both tabs',
        tabs,
        [tabs.indexOf(drag), original],
        'Make a copy. The dragged tab is at index ' +
          tabs.indexOf(drag) +
          ' and the target is at index ' +
          original +
          '.',
      ],
      [
        'Remove ' + drag,
        rest,
        [targetIndex],
        target +
          ' shifted left. Its new index is ' +
          targetIndex +
          '. Using the old index would put ' +
          drag +
          ' after ' +
          target +
          '.',
      ],
      [
        'Insert before ' + target,
        expected,
        [targetIndex],
        'Look up ' +
          target +
          ' in the shorter array. Insert ' +
          drag +
          ' at index ' +
          targetIndex +
          ' without removing any other tab.',
      ],
    ],
  };
}
