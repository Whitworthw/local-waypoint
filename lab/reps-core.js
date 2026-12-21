'use strict';

const coreReps = {
  map: [
    [
      'Zoom in on a bar chart. Return a new array with every height doubled.',
      (heights) => heights.map((h) => h * 2),
      [[[2, 5, 8]], [[0, 1, 1]], [[]]],
      'Each bar becomes one taller bar. The array keeps the same length and order.',
    ],
    [
      'Build a menu. Return just the title of each page, in order.',
      (pages) => pages.map((page) => page.title),
      [[[{ title: 'Shop' }, { title: 'Help' }]], [[{ title: 'Home', id: 7 }]], [[]]],
      'The callback receives one page object. Return its title to get a list of strings.',
    ],
    [
      'Show CSS widths. Add “px” to the end of each width.',
      (widths) => widths.map((w) => w + 'px'),
      [[[40, 80]], [[0, 2.5]], [[]]],
      'Adding text turns each number into a CSS value. Zero still needs a unit here.',
    ],
    [
      'Clean up profile names. Remove spaces from both ends of each name. Keep spaces between words.',
      (names) => names.map((name) => name.trim()),
      [[[' Ana ', ' Sam Wu']], [['', '  Jo  ']], [[' A  B ']]],
      'trim() cleans one string. map() repeats that step for every name.',
    ],
    [
      'Number the checkout steps. Put “1. ” before the first label, “2. ” before the second, and so on.',
      (steps) => steps.map((step, i) => i + 1 + '. ' + step),
      [[['Cart', 'Pay']], [['A', 'A', 'B']], [[]]],
      'The second callback argument is the index. Add one so people see step 1 first.',
    ],
    [
      'Show which messages need attention. Turn each unread flag into “New” for true or “Read” for false.',
      (unread) => unread.map((flag) => (flag ? 'New' : 'Read')),
      [[[true, false]], [[false, false, true]], [[]]],
      'Choose a label for each flag. Every row needs a label, even the false ones.',
    ],
    [
      'For a notification badge, return each folder’s count. Use 0 when count is missing or null.',
      (folders) => folders.map((folder) => folder.count ?? 0),
      [[[{ count: 3 }, {}]], [[{ count: 0 }, { count: null }, { count: 8 }]], [[]]],
      'The fallback belongs inside the callback because each folder can have its own missing count.',
    ],
    [
      'Create dropdown options. Turn each name into an object with label set to the name and value set to its lowercase version.',
      (names) => names.map((name) => ({ label: name, value: name.toLowerCase() })),
      [[['Red', 'Blue']], [['A B', 'lime']], [[]]],
      'Wrap the object in parentheses. Without them, braces after the arrow start a code block.',
    ],
    [
      'Mark the selected tab. Keep every field on each tab and set active to true only where id matches selected.',
      (tabs, selected) => tabs.map((tab) => ({ ...tab, active: tab.id === selected })),
      [
        [[{ id: 1 }, { id: 2 }], 2],
        [[{ id: 4, active: true, name: 'Home' }], 1],
        [[], 7],
      ],
      'Spread copies the fields into a new tab. Putting active last overwrites an old selection.',
    ],
    [
      'Build avatar initials. For each user, return the uppercase first letter of profile.name. Use “?” for a missing or empty name.',
      (users) => users.map((user) => user.profile?.name?.[0]?.toUpperCase() ?? '?'),
      [
        [[{ profile: { name: 'ana' } }, {}]],
        [[{ profile: {} }, { profile: { name: '' } }, { profile: { name: 'Sam' } }]],
        [[]],
      ],
      'The optional checks stop at a missing profile, name or letter. The fallback keeps the avatar visible.',
    ],
  ],
  filter: [
    [
      'Hide sold-out sizes. Keep just the stock counts above zero.',
      (counts) => counts.filter((n) => n > 0),
      [[[0, 2, 0, 4]], [[-1, 1, 1]], [[]]],
      'Return true to keep a count. The output contains the original counts in order.',
    ],
    [
      'Show affordable prices. Keep prices at or below budget.',
      (prices, budget) => prices.filter((price) => price <= budget),
      [
        [[12, 5, 9], 9],
        [[0, 1], 0],
        [[], 8],
      ],
      'Use <= so a price exactly at the limit stays visible.',
    ],
    [
      'Build an inbox. Keep the full message objects marked unread.',
      (messages) => messages.filter((message) => message.unread),
      [
        [
          [
            { id: 1, unread: true },
            { id: 2, unread: false },
          ],
        ],
        [[{ unread: false }]],
        [[{ unread: true }]],
      ],
      'The callback checks a field. filter() keeps the whole object when that field is true.',
    ],
    [
      'Close a tab by ID. Keep every tab ID except the one in closed.',
      (ids, closed) => ids.filter((id) => id !== closed),
      [
        [[1, 2, 3], 2],
        [[4, 4, 5], 4],
        [[6, 7], 9],
      ],
      'Describe the items that should stay. The same check works if the ID is missing.',
    ],
    [
      'Hide blank tags. Drop empty and spaces-only strings. Keep the original spacing on every other tag.',
      (tags) => tags.filter((tag) => tag.trim().length > 0),
      [[[' A ', '', '  ', 'B']], [['  ', ' C']], [[]]],
      'Use the trimmed text for the check. The array keeps the original tag.',
    ],
    [
      'Chart gaps are null. Drop only those gaps and keep zero readings.',
      (points) => points.filter((point) => point !== null),
      [[[0, null, 4]], [[null, 0, 0]], [[2, -1]]],
      'A truthiness check would lose zero. Compare directly with null.',
    ],
    [
      'Thin out crowded axis labels. Keep the first label and then every other one.',
      (labels) => labels.filter((label, i) => i % 2 === 0),
      [[['A', 'B', 'C', 'D']], [['x', 'x', 'z']], [[]]],
      'Indexes 0, 2 and 4 have no remainder when divided by two.',
    ],
    [
      'Hide muted authors. Keep the full posts whose author is absent from muted.',
      (posts, muted) => posts.filter((post) => !muted.includes(post.author)),
      [
        [[{ author: 'Kim' }, { author: 'Max' }], ['Kim']],
        [[{ author: 'Jo', id: 2 }], []],
        [[{ author: 'A' }], ['A', 'B']],
      ],
      'includes() tests membership. Flip the result to keep people outside that list.',
    ],
    [
      'Show events in the chosen date range. Keep days between start and end, including both ends.',
      (days, start, end) => days.filter((day) => day >= start && day <= end),
      [
        [[2, 3, 4, 5, 6], 3, 5],
        [[3, 2, 3], 3, 3],
        [[1], 5, 9],
      ],
      'Both limits must hold for the same day. Use && to require both.',
    ],
    [
      'Build live search. Keep names containing the query anywhere. Ignore case and outer query spaces. A blank query shows all names. Return a new list.',
      (names, query) => {
        const term = query.trim().toLowerCase();
        return names.filter((name) => name.toLowerCase().includes(term));
      },
      [
        [['Amber', 'Sam', 'Jo'], ' AM '],
        [['A', 'B'], ' '],
        [['Home', 'Help'], 'p'],
      ],
      'Clean the query once. Every string contains the empty string, so clearing search restores the list.',
    ],
  ],
  reduce: [
    [
      'Show a cart total. Add all prices. An empty cart costs 0.',
      (prices) => prices.reduce((sum, price) => sum + price, 0),
      [[[4, 7, 2]], [[1, 0]], [[]]],
      'Start at 0. Each return becomes the running total for the next price.',
    ],
    [
      'Add the shipping fee once, even when there are no items. Return the total cost.',
      (prices, fee) => prices.reduce((sum, price) => sum + price, fee),
      [
        [[4, 6], 3],
        [[], 5],
        [[2, 1], 0],
      ],
      'Starting with the fee adds it once. Adding it inside the callback would charge it for every item.',
    ],
    [
      'Count unread messages across folders. Sum each folder’s unread field. Return 0 for no folders.',
      (folders) => folders.reduce((sum, folder) => sum + folder.unread, 0),
      [[[{ unread: 2 }, { unread: 5 }]], [[{ unread: 0 }]], [[]]],
      'Add the numeric field from each object to the running total.',
    ],
    [
      'Count checked boxes. Each true adds one. An empty list has zero checked boxes.',
      (checked) => checked.reduce((count, on) => count + (on ? 1 : 0), 0),
      [[[true, false, true]], [[false, false]], [[true]]],
      'Add one or zero at each step. Always return the updated count.',
    ],
    [
      'Calculate the final zoom level. Multiply the zoom factors together. Start at 1.',
      (factors) => factors.reduce((zoom, factor) => zoom * factor, 1),
      [[[2, 3, 2]], [[0.5, 3]], [[]]],
      'Multiplying by 1 leaves the first factor unchanged. Starting at 0 would erase every zoom.',
    ],
    [
      'Size a chart. Return the tallest bar height or 0 for no bars. Heights are nonnegative.',
      (heights) => heights.reduce((best, h) => Math.max(best, h), 0),
      [[[2, 9, 5]], [[1, 1]], [[]]],
      'Carry the tallest height seen so far. Each new bar has one chance to replace it.',
    ],
    [
      'Find the longest menu label. Keep the first in a tie. Return empty text when there are no labels.',
      (labels) => labels.reduce((best, label) => (label.length > best.length ? label : best), ''),
      [[['Go', 'Inbox', 'Mail']], [['One', 'Two']], [[]]],
      'Carry the label itself so you can return it. A strict > keeps the first winner.',
    ],
    [
      'Calculate the subtotal. Each line costs price times qty. Start at 0.',
      (lines) => lines.reduce((sum, line) => sum + line.price * line.qty, 0),
      [
        [
          [
            { price: 4, qty: 2 },
            { price: 3, qty: 1 },
          ],
        ],
        [[{ price: 7, qty: 0 }]],
        [[]],
      ],
      'Multiply within a row first. Only the row total joins the running sum.',
    ],
    [
      'Build a lookup for screen titles. Return an object with IDs as keys and titles as values. The last duplicate wins.',
      (screens) =>
        screens.reduce((lookup, screen) => {
          lookup[screen.id] = screen.title;
          return lookup;
        }, {}),
      [
        [
          [
            { id: 2, title: 'Home' },
            { id: 3, title: 'Pay' },
          ],
        ],
        [
          [
            { id: 1, title: 'A' },
            { id: 1, title: 'B' },
          ],
        ],
        [[]],
      ],
      'Start with a new object. Assigning a key again replaces its old value. Return the lookup every time.',
    ],
    [
      'Build status badges. Count how many times each of “open”, “closed” or “new” appears. Include only statuses you see.',
      (statuses) =>
        statuses.reduce((counts, status) => {
          counts[status] = (counts[status] ?? 0) + 1;
          return counts;
        }, {}),
      [[['open', 'new', 'open']], [['closed', 'closed']], [[]]],
      'Each status gets its own counter. The first time you see a status, its count starts at zero.',
    ],
  ],
  sort: [
    [
      'Order the file sizes from smallest to largest. Return a sorted copy.',
      (sizes) => [...sizes].sort((a, b) => a - b),
      [[[12, 3, 2]], [[0, 11, 11, 1]], [[]]],
      'sort() changes its array, so copy first. Subtract to compare numbers by value.',
    ],
    [
      'Build a leaderboard. Return a copy of the scores, highest first.',
      (scores) => [...scores].sort((a, b) => b - a),
      [[[2, 15, 9]], [[-1, 0, -4]], [[]]],
      'Reverse the subtraction to put higher scores first.',
    ],
    [
      'Order lowercase English tags from A to Z. Keep duplicates and return a copy.',
      (tags) => [...tags].sort(),
      [[['zap', 'audio', 'art']], [['red', 'red', 'blue']], [[]]],
      'The default string order works for these lowercase letters. Duplicate tags are still items.',
    ],
    [
      'Show newest messages first. Sort a copy of the messages by the numeric time field, largest first.',
      (messages) => [...messages].sort((a, b) => b.time - a.time),
      [
        [[{ time: 2 }, { time: 12 }]],
        [
          [
            { time: 4, id: 1 },
            { time: 4, id: 2 },
          ],
        ],
        [[]],
      ],
      'Compare the time fields and keep each message intact. Equal times keep their starting order.',
    ],
    [
      'Fit short titles first. Sort a copy by title length, shortest first. Keep the original order for ties.',
      (titles) => [...titles].sort((a, b) => a.length - b.length),
      [[['Menu', 'Go', 'Hi']], [['ABC', 'A', 'AB']], [[]]],
      'Compare lengths. A result of zero leaves two equal-length labels in their original order.',
    ],
    [
      'Sort a copy of the English names A to Z, ignoring case. Keep the original spelling.',
      (names) => [...names].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase(), 'en')),
      [[['nico', 'Ben', 'Amy']], [['jo', 'Jo', 'anna']], [[]]],
      'Lowercase the values only for comparison. The actual strings never change.',
    ],
    [
      'Pin important tasks to the top. Return a copy with pinned tasks first. Keep the order within both groups.',
      (tasks) => [...tasks].sort((a, b) => Number(b.pinned) - Number(a.pinned)),
      [
        [[{ pinned: false }, { pinned: true }]],
        [
          [
            { pinned: true, id: 1 },
            { pinned: true, id: 2 },
          ],
        ],
        [[]],
      ],
      'true becomes 1 and false becomes 0. Sorting highest first moves the pinned group up.',
    ],
    [
      'Sort a copy of the prices. Use high to low if descending is true and low to high otherwise.',
      (prices, descending) => [...prices].sort((a, b) => (descending ? b - a : a - b)),
      [
        [[1, 21, 3], true],
        [[12, 3, 1], false],
        [[], false],
      ],
      'The direction switch selects which number to subtract first.',
    ],
    [
      'For a location picker, sort a copy of the stops by distance from here. Keep ties in their original order.',
      (stops, here) => [...stops].sort((a, b) => Math.abs(a - here) - Math.abs(b - here)),
      [
        [[2, 9, 5], 6],
        [[8, 4, 6], 6],
        [[], 0],
      ],
      'Absolute distance treats a stop on either side the same. Compare those two distances.',
    ],
    [
      'Rank products by rating, highest first. For equal ratings, show the lower price first. Return a copy.',
      (products) => [...products].sort((a, b) => b.rating - a.rating || a.price - b.price),
      [
        [
          [
            { rating: 4, price: 7 },
            { rating: 4, price: 2 },
          ],
        ],
        [
          [
            { rating: 3, price: 1 },
            { rating: 5, price: 4 },
          ],
        ],
        [[]],
      ],
      'A tie gives zero. The || then uses the price comparison to break that tie.',
    ],
  ],
};
