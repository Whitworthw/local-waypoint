const lessons = [
  {
    title: 'Extract labels',
    method: 'map',
    minutes: 2,
    useCase:
      'A search page needs one tab per result. Each label must stay with its tab, even if the label is blank.',
    prompt:
      'Return a new array of labels from results in order. Keep repeated labels and empty strings. Return [] for no results.',
    params: ['results'],
    starter: '// Read one label from each result.',
    hint: 'Use map on results. For each result, return result.label. Return the new list that map builds.',
    solution: 'return results.map(result => result.label);',
    why: 'Each result gets one spot. Keeping a blank label stops the next label from sliding onto the wrong tab.',
    steps: [
      ['Read the first label and put it in the first spot.', '["Maps"]'],
      ['Put the second label next so the tabs stay in order.', '["Maps", "News"]'],
    ],
    caseLabels: [
      'Two results become two tabs',
      'There are no results',
      'Two tabs share a label',
      'An empty label still takes a spot',
    ],
    cases: [
      [[[{ label: 'Maps' }, { label: 'News' }]], ['Maps', 'News']],
      [[[]], []],
      [[[{ label: 'All' }, { label: 'All' }]], ['All', 'All']],
      [[[{ label: '' }, { label: 'Top', id: 7 }]], ['', 'Top']],
    ],
  },
  {
    title: 'Keep active cards',
    method: 'filter + map',
    minutes: 2,
    useCase:
      'The “Active only” switch hides inactive cards. The list needs the names of the cards still on screen.',
    prompt:
      'Return a new array of labels for cards where card.active is true. Skip false or missing values for active. Keep repeated and empty labels in order. Return [] if none match.',
    params: ['cards'],
    starter: '// Check each card before reading its label.',
    hint: 'Use filter to check card.active === true. Then use map to read card.label from each card you kept.',
    solution: `return cards
  .filter(card => card.active === true)
  .map(card => card.label);`,
    why: 'Two cards can share a name. Check each card while you can still see its active setting.',
    steps: [
      ['Skip A because its active setting is false.', 'A → false → skip'],
      ['Keep B because its active setting is true.', 'B → true → keep'],
      ['Collect just the label of the card you kept.', '["B"]'],
    ],
    caseLabels: [
      'Only the second card is active',
      'There are no cards',
      'No card is marked active',
      'Two active cards share a label',
      'An active card has an empty label',
    ],
    cases: [
      [
        [
          [
            { label: 'A', active: false },
            { label: 'B', active: true },
          ],
        ],
        ['B'],
      ],
      [[[]], []],
      [[[{ label: 'A' }, { label: 'B', active: false }]], []],
      [
        [
          [
            { label: 'Y', active: true },
            { label: 'X', active: true },
            { label: 'Y', active: true },
          ],
        ],
        ['Y', 'X', 'Y'],
      ],
      [[[{ label: '', active: true }]], ['']],
    ],
  },
  {
    title: 'Add up scores',
    method: 'reduce',
    minutes: 2,
    useCase: 'A quiz shows one total at the top. Both bonus points and penalties count.',
    prompt:
      'Add up scores and return one number. Include negative numbers, zeros and decimals. Return 0 if scores is empty.',
    params: ['scores'],
    starter: '// Start at 0 and add each score.',
    hint: 'Give reduce a starting total of 0. At each step, add the next score to the total and return the new total.',
    solution: 'return scores.reduce((total, score) => total + score, 0);',
    why: 'Each step starts with the total from the last step. With no scores to add, you keep the starting 0.',
    steps: [
      ['Start at zero and add the first score.', '0 + 4 = 4'],
      ['Add 7 to the total so far.', '4 + 7 = 11'],
      ['Add the final score.', '11 + 2 = 13'],
      ['Return the total as one number.', '13'],
    ],
    caseLabels: [
      'Add all three rounds',
      'The quiz has no scores',
      'Penalties cancel the bonus',
      'The only score is zero',
      'Points include decimals and a penalty',
    ],
    cases: [
      [[[4, 7, 2]], 13],
      [[[]], 0],
      [[[-2, -2, 4]], 0],
      [[[0]], 0],
      [[[1.5, 1.5, -7]], -4],
    ],
  },
  {
    title: 'Count by kind',
    method: 'reduce',
    minutes: 3,
    useCase:
      'Search filters show how many links, images and videos you can open. Each filter needs its own count.',
    prompt:
      'Return an object that counts results by kind. Each kind is "image", "link" or "video". Include only the kinds you find. Return {} if results is empty.',
    params: ['results'],
    starter: '// Add 1 to the count for each result’s kind.',
    hint: 'Start reduce with {}. Read counts[kind] and use ?? 0 if the count is missing. Add 1, save the count and return counts.',
    solution: `return results.reduce((counts, { kind }) => {
  counts[kind] = (counts[kind] ?? 0) + 1;
  return counts;
}, {});`,
    why: 'Each kind gets its own count. A second link adds to the link count and leaves the image count alone.',
    steps: [
      ['Start the link count at 1 for the first result.', '{link: 1}'],
      ['Give the image its own count.', '{link: 1, image: 1}'],
      ['Add one more link. Leave out video because none appeared.', '{link: 2, image: 1}'],
    ],
    caseLabels: [
      'Two links and one image',
      'There are no results',
      'One video',
      'Three images in a row',
      'One result of each kind',
    ],
    cases: [
      [[[{ kind: 'link' }, { kind: 'image' }, { kind: 'link' }]], { link: 2, image: 1 }],
      [[[]], {}],
      [[[{ kind: 'video' }]], { video: 1 }],
      [[[{ kind: 'image' }, { kind: 'image' }, { kind: 'image' }]], { image: 3 }],
      [[[{ kind: 'image' }, { kind: 'link' }, { kind: 'video' }]], { image: 1, link: 1, video: 1 }],
    ],
  },
  {
    title: 'Sort scores safely',
    method: 'sort',
    minutes: 2,
    useCase:
      'A quiz lets you switch between scores by date and scores by value. You need to keep the date order.',
    prompt:
      'Return a new array of scores from lowest to highest. Keep repeats, negative numbers and decimals. Leave scores unchanged. Return [] if scores is empty.',
    params: ['scores'],
    starter: '// Copy the scores before sorting them.',
    hint: 'Make a copy with [...scores]. Give sort the rule (a, b) => a - b. A negative result puts a before b.',
    solution: 'return [...scores].sort((a, b) => a - b);',
    why: 'On its own, sort reads numbers as text and puts 10 before 2. Subtraction puts the smaller number first. Sorting the copy protects the old order.',
    steps: [
      ['Copy the scores to keep the original order safe.', '[10, 2, 1]'],
      ['Compare 10 with 2. A positive difference puts 2 first.', '10 - 2 = 8'],
      ['Place 1 before both because it is the smallest.', '[1, 2, 10]'],
    ],
    caseLabels: [
      'Put 2 before 10',
      'There are no scores',
      'Keep ties and include negative scores',
      'Only one score',
      'Decimal and negative scores',
    ],
    cases: [
      [[[10, 2, 1]], [1, 2, 10]],
      [[[]], []],
      [[[7, -2, 7, 0]], [-2, 0, 7, 7]],
      [[[3]], [3]],
      [[[1.5, 0.5, -10]], [-10, 0.5, 1.5]],
    ],
  },
  {
    title: 'Insert a tab',
    method: 'slice + splice',
    minutes: 3,
    useCase: 'A browser opens a new tab beside the current one. All the old tabs should stay open.',
    prompt:
      'Return a copy of tabs with tab inserted at index. Count from 0 and assume index is valid. An index equal to the list length puts tab last. Keep all existing tabs in order, including repeats.',
    params: ['tabs', 'index', 'tab'],
    starter: '// Copy the tabs before making room for a new one.',
    hint: 'Use tabs.slice() to copy the list. Call splice on the copy. Give it the position, 0 tabs to remove and the new tab.',
    solution: `const copy = tabs.slice();
copy.splice(index, 0, tab);
return copy;`,
    why: 'With a removal count of 0, splice slides the old tabs over. It returns [] because nothing came out. Return the edited copy.',
    steps: [
      ['Copy the two tabs so the original list stays safe.', '["A", "C"]'],
      ['Find position 1 by counting from 0. C sits there now.', '0 → A     1 → C'],
      ['Insert B before C. Keep both old tabs.', '["A", "B", "C"]'],
    ],
    caseLabels: [
      'Open a tab in the middle',
      'Open the first tab',
      'Insert at the front',
      'Insert after the last tab',
      'All three tabs share a name',
    ],
    cases: [
      [
        [['A', 'C'], 1, 'B'],
        ['A', 'B', 'C'],
      ],
      [[[], 0, 'A'], ['A']],
      [
        [['B', 'C'], 0, 'A'],
        ['A', 'B', 'C'],
      ],
      [
        [['A', 'B'], 2, 'C'],
        ['A', 'B', 'C'],
      ],
      [
        [['A', 'A'], 1, 'A'],
        ['A', 'A', 'A'],
      ],
    ],
  },
  {
    title: 'Move one item',
    method: 'splice',
    minutes: 4,
    useCase: 'Dragging a song to a new spot in a playlist should slide the other songs over to make room.',
    prompt:
      'Move one song to a new spot in the playlist. Start at “from” and finish at “to” in a new array, keeping the other songs in order. Both positions must be whole numbers from 0 through the last spot. Return an unchanged copy for equal or invalid positions.',
    params: ['items', 'from', 'to'],
    starter: '// Check both positions before moving anything in the copy.',
    hint: 'Check that both positions exist and pass Number.isInteger. On a copy, use splice(from, 1) to lift out one item. Use splice(to, 0, item) to put it back.',
    solution: `const copy = [...items];
const valid = i => Number.isInteger(i) && i >= 0 && i < copy.length;
if (!valid(from) || !valid(to)) return copy;
const [item] = copy.splice(from, 1);
copy.splice(to, 0, item);
return copy;`,
    why: 'Taking A out slides B and C left. The new spot for A is already its final position, so use “to” as given.',
    steps: [
      ['Check that positions 0 and 2 exist in the copy.', '0 → A     1 → B     2 → C'],
      ['Lift A out of position 0. The other songs slide left.', '["B", "C"]'],
      ['Put A at its final position, 2. That is after C.', '["B", "C", "A"]'],
    ],
    caseLabels: [
      'Move the first song to the end',
      'Move the last song to the front',
      'Two songs share a name',
      'The song stays in place',
      'The playlist is empty',
      'The start is before the first song',
      'The drop is past the last song',
      'The start is between two positions',
      'The drop is before the first song',
      'The drop is between two positions',
      'The start is past the last song',
    ],
    cases: [
      [
        [['A', 'B', 'C'], 0, 2],
        ['B', 'C', 'A'],
      ],
      [
        [['A', 'B', 'C'], 2, 0],
        ['C', 'A', 'B'],
      ],
      [
        [['A', 'A', 'B'], 1, 2],
        ['A', 'B', 'A'],
      ],
      [
        [['A', 'B'], 1, 1],
        ['A', 'B'],
      ],
      [[[], 0, 1], []],
      [
        [['A', 'B'], -1, 0],
        ['A', 'B'],
      ],
      [
        [['A', 'B'], 0, 2],
        ['A', 'B'],
      ],
      [
        [['A', 'B'], 0.5, 1],
        ['A', 'B'],
      ],
      [
        [['A', 'B', 'C'], 0, -1],
        ['A', 'B', 'C'],
      ],
      [
        [['A', 'B', 'C'], 0, 1.5],
        ['A', 'B', 'C'],
      ],
      [
        [['A', 'B'], 2, 0],
        ['A', 'B'],
      ],
    ],
  },
  {
    title: 'Swap two cards',
    method: 'destructuring',
    minutes: 3,
    useCase:
      'A designer wants two cards in a grid to trade places. The rest of the layout should stay put.',
    prompt:
      'Return a copy of cards with positions a and b swapped. Keep every other card in place. Positions must be whole numbers from 0 through the last spot. Return an unchanged copy for equal or invalid positions.',
    params: ['cards', 'a', 'b'],
    starter: '// Read both cards before changing either spot.',
    hint: 'Check that a and b are whole numbers from 0 through the last position. Make a copy. Read the cards at b and a, then put them into spots a and b.',
    solution: `const copy = [...cards];
const valid = i => Number.isInteger(i) && i >= 0 && i < copy.length;
if (!valid(a) || !valid(b)) return copy;
[copy[a], copy[b]] = [copy[b], copy[a]];
return copy;`,
    why: 'JavaScript reads both cards on the right side of the equals sign first. That saves A before C takes its spot.',
    steps: [
      ['Find positions 0 and 2 in the copy.', '0 → A     1 → B     2 → C'],
      ['Read both cards in reverse order before writing either one.', '["C", "A"]'],
      ['Put C at 0 and A at 2. Leave B alone.', '["C", "B", "A"]'],
    ],
    caseLabels: [
      'Swap the first and last cards',
      'There are no cards',
      'Two cards look alike',
      'Both positions are the same',
      'A position is past the last card',
      'A position is negative',
      'A position falls between cards',
      'The first position is past the last card',
      'The second position is negative',
      'The first position falls between cards',
    ],
    cases: [
      [
        [['A', 'B', 'C'], 0, 2],
        ['C', 'B', 'A'],
      ],
      [[[], 0, 0], []],
      [
        [['A', 'A', 'B'], 2, 1],
        ['A', 'B', 'A'],
      ],
      [
        [['A', 'B'], 1, 1],
        ['A', 'B'],
      ],
      [
        [['A', 'B'], 0, 2],
        ['A', 'B'],
      ],
      [
        [['A', 'B'], -1, 1],
        ['A', 'B'],
      ],
      [
        [['A', 'B'], 1, 0.5],
        ['A', 'B'],
      ],
      [
        [['A', 'B'], 2, 0],
        ['A', 'B'],
      ],
      [
        [['A', 'B'], 0, -1],
        ['A', 'B'],
      ],
      [
        [['A', 'B'], 0.5, 1],
        ['A', 'B'],
      ],
    ],
  },
  {
    title: 'Wrap a carousel',
    method: 'remainder',
    minutes: 3,
    useCase:
      'In a gallery, Next on the last photo goes to the first. Previous on the first goes to the last.',
    prompt:
      'Return the position after moving delta steps from current. Count from 0 and wrap as many times as needed. Positive steps move forward and negative steps move back. Return -1 if items is empty.',
    params: ['items', 'current', 'delta'],
    starter: '// Check for an empty gallery before counting steps.',
    hint: 'Let n be the number of photos. Handle an empty list first. Add current and delta. Use % n to skip full laps. If the result is negative, add n.',
    solution: `const n = items.length;
if (n === 0) return -1;
const position = current + delta;
return ((position % n) + n) % n;`,
    why: 'JavaScript keeps the minus sign in -1 % 3. Adding 3 takes you to the last photo. A final % 3 also keeps forward moves inside the gallery.',
    steps: [
      ['Start at 0 and step back once.', '0 + (-1) = -1'],
      ['Skip full laps of three photos. The result is still negative.', '-1 % 3 = -1'],
      ['Add three to reach the last photo.', '-1 + 3 = 2'],
      ['Return the position of photo C, counting from 0.', '2'],
    ],
    caseLabels: [
      'Go back from the first photo',
      'Go forward from the last photo',
      'Go back more than one lap',
      'The gallery is empty',
      'There is only one photo',
      'Two full laps with repeated photos',
      'Go forward more than one lap',
    ],
    cases: [
      [[['A', 'B', 'C'], 0, -1], 2],
      [[['A', 'B', 'C'], 2, 1], 0],
      [[['A', 'B', 'C'], 1, -8], 2],
      [[[], 0, 1], -1],
      [[['A'], 0, -3], 0],
      [[['A', 'A', 'B'], 2, 6], 2],
      [[['A', 'B', 'C', 'D'], 2, 9], 3],
    ],
  },
  {
    title: 'Build the results list',
    method: 'Set + filter + map',
    minutes: 4,
    useCase:
      'Search combines results from several lists. A hidden result should never block a visible copy from appearing.',
    prompt:
      'Return a new array with the first visible label for each ID in results, in order. Skip hidden rows but include rows with no hidden setting. Keep ID 0 and matching labels from different IDs. Return [] if nothing is visible.',
    params: ['results'],
    starter: '// Save an ID only after you keep a visible row.',
    hint: 'Use a Set to remember IDs you kept. In filter, skip hidden rows and IDs already in the Set. Add each ID you keep. Then use map to read the labels.',
    solution: `const seen = new Set();
return results.filter(row => {
  if (row.hidden || seen.has(row.id)) return false;
  seen.add(row.id);
  return true;
}).map(row => row.label);`,
    why: 'Check visibility before saving the ID. If the first row is hidden, a later row with that ID can still appear.',
    steps: [
      ['Keep A because it is the first visible result for ID 1.', 'ID 1 → A'],
      ['Skip B because you already kept a row with ID 1.', 'ID 1 → B → skip'],
      ['Keep C because ID 2 is new.', 'ID 1 → A     ID 2 → C'],
      ['Return the labels in the order you kept them.', '["A", "C"]'],
    ],
    caseLabels: [
      'Two rows share an ID',
      'There are no results',
      'A hidden copy comes before a visible copy',
      'ID 0 and two matching labels',
      'Every result is hidden',
      'IDs are text and one repeats',
    ],
    cases: [
      [
        [
          [
            { id: 1, label: 'A' },
            { id: 1, label: 'B' },
            { id: 2, label: 'C' },
          ],
        ],
        ['A', 'C'],
      ],
      [[[]], []],
      [
        [
          [
            { id: 1, label: 'A', hidden: true },
            { id: 1, label: 'B' },
          ],
        ],
        ['B'],
      ],
      [
        [
          [
            { id: 0, label: 'A' },
            { id: 2, label: 'A' },
          ],
        ],
        ['A', 'A'],
      ],
      [[[{ id: 2, label: 'A', hidden: true }]], []],
      [
        [
          [
            { id: 'b', label: 'B' },
            { id: 'a', label: 'A' },
            { id: 'b', label: 'C' },
          ],
        ],
        ['B', 'A'],
      ],
    ],
  },
];
