'use strict';

// Promise.resolve stands in for a request that has already finished.
const asyncReps = {
  async: [
    [
      'Load a page title with await Promise.resolve(title). Return the title exactly as received.',
      async (title) => await Promise.resolve(title),
      [['Search'], [''], [' My notes ']],
      'await gives you the value inside the promise. An async function returns a promise to its caller.',
    ],
    [
      'Wait for count with Promise.resolve. Return a badge like "Inbox (3)", including the number when it is zero.',
      async (count) => {
        const unread = await Promise.resolve(count);
        return 'Inbox (' + unread + ')';
      },
      [[3], [0], [12]],
      'Wait for the number before adding it to the label.',
    ],
    [
      'Load query with Promise.resolve. Trim the ends and return the search text in lowercase.',
      async (query) => {
        const text = await Promise.resolve(query);
        return text.trim().toLowerCase();
      },
      [['  Web Design '], ['   '], ['JS-42']],
      'Call the text methods after await gives you the string.',
    ],
    [
      'Load volume with Promise.resolve. Return 50 for null and keep a saved volume of 0.',
      async (volume) => {
        const saved = await Promise.resolve(volume);
        return saved ?? 50;
      },
      [[null], [0], [85]],
      'The backup applies to a missing setting. Zero is a real volume.',
    ],
    [
      'Wait for a profile with Promise.resolve. Return its name or "Guest" if the profile or name is missing. Keep empty names.',
      async (profile) => {
        const user = await Promise.resolve(profile);
        return user?.name ?? 'Guest';
      },
      [[{ name: 'Ava' }], [null], [{ name: '' }]],
      'The optional lookup handles a missing profile. The backup preserves an empty name.',
    ],
    [
      'Load tabs with Promise.resolve. Return a new list of labels in the same order.',
      async (tabs) => {
        const rows = await Promise.resolve(tabs);
        return rows.map((row) => row.label);
      },
      [[[{ label: 'Mail' }, { label: 'Docs' }]], [[]], [[{ label: '' }, { label: 'Go' }]]],
      'Wait for the list once, then use map to make the labels.',
    ],
    [
      'Load the cart with Promise.resolve. Return the total of all prices in cents, starting at 0.',
      async (cart) => {
        const items = await Promise.resolve(cart);
        return items.reduce((sum, item) => sum + item.cents, 0);
      },
      [[[{ cents: 150 }, { cents: 75 }]], [[]], [[{ cents: 0 }, { cents: 19 }]]],
      'A starting total of zero also handles an empty cart.',
    ],
    [
      'Make a local async helper that finds a page by id in pages. Await it and return the page title or "Missing".',
      async (pages, id) => {
        const load = async (key) => pages.find((page) => page.id === key);
        const page = await load(id);
        return page?.title ?? 'Missing';
      },
      [
        [
          [
            { id: 2, title: 'News' },
            { id: 5, title: 'Shop' },
          ],
          5,
        ],
        [[], 9],
        [[{ id: 0, title: 'Home' }], 0],
      ],
      'An async helper can return an ordinary value. Await the call before reading the title.',
    ],
    [
      'Load the selected position first, then load the photo at that position. Use Promise.resolve for both steps. Return null if missing.',
      async (selected, photos) => {
        const index = await Promise.resolve(selected);
        const photo = await Promise.resolve(photos[index]);
        return photo ?? null;
      },
      [
        [1, ['lake', 'sky']],
        [0, ['sun']],
        [3, ['map']],
      ],
      'The second lookup needs the first result, so wait for the position before reading the photo.',
    ],
    [
      'Make an async helper that throws when offline. Await it inside try. Return "Saved " plus the filename on success or "Retry" on failure.',
      async (online, filename) => {
        const save = async () => {
          if (!online) throw new Error('Offline');
        };
        try {
          await save();
          return 'Saved ' + filename;
        } catch {
          return 'Retry';
        }
      },
      [
        [true, 'Plan'],
        [false, 'Draft'],
        [true, 'Photo'],
      ],
      'Await the save inside try so a failure reaches catch before you show a success label.',
    ],
  ],
  'Promise.all': [
    [
      'Wrap title and count in separate promises with Promise.resolve. Await Promise.all and return both values in that order.',
      async (title, count) => await Promise.all([Promise.resolve(title), Promise.resolve(count)]),
      [
        ['Mail', 3],
        ['Alerts', 0],
        ['News', 12],
      ],
      'Promise.all takes one list. Its result keeps the same order.',
    ],
    [
      'A heading is ready. Its subtitle still needs Promise.resolve. Use Promise.all to return [heading, subtitle].',
      async (heading, subtitle) => await Promise.all([heading, Promise.resolve(subtitle)]),
      [
        ['Home', 'Welcome'],
        ['Search', ''],
        ['Help', 'Start here'],
      ],
      'Plain values can sit beside promises in the same list.',
    ],
    [
      'Use an async helper to turn each id into a label like "Tab 4". Wait for all labels and return them in order.',
      async (ids) => {
        const label = async (id) => 'Tab ' + id;
        return await Promise.all(ids.map(label));
      },
      [[[4, 1, 2]], [[]], [[0, 0]]],
      'An async map creates a list of promises. Promise.all collects their finished labels.',
    ],
    [
      'Trim every suggestion using an async function inside map. Wait for all results. Keep blank entries in place.',
      async (suggestions) => await Promise.all(suggestions.map(async (text) => text.trim())),
      [[[' Mail ', ' Chat']], [['  ', 'Go ']], [[]]],
      'Each task produces one string. The output has one slot for every suggestion.',
    ],
    [
      'Load the heading and the list of alerts together using Promise.resolve. Return one title like "News (2)" with the alert count.',
      async (heading, alerts) => {
        const [title, rows] = await Promise.all([Promise.resolve(heading), Promise.resolve(alerts)]);
        return title + ' (' + rows.length + ')';
      },
      [
        ['News', ['A', 'B']],
        ['Mail', []],
        ['Offers', ['Hi']],
      ],
      'Read the two results in the same order you supplied the tasks.',
    ],
    [
      'Load names for all ids using an async lookup in names. Use "Guest" for missing names. Return one line separated by " + ".',
      async (ids, names) => {
        const labels = await Promise.all(ids.map(async (id) => names[id] ?? 'Guest'));
        return labels.join(' + ');
      },
      [
        [['a', 'b'], { a: 'Jo', b: 'Lin' }],
        [['x'], {}],
        [[], {}],
      ],
      'Wait for the names before calling join so the line contains text instead of promises.',
    ],
    [
      'Load two result pages together using Promise.resolve. Return one list with the first page followed by the second. Keep repeats.',
      async (first, second) => {
        const pages = await Promise.all([Promise.resolve(first), Promise.resolve(second)]);
        return pages.flat();
      },
      [
        [['Maps', 'Mail'], ['Chat']],
        [[], ['A', 'A']],
        [['Only'], []],
      ],
      'Promise.all returns a list of pages. flat opens one layer to collect their items.',
    ],
    [
      'Use an async check for each upload. A file fits if its size is at most limit. Return the names that fit in order.',
      async (files, limit) => {
        const fits = await Promise.all(files.map(async (file) => file.size <= limit));
        return files.filter((file, i) => fits[i]).map((file) => file.name);
      },
      [
        [
          [
            { name: 'A', size: 4 },
            { name: 'B', size: 7 },
          ],
          4,
        ],
        [[{ name: 'C', size: 8 }], 3],
        [
          [
            { name: 'D', size: 0 },
            { name: 'E', size: 1 },
          ],
          5,
        ],
      ],
      'Wait for all the yes or no answers. Each answer lines up with its original file.',
    ],
    [
      'Load all chart values together. Make the async loader throw on null. Return the full list if all succeed or "Chart unavailable" if any fail.',
      async (values) => {
        const load = async (value) => {
          if (value === null) throw new Error('Missing');
          return value;
        };
        try {
          return await Promise.all(values.map(load));
        } catch {
          return 'Chart unavailable';
        }
      },
      [[[2, 0, 5]], [[7, null, 1]], [[]]],
      'One failed task makes the whole group fail. Catch that error around await Promise.all.',
    ],
    [
      'Load thumbnail names together. Make each null name fail. Replace only failed names with "Placeholder" and return the list in order.',
      async (names) => {
        const load = async (name) => {
          if (name === null) throw new Error('No image');
          return name;
        };
        return await Promise.all(names.map((name) => load(name).catch(() => 'Placeholder')));
      },
      [[['Sky', null, 'Lake']], [[null, null]], [[]]],
      'Catch each failure before grouping the tasks so the other thumbnails still appear.',
    ],
  ],
};
