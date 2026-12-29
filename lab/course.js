'use strict';
const $ = (id) => document.getElementById(id);
const make = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
// Looks like an h3 but reads as the next level under the page title.
const subtitle = (text) => {
  const el = make('h3', text);
  el.setAttribute('aria-level', '2');
  return el;
};
const replace = (el, ...nodes) => el.replaceChildren(...nodes);
const fmt = (value) =>
  JSON.stringify(value, null, 0)
    ?.replace(/,(?=[{"\d-])/g, ', ')
    .replace(/"([a-z]+)":/g, '$1: ') ?? 'undefined';
const inputText = (d, args) =>
  d.factory
    ? closureCalls(d, args).join('\n')
    : d.params.map((k, i) => k + ' = ' + fmt(args[i])).join('\n');
function button(label, fn, cls = '') {
  const el = make('button', label, cls);
  el.onclick = fn;
  return el;
}
let saved = {},
  job = null,
  timeout;
const fresh = new URLSearchParams(location.search).get('fresh') === '1';
// Each tab holds its own copy of the practice data. Once another tab changes a
// record, this copy is out of date and must not be written over it. Drafts save
// on every keystroke, so reloading on return brings back the work from both tabs.
const outdated = new Set();
function keep(name, data) {
  if (fresh || outdated.has(name)) return false;
  localStorage.setItem(name, JSON.stringify(data));
  return true;
}
if (fresh) $('storage').textContent = 'Practice round. Changes aren’t saved.';
const key = 'vanillajs-28-v1';
try {
  if (!fresh) saved = JSON.parse(localStorage.getItem(key) || '{}') || {};
} catch {}
const seen = new Set(Array.isArray(saved.done) ? saved.done : []),
  drafts = saved.drafts && typeof saved.drafts === 'object' ? saved.drafts : {};
let current = Number.isInteger(saved.current) && lessons[saved.current] ? saved.current : 0;
const allTime = lessons.reduce((sum, d) => sum + d.minutes, 0);
const num = (i) => String(i + 1).padStart(2, '0');
const save = () => {
  if (fresh) return;
  try {
    keep(key, { done: [...seen], current, drafts });
  } catch {
    journal.warn();
  }
};
let guided = true;
const activeLesson = () => (guided ? coach.lesson : lessons[current]);
function go(part) {
  if (location.hash === '#' + part) route();
  else location.hash = part;
}
const moreTools = $('moreTools');
const closeTools = () => {
  moreTools.open = false;
};
for (const el of document.querySelectorAll('nav [data-view]'))
  el.onclick = () => {
    closeTools();
    const view = el.dataset.view;
    if (view === 'refresher' && coach.state.phase === 'review')
      return coach.open(coach.state.index, coach.lastPhase);
    go(view);
  };
document.addEventListener('click', (e) => {
  if (!moreTools.contains(e.target)) closeTools();
});
document.addEventListener('focusin', (e) => {
  if (!moreTools.contains(e.target)) closeTools();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && moreTools.open) {
    closeTools();
    moreTools.querySelector('summary').focus();
    return;
  }
  if (
    !/^[123]$/.test(e.key) ||
    e.repeat ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.shiftKey ||
    e.target.closest?.('nav,select,input,textarea,[contenteditable],#tutorPanel') ||
    moreTools.open ||
    tutor.isOpen ||
    !morning.visible ||
    !morning.running
  )
    return;
  e.preventDefault();
  morning.pick(+e.key - 1);
});
let lastStudy = 'refresher';
function studyRoute() {
  if (typeof drills !== 'undefined' && drills?.visible) return 'drills/' + drills.topic;
  if (typeof mock !== 'undefined' && mock?.visible)
    return 'interview/' + mock.set.id + '/' + (mock.index + 1);
  if (!$('cram').hidden) return 'cram';
  if (!$('practice').hidden && !guided) return 'lesson-' + (current + 1);
  return 'refresher';
}
function studyLabel(target) {
  return target.startsWith('drills/')
    ? '10 reps'
    : target.startsWith('interview/')
      ? 'mock interview'
      : target.startsWith('lesson-')
        ? 'array practice'
        : target === 'cram'
          ? '10 min cram'
          : 'refresher';
}
function show(view) {
  live?.detach();
  if (view !== 'drills' && drills?.visible) drills.stopWorker();
  if (view !== 'interview' && mock?.visible) mock.leave();
  if (view !== 'cram') morning.pause();
  const active = view === 'refresher' && coach.state.phase === 'review' ? 'report' : view;
  document.body.dataset.screen = active;
  for (const el of document.querySelectorAll('nav [data-view]'))
    el.dataset.view === active
      ? el.setAttribute('aria-current', 'page')
      : el.removeAttribute('aria-current');
  const extra = moreTools.querySelector('[aria-current]');
  moreTools.querySelector('summary span').textContent = extra ? extra.firstChild.textContent : 'More';
  closeTools();
  if (view !== 'refresher') coach.pause();
  const section = view === 'refresher' ? 'practice' : view;
  for (const el of document.querySelectorAll('main>section')) el.hidden = el.id !== section;
  $('total').hidden = view !== 'practice';
  if (section === 'practice') {
    guided = view === 'refresher';
    $('practice').classList.toggle('guided', guided);
    $('coach').hidden = !guided;
    $('arraySide').hidden = $('arrayMobile').hidden = guided;
    $('roundHead').hidden = $('predict').hidden = $('review').hidden = true;
    $('coding').hidden = guided;
  } else cancel();
  if (['practice', 'refresher', 'interview', 'cram', 'drills'].includes(active)) lastStudy = studyRoute();
  if (view === 'practice') fitEditor();
  if (view !== 'practice' && view !== 'refresher') tutor.sync();
  window.scrollTo(0, 0);
}
function progress() {
  replace($('lessonList'));
  replace($('progress'));
  replace($('choose'));
  $('total').textContent = allTime + ' min  /  ' + seen.size + ' of ' + lessons.length;
  $('overall').textContent = seen.size + ' / ' + lessons.length;
  lessons.forEach((d, i) => {
    const group = { 0: '01   Transform', 4: '02   Reorder', 9: '03   Combine' }[i];
    if (group) $('lessonList').append(make('div', group, 'group'));
    const tag = button('', () => go('lesson-' + (i + 1)), seen.has(i) ? 'ok' : '');
    tag.append(make('b', seen.has(i) ? '✓' : num(i)), make('span', d.title));
    if (i === current) tag.setAttribute('aria-current', 'true');
    $('lessonList').append(tag);
    $('progress').append(make('i', '', seen.has(i) ? 'done' : ''));
    const option = make('option', (seen.has(i) ? '✓ ' : num(i) + '  ') + d.title);
    option.value = i;
    $('choose').append(option);
  });
  $('choose').value = current;
  $('next').textContent = seen.has(current)
    ? current === lessons.length - 1
      ? 'Finish →'
      : 'Next exercise →'
    : 'Skip →';
  $('next').classList.toggle('ready', seen.has(current));
}
function cancel() {
  journal.endRun('interrupted', 'The run ended before a result was available.');
  clearTimeout(timeout);
  if (job) job.terminate();
  job = null;
  $('run').disabled = false;
}
const code = $('code');
function clearResults() {
  cancel();
  replace($('feedback'));
  $('feedback').className = 'focus';
  $('next').hidden = false;
}
function populateEditor(d, draft, traceMode) {
  clearResults();
  for (const el of $('coding').querySelectorAll('.featurePreview,.studyNotes')) el.open = false;
  $('kicker').hidden = guided;
  $('title').textContent = d.title;
  const sentences = d.prompt.split(/(?<=[.!?])\s+(?=[A-Z])/);
  const main = sentences.shift();
  const lead = make('strong');
  replace($('prompt'), lead);
  const appendInstruction = (node, text) => {
    for (const word of text.split(/(\b[a-zA-Z]+(?:\.[a-zA-Z]+)*\b)/)) {
      if (!word) continue;
      const parameter = d.params.some((p) => p.length > 1 && word === p && !['from', 'to'].includes(p));
      node.append(parameter || (word.includes('.') && /^[a-z]/.test(word)) ? make('code', word) : word);
    }
  };
  appendInstruction(lead, main);
  if (sentences.length) {
    const list = make('ul');
    for (const sentence of sentences) {
      const rule = make('li');
      appendInstruction(rule, sentence);
      list.append(rule);
    }
    $('prompt').append(list);
  }
  $('codeUse').textContent = d.useCase;
  renderMiniApp(d);
  prepareExample(d);
  $('keyword').textContent = d.async ? 'async function' : 'function';
  $('params').textContent = d.params.join(', ');
  $('traceLink').hidden = traceMode === undefined;
  $('traceLink').onclick = () => go(traceNames[traceMode]);
  $('input').textContent = inputText(d, d.cases[0][0]);
  $('expected').textContent = fmt(d.cases[0][1]);
  lessonNotes($('codeNotes'), guided ? guidedTopics[coach.state.index] : practiceTopics[current]);
  $('reminder').hidden = !guided;
  $('reminder').open = false;
  if (guided) {
    $('cue').textContent = d.tip;
    $('example').textContent = d.example;
  }
  code.value = draft ?? '';
  code.placeholder = d.starter;
  live?.bind(code, d);
  fitEditor();
  help('');
  $('footnote').textContent = 'Your code should leave the original data unchanged.';
}
function lesson(i, focus = true) {
  current = i;
  show('practice');
  progress();
  const d = lessons[i];
  $('kicker').textContent = 'Exercise ' + num(i) + ' / ' + d.method + ' / ' + d.minutes + ' min';
  populateEditor(d, drafts[i], { 0: 0, 2: 1, 6: 2, 7: 3 }[i]);
  tutor.sync();
  if (focus) {
    $('title').focus({ preventScroll: true });
    save();
  }
}
$('choose').onchange = () => go('lesson-' + (+$('choose').value + 1));
$('reset').onclick = () => {
  if (code.value && !confirm('Clear your code for this exercise?')) return;
  journal.help('reset');
  if (guided) {
    coach.edit('');
    coach.render();
    code.focus();
    return;
  }
  delete drafts[current];
  save();
  lesson(current, false);
  code.focus();
};
$('next').onclick = () => {
  if (guided) {
    if (!coach.state.passed[coach.state.index]) journal.help('skip');
    return coach.advance();
  }
  journal.checkpoint();
  if (!seen.has(current)) journal.record('skip');
  if (current < lessons.length - 1) return go('lesson-' + (current + 2));
  const f = $('feedback'),
    missing = lessons.findIndex((_, i) => !seen.has(i));
  clearResults();
  f.className = 'good';
  f.append(
    make('h3', seen.size + ' of 10 exercises passed'),
    make(
      'p',
      missing < 0
        ? 'For a last check, explain your move and reduce solutions without looking.'
        : 'Pick up the first exercise you skipped. Your answers stay in this session.',
    ),
    button(missing < 0 ? 'Trace reduce' : 'Resume', () =>
      go(missing < 0 ? 'reduce' : 'lesson-' + (missing + 1)),
    ),
  );
  f.append(button('View practice report →', () => go('report'), 'reportLink'));
  f.scrollIntoView({ block: 'nearest' });
};
function help(which) {
  const d = activeLesson(),
    el = $('help');
  replace(el);
  el.hidden = !which;
  for (const id of ['hint', 'answer']) {
    $(id).textContent = which === id ? 'Hide ' + id : id === 'hint' ? 'Show hint' : 'See answer';
    $(id).setAttribute('aria-expanded', String(id === which));
  }
  if (!which) return;
  journal.help(which);
  if (which === 'hint') {
    el.append(
      make('h3', 'Hint'),
      make('p', d.hint),
      syntaxHints(hintKeysFor(d), (key) => journal.help('syntax', key)),
    );
  } else {
    if (guided) coach.usedAnswer();
    el.append(make('h3', 'One way to write it'), make('pre', d.solution), make('p', d.why));
    const close = button('Hide and try from memory', () => {
      help('');
      code.focus();
    });
    el.append(close);
  }
  el.scrollIntoView({
    block: which === 'hint' && !document.documentElement.dataset.focus ? 'start' : 'nearest',
  });
}
for (const id of ['hint', 'answer'])
  $(id).onclick = () => help($(id).getAttribute('aria-expanded') === 'true' ? '' : id);
function fitEditor() {
  const field = live?.input || code;
  if (field.style.height || !field.clientWidth) return; // Keep a manual resize.
  const min = Number(field.dataset.minRows) || 4;
  field.rows = min;
  const style = getComputedStyle(field);
  const content = field.scrollHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  field.rows = Math.min(14, Math.max(min, Math.round(content / parseFloat(style.lineHeight))));
}
code.oninput = () => {
  clearResults();
  if (guided) coach.edit(code.value);
  else {
    drafts[current] = code.value;
    save();
  }
  fitEditor();
};
window.addEventListener('resize', fitEditor);
code.onkeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    runTests();
  }
};
async function testHarness(cases, preview = false, exerciseHandler = false) {
  const logs = [];
  if (preview) {
    // The preview has only one input. Capture a short trace without writing
    // per-keystroke output to the journal or to the tutor.
    console.log = (...values) => {
      if (logs.length >= 8) return;
      const line = values
        .map((v) => {
          if (typeof v === 'string') return v;
          if (typeof v === 'number' && !Number.isFinite(v)) return String(v);
          try {
            return JSON.stringify(v) ?? String(v);
          } catch {
            return '[complex value]';
          }
        })
        .join(' ');
      logs.push(line.length > 240 ? line.slice(0, 240) + '…' : line);
    };
  }
  function same(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b))
      return false;
    if (Array.isArray(a) && a.length !== b.length) return false;
    if (!Array.isArray(a) && Object.prototype.toString.call(a) !== '[object Object]') return false;
    const keys = Object.keys(b);
    return (
      keys.length === Object.keys(a).length && keys.every((k) => Object.hasOwn(a, k) && same(a[k], b[k]))
    );
  }
  const reports = await Promise.all(
    cases.map(async ([args, want]) => {
      try {
        const before = JSON.stringify(args);
        let got;
        if (exerciseHandler) {
          // Construct once per component. Each event calls the very same handler.
          const handler = solve(...args.slice(0, -1));
          if (typeof handler !== 'function')
            throw new TypeError('Return a function from the outer braces. It will run once per UI event.');
          got = args.at(-1).map((call) => handler(...call));
          if (got.includes(undefined))
            throw new TypeError(
              'Your handler returned undefined. Return the new value inside the inner function.',
            );
        } else got = await solve(...args);
        const mutated = before !== JSON.stringify(args);
        const sameRef = Array.isArray(got) && args.includes(got);
        const issue = mutated
          ? 'The input changed. Make a copy before editing.'
          : sameRef
            ? 'Return a new array, even for unchanged input.'
            : Array.isArray(got) && got.includes(undefined)
              ? 'An item is undefined. If you use braces after =>, write return inside them. Check the spelling of the field you read, too.'
              : got === undefined
                ? 'The function returned undefined. Check that solve uses return. If you use map, its function needs to give back a value too.'
                : '';
        const pass = !issue && same(got, want);
        function describe(v) {
          if (v === undefined || (typeof v === 'number' && !Number.isFinite(v))) return String(v);
          if (Array.isArray(v))
            return '[' + v.slice(0, 24).map(describe).join(', ') + (v.length > 24 ? ', …' : '') + ']';
          return JSON.stringify(v) ?? String(v);
        }
        const actual = describe(got);
        return { pass, issue, actual: actual.slice(0, 400), truncated: actual.length > 400 };
      } catch (e) {
        return { pass: false, issue: String(e).slice(0, 250) };
      }
    }),
  );
  postMessage(preview ? { reports, logs } : reports);
}
function feedback(heading, body) {
  tutor.sync();
  const f = $('feedback');
  replace(f, make('h3', heading), make('p', body));
  f.className = 'bad';
  f.scrollIntoView({ block: 'nearest' });
}
function lessonWorker(d, raw, preview = false) {
  const signature = d.factory
    ? 'const solve = function ' + d.factory
    : (d.async ? 'async ' : '') + 'function solve';
  const body =
    '"use strict";\n' +
    signature +
    '(' +
    d.params.join(',') +
    ') {\n' +
    raw +
    '\n};\nonmessage = event => (' +
    testHarness.toString() +
    ')(event.data,' +
    preview +
    ',' +
    Boolean(d.factory) +
    ');';
  const url = URL.createObjectURL(new Blob([body], { type: 'text/javascript' }));
  try {
    return new Worker(url);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}
function validTestResults(tests, d) {
  if (
    !Array.isArray(tests) ||
    tests.length !== d.cases.length ||
    !tests.every(
      (t) =>
        t &&
        typeof t.pass === 'boolean' &&
        (t.issue == null || (typeof t.issue === 'string' && t.issue.length <= 500)) &&
        (t.actual == null || (typeof t.actual === 'string' && t.actual.length <= 400)),
    )
  )
    return false;
  return true;
}
function runTests() {
  clearResults();
  help('');
  const d = activeLesson(),
    raw = code.value;
  if (guided) coach.begin();
  journal.beginRun(raw);
  if (!raw.trim()) {
    journal.endRun('empty', 'No code entered.');
    feedback('Start with a return value', 'Type your code inside solve. For a reminder, choose Show hint.');
    code.focus();
    return;
  }
  try {
    const worker = (job = lessonWorker(d, raw));
    $('run').disabled = true;
    worker.onerror = (e) => {
      e.preventDefault();
      if (job !== worker) return;
      const message =
        (e.message || 'Could not parse your code.') +
        (e.lineno > 2 ? '  Check line ' + (e.lineno - 2) + ' of your answer.' : '');
      journal.endRun('syntax error', message);
      cancel();
      feedback('Check your syntax', message);
    };
    worker.onmessage = (evt) => {
      if (job !== worker) return;
      const tests = evt.data;
      if (!validTestResults(tests, d)) return;
      const f = $('feedback'),
        n = tests.filter((x) => x.pass).length,
        all = n === tests.length;
      journal.endRun(all ? 'passed' : 'failed', n + ' / ' + tests.length + ' tests passed', tests);
      cancel();
      tutor.sync();
      if (guided) coach.result(all);
      else if (all) {
        seen.add(current);
        progress();
        save();
      }
      f.className = all ? 'good' : 'bad';
      const firstMiss = tests.findIndex((test) => !test.pass);
      replace(
        f,
        make('h3', n + ' / ' + tests.length + ' tests passed'),
        make(
          'p',
          all
            ? d.why
            : 'Start with case ' +
                (firstMiss + 1) +
                '. Compare what you returned with what the screen needs.',
        ),
      );
      tests.forEach((test, i) => {
        const [a, value] = d.cases[i],
          el = make('details');
        el.open = i === firstMiss;
        const summary = make('summary', (test.pass ? '✓ Passed' : '× Check') + '  ·  Case ' + (i + 1));
        summary.append(make('span', '  ·  ' + d.caseLabels[i]));
        const comparison = make('pre', inputText(d, a) + '\n');
        comparison.append(
          make('span', 'Expected   ' + fmt(value), 'testWant'),
          '\n',
          make('span', 'Returned   ' + (test.actual ?? 'no value'), test.pass ? '' : 'testGot'),
        );
        el.append(summary, comparison);
        if (test.issue) el.append(make('p', test.issue));
        f.append(el);
      });
      if (all) {
        const label = guided ? coach.nextLabel : current === lessons.length - 1 ? 'Finish →' : 'Continue →';
        $('next').hidden = true;
        f.prepend(button(label, () => (guided ? coach.advance() : $('next').click()), 'advance'));
      }
      f.scrollIntoView({ block: 'nearest' });
    };
    timeout = setTimeout(() => {
      journal.endRun('time limit', 'The code ran for more than two seconds.');
      cancel();
      feedback('Time limit reached', 'Check whether your loop has a stopping condition, then run again.');
    }, 2000);
    worker.postMessage(d.cases);
  } catch (err) {
    journal.endRun('runner unavailable', String(err));
    cancel();
    feedback('Code runner unavailable', String(err));
  }
}
$('run').onclick = runTests;

const traceNames = ['map', 'reduce', 'move', 'swap', 'walk-menu', 'walk-cart', 'walk-tabs'];
const traceLabels = ['map', 'reduce', 'Move', 'Swap', 'Menu labels', 'Cart total', 'Move by ID'];
let mode = 1,
  step = 0,
  from = 0,
  to = 2;
function traceOpen(n) {
  mode = n;
  step = 0;
  drawTrace();
  show('trace');
}
function tiles(values, active = [], showIndex = true) {
  const row = make('div', undefined, 'lineup');
  values.forEach((x, i) => {
    const tile = make('div', undefined, 'tile');
    tile.append(make('b', String(x), active.includes(i) ? 'on' : ''));
    if (showIndex) tile.append(make('small', '[' + i + ']'));
    row.append(tile);
  });
  if (!values.length) row.append(make('code', '[]'));
  return row;
}
function drawTrace() {
  const root = $('traceArea'),
    tabs = $('traceTabs'),
    panel = make('div', undefined, 'paper');
  replace(root, panel);
  replace(tabs);
  if (!$('trace').hidden) tutor.sync();
  traceLabels.forEach((label, i) => {
    const b = button(label, () => {
      mode = i;
      step = 0;
      drawTrace();
    });
    b.setAttribute('aria-pressed', String(mode === i));
    tabs.append(b);
  });
  let note = '',
    limit = 3;
  const purpose = [
    'A game doubles each player’s score for a bonus round. Everyone keeps their place on the board.',
    'A quiz needs one score at the top of the screen. Add the points from all three rounds.',
    'Drag a tab to a new spot. The tabs along the way slide over to make room.',
    'Switch two cards in a grid. The other cards should stay put.',
  ];
  panel.append(
    make('p', mode < 4 ? purpose[mode] : guidedLessons[walkIndices[mode - 4]].useCase, 'useCase'),
  );
  if (mode >= 4) {
    const walk = workedTrace(mode);
    limit = walk.steps.length - 1;
    const [caption, values, active, explanation] = walk.steps[step];
    panel.classList.add('worked');
    panel.append(
      subtitle(walk.heading),
      make('div', mode === 5 ? 'Cart items' : 'Starting point', 'meta'),
      tiles(walk.start, mode === 5 && step ? [step - 1] : [], mode !== 5),
      make('div', caption, 'meta'),
      tiles(values, active, mode !== 5),
    );
    note = explanation;
  } else if (mode < 2) {
    const numbers = [4, 7, 2],
      partial = numbers.slice(0, step),
      sum = partial.reduce((a, b) => a + b, 0);
    panel.append(
      subtitle(mode ? 'Add each round to the total' : 'Double each number'),
      make(
        'pre',
        mode ? 'scores.reduce((total, score) => total + score, 0)' : 'scores.map(score => score * 2)',
      ),
      make('div', 'Input', 'meta'),
      tiles(numbers, [step - 1]),
    );
    if (mode) {
      note = step
        ? sum -
          numbers[step - 1] +
          ' + ' +
          numbers[step - 1] +
          ' = ' +
          sum +
          '. ' +
          (step === limit ? 'That’s the score to show.' : 'Start the next step at ' + sum + '.')
        : 'Start at 0. With no rounds played, the score stays at 0.';
      panel.append(make('div', 'Running total', 'meta'), tiles([sum], [0], false));
    } else {
      note = step
        ? numbers[step - 1] + ' × 2 = ' + numbers[step - 1] * 2 + '. Write the new score in the same spot.'
        : 'Start with three players. Each player gets one new score.';
      panel.append(
        make('div', 'Output so far', 'meta'),
        tiles(
          partial.map((n) => n * 2),
          [step - 1],
        ),
      );
    }
  } else {
    limit = mode === 2 ? 2 : 1;
    const sel = make('div', undefined, 'stats'),
      xs = ['A', 'B', 'C', 'D'],
      copy = [...xs];
    ['From index', 'To index'].forEach((title, i) => {
      const label = make('label', title),
        dropdown = make('select');
      xs.forEach((val, j) => {
        const opt = make('option', String(j));
        opt.value = j;
        dropdown.append(opt);
      });
      dropdown.value = i ? to : from;
      dropdown.onchange = () => {
        if (i) to = +dropdown.value;
        else from = +dropdown.value;
        step = 0;
        drawTrace();
        root.querySelectorAll('select')[i].focus({ preventScroll: true });
      };
      label.append(dropdown);
      sel.append(label);
    });
    const move = mode === 2;
    panel.append(
      subtitle(move ? 'Take out one tab and put it back' : 'Swap the highlighted cards'),
      sel,
      make(
        'pre',
        move
          ? 'const copy = [...items];\nconst [item] = copy.splice(' +
              from +
              ', 1);\ncopy.splice(' +
              to +
              ', 0, item);'
          : 'const copy = [...items];\n[copy[' +
              from +
              '], copy[' +
              to +
              ']] = [copy[' +
              to +
              '], copy[' +
              from +
              ']];',
      ),
      make('div', 'Original', 'meta'),
      tiles(xs, move ? [from] : [from, to]),
    );
    if (move) {
      if (step > 0) copy.splice(from, 1);
      if (step === 2) copy.splice(to, 0, xs[from]);
      note = [
        'Make a copy. Count from 0, so position 2 means the third tab.',
        'Take ' +
          xs[from] +
          ' out of slot ' +
          from +
          '. splice returns [' +
          xs[from] +
          ']. The other tabs close the gap.',
        'Insert ' +
          xs[from] +
          ' at index ' +
          to +
          ' without deleting anything. ' +
          (from === to
            ? 'It ends up back where it started.'
            : 'The order of the other items stays the same.'),
      ][step];
    } else {
      if (step) [copy[from], copy[to]] = [copy[to], copy[from]];
      note = step
        ? 'JavaScript reads both cards on the right first. Then it places them in the two spots on the left.'
        : 'Make a copy. Pick two positions, counting from 0.';
    }
    panel.append(
      make('div', 'Working copy', 'meta'),
      tiles(copy, move ? (step === 1 ? [] : [step === 0 ? from : to]) : [from, to]),
    );
  }
  const msg = make('blockquote', note);
  msg.setAttribute('aria-live', 'polite');
  const bar = make('div', undefined, 'lineup'),
    back = button('Back', () => {
      step--;
      drawTrace();
    });
  back.disabled = !step;
  const forward = button(
    step === limit ? 'Replay ↻' : 'Next step →',
    () => {
      step = (step + 1) % (limit + 1);
      drawTrace();
      root.querySelector('.primary').focus({ preventScroll: true });
    },
    'primary',
  );
  bar.append(back, forward, make('small', step + ' / ' + limit + ' steps'));
  panel.append(msg, bar);
  if (guided) panel.append(button('Back to the refresher →', () => go('refresher')));
  if (mode < 4) panel.append(button('Try the array exercise →', () => go('lesson-' + [1, 3, 7, 8][mode])));
  else if (!guided || coach.state.index !== walkIndices[mode - 4]) {
    panel.append(button('Try this coding round →', () => go('round-' + (walkIndices[mode - 4] + 1))));
  }
}
function sheet(parent, title, example, desc, meta, ref) {
  const section = make('article', undefined, 'sheet');
  if (meta) section.append(make('div', meta, 'meta'));
  section.append(make('h3', title), make('p', desc), make('pre', example));
  if (ref) {
    const link = make('a', 'Read on MDN ↗');
    link.href = 'https://developer.mozilla.org/en-US/docs/Web/' + ref;
    link.target = '_blank';
    link.rel = 'noreferrer noopener';
    section.append(link);
  }
  parent.append(section);
}
const cheat = $('cheat');
for (const [a, b, c] of [
  [
    'Double each score · map',
    'items.map(score => score * 2)\n// [6, 2, 4]',
    'A bonus round doubles everyone’s points. You need a new score for each player, in the same order.',
  ],
  [
    'Show matching results · filter',
    'items.filter(price => price > 1)\n// [3, 2]',
    'A shopper sets the price to “over $1”. Keep every price that passes that test.',
  ],
  [
    'Find the first match · find and findIndex',
    'items.find(price => price > 1)       // 3\nitems.findIndex(price => price > 1)  // 0',
    'To highlight the first matching price, find gets the price. findIndex gets its position, starting at 0. No match? You get undefined and -1, respectively.',
  ],
  [
    'Show the cart total · reduce',
    'items.reduce((total, price) => total + price, 0)\n// 0 → 3 → 4 → 6',
    'Checkout needs one number. Start at $0 and add each price to the total so far. Return the new total each time.',
  ],
  [
    'Count votes · reduce',
    'items.reduce((counts, id) => {\n  counts[id] = (counts[id] ?? 0) + 1;\n  return counts;\n}, {})  // {1: 1, 2: 1, 3: 1}',
    'A poll needs a count for each option. Start with an empty object. The first vote for an ID starts at 0 and adds 1.',
  ],
  [
    'Decide whether to show a badge',
    'items.some(n => n > 2)   // true\nitems.every(n => n > 0)  // true\nitems.includes(4)        // false',
    'Each number counts unread messages in one inbox. Does any inbox have more than two? Does every inbox have at least one? Does one have exactly four?',
  ],
  [
    'Preview or edit the list',
    'items.slice(1, 3)          // [1, 2]\nitems.toSpliced(1, 1, 9)   // [3, 9, 2]\nitems.splice(1, 1, 9)      // [1]\n// items is now [3, 9, 2]',
    'Preview two cards with slice. It stops before position 3. To replace one card, toSpliced returns a new list. splice changes the original and returns the removed cards.',
  ],
  [
    'Drag the first tab to the end',
    'const copy = items.slice();\nconst [tab] = copy.splice(0, 1);\ncopy.splice(2, 0, tab);\n// copy is [1, 2, 3]',
    'Make a copy so you can undo the move. Take one tab out at position 0. Insert it at position 2 and remove zero tabs.',
  ],
  [
    'Add or dismiss a notification',
    'items.push(4)     // add at end\nitems.pop()       // remove last\nitems.unshift(0)  // add at front\nitems.shift()     // remove first',
    'All four change the list. Adding returns the new length. Removing returns the notification you took out.',
  ],
  [
    'Sort prices from low to high',
    '[...items].sort((a, b) => a - b)\n// [1, 2, 3]',
    'Keep the original order for the Reset button. Copy with [...items] first. Subtracting tells sort to compare prices as numbers.',
  ],
  [
    'Show each tag once · Set',
    '[...new Set(["UX", "JS", "UX"])]\n// ["UX", "JS"]',
    'A filter menu needs one button per tag. A Set keeps the first copy of each value. The brackets and dots turn it back into an array.',
  ],
  [
    'Combine menu sections · flatMap',
    'const sections = [\n  { links: ["Home", "Shop"] },\n  { links: ["Help"] }\n];\nsections.flatMap(s => s.links)\n// ["Home", "Shop", "Help"]',
    'Search needs one list of links. Get the links from each section and combine them into a single list.',
  ],
  [
    'Load profiles together · Promise.all',
    'const profiles = await Promise.all(\n  ids.map(id => loadProfile(id))\n);',
    'A team page needs names in roster order. Start each request with map. Promise.all waits for them to succeed and returns the profiles in the order you asked for them.',
  ],
])
  sheet(cheat, a, b, c);
const prefix = 'JavaScript/Reference/Global_Objects/';
for (const [a, b, c, d, e] of [
  [
    'Give the list a Reset button',
    'const sizes = [8, 6, 7];\nsizes.toSorted((a, b) => a - b) // [6, 7, 8]\nsizes.toReversed()              // [7, 6, 8]\nsizes.toSpliced(1, 1)           // [8, 7]\nsizes.with(1, 9)                // [8, 9, 7]',
    'Let a shopper sort, reverse, remove or replace sizes. Each method gives you a new array. The original order stays available for Reset.',
    '2023  /  Arrays',
    prefix + 'Array/toSpliced',
  ],
  [
    'Put photos in their own section',
    'const groups = Object.groupBy(files, file => file.kind);\nconst photos = groups.image ?? [];',
    'A gallery has photos and videos. Group the files by kind, then get the image group. Use an empty list if there are no images.',
    '2024  /  Grouping',
    prefix + 'Object/groupBy',
  ],
  [
    'See which photos stayed selected',
    'const before = new Set(["A", "B"]);\nconst after = new Set(["B", "C"]);\n[...before.intersection(after)]  // ["B"]\n[...before.difference(after)]    // ["A"]',
    'The picker needs to know what changed. intersection finds photos in both groups. difference finds photos you removed.',
    '2024  /  Sets',
    prefix + 'Set/intersection',
  ],
  [
    'Show a shortcut tip',
    '<button popovertarget="tips">Show tips</button>\n<div popover id="tips">Press / to search</div>',
    'Give people a tip they can close with Escape or a click outside. The browser handles opening and closing it. People can still use the rest of the page.',
    '2025  /  Browser UI',
    'API/Popover_API',
  ],
  [
    'Stop after three matches',
    'const first = rows.values()\n  .filter(row => row.active)\n  .map(row => row.label)\n  .take(3).toArray();',
    'A search preview has room for three active results. Starting with values() lets the browser check one row at a time and stop after three matches.',
    '2025  /  Iterators',
    prefix + 'Iterator/map',
  ],
  [
    'Fade between two views',
    'const lessMotion = matchMedia(\n  "(prefers-reduced-motion: reduce)"\n).matches;\nif (document.startViewTransition && !lessMotion) {\n  document.startViewTransition(updateUI);\n} else {\n  updateUI();\n}',
    'A fade can help people follow a switch from grid to list. Skip the animation when the browser lacks support or the user prefers less motion.',
    '2025  /  View transitions',
    'API/Document/startViewTransition',
  ],
  [
    'Highlight the selected card',
    '.card:has(input:checked) {\n  outline: 2px solid blue;\n}',
    'A small checkbox can be easy to miss. Use :has() to outline the whole card when someone checks the box inside.',
    '2023  /  CSS selectors',
    'CSS/Reference/Selectors/:has',
  ],
  [
    'Fit a card into a sidebar',
    '.sidebar { container-type: inline-size; }\n@container (min-width: 24rem) {\n  .card { display: flex; gap: 1rem; }\n}',
    'Stack the image and title when the sidebar is narrow. Put them side by side when there’s room. The card checks its container’s width.',
    '2023  /  Container queries',
    'CSS/Reference/Properties/container-type',
  ],
  [
    'Start a group on the first message',
    'const chats = new Map();\nfor (const msg of messages) {\n  const chat = chats.getOrInsertComputed(\n    msg.sender, () => []\n  );\n  chat.push(msg);\n}',
    'Each sender needs one chat history. Make a list the first time they write. Later messages go into that same list. Check browser support before using this helper.',
    '2026  /  Map helpers',
    prefix + 'Map/getOrInsertComputed',
  ],
])
  sheet($('news'), a, b, c, d, e);
for (const h of $('news').querySelectorAll('h3')) h.setAttribute('aria-level', '2');
const live = typeof LiveOutput === 'function' ? new LiveOutput() : null;
const drills = typeof DrillTrainer === 'function' ? new DrillTrainer() : null;
const mock = typeof MockInterview === 'function' ? new MockInterview() : null;
const coach = new Refresher();
const library = new MethodGuide();
const journal = new PracticeJournal();
const tutor = new PracticeTutor();
const morning = new MorningCram();
const stores = [coach, mock, journal, tutor, morning].filter(Boolean);
window.addEventListener('storage', (e) => {
  const name = e.key;
  if (fresh || (name !== key && !stores.some((s) => (s.storageName || s.key) === name))) return;
  // If this tab holds work it couldn't save, keep it here instead of reloading.
  if (!stores.some((s) => s.unsaved || s.storageWarning)) expire(name);
});
// Another tab saves its clock as it is hidden, which can land after this tab
// already has focus. Reload right away then, before anything new is typed here.
function expire(name) {
  outdated.add(name);
  if (document.hasFocus()) refresh();
}
function refresh() {
  if (!outdated.size || document.hidden) return;
  tutor.keepQuestions();
  location.reload();
}
window.addEventListener('focus', refresh);
document.addEventListener('visibilitychange', refresh);
$('arrayReport').onclick = $('mobileReport').onclick = () => go('report');
$('reminder').ontoggle = () => {
  if ($('reminder').open) journal.help('reminder');
};
window.addEventListener('beforeprint', () => preparePrint(journal.build()));
window.addEventListener('afterprint', () => replace($('printArea')));
function route() {
  journal.checkpoint();
  const part = location.hash.slice(1);
  if (drills && (part === 'drills' || part.startsWith('drills/'))) return drills.open(part.split('/')[1]);
  if (mock && (part === 'interview' || part.startsWith('interview/'))) return mock.open(part.split('/'));
  if (part === 'cram') {
    show('cram');
    return morning.open();
  }
  if (part === 'report') {
    history.replaceState(null, '', '#refresher');
    return coach.open(coach.state.index, 'review');
  }
  if (!$('practice').hidden && (!guided || coach.state.phase !== 'review')) {
    if (traceNames.includes(part) || part === 'trace')
      journal.record('trace', {
        topic: traceLabels[traceNames.includes(part) ? traceNames.indexOf(part) : mode],
      });
    if (part === 'reference' || part.startsWith('reference/'))
      journal.record('reference', { topic: part.split('/')[1] || 'map' });
  }
  if (traceNames.includes(part)) return traceOpen(traceNames.indexOf(part));
  if (/^round-(10|[1-9])$/.test(part)) {
    history.replaceState(null, '', '#refresher');
    return coach.open(Number(part.slice(6)) - 1, 'code');
  }
  if (part === 'trace') return traceOpen(mode);
  if (part === 'reference' || part.startsWith('reference/')) {
    library.back = lastStudy;
    show('reference');
    return library.open(part.split('/')[1]);
  }
  if (part === 'modern') return show('modern');
  if (part === 'practice') return lesson(current, false);
  if (/^lesson-(10|[1-9])$/.test(part)) return lesson(Number(part.slice(7)) - 1);
  coach.render();
}
route();
window.addEventListener('hashchange', route);

// A direct AI link opens the tutor for this tab only. Nothing is sent on open.
if (tutor.gateway && new URLSearchParams(location.search).get('tutor') === 'ai') {
  $('tutorSelector').value = 'ai';
  tutor.showMode();
  tutor.open();
  const url = new URL(location.href);
  url.searchParams.delete('tutor');
  history.replaceState(history.state, '', url);
}

// The demo and the first test use the same data. Toggling the demo never
// touches the editor, the timer or the user's recorded attempts.
function renderMiniApp(d) {
  const [args, result] = d.cases[0];
  const [items, x, y] = args;
  const money = (n) => '$' + (n / 100).toFixed(2);
  const preview = guided
    ? [
        () => [
          'Check for a match',
          args.map((s) => '“' + s + '”'),
          [result ? 'Already added' : 'Add new tag'],
        ],
        () => [
          'Hide preview',
          ['Subject', 'First line', 'Second line'],
          ['Subject', result + ' lines shown'],
        ],
        () => ['Build the menu', items.map((s) => '“' + s + '”'), result],
        () => [
          'Show total',
          [...items.map((r) => r.qty + ' × ' + money(r.cents)), money(x) + ' fee'],
          ['Total ' + money(result)],
        ],
        () => ['Find repeat clicks', items, result.map(([name, n]) => name + ' × ' + n)],
        () => ['Show ' + x + ' newest', items.map((f) => f.name + ' · time ' + f.edited), result],
        () => ['Move ' + x + ' before ' + y, items, result, x],
        () => ['Tap ' + x.join(' → '), items, result],
        () => ['Count each tap', items, items.map((name, i) => name + ' ' + result[i])],
        () => ['Show author names', items.map((id) => 'ID ' + id), [result]],
      ]
    : [
        () => ['Show labels', items.map((_, i) => 'Result ' + (i + 1)), result],
        () => ['Show active only', items.map((c) => c.label + (c.active ? ' · active' : ' · off')), result],
        () => ['Show total', items, ['Total ' + result]],
        () => [
          'Group results',
          items.map((row) => row.kind),
          Object.entries(result).map(([name, n]) => name + ' · ' + n),
        ],
        () => ['Sort low to high', items, result],
        () => ['Open tab ' + y, items, result, y],
        () => ['Move ' + items[x] + ' to the end', items, result, items[x]],
        () => ['Swap ' + items[x] + ' and ' + items[y], items, result, items[x]],
        () => ['Previous slide', items, result === -1 ? [] : items, items[x], items[result]],
        () => ['Hide repeats', items.map((row) => row.label + ' · ID ' + row.id), result],
      ];
  const [action, before, after, mark, finalMark = mark] = preview[guided ? coach.state.index : current]();
  const bar = $('miniApp'),
    row = make('div', undefined, 'miniItems');
  row.setAttribute('aria-live', 'polite');
  row.setAttribute('aria-atomic', 'true');
  let applied = false;
  const control = button(
    action,
    () => {
      applied = !applied;
      if (applied) journal.help('demo', action);
      paint();
    },
    'miniAction',
  );
  function paint() {
    const values = applied ? after : before;
    replace(row, make('span', applied ? 'After' : 'Before', 'miniCaption'));
    for (const v of values) {
      const item = make('span', String(v), 'miniValue');
      if (v === (applied ? finalMark : mark)) {
        item.classList.add('featured');
        item.prepend(make('span', 'Selected ', 'sr'));
      }
      row.append(item);
    }
    control.textContent = applied ? 'Reset example' : action;
    bar.classList.toggle('changed', applied);
  }
  replace(bar, row, control);
  paint();
}

// One optional walkthrough of the exact example printed above the editor.
// The position belongs to this exercise only. It never fills or grades the draft.
function prepareExample(d) {
  const toggle = $('toggleWalk'),
    panel = $('walkPanel'),
    stepBox = $('walkStep');
  const back = $('walkBack'),
    next = $('walkNext');
  const count = d.steps.length;
  let position = 0;
  function showStep(n) {
    position = n;
    const [explanation, value] = d.steps[n];
    const label = 'Step ' + (n + 1) + ' of ' + count;
    const last = n === count - 1;
    stepBox.dataset.index = String(n);
    replace(
      stepBox,
      make('span', label, 'stepIndex'),
      make('p', explanation),
      make('pre', value, last ? 'walkValue final' : 'walkValue'),
    );
    back.disabled = n === 0;
    next.textContent = last ? 'Try the code →' : 'Next step →';
    journal.help('exampleStep', label + ' · ' + explanation);
    tutor.sync();
  }
  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Hide steps' : 'Walk through this example';
    if (open) showStep(position);
    else tutor.sync();
  }
  toggle.onclick = () => setOpen(panel.hidden);
  back.onclick = () => {
    if (position) showStep(position - 1);
    if (back.disabled) next.focus({ preventScroll: true });
  };
  next.onclick = () => {
    if (position + 1 < count) return showStep(position + 1);
    setOpen(false);
    code.focus();
  };
  replace(stepBox);
  delete stepBox.dataset.index;
  setOpen(false);
}
