'use strict';

function jsdoc(key) {
  const t = topics[key] || hintSyntax[key];
  const generic =
    t.template ||
    (/\bT\b/.test(t.params.join(' ') + t.returns) ? (/\bU\b/.test(t.returns) ? 'T, U' : 'T') : '');
  const text = [
    ...(generic ? ['@template ' + generic] : []),
    ...t.params.map((p) => '@param ' + p),
    '@returns ' + t.returns,
  ];
  const box = make('div', undefined, 'docBlock');
  const heading = t.signature ? 'JSDoc for ' + t.signature : 'JSDoc for ' + hintLabel(key);
  box.append(make('h3', heading));
  const doc = make('pre', undefined, 'docComment');
  doc.append('/**\n');
  for (const line of text) {
    const tagEnd = line.indexOf(' ');
    doc.append(' * ', make('span', line.slice(0, tagEnd), 'tag'), line.slice(tagEnd), '\n');
  }
  doc.append(' */');
  box.append(doc);
  const read =
    '@param tells you what to put in. You can skip names in brackets. @returns tells you what comes back.';
  const genericText = generic
    ? ' T stands for the type of each item.' +
      (generic.includes('U')
        ? key === 'reduce'
          ? ' U is the type of the running result.'
          : ' U is the type of each new item.'
        : '')
    : '';
  box.append(make('p', read + genericText, 'docLegend'));
  return box;
}

function linkedDocs(key) {
  const row = make('div', undefined, 'sourceLinks');
  function add(href, label) {
    const link = make('a', label + ' ↗');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    row.append(link);
  }
  const base = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/';
  if (Object.hasOwn(coreTopics, key) || Object.hasOwn(arrayTopics, key) || key === 'join')
    add(base + 'Array/' + key, 'MDN · ' + topics[key].label);
  else if (key === 'trim' || key === 'toLowerCase')
    add(base + 'String/' + key, 'MDN · ' + topics[key].label);
  else if (['Map', 'Set', 'Promise.all'].includes(key))
    add(base + key.replace('.', '/'), 'MDN · ' + topics[key].label);
  add('https://jsdoc.app/tags-param', '@param');
  add('https://jsdoc.app/tags-returns', '@returns');
  return row;
}

function uiExample(t) {
  const block = make('pre', undefined, 'uiExample');
  const code = t.uiExample;
  const marker = code.lastIndexOf('//');
  if (marker < 0) block.textContent = code;
  else block.append(document.createTextNode(code.slice(0, marker)), make('span', code.slice(marker)));
  return block;
}

function moreAbout(label, ...children) {
  const group = make('details', undefined, 'readMore');
  group.append(make('summary', label), ...children);
  return group;
}

// The compact panel stays inside the exercise. Changing topics never replaces
// the code editor or writes to the learner's answers.
function lessonNotes(root, keys) {
  const bar = make('div', undefined, 'noteBar');
  const tabs = make('div', undefined, 'noteTabs');
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'Concepts in this exercise');
  const summary = make('p', undefined, 'noteMeaning');
  const syntax = make('pre', undefined, 'callShape');
  const detail = make('div', undefined, 'noteDetail');
  detail.id = root.id + 'Detail';
  detail.hidden = true;
  let activeKey;
  const toggle = button(
    'Example + JSDoc',
    () => {
      detail.hidden = !detail.hidden;
      if (!detail.hidden) journal.help('docs', activeKey);
      toggle.textContent = detail.hidden ? 'Example + JSDoc' : 'Hide details';
      toggle.setAttribute('aria-expanded', String(!detail.hidden));
    },
    'noteToggle',
  );
  toggle.setAttribute('aria-controls', detail.id);
  toggle.setAttribute('aria-expanded', 'false');
  bar.append(tabs, toggle);
  if (typeof drills !== 'undefined' && drills)
    bar.append(button('10 reps →', () => go('drills/' + activeKey), 'drillLink'));
  replace(root, bar, summary, syntax, detail);
  function select(key) {
    activeKey = key;
    root.dataset.topic = key;
    if (!detail.hidden) journal.help('docs', key);
    const t = topics[key];
    [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(keys[i] === key)));
    summary.textContent = t.summary;
    syntax.textContent = t.syntax;
    replace(detail);
    detail.append(make('p', t.useCase, 'useCase'), uiExample(t));
    if (t.callback) detail.append(make('p', t.callback, 'callbackText'));
    detail.append(
      moreAbout('See the full JSDoc', jsdoc(key)),
      button('Open full reference →', () => go('reference/' + key), 'openReference'),
    );
  }
  for (const key of keys) tabs.append(button(topics[key].label, () => select(key)));
  select(keys[0]);
}

function traceArray(key, xs) {
  const steps = [];
  let result;
  if (key === 'map') {
    result = xs.map((item, index) => {
      const value = item * 2;
      steps.push([index, item, item + ' × 2', value]);
      return value;
    });
  } else if (key === 'filter') {
    result = xs.filter((item, index) => {
      const keep = item >= 5;
      steps.push([index, item, item + ' >= 5', keep, keep ? 'Keep ' + item : 'Skip ' + item]);
      return keep;
    });
  } else {
    result = xs.reduce((acc, item, index) => {
      const next = acc + item;
      steps.push([index, item, acc, acc + ' + ' + item, next]);
      return next;
    }, 0);
  }
  return { steps, result };
}

class MethodGuide {
  constructor() {
    this.key = 'map';
    this.values = [2, 5, 8];
    this.back = 'refresher';
    this.groups = topicGroups;
    $('topicSearch').oninput = () => this.list();
    $('topicSearch').onkeydown = (e) => {
      if (e.key === 'Enter' && $('topicSelect').options.length) {
        e.preventDefault();
        this.select($('topicSelect').options[0].value);
      }
    };
    $('topicSelect').onchange = (e) => this.select(e.target.value);
    $('returnToExercise').onclick = () => go(this.back);
    $('numbersForm').onsubmit = (e) => {
      e.preventDefault();
      const input = $('numbers');
      const raw = input.value.trim();
      try {
        const arr = JSON.parse(raw.startsWith('[') ? raw : '[' + raw + ']');
        if (
          !Array.isArray(arr) ||
          arr.length > 10 ||
          arr.some((n) => !Number.isFinite(n) || Math.abs(n) > 1000000)
        )
          throw Error();
        this.values = arr;
        this.compare();
      } catch {
        $('numbersError').textContent =
          'Use up to 10 comma-separated numbers between −1,000,000 and 1,000,000. Try 2, 5, 8 or [] for an empty array.';
        input.setAttribute('aria-invalid', 'true');
      }
    };
    $('resetNumbers').onclick = () => {
      this.values = [2, 5, 8];
      this.compare();
    };
  }

  select(key) {
    // Each method has a shareable URL. One Back takes you to the exercise.
    history.replaceState(null, '', '#reference/' + key);
    this.open(key);
  }

  list() {
    const list = $('topicList'),
      mobile = $('topicSelect');
    const query = $('topicSearch').value.trim().toLowerCase();
    replace(list);
    replace(mobile);
    let found = false;
    for (const [group, keys] of this.groups) {
      const matching = keys.filter((k) =>
        [k, topics[k].label, group, topics[k].useCase].join(' ').toLowerCase().includes(query),
      );
      if (!matching.length) continue;
      found = true;
      list.append(make('div', group, 'group'));
      const options = make('optgroup');
      options.label = group;
      for (const key of matching) {
        const t = topics[key],
          active = key === this.key;
        const link = button(t.label, () => this.select(key));
        if (active) link.setAttribute('aria-current', 'true');
        list.append(link);
        const opt = make('option', t.label);
        opt.value = key;
        opt.selected = active;
        options.append(opt);
      }
      mobile.append(options);
    }
    if (!list.querySelector('[aria-current]')) mobile.selectedIndex = -1;
    $('noTopics').hidden = found;
    mobile.hidden = !found;
  }

  open(key) {
    this.key = key && Object.hasOwn(topics, key) ? key : 'map';
    tutor.sync();
    const t = topics[this.key],
      primary = comparisonKeys.includes(this.key);
    $('returnToExercise').textContent = '← Back to ' + studyLabel(this.back);
    $('topicSearch').value = '';
    this.list();
    const list = $('topicList'),
      active = list.querySelector('[aria-current]');
    if (active) {
      const r = active.getBoundingClientRect(),
        bounds = list.getBoundingClientRect();
      if (r.top < bounds.top || r.bottom > bounds.bottom) list.scrollTop += r.top - bounds.top - 28;
    }
    const head = make('div', undefined, 'methodHead'),
      title = make('h1', t.label);
    title.tabIndex = -1;
    head.append(title);
    if (t.effect) head.append(make('span', t.effect));
    const syntax = moreAbout('How to write it', make('pre', t.syntax, 'methodSyntax'));
    if (t.callback) syntax.append(make('p', t.callback, 'callbackText'));
    const docs = moreAbout('Full JSDoc and links', jsdoc(this.key), linkedDocs(this.key));
    if (typeof drills !== 'undefined' && drills)
      head.append(button('Practice 10 →', () => go('drills/' + this.key), 'drillLink'));
    if (this.key === 'closure')
      head.append(button('UI crash course →', () => go('drills/uiClosures'), 'drillLink'));
    head.append(
      button(
        'JSDoc ↓',
        () => {
          docs.open = true;
          docs.querySelector('summary').focus({ preventScroll: true });
          docs.scrollIntoView({ block: 'start' });
        },
        'openReference',
      ),
    );
    replace(
      $('topicBody'),
      head,
      make('p', t.useCase, 'useCase'),
      make('p', t.summary, 'prompt'),
      uiExample(t),
      syntax,
    );
    $('topicBody').insertBefore(conceptVisual(this.key, false), syntax);
    $('compare').hidden = !primary;
    if (primary) this.compare();
    const more = $('topicMore');
    replace(more, make('p', t.pitfall, 'watchFor'), docs);
    if (primary) {
      const keyToLesson = { map: 1, filter: 2, reduce: 3 };
      more.append(button('Open array exercise →', () => go('lesson-' + keyToLesson[this.key]), 'goCode'));
    }
    if (this.key === 'Map' || this.key === 'map') {
      const isMap = this.key === 'Map';
      more.append(
        button(
          isMap ? 'Looking for array.map()? →' : 'Looking for the Map collection? →',
          () => this.select(isMap ? 'map' : 'Map'),
          'openReference',
        ),
      );
    }
    if (document.activeElement !== $('topicSearch')) title.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  compare() {
    const key = this.key;
    const nums = $('numbers');
    nums.value = fmt(this.values);
    nums.removeAttribute('aria-invalid');
    $('numbersError').textContent = '';
    const cards = $('compareOptions');
    replace(cards);
    const expressions = {
      map: 'prices.map(p => p * 2)',
      filter: 'prices.filter(p => p >= 5)',
      reduce: 'prices.reduce((sum, p) => sum + p, 0)',
    };
    const tasks = { map: 'Double each price', filter: 'Keep $5 and up', reduce: 'Add up all prices' };
    for (const k of comparisonKeys) {
      const { result } = traceArray(k, this.values);
      const tab = button('', () => {
        this.select(k);
        $('compareOptions').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
      });
      tab.setAttribute('aria-pressed', String(key === k));
      tab.append(
        make('strong', topics[k].label),
        make('span', tasks[k]),
        make('code', expressions[k]),
        make('output', fmt(result)),
      );
      cards.append(tab);
    }
    const { steps } = traceArray(key, this.values);
    const root = $('eachCall');
    const how = {
      map: 'Each price becomes a new price. The list stays the same length.',
      filter: 'Check each price. Keep it only if the answer is true.',
      reduce: 'Start at $0. Add each price to the running total.',
    };
    replace(root, make('p', how[key]));
    if (!steps.length) {
      replace(
        root,
        make(
          'p',
          key === 'reduce'
            ? 'The cart is empty, so the total stays at $0.'
            : 'There are no prices to check. You get an empty list.',
        ),
      );
      return;
    }
    const table = make('table'),
      cap = make('caption', 'How ' + key + '() handles each price', 'sr');
    table.append(cap);
    const header = table.createTHead().insertRow();
    const columns =
      key === 'reduce'
        ? ['Index', 'Price', 'Before', 'Add', 'Total']
        : key === 'filter'
          ? ['Index', 'Price', 'Test', 'Pass?', 'Action']
          : ['Index', 'Price', 'Double', 'Result'];
    for (const label of columns) {
      const th = make('th', label);
      th.scope = 'col';
      header.append(th);
    }
    const body = table.createTBody();
    for (const step of steps) {
      const row = body.insertRow();
      for (const item of step) row.insertCell().textContent = String(item);
    }
    root.append(table);
  }
}

// Identify the operations the hint actually asks about. A prediction and
// its coding follow-up sometimes use different methods and examples.
function hintKeysFor(d, isPrediction = false) {
  const n = guidedLessons.indexOf(d);
  if (n >= 0 && isPrediction)
    return [
      ['arrow', 'trim'],
      ['optional', 'nullish'],
      ['filter', 'map'],
      ['reduce'],
      ['Map', 'spread'],
      ['sort', 'slice'],
      ['splice', 'indexOf'],
      ['Set', 'spread'],
      ['closure', 'arrow'],
      ['Promise.all', 'async', 'map', 'join'],
    ][n];
  if (n >= 0)
    return [
      ['trim', 'toLowerCase', 'arrow', '==='],
      ['optional', 'nullish', 'destructure'],
      ['map', 'trim', 'filter', 'Boolean'],
      ['reduce'],
      ['Map', 'nullish', 'filter', 'forOf', 'spread'],
      ['sort', 'slice', 'map', 'spread'],
      ['splice', 'indexOf', 'includes', 'spread'],
      ['Set', 'forOf', 'spread'],
      ['closure', 'map'],
      ['Promise.all', 'map', 'join', 'async', 'nullish', 'lookup'],
    ][n];
  return (
    [
      ['map', 'arrow'],
      ['filter', 'map', '==='],
      ['reduce'],
      ['reduce', 'nullish', 'lookup'],
      ['sort', 'spread', 'toSorted'],
      ['slice', 'splice', 'toSpliced'],
      ['splice', 'Number.isInteger', 'spread', 'destructure'],
      ['swap', 'Number.isInteger', 'spread'],
      ['remainder'],
      ['Set', 'filter', 'map'],
    ][lessons.indexOf(d)] ||
    d.keys ||
    []
  );
}

function hintLabel(key) {
  return (
    topics[key]?.label ||
    hintSyntax[key]?.label ||
    {
      'Number.isInteger': 'Number.isInteger()',
      Boolean: 'Boolean()',
      '===': '===',
      lookup: '[key]',
      ternary: '? :',
      'String.includes': 'Text includes()',
      startsWith: 'startsWith()',
      'Array.isArray': 'Array.isArray()',
      'Object.hasOwn': 'Object.hasOwn()',
      'String.slice': 'Text slice()',
    }[key] ||
    key
  );
}

function hintDocs(key) {
  const item = hintSyntax[key],
    t = topics[key] || item;
  const section = make('div', undefined, 'hintDocs');
  section.dataset.key = key;
  const sample = make('pre', item.call, 'hintCall');
  sample.setAttribute('aria-label', hintLabel(key) + ' syntax');
  section.append(sample, make('p', item.read, 'hintRead'));
  if (t.returns) {
    const caption = t?.signature ? 'Example JSDoc for ' + t.signature : 'Full JSDoc for ' + hintLabel(key);
    const detail = moreAbout(caption, jsdoc(key));
    if (t?.signature) detail.append(make('pre', t.example, 'hintExample'));
    section.append(detail);
  }
  return section;
}

function syntaxHints(keys, onSelect) {
  const root = make('section', undefined, 'syntaxHints');
  root.setAttribute('aria-label', 'Syntax and JSDoc');
  const bar = make('div', undefined, 'hintMethods'),
    body = make('div');
  bar.append(make('strong', 'Syntax'));
  function select(key) {
    for (const b of bar.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.dataset.key === key));
    replace(body, hintDocs(key));
  }
  for (const k of new Set(keys)) {
    const b = button(hintLabel(k), () => {
      select(k);
      onSelect?.(k);
    });
    b.dataset.key = k;
    bar.append(b);
  }
  root.append(bar, body);
  if (keys.length) select(keys[0]);
  return root;
}
