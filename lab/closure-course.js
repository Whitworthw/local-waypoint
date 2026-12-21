'use strict';

function closureTask(n) {
  const lesson = uiClosureCards[n];
  const initial = ['let count = 0;', 'let open = startOpen;', 'let total = start;'][n];
  const header = lesson.handler + '(' + lesson.eventParams.join(', ') + ')';
  const saved = initial || '// Keep state between events here.';
  const todo =
    n === 0 ? '// Add one and return the new count.' : '// Update the state and return the result.';
  return {
    ...lesson,
    keys: ['closure'],
    useCase: lesson.goal,
    async: false,
    starter: '// Return a function called ' + header + '.',
    template: saved + '\nreturn function ' + header + ' {\n  ' + todo + '\n};',
    caseLabels: ['Shown example', 'New component', 'Another sequence'],
  };
}

function closureCalls(card, args) {
  const call = (name, values) => name + '(' + values.map(fmt).join(', ') + ')';
  return [
    'const ' + card.handler + ' = ' + call(card.factory, args.slice(0, -1)) + ';',
    ...args.at(-1).map((values) => call(card.handler, values)),
  ];
}

// Play the authored sequence one event at a time. The learner's own code only
// runs in the test worker, with the same input and expected values as this trace.
function closureDemo(card, n) {
  const [args, answers] = card.cases[0];
  const [setup, ...calls] = closureCalls(card, args);
  const example = make('section', undefined, 'closureDemo');
  example.setAttribute('aria-label', 'Example interaction');
  const top = make('div', undefined, 'closureDemoTop');
  let step = 0;
  const reset = button('Reset', () => {
    step = 0;
    draw();
    play.focus({ preventScroll: true });
  });
  top.append(make('strong', 'Set up once'), reset);
  const actions = make('div', undefined, 'closureActions');
  const play = button('', () => {
    step = step === calls.length ? 1 : step + 1;
    draw();
  });
  const result = make('output');
  result.setAttribute('aria-live', 'polite');
  actions.append(play, result);
  const rows = make('ol');
  const labels = [
    ['Tap'],
    ['Open menu', 'Close menu', 'Open menu'],
    ['Add 3', 'Add 1', 'Add 2'],
    ['Zoom +80', 'Zoom +50', 'Zoom −10'],
    ['Saved', 'Saved', 'Saving', 'Saved'],
    ['Submit', 'Submit', 'Finish', 'Submit'],
    ['Choose New', 'Read right', 'Read left'],
    ['Type b', 'Type c', 'Undo', 'Undo'],
    ['Pick blue', 'Undo', 'Redo'],
    ['Search ca', 'Search cat', 'Reply for ca', 'Reply for cat'],
  ][n];
  calls.forEach((call, i) => {
    const row = make('li');
    row.append(make('code', call), make('span', '→'), make('code', fmt(answers[i])));
    rows.append(row);
  });
  function draw() {
    const done = step === calls.length;
    play.textContent = done ? 'Replay' : labels[step] || labels[0];
    reset.disabled = step === 0;
    result.textContent = step ? 'Returned ' + fmt(answers[step - 1]) : 'Try the example';
    for (const [i, row] of [...rows.children].entries()) row.classList.toggle('active', i === step - 1);
  }
  draw();
  example.append(top, make('pre', setup, 'closureCode'), actions, rows);
  return example;
}

function closureBrief(card, n) {
  const title = make('h2', card.title);
  const lead = make('p', card.goal, 'closureGoal');
  const task = make('p', undefined, 'closureTask');
  for (const [i, word] of card.prompt
    .split(
      /(\w+\([^)]*\)|'[^']+'|\b(?:true|false|null|initialText|initialColor|startOpen|start|defaultTab|delta)\b)/g,
    )
    .entries()) {
    task.append(i % 2 ? make('code', word) : word);
  }
  const memory = make('p', undefined, 'closureMemory');
  memory.append(make('strong', 'What it remembers'), document.createTextNode(' ' + card.memory + '.'));
  const intro = moreAbout(
    'How a closure works',
    make(
      'p',
      'A closure is a function that keeps access to the variables around it, even after the outer function finishes.',
    ),
    make(
      'pre',
      'function makeLabel(text) {\n  return () => text;\n}\nconst read = makeLabel("Save");\nread(); // "Save"',
      'closureCode',
    ),
    make(
      'p',
      'The first call creates a function. The second calls it. Each new call to makeLabel creates a separate place to remember text.',
    ),
  );
  const parts = [make('div', card.level + ' · ' + num(n) + ' / 10', 'meta'), title, lead];
  if (n === 0)
    parts.push(
      make(
        'p',
        'A closure lets a function remember a variable between clicks. Call makeCounter once, then reuse the same tap function.',
        'closureIntro',
      ),
    );
  return [...parts, task, closureDemo(card, n), memory, intro];
}

// Let the learner see the two signatures side by side: the one-time setup
// returns a handler, and calling that handler returns a value for the screen.
function closureDocs(card, onRead) {
  const box = make('div', undefined, 'hintDocs');
  const [setup, first] = closureCalls(card, card.cases[0][0]);
  const syntax = make('pre', setup + '\n' + first + ' // ' + fmt(card.cases[0][1][0]), 'hintCall');
  syntax.setAttribute('aria-label', card.factory + ' syntax');
  const types = {
    start: 'number',
    startOpen: 'boolean',
    quantity: 'number',
    delta: 'number',
    tab: '?string',
    text: 'string=',
    color: 'string=',
    id: 'number',
  };
  const result = typeof card.cases[0][1][0];
  const params = card.params.map((k) => ' * @param {' + (types[k] || 'string') + '} ' + k);
  const args = card.eventParams.map((k) => types[k] || 'string').join(', ');
  const docs = [
    '/**',
    ...params,
    ' * @returns {function(' + args + '): ' + result + '}',
    ' */',
    'function ' + card.factory + '(' + card.params.join(', ') + ') {',
    ...card.template.split('\n').map((s) => '  ' + s),
    '}',
  ];
  const more = moreAbout('JSDoc and starter code', make('pre', docs.join('\n'), 'hintCall'));
  more.ontoggle = () => {
    if (more.open && more.isConnected) onRead();
  };
  box.append(
    syntax,
    make(
      'p',
      card.factory + ' runs once. Each call to ' + card.handler + ' returns a ' + result + '.',
      'hintRead',
    ),
    more,
  );
  return box;
}
