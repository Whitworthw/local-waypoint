'use strict';

const cramDuration = 600000;
const cramDay = () => new Date(Date.now()).toDateString();
const cramCount = 10;
function cramQuestion(run, index) {
  const { key, reason } = run.plan[Math.floor(index / 2)];
  const [prompt, code, correct, a, b, why] = cramBank[key][index % 2];
  const values = [a, b];
  values.splice(run.positions[index], 0, correct);
  const useCase = (morningUses[key] || arrayUses[key])[index % 2];
  return { key, reason, prompt, code, correct, values, why, useCase };
}

class MorningCram {
  constructor() {
    this.key = 'js-morning-session-v1';
    this.runs = [];
    this.started = null;
    this.resumeWithTutor = false;
    this.foreign = new Set();
    if (!fresh)
      try {
        const stored = JSON.parse(localStorage.getItem(this.key) || '[]');
        if (Array.isArray(stored))
          this.runs = stored.filter(
            (s) =>
              s?.plan?.length === 5 &&
              s.plan.every((p) => Object.hasOwn(cramBank, p.key)) &&
              s.positions?.length === 10 &&
              s.positions.every((n) => [0, 1, 2].includes(n)) &&
              Array.isArray(s.answers) &&
              Number.isInteger(s.index) &&
              s.index >= 0 &&
              s.index < 10 &&
              Number.isFinite(s.elapsed),
          );
      } catch {
        this.unsaved = true;
      }
    this.run = this.runs.at(-1)?.day === cramDay() ? this.runs.at(-1) : null;
    window.addEventListener('pagehide', () => this.pause());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
      else if (this.visible && !this.running) this.open();
    });
    // A plan left open overnight can receive new practice from another tab.
    window.addEventListener('storage', (e) => {
      if (
        fresh ||
        ![
          coach.key,
          journal.key,
          tutor.storageName,
          typeof mock === 'undefined' ? null : mock?.key,
          typeof drills === 'undefined' ? null : drills?.key,
        ].includes(e.key)
      )
        return;
      this.foreign.add(e.key);
      if (this.visible && !this.run) this.intro();
    });
  }
  get visible() {
    return !$('cram').hidden;
  }
  get running() {
    return this.started !== null;
  }
  get active() {
    return this.run && !this.run.finished;
  }
  get elapsed() {
    return this.run
      ? Math.min(
          cramDuration,
          this.run.elapsed + (this.running ? Math.max(0, Date.now() - this.started) : 0),
        )
      : 0;
  }
  get current() {
    return this.active ? cramQuestion(this.run, this.run.index) : null;
  }
  plan() {
    const latest = (name, local) => {
      if (!this.foreign.has(name)) return local;
      try {
        return JSON.parse(localStorage.getItem(name)) || local;
      } catch {
        return local;
      }
    };
    const mocks = typeof mock !== 'undefined' && mock ? latest(mock.key, mock.data) : {};
    const practice = typeof drills !== 'undefined' && drills ? latest(drills.key, drills.data) : {};
    return makeCramPlan(
      latest(coach.key, coach.state),
      latest(journal.key, journal.data),
      latest(tutor.storageName, tutor.chats),
      mocks,
      practice,
    );
  }
  save() {
    if (fresh) return;
    try {
      const snapshot = this.runs.map((r) => (r === this.run ? { ...r, elapsed: this.elapsed } : r));
      if (!keep(this.key, snapshot) || !this.unsaved) return;
      this.unsaved = false;
      $('cramNote').textContent = '';
    } catch {
      this.unsaved = true;
      $('cramNote').textContent = 'Keep this tab open. Your browser couldn’t save this session.';
    }
  }
  open() {
    if (this.run?.day !== cramDay() && !this.running) this.run = null;
    if (!this.run) this.intro();
    else if (this.run.finished) this.summary();
    else if (this.elapsed >= cramDuration) this.finish('Time up');
    else this.draw();
    tutor.sync();
  }
  area(id) {
    const root = $('cram');
    const box = make('div', undefined, 'cramBox');
    box.id = id;
    const note = make(
      'p',
      this.unsaved
        ? 'Keep this tab open. Storage is unavailable.'
        : fresh
          ? 'Practice round. Changes aren’t saved.'
          : '',
      'cramNote',
    );
    note.id = 'cramNote';
    note.setAttribute('role', 'status');
    replace(root, box, note);
    return box;
  }
  intro() {
    const plan = this.plan(),
      box = this.area('cramPlan');
    const n = plan.filter((p) => p.personal).length;
    const title = make('h1', 'Your 10-minute warm-up');
    const list = make('ol', undefined, 'cramTopics');
    for (const [i, p] of plan.entries()) {
      const row = make('li');
      row.append(make('span', num(i)), make('strong', cramLabel(p.key)), make('small', p.reason));
      list.append(row);
    }
    const start = button('Start 10 minutes →', () => this.start(), 'cramMain');
    start.id = 'cramStart';
    const intro = n
      ? 'These topics come from your practice and tutor questions. The list updates until you start.'
      : 'Start with these five topics. As you practice, the list adapts to your mistakes and tutor questions.';
    box.append(
      make('div', 'Morning review · 5 topics', 'cramKicker'),
      title,
      make('p', intro, 'cramSub'),
      list,
      make('p', 'Try two questions per topic. Spend about a minute on each.', 'cramSub'),
      start,
    );
    if (n < 5)
      box.append(
        make('p', 'To pick up where you left off, use the same browser and web address.', 'cramNote'),
      );
    tutor.sync();
  }
  start() {
    if (tutor.isOpen) tutor.close();
    this.run = {
      day: cramDay(),
      startedAt: isoNow(),
      plan: this.plan(),
      index: 0,
      elapsed: 0,
      answers: [],
      positions: Array.from({ length: cramCount }, () => Math.floor(Math.random() * 3)),
    };
    this.runs.push(this.run);
    this.save();
    this.draw(true);
    this.resume();
  }
  tick() {
    if (!this.active) return;
    const left = cramDuration - this.elapsed;
    if (left <= 0) {
      this.finish('Time up');
      return;
    }
    $('cramClock').textContent = clockText(Math.ceil(left / 1000));
    const bucket = Math.floor(this.elapsed / 5000);
    if (bucket !== this.bucket) {
      this.bucket = bucket;
      this.save();
    }
  }
  resume() {
    if (this.running || !this.visible || !this.active || document.hidden || tutor.isOpen) return;
    this.started = Date.now();
    this.updateControls();
    this.interval = setInterval(() => this.tick(), 250);
    this.tick();
  }
  stopClock() {
    if (!this.running) return;
    this.run.elapsed = this.elapsed;
    this.started = null;
    clearInterval(this.interval);
  }
  pause(forTutor = false) {
    this.resumeWithTutor = forTutor && this.running;
    if (!this.running) return;
    this.stopClock();
    if (this.run.elapsed >= cramDuration) this.finish('Time up');
    else {
      this.save();
      this.updateControls();
    }
  }
  afterTutor() {
    const resume = this.resumeWithTutor;
    this.resumeWithTutor = false;
    if (resume) this.resume();
    this.updateControls();
  }
  updateControls() {
    if (!this.active || !$('cramPause')) return;
    const paused = !this.running;
    $('cramPause').textContent = paused ? 'Resume' : 'Pause';
    $('cramPause').disabled = tutor.isOpen || this.resumeWithTutor;
    $('cramPaused').hidden = !paused;
    $('cramPaused').textContent =
      tutor.isOpen || this.resumeWithTutor
        ? 'Timer paused for the tutor.'
        : 'Paused. Resume when you’re ready.';
    const locked = !!this.run.answers[this.run.index];
    for (const b of $('cramChoices').children) b.disabled = paused || locked;
    $('cramNext').disabled = paused || !locked;
  }
  draw(focus = false) {
    const run = this.run,
      i = run.index,
      q = this.current;
    const box = this.area('cramQuestion');
    const bar = make('div', undefined, 'cramBar');
    const clock = make('strong', clockText(Math.ceil((cramDuration - this.elapsed) / 1000)));
    clock.id = 'cramClock';
    clock.setAttribute('role', 'timer');
    clock.setAttribute('aria-label', 'Cram time remaining');
    const pause = button('Pause', () => (this.running ? this.pause() : this.resume()), 'cramSecondary');
    pause.id = 'cramPause';
    bar.append(make('div', 'Question ' + (i + 1) + ' of 10', 'cramKicker'), clock, pause);
    const track = make('div', undefined, 'cramTrack');
    for (let j = 0; j < 10; j++)
      track.append(make('span', undefined, run.answers[j] ? 'complete' : i === j ? 'current' : ''));
    const paused = make('p', undefined, 'cramPaused');
    paused.id = 'cramPaused';
    paused.setAttribute('role', 'status');
    const title = make('h1', q.prompt);
    title.tabIndex = -1;
    const code = make('pre', q.code, 'cramSource');
    const choices = make('div');
    choices.id = 'cramChoices';
    q.values.forEach((v, n) => {
      const btn = button('', () => this.pick(n));
      btn.append(make('span', String(n + 1)), make('code', v));
      choices.append(btn);
    });
    const result = make('div');
    result.id = 'cramResult';
    result.setAttribute('aria-live', 'polite');
    const next = button(
      i === 9 ? 'See results →' : i % 2 ? 'Next topic →' : 'Try another →',
      () => this.next(),
      'cramMain',
    );
    next.id = 'cramNext';
    next.hidden = true;
    box.append(
      bar,
      track,
      paused,
      make('p', cramLabel(q.key) + '  ·  ' + q.reason, 'cramReason'),
      make('p', q.useCase, 'useCase'),
      title,
      code,
      choices,
      result,
      next,
    );
    const keyHint = make('div', 'Pick the result · Press 1, 2 or 3', 'cramHint');
    choices.before(keyHint);
    if (run.answers[i]) this.feedback();
    this.updateControls();
    tutor.sync();
    if (focus) {
      window.scrollTo(0, 0);
      title.focus({ preventScroll: true });
    }
  }
  pick(n) {
    if (!this.running || !this.active || this.run.answers[this.run.index]) return;
    if (this.elapsed >= cramDuration) return this.finish('Time up');
    const q = this.current;
    this.run.answers.push({
      at: isoNow(),
      choice: n,
      correct: q.values[n] === q.correct,
      elapsed: this.elapsed,
    });
    this.save();
    this.feedback();
    this.updateControls();
    tutor.sync();
    $('cramNext').focus({ preventScroll: true });
    $('cramNext').scrollIntoView({ block: 'nearest' });
  }
  feedback() {
    const q = this.current,
      a = this.run.answers[this.run.index];
    const result = $('cramResult');
    const correct = this.run.positions[this.run.index];
    for (const [i, b] of [...$('cramChoices').children].entries()) {
      b.disabled = true;
      if (i === correct) {
        b.className = 'right';
        b.firstChild.textContent = '✓';
      }
      if (i === a.choice && !a.correct) {
        b.className = 'wrong';
        b.firstChild.textContent = '×';
      }
    }
    const verdict = make('div', undefined, a.correct ? 'cramRight' : 'cramMiss');
    verdict.append(make('strong', a.correct ? 'Correct' : 'Answer  ·  ' + q.correct), make('p', q.why));
    result.append(verdict);
    if (this.run.index % 2 === 0 || !a.correct) {
      const feature =
        topics[q.key]?.useCase ||
        'A menu button needs to say Open or Close based on whether the menu is open.';
      result.append(
        moreAbout('Walk through another example', make('p', feature, 'useCase'), conceptVisual(q.key)),
      );
    }
    $('cramNext').hidden = false;
  }
  next() {
    if (!this.running || !this.active || !this.run.answers[this.run.index]) return;
    if (this.elapsed >= cramDuration) return this.finish('Time up');
    if (this.run.index === 9) return this.finish('Complete');
    this.run.index++;
    this.save();
    this.draw(true);
  }
  finish(status) {
    this.stopClock();
    this.run.finished = status;
    this.run.endedAt = isoNow();
    this.resumeWithTutor = false;
    this.save();
    this.summary();
    tutor.sync();
    window.scrollTo(0, 0);
  }
  summary() {
    const run = this.run,
      box = this.area('cramSummary');
    const correct = run.answers.filter((a) => a.correct).length;
    const missed = run.answers.flatMap((a, i) => (a.correct ? [] : [cramQuestion(run, i)]));
    const remaining = cramCount - run.answers.length;
    const title = run.answers.length ? correct + ' of ' + run.answers.length + ' correct' : 'Time’s up';
    box.append(
      make('div', 'Morning review · ' + elapsedText(run.elapsed) + ' practiced', 'cramKicker'),
      make('h1', title),
    );
    if (remaining)
      box.append(make('p', remaining + ' unanswered. These don’t count as mistakes.', 'cramSub'));
    if (missed.length) {
      box.append(make('h2', 'Try these again out loud'));
      for (const q of missed) {
        const row = make('details', undefined, 'cramRetry');
        row.append(
          make('summary', cramLabel(q.key) + ' · ' + q.prompt),
          make('pre', q.code, 'cramSource'),
          make('strong', q.correct),
          make('p', q.why),
        );
        box.append(row);
      }
    } else if (correct)
      box.append(
        make(
          'p',
          'Say it out loud. What does your code do? What happens with an empty list? How much more work would twice as many items take?',
          'cramSub',
        ),
      );
    const actions = make('div', undefined, 'cramEnd');
    actions.append(
      button('View practice report →', () => go('report'), 'cramMain'),
      button(
        'Build a new session',
        () => {
          this.run = null;
          this.intro();
        },
        'cramSecondary',
      ),
    );
    box.append(actions);
  }
  report() {
    return this.runs.map((s) => ({
      startedAt: s.startedAt,
      endedAt: s.endedAt,
      status: s.finished || 'In progress',
      elapsedMs: s === this.run ? this.elapsed : s.elapsed,
      topics: s.plan.map((p) => cramLabel(p.key)),
      correct: s.answers.filter((a) => a.correct).length,
      unanswered: 10 - s.answers.length,
      attempts: s.answers.map((a, i) => {
        const q = cramQuestion(s, i);
        return {
          at: a.at,
          topic: cramLabel(q.key),
          useCase: q.useCase,
          prompt: q.prompt,
          snippet: q.code,
          selected: q.values[a.choice],
          correct: a.correct,
          expected: q.correct,
          why: q.why,
        };
      }),
    }));
  }
}
