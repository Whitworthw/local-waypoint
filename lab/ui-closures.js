const uiClosureCards = [
  {
    title: 'Count taps',
    level: 'Easy',
    goal: 'A practice button shows how many times you’ve tapped it.',
    prompt:
      'Start at 0. Return a tap() function. Each call adds 1 to the count and returns the new number.',
    memory: 'The tap count, starting at 0',
    hint: 'Write let count = 0 before returning the function. Inside tap(), add 1, then return count.',
    why: 'The outer function runs once per button. The returned function can still reach count on every tap. That’s a closure.',
    factory: 'makeCounter',
    handler: 'tap',
    params: [],
    eventParams: [],
    solution: `let count = 0;
return function tap() {
  count += 1;
  return count;
};`,
    cases: [
      [[[[], [], []]], [1, 2, 3]],
      [[[[]]], [1]],
      [[[[], [], [], []]], [1, 2, 3, 4]],
    ],
  },
  {
    title: 'Toggle a menu',
    level: 'Easy',
    goal: 'The same button opens and closes a menu.',
    prompt:
      'The menu starts open if startOpen is true. Return toggle() so each click flips the state and returns true for open or false for closed.',
    memory: 'Whether the menu is open',
    hint: 'Save startOpen in a variable named open. Inside toggle(), use open = !open to flip it.',
    why: 'Each click reads the state left by the previous click. Each call to makeMenu creates a separate menu.',
    factory: 'makeMenu',
    handler: 'toggle',
    params: ['startOpen'],
    eventParams: [],
    solution: `let open = startOpen;
return function toggle() {
  open = !open;
  return open;
};`,
    cases: [
      [
        [false, [[], [], []]],
        [true, false, true],
      ],
      [
        [true, [[], []]],
        [false, true],
      ],
      [[true, [[]]], [false]],
    ],
  },
  {
    title: 'Update a cart badge',
    level: 'Easy',
    goal: 'Adding a pack of three items should raise the cart badge by three.',
    prompt:
      'The cart already holds start items. Return add(quantity) so it adds that many items and returns the new total.',
    memory: 'The number of items in the cart',
    hint: 'Set total to start once. The inner function gets a fresh quantity each time it runs.',
    why: 'The closure keeps the running total between clicks. The quantity only matters for the current click.',
    factory: 'makeCart',
    handler: 'add',
    params: ['start'],
    eventParams: ['quantity'],
    solution: `let total = start;
return function add(quantity) {
  total += quantity;
  return total;
};`,
    cases: [
      [
        [2, [[3], [1], [2]]],
        [5, 6, 8],
      ],
      [
        [0, [[1], [1]]],
        [1, 2],
      ],
      [
        [8, [[0], [4], [0]]],
        [8, 12, 12],
      ],
    ],
  },
  {
    title: 'Limit the zoom',
    level: 'Medium',
    goal: 'After zooming all the way in, one tap on minus should zoom back out.',
    prompt:
      'Zoom starts at 100%. Return zoom(delta) to add or subtract percentage points. Keep the saved value between 50 and 200 and return it as a number.',
    memory: 'The zoom percentage after applying the limits',
    hint: 'Add delta first. Use Math.max(50, value) for the lower limit and Math.min(200, value) for the upper limit. Save the result.',
    why: 'If the screen shows 200 but the closure remembers 230, the first few minus clicks appear broken. Save exactly what the user sees.',
    factory: 'makeZoom',
    handler: 'zoom',
    params: [],
    eventParams: ['delta'],
    solution: `let percent = 100;
return function zoom(delta) {
  const next = percent + delta;
  percent = Math.min(200, Math.max(50, next));
  return percent;
};`,
    cases: [
      [[[[80], [50], [-10]]], [180, 200, 190]],
      [[[[-60], [5], [-5]]], [50, 55, 50]],
      [[[[25], [0], [-25], [100]]], [125, 125, 100, 200]],
    ],
  },
  {
    title: 'Skip repeat announcements',
    level: 'Medium',
    goal: 'A screen reader should hear a status change just once.',
    prompt:
      'Return announce(message). Return true for the first message and whenever the text changes. Return false for a repeat of the previous message.',
    memory: 'The last message',
    hint: 'Start with null so even an empty string counts as a first message. Compare the text before saving it.',
    why: 'Only the previous message matters. After “Saved” changes to “Saving”, it’s useful to hear “Saved” again.',
    factory: 'makeAnnouncer',
    handler: 'announce',
    params: [],
    eventParams: ['message'],
    solution: `let last = null;
return function announce(message) {
  if (message === last) return false;
  last = message;
  return true;
};`,
    cases: [
      [[[['Saved'], ['Saved'], ['Saving'], ['Saved']]], [true, false, true, true]],
      [[[[''], [''], ['Ready']]], [true, false, true]],
      [[[['On'], ['Off'], ['Off'], ['Off']]], [true, true, false, false]],
    ],
  },
  {
    title: 'Block double submits',
    level: 'Medium',
    goal: 'A quick double click should send one order.',
    prompt:
      "Return handle(event). A 'click' starts a submission and returns true only when idle. A 'done' event makes the button idle again. Return false for every other call, including 'done'.",
    memory: 'Whether a submission is in progress',
    hint: "Start with busy = false. Handle 'done' first. For a click, check busy before switching it on.",
    why: 'The click and completion events arrive at different times. The same closure lets both events read and change one busy flag.',
    factory: 'makeSubmitButton',
    handler: 'handle',
    params: [],
    eventParams: ['event'],
    solution: `let busy = false;
return function handle(event) {
  if (event === "done") busy = false;
  if (event !== "click" || busy) return false;
  busy = true;
  return true;
};`,
    cases: [
      [[[['click'], ['click'], ['done'], ['click']]], [true, false, false, true]],
      [[[['done'], ['click'], ['done']]], [false, true, false]],
      [[[['click'], ['click'], ['click']]], [true, false, false]],
    ],
  },
  {
    title: 'Remember each panel’s tab',
    level: 'Medium',
    goal: 'Switching tabs on the left should leave the right panel alone.',
    prompt:
      'Each panel starts on defaultTab. Return select(panel, tab). A string sets that panel’s tab. A null tab just reads it. Always return the current tab for that panel.',
    memory: 'One selected tab per panel',
    hint: 'Create a Map once. Use tabs.set(panel, tab) when tab is a string. Use tabs.get(panel) ?? defaultTab to read it.',
    why: 'The closure keeps one map alive. Each panel name points to its own tab, so one panel can change without overwriting another.',
    factory: 'makePanels',
    handler: 'select',
    params: ['defaultTab'],
    eventParams: ['panel', 'tab'],
    solution: `const tabs = new Map();
return function select(panel, tab) {
  if (tab !== null) tabs.set(panel, tab);
  return tabs.get(panel) ?? defaultTab;
};`,
    cases: [
      [
        [
          'All',
          [
            ['L', 'New'],
            ['R', null],
            ['L', null],
          ],
        ],
        ['New', 'All', 'New'],
      ],
      [
        [
          'Day',
          [
            ['A', 'Week'],
            ['B', 'Year'],
            ['A', null],
            ['B', null],
          ],
        ],
        ['Week', 'Year', 'Week', 'Year'],
      ],
      [
        [
          'Info',
          [
            ['A', null],
            ['A', 'Edit'],
            ['A', 'Log'],
            ['A', null],
          ],
        ],
        ['Info', 'Edit', 'Log', 'Log'],
      ],
    ],
  },
  {
    title: 'Undo text edits',
    level: 'Hard',
    goal: 'An editor needs to undo several edits, one click at a time.',
    prompt:
      "Start with initialText. Return edit(action, text). 'set' saves a new version, even an empty string. 'undo' goes back one version if possible and ignores text. Return the visible text each time.",
    memory: 'The original text and each edit still in history',
    hint: 'Start an array with initialText. Push each new version. Only pop when the array has more than one item. Read the last item with .at(-1).',
    why: 'Keeping one previous value allows one undo. The closure holds a list so repeated clicks can walk all the way back to the original.',
    factory: 'makeEditor',
    handler: 'edit',
    params: ['initialText'],
    eventParams: ['action', 'text'],
    solution: `const versions = [initialText];
return function edit(action, text) {
  if (action === "set") versions.push(text);
  if (action === "undo" && versions.length > 1) {
    versions.pop();
  }
  return versions.at(-1);
};`,
    cases: [
      [
        ['a', [['set', 'ab'], ['set', 'abc'], ['undo'], ['undo']]],
        ['ab', 'abc', 'ab', 'a'],
      ],
      [
        ['Hi', [['undo'], ['set', ''], ['undo'], ['undo']]],
        ['Hi', '', 'Hi', 'Hi'],
      ],
      [
        ['', [['set', 'x'], ['undo'], ['set', 'y'], ['undo']]],
        ['x', '', 'y', ''],
      ],
    ],
  },
  {
    title: 'Undo and redo colors',
    level: 'Hard',
    goal: 'A color picker lets you compare choices by moving backward and forward.',
    prompt:
      "Return paint(action, color), starting at initialColor. 'pick' adds a color and clears any redo choices. 'undo' steps back and 'redo' steps forward when possible. Return the visible color after each call.",
    memory: 'The color history and your current position',
    hint: "Keep an array and an index. On 'pick', cut off choices after the index with history.length = index + 1 before pushing the new color.",
    why: 'Undo moves the index and leaves later colors available for redo. Picking a new color replaces those later choices.',
    factory: 'makePalette',
    handler: 'paint',
    params: ['initialColor'],
    eventParams: ['action', 'color'],
    solution: `const history = [initialColor];
let index = 0;
return function paint(action, color) {
  if (action === "pick") {
    history.length = index + 1;
    history.push(color);
    index += 1;
  }
  if (action === "undo" && index > 0) index -= 1;
  if (action === "redo" && index < history.length - 1) {
    index += 1;
  }
  return history[index];
};`,
    cases: [
      [
        ['red', [['pick', 'blue'], ['undo'], ['redo']]],
        ['blue', 'red', 'blue'],
      ],
      [
        ['tan', [['pick', 'red'], ['undo'], ['pick', 'pink'], ['redo']]],
        ['red', 'tan', 'pink', 'pink'],
      ],
      [
        ['ink', [['undo'], ['pick', 'sky'], ['pick', 'ice'], ['undo'], ['undo'], ['redo']]],
        ['ink', 'sky', 'ice', 'sky', 'ink', 'sky'],
      ],
    ],
  },
  {
    title: 'Ignore stale search results',
    level: 'Hard',
    goal: 'When you type quickly, a slow reply for “ca” can overwrite results for “cat”.',
    prompt:
      "Return handle(event, id). Each 'start' saves a new search ID, replaces the old one and returns false. A 'done' returns true once for the latest pending ID, then clears it. Ignore other replies and return false.",
    memory: 'The latest search ID still waiting for a reply',
    hint: "Use null for no pending search. On 'done', compare the ID first. A mismatch must leave the current search waiting.",
    why: 'The closure remembers which search the user wants, even when replies arrive out of order. Clearing a matched ID also blocks duplicate replies.',
    factory: 'makeSearch',
    handler: 'handle',
    params: [],
    eventParams: ['event', 'id'],
    solution: `let pending = null;
return function handle(event, id) {
  if (event === "start") {
    pending = id;
    return false;
  }
  if (event !== "done" || pending === null || id !== pending) return false;
  pending = null;
  return true;
};`,
    cases: [
      [
        [
          [
            ['start', 1],
            ['start', 2],
            ['done', 1],
            ['done', 2],
          ],
        ],
        [false, false, false, true],
      ],
      [
        [
          [
            ['start', 7],
            ['start', 8],
            ['done', 8],
            ['done', 7],
          ],
        ],
        [false, false, true, false],
      ],
      [
        [
          [
            ['done', 0],
            ['start', 0],
            ['done', 0],
            ['done', 0],
          ],
        ],
        [false, false, true, false],
      ],
    ],
  },
];
