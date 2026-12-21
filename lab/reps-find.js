// Each card contains the task, a self-contained answer, three sets of inputs and a takeaway.
const findReps = {
  find: [
    [
      'Find the first unread count above 0. Return 0 if all inboxes are clear.',
      (counts) => counts.find((n) => n > 0) ?? 0,
      [[[0, 3, 7]], [[0, 0]], [[]]],
      'find stops at the first count that passes your test.',
    ],
    [
      'Pick the first menu label longer than 4 letters. Return "" if none fit.',
      (labels) => labels.find((s) => s.length > 4) ?? '',
      [[['Home', 'Inbox', 'Settings']], [['Help', 'News']], [['Profile', 'About']]],
      'Test each length. The result is the label itself.',
    ],
    [
      'Show the first ticket price at or below budget. Return null if none fit. Free tickets count.',
      (prices, budget) => prices.find((p) => p <= budget) ?? null,
      [
        [[18, 9, 4], 9],
        [[0, 6], 6],
        [[7, 5], 4],
      ],
      'Use ?? to keep a valid price of zero.',
    ],
    [
      'Find the first tab whose name starts with prefix. Match case and return "None" if missing.',
      (tabs, prefix) => tabs.find((t) => t.startsWith(prefix)) ?? 'None',
      [
        [['Mail', 'Maps', 'Meet'], 'Ma'],
        [['home', 'Help'], 'H'],
        [['Cart'], 'c'],
      ],
      'startsWith checks the beginning of each tab name.',
    ],
    [
      'Return the first enabled button as a whole object. Return null when none are enabled.',
      (buttons) => buttons.find((b) => b.enabled === true) ?? null,
      [
        [
          [
            { id: 1, enabled: false },
            { id: 2, enabled: true },
          ],
        ],
        [[{ id: 3 }]],
        [
          [
            { id: 4, enabled: true },
            { id: 5, enabled: true },
          ],
        ],
      ],
      'A test can read one field while find returns the whole button.',
    ],
    [
      'Show the name of the first user with the given id. Use "Guest" for no match.',
      (users, id) => users.find((u) => u.id === id)?.name ?? 'Guest',
      [
        [
          [
            { id: 4, name: 'Ana' },
            { id: 7, name: 'Sam' },
          ],
          7,
        ],
        [[{ id: 2, name: 'Lee' }], 8],
        [[{ id: 0, name: 'Jo' }], 0],
      ],
      'The ?. lets you read name safely when find misses.',
    ],
    [
      'Search tags for the first match ignoring case. Keep its original spelling. Return null if missing.',
      (tags, query) => tags.find((t) => t.toLowerCase() === query.toLowerCase()) ?? null,
      [
        [['Web', 'UX', 'ux'], 'ux'],
        [['art'], 'ART'],
        [['Maps'], 'map'],
      ],
      'Lowercase both sides for the test while preserving the stored tag.',
    ],
    [
      'Show the first seat number that is free and costs at most max. Return -1 if none fit.',
      (seats, max) => seats.find((s) => s.free && s.price <= max)?.number ?? -1,
      [
        [
          [
            { number: 1, free: false, price: 5 },
            { number: 2, free: true, price: 8 },
          ],
          8,
        ],
        [[{ number: 3, free: true, price: 20 }], 10],
        [[{ number: 0, free: true, price: 0 }], 5],
      ],
      'Both checks must pass on the same seat.',
    ],
    [
      'Find the first nonblank label after position current, counting from 0. Keep its spacing or return null.',
      (labels, current) => labels.find((s, i) => i > current && s.trim() !== '') ?? null,
      [
        [['A', ' ', ' Next ', 'B'], 0],
        [['A', 'B'], 1],
        [['', 'Go', 'Stop'], -1],
      ],
      'The second input to the test is the position. Trim only for the check.',
    ],
    [
      'Find the first frame time more than twice the previous time. Return the time or null if playback was smooth.',
      (times) => times.find((t, i) => i > 0 && t > times[i - 1] * 2) ?? null,
      [[[8, 16, 35, 10]], [[10, 20, 12]], [[20, 5, 11, 30]]],
      'Skip the first frame because it has no previous frame.',
    ],
  ],
  findIndex: [
    [
      'Find the first blank field, counting from 0. Only "" is blank. Return -1 if all are filled.',
      (fields) => fields.findIndex((s) => s === ''),
      [[['Lee', '', 'CA']], [['', '']], [[' ', 'CA']]],
      'findIndex gives the position of the first match. A miss gives -1.',
    ],
    [
      'Return the first position where a balance is negative. Count from 0 or return -1 if none.',
      (balances) => balances.findIndex((n) => n < 0),
      [[[0, 8, -3, -1]], [[-1, 2]], [[]]],
      'A zero balance is fine. Look for a number below zero.',
    ],
    [
      'Which label first exceeds max letters? Return its position from 0, or -1 if all fit.',
      (labels, max) => labels.findIndex((s) => s.length > max),
      [
        [['Go', 'Help', 'Share'], 3],
        [['Menu'], 4],
        [['A', 'B'], 0],
      ],
      'Use > because a label exactly as long as max still fits.',
    ],
    [
      'Find the first selected tab. Return its position from 0 or -1 for no selection.',
      (tabs) => tabs.findIndex((t) => t.selected === true),
      [[[{ selected: false }, { selected: true }]], [[{}, {}]], [[{ selected: true }, { selected: true }]]],
      'A missing selected field will fail the test for true.',
    ],
    [
      'Find the first photo with the given id. Return its position from 0, or -1 if missing.',
      (photos, id) => photos.findIndex((p) => p.id === id),
      [
        [[{ id: 7 }, { id: 5 }], 5],
        [[{ id: '7' }], 7],
        [[{ id: 0 }, { id: 0 }], 0],
      ],
      'Compare the ID inside each photo. The result is its position in the list.',
    ],
    [
      'Return the first line number containing only spaces or no text. Start at 1 and return 0 if none.',
      (lines) => lines.findIndex((s) => s.trim() === '') + 1,
      [[['Name', '  ', 'City']], [['', 'Hi']], [['All', 'Set']]],
      'Adding 1 turns the first position into line 1 and a miss into 0.',
    ],
    [
      'Find the next enabled button after current. Count from 0, skip disabled buttons and return -1 at the end.',
      (buttons, current) => buttons.findIndex((b, i) => i > current && !b.disabled),
      [
        [[{ disabled: false }, { disabled: true }, { disabled: false }], 0],
        [[{ disabled: false }], 0],
        [[{ disabled: false }, { disabled: false }], -1],
      ],
      'The position check prevents focus from jumping back to an earlier button.',
    ],
    [
      'Find the first repeated tag. Return the position of the repeat from 0, or -1 if all differ.',
      (tags) => tags.findIndex((t, i) => tags.indexOf(t) < i),
      [[['Art', 'Web', 'Art', 'Web']], [['A', 'a']], [['X', 'X', 'Y']]],
      'If the first appearance is earlier, this tag has already appeared.',
    ],
    [
      'Prices are sorted low to high. Insert price before the first higher price. Return the insertion position from 0, including the end.',
      (prices, price) => {
        const i = prices.findIndex((p) => p > price);
        return i < 0 ? prices.length : i;
      },
      [
        [[2, 5, 5, 9], 5],
        [[3, 5], 1],
        [[], 8],
      ],
      'If nothing is higher, the new price belongs at the end.',
    ],
    [
      'A progress chart should never drop. Return the first position below the previous value, counting from 0, or -1 if none.',
      (values) => values.findIndex((n, i) => i > 0 && n < values[i - 1]),
      [[[1, 4, 4, 2]], [[7, 3, 1]], [[0, 0, 2]]],
      'Check the previous value only after the first point. Equal values are allowed.',
    ],
  ],
  indexOf: [
    [
      'Find "Pay" in the checkout steps. Return its position from 0, or -1 if missing.',
      (steps) => steps.indexOf('Pay'),
      [[['Bag', 'Pay', 'Done']], [['Pay', 'Pay']], [['Bag']]],
      'indexOf looks for an exact value and stops at its first match.',
    ],
    [
      'Find the clicked ID in ids. Count from 0 or return -1. Keep text and number IDs distinct.',
      (ids, clicked) => ids.indexOf(clicked),
      [
        [[4, 8, 4], 4],
        [['5', 5], 5],
        [['8'], 8],
      ],
      'The number 5 and the string "5" are different IDs.',
    ],
    [
      'Return true if the selected tab is the first tab, otherwise false.',
      (tabs, selected) => tabs.indexOf(selected) === 0,
      [
        [['News', 'Shop'], 'News'],
        [['A', 'B'], 'B'],
        [[], 'A'],
      ],
      'Compare the result to 0 because that means the first tab.',
    ],
    [
      'Show the page number for current, starting at 1. Return 0 if the page is missing.',
      (pages, current) => pages.indexOf(current) + 1,
      [
        [['A', 'B', 'C'], 'C'],
        [['Home'], 'Home'],
        [['A'], 'X'],
      ],
      'The missing value -1 becomes 0 when you add 1.',
    ],
    [
      'Find the first slash in a page path. Return its character position from 0, or -1 if missing.',
      (path) => path.indexOf('/'),
      [['shop/bags/blue'], ['/home'], ['about']],
      'Strings have indexOf too. A leading slash sits at position 0.',
    ],
    [
      'Return true when query appears anywhere in title. Ignore case.',
      (title, query) => title.toLowerCase().indexOf(query.toLowerCase()) >= 0,
      [
        ['Music Player', 'PLAY'],
        ['Inbox', 'in'],
        ['Maps', 'app'],
      ],
      'A match at the start counts, so include position 0.',
    ],
    [
      'Find the next ad slot after current, counting from 0. Look for "ad" and return -1 if none follow.',
      (slots, current) => slots.indexOf('ad', current + 1),
      [
        [['ad', 'post', 'ad'], 0],
        [['ad', 'post'], 0],
        [['ad', 'ad'], -1],
      ],
      'The second input tells indexOf where to start looking.',
    ],
    [
      'Show the part of a URL before the first question mark. Keep the whole URL if it has none.',
      (url) => {
        const i = url.indexOf('?');
        return i < 0 ? url : url.slice(0, i);
      },
      [['/shop?q=red'], ['/home'], ['?page=2']],
      'Check for a miss first. A slice ending at -1 would cut off the last character.',
    ],
    [
      'Return the position of the second click on id, counting from 0. Return -1 if it was clicked fewer than twice.',
      (clicks, id) => {
        const first = clicks.indexOf(id);
        return first < 0 ? -1 : clicks.indexOf(id, first + 1);
      },
      [
        [['A', 'B', 'A', 'A'], 'A'],
        [['B', 'A'], 'A'],
        [['C'], 'Z'],
      ],
      'Start the second search one position past the first match.',
    ],
    [
      'Keep each search term only once in a new list, in the order it first appeared. Match case.',
      (terms) => terms.filter((term, i) => terms.indexOf(term) === i),
      [[['tea', 'jam', 'tea']], [['A', 'a', 'A', 'a']], [[]]],
      'Keep a term only when its current position is also its first position.',
    ],
  ],
  includes: [
    [
      'Return true if "dark" is an available theme.',
      (themes) => themes.includes('dark'),
      [[['light', 'dark']], [['Dark']], [[]]],
      'includes checks for an exact item and gives back true or false.',
    ],
    [
      'Should the bookmark be filled? Return true if articleId is in savedIds. Keep text and number IDs distinct.',
      (savedIds, articleId) => savedIds.includes(articleId),
      [
        [[3, 7], 7],
        [['7'], 7],
        [[0], 0],
      ],
      'Match the ID itself, including its type.',
    ],
    [
      'Return true if the email text contains an @ sign.',
      (email) => email.includes('@'),
      [['jo@example.test'], ['jo'], ['@']],
      'On a string, includes looks for a piece of text. This alone cannot validate an email.',
    ],
    [
      'Enable the coupon button only if code is absent from used. Return a boolean.',
      (used, code) => !used.includes(code),
      [
        [['NEW'], 'NEW'],
        [['NEW'], 'SAVE'],
        [[], 'TRY'],
      ],
      'The ! flips a match to false because a used coupon is unavailable.',
    ],
    [
      'Show edit tools if roles includes either "editor" or "owner". Return true or false.',
      (roles) => roles.includes('editor') || roles.includes('owner'),
      [[['reader', 'owner']], [['editor']], [['reader']]],
      'The || lets either role turn on the tools.',
    ],
    [
      'Return true if the video player supports both "audio" and "captions".',
      (features) => features.includes('audio') && features.includes('captions'),
      [[['captions', 'audio']], [['audio']], [['captions']]],
      'The && requires both features to be present.',
    ],
    [
      'Return true if there is a "stop" marker after position current. Positions start at 0.',
      (markers, current) => markers.includes('stop', current + 1),
      [
        [['stop', 'go', 'stop'], 0],
        [['go', 'stop'], 1],
        [['stop', 'go'], 0],
      ],
      'Starting at current + 1 skips earlier markers and the current one.',
    ],
    [
      'Show a warning if any of the last three sync results is "error". Return true or false.',
      (results) => results.includes('error', -3),
      [[['error', 'ok', 'ok', 'ok']], [['ok', 'error', 'ok', 'ok']], [['error']]],
      'A negative start counts from the end. Shorter lists are searched from the beginning.',
    ],
    [
      'Return a new list of titles containing query. Ignore letter case but preserve the titles and their order.',
      (titles, query) => titles.filter((t) => t.toLowerCase().includes(query.toLowerCase())),
      [
        [['Blue Sky', 'Glue', 'Blue Sea'], 'BLUE'],
        [['Music', 'Map'], 'ap'],
        [['Art'], 'x'],
      ],
      'Compare lowercase text inside filter to keep the original spelling.',
    ],
    [
      'Add tag to the end only if it is missing. Always return a new list without changing existing duplicates.',
      (tags, tag) => (tags.includes(tag) ? [...tags] : [...tags, tag]),
      [
        [['UI', 'Web'], 'UI'],
        [['A', 'A'], 'B'],
        [[], 'X'],
      ],
      'Copy the list even when the tag is already there.',
    ],
  ],
  some: [
    [
      'Return true if any inbox count is above 0.',
      (counts) => counts.some((n) => n > 0),
      [[[0, 0, 3]], [[0, 0]], [[]]],
      'One match is enough. An empty list gives false.',
    ],
    [
      'Turn on the error banner if any field is empty or all spaces. Return true or false.',
      (fields) => fields.some((s) => s.trim() === ''),
      [[['Jo', '  ']], [['', 'CA']], [[' A ', '0']]],
      'Trim before checking for an empty string.',
    ],
    [
      'Flag an upload if any file is larger than max bytes. Files exactly at max are fine.',
      (files, max) => files.some((f) => f.size > max),
      [
        [[{ size: 3 }, { size: 8 }], 6],
        [[{ size: 8 }], 8],
        [[], 2],
      ],
      'Use > so a file right at the limit passes.',
    ],
    [
      'Show a dot if any message is unread. Only read set to false counts. Return true or false.',
      (messages) => messages.some((m) => m.read === false),
      [[[{ read: true }, { read: false }]], [[{ read: true }, {}]], [[]]],
      'Comparing to false keeps a missing read field from turning on the dot.',
    ],
    [
      'Return true when any label starts with query, ignoring case.',
      (labels, query) => labels.some((s) => s.toLowerCase().startsWith(query.toLowerCase())),
      [
        [['Mail', 'Maps'], 'MAP'],
        [['Inbox'], 'box'],
        [[], 'a'],
      ],
      'Check the beginning of each label. Stop after the first match.',
    ],
    [
      'Can a customer buy a ticket? Return true if one ticket is available and costs at most budget.',
      (tickets, budget) => tickets.some((t) => t.available && t.price <= budget),
      [
        [[{ available: true, price: 5 }], 5],
        [
          [
            { available: false, price: 1 },
            { available: true, price: 9 },
          ],
          3,
        ],
        [[], 10],
      ],
      'Keep both checks inside one test so the same ticket meets both rules.',
    ],
    [
      'Return true if any page has a tag named topic. Pages without tags are fine.',
      (pages, topic) => pages.some((p) => p.tags?.includes(topic)),
      [
        [[{ tags: ['UI', 'Web'] }, {}], 'UI'],
        [[{}, { tags: ['Art'] }], 'Web'],
        [[], 'News'],
      ],
      'The ?. skips the tag check on pages with no tag list.',
    ],
    [
      'Return true if the playlist repeats the same track twice in a row.',
      (tracks) => tracks.some((t, i) => i > 0 && t === tracks[i - 1]),
      [[['A', 'B', 'B']], [['A', 'B', 'A']], [['C']]],
      'Compare each track to the one right before it.',
    ],
    [
      'Flag a duplicate username anywhere in names. Ignore case. Return true or false.',
      (names) => {
        const lower = names.map((n) => n.toLowerCase());
        return lower.some((n, i) => lower.indexOf(n) < i);
      },
      [[['Max', 'Ava', 'MAX']], [['Jo', 'Jos']], [[]]],
      'Use a lowercase copy so the first position catches differently capitalized repeats.',
    ],
    [
      'Does a meeting clash with any booked slot? Times are numbers. Touching ends are allowed.',
      (slots, start, end) => slots.some((s) => s.start < end && start < s.end),
      [
        [
          [
            { start: 1, end: 3 },
            { start: 6, end: 8 },
          ],
          5,
          7,
        ],
        [
          [
            { start: 1, end: 3 },
            { start: 6, end: 8 },
          ],
          3,
          6,
        ],
        [[{ start: 3, end: 4 }], 2, 5],
      ],
      'Two meetings overlap when each starts before the other ends.',
    ],
  ],
  every: [
    [
      'Return true if all page load times are below 2 seconds. An empty list passes.',
      (times) => times.every((t) => t < 2),
      [[[1, 1.5]], [[1, 2]], [[]]],
      'every stops at the first failure. With no items, nothing fails.',
    ],
    [
      'Return true if each name has at least one character after trimming spaces.',
      (names) => names.every((s) => s.trim().length > 0),
      [[[' Jo ', 'Li']], [['Ann', '  ']], [['']]],
      'A name made of spaces becomes empty after trim.',
    ],
    [
      'Are all captions short enough? Return true if each has at most limit characters.',
      (captions, limit) => captions.every((s) => s.length <= limit),
      [
        [['Map', 'Bus'], 3],
        [['OK', 'Help'], 3],
        [[''], 0],
      ],
      'The <= lets captions use the last available character.',
    ],
    [
      'Return true only if every task has done set to true. Missing settings fail.',
      (tasks) => tasks.every((t) => t.done === true),
      [[[{ done: true }, { done: true }]], [[{ done: true }, {}]], [[{ done: false }]]],
      'Check the done field on each task, including the last one.',
    ],
    [
      'Enable checkout only for a nonempty cart where every quantity is positive. Return true or false.',
      (qty) => qty.length > 0 && qty.every((n) => n > 0),
      [[[1, 3]], [[2, 0]], [[]]],
      'Check the length separately when an empty cart must fail.',
    ],
    [
      'Return true if every slider value is between min and max, including both ends.',
      (values, min, max) => values.every((n) => n >= min && n <= max),
      [
        [[2, 3, 5], 2, 5],
        [[1, 3], 2, 5],
        [[2, 6], 2, 5],
      ],
      'Each value must pass both the lower and upper limits.',
    ],
    [
      'Check that all required permissions are in allowed. Return true when none are required.',
      (required, allowed) => required.every((p) => allowed.includes(p)),
      [
        [
          ['read', 'edit'],
          ['edit', 'read', 'share'],
        ],
        [['read', 'edit'], ['read']],
        [[], []],
      ],
      'Walk the required list so extra permissions do not matter.',
    ],
    [
      'Return true if all image cards have a nonblank alt label. Missing labels fail.',
      (images) => images.every((img) => Boolean(img.alt?.trim())),
      [[[{ alt: 'Boat' }, { alt: ' Sun ' }]], [[{ alt: '  ' }]], [[{}]]],
      'Optional reading avoids an error. Empty and missing labels both become false.',
    ],
    [
      'Are prices already sorted low to high? Allow equal neighbors and empty lists.',
      (prices) => prices.every((p, i) => i === 0 || p >= prices[i - 1]),
      [[[2, 2, 8]], [[2, 5, 3]], [[]]],
      'The first price passes automatically. Each later price must match or beat the previous one.',
    ],
    [
      'Return true if all nonempty grid rows have exactly columns cells. Ignore empty rows.',
      (rows, columns) => rows.every((row) => row.length === 0 || row.length === columns),
      [
        [[[1, 2], [], [3, 4]], 2],
        [[[1], [2, 3]], 2],
        [[[], []], 3],
      ],
      'A row passes when it is empty or has the required number of cells.',
    ],
  ],
  at: [
    [
      'Show the last chat message. Return "" for no messages.',
      (chat) => chat.at(-1) ?? '',
      [[['Hi', 'Bye']], [['Hello']], [[]]],
      'Position -1 reads the last message without removing it.',
    ],
    [
      'Alerts run from oldest to newest. Show the second most recent one. Return null if there are fewer than two.',
      (alerts) => alerts.at(-2) ?? null,
      [[['New', 'Sent', 'Saved']], [['One']], [['A', 'B']]],
      'Count backwards from -1 at the end to reach -2.',
    ],
    [
      'Return the photo at position pos. Count from 0 or use a negative position from the end. Return null if missing.',
      (photos, pos) => photos.at(pos) ?? null,
      [
        [['A', 'B', 'C'], 1],
        [['D', 'E'], -2],
        [['F'], 2],
      ],
      'at understands both forward and backward positions.',
    ],
    [
      'Show the last character of an order code as uppercase. Return "" for an empty code.',
      (code) => code.at(-1)?.toUpperCase() ?? '',
      [['PO-3a'], ['Q7'], ['']],
      'Strings also support at. Use ?. to skip uppercase on missing text.',
    ],
    [
      'Display the latest score or "New" if there are no scores. Keep a score of 0.',
      (scores) => scores.at(-1) ?? 'New',
      [[[9, 0]], [[1, 4]], [[]]],
      'The ?? keeps a real zero on the scoreboard.',
    ],
    [
      'Return the name of the most recently opened file. Show "Untitled" for a missing file or name.',
      (files) => files.at(-1)?.name ?? 'Untitled',
      [[[{ name: 'Home' }, { name: 'Map' }]], [[{}]], [[]]],
      'Read the last file first, then check if its name exists.',
    ],
    [
      'Return the last price minus the first price. Return 0 if there are fewer than two prices.',
      (prices) => (prices.length < 2 ? 0 : prices.at(-1) - prices.at(0)),
      [[[12, 20, 8]], [[4]], [[]]],
      'Read both ends without sorting to keep the original timeline.',
    ],
    [
      'Return the previous tab before current, counting from 0. Wrap from the first to the last. Return null for no tabs.',
      (tabs, current) => tabs.at(current - 1) ?? null,
      [
        [['A', 'B', 'C'], 0],
        [['A', 'B', 'C'], 2],
        [[], 0],
      ],
      'Stepping back from 0 gives -1, which already selects the last tab.',
    ],
    [
      'Return the last cell of the last grid row. Use null if the grid or its last row is empty.',
      (grid) => grid.at(-1)?.at(-1) ?? null,
      [
        [
          [
            [1, 2],
            [3, 4],
          ],
        ],
        [[[1], []]],
        [[]],
      ],
      'One at selects the row. A second at selects the cell.',
    ],
    [
      'Return a new list of up to 3 most recent searches, newest first. Searches arrive oldest first.',
      (searches) => Array.from({ length: Math.min(3, searches.length) }, (_, i) => searches.at(-1 - i)),
      [[['Sun', 'Moon', 'Sky', 'Sea']], [['Tea', 'Pie']], [[]]],
      'Read positions -1, -2 and -3 only when those searches exist.',
    ],
  ],
  forEach: [
    [
      'Build a new list of uppercase button labels in their original order.',
      (labels) => {
        const out = [];
        labels.forEach((label) => out.push(label.toUpperCase()));
        return out;
      },
      [[['Save', 'Go']], [['', 'OK']], [[]]],
      'forEach runs an action for each label. Return the list you filled.',
    ],
    [
      'Return the total number of unread messages across inbox counts. Start at 0.',
      (counts) => {
        let total = 0;
        counts.forEach((n) => {
          total += n;
        });
        return total;
      },
      [[[4, 0, 3]], [[8]], [[]]],
      'Keep a total outside the loop and add to it on each visit.',
    ],
    [
      'Return the number of switches set to true.',
      (switches) => {
        let count = 0;
        switches.forEach((on) => {
          if (on === true) count++;
        });
        return count;
      },
      [[[true, false, true]], [[false]], [[]]],
      'Only increase the count when the switch is on.',
    ],
    [
      'Turn each step into a label like "1. Pay". Return a new list numbered from 1.',
      (steps) => {
        const out = [];
        steps.forEach((s, i) => out.push(i + 1 + '. ' + s));
        return out;
      },
      [[['Bag', 'Pay']], [['A', 'A']], [[]]],
      'forEach passes a position starting at 0. Add 1 for readers.',
    ],
    [
      'Return a new list of IDs for visible cards in order. A missing hidden setting means visible.',
      (cards) => {
        const ids = [];
        cards.forEach((c) => {
          if (!c.hidden) ids.push(c.id);
        });
        return ids;
      },
      [[[{ id: 2, hidden: true }, { id: 3 }]], [[{ id: 0, hidden: false }]], [[{ id: 1, hidden: true }]]],
      'Push only the ID of each card that passes the visibility check.',
    ],
    [
      'Build one initials string from the first letter of each name. Skip blanks and use uppercase.',
      (names) => {
        let initials = '';
        names.forEach((s) => {
          initials += s.trim().charAt(0).toUpperCase();
        });
        return initials;
      },
      [[[' ava', 'Lee']], [[' ', 'jo', '']], [[]]],
      'charAt(0) gives empty text on a blank name, so there is nothing to add.',
    ],
    [
      'Add up the widths of tabs in pixels. Include gap once between neighbors. Return 0 for no tabs.',
      (widths, gap) => {
        let total = 0;
        widths.forEach((w, i) => {
          total += w + (i ? gap : 0);
        });
        return total;
      },
      [
        [[20, 40, 30], 5],
        [[22], 8],
        [[], 5],
      ],
      'Add space before each tab except the first.',
    ],
    [
      'Return a new list of field names with blank values after trimming. Keep the original order.',
      (fields) => {
        const missing = [];
        fields.forEach((f) => {
          if (!f.value.trim()) missing.push(f.name);
        });
        return missing;
      },
      [
        [
          [
            { name: 'Email', value: '  ' },
            { name: 'Zip', value: '0' },
          ],
        ],
        [
          [
            { name: 'A', value: '' },
            { name: 'B', value: ' ' },
          ],
        ],
        [[{ name: 'City', value: 'NY' }]],
      ],
      'Check each value and save the field name so a form can list what needs attention.',
    ],
    [
      'Return counts for "read" and "unread" as an object. Include both keys even with no messages.',
      (statuses) => {
        const counts = { read: 0, unread: 0 };
        statuses.forEach((s) => {
          counts[s]++;
        });
        return counts;
      },
      [[['read', 'unread', 'read']], [['unread']], [[]]],
      'Use each status as the name of the count to update.',
    ],
    [
      'Record the running cart total after each price change. Start at 0 and include discounts as negative changes.',
      (changes) => {
        let sum = 0;
        const history = [];
        changes.forEach((n) => {
          sum += n;
          history.push(sum);
        });
        return history;
      },
      [[[10, 5, -3]], [[4, -4, 1]], [[]]],
      'Save the updated total on every pass to draw the full history.',
    ],
  ],
  flatMap: [
    [
      'Combine rows of photo IDs into one new list, keeping row order.',
      (rows) => rows.flatMap((row) => row),
      [[[[1, 2], [3]]], [[[], [4, 4], []]], [[]]],
      'flatMap opens each row and puts the items together in order.',
    ],
    [
      'Return all menu links from sections as one list. Each section has a links array.',
      (sections) => sections.flatMap((s) => s.links),
      [[[{ links: ['Mail', 'Chat'] }, { links: ['Help'] }]], [[{ links: [] }, { links: ['Shop'] }]], [[]]],
      'Return each section’s links. flatMap combines the lists for you.',
    ],
    [
      'Create two stickers for each icon. Return one list with each icon repeated side by side.',
      (icons) => icons.flatMap((icon) => [icon, icon]),
      [[['Star', 'Heart']], [['Sun']], [[]]],
      'Returning a pair gives two output spots for one input.',
    ],
    [
      'Split comma-separated tag groups into one list. Keep the text and spacing as typed.',
      (groups) => groups.flatMap((g) => g.split(',')),
      [[['Web,UI', 'UX']], [['Art, Tech']], [[]]],
      'split makes one list per group. flatMap brings those lists together.',
    ],
    [
      'Return the labels of visible buttons in order. Each button has a visible setting.',
      (buttons) => buttons.flatMap((b) => (b.visible ? [b.label] : [])),
      [
        [
          [
            { label: 'Go', visible: true },
            { label: 'Buy', visible: false },
          ],
        ],
        [[{ label: '', visible: true }]],
        [[]],
      ],
      'Return [] to skip a button or a one-item list to keep its label.',
    ],
    [
      'List all attachments across messages. Skip any message without attachments and keep repeats.',
      (messages) => messages.flatMap((m) => m.attachments ?? []),
      [[[{ attachments: ['a'] }, {}, { attachments: ['a', 'b'] }]], [[{ attachments: null }]], [[]]],
      'A missing group can return an empty list without adding a blank item.',
    ],
    [
      'Build a search menu with each page title followed by its aliases. Pages can have no aliases.',
      (pages) => pages.flatMap((p) => [p.title, ...(p.aliases ?? [])]),
      [
        [[{ title: 'Home', aliases: ['Start'] }, { title: 'Help' }]],
        [[{ title: 'Cart', aliases: [] }]],
        [[]],
      ],
      'Start each group with the title, then add any alternate names.',
    ],
    [
      'Turn each cart row into one label per unit. A qty of 0 adds no labels.',
      (rows) => rows.flatMap((r) => Array(r.qty).fill(r.label)),
      [
        [
          [
            { label: 'Tea', qty: 2 },
            { label: 'Jam', qty: 1 },
          ],
        ],
        [[{ label: 'Pie', qty: 0 }]],
        [[]],
      ],
      'The quantity controls how many copies come from each row.',
    ],
    [
      'Add "/" between breadcrumb labels. Return a new list of labels and separators with no outside slashes.',
      (labels) => labels.flatMap((s, i) => (i ? ['/', s] : [s])),
      [[['Home', 'Shoes', 'Boots']], [['Shop']], [[]]],
      'The first label stands alone. Every later label brings a slash before it.',
    ],
    [
      'Build navigation steps between neighboring stops, like "A to B". Return [] for fewer than two stops.',
      (stops) => stops.flatMap((s, i) => (i ? [stops[i - 1] + ' to ' + s] : [])),
      [[['A', 'B', 'C']], [['Home']], [['Park', 'Lake']]],
      'Skip the first stop. Each later stop completes a route from its neighbor.',
    ],
  ],
  Map: [
    [
      'Each pair holds a photo ID and caption. Return the caption for id, or "Missing" if absent.',
      (pairs, id) => new Map(pairs).get(id) ?? 'Missing',
      [
        [
          [
            [4, 'Sky'],
            [8, 'Lake'],
          ],
          8,
        ],
        [[[2, '']], 2],
        [[], 1],
      ],
      'new Map accepts pairs. Use get to read the value under a key.',
    ],
    [
      'Each pair has a shortcut and an action. Return true if key is assigned, even to an empty action.',
      (shortcuts, key) => new Map(shortcuts).has(key),
      [
        [
          [
            ['A', 'Add'],
            ['B', ''],
          ],
          'B',
        ],
        [[['A', 'Add']], 'a'],
        [[], 'Go'],
      ],
      'has checks whether the shortcut exists, regardless of its value.',
    ],
    [
      'Count distinct settings in a list of [name, value] pairs. Repeated names count once.',
      (pairs) => new Map(pairs).size,
      [
        [
          [
            ['dark', true],
            ['dark', false],
            ['size', 2],
          ],
        ],
        [
          [
            ['a', 1],
            ['b', 1],
          ],
        ],
        [[]],
      ],
      'size counts different keys, even when several keys share a value.',
    ],
    [
      'List unique account IDs in first-seen order from [id, name] pairs. Keep number and text IDs separate.',
      (accounts) => [...new Map(accounts).keys()],
      [
        [
          [
            [1, 'Jo'],
            [2, 'Sam'],
            [1, 'Lee'],
          ],
        ],
        [
          [
            [3, 'A'],
            ['3', 'B'],
          ],
        ],
        [[]],
      ],
      'keys gives each ID once in the order it first arrived.',
    ],
    [
      'Prices arrive as [item, price] pairs. Return the latest prices in the order items first appeared.',
      (prices) => [...new Map(prices).values()],
      [
        [
          [
            ['tea', 4],
            ['cake', 3],
            ['tea', 5],
          ],
        ],
        [
          [
            ['A', 0],
            ['B', 0],
          ],
        ],
        [[]],
      ],
      'Updating an existing key changes the price without moving its spot.',
    ],
    [
      'Update one label in [id, label] pairs. Add a new ID at the end if needed. Return the updated pairs.',
      (pairs, id, label) => {
        const labels = new Map(pairs);
        labels.set(id, label);
        return [...labels];
      },
      [
        [
          [
            [2, 'Go'],
            [3, 'Buy'],
          ],
          2,
          'Start',
        ],
        [[[1, 'OK']], 4, 'Send'],
        [[], 0, 'Home'],
      ],
      'set updates an existing key or adds a new one at the end.',
    ],
    [
      'Remove the dismissed alert by id from [id, text] pairs. Return the remaining pairs in order.',
      (alerts, id) => {
        const keep = new Map(alerts);
        keep.delete(id);
        return [...keep];
      },
      [
        [
          [
            [1, 'New'],
            [2, 'Ready'],
          ],
          2,
        ],
        [[[1, 'Sent']], 9],
        [[], 0],
      ],
      'delete removes a key and its value. A missing key leaves the rest alone.',
    ],
    [
      'Return a label for every requested ID using [id, label] pairs. Keep repeats. Use "Unknown" for missing IDs.',
      (pairs, ids) => {
        const labels = new Map(pairs);
        return ids.map((id) => labels.get(id) ?? 'Unknown');
      },
      [
        [
          [
            [1, 'Shop'],
            [2, 'Help'],
          ],
          [2, 1, 2],
        ],
        [[[0, '']], [0, 3]],
        [[], []],
      ],
      'Build the lookup once, then read it in the requested order.',
    ],
    [
      'Count taps for each button ID. Return [id, count] pairs in order of first tap.',
      (taps) => {
        const counts = new Map();
        for (const id of taps) counts.set(id, (counts.get(id) ?? 0) + 1);
        return [...counts];
      },
      [[['B', 'A', 'B']], [[1, '1', 1]], [[]]],
      'Read the old count or start at zero, then save one more.',
    ],
    [
      'Group product names by category. Return [category, names] pairs in first-seen order. Keep repeated names.',
      (products) => {
        const groups = new Map();
        for (const p of products) {
          if (!groups.has(p.category)) groups.set(p.category, []);
          groups.get(p.category).push(p.name);
        }
        return [...groups];
      },
      [
        [
          [
            { category: 'Food', name: 'Tea' },
            { category: 'Art', name: 'Pen' },
            { category: 'Food', name: 'Jam' },
          ],
        ],
        [
          [
            { category: 'A', name: 'X' },
            { category: 'A', name: 'X' },
          ],
        ],
        [[]],
      ],
      'Give each category a new list the first time you see it.',
    ],
  ],
  Set: [
    [
      'Count the different tags selected for a post. Match case.',
      (tags) => new Set(tags).size,
      [[['UI', 'Web', 'UI']], [['A', 'a']], [[]]],
      'A Set stores each different tag once. Read size for the count.',
    ],
    [
      'Return a new list of unique search terms in first-seen order.',
      (terms) => [...new Set(terms)],
      [[['Tea', 'Jam', 'Tea']], [['A', 'A', 'A']], [[]]],
      'Spread the Set into an array to get a list without repeats.',
    ],
    [
      'Return true if the chosen seat ID is already booked. Keep text and number IDs distinct.',
      (booked, seat) => new Set(booked).has(seat),
      [
        [[2, 4], 4],
        [['4'], 4],
        [[], 1],
      ],
      'has checks membership without changing the list of booked seats.',
    ],
    [
      'Show a warning if a team list has duplicate IDs. Return true when any ID repeats.',
      (ids) => new Set(ids).size < ids.length,
      [[[5, 2, 5]], [[1, '1']], [[]]],
      'A smaller Set means at least two entries shared an ID.',
    ],
    [
      'Add tag to the selected tags. Return one copy of each tag in first-seen order.',
      (selected, tag) => [...new Set(selected).add(tag)],
      [
        [['A', 'B'], 'A'],
        [['X', 'X'], 'Y'],
        [[], 'Home'],
      ],
      'Adding a tag twice leaves its original position alone.',
    ],
    [
      'Remove id from favorites. Return the remaining IDs once each in first-seen order.',
      (favorites, id) => {
        const keep = new Set(favorites);
        keep.delete(id);
        return [...keep];
      },
      [
        [[1, 2, 1, 3], 1],
        [[4, 4, 6], 5],
        [[], 7],
      ],
      'A Set holds one copy of each ID, so one delete clears every repeat.',
    ],
    [
      'Merge pinned and recent folders into one new list. Show pinned first and keep only the first copy of each folder.',
      (pinned, recent) => [...new Set([...pinned, ...recent])],
      [
        [
          ['Work', 'Home'],
          ['Home', 'News'],
        ],
        [[], ['A', 'A']],
        [['X', 'X'], []],
      ],
      'The first list goes first, so a repeated pinned folder stays near the top.',
    ],
    [
      'Count different usernames after trimming both ends and ignoring case. Skip blank usernames.',
      (names) => new Set(names.map((n) => n.trim().toLowerCase()).filter(Boolean)).size,
      [[['Jo', ' jo ', 'Li']], [['  ', '']], [['A', 'a', 'A ']]],
      'Clean the names before adding them to the Set so spelling variants share a spot.',
    ],
    [
      'List the shared interests of two users. Keep the first list’s order and use each match once.',
      (first, second) => {
        const other = new Set(second);
        return [...new Set(first)].filter((t) => other.has(t));
      },
      [
        [
          ['Art', 'Web', 'Art'],
          ['Web', 'Art'],
        ],
        [
          [1, 2],
          [2, 2, 3],
        ],
        [['Music'], []],
      ],
      'Remove repeats from the first list, then check which items the second user also picked.',
    ],
    [
      'Apply clicks to selected IDs in order. A click removes a selected ID or adds it last. Return the final unique IDs.',
      (selected, clicks) => {
        const active = new Set(selected);
        for (const id of clicks) {
          if (active.has(id)) active.delete(id);
          else active.add(id);
        }
        return [...active];
      },
      [
        [
          ['A', 'B'],
          ['A', 'C', 'A'],
        ],
        [[], [2, 2]],
        [['X', 'X'], []],
      ],
      'Check the current Set on every tap because a previous tap may have changed it.',
    ],
  ],
  forOf: [
    [
      'Add up the number of likes on all posts. Return 0 for no posts.',
      (likes) => {
        let total = 0;
        for (const n of likes) total += n;
        return total;
      },
      [[[2, 0, 5]], [[4]], [[]]],
      'for...of gives you each value from the list, one at a time.',
    ],
    [
      'Build an initials string from the first character of each nonempty name. Keep case.',
      (names) => {
        let initials = '';
        for (const name of names) initials += name.charAt(0);
        return initials;
      },
      [[['Ava', 'Lee']], [['jo', '', 'Max']], [[]]],
      'Add one letter per name. An empty name contributes no text.',
    ],
    [
      'Count the star symbols ★ in a rating string. Ignore every other character.',
      (rating) => {
        let count = 0;
        for (const symbol of rating) if (symbol === '★') count++;
        return count;
      },
      [['★★★☆☆'], ['★ ☆ ★'], ['']],
      'A for...of loop can visit the characters of a string directly.',
    ],
    [
      'Return a new list of names for online players in their current order.',
      (players) => {
        const names = [];
        for (const player of players) if (player.online) names.push(player.name);
        return names;
      },
      [
        [
          [
            { name: 'Ana', online: true },
            { name: 'Jo', online: false },
          ],
        ],
        [
          [
            { name: 'Z', online: true },
            { name: 'A', online: true },
          ],
        ],
        [[]],
      ],
      'Read each player and add the name only when the player is online.',
    ],
    [
      'Show the highest nonnegative score on the leaderboard. Return 0 for no scores.',
      (scores) => {
        let best = 0;
        for (const score of scores) if (score > best) best = score;
        return best;
      },
      [[[7, 12, 4]], [[0, 0]], [[]]],
      'Remember the best score so far and replace it only when a higher one appears.',
    ],
    [
      'Return the first nonblank error message with spaces trimmed from both ends. Return "OK" if none.',
      (errors) => {
        for (const error of errors) if (error.trim()) return error.trim();
        return 'OK';
      },
      [[['  ', ' Bad email ', 'Missing']], [['', ' ']], [[]]],
      'Returning inside the loop ends the search as soon as you have a message.',
    ],
    [
      'Collect song titles up to the first "AD". Leave out the ad and everything after it.',
      (queue) => {
        const songs = [];
        for (const title of queue) {
          if (title === 'AD') break;
          songs.push(title);
        }
        return songs;
      },
      [[['Sky', 'Rain', 'AD', 'Sun']], [['AD', 'Song']], [['One', 'Two']]],
      'break stops the loop early while keeping the items already collected.',
    ],
    [
      'Return the total pixels needed for visible panels. Skip any panel with hidden set to true.',
      (panels) => {
        let pixels = 0;
        for (const p of panels) {
          if (p.hidden) continue;
          pixels += p.width;
        }
        return pixels;
      },
      [[[{ width: 30 }, { width: 50, hidden: true }, { width: 10 }]], [[{ width: 9, hidden: true }]], [[]]],
      'continue skips one panel and moves on to the next.',
    ],
    [
      'Build a new array of labels like "Tea × 2" from [name, quantity] pairs. Skip quantities of 0.',
      (cart) => {
        const labels = [];
        for (const [name, qty] of cart) if (qty !== 0) labels.push(name + ' × ' + qty);
        return labels;
      },
      [
        [
          [
            ['Tea', 2],
            ['Jam', 0],
            ['Pie', 1],
          ],
        ],
        [[['Pen', 0]]],
        [[]],
      ],
      'Use square brackets in the loop to give each half of the pair a name.',
    ],
    [
      'Fit tabs left to right into space pixels. Return how many fit. Stop at the first tab that would overflow.',
      (widths, space) => {
        let count = 0;
        for (const width of widths) {
          if (width > space) break;
          space -= width;
          count++;
        }
        return count;
      },
      [
        [[40, 30, 20], 70],
        [[90, 10], 50],
        [[5, 10], 20],
      ],
      'Subtract each tab width from the space left. A tab that fits exactly still counts.',
    ],
  ],
};
