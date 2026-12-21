'use strict';

// Prompt, reference function, three sets of inputs and a brief explanation.
const valueReps = {
  arrow: [
    [
      'Write an arrow that doubles a thumbnail width. Call it with width and return the new width.',
      (width) => {
        const double = (n) => n * 2;
        return double(width);
      },
      [[40], [0], [125]],
      'A short arrow sends back the value on its right.',
    ],
    [
      'Use a two-input arrow to add the left and right padding. Return the total.',
      (left, right) => {
        const add = (a, b) => a + b;
        return add(left, right);
      },
      [
        [8, 12],
        [0, 4],
        [20, 20],
      ],
      'Put both inputs inside the same pair of parentheses.',
    ],
    [
      'Write an arrow with braces that adds "px" to a size. Return the text it makes.',
      (size) => {
        const px = (n) => {
          return n + 'px';
        };
        return px(size);
      },
      [[12], [0], [1.5]],
      'With braces, the arrow needs a return inside the block.',
    ],
    [
      'Use an arrow to add 1 to each unread count. Return the new list.',
      (counts) => counts.map((n) => n + 1),
      [[[0, 4, 2]], [[]], [[9]]],
      'The arrow gives map one new count for each old count.',
    ],
    [
      'Use an arrow to keep only cards whose width fits the available space. Return the widths in order. Exact fits count.',
      (widths, space) => widths.filter((w) => w <= space),
      [
        [[80, 90, 120], 90],
        [[90, 70], 50],
        [[40, 20, 40], 40],
      ],
      'An arrow can test each width against the space outside the function.',
    ],
    [
      'Use an arrow to check if any label is longer than limit. Return true or false.',
      (labels, limit) => labels.some((text) => text.length > limit),
      [
        [['Settings', 'Go'], 5],
        [['Add', 'New'], 3],
        [[], 0],
      ],
      'The first yes from your arrow makes some return true.',
    ],
    [
      'Use an arrow to make one object with an id field per tab ID. Keep the same order.',
      (ids) => ids.map((id) => ({ id })),
      [[['news', 'shop']], [[0, 2, 2]], [[]]],
      'Wrap the object in parentheses so the arrow returns it directly.',
    ],
    [
      'Use an arrow to number menu labels from 1. Put a period and a space after each number.',
      (labels) => labels.map((label, i) => i + 1 + '. ' + label),
      [[['Home', 'Help']], [['Shop']], [[]]],
      'The second input to the arrow is a position that starts at zero.',
    ],
    [
      'Use an arrow to sort the scores from highest to lowest. Keep duplicates and leave scores unchanged.',
      (scores) => [...scores].sort((a, b) => b - a),
      [[[4, 25, 8]], [[7, 7, -1]], [[]]],
      'The arrow compares two scores at a time. The copy protects the original order.',
    ],
    [
      'Write one arrow that trims and lowercases a tag. Use it on both tags and return whether they match.',
      (first, second) => {
        const clean = (tag) => tag.trim().toLowerCase();
        return clean(first) === clean(second);
      },
      [
        [' UI ', 'ui'],
        ['A b', 'ab'],
        ['', '  '],
      ],
      'Reuse one arrow so both tags follow the same rules.',
    ],
  ],
  trim: [
    [
      'Remove spaces from both ends of a button label. Keep the spaces inside.',
      (label) => label.trim(),
      [['  Save now  '], [' Help  center '], ['Done']],
      'Trimming cleans both ends and keeps the middle intact.',
    ],
    [
      'Return true if a comment is blank after removing spaces, tabs and line breaks from the ends.',
      (text) => text.trim() === '',
      [[' \t\n'], [' ok '], ['']],
      'A comment made only of space characters becomes empty.',
    ],
    [
      'Return the length of a search phrase after trimming it. Count spaces between words.',
      (query) => query.trim().length,
      [['  red fox '], [' JS '], ['\n ']],
      'Measure the cleaned text so pasted spaces do not add to the count.',
    ],
    [
      'Return true if trimming a pasted coupon would change its text.',
      (coupon) => coupon.trim() !== coupon,
      [['SALE '], ['A B'], ['\tSave']],
      'Compare the cleaned text with the original to spot unwanted space.',
    ],
    [
      'Trim the profile name. Return "Guest" if nothing remains.',
      (name) => name.trim() || 'Guest',
      [[' Ada '], ['   '], ['Lee  Ray']],
      'Trim first so spaces alone cannot hide the default name.',
    ],
    [
      'Trim each line of a pasted menu. Keep blank lines as empty strings.',
      (lines) => lines.map((line) => line.trim()),
      [[[' Home ', ' ', 'Help\t']], [[]], [[' a  b ']]],
      'Each line needs its own trim to remove its outer spaces.',
    ],
    [
      'Count the form fields that still have text after trimming.',
      (fields) => fields.filter((field) => field.trim().length > 0).length,
      [[[' a ', ' ', 'b']], [['', ' \n']], [['0']]],
      'Filter out blank fields before counting the rest.',
    ],
    [
      'Trim a first and last name separately. Join the nonblank parts with one space.',
      (first, last) => [first.trim(), last.trim()].filter(Boolean).join(' '),
      [
        [' Ada ', ' Lane '],
        [' Ron ', '  '],
        ['', ' Kim '],
      ],
      'Drop empty parts before joining so no extra space appears.',
    ],
    [
      'A tag field contains comma-separated text. Trim each tag and skip blanks. Keep repeats in order.',
      (text) =>
        text
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      [['blue, red , ,blue'], [' , '], [' sky blue ']],
      'Split first so trim can reach both ends of every tag.',
    ],
    [
      'Trim the query and each label. Return the first matching position, starting from zero. Match case exactly. Return -1 if the query is blank or no label matches.',
      (labels, query) => {
        const term = query.trim();
        return term ? labels.findIndex((s) => s.trim() === term) : -1;
      },
      [
        [['About', ' Shop ', 'Shop'], 'Shop '],
        [[' ', 'Other'], ' '],
        [['Home'], 'home'],
      ],
      'Checking for an empty search first avoids selecting a blank label.',
    ],
  ],
  toLowerCase: [
    [
      'Turn a product code into lowercase text. Leave digits and punctuation alone.',
      (code) => code.toLowerCase(),
      [['SKU-8!'], ['Hi'], ['abc4']],
      'Only letters with lowercase forms change.',
    ],
    [
      'Return true if two menu labels match when you ignore letter case. Keep spaces.',
      (a, b) => a.toLowerCase() === b.toLowerCase(),
      [
        ['Sales', 'SALES'],
        [' Open', 'open'],
        ['go', 'Go'],
      ],
      'Lowercase both labels before comparing them.',
    ],
    [
      'Check whether a filename ends in ".png" in any mix of capital and lowercase letters.',
      (file) => file.toLowerCase().endsWith('.png'),
      [['Icon.PnG'], ['icon.png.zip'], ['LOGO.JPG']],
      'After lowercasing the name, one ending check covers every mix of letter case.',
    ],
    [
      'Make a list of lowercase search tags. Keep duplicates and the original order.',
      (tags) => tags.map((tag) => tag.toLowerCase()),
      [[['AI', 'Ux', 'ai']], [[]], [['#JS-1']]],
      'Each call makes new text, so the original tags stay intact.',
    ],
    [
      'A search result should match when its title contains the query anywhere. Ignore letter case. Return false for an empty query.',
      (title, query) => query.length > 0 && title.toLowerCase().includes(query.toLowerCase()),
      [
        ['Blue Sky', 'SKY'],
        ['Sky', ''],
        ['Book', 'pen'],
      ],
      'An empty string matches every title unless you rule it out first.',
    ],
    [
      'Find the first username matching the typed name, ignoring letter case. Return its original spelling or "Missing" if none match.',
      (names, typed) => names.find((name) => name.toLowerCase() === typed.toLowerCase()) ?? 'Missing',
      [
        [['Lee', 'LEE'], 'lee'],
        [['Maya'], 'Jo'],
        [['Kit', 'DEV'], 'Dev'],
      ],
      'Compare lowercase copies and return the actual name from the list.',
    ],
    [
      'Keep links whose labels start with prefix, ignoring case. Keep the original spelling and order. An empty prefix matches every label.',
      (labels, prefix) => labels.filter((label) => label.toLowerCase().startsWith(prefix.toLowerCase())),
      [
        [['Help', 'Home', 'Search'], 'H'],
        [['One', 'Two'], 'TH'],
        [['A', 'b'], ''],
      ],
      'A prefix must match at the start of the label.',
    ],
    [
      'Make a page address from a title. Remove outer spaces, lowercase the title, then replace each run of spaces with one dash.',
      (title) => title.trim().toLowerCase().replace(/ +/g, '-'),
      [[' New   Posts '], ['FAQ'], ['   ']],
      'Cleaning the ends first keeps dashes away from the edges.',
    ],
    [
      'Return unique lowercase tags in the order they first appear. Ignore outer spaces and skip blank tags.',
      (tags) => [...new Set(tags.map((s) => s.trim().toLowerCase()).filter(Boolean))],
      [[[' UX ', 'ux', 'Web']], [[' ', '']], [['A', 'b', 'a', 'C']]],
      'Clean tags before removing repeats so different spellings of the same tag count once.',
    ],
    [
      'A filter shows how often each status appears. Return [lowercase status, count] pairs in first-seen order. Ignore letter case.',
      (statuses) => {
        const counts = new Map();
        for (const s of statuses) {
          const key = s.toLowerCase();
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
        return [...counts];
      },
      [[['New', 'NEW', 'Done']], [[]], [['OPEN', 'Done', 'open', 'done']]],
      'Use the lowercase status as the key so each group has a single count.',
    ],
  ],
  destructure: [
    [
      'Use object destructuring to read a contact’s name. Return the name.',
      (contact) => {
        const { name } = contact;
        return name;
      },
      [[{ name: 'Ari', id: 3 }], [{ name: '' }], [{ name: 'Jo' }]],
      'Braces pick a field by its name.',
    ],
    [
      'Use array destructuring to get the first tab label. Each list has at least one tab.',
      (tabs) => {
        const [first] = tabs;
        return first;
      },
      [[['Shop', 'Cart']], [['Inbox']], [['', 'Help']]],
      'The first name in brackets takes the first item.',
    ],
    [
      'Read the second color from a palette using destructuring. Use "gray" if there is no second color.',
      (colors) => {
        const [, second = 'gray'] = colors;
        return second;
      },
      [[['red', 'blue', 'green']], [['red']], [[]]],
      'A leading comma skips one spot. The default covers a missing second color.',
    ],
    [
      'Read title into a variable called label using destructuring. Return the label with "!" added at the end.',
      (page) => {
        const { title: label } = page;
        return label + '!';
      },
      [[{ title: 'Welcome' }], [{ title: 'Go' }], [{ title: '' }]],
      'The field name comes first. The new variable name follows the colon.',
    ],
    [
      'Read width and height from a photo. Return the pixel count by multiplying them.',
      (photo) => {
        const { width, height } = photo;
        return width * height;
      },
      [[{ width: 4, height: 3 }], [{ height: 6, width: 2 }], [{ width: 0, height: 5 }]],
      'Pick both fields at once. Their order in the object does not matter.',
    ],
    [
      'A gallery uses the first photo as its cover. Use destructuring to return all the other photo IDs in order.',
      (ids) => {
        const [, ...rest] = ids;
        return rest;
      },
      [[[4, 2, 7]], [[1]], [[]]],
      'The three dots gather everything after the skipped photo into a new list.',
    ],
    [
      'Read the nested profile.name field with destructuring. Return "Guest" if profile or name is missing. Neither will be null.',
      (user) => {
        const { profile: { name = 'Guest' } = {} } = user;
        return name;
      },
      [[{ profile: { name: 'Cam' } }], [{}], [{ profile: {} }]],
      'An empty object gives the inner pattern something to read when the profile is missing.',
    ],
    [
      'Use destructuring to remove the internalNote field from a support card. Return a new object with every other field.',
      (card) => {
        const { internalNote, ...visible } = card;
        return visible;
      },
      [[{ title: 'Reset', internalNote: 'old', id: 5 }], [{ id: 3 }], [{ internalNote: 'test' }]],
      'The rest of the fields go into a new object.',
    ],
    [
      'Each option is an [id, label] pair. Use destructuring to return a list of objects with id and label fields in order.',
      (pairs) =>
        pairs.map((pair) => {
          const [id, label] = pair;
          return { id, label };
        }),
      [
        [
          [
            [1, 'Red'],
            [2, 'Blue'],
          ],
        ],
        [[]],
        [[['a', '']]],
      ],
      'Unpack each pair by position and give the fields names.',
    ],
    [
      'Each badge row has a name and an optional count. Use destructuring to return labels like "Mail (3)". Missing counts default to 0.',
      (rows) =>
        rows.map((row) => {
          const { name, count = 0 } = row;
          return name + ' (' + count + ')';
        }),
      [[[{ name: 'Mail', count: 3 }, { name: 'News' }]], [[{ name: 'Alerts', count: 0 }]], [[]]],
      'The default fills in a missing count while a saved zero stays zero.',
    ],
  ],
  optional: [
    [
      'Read the name of a user who may be null. Return "Guest" if the user or name is missing.',
      (user) => user?.name ?? 'Guest',
      [[{ name: 'Rae' }], [null], [{}]],
      'The question mark lets you read a field even when there is no user.',
    ],
    [
      'Read profile.avatar from a user. Return "default.png" if any part is missing or null.',
      (user) => user?.profile?.avatar ?? 'default.png',
      [[{ profile: { avatar: 'me.png' } }], [{ profile: null }], [null]],
      'Check both the user and the profile before reading the image.',
    ],
    [
      'Return the number of items in cart.items. A missing cart or list counts as zero.',
      (cart) => cart?.items?.length ?? 0,
      [[{ items: ['A', 'B'] }], [{}], [null]],
      'Guard the list too so reading its length works on a half-loaded cart.',
    ],
    [
      'Return the first photo’s caption. Return an empty string if photos, the first photo or its caption is missing.',
      (photos) => photos?.[0]?.caption ?? '',
      [[[{ caption: 'Bay' }]], [[]], [null]],
      'Optional brackets protect the position lookup. The next check protects the caption.',
    ],
    [
      'Return true only when the account’s flags.admin field is exactly true. Any part can be missing.',
      (account) => account?.flags?.admin === true,
      [[{ flags: { admin: true } }], [{ flags: { admin: 'true' } }], [null]],
      'A missing field cannot pass a strict check for true.',
    ],
    [
      'Read a translated label using the supplied key. Return the key itself if labels or its value is missing or null. Keep empty text.',
      (labels, key) => labels?.[key] ?? key,
      [
        [{ save: 'Guardar' }, 'save'],
        [null, 'close'],
        [{ edit: '' }, 'edit'],
      ],
      'Put the variable in brackets to look up a field whose name can change.',
    ],
    [
      'Find a tab by its ID and return its title. Use "Missing" when there is no match or title.',
      (tabs, id) => tabs.find((tab) => tab.id === id)?.title ?? 'Missing',
      [
        [
          [
            { id: 1, title: 'Home' },
            { id: 2, title: 'Shop' },
          ],
          2,
        ],
        [[], 1],
        [[{ id: 5 }], 5],
      ],
      'The search can come back empty. Check before reading the title.',
    ],
    [
      'Return the title at the requested row and column in a grid of cards. Count from zero. Return null for any missing part.',
      (grid, row, column) => grid?.[row]?.[column]?.title ?? null,
      [
        [[[{ title: 'A' }, { title: 'B' }]], 0, 1],
        [[[]], 0, 2],
        [null, 1, 0],
      ],
      'Check the grid, then the row, then the card.',
    ],
    [
      'Make a label for each comment from author.name. A missing comment, author or name gets "Anonymous". Keep the list in order.',
      (comments) => comments.map((item) => item?.author?.name ?? 'Anonymous'),
      [[[{ author: { name: 'Kit' } }, null]], [[{}, { author: null }]], [[]]],
      'Check each path separately so one missing name cannot break the list.',
    ],
    [
      'Return the IDs of cards whose settings.visible field is true. Skip missing cards or settings and keep the original order.',
      (cards) => cards.filter((card) => card?.settings?.visible === true).map((card) => card.id),
      [
        [[null, { id: 4, settings: { visible: true } }, { id: 5 }]],
        [[{ id: 0, settings: { visible: false } }]],
        [[{ id: 3, settings: { visible: true } }]],
      ],
      'Filtering with a safe check leaves only cards you can read.',
    ],
  ],
  nullish: [
    [
      'Use 8 for missing or null video volume. Keep zero so a muted video stays muted.',
      (volume) => volume ?? 8,
      [[0], [null], [5]],
      'Zero is a saved setting. Only null or undefined picks the backup.',
    ],
    [
      'Return the saved button label. Use "Submit" for null and keep a deliberately empty label.',
      (label) => label ?? 'Submit',
      [[''], [null], ['Send']],
      'An empty string is still a value.',
    ],
    [
      'Return the saved alerts setting. A missing or null setting defaults to true. Keep false.',
      (prefs) => prefs.alerts ?? true,
      [[{ alerts: false }], [{}], [{ alerts: null }]],
      'The double question mark respects a choice to turn something off.',
    ],
    [
      'For the page heading, prefer custom, then title, then "Untitled". Skip only null values.',
      (custom, title) => custom ?? title ?? 'Untitled',
      [
        [null, 'News'],
        ['', 'About'],
        [null, null],
      ],
      'Read from left to right until you reach a value that exists.',
    ],
    [
      'Use the sale price when present. Otherwise use the regular price. Add shipping once. A sale price of zero is valid.',
      (sale, regular, shipping) => (sale ?? regular) + shipping,
      [
        [0, 15, 3],
        [null, 12, 4],
        [5, 8, 2],
      ],
      'Parentheses choose the price before shipping is added.',
    ],
    [
      'Show the product name from labels[id]. Fall back to the supplied default label if that field is missing or null. Keep empty text.',
      (labels, id, fallback) => labels[id] ?? fallback,
      [
        [{ a: 'Bag' }, 'a', 'Item'],
        [{}, 'b', 'Item'],
        [{ c: '' }, 'c', 'Other'],
      ],
      'A lookup can miss. The backup only fills a missing value.',
    ],
    [
      'Replace null cells in a table row with a dash. Leave zero, false and empty text unchanged.',
      (cells) => cells.map((cell) => cell ?? '-'),
      [[[0, null, '', false]], [[]], [[null, 'Hi', null]]],
      'Check each cell on its own so useful values stay visible.',
    ],
    [
      'Return the total unread count across inboxes. Treat missing or null counts as zero. An empty list totals zero.',
      (inboxes) => inboxes.reduce((sum, box) => sum + (box.unread ?? 0), 0),
      [[[{ unread: 2 }, {}, { unread: 3 }]], [[{ unread: null }]], [[]]],
      'Choose a count for each inbox before adding it to the total.',
    ],
    [
      'Choose a theme from user.theme, then team.theme, then "light". Either object may be null. Skip only missing or null fields.',
      (user, team) => user?.theme ?? team?.theme ?? 'light',
      [
        [{ theme: 'dark' }, { theme: 'blue' }],
        [null, { theme: 'blue' }],
        [{}, null],
      ],
      'Check each object safely before choosing the first available theme.',
    ],
    [
      'Return a new settings object. Fill missing or null size and sound with 14 and true. Keep zero, false and all other fields.',
      (prefs) => ({
        ...prefs,
        size: prefs.size ?? 14,
        sound: prefs.sound ?? true,
      }),
      [[{ size: 0, sound: false }], [{ sound: null, theme: 'dark' }], [{ size: 18 }]],
      'Copy every field first, then fill in only the settings that need defaults.',
    ],
  ],
  closure: [
    [
      'Make an inner function that remembers a button label. Call it with no inputs and return the label.',
      (label) => {
        const read = () => label;
        return read();
      },
      [['Save'], ['Cancel'], ['']],
      'The inner function can read the label from the function that created it.',
    ],
    [
      'Make a function that remembers a zoom factor. Call it with width and return the scaled width.',
      (factor, width) => {
        const zoom = (n) => n * factor;
        return zoom(width);
      },
      [
        [2, 40],
        [3, 0],
        [0.5, 10],
      ],
      'The zoom function remembers the factor and takes only the width when you call it.',
    ],
    [
      'A tab counter starts at start. Write a no-input function that adds one per tap. Return the counts from two taps in order.',
      (start) => {
        let count = start;
        const tap = () => ++count;
        return [tap(), tap()];
      },
      [[0], [4], [19]],
      'Both calls share the same count, so the second tap builds on the first.',
    ],
    [
      'A cart starts at zero. Make an add function that remembers the total. Return the running total after each price, in order.',
      (prices) => {
        let total = 0;
        const add = (price) => {
          total += price;
          return total;
        };
        return prices.map(add);
      },
      [[[4, 2, 10]], [[]], [[5, 0, 1]]],
      'Keep the total outside add so each price updates the same number.',
    ],
    [
      'Create a label maker that remembers prefix and counts from 1. Return two labels like "tab-1" and "tab-2" for prefix "tab".',
      (prefix) => {
        let n = 0;
        const next = () => prefix + '-' + ++n;
        return [next(), next()];
      },
      [['tab'], ['item'], ['Q']],
      'A closure can remember fixed text and a changing number together.',
    ],
    [
      'Build one reader for each menu position, starting from 0. Call the reader at index and return the label it remembers. The index is valid.',
      (labels, index) => {
        const readers = labels.map((label) => () => label);
        return readers[index]();
      },
      [
        [['Shop', 'Help'], 1],
        [['Go'], 0],
        [['A', 'B', 'C'], 2],
      ],
      'Each call to map gives its reader a separate label to remember.',
    ],
    [
      'Write a counter maker. Start two counters at zero. Tap the first twice, then the second once. Add step on each tap and return all three results.',
      (step) => {
        const make = () => {
          let n = 0;
          return () => (n += step);
        };
        const a = make(),
          b = make();
        return [a(), a(), b()];
      },
      [[1], [5], [2]],
      'Each call to make starts a separate count. Both counters remember the same step size.',
    ],
    [
      'A panel starts open or closed. Make a toggle function that flips its saved state. Return the state after each of count clicks.',
      (open, count) => {
        const toggle = () => (open = !open);
        return Array.from({ length: count }, toggle);
      },
      [
        [false, 3],
        [true, 2],
        [false, 0],
      ],
      'The next click reads the state left by the previous click.',
    ],
    [
      'A brightness control starts at start. Use an inner function to apply each change. Keep the level from 0 to 100 after each step. Return every new level.',
      (start, changes) => {
        const adjust = (by) => (start = Math.min(100, Math.max(0, start + by)));
        return changes.map(adjust);
      },
      [
        [90, [20, -5]],
        [5, [-10, 2]],
        [60, []],
      ],
      'Save the limited value each time so the next change starts at the visible level.',
    ],
    [
      'Use a function that remembers the last selected tab. Return true for each change and false for a repeated tab. The first selection always counts. IDs are strings.',
      (ids) => {
        let last = null;
        const changed = (id) => {
          const different = id !== last;
          last = id;
          return different;
        };
        return ids.map(changed);
      },
      [[['A', 'A', 'B', 'A']], [[]], [['', '']]],
      'Compare with the previous tab before saving the current one.',
    ],
  ],
  ternary: [
    [
      'A menu stores its state in menu.open. Return "Close" when it is true and "Open" when it is false or missing.',
      (menu) => (menu.open ? 'Close' : 'Open'),
      [[{ open: true }], [{ open: false }], [{}]],
      'The label describes the next action the user can take.',
    ],
    [
      'Return "Free" for a price of zero. Otherwise put a dollar sign before the price.',
      (price) => (price === 0 ? 'Free' : '$' + price),
      [[12], [0], [8]],
      'Test for zero first so a free item gets its own label.',
    ],
    [
      'Return "Wide" when width is at least 768 pixels. Otherwise return "Small".',
      (width) => (width >= 768 ? 'Wide' : 'Small'),
      [[900], [767], [768]],
      'Greater than or equal includes the exact cutoff.',
    ],
    [
      'Build a photo count label like "1 photo" or "3 photos". Only 1 uses the singular form.',
      (count) => count + (count === 1 ? ' photo' : ' photos'),
      [[1], [3], [0]],
      'Keep the count outside the choice so only the ending changes.',
    ],
    [
      'Return the first letter of a name in capitals. Use "?" for an empty name.',
      (name) => (name.length ? name[0].toUpperCase() : '?'),
      [['ada'], [''], ['Sam']],
      'Only the chosen side runs, so empty text never needs a first letter.',
    ],
    [
      'Use the short label if the full one exceeds limit. An exact fit keeps the full label.',
      (full, short, limit) => (full.length > limit ? short : full),
      [
        ['Settings', 'Set', 4],
        ['Help', '?', 4],
        ['Shop', 'S', 8],
      ],
      'A strict greater-than check keeps labels that fit exactly.',
    ],
    [
      'For a cart badge, return empty text at zero, "99+" above 99, and the count as text in between. Counts are nonnegative.',
      (count) => (count === 0 ? '' : count > 99 ? '99+' : String(count)),
      [[0], [99], [103]],
      'A second choice handles the upper limit after the empty case.',
    ],
    [
      'Return "Wait" while loading. Otherwise return "Retry" when failed is true or "Ready" when it is false. Loading takes priority.',
      (loading, failed) => (loading ? 'Wait' : failed ? 'Retry' : 'Ready'),
      [
        [true, true],
        [false, true],
        [false, false],
      ],
      'Put the most important condition first so it wins when both are true.',
    ],
    [
      'Return one label for each tab. Add "* " before the selected tab and leave the rest unchanged. Count positions from 0. Use -1 for no selection.',
      (tabs, selected) => tabs.map((tab, i) => (i === selected ? '* ' + tab : tab)),
      [
        [['Home', 'News'], 1],
        [['Home', 'News'], -1],
        [['A', 'A'], 0],
      ],
      'Test the position so tabs with the same name can look different.',
    ],
    [
      'A preview fits limit characters including the single mark "…". Return the whole title if it fits. Otherwise cut it short and add that mark. Limit is positive.',
      (title, limit) => (title.length <= limit ? title : title.slice(0, limit - 1) + '…'),
      [
        ['Testing', 4],
        ['Home', 4],
        ['Go', 1],
      ],
      'Reserve one space for the mark only when the title needs shortening.',
    ],
  ],
  remainder: [
    [
      'Use % to check whether a row number is even. Return true for even rows, including zero.',
      (row) => row % 2 === 0,
      [[4], [7], [0]],
      'Even numbers leave no remainder after division by two.',
    ],
    [
      'A timer stores whole seconds. Return the seconds left after removing all full minutes.',
      (seconds) => seconds % 60,
      [[75], [60], [3599]],
      'Each full minute uses 60 seconds. The remainder is the part still to display.',
    ],
    [
      'Find the column for an item in a grid. Positions and columns start at zero. The number of columns is positive.',
      (index, columns) => index % columns,
      [
        [7, 3],
        [4, 4],
        [2, 5],
      ],
      'The column number starts over whenever a row fills up.',
    ],
    [
      'A gallery has size photos. Return the next position after current, wrapping at the end. Positions start at zero and size is positive.',
      (current, size) => (current + 1) % size,
      [
        [2, 3],
        [1, 5],
        [0, 1],
      ],
      'Adding one steps forward. The remainder loops back to zero at the end.',
    ],
    [
      'Return the previous tab position. Wrap from the first to the last. Positions start at zero and count is positive.',
      (current, count) => (current - 1 + count) % count,
      [
        [0, 4],
        [2, 4],
        [0, 1],
      ],
      'Adding one full turn keeps the number positive or zero before taking the remainder.',
    ],
    [
      'A page has count items. Return how many empty spots remain in its last grid row. Use zero for a full or empty grid. The row width is positive.',
      (count, width) => (width - (count % width)) % width,
      [
        [7, 3],
        [6, 3],
        [0, 5],
      ],
      'Taking the remainder again turns a whole row of unused space into zero.',
    ],
    [
      'Cycle through a nonempty list of colors for chart bars. Return the color at bar number index, starting from zero.',
      (colors, index) => colors[index % colors.length],
      [
        [['red', 'blue'], 3],
        [['a', 'b', 'c'], 6],
        [['gold'], 8],
      ],
      'The remainder turns a long list of bar positions into repeating color positions.',
    ],
    [
      'Convert total seconds into [minutes, seconds] for a timer. Use whole minutes and leave seconds as a number below 60.',
      (total) => [Math.floor(total / 60), total % 60],
      [[125], [59], [3600]],
      'Division counts full minutes. The remainder gives the seconds still left.',
    ],
    [
      'Return the zero-based gallery position after moving delta steps in either direction. Allow several laps. Return -1 for an empty gallery.',
      (current, delta, size) => (size ? (((current + delta) % size) + size) % size : -1),
      [
        [1, -8, 5],
        [2, 14, 4],
        [0, 1, 0],
      ],
      'A second remainder after adding the size handles long backward moves too.',
    ],
    [
      'Rotate the active row highlight through a list. Return all positions visited after each move, starting at 0. Moves may be negative. Size is positive.',
      (moves, size) => {
        let position = 0;
        return moves.map((step) => (position = (((position + step) % size) + size) % size));
      },
      [
        [[1, 2, -1], 3],
        [[-7, 9], 4],
        [[], 2],
      ],
      'Keep the wrapped position so each move starts where the previous one ended.',
    ],
  ],
  swap: [
    [
      'Swap two button labels using brackets. Return the labels in a new list after the swap.',
      (left, right) => {
        [left, right] = [right, left];
        return [left, right];
      },
      [
        ['Save', 'Cancel'],
        ['A', 'A'],
        ['', 'Next'],
      ],
      'JavaScript reads both old labels before it changes either one.',
    ],
    [
      'Turn an image sideways. Swap width and height, then return an object with width and height fields.',
      (width, height) => {
        [width, height] = [height, width];
        return { width, height };
      },
      [
        [640, 480],
        [64, 64],
        [300, 900],
      ],
      'Swapping the two values lets you keep the same field names.',
    ],
    [
      'A price slider needs the lower value first. Swap the two numbers only if they are backward. Return [low, high].',
      (low, high) => {
        if (low > high) [low, high] = [high, low];
        return [low, high];
      },
      [
        [12, 5],
        [4, 8],
        [7, 7],
      ],
      'Check the order first so an already valid range stays in place.',
    ],
    [
      'Swap the first two tabs in a copy. If there are fewer than two tabs, return an unchanged copy.',
      (tabs) => {
        const copy = [...tabs];
        if (copy.length >= 2) [copy[0], copy[1]] = [copy[1], copy[0]];
        return copy;
      },
      [[['A', 'B', 'C']], [['Only']], [['A', 'B']]],
      'Check the length before writing either spot so no extra tab appears.',
    ],
    [
      'Swap the first and last cards in a new list. Keep all middle cards in place. Handle empty lists.',
      (cards) => {
        const out = [...cards],
          last = out.length - 1;
        if (last > 0) [out[0], out[last]] = [out[last], out[0]];
        return out;
      },
      [[[4, 3, 2, 1]], [[7]], [[]]],
      'The last position is one less than the length. Only the two ends change.',
    ],
    [
      'Copy a theme and swap its text and background colors. Return the new theme with every other field unchanged.',
      (theme) => {
        const copy = { ...theme };
        [copy.text, copy.background] = [copy.background, copy.text];
        return copy;
      },
      [
        [{ text: 'navy', background: 'white', size: 12 }],
        [{ text: 'red', background: 'pink' }],
        [{ text: 'gray', background: 'gray' }],
      ],
      'You can put object fields on both sides of a swap.',
    ],
    [
      'Move a tab one spot to the left by swapping with its neighbor. Return a copy. An index of zero stays put. The index is valid.',
      (tabs, index) => {
        const out = [...tabs];
        if (index > 0) [out[index - 1], out[index]] = [out[index], out[index - 1]];
        return out;
      },
      [
        [['A', 'B', 'C'], 2],
        [['A', 'B'], 0],
        [['A', 'B', 'C'], 1],
      ],
      'A neighbor swap changes just two tabs, even in a long row.',
    ],
    [
      'Swap two cards at positions a and b, counting from zero. Return a new list. If either whole-number position is outside the list, keep the same order.',
      (cards, a, b) => {
        const out = [...cards];
        if (a >= 0 && b >= 0 && a < out.length && b < out.length) [out[a], out[b]] = [out[b], out[a]];
        return out;
      },
      [
        [['A', 'B', 'C'], 0, 2],
        [[4, 5], -1, 0],
        [[2, 3], 1, 2],
      ],
      'Check both positions before editing so the list cannot grow by mistake.',
    ],
    [
      'Swap two tabs by their unique IDs. Return a new list of IDs. Leave the order alone if either ID is missing.',
      (tabs, first, second) => {
        const copy = [...tabs],
          a = copy.indexOf(first),
          b = copy.indexOf(second);
        if (a >= 0 && b >= 0) [copy[a], copy[b]] = [copy[b], copy[a]];
        return copy;
      },
      [
        [['a', 'b', 'c'], 'a', 'b'],
        [['x', 'y'], 'x', 'z'],
        [['a', 'b', 'c'], 'c', 'a'],
      ],
      'Find both positions first. A missing ID has position -1.',
    ],
    [
      'Flip every pair of neighboring tiles in a new list. Swap positions 0 and 1, then 2 and 3, and so on. Leave an unpaired tile alone.',
      (tiles) => {
        const out = [...tiles];
        for (let i = 0; i + 1 < out.length; i += 2) [out[i], out[i + 1]] = [out[i + 1], out[i]];
        return out;
      },
      [[[1, 2, 3, 4, 5]], [['a', 'b']], [['solo']]],
      'Move two places after each swap and stop when the next pair is incomplete.',
    ],
  ],
  spread: [
    [
      'Make a new copy of the selected photo IDs using three dots. Keep the same order.',
      (ids) => [...ids],
      [[[3, 8, 1]], [[]], [['p', 'p']]],
      'The three dots put the existing items into a new array.',
    ],
    [
      'Add a new tab at the end of the tab list. Return a new list and keep every existing tab.',
      (tabs, tab) => [...tabs, tab],
      [
        [['Home', 'Shop'], 'Cart'],
        [[], 'News'],
        [['A'], 'A'],
      ],
      'Place the new label after the existing tabs.',
    ],
    [
      'Pin a notice at the front of the feed. Return a new list with the older notices in order.',
      (feed, notice) => [notice, ...feed],
      [
        [['One', 'Two'], 'New'],
        [[], 'Hi'],
        [['A'], 'B'],
      ],
      'The position of the three dots decides where the old items go.',
    ],
    [
      'Combine pinned and recent pages into one list. Put pinned pages first. Keep all repeats.',
      (pinned, recent) => [...pinned, ...recent],
      [
        [
          ['A', 'B'],
          ['B', 'C'],
        ],
        [[], ['X']],
        [['Help'], []],
      ],
      'Unpack both lists so each page gets its own spot.',
    ],
    [
      'Add "Back" before the menu labels and "Next" after them. Return the new list.',
      (labels) => ['Back', ...labels, 'Next'],
      [[['Details', 'Pay']], [[]], [['Review']]],
      'Spreading the labels in the middle leaves room for a button at each end.',
    ],
    [
      'Find the tallest bar in a chart using Math.max and spread. Return 0 when the list is empty.',
      (heights) => (heights.length ? Math.max(...heights) : 0),
      [[[4, 12, 3]], [[]], [[7]]],
      'Math.max needs separate numbers. The dots turn the list into those inputs.',
    ],
    [
      'Merge a saved theme into the default theme. Saved values win, including zero and false. Return a new object.',
      (defaults, saved) => ({ ...defaults, ...saved }),
      [
        [
          { size: 12, dark: true },
          { size: 0, dark: false },
        ],
        [{ size: 16 }, {}],
        [{ dark: true }, { color: 'red' }],
      ],
      'When two fields have the same name, the later value wins.',
    ],
    [
      'Make a new list with a tab inserted at index. Count from zero and keep all old tabs. The index can equal the list length.',
      (tabs, index, label) => [...tabs.slice(0, index), label, ...tabs.slice(index)],
      [
        [['A', 'C'], 1, 'B'],
        [['B'], 0, 'A'],
        [['A'], 1, 'B'],
      ],
      'Copy the tabs before and after the new position, then put the label between them.',
    ],
    [
      'Make a new list of cards. Mark each card selected when its ID matches selectedId and unselected otherwise. Keep all other fields.',
      (cards, selectedId) => cards.map((card) => ({ ...card, selected: card.id === selectedId })),
      [
        [[{ id: 1 }, { id: 2, name: 'Help' }], 2],
        [[{ id: 3, selected: true }], 9],
        [[], 1],
      ],
      'Copy each card before setting selected so an old choice can be cleared safely.',
    ],
    [
      'Update the color in settings.theme. Return a new settings object and a new theme object. Keep all other fields at both levels. The theme exists.',
      (settings, color) => ({
        ...settings,
        theme: { ...settings.theme, color },
      }),
      [
        [{ theme: { color: 'red', size: 14 }, sound: true }, 'blue'],
        [{ theme: {} }, 'mint'],
        [{ theme: { dark: false }, zoom: 2 }, 'pink'],
      ],
      'Copy each level you edit so the original theme keeps its old color.',
    ],
  ],
};
