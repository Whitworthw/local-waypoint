'use strict';

// Each row holds the task, its reference function, three argument lists and a short explanation.
const orderReps = {
  push: [
    [
      'Add message to the end of chat. Return the updated list.',
      (chat, message) => {
        const next = [...chat];
        next.push(message);
        return next;
      },
      [
        [['Hi'], 'Hello'],
        [[], 'First'],
        [['OK', 'OK'], 'OK'],
      ],
      'Copy the messages first because push changes the list you call it on.',
    ],
    [
      'Open one new tab named label. Return the new tab count.',
      (tabs, label) => [...tabs].push(label),
      [
        [['Mail', 'News'], 'Maps'],
        [[], 'Home'],
        [['Docs'], 'Docs'],
      ],
      'push gives back the new length.',
    ],
    [
      'Add Back and Next to the toolbar in that order. Return all labels.',
      (tools) => {
        const bar = [...tools];
        bar.push('Back', 'Next');
        return bar;
      },
      [[['Save']], [[]], [['Exit', 'Help']]],
      'One push can add several labels in the order you give them.',
    ],
    [
      'Append every ID from the next page to the results. Keep repeats.',
      (results, page) => {
        const ids = [...results];
        ids.push(...page);
        return ids;
      },
      [
        [
          [1, 2],
          [3, 4],
        ],
        [[], [0]],
        [[5], [5, 6]],
      ],
      'The three dots pass each page item separately.',
    ],
    [
      'Add a new row of tiles to the grid. Keep that row together as one array.',
      (grid, row) => {
        const next = grid.map((line) => [...line]);
        next.push([...row]);
        return next;
      },
      [
        [[['A', 'B']], ['C', 'D']],
        [[], ['Start']],
        [[['Hi'], ['Go']], []],
      ],
      'Passing the whole row adds one item to the grid.',
    ],
    [
      'Add a tag after trimming its edges. Skip the tag if nothing remains. Return a new list.',
      (tags, text) => {
        const next = [...tags];
        const tag = text.trim();
        if (tag) next.push(tag);
        return next;
      },
      [
        [['art'], '  web '],
        [['news'], '  '],
        [[], '0'],
      ],
      'Check the cleaned text before adding it.',
    ],
    [
      'Append a task with the given title and done set to false. Return the task list.',
      (tasks, title) => {
        const next = [...tasks];
        next.push({ title, done: false });
        return next;
      },
      [
        [[{ title: 'Pay', done: true }], 'Ship'],
        [[], 'Call'],
        [[{ title: 'Read', done: false }], 'Read'],
      ],
      'Build one object for the new task and push it as one item.',
    ],
    [
      'Add id to the end of saved only if it is missing. Keep the old order. Return a new list.',
      (saved, id) => {
        const next = [...saved];
        if (!next.includes(id)) next.push(id);
        return next;
      },
      [
        [[2, 4], 7],
        [[1, 0], 0],
        [[], 3],
      ],
      'Check for the ID before pushing so a second click adds no duplicate.',
    ],
    [
      'Build a menu of labels from buttons. Skip any button with disabled set to true.',
      (buttons) => {
        const labels = [];
        for (const item of buttons) if (item.disabled !== true) labels.push(item.label);
        return labels;
      },
      [
        [[{ label: 'Pay', disabled: true }, { label: 'Save' }]],
        [[]],
        [[{ label: 'Go', disabled: false }, { label: 'Go' }]],
      ],
      'Start with an empty list and push only the labels that belong in the menu.',
    ],
    [
      'Append each alert from incoming, then keep only the last three alerts in order.',
      (alerts, incoming) => {
        const next = [...alerts];
        next.push(...incoming);
        return next.slice(-3);
      },
      [
        [
          ['A', 'B'],
          ['C', 'D'],
        ],
        [[], ['Hi']],
        [['Old'], ['1', '2', '3', '4']],
      ],
      'Add the entire batch before choosing the newest three.',
    ],
  ],
  pop: [
    [
      'Take the last edit off history and return its name. Return null for an empty list.',
      (history) => [...history].pop() ?? null,
      [[['crop', 'rotate']], [[]], [['resize']]],
      'pop gives you the last item. Use a backup when the list is empty.',
    ],
    [
      'Close the rightmost tab. Return the list of tabs still open.',
      (tabs) => {
        const open = [...tabs];
        open.pop();
        return open;
      },
      [[['Mail', 'Help']], [[]], [['A', 'B', 'C']]],
      'Return the shortened copy to see what stayed open.',
    ],
    [
      'Remove the last upload. Return the number of files still waiting.',
      (files) => {
        const queue = [...files];
        queue.pop();
        return queue.length;
      },
      [[['a', 'b', 'c']], [['x']], [['photo', 'map']]],
      'Read length after the removal to count the remaining files.',
    ],
    [
      'Undo the last zoom change. Return the previous zoom level, or 100 if there is none.',
      (levels) => {
        const past = [...levels];
        past.pop();
        return past.at(-1) ?? 100;
      },
      [[[75, 125]], [[150]], [[100, 80, 90]]],
      'After the latest change comes off, the new last value is the previous level.',
    ],
    [
      'Return the ID of the last notification you dismiss. Use null for an empty list and keep ID 0.',
      (alerts) => [...alerts].pop()?.id ?? null,
      [[[{ id: 3 }, { id: 8 }]], [[]], [[{ id: 0 }]]],
      'Read the removed object only if one exists. The fallback keeps zero.',
    ],
    [
      'Remove up to two recent searches. Return the remaining searches in order.',
      (searches) => {
        const next = [...searches];
        next.pop();
        next.pop();
        return next;
      },
      [[['car', 'cat', 'map']], [['one']], [['A', 'B', 'C', 'D']]],
      'A second pop is safe even if the first one emptied the list.',
    ],
    [
      'Remove the final breadcrumb only when it is "Draft". Return the updated path as a new list.',
      (path) => {
        const next = [...path];
        if (next.at(-1) === 'Draft') next.pop();
        return next;
      },
      [[['Home', 'Draft']], [['Draft', 'Help']], [[]]],
      'Check the final label before removing anything.',
    ],
    [
      'Move the last slide to the front. Return [] if the deck is empty.',
      (slides) => {
        const deck = [...slides];
        if (deck.length) deck.unshift(deck.pop());
        return deck;
      },
      [[[1, 2, 3]], [[]], [[0]]],
      'Take the slide off the back before placing it at the front.',
    ],
    [
      'Dismiss the top dialog. Return {closed, remaining} with its name or null and the list left open.',
      (dialogs) => {
        const remaining = [...dialogs];
        const closed = remaining.pop() ?? null;
        return { closed, remaining };
      },
      [[['Settings', 'Color']], [[]], [['Help']]],
      'Save the return value from pop and keep the edited list for the second field.',
    ],
    [
      'Remove all blank lines from the end of a caption. Keep earlier lines unchanged, including spaces. Return a new list.',
      (lines) => {
        const next = [...lines];
        while (next.length && !next.at(-1).trim()) next.pop();
        return next;
      },
      [[['Title', '', ' End ', ' ', '']], [['   ', '']], [['A', '', 'B']]],
      'Inspect the new last line after each removal. Stop at the first line with text.',
    ],
  ],
  shift: [
    [
      'Take the oldest alert from the front of queue. Return its text or null if empty.',
      (queue) => [...queue].shift() ?? null,
      [[['Saved', 'Sent']], [[]], [['Ready']]],
      'shift removes the first item and gives it back.',
    ],
    [
      'Dismiss the first tip. Return the tips still waiting.',
      (tips) => {
        const next = [...tips];
        next.shift();
        return next;
      },
      [[['Save', 'Pin', 'Share']], [[]], [['Add', 'Edit']]],
      'After shift, the old second tip moves to the front.',
    ],
    [
      'Serve the first ticket. Return how many tickets are left.',
      (tickets) => {
        const left = [...tickets];
        left.shift();
        return left.length;
      },
      [[[8, 9]], [[]], [[1, 2, 3, 4]]],
      'Count the shortened list after serving the ticket.',
    ],
    [
      'Return the name on the first booking. If there are no bookings, show "Available".',
      (bookings) => [...bookings].shift()?.name ?? 'Available',
      [[[{ name: 'Ava' }, { name: 'Sam' }]], [[]], [[{ name: 'Mia' }]]],
      'Use the first booking if it exists. The backup covers an empty queue.',
    ],
    [
      'Skip the first song. Return the title now at the front, or null if nothing is left.',
      (songs) => {
        const queue = [...songs];
        queue.shift();
        return queue[0] ?? null;
      },
      [[['Sun', 'Sky', 'Sea']], [['Moon']], [['A', 'B']]],
      'Remove the current song before reading the new front item.',
    ],
    [
      'Drop the first folder only if it is "Home". Return the rest of the path in order as a new list.',
      (folders) => {
        const path = [...folders];
        if (path[0] === 'Home') path.shift();
        return path;
      },
      [[['Home', 'Photos']], [['Work', 'Home']], [[]]],
      'Check the first folder so a later Home label stays in place.',
    ],
    [
      'Move the first banner to the back for the next rotation. Keep an empty list empty.',
      (banners) => {
        const next = [...banners];
        if (next.length) next.push(next.shift());
        return next;
      },
      [[['Sale', 'New', 'Free']], [[]], [['Only']]],
      'The length check prevents adding a missing banner to an empty list.',
    ],
    [
      'Split a table into {header, rows}. Use the first line as header or null if empty.',
      (lines) => {
        const rows = [...lines];
        const header = rows.shift() ?? null;
        return { header, rows };
      },
      [[['Price', '3', '5']], [['Name']], [[]]],
      'The first line becomes the heading. The shortened list holds the data.',
    ],
    [
      'Skip all first-in-line jobs marked done. Stop at the first unfinished job and return it and every job after it.',
      (jobs) => {
        const queue = [...jobs];
        while (queue[0]?.done) queue.shift();
        return queue;
      },
      [
        [[{ done: true }, { done: false }, { done: true }]],
        [[{ done: true }, { done: true }]],
        [[{ done: false }]],
      ],
      'Only check the front each time so completed jobs farther back keep their places.',
    ],
    [
      'Take up to count requests from the front. Return {sent, waiting} as two lists. Count is a nonnegative integer.',
      (requests, count) => {
        const waiting = [...requests];
        const sent = [];
        while (waiting.length && sent.length < count) sent.push(waiting.shift());
        return { sent, waiting };
      },
      [
        [['a', 'b', 'c'], 2],
        [['x'], 4],
        [[0, 1], 0],
      ],
      'Stop when the batch is full or the queue is empty.',
    ],
  ],
  unshift: [
    [
      'Pin tab at the front. Return all tabs in their new order.',
      (tabs, tab) => {
        const next = [...tabs];
        next.unshift(tab);
        return next;
      },
      [
        [['Chat'], 'Mail'],
        [[], 'New'],
        [['A', 'B'], 'A'],
      ],
      'unshift makes room at the front of a list.',
    ],
    [
      'Add a new alert at the top. Return the new alert count.',
      (alerts, alert) => [...alerts].unshift(alert),
      [
        [['A'], 'B'],
        [[], 'First'],
        [['X', 'Y', 'Z'], 'Next'],
      ],
      'The return value of unshift is the new length.',
    ],
    [
      'Put Home and Explore before the existing menu labels, in that order.',
      (menu) => {
        const next = [...menu];
        next.unshift('Home', 'Explore');
        return next;
      },
      [[['Help']], [[]], [['Store', 'News']]],
      'Pass both labels in one call to keep Home ahead of Explore.',
    ],
    [
      'Put all pinned messages before chat. Keep the order of both lists.',
      (chat, pinned) => {
        const next = [...chat];
        next.unshift(...pinned);
        return next;
      },
      [
        [['hi'], ['one', 'two']],
        [[], ['start']],
        [['a', 'b'], []],
      ],
      'Spread the pinned list to insert its messages one by one in order.',
    ],
    [
      'Add "All" at the front of filters only if the first label is different. Return a new list.',
      (filters) => {
        const next = [...filters];
        if (next[0] !== 'All') next.unshift('All');
        return next;
      },
      [[['New']], [['All', 'Top']], [[]]],
      'Look only at position 0 when the rule applies to the first label.',
    ],
    [
      'Add a new unread notification at the top. Use the fields text and read, with read set to false.',
      (alerts, text) => {
        const next = [...alerts];
        next.unshift({ text, read: false });
        return next;
      },
      [
        [[{ text: 'Old', read: true }], 'Hi'],
        [[], 'New'],
        [[{ text: 'Hi', read: false }], 'Go'],
      ],
      'Create one record for the new notification before placing it first.',
    ],
    [
      'Prepend older chat messages. Return the updated list and the new position of the first old row as {messages, index}. Use -1 if chat was empty.',
      (chat, older) => {
        const messages = [...chat];
        messages.unshift(...older);
        return { messages, index: chat.length ? older.length : -1 };
      },
      [
        [
          ['C', 'D'],
          ['A', 'B'],
        ],
        [[], ['One']],
        [['X'], []],
      ],
      'Each message you add moves the original first row down by one position.',
    ],
    [
      'Move the chosen file to the top of recent. Remove any older copies of that name.',
      (recent, file) => {
        const next = recent.filter((name) => name !== file);
        next.unshift(file);
        return next;
      },
      [
        [['a', 'b', 'a'], 'a'],
        [[], 'first'],
        [['one', 'two'], 'new'],
      ],
      'Remove matching names before pinning the file so it appears exactly once.',
    ],
    [
      'Put the latest search first. Keep up to three entries, including repeated searches.',
      (history, search) => {
        const next = [...history];
        next.unshift(search);
        return next.slice(0, 3);
      },
      [
        [['A', 'B', 'C'], 'D'],
        [[], 'Hi'],
        [['Q', 'P'], 'Q'],
      ],
      'Prepend before taking the first three so the newest search is always visible.',
    ],
    [
      'Add each arrival to the front as it comes in. Return a feed with the last arrival first.',
      (feed, arrivals) => {
        const next = [...feed];
        for (const post of arrivals) next.unshift(post);
        return next;
      },
      [
        [['Old'], ['One', 'Two']],
        [['A', 'B'], []],
        [[], [1, 2, 3]],
      ],
      'Separate calls put each new arrival ahead of the previous one.',
    ],
  ],
  reverse: [
    [
      'Show the stops in the opposite order for the trip home.',
      (stops) => [...stops].reverse(),
      [[['Home', 'Park', 'Cafe']], [[]], [['A', 'B']]],
      'Reverse a copy to preserve the route out.',
    ],
    [
      'Flip a row of icons and return the first icon in the flipped row. Use null for an empty row.',
      (icons) => [...icons].reverse()[0] ?? null,
      [[['sun', 'moon']], [[]], [['star']]],
      'After reversing, the former last icon is first.',
    ],
    [
      'Flip the list of photos and return the first two in that view.',
      (photos) => [...photos].reverse().slice(0, 2),
      [[[1, 2, 3, 4]], [[]], [[5]]],
      'Choose the first two after reversing to get the latest photos first.',
    ],
    [
      'Reverse the letters of a single English word for a mirror preview.',
      (word) => [...word].reverse().join(''),
      [['live'], [''], ['Desk']],
      'Spread the word into letters, flip the list, then join it back into text.',
    ],
    [
      'Show folder names from the current folder back to the root. Separate names with " / ".',
      (folders) => [...folders].reverse().join(' / '),
      [[['Home', 'Docs', 'Work']], [['Music']], [[]]],
      'Reverse the parts first so the separator stays readable.',
    ],
    [
      'Keep the first tile pinned. Reverse the order of all the tiles after it.',
      (tiles) => tiles.slice(0, 1).concat(tiles.slice(1).reverse()),
      [[['Pin', 'A', 'B', 'C']], [[]], [['Top']]],
      'A slice is a new list, so you can reverse just the movable tiles.',
    ],
    [
      'Show only unread messages, newest first. The input runs from oldest to newest. Return their titles.',
      (messages) =>
        messages
          .filter((m) => !m.read)
          .map((m) => m.title)
          .reverse(),
      [
        [
          [
            { title: 'A', read: false },
            { title: 'B', read: true },
            { title: 'C', read: false },
          ],
        ],
        [[]],
        [[{ title: 'Go', read: false }]],
      ],
      'The list of titles is already a copy, so reverse can work on it directly.',
    ],
    [
      'Keep the toolbar order unless flipped is true. Always return a new array.',
      (tools, flipped) => {
        const next = [...tools];
        return flipped ? next.reverse() : next;
      },
      [
        [['A', 'B'], true],
        [['B', 'C'], false],
        [[], true],
      ],
      'Copy before checking the switch so both paths give a fresh list.',
    ],
    [
      'Mirror a grid from left to right. Flip each row and keep the rows in place.',
      (grid) => grid.map((row) => [...row].reverse()),
      [
        [
          [
            [1, 2],
            [3, 4],
          ],
        ],
        [[[], [5]]],
        [[['A', 'B', 'C']]],
      ],
      'Each row needs its own copy because the inner arrays are shared.',
    ],
    [
      'Turn a tile grid upside down and backward. Reverse both the row order and each row.',
      (grid) => grid.map((row) => [...row].reverse()).reverse(),
      [
        [
          [
            [1, 2],
            [3, 4],
          ],
        ],
        [[['A'], ['B'], ['C']]],
        [[]],
      ],
      'Flip each row first, then flip the new outer array for a half turn.',
    ],
  ],
  concat: [
    [
      'Show pinned folders before recent folders. Keep repeats.',
      (pinned, recent) => pinned.concat(recent),
      [
        [['Home'], ['Docs', 'News']],
        [[], ['Only']],
        [['A'], ['A']],
      ],
      'concat joins lists in order and gives you a new array.',
    ],
    [
      'Add a Help link at the end of the menu labels.',
      (menu) => menu.concat('Help'),
      [[['Buy']], [[]], [['Home', 'Chat']]],
      'A single string goes into the result as one label.',
    ],
    [
      'Start a folder path with "Home", followed by all folders.',
      (folders) => ['Home'].concat(folders),
      [[['Files', 'Drafts']], [[]], [['Team']]],
      'The list before the dot appears first in the result.',
    ],
    [
      'Combine the left, center and right toolbar sections in screen order.',
      (left, center, right) => left.concat(center, right),
      [
        [['Undo'], ['Edit'], ['Save']],
        [[], ['Text', 'Color'], []],
        [['Back'], [], ['Help']],
      ],
      'One call can join several lists from left to right.',
    ],
    [
      'Build a footer with links, then "More", then the extra links.',
      (links, extras) => links.concat('More', extras),
      [
        [['Home'], ['FAQ']],
        [[], []],
        [['A', 'B'], []],
      ],
      'You can mix single labels and lists in one call.',
    ],
    [
      'Show regular actions first. Include admin actions only when isAdmin is true. Return a new list.',
      (actions, admin, isAdmin) => actions.concat(isAdmin ? admin : []),
      [
        [['Read'], ['Edit'], true],
        [['Open'], ['Delete'], false],
        [[], ['Add', 'Pay'], true],
      ],
      'An empty list adds no actions and still produces a fresh copy.',
    ],
    [
      'Combine the first two pinned results with every recent result.',
      (pinned, recent) => pinned.slice(0, 2).concat(recent),
      [
        [
          [1, 2, 3],
          [4, 5],
        ],
        [[], [7]],
        [[0], []],
      ],
      'Limit the pinned group before joining so recent results stay visible.',
    ],
    [
      'Merge search suggestions from two sources. Return only the first three suggestions overall.',
      (local, remote) => local.concat(remote).slice(0, 3),
      [
        [
          ['cat', 'car'],
          ['cab', 'cap'],
        ],
        [[], ['desk']],
        [['A', 'B', 'C', 'D'], []],
      ],
      'Limit the combined list when both sources share the same space.',
    ],
    [
      'Combine all rows of menu labels into one list. Keep labels in reading order.',
      (rows) => [].concat(...rows),
      [[[['A', 'B'], ['C']]], [[[], ['Home'], ['FAQ', 'News']]], [[]]],
      'Spread sends each row separately so concat can collect its labels.',
    ],
    [
      'Return a list of thumbnail rows with the new row added as one group at the end.',
      (rows, row) => rows.map((items) => [...items]).concat([[...row]]),
      [
        [[[1, 2]], [3, 4]],
        [[], [9]],
        [[[5], [6]], []],
      ],
      'One extra pair of brackets keeps the new row together when concat opens the outer array.',
    ],
  ],
  join: [
    [
      'Show tags as one line separated by a comma and a space.',
      (tags) => tags.join(', '),
      [[['UX', 'Web', 'AI']], [[]], [['Design']]],
      'join puts the separator between items, with nothing extra at the ends.',
    ],
    [
      'Combine the digits of a login code without spaces. Keep any leading zeros.',
      (digits) => digits.join(''),
      [[[0, 4, 2]], [[1, 2]], [[]]],
      'An empty separator keeps digits side by side in a string.',
    ],
    [
      'Build a breadcrumb line with " > " between page names.',
      (pages) => pages.join(' > '),
      [[['Home', 'Work', 'Docs']], [['Start']], [[]]],
      'Spaces inside the separator show up on both sides of each arrow.',
    ],
    [
      'Use the supplied separator between labels. An empty separator is allowed.',
      (labels, separator) => labels.join(separator),
      [
        [['A', 'B'], ' + '],
        [['a', 'b'], ''],
        [['Hi'], ' / '],
      ],
      'Pass the separator itself to support different display styles.',
    ],
    [
      'Show each address line on a separate line of text.',
      (lines) => lines.join('\n'),
      [[['Studio 2', 'Third floor']], [['Lobby']], [[]]],
      'A newline between entries puts each one on its own line.',
    ],
    [
      'Trim each word and join the words with a single space. Every word contains text.',
      (words) => words.map((word) => word.trim()).join(' '),
      [[[' Red ', ' Fox ']], [[' Hello ']], [[]]],
      'Clean each part before adding spaces between words.',
    ],
    [
      'Build a path with "/" between folders. Ignore empty strings and null entries.',
      (folders) => folders.filter((folder) => folder !== '' && folder !== null).join('/'),
      [[['docs', null, '', 'intro']], [[null, '']], [['a', '0', 'b']]],
      'Remove empty entries first so they cannot create extra slashes.',
    ],
    [
      'Make a contact badge from the first letter of each name in uppercase. Names are nonempty.',
      (names) => names.map((name) => name[0].toUpperCase()).join(''),
      [[['ava', 'lee']], [['Bo']], [[]]],
      'Pick one letter per name and join the letters without a separator.',
    ],
    [
      'Show the labels of selected filters with " + " between them. Return "All" if none are selected. Labels are nonempty.',
      (filters) =>
        filters
          .filter((f) => f.selected)
          .map((f) => f.label)
          .join(' + ') || 'All',
      [
        [
          [
            { label: 'Blue', selected: true },
            { label: 'M', selected: true },
          ],
        ],
        [[{ label: 'XL', selected: false }]],
        [[{ label: 'New', selected: true }]],
      ],
      'An empty list joins into empty text, so the backup label appears.',
    ],
    [
      'Turn a grid into text. Separate cells with a tab and rows with a newline.',
      (grid) => grid.map((row) => row.join('\t')).join('\n'),
      [
        [
          [
            ['Name', 'Score'],
            ['Lee', 8],
          ],
        ],
        [[[1, 2, 3]]],
        [[]],
      ],
      'Join the cells inside each row, then join the resulting lines.',
    ],
  ],
  toSorted: [
    [
      'Show lowercase English menu labels in alphabetical order. Keep repeats.',
      (labels) => labels.toSorted(),
      [[['shop', 'about', 'help']], [['x', 'a', 'x']], [[]]],
      'Default text order works for these lowercase English labels.',
    ],
    [
      'Show ticket prices from cheapest to most expensive.',
      (prices) => prices.toSorted((a, b) => a - b),
      [[[12, 3, 8]], [[0, 1.5, 1]], [[]]],
      'Subtract the second price from the first for low to high.',
    ],
    [
      'Rank scores from highest to lowest. Keep ties and negative scores.',
      (scores) => scores.toSorted((a, b) => b - a),
      [[[4, 11, 7]], [[-4, 0, -4]], [[]]],
      'Switch the subtraction order to put larger scores first.',
    ],
    [
      'Sort menu labels by length, shortest first. Keep the original order for ties.',
      (labels) => labels.toSorted((a, b) => a.length - b.length),
      [[['Start', 'Go', 'Up']], [['Home', 'FAQ', 'A']], [[]]],
      'Equal lengths give a tie, so the tied labels keep their order.',
    ],
    [
      'Return the cheapest price on a product tile, or null if no prices exist.',
      (prices) => prices.toSorted((a, b) => a - b)[0] ?? null,
      [[[22, 9, 13]], [[0, 8]], [[]]],
      'Read the first sorted price. A missing price falls back to null while zero stays zero.',
    ],
    [
      'Show the top two scores in descending order. Show fewer if needed.',
      (scores) => scores.toSorted((a, b) => b - a).slice(0, 2),
      [[[8, 2, 10, 3]], [[6]], [[9, 9, 7]]],
      'Rank all scores before limiting the display.',
    ],
    [
      'Show filenames from most recently edited to oldest. Higher edited values are newer. Keep ties in order.',
      (files) => files.toSorted((a, b) => b.edited - a.edited).map((file) => file.name),
      [
        [
          [
            { name: 'A', edited: 3 },
            { name: 'B', edited: 6 },
          ],
        ],
        [
          [
            { name: 'C', edited: 5 },
            { name: 'D', edited: 5 },
          ],
        ],
        [[]],
      ],
      'Sort the file records while they still have dates, then read the names.',
    ],
    [
      'Order items by price. Use highest first when descending is true and lowest first otherwise.',
      (prices, descending) => prices.toSorted((a, b) => (descending ? b - a : a - b)),
      [
        [[7, 14, 3], true],
        [[7, 14, 3], false],
        [[1], true],
      ],
      'The switch changes the comparison rule while the original list stays untouched.',
    ],
    [
      'Show pinned posts first. Each post has a boolean pinned field. Keep the original order inside both groups. Return IDs.',
      (posts) => posts.toSorted((a, b) => Number(b.pinned) - Number(a.pinned)).map((post) => post.id),
      [
        [
          [
            { id: 1, pinned: false },
            { id: 2, pinned: true },
            { id: 3, pinned: true },
          ],
        ],
        [
          [
            { id: 4, pinned: false },
            { id: 0, pinned: false },
          ],
        ],
        [[]],
      ],
      'Converting true to 1 and false to 0 lets a descending comparison put pins first.',
    ],
    [
      'Rank players by highest score. Break ties by lowest time. Return their names.',
      (players) =>
        players.toSorted((a, b) => b.score - a.score || a.time - b.time).map((player) => player.name),
      [
        [
          [
            { name: 'A', score: 7, time: 9 },
            { name: 'B', score: 7, time: 3 },
            { name: 'C', score: 8, time: 8 },
          ],
        ],
        [
          [
            { name: 'X', score: 1, time: 2 },
            { name: 'Y', score: 2, time: 5 },
          ],
        ],
        [[]],
      ],
      'Only a tie in score gives zero and moves the comparison on to time.',
    ],
  ],
  toReversed: [
    [
      'Make a newest-first copy of a feed stored oldest first.',
      (feed) => feed.toReversed(),
      [[['Mon', 'Tue', 'Wed']], [['Only']], [[]]],
      'toReversed gives you a new array and keeps the saved order intact.',
    ],
    [
      'Return the second newest alert from a list stored oldest first. Use null if it is missing.',
      (alerts) => alerts.toReversed()[1] ?? null,
      [[['Sent', 'Read', 'Saved']], [['One']], [['Start', 'Finish']]],
      'The second item in the flipped view is at position 1.',
    ],
    [
      'Flip the message list only when newestFirst is true. Return a copy in both cases.',
      (messages, newestFirst) => (newestFirst ? messages.toReversed() : [...messages]),
      [
        [['old', 'new'], true],
        [['old', 'new'], false],
        [[1], true],
      ],
      'Use a separate copy for the unchanged view too.',
    ],
    [
      'Show the last count searches, newest first. Count is a whole number of 0 or more.',
      (searches, count) => searches.toReversed().slice(0, count),
      [
        [['Art', 'Film', 'Food'], 2],
        [['Old'], 0],
        [['Hi'], 4],
      ],
      'Take items from the front of the reversed list so a limit of zero shows nothing.',
    ],
    [
      'Flip a playlist after dropping the first song, which is already playing.',
      (songs) => songs.slice(1).toReversed(),
      [[['Now', 'Soon', 'Later']], [['One']], [[1, 2, 3, 4]]],
      'Leave the playing track out before reversing the remaining queue.',
    ],
    [
      'Read the last three letters of an English code backward. Return one string.',
      (code) => [...code].toReversed().slice(0, 3).join(''),
      [['ABCDE'], ['OK'], ['']],
      'Reverse the letters first, then take the ones nearest the original end.',
    ],
    [
      'Build a newest-first list of author names from posts stored oldest first. Keep repeats.',
      (posts) => posts.toReversed().map((post) => post.author),
      [[[{ author: 'Sam' }, { author: 'Jo' }]], [[{ author: 'A' }, { author: 'A' }]], [[]]],
      'Flip the posts and read each author without dropping repeat names.',
    ],
    [
      'Find the most recent nonblank note in an oldest-first list. Trim it and return null if none exists.',
      (notes) =>
        notes
          .toReversed()
          .map((note) => note.trim())
          .find((note) => note.length > 0) ?? null,
      [[['Old', ' Now ', ' ']], [[' ', '']], [['First']]],
      'Search backward so the first match is the latest note with text.',
    ],
    [
      'Keep the final Total row at the bottom. Flip the rows above it. An empty table stays empty.',
      (rows) => rows.slice(0, -1).toReversed().concat(rows.slice(-1)),
      [[['A', 'B', 'Total']], [['Total']], [[]]],
      'Set the final row aside before flipping the rest of the table.',
    ],
    [
      'Build a looping slideshow that goes forward, then back. Add just the inner slides in reverse to avoid repeating the ends.',
      (slides) => slides.concat(slides.slice(1, -1).toReversed()),
      [[['A', 'B', 'C', 'D']], [['X', 'Y']], [['Only']]],
      'Skip the two ends on the way back so the loop never doubles a turning point.',
    ],
  ],
  toSpliced: [
    [
      'Remove the first tab in a preview. Leave the saved tabs alone.',
      (tabs) => tabs.toSpliced(0, 1),
      [[['Home', 'Shop', 'Help']], [[]], [['A', 'B']]],
      'The first number tells the copy where to start. The second tells it how many to remove.',
    ],
    [
      'Insert label at position index in a menu preview. The position is valid and may be at the end.',
      (menu, index, label) => menu.toSpliced(index, 0, label),
      [
        [['Home', 'Help'], 1, 'Shop'],
        [[], 0, 'First'],
        [['A'], 1, 'B'],
      ],
      'Removing zero items makes room without losing a link.',
    ],
    [
      'Replace the shortcut at a valid index with label in a copy.',
      (shortcuts, index, label) => shortcuts.toSpliced(index, 1, label),
      [
        [['Cut', 'Copy'], 1, 'Paste'],
        [['Undo'], 0, 'Redo'],
        [['A', 'B', 'C'], 1, 'D'],
      ],
      'Removing one item and adding one keeps every other position unchanged.',
    ],
    [
      'Hide the final two items in a compact toolbar. If there are fewer than two, hide them all.',
      (tools) => tools.toSpliced(-2),
      [[['A', 'B', 'C', 'D']], [['One']], [['Edit', 'View', 'Help']]],
      'Start two spots from the end. Leaving out the count removes everything from there on.',
    ],
    [
      'Remove up to count selected rows starting at index. Both numbers are whole and nonnegative.',
      (rows, index, count) => rows.toSpliced(index, count),
      [
        [['A', 'B', 'C', 'D'], 1, 2],
        [['Keep'], 0, 0],
        [[1, 2, 3], 1, 9],
      ],
      'A count larger than the remaining list only removes the rows that exist.',
    ],
    [
      'Insert every extra tool at the front of the toolbar. Keep the new tools in order.',
      (tools, extras) => tools.toSpliced(0, 0, ...extras),
      [
        [['Save'], ['Undo', 'Redo']],
        [['Home'], []],
        [[], ['Add']],
      ],
      'Spread the extra tools so each gets a separate slot.',
    ],
    [
      'In a filter preview, remove the first matching tag. If missing, return an unchanged copy.',
      (tags, tag) => {
        const at = tags.indexOf(tag);
        return at < 0 ? [...tags] : tags.toSpliced(at, 1);
      },
      [
        [['Red', 'Blue', 'Red'], 'Red'],
        [['Green'], 'Blue'],
        [[], 'New'],
      ],
      'Guard against a missing tag because a start of -1 would remove the last tag.',
    ],
    [
      'Replace one placeholder at a valid index with all loaded cards. An empty batch removes the placeholder.',
      (cards, index, loaded) => cards.toSpliced(index, 1, ...loaded),
      [
        [['A', 'Wait', 'D'], 1, ['B', 'C']],
        [['Wait'], 0, []],
        [['Wait', 'Help'], 0, ['News']],
      ],
      'A single call can remove one slot and insert any number of replacements.',
    ],
    [
      'Toggle id in the selected list. Remove its first match if present or add it last if missing.',
      (selected, id) => {
        const at = selected.indexOf(id);
        return at < 0 ? selected.toSpliced(selected.length, 0, id) : selected.toSpliced(at, 1);
      },
      [
        [[3, 5], 3],
        [[0, 1], 4],
        [[], 0],
      ],
      'The search result tells you whether to delete a match or insert at the end.',
    ],
    [
      'Move a song from start to its final position end in a copied playlist. Both positions are valid.',
      (songs, start, end) => songs.toSpliced(start, 1).toSpliced(end, 0, songs[start]),
      [
        [['A', 'B', 'C'], 0, 2],
        [['X', 'Y', 'Z'], 2, 0],
        [['Only'], 0, 0],
      ],
      'The first copy removes the song. The second inserts the original song at its final position.',
    ],
  ],
  with: [
    [
      'Replace the first navigation label with "Home". The list is never empty.',
      (labels) => labels.with(0, 'Home'),
      [[['Start', 'Help']], [['Top']], [['Go', 'Buy', 'Pay']]],
      'Position 0 selects the first label in the new copy.',
    ],
    [
      'Replace the last preview image with image. There is at least one image.',
      (photos, image) => photos.with(-1, image),
      [
        [['sky', 'sea'], 'hill'],
        [['old'], 'new'],
        [[1, 2, 3], 0],
      ],
      'A negative position counts from the end, so -1 targets the last image.',
    ],
    [
      'Update the rating at a valid index with score. Keep all other ratings.',
      (ratings, index, score) => ratings.with(index, score),
      [
        [[2, 4, 1], 1, 5],
        [[3], 0, 0],
        [[1, 1], 1, 1],
      ],
      'with writes exactly one value into a new list.',
    ],
    [
      'Rename a tab at a valid index. Trim the new label before saving it in the copy.',
      (tabs, index, label) => tabs.with(index, label.trim()),
      [
        [['Home', 'Tab'], 1, ' Mail '],
        [['Old'], 0, ' News'],
        [['A', 'B'], 0, 'New Tab '],
      ],
      'Clean the replacement text first so extra spaces never reach the tab.',
    ],
    [
      'Add one to the click count at a valid index. Return the new list of counts.',
      (counts, index) => counts.with(index, counts[index] + 1),
      [
        [[2, 5], 1],
        [[0], 0],
        [[4, 0, 1], 0],
      ],
      'Read the old count and pass the increased value as the replacement.',
    ],
    [
      'Flip the on or off setting at a valid index in a list of booleans.',
      (flags, index) => flags.with(index, !flags[index]),
      [
        [[true, false], 0],
        [[false], 0],
        [[true, false, true], 1],
      ],
      'The exclamation mark switches true to false and false to true.',
    ],
    [
      'Set the last step to "Done". If there are no steps, return an empty list.',
      (steps) => (steps.length ? steps.with(-1, 'Done') : []),
      [[['Start', 'Review']], [[]], [['Only']]],
      'An empty list has no last item. Check the length before using with.',
    ],
    [
      'Change the color at index. If index is negative or past the last color, return an unchanged copy.',
      (colors, index, color) =>
        Number.isInteger(index) && index >= 0 && index < colors.length
          ? colors.with(index, color)
          : [...colors],
      [
        [['red', 'blue'], 0, 'gold'],
        [['gray'], -1, 'mint'],
        [['navy', 'blue'], 2, 'red'],
      ],
      'Check the position yourself. with counts a negative index from the end and throws an error past the last item.',
    ],
    [
      'Mark the task at a valid index done. Keep all other fields and leave the original task untouched.',
      (tasks, index) => tasks.with(index, { ...tasks[index], done: true }),
      [
        [
          [
            { id: 3, done: false },
            { id: 5, done: false },
          ],
          0,
        ],
        [[{ title: 'Save' }], 0],
        [[{ id: 1 }, { id: 2, done: true }], 1],
      ],
      'Copy the task as well as the list so the saved task keeps its old state.',
    ],
    [
      'Update one cell in a grid preview. Row and column are valid positions. Keep the original grid intact.',
      (grid, row, column, value) => grid.with(row, grid[row].with(column, value)),
      [
        [
          [
            [1, 2],
            [3, 4],
          ],
          0,
          1,
          8,
        ],
        [[['A']], 0, 0, 'B'],
        [[[0], [1, 2]], 1, 0, 7],
      ],
      'Make a new row with the updated cell, then put that row into a new grid.',
    ],
  ],
};
