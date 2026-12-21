// Original practice prompts. Each round can run on its own.
const interviewBank = [
  {
    id: 'search',
    title: 'Build a search box',
    scenario:
      'People type a few letters to find a page. Make the suggestions useful, then let someone choose one without a mouse.',
    clarify: [
      'Should spaces, capital letters or a blank query change the matches?',
      'How should we rank ties and handle suggestions people cannot select?',
    ],
    parts: [
      {
        title: 'Match the query',
        minutes: 10,
        prompt:
          'Return a new list of labels that contain the query anywhere. Ignore case and outer spaces on both sides when comparing. Keep the original labels, spaces, repeats and order. Return [] for a blank query.',
        params: ['labels', 'query'],
        starter: '// Clean the query once. Keep the original labels for display.',
        hint: 'Use trim and toLowerCase for comparison. Test each label with includes inside filter.',
        keys: ['trim', 'toLowerCase', 'filter', 'String.includes'],
        solution: `const clean = text => text.trim().toLowerCase();
const term = clean(query);
if (!term) return [];
return labels.filter(label => clean(label).includes(term));`,
        why: 'Compare cleaned text, then show the original label. The blank check matters because every string contains the empty string.',
        cases: [
          [
            [['Map', 'Roadmap', 'Mail'], ' MAP '],
            ['Map', 'Roadmap'],
          ],
          [
            [['  Blue ', 'BLUE', 'blue', 'blue'], 'blu'],
            ['  Blue ', 'BLUE', 'blue', 'blue'],
          ],
          [[['A', 'B'], '   '], []],
          [[['New York', 'New  York', 'York'], 'New York'], ['New York']],
          [[['Docs', 'Home'], 'chat'], []],
          [[[], 'news'], []],
          [[['C++', 'CSS'], 'c+'], ['C++']],
        ],
      },
      {
        title: 'Show the strongest matches first',
        minutes: 15,
        prompt:
          'Return up to limit matching labels, with matches at the start ahead of matches farther in. Ignore case and outer spaces when comparing, and return [] for a blank query. Keep the original text, repeats and order within each group. The limit is a whole number of 0 or more.',
        params: ['labels', 'query', 'limit'],
        starter: '// Separate labels that start with the query from other matches.',
        hint: 'Keep two lists. Test startsWith before includes so one label cannot enter both lists. Apply the limit after combining them.',
        keys: ['trim', 'toLowerCase', 'startsWith', 'String.includes', 'concat', 'slice'],
        solution: `const term = query.trim().toLowerCase();
if (!term || limit === 0) return [];
const starts = [];
const contains = [];
for (const label of labels) {
  const text = label.trim().toLowerCase();
  if (text.startsWith(term)) starts.push(label);
  else if (text.includes(term)) contains.push(label);
}
return starts.concat(contains).slice(0, limit);`,
        why: 'A stronger match can appear last in the input. Keep both groups in their original order, then cut the combined list to size.',
        cases: [
          [
            [['Roadmap', 'Maps', 'Maple', 'Site map'], 'map', 3],
            ['Maps', 'Maple', 'Roadmap'],
          ],
          [[['A cat', 'Bobcat', '  Cat '], ' CAT ', 1], ['  Cat ']],
          [
            [['Zebra', 'Zen', 'Zebra', 'zero'], 'z', 6],
            ['Zebra', 'Zen', 'Zebra', 'zero'],
          ],
          [[['Apps', 'News', 'Apple'], 'app', 0], []],
          [[['Docs'], '  ', 1], []],
          [[['One', 'Two'], 'x', 2], []],
          [[[], 'x', 3], []],
          [
            [['Site map', 'Roadmap'], 'map', 2],
            ['Site map', 'Roadmap'],
          ],
        ],
      },
      {
        title: 'Move the highlight with arrow keys',
        minutes: 15,
        prompt:
          'Return the next highlighted position in rows, counting from 0. ArrowDown moves forward and ArrowUp moves back, wrapping at either end and skipping rows with disabled set to true. The current position is selectable or -1 for none, where Down starts at the first choice and Up at the last. Keep current for other keys and return -1 if nothing is selectable.',
        params: ['rows', 'current', 'key'],
        starter: '// Choose a direction and check at most one full lap.',
        hint: 'For no highlight, start just outside the list. Add the list length before taking the remainder so a backward step stays in range.',
        keys: ['loop', 'ternary', 'remainder', '==='],
        solution: `if (key !== "ArrowDown" && key !== "ArrowUp") return current;
const step = key === "ArrowDown" ? 1 : -1;
const size = rows.length;
let position = current === -1 && step === -1 ? size : current;
for (let tried = 0; tried < size; tried++) {
  position = (position + step + size) % size;
  if (rows[position].disabled !== true) return position;
}
return -1;`,
        why: 'The position refers to the row on screen, including skipped rows. A one-lap limit keeps the loop from running forever when every choice is disabled.',
        cases: [
          [[[{}, { disabled: true }, {}], 0, 'ArrowDown'], 2],
          [[[{}, {}, { disabled: true }], 0, 'ArrowUp'], 1],
          [[[{}, {}, {}], 2, 'ArrowDown'], 0],
          [[[{ disabled: true }, { disabled: false }, {}], -1, 'ArrowDown'], 1],
          [[[{}, {}, { disabled: true }], -1, 'ArrowUp'], 1],
          [[[{ disabled: true }, { disabled: true }], -1, 'ArrowUp'], -1],
          [[[{}, { disabled: true }], 0, 'ArrowDown'], 0],
          [[[], -1, 'ArrowDown'], -1],
          [[[{}, {}], 1, 'Enter'], 1],
          [[[{}, {}, {}], -1, 'ArrowUp'], 2],
        ],
      },
    ],
    followups: [
      [
        'How would you wait for a pause in typing before searching?',
        `// Cancel the previous timer on every edit.
let timer;
input.addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(() => search(input.value), 200);
});`,
      ],
      [
        'What if results for an older query arrive last?',
        `// Give each edit a number. Only the latest edit may update the screen.
let latest = 0;
async function onEdit(query) {
  const id = ++latest;
  if (!query.trim()) return render([]);
  try {
    const rows = await lookup(query);
    if (id === latest) render(rows);
  } catch (error) {
    if (id === latest) showError(error);
  }
}`,
      ],
      [
        'How can a screen reader track the highlighted option while the user keeps typing?',
        `// Keep focus on the labeled input. Give each option a unique ID and role="option".
input.setAttribute("role", "combobox");
list.id = "suggestions";
list.setAttribute("role", "listbox");
input.setAttribute("aria-controls", list.id);
input.setAttribute("aria-expanded", String(!list.hidden));
if (!list.hidden && activeOption) {
  input.setAttribute("aria-activedescendant", activeOption.id);
} else {
  input.removeAttribute("aria-activedescendant");
}`,
      ],
    ],
  },
  {
    id: 'tree',
    title: 'Build a nested menu',
    scenario:
      'A design system has sections, groups and pages. Each row has a unique string id, a label and optional children. The menu can be several levels deep.',
    clarify: [
      'Do we search inside closed sections when building a page path?',
      'When a section closes, should it remember which groups inside it were open?',
    ],
    parts: [
      {
        title: 'List the rows on screen',
        minutes: 10,
        prompt:
          'Return a new array of visible IDs in reading order. Show every top-level row in menu. Right after each row, show its children only if its ID is in expanded. Apply that rule at every level.',
        params: ['menu', 'expanded'],
        starter: '// Visit each row before deciding whether to visit its children.',
        hint: 'Make a Set of open IDs. Write a helper that walks a list of rows and calls itself for each open group.',
        keys: ['recursion', 'Set', 'forOf', 'push', 'nullish'],
        solution: `const open = new Set(expanded);
const visible = [];
function visit(rows) {
  for (const row of rows) {
    visible.push(row.id);
    if (open.has(row.id)) visit(row.children ?? []);
  }
}
visit(menu);
return visible;`,
        why: 'Finish each open group before you move to its next neighbor. A closed parent hides every row inside it, even an open group.',
        cases: [
          [
            [
              [
                { id: 'ui', label: 'UI', children: [{ id: 'btn', label: 'Button' }] },
                { id: 'api', label: 'API' },
              ],
              ['ui'],
            ],
            ['ui', 'btn', 'api'],
          ],
          [[[{ id: 'ui', label: 'UI', children: [{ id: 'btn', label: 'Button' }] }], []], ['ui']],
          [
            [
              [
                {
                  id: 'a',
                  label: 'A',
                  children: [{ id: 'b', label: 'B', children: [{ id: 'c', label: 'C' }] }],
                },
              ],
              ['b'],
            ],
            ['a'],
          ],
          [
            [
              [
                {
                  id: 'a',
                  label: 'A',
                  children: [{ id: 'b', label: 'B', children: [{ id: 'c', label: 'C' }] }],
                },
              ],
              ['a', 'b'],
            ],
            ['a', 'b', 'c'],
          ],
          [
            [
              [
                { id: 'a', label: 'A', children: [] },
                { id: 'b', label: 'B' },
              ],
              ['a', 'b', 'x'],
            ],
            ['a', 'b'],
          ],
          [[[], ['a']], []],
        ],
      },
      {
        title: 'Show the path to a page',
        minutes: 15,
        prompt:
          'Return a new array of labels from the top of menu down to targetId, including the target. Search inside closed sections too. Different rows can share a label, so match by ID. Return [] if the page is missing.',
        params: ['menu', 'targetId'],
        starter: '// Keep only the labels on the path that reaches the target.',
        hint: 'Add a label when you enter a row. If neither the row nor its children match, take that label off before trying the next row.',
        keys: ['recursion', 'forOf', 'push', 'pop', 'nullish'],
        solution: `const path = [];
function visit(rows) {
  for (const row of rows) {
    path.push(row.label);
    if (row.id === targetId || visit(row.children ?? [])) return true;
    path.pop();
  }
  return false;
}
visit(menu);
return path;`,
        why: 'Removing a label after a miss keeps earlier branches out of the path. Once the right ID appears, stop before removing its parents.',
        cases: [
          [
            [
              [
                {
                  id: 'ui',
                  label: 'UI',
                  children: [{ id: 'form', label: 'Forms', children: [{ id: 'btn', label: 'Button' }] }],
                },
              ],
              'btn',
            ],
            ['UI', 'Forms', 'Button'],
          ],
          [
            [
              [
                { id: 'a', label: 'Old', children: [{ id: 'x', label: 'Help' }] },
                { id: 'b', label: 'New', children: [{ id: 'y', label: 'Help' }] },
              ],
              'y',
            ],
            ['New', 'Help'],
          ],
          [[[{ id: 'a', label: 'Home', children: [{ id: 'b', label: 'Code' }] }], 'a'], ['Home']],
          [[[{ id: 'a', label: 'Home', children: [{ id: 'b', label: 'Code' }] }], 'missing'], []],
          [[[], 'a'], []],
        ],
      },
      {
        title: 'Open, close or move focus',
        minutes: 15,
        prompt:
          'Return the next menu state as {active, expanded}, where active is a visible ID and expanded lists open IDs. ArrowRight opens a closed group by adding its ID at the end, or moves focus to the first child of an open group. ArrowLeft closes an open group by removing just its ID, or moves focus to the parent if there is one. Keep focus when opening or closing and leave the state alone if no action fits.',
        params: ['menu', 'active', 'expanded', 'key'],
        starter: '// Find the active row and its parent before handling the key.',
        hint: 'Pass the parent ID into the helper that finds active. Only rows with children can open. Keep any open groups inside a group you close.',
        keys: ['recursion', 'includes', 'spread', 'filter', 'nullish'],
        solution: `function move(rows, parent) {
  for (const row of rows) {
    const children = row.children ?? [];
    if (row.id !== active) {
      const found = move(children, row.id);
      if (found) return found;
      continue;
    }
    const open = expanded.includes(active);
    if (key === "ArrowRight" && children.length) {
      if (open) return {active: children[0].id, expanded};
      return {active, expanded: [...expanded, active]};
    }
    if (key === "ArrowLeft") {
      if (open && children.length) {
        return {active, expanded: expanded.filter(id => id !== active)};
      }
      return {active: parent ?? active, expanded};
    }
    return {active, expanded};
  }
}
return move(menu, null) ?? {active, expanded};`,
        why: 'Focus and open groups are two separate choices. The first Right opens a group. The next Right enters it. Closing a group keeps the settings inside it.',
        cases: [
          [
            [
              [{ id: 'ui', label: 'UI', children: [{ id: 'btn', label: 'Button' }] }],
              'ui',
              [],
              'ArrowRight',
            ],
            { active: 'ui', expanded: ['ui'] },
          ],
          [
            [
              [
                {
                  id: 'ui',
                  label: 'UI',
                  children: [
                    { id: 'btn', label: 'Button' },
                    { id: 'tab', label: 'Tab' },
                  ],
                },
              ],
              'ui',
              ['ui'],
              'ArrowRight',
            ],
            { active: 'btn', expanded: ['ui'] },
          ],
          [
            [
              [
                {
                  id: 'a',
                  label: 'A',
                  children: [{ id: 'b', label: 'B', children: [{ id: 'c', label: 'C' }] }],
                },
              ],
              'c',
              ['a', 'b'],
              'ArrowLeft',
            ],
            { active: 'b', expanded: ['a', 'b'] },
          ],
          [
            [
              [
                {
                  id: 'a',
                  label: 'A',
                  children: [{ id: 'b', label: 'B', children: [{ id: 'c', label: 'C' }] }],
                },
              ],
              'a',
              ['a', 'b'],
              'ArrowLeft',
            ],
            { active: 'a', expanded: ['b'] },
          ],
          [
            [
              [
                {
                  id: 'a',
                  label: 'A',
                  children: [{ id: 'b', label: 'B', children: [{ id: 'c', label: 'C' }] }],
                },
              ],
              'b',
              ['a'],
              'ArrowRight',
            ],
            { active: 'b', expanded: ['a', 'b'] },
          ],
          [[[{ id: 'a', label: 'A', children: [] }], 'a', [], 'ArrowRight'], { active: 'a', expanded: [] }],
          [[[{ id: 'a', label: 'A' }], 'a', [], 'ArrowLeft'], { active: 'a', expanded: [] }],
          [[[{ id: 'a', label: 'A' }], 'a', [], 'Enter'], { active: 'a', expanded: [] }],
          [
            [
              [
                {
                  id: 'a',
                  label: 'A',
                  children: [{ id: 'b', label: 'B', children: [{ id: 'c', label: 'C' }] }],
                },
              ],
              'b',
              ['a'],
              'ArrowLeft',
            ],
            { active: 'a', expanded: ['a'] },
          ],
          [
            [
              [
                {
                  id: 'a',
                  label: 'A',
                  children: [{ id: 'b', label: 'B', children: [{ id: 'c', label: 'C' }] }],
                },
              ],
              'a',
              ['a'],
              'Enter',
            ],
            { active: 'a', expanded: ['a'] },
          ],
        ],
      },
    ],
    followups: [
      [
        'How would you make a section toggle usable by keyboard and screen reader?',
        `// A labeled native button already handles Enter and Space. The panel needs a unique ID.
button.type = "button";
button.setAttribute("aria-controls", panel.id);
function show(open) {
  button.setAttribute("aria-expanded", String(open));
  panel.hidden = !open;
}
show(false);
button.addEventListener("click", () => show(panel.hidden));`,
      ],
      [
        'What if focus is inside a section when it closes?',
        `// Move focus back to the section button before hiding the focused link.
if (panel.contains(document.activeElement)) button.focus();
button.setAttribute("aria-expanded", "false");
panel.hidden = true;`,
      ],
      [
        'How can one listener handle clicks on icons inside many menu buttons?',
        `// Find the nearest button inside the menu. New buttons work with this listener too.
menu.addEventListener("click", event => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button[data-id]");
  if (button && menu.contains(button)) toggle(button.dataset.id);
});`,
      ],
    ],
  },
  {
    id: 'cards',
    title: 'Turn AI results into safe cards',
    scenario:
      'An AI service suggests notes and links. Some rows are missing fields or repeat an earlier suggestion. Your screen should show useful text and only link to pages the app knows.',
    clarify: [
      'Which fields and card types can we trust enough to display?',
      'If an invalid card comes first, can a later card with the same ID still appear?',
    ],
    parts: [
      {
        title: 'Read usable titles',
        minutes: 10,
        prompt:
          'Return a new list of titles from payload.results in order. Return [] if results is missing or is not an array, even if payload is null. Keep only rows whose title is a string with at least one non-space character. Trim the ends, keep repeats and treat markup as plain text.',
        params: ['payload'],
        starter: '// Check the list before reading any titles.',
        hint: 'Use ?. to read results and Array.isArray to check it. Test each title with typeof before calling trim.',
        keys: ['optional', 'Array.isArray', 'typeof', 'trim', 'push'],
        solution: `const rows = payload?.results;
if (!Array.isArray(rows)) return [];
const titles = [];
for (const row of rows) {
  if (typeof row?.title !== "string") continue;
  const title = row.title.trim();
  if (title) titles.push(title);
}
return titles;`,
        why: 'One broken row should never hide the rest of the list. Check the type before trimming so numbers and missing titles cannot stop the loop.',
        cases: [
          [[{ results: [{ title: '  Maps ' }, { title: '  ' }, { title: 'News' }] }], ['Maps', 'News']],
          [[{ results: [null, 5, { title: false }, { title: 8 }, { title: '0' }, {}] }], ['0']],
          [
            [{ results: [{ title: '<b>Sky</b>' }, { title: 'Sky' }, { title: 'Sky' }] }],
            ['<b>Sky</b>', 'Sky', 'Sky'],
          ],
          [[null], []],
          [[{}], []],
          [[{ results: 'News' }], []],
          [[{ results: [] }], []],
        ],
      },
      {
        title: 'Keep one valid card per ID',
        minutes: 15,
        prompt:
          'Return a new list of cards from the rows array, keeping only id, type and title. Accept only the exact types “note” and “link”, with nonblank strings for id and title. Trim id and title, then keep the first valid card for each ID in order. IDs are case sensitive and invalid rows never claim an ID.',
        params: ['rows'],
        starter: '// Check the fields before marking an ID as used.',
        hint: 'Skip other types. Clean string IDs and titles. Use a Set to track only the IDs of cards you keep. Build each card from the three allowed fields.',
        keys: ['typeof', 'trim', 'includes', 'Set', 'forOf'],
        solution: `const cards = [];
const seen = new Set();
for (const row of rows) {
  if (!["note", "link"].includes(row?.type)) continue;
  if (typeof row.id !== "string" || typeof row.title !== "string") continue;
  const id = row.id.trim();
  const title = row.title.trim();
  if (!id || !title || seen.has(id)) continue;
  seen.add(id);
  cards.push({id, type: row.type, title});
}
return cards;`,
        why: 'Check the row before saving its ID. Otherwise a broken first result can block a useful one. Picking fields by name keeps extra data off the card.',
        cases: [
          [
            [
              [
                { id: ' a ', type: 'note', title: ' Maps ', style: 'red' },
                { id: 'a', type: 'link', title: 'More' },
              ],
            ],
            [{ id: 'a', type: 'note', title: 'Maps' }],
          ],
          [
            [
              [
                { id: '1', type: 'ad', title: 'Try' },
                { id: '1', type: 'link', title: 'Start', url: 'ignore' },
              ],
            ],
            [{ id: '1', type: 'link', title: 'Start' }],
          ],
          [
            [
              [
                { id: 'x', type: 'note', title: ' ' },
                { id: 'x', type: 'note', title: 'Help' },
              ],
            ],
            [{ id: 'x', type: 'note', title: 'Help' }],
          ],
          [
            [
              [
                { id: 'a', type: 'link', title: 'Info' },
                { id: 'A', type: 'note', title: 'Info' },
              ],
            ],
            [
              { id: 'a', type: 'link', title: 'Info' },
              { id: 'A', type: 'note', title: 'Info' },
            ],
          ],
          [
            [
              [
                null,
                { id: ' ', type: 'note', title: 'X' },
                { id: 7, type: 'link', title: 'Y' },
                { id: 'b', type: 'NOTE', title: 'Z' },
              ],
            ],
            [],
          ],
          [[[]], []],
          [
            [
              [
                { id: 'c', type: 'note', title: 5 },
                { id: 'd', type: 'note' },
              ],
            ],
            [],
          ],
        ],
      },
      {
        title: 'Send links only to known pages',
        minutes: 15,
        prompt:
          'Build up to limit cards from raw rows, returning only {id, title, href} in order. Accept only “note” and “link” rows with nonblank string IDs and titles, trim both fields and keep the first valid card per case-sensitive ID. Give notes href null and links the path from routes only if row.route is a string key that routes owns. Skip unknown links, ignore all supplied URLs and return [] for a zero limit.',
        params: ['rows', 'routes', 'limit'],
        starter: '// routes maps trusted page names to paths. Check a link before reserving its ID.',
        hint: 'Use Object.hasOwn to check the exact route name. A bad link should use neither an ID nor a slot. Stop after limit valid cards.',
        keys: ['Object.hasOwn', 'lookup', 'typeof', 'Set', 'forOf'],
        solution: `const seen = new Set();
const cards = [];
for (const row of rows) {
  if (cards.length >= limit) break;
  if (!["note", "link"].includes(row?.type)) continue;
  if (typeof row.id !== "string" || typeof row.title !== "string") continue;
  const id = row.id.trim();
  const title = row.title.trim();
  if (!id || !title || seen.has(id)) continue;
  let href = null;
  if (row.type === "link") {
    if (typeof row.route !== "string" || !Object.hasOwn(routes, row.route)) continue;
    href = routes[row.route];
  }
  seen.add(id);
  cards.push({id, title, href});
}
return cards;`,
        why: 'The app chooses each path. A generated URL never becomes a link. Check the route before counting a card so an unknown destination leaves room for a valid result.',
        cases: [
          [
            [
              [
                { id: '1', type: 'link', title: 'Map', route: 'places', url: '/other' },
                { id: '2', type: 'note', title: ' Nearby ', href: '/other' },
              ],
              { places: '/map' },
              2,
            ],
            [
              { id: '1', title: 'Map', href: '/map' },
              { id: '2', title: 'Nearby', href: null },
            ],
          ],
          [
            [
              [
                { id: 'a', type: 'link', title: 'Lost', route: 'missing' },
                { id: ' a ', type: 'note', title: 'Found' },
              ],
              {},
              1,
            ],
            [{ id: 'a', title: 'Found', href: null }],
          ],
          [
            [
              [
                { id: 'x', type: 'link', title: 'Bad', route: 'toString' },
                { id: 'y', type: 'link', title: 'Missing', url: '/home' },
              ],
              { home: '/home' },
              2,
            ],
            [],
          ],
          [
            [
              [
                { id: 'a', type: 'note', title: 'Hi' },
                { id: 'a', type: 'link', title: 'Hi', route: 'hi' },
                { id: 'b', type: 'note', title: 'Bye' },
                { id: 'c', type: 'note', title: 'Next' },
              ],
              { hi: '/hi' },
              2,
            ],
            [
              { id: 'a', title: 'Hi', href: null },
              { id: 'b', title: 'Bye', href: null },
            ],
          ],
          [[[{ id: 'x', type: 'note', title: 'Hi' }], {}, 0], []],
          [
            [
              [
                null,
                { id: 'a', type: 'link', title: 'A', route: 1 },
                { id: 'b', type: 'widget', title: 'B' },
                { id: 'c', type: 'note', title: 5 },
                { id: 'd', type: 'note', title: ' ' },
              ],
              { 1: '/one' },
              4,
            ],
            [],
          ],
          [[[], {}, 5], []],
        ],
      },
    ],
    followups: [
      [
        'How would you display a title containing HTML without treating it as a web page?',
        `// Use plain text and only the path already checked against the app’s routes.
const node = document.createElement(card.href === null ? "p" : "a");
node.textContent = card.title;
if (card.href !== null) node.href = card.href;
container.append(node);`,
      ],
      [
        'How would you replace all results together and keep the list accessible?',
        `// Build list items offscreen, then replace the children of an existing ul.
const batch = document.createDocumentFragment();
for (const card of cards) {
  const item = document.createElement("li");
  item.append(renderCard(card));
  batch.append(item);
}
list.replaceChildren(batch);`,
      ],
      [
        'How would you announce a new result count without moving keyboard focus?',
        `// Set up an empty status element before the first search.
statusEl.setAttribute("role", "status");
function announce(count) {
  statusEl.textContent = count === 0 ? "No results" :
    count === 1 ? "1 result" : count + " results";
}`,
      ],
    ],
  },
];
