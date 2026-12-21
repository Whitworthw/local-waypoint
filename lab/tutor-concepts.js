'use strict';

// Recognize explicit method names and common spoken forms. Words such as
// "at" and "with" are only methods when the question names them as such.
function conceptNames(question) {
  const lookup = new Map(Object.keys(topics).map((k) => [k.toLowerCase(), k]));
  lookup.set('map', 'map');
  const words = question
    .replace(/\bfor(?:\s+|\.{3}|…)of\b/gi, 'forOf')
    .replace(/\bfor each\b/gi, 'forEach')
    .replace(/\bpromise all\b/gi, 'Promise.all')
    .replace(/\boptional chaining\b/gi, 'optional()')
    .replace(/\bnullish coalescing\b/gi, 'nullish')
    .replace(/\bswap with destructuring\b/gi, 'swap')
    .replace(/\bdestructuring\b/gi, 'destructure')
    .replace(/\bclosures\b/gi, 'closure')
    .replace(/\b(?:modulo|modulus)\b/gi, 'remainder')
    .replace(/\bawait\b/gi, 'async');
  const keys = new Set();
  for (const { 0: word, index } of words.matchAll(/\b(?:promise\.all|[a-z][\w]*)\b/gi)) {
    const name = word.toLowerCase(),
      left = words.slice(0, index),
      right = words.slice(index + word.length);
    if (!lookup.has(name)) continue;
    const explicit =
      /[.'"]$/.test(left) ||
      /^\s*\(/.test(right) ||
      /^\s*(?:[?.!]|(?:method|work|do|does|return|vs|and|syntax|mutate|on an empty)\b|$)/i.test(right);
    if (
      /^(at|with|some|every|find|includes|join|set|reverse|push|pop|shift|optional)$/.test(name) &&
      !explicit &&
      !/\b(?:use|need|choose|explain|using|does|about|vs|versus)\s+$/i.test(left) &&
      word !== 'Set' &&
      !/\bnew\s+$/i.test(left)
    )
      continue;
    const key =
      name === 'map' &&
      !left.endsWith('.') &&
      ((word === 'Map' && !/^\s+(?:vs|or|and)\s+(?:filter|reduce|forEach)\b/i.test(right)) ||
        /\bnew\s+$/i.test(left))
        ? 'Map'
        : lookup.get(name);
    keys.add(key);
  }
  return [...keys];
}

// Match questions about a real use without turning every "why" into a use case.
function tutorAsksWhy(question) {
  const q = String(question).toLowerCase().replace(/[’']/g, '');
  return (
    /\b(?:use cases?|real[ -]?(?:life|world)|practical (?:use|example)|day to day|whats the point|what is the point|what good is|what(?:s| is) .+ (?:good|used) for|what problem|(?:why|when|where|how) .+ (?:matters?|useful|important|helpful)|why (?:use|choose))\b/.test(
      q,
    ) ||
    /\b(?:why|when|where|how)\b.*\b(?:use|using|need|choose|apply|want|care|help|come in handy|see this|run into this)\b/.test(
      q,
    ) ||
    (/\b(?:ui|ux|an? app|web[ -]?page|web[ -]?site|interface|front[ -]?end|web design|product design)\b/.test(
      q,
    ) &&
      /\b(?:example|use|need|matter|important|relate|show|apply|build|help|why|where|when|how)\b/.test(q))
  );
}

function explainConcept(question, context = {}) {
  const raw = String(question ?? '')
    .trim()
    .replace(/`/g, '');
  const q = raw.toLowerCase();
  if (
    !q ||
    /\b(my code|my answer|my test|my solution|debug|fix this|solve this|give me a hint|not working|did i|am i)\b/.test(
      q,
    )
  )
    return null;
  const keys = conceptNames(raw),
    has = (k) => keys.includes(k);
  const previous = String(context.previousQuestion || '');
  const prior = Object.hasOwn(topics, context.previousTopic)
    ? context.previousTopic
    : conceptNames(previous)[0];
  const current = context.keys?.find((k) => Object.hasOwn(topics, k));
  const optional = q.includes('?.') || has('optional') || /question mark (?:dot|period)/.test(q);
  const fallback = q.includes('??') || has('nullish') || /double question mark/.test(q);
  const ternary =
    /\bternary\b|single question mark|\?\s*:|(?:^|\s)\?(?:\s+(?:mean|do|and|vs\b|new|operator)|$)/.test(
      q,
    ) ||
    (!optional && !fallback && q.includes('question mark'));
  const or = q.includes('||') || /\blogical or\b/.test(q);
  const key = keys[0] || (optional ? 'optional' : fallback ? 'nullish' : null) || prior || current || 'map';
  const reply = (text, topic = key) => ({ text, topic });
  const code = (s) => '```js\n' + s + '\n```';
  const pair = (a, b) => has(a) && has(b);
  const example = /\b(examples?|demo|sample|show me|illustrate|walk me through)\b/.test(q);
  const simple =
    /\b(simply|simpler|simplify|more simply|plain english|eli5|in other words|short version|explain again|high school)\b/.test(
      q,
    );
  const syntax =
    /\b(syntax|signature|parameters?|arguments?|params?|jsdoc|how (?:do i|to) (?:use|write|call))\b/.test(
      q,
    );
  const empty =
    /\bempty (?:array|list|input)|\b(?:array|list|input|it|xs) (?:is |was )?empty\b|\[\s*\]/.test(q);
  const callback = /\b(call ?backs?|predicate)\b/.test(q);
  const comparison = /\b(vs|versus|compar\w*|differ\w*|instead|rather than|and|or)\b/.test(q);
  const why = tutorAsksWhy(q);
  const t = topics[key];
  function explainMethod(method) {
    const note = topics[method];
    const parts = why ? [note.useCase, note.summary] : [note.summary, note.useCase];
    return reply([...parts, code(note.uiExample)].join('\n\n'), method);
  }
  if (!keys.length && /\b(?:T and U|U and T|T\[\]|@param|@returns)\b/.test(raw)) {
    return reply(
      '`@param` tells you what goes in. `@returns` tells you what comes back.\n\nThink of a list of prices. `T` is one price and `T[]` means a list of those prices. `U` is the kind of value you make, like a price label in `map` or a total in `reduce`.',
    );
  }
  if (
    (optional || fallback || ternary || or) &&
    !(syntax && (key === 'optional' || key === 'nullish') && !or && !ternary)
  ) {
    const history = /\b(new|recent|introduced|year|es20\d\d)\b/.test(q);
    if (!history && !or && !ternary && optional !== fallback)
      return explainMethod(optional ? 'optional' : 'nullish');
    const lines = [];
    if (history)
      lines.push(
        'JavaScript added `?.` and `??` in ES2020. The single `?` in a choice goes back to the first JavaScript standard in 1997.',
      );
    if (ternary)
      lines.push(
        '`test ? a : b` picks one of two options. JavaScript runs only the selected branch. A menu button can use `isOpen ? "Close" : "Open"` to show the action you can take next.',
      );
    if (optional || (history && ternary && fallback))
      lines.push(
        '`profile?.name` reads the name if the profile exists. If the profile is `null` or `undefined`, you get `undefined` and the page can keep running.',
      );
    if (fallback)
      lines.push('`??` supplies a default only for `null` or `undefined`. It keeps `0`, `false` and `""`.');
    if (or)
      lines.push(
        '`||` uses the second value whenever the first would fail an `if` test. That includes zero. If someone picked zero preview lines, `0 || 3` shows three lines. `0 ?? 3` keeps the preview hidden.',
      );
    if (optional && fallback) lines.push(code('const user = { lines: 0 }\nuser?.lines ?? 3  // 0'));
    return reply(lines.join('\n\n'), fallback || or ? 'nullish' : optional ? 'optional' : 'ternary');
  }
  if (/\b(truthy|falsy|falsey|filter\s*\(\s*boolean)\b/.test(q)) {
    return reply(
      'A truthy value passes an `if` test. A falsy one fails it. Common falsy values are `false`, `0`, `0n`, `""`, `null`, `undefined` and `NaN`.\n\n`filter(Boolean)` removes all of them. If a price of zero means “Free”, this would hide the free items too. A string of spaces, an empty array and an empty object all pass.',
      'filter',
    );
  }
  if (
    /\b(acc(?:umulator)?|initial ?value|starting (?:total|value)|seed)\b/.test(q) ||
    (key === 'reduce' && /\b(?:0|zero|start|initial)\b/.test(q))
  ) {
    return reply(
      'The accumulator is the running result so far. The initial value tells `reduce` where to start. A cart starts at zero so an empty cart still shows a total.\n\n' +
        code('[3, 4].reduce((sum, price) => sum + price, 0)\n// Start at 0, then 3, then 7') +
        '\n\nWithout a starting value, the first item starts the total. An empty list then throws a `TypeError`.',
      'reduce',
    );
  }
  if (
    (key === 'arrow' || key === 'map' || key === 'filter' || key === 'reduce' || callback) &&
    /\b(need|missing|forgot|undefined|where|have to)\b/.test(q) &&
    /\b(return|undefined)\b/.test(q)
  ) {
    return reply(
      'The inner `return` hands one value to the array method. The outer `return` gives the whole result back to your page.\n\n' +
        code(
          'function labels(prices) {\n  return prices.map(price => {\n    return "$" + price\n  })\n}\nlabels([2, 4]) // ["$2", "$4"]',
        ) +
        '\n\nSkip the inner `return` here and both labels become `undefined`. A short arrow like `price => "$" + price` returns its value automatically.',
    );
  }
  if (
    /\b(implicit return|braces|curly brackets?|explicit return|arrow (?:functions?|syntax))\b|=>/.test(q) &&
    !syntax &&
    !why
  ) {
    return reply(
      'A short arrow returns its value automatically. Add braces and JavaScript expects a set of steps. You need to say which value to return.\n\n' +
        code(
          'const label = n => "$" + n\nconst same = n => { return "$" + n }\nlabel(5) // "$5"\nsame(5)  // "$5"',
        ) +
        '\n\nTo return an object in the short form, wrap it in parentheses, like `n => ({ price: n })`.',
      'arrow',
    );
  }
  if (
    (key === 'sort' || key === 'toSorted') &&
    /\b(strings?|numeric|numbers?|before|after|ascending|descending|compare|comparator|negative|positive|10)\b/.test(
      q,
    )
  ) {
    return reply(
      'Without a rule, JavaScript sorts numbers as text. “10” comes before “2” because “1” comes before “2”.\n\nFor prices, use `a - b`. A negative result puts `a` first, a positive result puts `b` first, and zero keeps their order.\n\n' +
        code(
          'const prices = [10, 2]\nprices.toSorted((a, b) => a - b) // [2, 10]\nprices.toSorted((a, b) => b - a) // [10, 2]',
        ) +
        '\n\n`toSorted` leaves your original list ready for a reset button. `sort` changes the list itself.',
    );
  }
  if (/\b(?:promises?|promise\.all)\b/.test(q) && !keys.length)
    return reply(
      'A promise stands for a result you’ll get later, like a profile photo that’s still loading. It can succeed with a value or fail with an error. In an `async` function, `await` waits for that value and throws the error if it fails.',
      'async',
    );
  if (pair('map', 'Map'))
    return reply(
      '`map()` turns a list into a new list. Use it to make one label per product.\n\n`new Map()` stores values under keys. For a cart, `counts.set("hat", 2)` saves the quantity and `counts.get("hat")` reads it.',
      'Map',
    );
  if (pair('slice', 'splice'))
    return reply(
      '`slice` copies part of a list. Use it to preview a few tabs.\n\n`splice` edits the list and returns the items it removed. Use it to close a tab.\n\n' +
        code(
          'const tabs = ["Home", "Help", "Cart"]\ntabs.slice(0, 2)   // ["Home", "Help"]\ntabs.splice(1, 1)  // ["Help"]\n// tabs is now ["Home", "Cart"]',
        ),
      'splice',
    );
  if (pair('filter', 'map') && /\b(index|indices|first|after|before|order)\b/.test(q)) {
    return reply(
      'After `filter`, the remaining items form a new list. Its first position is zero. Number a menu after removing blank rows so there are no gaps.\n\n' +
        code(
          'const rows = ["Home", "", "Help"]\nrows.filter(row => row !== "")\n  .map((row, i) => i + 1) // [1, 2]',
        ) +
        '\n\nIf you need the old positions, save each position with its item before you filter.',
      'map',
    );
  }
  if (keys.length >= 2 && keys.every((k) => ['map', 'filter', 'reduce'].includes(k))) {
    const differences = {
      map: ['`map` makes one label per price.', 'prices.map(p => "$" + p) // ["$2", "$5", "$8"]'],
      filter: ['`filter` keeps the prices that fit a budget.', 'prices.filter(p => p <= 5) // [2, 5]'],
      reduce: ['`reduce` adds the prices into one total.', 'prices.reduce((sum, p) => sum + p, 0) // 15'],
    };
    return reply(
      keys.map((k) => differences[k][0]).join('\n\n') +
        '\n\n' +
        code('const prices = [2, 5, 8]\n' + keys.map((k) => differences[k][1]).join('\n')),
    );
  }
  if (pair('map', 'forEach'))
    return reply(
      'Use `map` to make a new list, like one label per button. Use `forEach` to do something to each button, like turning it off while a form saves. `forEach` ignores what your function returns and gives back `undefined`.',
      'map',
    );
  if (pair('map', 'async') || (has('Promise.all') && has('map')))
    return reply(
      'An `async` function gives you a promise for a value you’ll get later. So `map` gives you a list of promises.\n\n`await Promise.all(ids.map(loadPhoto))` waits for the photos and keeps them in the order you requested. If one fails, the group fails.',
      'Promise.all',
    );
  if (pair('Set', 'Map'))
    return reply(
      'A `Set` remembers which products you selected. Each ID appears once.\n\nA `Map` remembers something about each product, like how many you want to buy.',
      'Map',
    );
  if (/\brest\b/.test(q) && (has('spread') || /\b(?:parameter|operator|syntax)\b/.test(q))) {
    return reply(
      'Three dots can do two jobs. In a function’s input list, rest gathers values into one array. When you call a function, spread unpacks an array into separate values.\n\n' +
        code('const countTabs = (...tabs) => tabs.length\ncountTabs(...["Home", "Help"]) // 2'),
      'spread',
    );
  }
  if (
    /\b(?:mutat\w*|in[ -]place|immutable|change[sd]? (?:the |my )?(?:original|input)|modify (?:the )?(?:original|input))\b/.test(
      q,
    )
  ) {
    const edits = ['sort', 'reverse', 'splice', 'push', 'pop', 'shift', 'unshift'];
    const items = Object.keys(arrayTopics).concat(Object.keys(coreTopics));
    const target = keys.length ? keys : /\b(it|this|that)\b/.test(q) ? [key] : [];
    if (target.length && target.every((k) => items.includes(k))) {
      return reply(
        target
          .map(
            (k) =>
              '`' +
              topics[k].label +
              '` ' +
              (edits.includes(k) ? 'edits the array itself.' : 'leaves the original array alone.'),
          )
          .join(' ') +
          '\n\nA copy like `[...items]` still points to the same objects. Editing a product inside the copy can also change the original product.',
      );
    }
    if (!target.length)
      return reply(
        'These methods change the array itself.\n\n`sort`, `reverse`, `splice`, `push`, `pop`, `shift` and `unshift`\n\nTo keep an undo option, make a copy with `[...items]` before editing. You can also use `toSorted`, `toReversed` or `toSpliced`.',
        'spread',
      );
  }
  if (empty && (keys.length || prior || current)) {
    const results = {
      map: '[]',
      filter: '[]',
      flatMap: '[]',
      slice: '[]',
      sort: '[]',
      toSorted: '[]',
      reverse: '[]',
      toReversed: '[]',
      find: 'undefined',
      findIndex: '-1',
      indexOf: '-1',
      at: 'undefined',
      some: 'false',
      every: 'true',
      includes: 'false',
      forEach: 'undefined',
      join: '""',
      pop: 'undefined',
      shift: 'undefined',
    };
    if (key === 'reduce')
      return reply(
        'An empty cart still needs a total. `[].reduce((sum, price) => sum + price, 0)` gives back the starting value, `0`. Without it, an empty array throws a `TypeError`.',
      );
    if (key === 'Promise.all')
      return reply('`await Promise.all([])` gives an empty array. There are no results to wait for.');
    if (key === 'with')
      return reply('An empty list has no item to replace. `[].with(0, "Home")` throws a `RangeError`.');
    if (Object.hasOwn(results, key))
      return reply(
        'On an empty array, `' +
          topics[key].label +
          '` returns `' +
          results[key] +
          '`.' +
          (key === 'every'
            ? ' No item failed the test.'
            : key === 'some'
              ? ' No item passed the test.'
              : topics[key].params.some((s) => s.includes('function('))
                ? ' There are no items for your function to process.'
                : ''),
      );
  }
  if (
    /\b(?:indices|index(?:es)?|zero[ -]based|array\.length)\b/.test(q) &&
    !syntax &&
    !['splice', 'slice', 'with', 'at', 'indexOf', 'findIndex'].includes(key)
  ) {
    return reply(
      'The index is an item’s position. JavaScript counts from zero. In `["Home", "Cart", "Help"]`, Cart has index 1. The last index is `length - 1`.\n\n' +
        (key === 'reduce'
          ? 'In `reduce((total, item, index) => …, start)`, the index comes third.'
          : 'In `map((item, index) => …)` and `filter((item, index) => …)`, it comes second.'),
    );
  }
  if ((callback || (!keys.length && simple && /callback/i.test(previous))) && !syntax && !example) {
    if (q.includes('predicate'))
      return reply(
        'A predicate is a function that asks a yes or no question. `price => price <= 10` asks “Is this within my budget?” Give that test to `filter` to keep affordable items.',
        'filter',
      );
    const start = 'A callback is a function you give to another function to run.';
    if (t.callback) return reply(start + '\n\n' + t.callback + '\n\n' + code(t.uiExample || t.syntax));
    return reply(
      start +
        '\n\nIn `[3, 4].map(n => "$" + n)`, the arrow is the callback. It makes one price label at a time. You get `["$3", "$4"]`.',
      'map',
    );
  }
  const compare = (list) =>
    list
      .map((k) => '`' + topics[k].label + '`\n' + topics[k].summary + ' ' + topics[k].useCase)
      .join('\n\n');
  if (
    keys.length === 1 &&
    prior &&
    prior !== key &&
    /\b(vs|versus|instead of (?:this|that|it)|differ\w* (?:from|than) (?:this|that|it))\b/.test(q)
  )
    return reply(compare([prior, key]));
  if (comparison && keys.length === 2) return reply(compare(keys));
  const follow =
    why ||
    example ||
    syntax ||
    simple ||
    /\bwhat (?:does it|does that|do i) return|what about (?:that|this)|what is (?:that|this)\b/.test(q);
  if (!keys.length && !optional && !fallback && (!follow || (!prior && !current))) return null;
  if (
    !keys.length &&
    !optional &&
    !fallback &&
    /\b(?:example|syntax|demo) (?:of|for) (?!this\b|that\b|it\b)/.test(q)
  )
    return null;
  if (simple) {
    const simpler = {
      map: 'Make one new thing for each item. A list of prices becomes a list of price labels.',
      filter: 'Ask yes or no about each item. Keep the ones that get a yes.',
      reduce: 'Keep one result as you go. For a cart, start at 0 and add each price to the total.',
      splice: 'Edit a list at a position. You get back the items you removed.',
      slice: 'Copy part of a list. The original stays the same.',
    };
    return reply(simpler[key] || t.summary);
  }
  if (
    syntax &&
    (!why ||
      !/\b(?:web|website|interface|ui|ux|app|screen|example)\b/.test(q) ||
      /\b(?:syntax|jsdoc|signature|params?|parameters?|arguments?)\b/.test(q))
  ) {
    const lines = [
      '/**',
      ...t.params.map((p) => ' * @param ' + p),
      ' * @returns ' + t.returns,
      ' */',
      t.syntax,
    ];
    return reply(t.summary + '\n\n' + code(lines.join('\n')));
  }
  if (keys.length > 1 || (q.length > 82 && !example && !why)) return null;
  if (/\b(?:pitfalls?|gotchas?|common mistake|watch out)\b/.test(q)) return reply(t.pitfall);
  if (
    !why &&
    !example &&
    /\b(?:how|why|can|would|could|should)\b/.test(q) &&
    !/\b(?:work|works|use|does|do|is|choose|when)\b/.test(q)
  )
    return null;
  return explainMethod(key);
}
