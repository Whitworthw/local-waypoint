const guidedLessons = [
  {
    title: 'Match two tags',
    method: 'arrows + strings',
    minutes: 2,
    tip: 'An arrow can give back a value in one line, like n => n * 2. When the arrow opens a block with {, write return inside it.',
    example: 'const badge = text => text.trim().toUpperCase()\nbadge("  new  ")  // "NEW"',
    predictionUse: 'A search box needs to remove extra spaces from pasted text before looking for a match.',
    readCode: 'Read s => as “take the text s.” The braces hold the steps to run.',
    recall: 'What does clean return?',
    snippet: 'const clean = s => { s.trim() };\nclean("  Hi  ")',
    choices: ['"Hi"', 'undefined', '"  Hi  "'],
    correct: 1,
    explain:
      'trim() makes a copy without the extra spaces. The code never returns that copy, so clean gives back undefined.',
    useCase: 'A tag picker should catch a duplicate even if someone types “ UI Kit ” instead of “ui kit”.',
    prompt:
      'Return true if first and second match after cleanup, or false otherwise. Use an arrow function to trim both ends and lowercase each tag. Keep spaces inside each tag. Two empty tags match.',
    steps: [
      ['Trim the spaces at both ends of first.', '"  UI Kit " → "UI Kit"'],
      ['Change the letters to lowercase.', '"UI Kit" → "ui kit"'],
      ['Clean second the same way.', '"ui kit" → "ui kit"'],
      ['Compare the two cleaned tags.', 'true'],
    ],
    params: ['first', 'second'],
    starter: '// Clean first and second the same way, then compare.',
    hint: 'Use trim() to clear the ends, then toLowerCase() to make capitals lowercase. Call your function on each tag and compare the results with ===.',
    solution: `const clean = s => s.trim().toLowerCase();
return clean(first) === clean(second);`,
    why: 'Both tags become “ui kit”. The space between words stays, so “ui kit” and “uikit” would still count as different tags.',
    caseLabels: [
      'Spaces and capital letters differ',
      'One tag has an extra letter',
      'An extra space sits between words',
      'Both tags are blank',
      'Only the second tag needs cleanup',
    ],
    cases: [
      [['  UI Kit ', 'ui kit'], true],
      [['Type', 'Types'], false],
      [['A  B', 'a b'], false],
      [[' ', ''], true],
      [['mobile', ' MOBILE  '], true],
    ],
  },
  {
    title: 'Read a preference',
    method: 'destructuring + ?. + ??',
    minutes: 2,
    tip: 'Use ?. to read a setting that might be missing. Use ?? to pick a backup only when the value is null or undefined.',
    example: 'const settings = {}\nsettings.theme?.color ?? "auto"  // "auto"',
    predictionUse:
      'A menu needs a default size for new users and a way to remember each person’s saved row count.',
    readCode: 'In menu?.rows, ?. means “look up rows if menu exists.” The value after ?? is the backup.',
    recall: 'How many rows will the menu show?',
    snippet: 'const menu = { rows: 0 };\nmenu?.rows ?? 5',
    choices: ['5', 'undefined', '0'],
    correct: 2,
    explain: 'The menu has a saved row count of 0. The code keeps it, so the menu shows no rows.',
    useCase:
      'Some people like to read a few lines of each email in their inbox. Others want just the subject.',
    prompt:
      'Return the line count in user.prefs.preview.lines. Use 3 if any setting is missing or null. Keep 0 to hide the preview. You always get a user object.',
    steps: [
      ['Find the preview settings inside user.prefs.', 'preview = { lines: 0 }'],
      ['Read the saved line count.', 'lines = 0'],
      ['Keep the saved zero so the reader sees only the subject.', '0'],
    ],
    params: ['user'],
    starter: '// Read prefs, then look for preview and lines.',
    hint: 'Start with const { prefs } = user. Read preview and lines with ?. so a missing setting won’t cause an error. Use ?? to set a backup.',
    solution: `const { prefs } = user;
return prefs?.preview?.lines ?? 3;`,
    why: 'With ?? the inbox uses 3 only when a setting is missing or null. Using || would also replace 0 and turn the preview back on.',
    caseLabels: [
      'The reader turned previews off',
      'A new user has no preferences',
      'Preferences are null',
      'The preview setting is null',
      'The line count is null',
      'The reader chose eight lines',
    ],
    cases: [
      [[{ prefs: { preview: { lines: 0 } } }], 0],
      [[{}], 3],
      [[{ prefs: null }], 3],
      [[{ prefs: { preview: null } }], 3],
      [[{ prefs: { preview: { lines: null } } }], 3],
      [[{ prefs: { preview: { lines: 8 } } }], 8],
    ],
  },
  {
    title: 'Number a menu',
    method: 'filter + map',
    minutes: 3,
    tip: 'filter keeps items that pass a test. The next map counts from 0 in the shorter list.',
    example: 'const labels = ["Home", "", "Help"]\nlabels.filter(Boolean).map((text, i) => i)\n// [0, 1]',
    predictionUse:
      'A dashboard hides low scores. The arrow keys need row numbers to move between the scores still on screen.',
    readCode: 'Read n => n > 5 as “for each score n, check whether it’s greater than 5.”',
    recall: 'Which positions does map return?',
    snippet: '[10, 2, 8].filter(n => n > 5)\n  .map((n, i) => i)',
    choices: ['[0, 1]', '[0, 2]', '[10, 8]'],
    correct: 0,
    explain:
      'Only 10 and 8 pass the test. The shorter list puts 10 at position 0 and 8 at position 1, so map returns [0, 1].',
    useCase:
      'A designer pastes menu labels from a document. Blank lines should disappear without leaving gaps in the numbering.',
    prompt:
      'Return an array of numbered labels from lines. Trim each line and drop blanks, keeping repeats and "0" in order. Start each label with a number, period and space, counting from 1. Return [] for no labels.',
    steps: [
      ['Trim both ends of every line so a line of spaces becomes empty.', '["Home", "", "Help"]'],
      ['Drop the empty line before counting.', '["Home", "Help"]'],
      ['Number the labels from 1, followed by a period and a space.', '["1. Home", "2. Help"]'],
    ],
    params: ['lines'],
    starter: '// Clean the lines, drop blanks, then add numbers.',
    hint: 'Use map to trim each line. Then filter(Boolean) removes empty text. In the next map, add 1 to the position to get the number readers see.',
    solution: `return lines
  .map(line => line.trim())
  .filter(Boolean)
  .map((label, i) => \`\${i + 1}. \${label}\`);`,
    why: 'A line of spaces still counts as text. Trimming turns it into an empty line you can drop, so Help gets number 2.',
    caseLabels: [
      'A blank line separates two labels',
      'No lines were pasted',
      'Every line is blank',
      'A label appears twice',
      'The text “0” is a real label',
    ],
    cases: [
      [[[' Home ', '  ', 'Help']], ['1. Home', '2. Help']],
      [[[]], []],
      [[['', '  ', ' ']], []],
      [[['', 'A', 'A', 'B']], ['1. A', '2. A', '3. B']],
      [[[' 0 ', 'UI kit ']], ['1. 0', '2. UI kit']],
    ],
  },
  {
    title: 'Total a cart',
    method: 'reduce',
    minutes: 3,
    tip: 'reduce carries the total from one step to the next. If the list is empty, you get back the starting amount.',
    example:
      'const tabWidths = [40, 20]\nconst gap = 8\ntabWidths.reduce((sum, width) => sum + width, gap)\n// 68 pixels for two tabs and one gap',
    predictionUse: 'Checkout needs to price 2 portraits and 3 landscapes at $2 per print plus one $5 fee.',
    readCode: 'In total + n * 2, n is the number of prints in one group. Multiply before adding.',
    recall: 'What total will checkout show?',
    snippet: '[2, 3].reduce((total, n) => total + n * 2, 5)',
    choices: ['10', '15', '20'],
    correct: 1,
    explain:
      'The 5 at the end is the starting fee. Two portraits add $4 and three landscapes add $6, so checkout shows $15.',
    useCase: 'The Pay button should show the full cost of the order, including a single fee.',
    prompt:
      'Use reduce to return the cart total in cents. Start with fee, even for an empty cart. For each row, multiply the price (row.cents) by the quantity (row.qty). Add that amount to the total.',
    steps: [
      ['Start with the one-time fee.', '10¢'],
      ['Add two items at 120 cents each.', '10¢ + (2 × 120¢) = 250¢'],
      ['Add the last item at 50 cents.', '250¢ + (1 × 50¢) = 300¢'],
      ['Return the number of cents.', '300'],
    ],
    params: ['rows', 'fee'],
    starter: '// Start with the fee, then add each row’s cost.',
    hint: 'Price one row by multiplying the price per item by the quantity. Add that cost to total. Pass fee after the function in reduce.',
    solution: `return rows.reduce(
  (total, row) => total + row.cents * row.qty,
  fee
);`,
    why: 'The fee starts the total at 10 cents. The two rows add 240 cents and 50 cents. That makes 300 cents with the fee counted once.',
    caseLabels: [
      'Two products share one fee',
      'An empty cart still has a fee',
      'No products and no fee',
      'The item quantity is zero',
      'Both products have multiple units',
    ],
    cases: [
      [
        [
          [
            { cents: 120, qty: 2 },
            { cents: 50, qty: 1 },
          ],
          10,
        ],
        300,
      ],
      [[[], 25], 25],
      [[[], 0], 0],
      [[[{ cents: 9, qty: 0 }], 5], 5],
      [
        [
          [
            { cents: 75, qty: 4 },
            { cents: 50, qty: 2 },
          ],
          0,
        ],
        400,
      ],
    ],
  },
  {
    title: 'Find repeat clicks',
    method: 'Map + counts',
    minutes: 3,
    tip: 'A Map gives each ID one spot. Use get to read its value and set to replace it. Updating the value keeps that spot.',
    example:
      'const visits = new Map()\nvisits.set("Home", 2)\nvisits.set("Home", 5)\nArray.from(visits)  // [["Home", 5]]',
    predictionUse:
      'A dashboard lists buttons A and B with their click counts. New counts arrive while the page is open.',
    readCode: 'Read [...m] as “make a list of the ID and count pairs stored in m.”',
    recall: 'What does the list show after both updates?',
    snippet: 'const m = new Map([["A", 1], ["B", 1]]);\nm.set("B", 2);\nm.set("A", 3);\n[...m]',
    choices: ['[["B", 2], ["A", 3]]', '[["A", 4], ["B", 3]]', '[["A", 3], ["B", 2]]'],
    correct: 2,
    explain:
      'The new counts replace the old ones. B now has 2 and A has 3. A still appears first because it was added first.',
    useCase:
      'Repeated clicks can mean a button feels stuck. A designer wants to know which buttons people tried more than once.',
    prompt:
      'Return [id, count] pairs for buttons clicked at least twice. Order them by first click. Count every text ID in clicks, including "" and "10". Return [] if none repeat.',
    steps: [
      ['Record the first two buttons in the order people clicked them.', 'save × 1, help × 1'],
      ['Count the next two clicks without changing that order.', 'save × 2, help × 2'],
      ['Count the final click on x.', 'save × 2, help × 2, x × 1'],
      ['Keep only buttons clicked at least twice.', '[["save", 2],["help", 2]]'],
    ],
    params: ['clicks'],
    starter: '// Count every click before you look for repeats.',
    hint: 'Start with an empty Map. Read each count with get and use ?? 0 for a new ID. Add 1 and save with set. Check for repeats after the last click.',
    solution: `const counts = new Map();
for (const id of clicks) {
  counts.set(id, (counts.get(id) ?? 0) + 1);
}
return [...counts].filter(([, count]) => count >= 2);`,
    why: 'Help gets its second click sooner, but Save got the first click. Counting before you check for repeats keeps Save first.',
    caseLabels: [
      'Two buttons got repeat clicks',
      'No one clicked',
      'Each button got one click',
      'Button IDs look like numbers',
      'The IDs include empty text and “constructor”',
    ],
    cases: [
      [
        [['save', 'help', 'help', 'save', 'x']],
        [
          ['save', 2],
          ['help', 2],
        ],
      ],
      [[[]], []],
      [[['a', 'b']], []],
      [
        [['10', '2', '2', '10', '2']],
        [
          ['10', 2],
          ['2', 3],
        ],
      ],
      [
        [['constructor', 'constructor', '', '']],
        [
          ['constructor', 2],
          ['', 2],
        ],
      ],
    ],
  },
  {
    title: 'Rank recent files',
    method: 'sort + slice',
    minutes: 3,
    tip: 'sort changes the list you give it. To keep the original order, sort a copy. slice stops just before the ending position.',
    example:
      'const scores = [8, 2, 12]\nconst ranked = [...scores].sort((a, b) => b - a)\nranked.slice(0, 2)  // [12, 8]',
    predictionUse: 'A leaderboard has one big score in a banner and two smaller scores on cards.',
    readCode: 'In sort, b - a compares two scores at a time and puts the higher score first.',
    recall: 'Which scores go on the two cards?',
    snippet: '[3, 12, 7, 1].sort((a, b) => b - a).slice(1, 3)',
    choices: ['[7, 3]', '[12, 7]', '[3, 7]'],
    correct: 0,
    explain:
      'The scores in order are [12, 7, 3, 1]. The banner gets position 0. The cards get positions 1 and 2 because slice(1, 3) stops before 3.',
    useCase:
      'A home screen needs a short list of recent files. The full file browser should keep its own order.',
    prompt:
      'Return a list of the most recent file names, newest first. Higher edited values mean newer files. Show at most limit names, so 0 means an empty list. Keep ties in order and leave files unchanged.',
    steps: [
      ['Copy the names and their edited numbers so the original list stays put.', 'A (2), B (12), C (8)'],
      ['Put the largest edited number first.', 'B (12), C (8), A (2)'],
      ['Keep the first two files because limit is 2.', 'B (12), C (8)'],
      ['Return just the names.', '["B", "C"]'],
    ],
    params: ['files', 'limit'],
    starter: '// Copy the files, sort them, then pick the names.',
    hint: 'Make a copy with [...files]. Sort it using b.edited - a.edited. Take the first few files with slice(0, limit), then use map to get each file.name.',
    solution: `return [...files]
  .sort((a, b) => b.edited - a.edited)
  .slice(0, limit)
  .map(file => file.name);`,
    why: 'B comes before C because 12 is larger than 8. When two files have the same number, subtracting gives 0 and they keep their old order.',
    caseLabels: [
      'Only two files fit',
      'There are no files',
      'No files fit',
      'Two edit times match',
      'Only one file fits',
    ],
    cases: [
      [
        [
          [
            { name: 'A', edited: 2 },
            { name: 'B', edited: 12 },
            { name: 'C', edited: 8 },
          ],
          2,
        ],
        ['B', 'C'],
      ],
      [[[], 3], []],
      [[[{ name: 'A', edited: 1 }], 0], []],
      [
        [
          [
            { name: 'B', edited: 4 },
            { name: 'A', edited: 4 },
          ],
          3,
        ],
        ['B', 'A'],
      ],
      [
        [
          [
            { name: 'A', edited: 3 },
            { name: 'B', edited: 1 },
          ],
          1,
        ],
        ['A'],
      ],
    ],
  },
  {
    title: 'Reorder tabs by ID',
    method: 'indexOf + splice',
    minutes: 4,
    tip: 'splice changes the list itself. The first number gives the starting spot. The second says how many items to remove. Anything after that goes into the gap.',
    example: 'const tabs = ["Home", "Help"]\ntabs.splice(1, 0, "Cart")\ntabs  // ["Home", "Cart", "Help"]',
    predictionUse: 'A user closes a tab. The underline needs to follow tab D to its new spot.',
    readCode: 'In splice(1, 1), the first number is a position. The second is how many tabs to remove.',
    recall: 'What’s the new position of tab D?',
    snippet: 'const tabs = ["A", "B", "C", "D"];\ntabs.splice(1, 1);\ntabs.indexOf("D")',
    choices: ['1', '3', '2'],
    correct: 2,
    explain:
      'Position 1 is B because counting starts at 0. Taking out B leaves A, C and D. Now D sits at position 2.',
    useCase: 'When someone drags a tab, it should land just before the tab under the pointer.',
    prompt:
      'Move the tab named drag just before the tab named target. Return a new array and keep the other tabs in order. Each tab has a unique ID. If either ID is missing or both match, return an unchanged copy.',
    steps: [
      ['Check that the copy contains both A and D.', '["A", "B", "C", "D"]'],
      ['Lift A out of the copy.', '["B", "C", "D"]'],
      ['Find D again because removing A shifted the tabs left.', 'D moved from position 3 to 2'],
      ['Put A at position 2 without removing D.', '["B", "C", "A", "D"]'],
    ],
    params: ['tabs', 'drag', 'target'],
    starter: '// On a copy, remove drag before finding the drop spot.',
    hint: 'Check the IDs first. Remove drag with splice on a copy. Use indexOf(target) on the shorter list. Insert drag there with 0 as the number to remove.',
    solution: `const copy = [...tabs];
const from = copy.indexOf(drag);
if (from === -1 || drag === target || !copy.includes(target)) {
  return copy;
}
copy.splice(from, 1);
copy.splice(copy.indexOf(target), 0, drag);
return copy;`,
    why: 'Taking A out moves D one spot left. Using D’s old position would put A after D. Finding D again puts A just before it.',
    caseLabels: [
      'Drag to the right',
      'Drag to the left',
      'The tab is already in place',
      'A tab is dropped on itself',
      'The dragged tab is missing',
      'The target tab is missing',
      'There are no tabs',
    ],
    cases: [
      [
        [['A', 'B', 'C', 'D'], 'A', 'D'],
        ['B', 'C', 'A', 'D'],
      ],
      [
        [['A', 'B', 'C'], 'C', 'A'],
        ['C', 'A', 'B'],
      ],
      [
        [['A', 'B'], 'A', 'B'],
        ['A', 'B'],
      ],
      [
        [['A', 'B', 'C'], 'A', 'A'],
        ['A', 'B', 'C'],
      ],
      [
        [['A', 'B'], 'X', 'A'],
        ['A', 'B'],
      ],
      [
        [['A', 'B'], 'A', 'X'],
        ['A', 'B'],
      ],
      [[[], 'A', 'B'], []],
    ],
  },
  {
    title: 'Toggle a selection',
    method: 'Set + for…of',
    minutes: 3,
    tip: 'A Set keeps each ID once. Use has to check for an ID, delete to remove it and add to put it at the end.',
    example: 'const tags = new Set(["Red", "Blue"])\ntags.add("Red")\nArray.from(tags)  // ["Red", "Blue"]',
    predictionUse: 'A filter bar shows selected tags. Someone clears tag A and picks it again.',
    readCode: 'Read [...ids] as “copy the selected IDs into a list in the order the Set gives them.”',
    recall: 'In what order will the tags appear?',
    snippet: 'const ids = new Set(["A", "B"]);\nids.delete("A");\nids.add("A");\n[...ids]',
    choices: ['["A", "B"]', '["B", "A"]', '["B"]'],
    correct: 1,
    explain: 'Removing A leaves B. Adding A again puts it at the end, so the bar shows B followed by A.',
    useCase: 'A photo picker shows a strip of chosen images. A tap should add a photo or take it out.',
    prompt:
      'Return the new selection as an array. Start with the unique IDs in selected and process clicks in order, including repeats. Remove an ID if selected or add it last. No clicks means no change in order.',
    steps: [
      ['Start with the two selected photos.', '["A", "B"]'],
      ['Tap A to remove it.', '["B"]'],
      ['Tap C to add it after B.', '["B", "C"]'],
      ['Tap A again to add it at the end.', '["B", "C", "A"]'],
    ],
    params: ['selected', 'clicks'],
    starter: '// Check the selection after each click.',
    hint: 'Use new Set(selected) to remember the chosen photos. For each ID in clicks, check has before you remove or add it. Use [...active] to turn the result into an array.',
    solution: `const active = new Set(selected);
for (const id of clicks) {
  if (active.has(id)) active.delete(id);
  else active.add(id);
}
return [...active];`,
    why: 'Each tap starts with the previous selection. A was removed on the first tap, so tapping it again puts it after C.',
    caseLabels: [
      'A photo gets picked again',
      'No selection and no taps',
      'Keep the original choice when no one taps',
      'Two taps on the same photo cancel out',
      'Clear both choices and pick one again',
      'A new selection goes at the end',
    ],
    cases: [
      [
        [
          ['A', 'B'],
          ['A', 'C', 'A'],
        ],
        ['B', 'C', 'A'],
      ],
      [[[], []], []],
      [[['A'], []], ['A']],
      [[[], ['X', 'X']], []],
      [
        [
          ['B', 'A'],
          ['B', 'A', 'A'],
        ],
        ['A'],
      ],
      [
        [[], ['Z', 'A', 'Z', 'Z']],
        ['A', 'Z'],
      ],
    ],
  },
  {
    title: 'Keep separate counts',
    method: 'closures',
    minutes: 3,
    tip: 'A closure is a function that remembers a value from where you made it. Each button can remember its own count between taps.',
    example:
      'function makeCounter() {\n  let taps = 0\n  return () => ++taps\n}\nconst tap = makeCounter()\ntap()  // 1\ntap()  // 2',
    predictionUse:
      'Two buttons show tap counts. Someone taps the first button twice and then the second button once.',
    readCode: 'Read () => ++n as “when called, add 1 to n, then give back the new number.”',
    recall: 'Which count appears after each tap?',
    snippet:
      'const make = () => { let n = 0; return () => ++n };\nconst a = make(), b = make();\n[a(), a(), b()]',
    choices: ['[1, 2, 1]', '[1, 2, 3]', '[0, 1, 0]'],
    correct: 0,
    explain:
      'Each call to make starts a separate n at 0. The two calls to a give 1 and 2. The first call to b gives 1.',
    useCase:
      'A two-player scoreboard has a button for each player. Giving one player a point should leave the other score alone.',
    prompt:
      'Return an array of scores in the order of taps. Write a function that makes a counter for each side, "left" and "right". Start both at 0 and record each tapped side’s score after adding 1. Return [] for no taps.',
    steps: [
      ['Start each player at zero.', 'left = 0, right = 0'],
      ['Tap left and record its first point.', '[1]'],
      ['Tap right and record its first point.', '[1, 1]'],
      ['Tap left again and record its second point.', '[1, 1, 2]'],
    ],
    params: ['taps'],
    starter: '// Make both counters before the first tap.',
    hint: 'Inside makeCounter, use let n = 0. Return a function that adds 1 and gives back the new count. Make both counters before you go through taps.',
    solution: `const makeCounter = () => {
  let n = 0;
  return () => ++n;
};
const buttons = { left: makeCounter(), right: makeCounter() };
return taps.map(side => buttons[side]());`,
    why: 'The left button remembers its first point while the right player scores. Making a new counter for every tap would reset the score each time.',
    caseLabels: [
      'Left scores again after right',
      'No one scores',
      'Only the right player scores',
      'Each player keeps a separate score',
    ],
    cases: [
      [[['left', 'right', 'left']], [1, 1, 2]],
      [[[]], []],
      [[['right', 'right', 'right']], [1, 2, 3]],
      [[['right', 'left', 'right', 'left', 'left']], [1, 1, 2, 2, 3]],
    ],
  },
  {
    title: 'Load a byline',
    method: 'async + Promise.all',
    minutes: 4,
    async: true,
    tip: 'An async function returns a promise, which stands for a result you can wait for. Use await Promise.all to get all the results in order.',
    example:
      'const title = async id => "Post " + id\nconst posts = await Promise.all([2, 1].map(title))\nposts.join(" / ")  // "Post 2 / Post 1"',
    predictionUse:
      'A product card loads two measurements, doubles each for a larger print and displays them together with a dash.',
    readCode: 'Read await Promise.all as “wait for every result before moving on to the next line.”',
    recall: 'What text will the card show?',
    snippet:
      'const read = async n => n * 2;\nconst xs = await Promise.all([3, 1].map(read));\nxs.join("-")',
    choices: ['"2-6"', '"[object Promise]-[object Promise]"', '"6-2"'],
    correct: 2,
    explain:
      'The two calls double 3 and 1 to get 6 and 2. Promise.all keeps that order. The dash in join("-") gives you "6-2".',
    useCase: 'Readers should see the writers in credit order, even if some names take longer to load.',
    prompt:
      'Return the names for ids joined by a comma and a space. Use an async function and Promise.all to read names[id] locally in order, including repeats. Keep empty names but use "Guest" for missing or null names. Return "" for no IDs.',
    steps: [
      ['Look up the first ID in names.', 'b → "Sam"'],
      ['Look up the second ID.', 'a → "Lee"'],
      ['Use Guest for c because it has no name.', '["Sam", "Lee", "Guest"]'],
      ['Join the names in ID order with a comma and a space.', '"Sam, Lee, Guest"'],
    ],
    params: ['ids', 'names'],
    starter: '// Look up each name, wait for all of them, then join.',
    hint: 'Read names[id] directly without calling the network. Use ?? "Guest" to keep empty names. Pass ids.map(read) to Promise.all and wait for the names before joining them.',
    solution: `const read = async id => names[id] ?? "Guest";
const authors = await Promise.all(ids.map(read));
return authors.join(", ");`,
    why: 'Each lookup gives you a promise. Promise.all waits for all three names and keeps them in ID order, so Sam appears first even if Lee finishes sooner.',
    caseLabels: [
      'The final author is missing',
      'There are no authors',
      'An author appears twice',
      'The first name is null',
      'An empty name stays empty',
    ],
    cases: [
      [[['b', 'a', 'c'], { a: 'Lee', b: 'Sam' }], 'Sam, Lee, Guest'],
      [[[], {}], ''],
      [[['a', 'a'], { a: 'Jo' }], 'Jo, Jo'],
      [[['a', 'b'], { a: null, b: 'Ari' }], 'Guest, Ari'],
      [[['a', 'b'], { a: '', b: 'Bo' }], ', Bo'],
    ],
  },
];
