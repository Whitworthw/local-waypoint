// Lookup tables, two pointers, sliding window, stacks and binary search.
export default [
  {
    id: 'first-repeat',
    title: 'The first repeated badge',
    pattern: 'lookup',
    level: 1,
    minutes: 10,
    fn: 'firstRepeat',
    params: [['badges', 'number[]']],
    out: 'number',
    prompt: [
      'People scan a badge at the door. `badges` lists the badge numbers in the order of the scans.',
      'Return the first badge number that shows up for a second time. Return `-1` if every badge was scanned once.',
    ],
    limits: ['0 to 100,000 scans', 'Badge numbers are whole numbers from 1 to 1,000,000,000'],
    cases: [
      [[[4, 7, 9, 7, 4]], 7, 'The second 7 comes before the second 4.'],
      [[[1, 2, 3]], -1],
      [[[]], -1],
      [[[5, 5]], 5],
      [[[1, 2, 3, 4, 1]], 1],
      [[[3, 1, 2, 2, 1, 3]], 2],
      [[[1000000000, 8, 1000000000]], 1000000000],
    ],
    show: 2,
    big: '() => [Array.from({ length: 100000 }, (_, i) => i + 1)]',
    ask: [
      ['If two badges repeat, which one counts?', 'The one whose second scan comes first.', true],
      ['Can the list be empty?', 'Yes. Return -1 then.', true],
      ['Are the badge numbers sorted?', 'No, they come in the order people walk in.', true],
      ['Which door is it?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'What would you write down if you stood at the door with a notepad?',
      'For each badge, you need a fast answer to one question: have I seen it before?',
      'Keep a set. If the badge is in it, return the badge. Otherwise add it.',
    ],
    js: `function firstRepeat(badges) {
  const seen = new Set()
  for (const badge of badges) {
    if (seen.has(badge)) return badge
    seen.add(badge)
  }
  return -1
}`,
    py: `def first_repeat(badges):
    seen = set()
    for badge in badges:
        if badge in seen:
            return badge
        seen.add(badge)
    return -1`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'One pass, and each check in the set takes about the same time.',
    },
    follow: [
      'What if you can’t use extra memory?',
      'Compare each badge with all earlier ones. That’s O(n²) time, so I’d only do it for short lists.',
    ],
  },
  {
    id: 'two-charges',
    title: 'Two charges that explain the total',
    pattern: 'lookup',
    level: 1,
    minutes: 12,
    fn: 'findCharges',
    params: [
      ['charges', 'number[]'],
      ['total', 'number'],
    ],
    out: 'number[]',
    prompt: [
      'A customer writes to support: “Two charges on my statement add up to `total`. What are they?” `charges` lists the amounts in the order they were booked. Refunds are negative.',
      'Return the positions of two different charges that add up to `total`, as `[earlier, later]`. Positions count from 0. Return `[]` if no two charges fit.',
      'If several pairs fit, choose the pair whose later charge was booked first. If there’s still a choice, take the smallest earlier position.',
    ],
    limits: [
      '0 to 200,000 charges',
      'Amounts and the total are whole numbers from -1,000,000,000 to 1,000,000,000',
    ],
    cases: [
      [[[20, 45, 15, 30], 60], [1, 2], '45 + 15 = 60. The single 30 can’t be used twice.'],
      [[[2, 6, 4, 8], 10], [1, 2], '2 + 8 fits too, but 6 + 4 is complete one charge earlier.'],
      [[[30, 10, 5], 60], [], 'There’s only one 30.'],
      [
        [[30, 30], 60],
        [0, 1],
      ],
      [[[3, 3, 7], 10], [0, 2], 'Both 3s fit, so the earlier one counts.'],
      [
        [[-5, 12, 4, 17], 12],
        [0, 3],
      ],
      [
        [[0, 8, 0], 0],
        [0, 2],
      ],
      [[[], 5], []],
      [[[1, 2, 3], 7], []],
    ],
    show: 3,
    big: '() => [Array.from({ length: 200000 }, (_, i) => (i === 150000 ? -7 : i === 199999 ? 8 : 2 * i + 10)), 1]',
    ask: [
      [
        'Can I use the same charge twice?',
        'No. You need two different positions, but the amounts can be equal.',
        true,
      ],
      ['Can amounts be negative?', 'Yes. Refunds are negative.', true],
      [
        'What if more than one pair fits?',
        'Take the one that’s complete first when you read from the start.',
        true,
      ],
      ['Which bank is it?', 'Any bank. It doesn’t change the task.', false],
    ],
    hints: [
      'Stop at one charge. Exactly one other amount would complete the total.',
      'Remember the amounts you’ve passed, together with their positions, so that you can ask for the missing one directly.',
      'For each charge, work out total minus charge and look it up. If it’s there, you’re done. If not, store this charge, but never replace a position that’s already stored.',
    ],
    js: `function findCharges(charges, total) {
  const firstAt = new Map()
  for (let i = 0; i < charges.length; i++) {
    const missing = total - charges[i]
    if (firstAt.has(missing)) return [firstAt.get(missing), i]
    if (!firstAt.has(charges[i])) firstAt.set(charges[i], i)
  }
  return []
}`,
    py: `def find_charges(charges, total):
    first_at = {}
    for i, charge in enumerate(charges):
        if total - charge in first_at:
            return [first_at[total - charge], i]
        first_at.setdefault(charge, i)
    return []`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'I read the list once, and each lookup takes constant time on average. In the worst case I remember every charge.',
    },
    follow: [
      'What if the charges were sorted and memory was tight?',
      'I’d start with one pointer at each end. If the sum is too small, I move the left one up, and if it’s too big, I move the right one down. That needs no map.',
    ],
  },
  {
    id: 'same-boxes',
    title: 'Boxes with the same contents',
    pattern: 'lookup',
    level: 2,
    minutes: 18,
    fn: 'groupBoxes',
    params: [['boxes', 'string[][]']],
    out: 'number[][]',
    prompt: [
      'A warehouse wants to print one label design for all boxes with the same contents. `boxes[i]` lists the items in box `i` in the order they were packed. An item that was packed twice is listed twice.',
      'Two boxes belong together if they hold the same items in the same amounts. The packing order doesn’t matter.',
      'Return the groups as lists of box positions, counted from 0. Positions rise inside each group, and the groups are ordered by their first box.',
    ],
    limits: ['0 to 40,000 boxes', '0 to 20 items in a box', 'Item names have 1 to 20 lowercase letters'],
    cases: [
      [
        [[['cup', 'pen'], ['pen'], ['pen', 'cup']]],
        [[0, 2], [1]],
        'Boxes 0 and 2 were packed in a different order.',
      ],
      [
        [
          [
            ['pen', 'pen', 'cup'],
            ['cup', 'cup', 'pen'],
            ['pen', 'cup', 'pen'],
          ],
        ],
        [[0, 2], [1]],
        'Box 1 has the same kinds of items, but in other amounts.',
      ],
      [[[]], []],
      [[[[], ['pen'], []]], [[0, 2], [1]], 'Two empty boxes have the same contents.'],
      [
        [
          [
            ['ab', 'c'],
            ['a', 'bc'],
          ],
        ],
        [[0], [1]],
      ],
      [[[['pen'], ['pen', 'pen']]], [[0], [1]]],
      [
        [[['mug'], ['cap'], ['mug'], ['cap']]],
        [
          [0, 2],
          [1, 3],
        ],
      ],
      [
        [
          [
            ['mug', 'cap'],
            ['cap', 'pen'],
            ['pen', 'mug'],
            ['cap', 'mug'],
            ['pen', 'cap'],
          ],
        ],
        [[0, 3], [1, 4], [2]],
      ],
    ],
    show: 2,
    big: `() => {
      const word = (n) => 'item' + String.fromCharCode(97 + (n % 26), 97 + (Math.floor(n / 26) % 26), 97 + (Math.floor(n / 676) % 26))
      return [Array.from({ length: 40000 }, (_, i) => (i % 10 === 9 ? ['pen', word(i - 9), 'cup'] : ['cup', word(i), 'pen', ...(i >= 17576 ? [word(Math.floor(i / 17576)) + 'x'] : [])]))]
    }`,
    ask: [
      [
        'Do amounts count, or only the kinds of items?',
        'Amounts count. Two pens and one pen are different contents.',
        true,
      ],
      ['What about empty boxes?', 'They can happen, and they form one group.', true],
      [
        'How big are the boxes?',
        'Small, at most 20 items. But there can be tens of thousands of boxes.',
        true,
      ],
      ['How large are the labels?', 'That’s for the print team. It doesn’t matter here.', false],
    ],
    hints: [
      'You don’t want to compare each box with all the others. What could you compute from one box alone?',
      'Give each box a signature that comes out the same for the same contents, whatever the order.',
      'Sort a copy of the items and join them with a character that never appears in a name. Use that text as a key, and collect the positions under it in the order you meet them.',
    ],
    js: `function groupBoxes(boxes) {
  const groups = new Map()
  boxes.forEach((items, i) => {
    const key = [...items].sort().join(',')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(i)
  })
  return [...groups.values()]
}`,
    py: `from collections import defaultdict

def group_boxes(boxes):
    groups = defaultdict(list)
    for i, items in enumerate(boxes):
        groups[tuple(sorted(items))].append(i)
    return list(groups.values())`,
    cost: {
      time: 'O(n · k log k)',
      space: 'O(n · k)',
      why: 'With n boxes of up to k items, I sort each small box once. I never compare boxes with each other, and the keys hold all the items.',
    },
    follow: [
      'What if one box could hold a million items?',
      'I’d count the items instead of sorting all of them, then sort only the different names and build the key from names and counts. For few kinds of items that’s much cheaper.',
    ],
  },
  {
    id: 'invoice-run',
    title: 'The longest unbroken invoice run',
    pattern: 'lookup',
    level: 2,
    minutes: 20,
    fn: 'longestRun',
    params: [['invoices', 'number[]']],
    out: 'number[]',
    prompt: [
      'An auditor gets a pile of invoice numbers in no particular order. Some were scanned more than once.',
      'Find the longest run of numbers without a gap, such as 1040, 1041, 1042. The numbers don’t have to be next to each other in the pile.',
      'Return the run as `[first, last]`. If two runs are equally long, return the one with the smaller numbers. Return `[]` for an empty pile.',
    ],
    limits: [
      '0 to 100,000 scans',
      'Invoice numbers are whole numbers from 1 to 1,000,000,000',
      'Aim for better than O(n log n) time',
    ],
    cases: [
      [[[1042, 1040, 1007, 1041, 1008]], [1040, 1042], 'Three in a row. 1007 and 1008 are only two.'],
      [[[9, 10, 5, 6]], [5, 6], 'Both runs have two numbers, so the smaller one wins.'],
      [[[]], []],
      [[[7]], [7, 7]],
      [[[4, 3, 5, 3, 4, 4]], [3, 5], 'Repeated scans don’t make a run longer.'],
      [[[20, 21, 22, 1, 2, 3]], [1, 3]],
      [[[9, 10, 11, 2]], [9, 11]],
      [[[8, 6, 7, 1, 2, 3, 4]], [1, 4]],
      [[[12, 12, 12, 30, 31]], [30, 31]],
      [
        [[9, 2, 12, 9, 8, 11]],
        [8, 9],
        'The run that you find first isn’t always the one with the smaller numbers.',
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 100000 }, (_, i) => { const n = (i * 7919) % 100000; return n < 90000 ? n + 1000 : n + 500000 })]',
    ask: [
      ['Do repeated numbers count twice?', 'No. A second scan adds nothing.', true],
      ['Is the pile sorted?', 'No.', true],
      ['Which run wins a tie?', 'The one with the smaller numbers.', true],
      ['Who is the auditor?', 'It makes no difference to your solution.', false],
    ],
    hints: [
      'If you could ask “is this number in the pile?” for free, how would you follow a run?',
      'Put everything in a set. Then make sure that you walk along each run only once.',
      'A run starts at a number whose predecessor is missing. Only from those numbers, step upward until a number is missing. Keep the longest run, and on a tie the smaller start.',
    ],
    js: `function longestRun(invoices) {
  const known = new Set(invoices)
  let best = []
  let bestLength = 0
  for (const first of known) {
    if (known.has(first - 1)) continue
    let last = first
    while (known.has(last + 1)) last++
    const length = last - first + 1
    if (length > bestLength || (length === bestLength && first < best[0])) {
      best = [first, last]
      bestLength = length
    }
  }
  return best
}`,
    py: `def longest_run(invoices):
    known = set(invoices)
    best = []
    best_length = 0
    for first in known:
        if first - 1 in known:
            continue
        last = first
        while last + 1 in known:
            last += 1
        length = last - first + 1
        if length > best_length or (length == best_length and first < best[0]):
            best = [first, last]
            best_length = length
    return best`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'The inner loop looks scary, but it only runs from the start of a run. So each number is visited a constant number of times.',
    },
    follow: [
      'Would you ever sort instead?',
      'Yes, if memory matters more than speed, or if the pile is nearly sorted anyway. Sorting is O(n log n), and then one pass finds the runs.',
    ],
  },
  {
    id: 'exact-stretches',
    title: 'Stretches that explain the difference',
    pattern: 'lookup',
    level: 2,
    minutes: 22,
    fn: 'countStretches',
    params: [
      ['changes', 'number[]'],
      ['target', 'number'],
    ],
    out: 'number',
    prompt: [
      'A stock count is off by exactly `target` units. `changes` holds the daily change in stock. It can be positive, negative or zero.',
      'The mistake could be any stretch of one or more days in a row whose changes add up to `target`. Return how many such stretches there are.',
      'Stretches that overlap count separately, and so do stretches with the same numbers on different days.',
    ],
    limits: [
      '0 to 200,000 days',
      'Each change is a whole number from -10,000 to 10,000',
      '`target` is a whole number from -1,000,000,000 to 1,000,000,000',
    ],
    cases: [
      [[[3, -1, 2, 1, -1], 3], 2, 'Day 0 alone, and days 2 to 3 (2 + 1).'],
      [[[0, 0], 0], 3, 'Each day alone, and both days together.'],
      [[[], 0], 0, 'There has to be at least one day.'],
      [[[5], 5], 1],
      [[[1, 2, 3], 7], 0],
      [[[2, -2, 2, -2], 0], 4],
      [[[-1, -1, 1], -1], 3],
      [[[2, 2, 2, 2], 4], 3],
      [[[4, -4, 4], 4], 3],
    ],
    show: 3,
    big: '() => [Array.from({ length: 200000 }, (_, i) => ((i * 7919 + (i >> 3) * 31) % 201) - 100), 150]',
    ask: [
      ['Can changes be negative?', 'Yes. Stock goes in and out.', true],
      [
        'Do overlapping stretches count separately?',
        'Yes, each start and end counts as its own stretch.',
        true,
      ],
      [
        'Can `target` be 0?',
        'Yes. Then you count stretches that cancel out, but never an empty one.',
        true,
      ],
      ['What products are in stock?', 'That doesn’t matter here.', false],
    ],
    hints: [
      'A window that grows and shrinks won’t work, because a longer stretch can have a smaller sum. What about running totals?',
      'The sum of a stretch is the running total at its end minus the running total just before its start.',
      'Keep a count of each running total so far, starting with one 0 for “before the first day”. For each day, add the change, then add the count of (running total minus target) to the answer, then record the new total.',
    ],
    js: `function countStretches(changes, target) {
  const seen = new Map([[0, 1]])
  let total = 0
  let count = 0
  for (const change of changes) {
    total += change
    count += seen.get(total - target) ?? 0
    seen.set(total, (seen.get(total) ?? 0) + 1)
  }
  return count
}`,
    py: `from collections import defaultdict

def count_stretches(changes, target):
    seen = defaultdict(int)
    seen[0] = 1
    total = count = 0
    for change in changes:
        total += change
        count += seen.get(total - target, 0)
        seen[total] += 1
    return count`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'I go through the days once with one lookup and one update each. The map can hold a different running total for every day.',
    },
    follow: [
      'What if you needed the longest such stretch instead of the count?',
      'Then I’d store the first position of each running total instead of how often it came up. At each day, the stretch from that first position is the longest one that ends there.',
    ],
  },
  {
    id: 'even-channels',
    title: 'The longest even stretch',
    pattern: 'lookup',
    level: 3,
    minutes: 30,
    fn: 'longestEven',
    params: [['contacts', 'string']],
    out: 'number',
    prompt: [
      'A support team logs each customer contact as one letter: `c` for chat, `e` for email and `p` for phone. `contacts` is the log in order.',
      'The team lead wants to train a new hire on a stretch in which all three channels come up equally often.',
      'Return the length of the longest stretch of neighboring contacts with the same number of `c`, `e` and `p`. Return 0 if there is none.',
    ],
    limits: ['0 to 200,000 letters', 'Only the letters `c`, `e` and `p`'],
    cases: [
      [['ccepe'], 3, 'The stretch `cep` has one of each. The full log has only one phone call.'],
      [['cceeppc'], 6, 'Two of each, either at the start or at the end.'],
      [[''], 0],
      [['ccee'], 0, 'Phone never comes up, so no stretch is even.'],
      [['cep'], 3],
      [['cepcep'], 6],
      [['ceccpepe'], 6],
      [['ppppcep'], 3],
      [['e'.repeat(10) + 'c'.repeat(11) + 'p'.repeat(20) + 'c'.repeat(10)], 0],
      [['eepcpccpe'], 9],
    ],
    show: 3,
    big: "() => ['ccep'.repeat(25000) + 'c'.repeat(900) + 'pe'.repeat(900) + 'ccep'.repeat(24000)]",
    ask: [
      [
        'Is an empty stretch even?',
        'It has length 0, which is what you return when nothing else fits.',
        true,
      ],
      ['Do I need the position too?', 'No, only the length.', true],
      ['Can other letters appear?', 'No, only these three.', true],
      ['How long is a typical call?', 'Interesting for the team, but not for this task.', false],
    ],
    hints: [
      'Start with two channels. How could one number tell you that both came up equally often since some earlier point?',
      'The counts themselves don’t matter, only their differences. If the differences are the same at two points, everything between them is even.',
      'Track chat minus email and chat minus phone. Store the first position where each pair of differences came up, starting with 0 and 0 before the first letter. When a pair comes back, the distance to its first position is a candidate.',
    ],
    js: `function longestEven(contacts) {
  const count = { c: 0, e: 0, p: 0 }
  const firstAt = new Map([['0,0', 0]])
  let best = 0
  for (let i = 0; i < contacts.length; i++) {
    count[contacts[i]]++
    const key = count.c - count.e + ',' + (count.c - count.p)
    if (firstAt.has(key)) best = Math.max(best, i + 1 - firstAt.get(key))
    else firstAt.set(key, i + 1)
  }
  return best
}`,
    py: `def longest_even(contacts):
    count = {'c': 0, 'e': 0, 'p': 0}
    first_at = {(0, 0): 0}
    best = 0
    for i, channel in enumerate(contacts, 1):
        count[channel] += 1
        key = (count['c'] - count['e'], count['c'] - count['p'])
        if key in first_at:
            best = max(best, i - first_at[key])
        else:
            first_at[key] = i
    return best`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'Each letter costs one update and one lookup. I store at most one position for each point in the log.',
    },
    follow: [
      'How does this grow with more channels?',
      'With k channels I’d keep k minus 1 differences as the key. Building the key costs O(k) for each letter, so it’s O(n · k) in total.',
    ],
  },
  {
    id: 'close-gaps',
    title: 'Close the gaps in the schedule',
    pattern: 'pointers',
    level: 1,
    minutes: 10,
    fn: 'closeGaps',
    params: [['slots', 'number[]']],
    out: 'number[]',
    prompt: [
      'A clinic stores one day as a list of slots. Each slot holds a patient number, or `0` if the appointment was canceled.',
      'Move all patients forward so that there are no gaps between them. Their order stays the same, and all the zeros end up at the end.',
      'Change `slots` itself without making a second list, then return it.',
    ],
    limits: ['0 to 100,000 slots', 'Patient numbers are whole numbers from 1 to 1,000,000'],
    cases: [
      [[[4, 0, 7, 0, 9]], [4, 7, 9, 0, 0]],
      [[[0, 3, 0, 1, 2]], [3, 1, 2, 0, 0], 'Patient 3 stays ahead of patient 1.'],
      [[[]], []],
      [[[5, 6]], [5, 6]],
      [[[0]], [0]],
      [[[0, 0, 8]], [8, 0, 0]],
      [[[8, 0, 0, 0, 8, 6]], [8, 8, 6, 0, 0, 0]],
    ],
    show: 2,
    ask: [
      ['Does the order of the patients matter?', 'Yes, it has to stay the same.', true],
      ['May I build a new list?', 'Try without one. Change the list you get.', true],
      ['Can the same patient have two slots?', 'Yes. Treat them like any other slots.', true],
      ['When does the clinic open?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Picture the finished list. Where does the first patient you meet belong?',
      'Use two positions: one reads every slot, the other marks where the next patient goes.',
      'Read from left to right. When you find a patient, swap them into the marked position and move the mark one step on. Zeros drift to the end by themselves.',
    ],
    js: `function closeGaps(slots) {
  let next = 0
  for (let i = 0; i < slots.length; i++) {
    if (slots[i] === 0) continue
    ;[slots[next], slots[i]] = [slots[i], slots[next]]
    next++
  }
  return slots
}`,
    py: `def close_gaps(slots):
    next_free = 0
    for i in range(len(slots)):
        if slots[i] != 0:
            slots[next_free], slots[i] = slots[i], slots[next_free]
            next_free += 1
    return slots`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'One pass over the slots, with at most one swap for each of them. I only need the two positions.',
    },
    follow: [
      'Why not just delete the zeros from the list and add them at the end?',
      'Deleting from the middle shifts everything behind it, so many deletions can add up to O(n²). The swap touches only two slots.',
    ],
  },
  {
    id: 'mirror-voucher',
    title: 'Vouchers that read both ways',
    pattern: 'pointers',
    level: 2,
    minutes: 18,
    fn: 'acceptsVoucher',
    params: [['code', 'string']],
    out: 'boolean',
    prompt: [
      'A shop prints voucher codes that read the same from left to right and from right to left, so a scanner can’t get the direction wrong.',
      'An old scanner sometimes adds one extra character somewhere in the code.',
      'Return `true` if `code` reads the same both ways as it is, or after you remove exactly one character. Otherwise return `false`.',
    ],
    limits: ['1 to 200,000 characters', 'Lowercase letters and digits only'],
    cases: [
      [['k7x7k'], true, 'It’s fine as it is.'],
      [['ab4cba'], true, 'Remove the 4.'],
      [['abcdeba'], false, 'Inside `ab…ba` there’s `cde`, and one removal can’t fix that.'],
      [['m'], true],
      [['m5'], true],
      [['m56'], false],
      [['abbab'], true],
      [['babba'], true],
      [['aabab'], false],
      [['rrsrsrr'], true],
      [['ddcdcdcd'], true],
    ],
    show: 3,
    big: "() => ['a'.repeat(99997) + 'bac' + 'a'.repeat(99998)]",
    ask: [
      ['Is a code that’s already fine accepted?', 'Yes. The extra character is optional.', true],
      ['Do capitals matter?', 'There are none, only lowercase letters and digits.', true],
      ['Could two characters be extra?', 'No, one at most.', true],
      ['How much is the voucher worth?', 'It doesn’t matter for the check.', false],
    ],
    hints: [
      'Compare the outer characters and move inward. What do you know when two of them differ?',
      'At the first difference, one of those two characters must be the extra one. That leaves only two options.',
      'Move inward while the ends match. At the first mismatch, check the part without the left character and the part without the right one. If either reads the same both ways, accept the code.',
    ],
    js: `function acceptsVoucher(code) {
  const mirrored = (left, right) => {
    while (left < right) {
      if (code[left++] !== code[right--]) return false
    }
    return true
  }
  let left = 0
  let right = code.length - 1
  while (left < right && code[left] === code[right]) {
    left++
    right--
  }
  return mirrored(left + 1, right) || mirrored(left, right - 1)
}`,
    py: `def accepts_voucher(code):
    def mirrored(left, right):
        while left < right:
            if code[left] != code[right]:
                return False
            left += 1
            right -= 1
        return True

    left, right = 0, len(code) - 1
    while left < right and code[left] == code[right]:
        left += 1
        right -= 1
    return mirrored(left + 1, right) or mirrored(left, right - 1)`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'I walk inward once and then check the inner part at most twice. All I store is a few positions.',
    },
    follow: [
      'What if up to k characters could be extra?',
      'Branching at every mismatch could double the work each time. I’d switch to dynamic programming: find the fewest removals for each part of the code and compare that with k.',
    ],
  },
  {
    id: 'widest-banner',
    title: 'The biggest banner between two posts',
    pattern: 'pointers',
    level: 2,
    minutes: 20,
    fn: 'largestBanner',
    params: [['posts', 'number[]']],
    out: 'number',
    prompt: [
      'Posts stand in a row, one meter apart. `posts[i]` is the height of post `i` in meters.',
      'You hang one rectangular banner between two posts. It reaches from one post to the other and from the ground up to the top of the shorter one. Posts in between don’t get in the way.',
      'Return the largest possible area in square meters. Return 0 if there are fewer than two posts.',
    ],
    limits: ['0 to 200,000 posts', 'Heights are whole numbers from 0 to 10,000'],
    cases: [
      [[[2, 6, 3, 5, 1]], 10, 'Posts 1 and 3 are 2 meters apart, and the shorter one is 5 meters high.'],
      [[[9, 1, 1, 1, 9, 20]], 45, 'Far apart beats tall: 5 meters wide and 9 high.'],
      [[[]], 0],
      [[[8]], 0],
      [[[4, 4]], 4],
      [[[0, 0, 0]], 0],
      [[[1, 50, 50, 1]], 50],
      [[[1, 2, 3, 4, 5]], 6],
      [[[5, 1, 1, 1, 1, 4, 9, 9]], 35],
      [[[1, 9, 8, 2, 1, 7, 3, 1]], 28],
    ],
    show: 2,
    big: '() => [Array.from({ length: 200000 }, (_, i) => 1 + ((i * 7919 + (i >> 4)) % 9973))]',
    ask: [
      ['Do posts in between block the banner?', 'No, it hangs in front of them.', true],
      [
        'Can the banner be tilted?',
        'No. Its top edge is level, so the shorter post sets the height.',
        true,
      ],
      ['Can a post have height 0?', 'Yes. Then a banner on it has no area.', true],
      ['What’s printed on the banner?', 'Whatever you like. It doesn’t affect the area.', false],
    ],
    hints: [
      'Start with the widest banner. What would make a narrower one better?',
      'With one pointer at each end, moving the taller post inward can never help, because the shorter one still limits the height.',
      'Work out the area for the two outer posts and remember the best. Then move the pointer at the shorter post one step inward, and repeat until the pointers meet.',
    ],
    js: `function largestBanner(posts) {
  let left = 0
  let right = posts.length - 1
  let best = 0
  while (left < right) {
    best = Math.max(best, (right - left) * Math.min(posts[left], posts[right]))
    if (posts[left] < posts[right]) left++
    else right--
  }
  return best
}`,
    py: `def largest_banner(posts):
    left, right = 0, len(posts) - 1
    best = 0
    while left < right:
        best = max(best, (right - left) * min(posts[left], posts[right]))
        if posts[left] < posts[right]:
            left += 1
        else:
            right -= 1
    return best`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'Each step rules out one post for good, so there are at most n steps. I only keep two positions and the best area.',
    },
    follow: [
      'How do you know that you never skip the best pair?',
      'When I drop the shorter post, every other partner for it is closer, and the height can’t go above that post. So all its remaining banners are no bigger than the one I just measured.',
    ],
  },
  {
    id: 'three-entries',
    title: 'Three entries behind the gap',
    pattern: 'pointers',
    level: 2,
    minutes: 25,
    fn: 'findTrios',
    params: [
      ['amounts', 'number[]'],
      ['gap', 'number'],
    ],
    out: 'number[][]',
    prompt: [
      'The books are off by `gap`. The accountant suspects that exactly three entries were booked twice.',
      'Find every combination of three entries in `amounts` that adds up to `gap`. The entries must be at three different positions, but their amounts can be equal.',
      'Return each combination of amounts only once, however many positions it could come from. The order of the combinations and the order inside them don’t matter.',
    ],
    limits: [
      '0 to 3,000 entries',
      'At most 1,000 combinations',
      'Amounts and the gap are whole numbers from -10,000,000 to 10,000,000',
    ],
    cases: [
      [
        [[4, -1, -3, 2, 1, -1], 0],
        [
          [-3, -1, 4],
          [-3, 1, 2],
          [-1, -1, 2],
        ],
        '4, -1 and -3 work with either -1, but that’s still one combination.',
      ],
      [
        [[5, 5, 5, 1, 9], 15],
        [
          [5, 5, 5],
          [1, 5, 9],
        ],
      ],
      [[[1, 2], 3], [], 'You need three entries.'],
      [[[], 0], []],
      [[[0, 0, 0, 0], 0], [[0, 0, 0]]],
      [[[1, 1, 2, 2, 3, 3], 6], [[1, 2, 3]], 'There are only two 2s, so 2 + 2 + 2 doesn’t work.'],
      [
        [[-2, 4, 0, -2, 2], 0],
        [
          [-2, -2, 4],
          [-2, 0, 2],
        ],
      ],
      [[[10, 3, 2], 15], [[2, 3, 10]]],
      [[[1, 2, 4, 8], 20], []],
      [[[-5, -4, -1, 0], -10], [[-5, -4, -1]]],
      [
        [[4, -2, -4, -3, -1, -1, 3], -3],
        [
          [-4, -3, 4],
          [-4, -2, 3],
        ],
      ],
    ],
    show: 3,
    compare: 'deep',
    big: '() => { let x = 7; return [Array.from({ length: 3000 }, () => (x = (x * 48271) % 2147483647) % 10000000 - 5000000), 1234567] }',
    ask: [
      [
        'Can I use one entry twice?',
        'No. Two equal amounts are fine if they’re at different positions.',
        true,
      ],
      ['Should I return positions or amounts?', 'Amounts. Each combination once.', true],
      [
        'Does the output order matter?',
        'No, neither the order of the combinations nor the order inside one.',
        true,
      ],
      ['Which accounting tool do they use?', 'It doesn’t matter for the task.', false],
    ],
    hints: [
      'If one entry is fixed, what’s left is a question about two entries.',
      'Sort first. Then two pointers can find all pairs for a fixed entry, and equal amounts sit next to each other, so repeats are easy to skip.',
      'Fix each amount in turn, but skip it if it equals the one before. Put pointers right after it and at the end. Move the left one if the sum is too small and the right one if it’s too big. After a match, store it and move on past equal amounts.',
    ],
    js: `function findTrios(amounts, gap) {
  const sorted = [...amounts].sort((a, b) => a - b)
  const trios = []
  for (let i = 0; i < sorted.length - 2; i++) {
    if (i > 0 && sorted[i] === sorted[i - 1]) continue
    let left = i + 1
    let right = sorted.length - 1
    while (left < right) {
      const sum = sorted[i] + sorted[left] + sorted[right]
      if (sum < gap) left++
      else if (sum > gap) right--
      else {
        trios.push([sorted[i], sorted[left], sorted[right]])
        left++
        while (left < right && sorted[left] === sorted[left - 1]) left++
        right--
      }
    }
  }
  return trios
}`,
    py: `def find_trios(amounts, gap):
    amounts = sorted(amounts)
    trios = []
    for i, first in enumerate(amounts):
        if i > 0 and first == amounts[i - 1]:
            continue
        rest = gap - first
        left, right = i + 1, len(amounts) - 1
        while left < right:
            pair = amounts[left] + amounts[right]
            if pair < rest:
                left += 1
            elif pair > rest:
                right -= 1
            else:
                trios.append([first, amounts[left], amounts[right]])
                left += 1
                while left < right and amounts[left] == amounts[left - 1]:
                    left += 1
                right -= 1
    return trios`,
    cost: {
      time: 'O(n²)',
      space: 'O(n)',
      why: 'Sorting is the cheap part. For each fixed entry, the two pointers cross the rest of the list once. The extra memory is the sorted copy.',
    },
    follow: [
      'What about four entries?',
      'I’d fix one more entry with another loop around this one, so it becomes O(n³). The rule for skipping equal neighbors stays the same.',
    ],
  },
  {
    id: 'resin-model',
    title: 'Resin on the relief model',
    pattern: 'pointers',
    level: 3,
    minutes: 30,
    fn: 'resinNeeded',
    params: [['heights', 'number[]']],
    out: 'number',
    prompt: [
      'A model maker builds a landscape from a single row of blocks. `heights[i]` is the height of column `i`, and every column is 1 cm wide and 1 cm deep.',
      'Then clear resin is poured over the row until it can’t hold any more. Resin stays only where there’s a wall at least as high as its surface on both sides. At the two open ends, it runs off.',
      'Return how many cubic centimeters of resin stay on the model.',
    ],
    limits: ['0 to 200,000 columns', 'Heights are whole numbers from 0 to 10,000'],
    cases: [
      [[[3, 0, 2, 0, 4]], 7, 'The surface is level with the 3 on the left: 3 + 1 + 3.'],
      [[[0, 3, 0, 1, 0, 2, 0]], 5, 'Between 3 and 2, the resin stands 2 high. At the ends it runs off.'],
      [[[]], 0],
      [[[1, 2, 3]], 0],
      [[[3, 2, 1]], 0],
      [[[5, 5]], 0],
      [[[4, 1, 3, 1, 2, 1, 4]], 12],
      [[[5, 2, 1, 2, 1, 5]], 14],
      [[[2, 0, 5, 1, 3]], 4],
      [[[6, 0, 3, 0, 1]], 4],
    ],
    show: 2,
    big: '() => [Array.from({ length: 200000 }, (_, i) => (i * 7919 + (i >> 5) * 13) % 9973)]',
    ask: [
      ['Does resin stay at the ends?', 'No, there’s no wall beyond the first and last column.', true],
      ['Can it seep through the blocks?', 'No.', true],
      [
        'Can a column have height 0?',
        'Yes. That’s an empty spot on the base, and the base is tight.',
        true,
      ],
      [
        'How long does the resin take to dry?',
        'Long enough for a coffee, but it doesn’t affect the answer.',
        false,
      ],
    ],
    hints: [
      'Look at a single column. What decides how high the resin stands above it?',
      'It’s the lower one of two walls: the highest on the left and the highest on the right. You can know the lower one before you know both.',
      'Put a pointer at each end and keep the highest wall seen from each side. Move the side with the lower wall inward. For each column you pass, add the difference between that wall and the column.',
    ],
    js: `function resinNeeded(heights) {
  let left = 0
  let right = heights.length - 1
  let leftWall = 0
  let rightWall = 0
  let total = 0
  while (left <= right) {
    if (leftWall <= rightWall) {
      leftWall = Math.max(leftWall, heights[left])
      total += leftWall - heights[left++]
    } else {
      rightWall = Math.max(rightWall, heights[right])
      total += rightWall - heights[right--]
    }
  }
  return total
}`,
    py: `def resin_needed(heights):
    left, right = 0, len(heights) - 1
    left_wall = right_wall = total = 0
    while left <= right:
        if left_wall <= right_wall:
            left_wall = max(left_wall, heights[left])
            total += left_wall - heights[left]
            left += 1
        else:
            right_wall = max(right_wall, heights[right])
            total += right_wall - heights[right]
            right -= 1
    return total`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'Each step finishes one column and never comes back to it. I keep two positions, two walls and the total.',
    },
    follow: [
      'Is there a simpler version that you’d write first?',
      'Yes. I’d store the highest wall on the left and on the right for every column in two lists, then add up the differences. It’s O(n) time as well, but it needs O(n) memory.',
    ],
  },
  {
    id: 'busiest-stretch',
    title: 'The best days for the launch team',
    pattern: 'window',
    level: 1,
    minutes: 12,
    fn: 'busiestStart',
    params: [
      ['signups', 'number[]'],
      ['days', 'number'],
    ],
    out: 'number',
    prompt: [
      '`signups` holds the net number of new members for each day. On a bad day, more people leave than join, so it can be negative.',
      'Find the stretch of exactly `days` days in a row with the highest total. Return the position of its first day, counted from 0.',
      'On a tie, return the earliest start. Return `-1` if the list is shorter than `days`.',
    ],
    limits: [
      '0 to 200,000 days in the list',
      '`days` is a whole number from 1 to 200,000',
      'Each value is a whole number from -10,000 to 10,000',
    ],
    cases: [
      [[[2, 5, 1, 4, 4], 2], 3, '4 + 4 = 8 is the highest total for two days.'],
      [[[3, 3, 3], 2], 0, 'Both stretches have the same total, so the earlier one wins.'],
      [[[1, 2], 3], -1],
      [[[-4, -2, -6], 1], 1, 'Every total is negative. -2 is still the highest.'],
      [[[], 1], -1],
      [[[7], 1], 0],
      [[[1, 2, 3], 3], 0],
      [[[5, -9, 6, 0], 2], 2],
      [[[9, 0, 0, 5, 5, 5], 3], 3],
    ],
    show: 3,
    big: '() => [Array.from({ length: 200000 }, (_, i) => ((i * 7919 + (i >> 4) * 17) % 2001) - 1000), 100000]',
    ask: [
      ['Can the numbers be negative?', 'Yes, when more people leave than join.', true],
      ['What if two stretches tie?', 'Return the earlier start.', true],
      ['Can `days` be longer than the list?', 'Yes. Return -1 then.', true],
      ['What does a membership cost?', 'It’s not part of this task.', false],
    ],
    hints: [
      'Compare the total of days 0 to 6 with the total of days 1 to 7. How much of the work is the same?',
      'When the stretch moves by one day, only one day leaves and one day joins.',
      'Add up the first stretch. Then, for each next day, add the new value and subtract the one that drops out. Remember the start whenever the total is strictly higher than the best so far.',
    ],
    js: `function busiestStart(signups, days) {
  if (days > signups.length) return -1
  let total = 0
  for (let i = 0; i < days; i++) total += signups[i]
  let best = total
  let start = 0
  for (let i = days; i < signups.length; i++) {
    total += signups[i] - signups[i - days]
    if (total > best) {
      best = total
      start = i - days + 1
    }
  }
  return start
}`,
    py: `def busiest_start(signups, days):
    if days > len(signups):
        return -1
    total = best = sum(signups[:days])
    start = 0
    for i in range(days, len(signups)):
        total += signups[i] - signups[i - days]
        if total > best:
            best = total
            start = i - days + 1
    return start`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'Each day is added once and subtracted at most once, no matter how long the stretch is.',
    },
    follow: [
      'What if the numbers arrive live, one per day?',
      'I’d keep the last `days` values in a ring buffer plus their total. Each new value replaces the oldest one, so an update is constant time.',
    ],
  },
  {
    id: 'fresh-playlist',
    title: 'The longest stretch without a repeat',
    pattern: 'window',
    level: 2,
    minutes: 18,
    fn: 'longestFresh',
    params: [['songs', 'number[]']],
    out: 'number',
    prompt: [
      'A radio station logs the song number of everything it plays. Listeners like it when nothing repeats for a while.',
      '`songs` is the log in order. Return the length of the longest stretch of songs in a row in which no song appears twice.',
    ],
    limits: ['0 to 100,000 songs', 'Song numbers are whole numbers from 1 to 1,000,000,000'],
    cases: [
      [[[4, 8, 4, 9, 8]], 3, '8, 4, 9 has no repeat, and 4, 9, 8 hasn’t either.'],
      [[[6, 6, 6]], 1],
      [[[]], 0],
      [[[1, 2, 3]], 3],
      [[[1, 2, 2, 1]], 2, 'The two 2s can’t be in the same stretch, so the first 1 is gone already.'],
      [[[5, 1, 2, 5, 3, 4]], 5],
      [[[1, 2, 3, 2, 1, 4, 5]], 5],
      [[[7, 8, 9, 9, 7, 8, 9, 10]], 4],
      [[[3, 3, 1, 2]], 3],
      [[[3, 2, 2, 4, 4, 2]], 2],
    ],
    show: 2,
    big: '() => [Array.from({ length: 100000 }, (_, i) => (i === 60000 ? 30001 : i + 1))]',
    ask: [
      [
        'Do the songs have to be next to each other in the log?',
        'Yes, it’s one stretch without gaps.',
        true,
      ],
      ['Can the log be empty?', 'Yes. Return 0.', true],
      ['Do you want the songs or the length?', 'Only the length.', true],
      ['What kind of music is it?', 'All kinds. It doesn’t matter here.', false],
    ],
    hints: [
      'Say your stretch is fine and the next song breaks it. Do you really have to start over?',
      'You only have to drop songs from the front until the earlier copy is out.',
      'Remember the last position of each song. When a song is already inside the stretch, move the start to just after that position. The start never moves back. Measure the length at every step.',
    ],
    js: `function longestFresh(songs) {
  const lastAt = new Map()
  let start = 0
  let best = 0
  for (let i = 0; i < songs.length; i++) {
    const last = lastAt.get(songs[i]) ?? -1
    start = Math.max(start, last + 1)
    lastAt.set(songs[i], i)
    best = Math.max(best, i - start + 1)
  }
  return best
}`,
    py: `def longest_fresh(songs):
    last_at = {}
    start = best = 0
    for i, song in enumerate(songs):
        start = max(start, last_at.get(song, -1) + 1)
        last_at[song] = i
        best = max(best, i - start + 1)
    return best`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'I touch each song once, with one lookup and one update. The map grows with the number of different songs.',
    },
    follow: [
      'What if each song may appear up to twice?',
      'I’d keep a count for each song inside the stretch. When a count goes above two, I move the start forward and lower counts until it’s two again.',
    ],
  },
  {
    id: 'goal-days',
    title: 'The shortest way to the goal',
    pattern: 'window',
    level: 2,
    minutes: 20,
    fn: 'fewestDays',
    params: [
      ['sales', 'number[]'],
      ['goal', 'number'],
    ],
    out: 'number',
    prompt: [
      'A sales team wants to know how fast it has ever reached a goal. `sales[i]` is the number of sales on day `i`.',
      'Return the smallest number of days in a row with a total of at least `goal`. Return 0 if no stretch gets there.',
    ],
    limits: [
      '0 to 200,000 days',
      'Daily sales are whole numbers from 0 to 10,000',
      '`goal` is a whole number from 1 to 1,000,000,000',
    ],
    cases: [
      [[[3, 1, 4, 6, 2], 10], 2, '4 + 6 reaches 10 in two days.'],
      [[[9, 1, 1, 9], 18], 4, 'The two strong days aren’t next to each other, so all four are needed.'],
      [[[1, 1, 1], 5], 0],
      [[[], 4], 0],
      [[[12, 1], 10], 1],
      [[[2, 2, 2, 2], 8], 4],
      [[[5, 0, 0, 5], 10], 4],
      [[[4, 4, 1, 1, 9, 1], 10], 2],
      [[[1, 1, 1, 1, 7], 7], 1],
    ],
    show: 3,
    big: '() => [Array.from({ length: 200000 }, (_, i) => 1 + ((i * 7919 + (i >> 6)) % 3)), 200000]',
    ask: [
      ['Exactly the goal, or at least the goal?', 'At least.', true],
      ['Can a day be negative?', 'No. Zero is the lowest.', true],
      ['Do the days have to be in a row?', 'Yes.', true],
      ['What does the team sell?', 'It makes no difference.', false],
    ],
    hints: [
      'Once a stretch reaches the goal, making it longer is pointless. What could make it better?',
      'Because no day is negative, adding a day never lowers the total and dropping one never raises it. So a window can grow at the back and shrink at the front.',
      'Add days one by one. As long as the total reaches the goal, note the length and drop the first day. Neither end ever moves back.',
    ],
    js: `function fewestDays(sales, goal) {
  let best = Infinity
  let total = 0
  let start = 0
  for (let end = 0; end < sales.length; end++) {
    total += sales[end]
    while (total >= goal) {
      best = Math.min(best, end - start + 1)
      total -= sales[start++]
    }
  }
  return best === Infinity ? 0 : best
}`,
    py: `def fewest_days(sales, goal):
    best = len(sales) + 1
    total = start = 0
    for end, sold in enumerate(sales):
        total += sold
        while total >= goal:
            best = min(best, end - start + 1)
            total -= sales[start]
            start += 1
    return best if best <= len(sales) else 0`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'There’s a loop inside a loop, but each day enters the window once and leaves it at most once.',
    },
    follow: [
      'What breaks if days can be negative, say because of returns?',
      'Then a longer stretch can have a smaller total, and I can’t shrink safely anymore. I’d use running totals with a deque that keeps them in rising order. That’s still O(n).',
    ],
  },
  {
    id: 'rolling-peaks',
    title: 'Peak load, minute by minute',
    pattern: 'window',
    level: 2,
    minutes: 25,
    fn: 'rollingPeaks',
    params: [
      ['loads', 'number[]'],
      ['size', 'number'],
    ],
    out: 'number[]',
    prompt: [
      'A dashboard shows the highest server load within the last `size` readings. `loads` holds one reading per minute, in order.',
      'Return the highest value for every full window of `size` readings in a row, from the first window to the last. Return `[]` if there are fewer readings than `size`.',
    ],
    limits: [
      '0 to 200,000 readings',
      'Each reading is a whole number from -1,000,000 to 1,000,000',
      '`size` is a whole number from 1 to 200,000',
    ],
    cases: [
      [[[3, 1, 4, 1, 5, 2], 3], [4, 4, 5, 5], 'The windows are 3 1 4, 1 4 1, 4 1 5 and 1 5 2.'],
      [[[5, 4, 3, 2], 2], [5, 4, 3], 'The peak leaves the window at every step.'],
      [[[1, 2], 3], []],
      [[[2], 1], [2]],
      [[[6, 6, 2, 1], 2], [6, 6, 2], 'When the first 6 leaves, the second one is still there.'],
      [
        [[-3, -1, -7], 2],
        [-1, -1],
      ],
      [
        [[9, 8, 1, 1, 1], 3],
        [9, 8, 1],
      ],
      [
        [[4, 6, 2], 1],
        [4, 6, 2],
      ],
      [[[1, 3, 2], 3], [3]],
      [[[], 2], []],
      [
        [[1, -1, -2, 4], 1],
        [1, -1, -2, 4],
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 200000 }, (_, i) => 500000 - 2 * i + (i % 5)), 100000]',
    ask: [
      [
        'What about the first few readings, before a window is full?',
        'Skip them. Only full windows count.',
        true,
      ],
      ['Can readings be negative?', 'Yes. The scale is relative to a normal day.', true],
      ['How large can `size` get?', 'As large as the list, so don’t scan each window again.', true],
      ['Which cloud provider is it?', 'That doesn’t matter here.', false],
    ],
    hints: [
      'A new reading of 5 comes in after a 3. Can that 3 ever be the peak again?',
      'Older and smaller readings can be forgotten. What’s left is always in falling order, with the peak in front.',
      'Keep positions in a queue that’s open at both ends. For each reading, remove smaller or equal ones from the back, then add the new one. Remove the front if it has left the window. Once the window is full, the front is the peak.',
    ],
    js: `function rollingPeaks(loads, size) {
  const queue = [] // positions, with falling loads
  let head = 0
  const peaks = []
  for (let i = 0; i < loads.length; i++) {
    while (queue.length > head && loads[queue.at(-1)] <= loads[i]) queue.pop()
    queue.push(i)
    if (queue[head] <= i - size) head++
    if (i >= size - 1) peaks.push(loads[queue[head]])
  }
  return peaks
}`,
    py: `from collections import deque

def rolling_peaks(loads, size):
    queue = deque()  # positions, with falling loads
    peaks = []
    for i, load in enumerate(loads):
        while queue and loads[queue[-1]] <= load:
            queue.pop()
        queue.append(i)
        if queue[0] <= i - size:
            queue.popleft()
        if i >= size - 1:
            peaks.append(loads[queue[0]])
    return peaks`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'Each reading joins the queue once and leaves it at most once. The size of the window doesn’t change that.',
    },
    follow: [
      'Would a heap work too?',
      'Yes. I’d keep value and position in a max heap and throw away the top while it’s outside the window. It’s O(n log n), a bit slower, but easy to explain.',
    ],
  },
  {
    id: 'shortest-walk',
    title: 'The shortest walk past the shelves',
    pattern: 'window',
    level: 3,
    minutes: 32,
    fn: 'shortestWalk',
    params: [
      ['shelves', 'string[]'],
      ['needed', 'string[]'],
    ],
    out: 'number[]',
    prompt: [
      'A picking robot drives along one aisle. `shelves[i]` names the single item that lies on shelf `i`, and the robot can pick it once.',
      '`needed` holds the items of an order. An item that’s listed twice is needed twice, so it takes two shelves.',
      'Find the shortest stretch of shelves that covers the whole order. Return it as `[first, last]`, with positions counted from 0. On a tie, return the stretch that starts first. Return `[]` if the aisle can’t cover the order.',
    ],
    limits: [
      '0 to 200,000 shelves',
      '1 to 10,000 items in the order',
      'Names have 1 to 20 lowercase letters',
    ],
    cases: [
      [
        [
          ['tea', 'jam', 'rice', 'tea', 'oats', 'jam'],
          ['tea', 'oats', 'jam'],
        ],
        [3, 5],
        'Shelves 3 to 5 hold everything, in a different order than the list.',
      ],
      [
        [
          ['tea', 'jam', 'tea', 'tea'],
          ['tea', 'tea'],
        ],
        [2, 3],
        'The order needs two teas.',
      ],
      [[['tea', 'jam'], ['salt']], []],
      [[[], ['tea']], []],
      [[['tea'], ['tea', 'tea']], []],
      [
        [
          ['jam', 'tea', 'jam', 'tea'],
          ['tea', 'jam'],
        ],
        [0, 1],
        'Three stretches have two shelves. The first one wins.',
      ],
      [
        [['jam', 'jam', 'tea'], ['tea']],
        [2, 2],
      ],
      [
        [
          ['tea', 'tea', 'tea', 'jam', 'salt'],
          ['tea', 'jam', 'salt'],
        ],
        [2, 4],
      ],
      [
        [
          ['jam', 'tea', 'salt', 'jam', 'rice', 'jam', 'tea'],
          ['jam', 'tea', 'jam'],
        ],
        [0, 3],
      ],
      [
        [
          ['tea', 'rice', 'jam', 'rice', 'tea', 'jam', 'rice'],
          ['jam', 'tea', 'rice', 'rice'],
        ],
        [0, 3],
      ],
    ],
    show: 3,
    big: "() => [Array.from({ length: 200000 }, (_, i) => (i === 199999 ? 'honey' : i % 40000 === 1000 ? 'milk' : 'filler' + 'abcdefgh'[i % 8])), ['milk', 'honey', 'milk', 'fillera']]",
    ask: [
      ['If an item is listed twice, do I need two shelves?', 'Yes. Each shelf gives you one.', true],
      ['Does the order of the list matter?', 'No. The robot can pick in any order.', true],
      [
        'Can there be items that aren’t on the list?',
        'Yes, plenty. They only make the stretch longer.',
        true,
      ],
      ['How fast is the robot?', 'Assume a steady speed. Only the number of shelves matters.', false],
    ],
    hints: [
      'Suppose a stretch covers the order. What’s the cheapest way to look for a shorter one?',
      'Grow the stretch at the end until it covers the order, then shrink it from the front while it still does. You need a quick way to know whether it covers everything.',
      'Count what’s still needed for each item, plus one number for all missing pieces. A shelf lowers the count for its item, and it lowers the missing number only if that item was still needed. When nothing is missing, note the stretch, give the first shelf back, and go on.',
    ],
    js: `function shortestWalk(shelves, needed) {
  const need = new Map()
  for (const item of needed) need.set(item, (need.get(item) ?? 0) + 1)
  let missing = needed.length
  let best = []
  let start = 0
  for (let end = 0; end < shelves.length; end++) {
    const item = shelves[end]
    if (need.has(item)) {
      if (need.get(item) > 0) missing--
      need.set(item, need.get(item) - 1) // below 0 means spare ones
    }
    while (missing === 0) {
      if (!best.length || end - start < best[1] - best[0]) best = [start, end]
      const first = shelves[start++]
      if (need.has(first)) {
        need.set(first, need.get(first) + 1)
        if (need.get(first) > 0) missing++
      }
    }
  }
  return best
}`,
    py: `from collections import Counter

def shortest_walk(shelves, needed):
    need = Counter(needed)
    missing = len(needed)
    best = []
    start = 0
    for end, item in enumerate(shelves):
        if item in need:
            if need[item] > 0:
                missing -= 1
            need[item] -= 1  # below 0 means spare ones
        while missing == 0:
            if not best or end - start < best[1] - best[0]:
                best = [start, end]
            first = shelves[start]
            start += 1
            if first in need:
                need[first] += 1
                if need[first] > 0:
                    missing += 1
    return best`,
    cost: {
      time: 'O(n + m)',
      space: 'O(m)',
      why: 'Each of the n shelves enters the stretch once and leaves it at most once. I only store counts for the m items in the order.',
    },
    follow: [
      'What if there are millions of shelves, but only a few carry items from the order?',
      'I’d first collect the positions of the shelves that matter, then run the same window over that short list. The lengths still come from the original positions.',
    ],
  },
  {
    id: 'formula-brackets',
    title: 'Where the formula breaks',
    pattern: 'stack',
    level: 1,
    minutes: 14,
    fn: 'bracketProblem',
    params: [['formula', 'string']],
    out: 'number',
    prompt: [
      'A spreadsheet should show people where a formula goes wrong. Formulas use three kinds of brackets: `()`, `[]` and `{}`. Every opened bracket has to be closed by the same kind, and the one opened last has to be closed first.',
      'Read from left to right. If a closing bracket doesn’t fit, return its position, counted from 0.',
      'If the formula ends while brackets are still open, return the position of the one that was opened last. Return `-1` if everything fits. Ignore all other characters.',
    ],
    limits: ['0 to 100,000 characters'],
    cases: [
      [['=SUM(A1,(B2+C3))'], -1],
      [['(a[1)]'], 4, 'The `)` at position 4 comes while `[` is still open.'],
      [['(a)(b[c]'], 3, 'The bracket at position 3 is never closed.'],
      [[''], -1],
      [['a+b'], -1],
      [[')('], 0],
      [['())'], 2],
      [['{[('], 2],
      [['((x)'], 0],
      [['{(x)+[y]}'], -1],
      [['(]'], 1],
    ],
    show: 3,
    ask: [
      [
        'What if there are several problems?',
        'Return the first one you meet when you read from the left.',
        true,
      ],
      ['Can there be other characters?', 'Yes, letters, digits and signs. Skip them.', true],
      ['Is an empty formula fine?', 'Yes. Return -1.', true],
      ['Do I have to calculate the result?', 'No, you only check the brackets.', false],
    ],
    hints: [
      'When you meet a closing bracket, which open bracket does it belong to?',
      'It has to match the last bracket that’s still open. A pile where you only touch the top gives you exactly that one.',
      'Put the position of each opening bracket on a stack. For a closing one, take the top off and compare the kinds. If the stack is empty or the kinds differ, return the position. At the end, return what’s on top, or -1.',
    ],
    js: `function bracketProblem(formula) {
  const partner = { ')': '(', ']': '[', '}': '{' }
  const open = []
  for (let i = 0; i < formula.length; i++) {
    const ch = formula[i]
    if ('([{'.includes(ch)) open.push(i)
    else if (partner[ch]) {
      if (!open.length || formula[open.pop()] !== partner[ch]) return i
    }
  }
  return open.length ? open.at(-1) : -1
}`,
    py: `def bracket_problem(formula):
    partner = {')': '(', ']': '[', '}': '{'}
    open_at = []
    for i, ch in enumerate(formula):
        if ch in '([{':
            open_at.append(i)
        elif ch in partner:
            if not open_at or formula[open_at.pop()] != partner[ch]:
                return i
    return open_at[-1] if open_at else -1`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'I look at each character once. In the worst case they’re all opening brackets, and then the stack holds all of them.',
    },
    follow: [
      'What if there was only one kind of bracket and you only needed yes or no?',
      'Then a counter is enough. It goes up for an opening bracket and down for a closing one. It must never drop below zero, and it has to end at zero.',
    ],
  },
  {
    id: 'current-folder',
    title: 'Which folder are you in?',
    pattern: 'stack',
    level: 1,
    minutes: 10,
    fn: 'currentFolder',
    params: [['clicks', 'string[]']],
    out: 'string',
    prompt: [
      'A file browser starts in the top folder. `clicks` lists what someone clicked, in order: `up` goes to the folder above, `home` goes back to the top folder, and any other word opens a folder of that name inside the current one.',
      'In the top folder, `up` does nothing.',
      'Return the path of the folder at the end, such as `/docs/plans`. The path of the top folder is `/`.',
    ],
    limits: [
      '0 to 100,000 clicks',
      'Folder names have 1 to 20 lowercase letters or digits',
      'No folder is called `up` or `home`',
    ],
    cases: [
      [[['docs', '2027', 'up', 'plans']], '/docs/plans', '`up` leaves the folder 2027.'],
      [[['up', 'docs']], '/docs', 'There’s nothing above the top folder.'],
      [[[]], '/'],
      [[['docs', 'up']], '/'],
      [[['docs', 'a', 'home', 'img']], '/img'],
      [[['docs', 'up', 'up', 'img']], '/img'],
      [[['img', 'img', 'up']], '/img'],
      [[['a', 'b', 'c', 'up', 'up', 'd']], '/a/d'],
      [[['docs', 'home']], '/'],
    ],
    show: 3,
    ask: [
      ['What happens on `up` in the top folder?', 'Nothing. You stay where you are.', true],
      ['Do I need to check that a folder exists?', 'No. Assume every click works.', true],
      ['Does the path end with a slash?', 'Only the top folder, which is a single slash.', true],
      ['How many files are in the folders?', 'It doesn’t matter. You only follow the clicks.', false],
    ],
    hints: [
      'Which folder does `up` take away: the first one you opened or the last one?',
      'Keep a list of the open folders and only change its end.',
      'For a name, add it to the end. For `up`, remove the last name if there is one. For `home`, empty the list. At the end, join the names with slashes and put one in front.',
    ],
    js: `function currentFolder(clicks) {
  let folders = []
  for (const click of clicks) {
    if (click === 'up') folders.pop()
    else if (click === 'home') folders = []
    else folders.push(click)
  }
  return '/' + folders.join('/')
}`,
    py: `def current_folder(clicks):
    folders = []
    for click in clicks:
        if click == 'up':
            if folders:
                folders.pop()
        elif click == 'home':
            folders.clear()
        else:
            folders.append(click)
    return '/' + '/'.join(folders)`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'Every click changes only the end of the list, so it’s cheap. The list can hold one name for each click.',
    },
    follow: [
      'How would you add a back button?',
      'I’d keep a second stack with the earlier paths. Before each change I push the current path, and back pops the last one. That also undoes `home`, which a single stack can’t do.',
    ],
  },
  {
    id: 'days-until-more',
    title: 'Days until a busier day',
    pattern: 'stack',
    level: 2,
    minutes: 20,
    fn: 'daysUntilMore',
    params: [['orders', 'number[]']],
    out: 'number[]',
    prompt: [
      'An online shop wants to see how long each day’s record lasted. `orders[i]` is the number of orders on day `i`.',
      'For each day, return how many days it took until a day with more orders. Return 0 for a day if that never happened. The same number of orders doesn’t count as more.',
    ],
    limits: ['0 to 200,000 days', 'Orders are whole numbers from 0 to 1,000,000'],
    cases: [
      [[[5, 3, 4, 6, 2]], [3, 1, 1, 0, 0], 'Day 0 had 5 orders. The first day with more is day 3.'],
      [[[4, 4, 5]], [2, 1, 0], 'The second 4 isn’t more than the first.'],
      [[[]], []],
      [[[1]], [0]],
      [[[9, 8, 7]], [0, 0, 0]],
      [[[1, 2, 3]], [1, 1, 0]],
      [[[6, 2, 1, 2, 7]], [4, 3, 1, 1, 0]],
      [[[8, 1, 1, 9, 1, 10]], [3, 2, 1, 2, 1, 0]],
      [[[0, 0, 3, 0]], [2, 1, 0, 0]],
    ],
    show: 2,
    big: '() => [Array.from({ length: 200000 }, (_, i) => (i === 199999 ? 1000000 : 900000 - 2 * i - (i % 2)))]',
    ask: [
      ['Does an equal day count?', 'No, it has to be strictly more.', true],
      ['What if no later day is busier?', 'Put 0 for that day.', true],
      ['Do you want the number of days or the position?', 'The number of days from that day on.', true],
      ['Which day of the week is day 0?', 'It doesn’t matter here.', false],
    ],
    hints: [
      'After a slow week, one busy day answers the question for several earlier days at once. Which ones?',
      'Keep the days that are still waiting. Their orders never rise from the oldest to the newest, so the newest is the first to get its answer.',
      'Go through the days with a stack of waiting positions. While today beats the day on top, take it off and write down the distance. Then put today on the stack. Whoever is left at the end keeps 0.',
    ],
    js: `function daysUntilMore(orders) {
  const waits = new Array(orders.length).fill(0)
  const waiting = [] // positions, orders never rise toward the top
  for (let i = 0; i < orders.length; i++) {
    while (waiting.length && orders[waiting.at(-1)] < orders[i]) {
      const day = waiting.pop()
      waits[day] = i - day
    }
    waiting.push(i)
  }
  return waits
}`,
    py: `def days_until_more(orders):
    waits = [0] * len(orders)
    waiting = []  # positions, orders never rise toward the top
    for i, count in enumerate(orders):
        while waiting and orders[waiting[-1]] < count:
            day = waiting.pop()
            waits[day] = i - day
        waiting.append(i)
    return waits`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'One busy day can clear a lot of the stack, but each day goes on it once and comes off at most once.',
    },
    follow: [
      'What if the list wraps around, so that day 0 comes after the last day?',
      'I’d go through the list twice and take the position modulo the length. In the second round I only settle waiting days and don’t add new ones.',
    ],
  },
  {
    id: 'quote-total',
    title: 'Work out the quote',
    pattern: 'stack',
    level: 2,
    minutes: 25,
    fn: 'quoteTotal',
    params: [['formula', 'string']],
    out: 'number',
    prompt: [
      'In a quote tool, sales people type small formulas such as `3 + 4 * 2`. Work out the result without a built-in evaluator such as `eval`.',
      '`formula` contains whole numbers, spaces and the signs `+`, `-`, `*` and `/`. Multiplication and division come before addition and subtraction. Signs of equal rank are worked out from left to right.',
      'Every division drops the remainder, so 7 / 2 is 3 and `10 - 7 / 2` is 10 - 3.',
    ],
    limits: [
      '1 to 1,000,000 characters',
      'The formula is always valid, without parentheses, negative numbers or division by zero',
      'No number on the way is larger than 1,000,000,000',
    ],
    cases: [
      [['3 + 4 * 2'], 11],
      [['10 - 7 / 2'], 7, '7 / 2 is 3, and 10 - 3 is 7.'],
      [['8 / 3 * 3'], 6, 'From left to right: 8 / 3 is 2, and 2 * 3 is 6.'],
      [['42'], 42],
      [[' 12+ 30 '], 42],
      [['100 - 20 - 5'], 75],
      [['2*3*4-5*6'], -6],
      [['1 - 9 / 2 * 3'], -11],
      [['0 * 5 + 7'], 7],
      [['14 - 3 * 2 + 1'], 9],
    ],
    show: 3,
    big: "() => [Array.from({ length: 40000 }, (_, i) => (i % 89) + ' * ' + (i % 7 + 2) + ' / 3 - ' + (i % 97)).join(' + ')]",
    ask: [
      ['Can there be parentheses?', 'Not in this version.', true],
      ['How does division round?', 'It drops the remainder, so 7 / 2 is 3.', true],
      [
        'Can a number have several digits?',
        'Yes, and there can be spaces anywhere between numbers and signs.',
        true,
      ],
      ['Which currency is the quote in?', 'It makes no difference to the math.', false],
    ],
    hints: [
      'When you’ve read `3 + 4`, can you add already? What do you have to wait for?',
      'Put parts aside that will only be added at the end. Multiplication and division change just the last part.',
      'Read a number, then look at the sign in front of it. For plus or minus, put the number on the stack, negative after a minus. For times or divided by, take the top off, combine the two and put the result back. The part on top can be negative, so drop the remainder toward zero. In Python, `//` rounds down instead. At the end, add up the stack.',
    ],
    js: `function quoteTotal(formula) {
  const parts = []
  let sign = '+'
  let number = 0
  // The extra sign at the end settles the last number.
  for (const ch of formula + '+') {
    if (ch === ' ') continue
    if (ch >= '0' && ch <= '9') {
      number = number * 10 + Number(ch)
      continue
    }
    if (sign === '+') parts.push(number)
    else if (sign === '-') parts.push(-number)
    else if (sign === '*') parts.push(parts.pop() * number)
    else parts.push(Math.trunc(parts.pop() / number))
    sign = ch
    number = 0
  }
  return parts.reduce((sum, part) => sum + part, 0)
}`,
    py: `def quote_total(formula):
    parts = []
    sign = '+'
    number = 0
    # The extra sign at the end settles the last number.
    for ch in formula + '+':
        if ch == ' ':
            continue
        if ch.isdigit():
            number = number * 10 + int(ch)
            continue
        if sign == '+':
            parts.append(number)
        elif sign == '-':
            parts.append(-number)
        elif sign == '*':
            parts.append(parts.pop() * number)
        else:
            parts.append(int(parts.pop() / number))  # // would round down
        sign = ch
        number = 0
    return sum(parts)`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'I read each character once. The stack holds one number for each part that waits to be added.',
    },
    follow: [
      'How would you support parentheses?',
      'At an opening one, I’d put the current parts and the sign aside on a second stack and start fresh. At the closing one, the result inside counts as one number, and I pick up where I left off.',
    ],
  },
  {
    id: 'knitting-row',
    title: 'Write out the knitting row',
    pattern: 'stack',
    level: 2,
    minutes: 22,
    fn: 'writeOut',
    params: [['row', 'string']],
    out: 'string',
    prompt: [
      'Knitting patterns are short. Each stitch is one lowercase letter, such as `k` or `p`. A number in front of parentheses says how often to knit the part inside, so `c2(kp)` means `ckpkp`.',
      'Parts can contain other parts. In `2(k3(p))`, you knit `k3(p)` twice, and that is `kpppkppp`.',
      'Return the row with every stitch written out.',
    ],
    limits: [
      '0 to 10,000 characters',
      'The row is always valid. Every opening parenthesis has a number from 1 to 1,000 in front of it, and numbers appear nowhere else',
      'At most 100 parts inside each other',
      'The result has at most 100,000 stitches',
    ],
    cases: [
      [['c2(kp)'], 'ckpkp', 'The number belongs to the parentheses, so there is only one c.'],
      [['2(k3(p))'], 'kpppkppp'],
      [['12(k)'], 'kkkkkkkkkkkk', 'A number can have more than one digit.'],
      [[''], ''],
      [['kpk'], 'kpk'],
      [['1(k)p'], 'kp'],
      [['3()k'], 'k', 'There’s nothing inside, so nothing is repeated.'],
      [['2(k)3(p)k'], 'kkpppk'],
      [['2(2(2(y)))'], 'yyyyyyyy'],
      [['k2(p2(s)t)2(b)'], 'kpsstpsstbb'],
      [['10(k)2(p1(q)r)'], 'kkkkkkkkkkpqrpqr'],
      [['9(kp)c'], 'kpkpkpkpkpkpkpkpkpc'],
    ],
    show: 3,
    big: '() => ["4(" + "1(".repeat(11) + "k9(pq)".repeat(1200) + ")".repeat(12)]',
    ask: [
      ['Can parts be inside other parts?', 'Yes, up to 100 deep.', true],
      ['Can a number have several digits?', 'Yes, up to 1,000.', true],
      ['Can a number stand in front of a single stitch?', 'No. It’s always in front of parentheses.', true],
      [
        'What does the pattern look like when it’s done?',
        'Lovely, but that doesn’t change the task.',
        false,
      ],
    ],
    hints: [
      'When you reach a closing parenthesis, which part is finished? And where does its result go?',
      'The part opened last is the first one to be finished. While you work inside it, everything around it has to wait somewhere.',
      'Keep the current text and a number. At an opening parenthesis, put both on a stack and start with an empty text. At a closing one, repeat the current text, take the last pair off the stack, and add the repeated text to the end of the one that waited.',
    ],
    js: `function writeOut(row) {
  const waiting = [] // pairs of the text before a part and how often to repeat it
  let text = ''
  let times = 0
  for (const ch of row) {
    if (ch >= '0' && ch <= '9') times = times * 10 + Number(ch)
    else if (ch === '(') {
      waiting.push([text, times])
      text = ''
      times = 0
    } else if (ch === ')') {
      const [before, repeat] = waiting.pop()
      text = before + text.repeat(repeat)
    } else text += ch
  }
  return text
}`,
    py: `def write_out(row):
    waiting = []  # pairs of the stitches before a part and how often to repeat it
    stitches = []
    times = 0
    for ch in row:
        if ch.isdigit():
            times = times * 10 + int(ch)
        elif ch == '(':
            waiting.append((stitches, times))
            stitches = []
            times = 0
        elif ch == ')':
            before, repeat = waiting.pop()
            before.extend(stitches * repeat)
            stitches = before
        else:
            stitches.append(ch)
    return ''.join(stitches)`,
    cost: {
      time: 'O(n + d · s)',
      space: 'O(n + s)',
      why: 'Here n is the length of the input, s the length of the result and d the depth. I read each character once, and a stitch is copied at most once for each part around it.',
    },
    follow: [
      'What if you only need the number of stitches, and the row could have billions of them?',
      'I’d use the same stack but keep counts instead of text. At a closing parenthesis, the count is multiplied and added to the one that waited. The result is never written out, so its size doesn’t matter.',
    ],
  },
  {
    id: 'largest-sign',
    title: 'The largest sign from old boards',
    pattern: 'stack',
    level: 3,
    minutes: 35,
    fn: 'largestSign',
    params: [['boards', 'number[]']],
    out: 'number',
    prompt: [
      'An old fence is made of boards that stand side by side on the ground. Each board is 1 dm wide, and `boards[i]` is the height of board `i` in decimeters.',
      'You want to cut one rectangular sign out of the fence as it stands. Its lower edge is on the ground, its sides are vertical, and it can’t have a gap.',
      'Return the largest possible area in square decimeters. Return 0 if there are no boards.',
    ],
    limits: ['0 to 200,000 boards', 'Heights are whole numbers from 0 to 1,000,000'],
    cases: [
      [[[2, 4, 5, 3, 1]], 9, 'Three boards next to each other are at least 3 high.'],
      [[[5, 1, 5]], 5, 'The low board in the middle keeps the two tall ones apart.'],
      [[[]], 0],
      [[[3]], 3],
      [[[2, 2, 2]], 6],
      [[[1, 2, 3, 4]], 6],
      [[[4, 3, 2, 1]], 6],
      [[[0, 7, 0]], 7],
      [[[2, 1, 2, 2, 1, 2]], 6, 'A low sign across all six boards.'],
      [[[5, 2, 6, 5, 6, 2]], 15],
      [[[3, 3, 1, 3, 3, 3]], 9],
    ],
    show: 2,
    big: '() => [Array.from({ length: 200000 }, (_, i) => Math.floor(i / 3) + 1 + (i % 2))]',
    ask: [
      ['Can I move the boards?', 'No. You cut the fence as it stands.', true],
      ['Can a board have height 0?', 'Yes. That’s a gap in the fence.', true],
      ['Can I turn the sign?', 'It doesn’t matter. You only return the area.', true],
      ['What will the sign say?', 'That’s up to you. The area stays the same.', false],
    ],
    hints: [
      'Every best sign is exactly as high as one of its boards. How far could a sign of that height reach?',
      'It reaches left and right until the first lower board. You can find both ends for all boards in one pass if you keep unfinished boards on a stack.',
      'Keep positions on the stack with rising heights. When a lower board comes, take the taller ones off. For each, the new board is the end on the right, and the board now on top is the end on the left. Finish with an imaginary board of height 0.',
    ],
    js: `function largestSign(boards) {
  const open = [] // positions, with rising heights
  let best = 0
  for (let i = 0; i <= boards.length; i++) {
    const height = i < boards.length ? boards[i] : 0
    while (open.length && boards[open.at(-1)] >= height) {
      const high = boards[open.pop()]
      const left = open.length ? open.at(-1) + 1 : 0
      best = Math.max(best, high * (i - left))
    }
    open.push(i)
  }
  return best
}`,
    py: `def largest_sign(boards):
    open_at = []  # positions, with rising heights
    best = 0
    for i, height in enumerate(boards + [0]):
        while open_at and boards[open_at[-1]] >= height:
            high = boards[open_at.pop()]
            left = open_at[-1] + 1 if open_at else 0
            best = max(best, high * (i - left))
        open_at.append(i)
    return best`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'Each board goes on the stack once and comes off once, and I work out its area at that moment.',
    },
    follow: [
      'Now it’s a wall of tiles, some of them broken, and you want the largest rectangle without a broken tile. Can you reuse this?',
      'Yes. I go row by row and keep, for each column, how many good tiles are stacked up to that row. Each row is then a fence like this one, so it’s O(rows · columns) in total.',
    ],
  },
  {
    id: 'price-tier',
    title: 'Which price tier applies?',
    pattern: 'search',
    level: 1,
    minutes: 14,
    fn: 'findTiers',
    params: [
      ['starts', 'number[]'],
      ['orders', 'number[]'],
    ],
    out: 'number[]',
    prompt: [
      'A supplier gives better prices for larger orders. `starts[i]` is the smallest quantity that gets price tier `i`. The list is sorted, and every start is larger than the one before.',
      '`orders` holds the quantities of many orders. For each one, return the position of the highest tier it reaches, counted from 0. Use `-1` for an order below the first tier.',
      'Return the answers in the same order as `orders`.',
    ],
    limits: [
      '1 to 300,000 tiers',
      '0 to 100,000 orders, not sorted',
      'Quantities are whole numbers from 1 to 1,000,000,000',
    ],
    cases: [
      [
        [
          [1, 10, 50],
          [5, 10, 49, 200],
        ],
        [0, 1, 1, 2],
        'An order of exactly 10 already gets tier 1.',
      ],
      [[[10, 20], [3]], [-1], '3 is below the first tier.'],
      [
        [[5], [5, 4, 6]],
        [0, -1, 0],
      ],
      [[[1, 2], []], []],
      [
        [
          [2, 4, 6, 8],
          [1, 2, 3, 4, 5, 6, 7, 8, 9],
        ],
        [-1, 0, 0, 1, 1, 2, 2, 3, 3],
      ],
      [
        [
          [3, 7],
          [7, 3, 7],
        ],
        [1, 0, 1],
      ],
      [
        [
          [100, 1000, 1000000000],
          [999, 1000, 1000000000],
        ],
        [0, 1, 2],
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 300000 }, (_, i) => 3 * i + 5), Array.from({ length: 100000 }, (_, i) => ((i * 7919) % 100003) * 9 + 1)]',
    ask: [
      ['Is an order equal to a start inside that tier?', 'Yes.', true],
      ['Are the tiers sorted?', 'Yes, and no two starts are the same.', true],
      ['Are the orders sorted?', 'No, and the same quantity can come up again.', true],
      ['What does the supplier sell?', 'It doesn’t change the task.', false],
    ],
    hints: [
      'You open the list in the middle and see a start of 500. The order is 80. Which half can you forget?',
      'For each order, look for the first start that’s too large. The tier you want is right before it.',
      'Keep a range that holds the first start that’s too large, including the spot after the end. Look at the middle: if it’s small enough, go on behind it, otherwise keep it as the new end. When the range is empty, subtract one.',
    ],
    js: `function findTiers(starts, orders) {
  return orders.map((quantity) => {
    let low = 0
    let high = starts.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (starts[middle] <= quantity) low = middle + 1
      else high = middle
    }
    return low - 1
  })
}`,
    py: `def find_tiers(starts, orders):
    def tier(quantity):
        low, high = 0, len(starts)
        while low < high:
            middle = (low + high) // 2
            if starts[middle] <= quantity:
                low = middle + 1
            else:
                high = middle
        return low - 1

    return [tier(quantity) for quantity in orders]`,
    cost: {
      time: 'O(m log n)',
      space: 'O(1)',
      why: 'Each of the m orders halves the list of n tiers until one spot is left. Besides the answer, I only need two positions.',
    },
    follow: [
      'What if the orders were sorted too?',
      'Then I’d walk through both lists side by side. The tier only ever moves up, so it’s O(n + m). If there are few orders and many tiers, I’d still search.',
    ],
  },
  {
    id: 'log-spans',
    title: 'How many events in this span?',
    pattern: 'search',
    level: 1,
    minutes: 15,
    fn: 'countEvents',
    params: [
      ['times', 'number[]'],
      ['spans', 'number[][]'],
    ],
    out: 'number[]',
    prompt: [
      '`times` is a log of when events happened, sorted from early to late. Several events can have the same time.',
      'Each entry in `spans` is a pair `[from, to]` with `from` not later than `to`. For each span, count the events from `from` to `to`, including both ends.',
      'Return the counts in the same order as `spans`.',
    ],
    limits: ['0 to 300,000 events', '0 to 50,000 spans', 'Times are whole numbers from 0 to 1,000,000,000'],
    cases: [
      [
        [
          [2, 4, 4, 7, 9],
          [
            [4, 7],
            [5, 6],
          ],
        ],
        [3, 0],
        'Both 4s and the 7 are in the first span.',
      ],
      [[[4, 4, 4], [[4, 4]]], [3], 'A span can be a single moment.'],
      [[[], [[1, 5]]], [0]],
      [[[5, 8], []], []],
      [
        [
          [1, 3, 5],
          [
            [0, 10],
            [6, 10],
            [0, 0],
          ],
        ],
        [3, 0, 0],
      ],
      [
        [
          [1, 2, 2, 3],
          [
            [2, 2],
            [3, 3],
            [1, 1],
          ],
        ],
        [2, 1, 1],
      ],
      [
        [
          [10, 20, 30],
          [
            [10, 30],
            [11, 29],
          ],
        ],
        [3, 1],
      ],
      [
        [
          [1, 9],
          [
            [2, 8],
            [0, 1],
            [9, 12],
          ],
        ],
        [0, 1, 1],
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 300000 }, (_, i) => (i < 10000 ? i : i < 290000 ? 60000 : i - 220000)), Array.from({ length: 50000 }, (_, i) => [60000 - (i % 20000), 60000 + ((i * 7) % 60000)])]',
    ask: [
      ['Do the ends of a span count?', 'Yes, both of them.', true],
      ['Can several events have the same time?', 'Yes, even thousands of them.', true],
      ['Are the spans sorted?', 'No, and they can overlap.', true],
      ['Which time zone is the log in?', 'The times are plain numbers, so it doesn’t matter.', false],
    ],
    hints: [
      'If you knew the position of the first event in the span and the first event after it, what would the count be?',
      'Both are the same kind of search: the first position whose time isn’t too early.',
      'Write a helper that finds the first position with a time of at least x, and keep going left even when you hit x. Call it for `from` and for one more than `to`, then subtract.',
    ],
    js: `function countEvents(times, spans) {
  const firstAtLeast = (time) => {
    let low = 0
    let high = times.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (times[middle] < time) low = middle + 1
      else high = middle
    }
    return low
  }
  return spans.map(([from, to]) => firstAtLeast(to + 1) - firstAtLeast(from))
}`,
    py: `from bisect import bisect_left, bisect_right

def count_events(times, spans):
    return [bisect_right(times, end) - bisect_left(times, start) for start, end in spans]`,
    cost: {
      time: 'O(m log n)',
      space: 'O(1)',
      why: 'Each of the m spans takes two searches in the n events. It doesn’t matter how many events lie between them.',
    },
    follow: [
      'Why not find one event in the span and walk outward from there?',
      'If most events fall into the span, that walk visits nearly all of them, and we’re back to O(n) for each span. Two searches cost the same for every span.',
    ],
  },
  {
    id: 'ring-log',
    title: 'Look up entries in a ring log',
    pattern: 'search',
    level: 2,
    minutes: 22,
    fn: 'findInRing',
    params: [
      ['ring', 'number[]'],
      ['wanted', 'number[]'],
    ],
    out: 'number[]',
    prompt: [
      'A device writes entry numbers into a ring log. The numbers rise, but once the log was full, the device went on at the start and wrote over the oldest entries. So the list rises, may drop once, and then rises again up to a number below the first one, as in `40 55 70 5 12 30`.',
      'All numbers in `ring` are different. For each number in `wanted`, return its position in `ring`, counted from 0, or `-1` if it isn’t there.',
      'The device has almost no free memory, so search the log as it is instead of copying it.',
    ],
    limits: [
      '0 to 300,000 entries',
      '0 to 100,000 wanted numbers',
      'Numbers are whole numbers from 1 to 1,000,000,000',
    ],
    cases: [
      [
        [
          [40, 55, 70, 5, 12, 30],
          [12, 70, 41],
        ],
        [4, 2, -1],
      ],
      [
        [
          [1, 2, 3],
          [1, 3],
        ],
        [0, 2],
        'The list doesn’t have to drop at all.',
      ],
      [[[], [5]], [-1]],
      [
        [[7], [7, 8]],
        [0, -1],
      ],
      [
        [
          [2, 1],
          [1, 2, 3],
        ],
        [1, 0, -1],
      ],
      [
        [
          [9, 1, 2, 3, 4],
          [9, 4, 1, 5],
        ],
        [0, 4, 1, -1],
      ],
      [
        [
          [5, 6, 7, 8, 1],
          [1, 5, 8, 2],
        ],
        [4, 0, 3, -1],
      ],
      [[[3, 4, 5], []], []],
      [
        [
          [30, 40, 50, 60, 10, 20],
          [10, 20, 30, 40, 50, 60, 35],
        ],
        [4, 5, 0, 1, 2, 3, -1],
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 300000 }, (_, i) => 2 * ((i + 70000) % 300000) + 10), Array.from({ length: 100000 }, (_, i) => ((i * 7919) % 300007) * 2 + 10 + (i % 4 ? 1 : 0))]',
    ask: [
      ['Can a number appear twice in the log?', 'No, they’re all different.', true],
      ['Do I know where the list drops?', 'No. And it may not drop at all.', true],
      ['May I build a lookup table?', 'Try without one. The device has almost no memory left.', true],
      ['Who makes the device?', 'It doesn’t matter here.', false],
    ],
    hints: [
      'Cut the list in the middle. What can you say about the two halves?',
      'At least one half is sorted without a drop. Its first and last numbers tell you whether the wanted number can be inside.',
      'Compare the first number of the range with the middle one to see which half is sorted. If the wanted number lies within the sorted half, go on there. Otherwise take the other half. Stop when you hit it or the range is empty.',
    ],
    js: `function findInRing(ring, wanted) {
  return wanted.map((number) => {
    let low = 0
    let high = ring.length - 1
    while (low <= high) {
      const middle = (low + high) >> 1
      if (ring[middle] === number) return middle
      if (ring[low] <= ring[middle]) {
        // The left half is sorted.
        if (ring[low] <= number && number < ring[middle]) high = middle - 1
        else low = middle + 1
      } else {
        if (ring[middle] < number && number <= ring[high]) low = middle + 1
        else high = middle - 1
      }
    }
    return -1
  })
}`,
    py: `def find_in_ring(ring, wanted):
    def find(number):
        low, high = 0, len(ring) - 1
        while low <= high:
            middle = (low + high) // 2
            if ring[middle] == number:
                return middle
            if ring[low] <= ring[middle]:  # the left half is sorted
                if ring[low] <= number < ring[middle]:
                    high = middle - 1
                else:
                    low = middle + 1
            else:
                if ring[middle] < number <= ring[high]:
                    low = middle + 1
                else:
                    high = middle - 1
        return -1

    return [find(number) for number in wanted]`,
    cost: {
      time: 'O(m log n)',
      space: 'O(1)',
      why: 'Even with the drop, I can throw away half of the n entries at every step, and I do that for each of the m wanted numbers.',
    },
    follow: [
      'What if numbers could repeat?',
      'Then the first and the middle number can be equal, and I can’t tell which half is sorted. I’d move both ends inward by one in that case. The worst case becomes O(n) for each search.',
    ],
  },
  {
    id: 'daily-limit',
    title: 'The lightest training plan',
    pattern: 'search',
    level: 2,
    minutes: 25,
    fn: 'smallestLimit',
    params: [
      ['lengths', 'number[]'],
      ['days', 'number'],
    ],
    out: 'number',
    prompt: [
      'New hires watch a series of training videos. `lengths[i]` is the length of video `i` in seconds. The videos have to be watched in this order, and each one within a single day.',
      'HR wants to set a daily limit: the total length of the videos on any one day must not go over it.',
      'Return the smallest limit that lets people finish all videos in at most `days` days.',
    ],
    limits: [
      '1 to 50,000 videos',
      '`days` is a whole number from 1 to 50,000',
      'Lengths are whole numbers from 1 to 1,000,000,000',
    ],
    cases: [
      [[[30, 10, 20, 40], 2], 60, 'Watch 30 + 10 + 20 on the first day and 40 on the second.'],
      [[[10, 10, 10, 10], 3], 20, '40 / 3 is about 14, but then only one video fits in a day.'],
      [[[8, 8, 2, 2], 2], 12, 'The order is fixed, so 8 + 2 on both days isn’t possible.'],
      [[[30, 10, 20, 40], 4], 40],
      [[[5, 8], 5], 8, 'Free days are fine.'],
      [[[7], 1], 7],
      [[[1, 2, 3], 1], 6],
      [[[9, 1, 1, 1, 9], 3], 9],
      [[[1, 1, 1, 9], 2], 9],
      [[[4, 7, 2, 6, 3, 5], 3], 11],
    ],
    show: 3,
    big: '() => { let x = 11; return [Array.from({ length: 50000 }, () => (x = (x * 48271) % 2147483647) % 1000000000 + 1), 20000] }',
    ask: [
      ['Can people change the order of the videos?', 'No, they build on each other.', true],
      ['Can a video be split over two days?', 'No.', true],
      ['Do all the days have to be used?', 'No. Finishing early is fine.', true],
      ['Are the videos any good?', 'HR hopes so. It doesn’t change the limit.', false],
    ],
    hints: [
      'If someone gave you a limit, how would you check whether it works?',
      'If a limit works, every higher one works too. So the possible limits split into “too low” and “fine”, and you can search for the border.',
      'The limit is at least the longest video and at most the sum of all. Try the middle: fill each day in order until the next video doesn’t fit, and count the days. If they’re enough, go lower, otherwise go higher.',
    ],
    js: `function smallestLimit(lengths, days) {
  const works = (limit) => {
    let used = 1
    let today = 0
    for (const length of lengths) {
      if (today + length > limit) {
        used++
        today = 0
      }
      today += length
    }
    return used <= days
  }
  let low = 0
  let high = 0
  for (const length of lengths) {
    low = Math.max(low, length)
    high += length
  }
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (works(middle)) high = middle
    else low = middle + 1
  }
  return low
}`,
    py: `def smallest_limit(lengths, days):
    def works(limit):
        used, today = 1, 0
        for length in lengths:
            if today + length > limit:
                used += 1
                today = 0
            today += length
        return used <= days

    low, high = max(lengths), sum(lengths)
    while low < high:
        middle = (low + high) // 2
        if works(middle):
            high = middle
        else:
            low = middle + 1
    return low`,
    cost: {
      time: 'O(n log s)',
      space: 'O(1)',
      why: 'Each check is one pass over the n videos. I halve the range of limits every time, and that range is at most s, the sum of all lengths.',
    },
    follow: [
      'Why is it right to fill each day as full as possible?',
      'Moving a video to a later day never frees up a day, it only pushes work back. So the greedy plan uses the fewest days for that limit, and if it fails, every plan fails.',
    ],
  },
  {
    id: 'budget-table',
    title: 'What fits the budget?',
    pattern: 'search',
    level: 2,
    minutes: 22,
    fn: 'countWithin',
    params: [
      ['prices', 'number[][]'],
      ['budgets', 'number[]'],
    ],
    out: 'number[]',
    prompt: [
      'A software company has a price table. Each row is a team size and each column is a contract length. Prices never fall from left to right in a row, and they never fall from top to bottom in a column.',
      'For each number in `budgets`, count the prices in the table that are at most that budget.',
      'Return the counts in the same order as `budgets`.',
    ],
    limits: [
      '1 to 800 rows and 1 to 800 columns',
      '0 to 4,000 budgets, not sorted',
      'Prices and budgets are whole numbers from 1 to 1,000,000,000',
    ],
    cases: [
      [
        [
          [
            [10, 15, 30],
            [12, 20, 35],
          ],
          [20, 9, 100],
        ],
        [4, 0, 6],
        '10, 15, 12 and 20 fit a budget of 20.',
      ],
      [
        [
          [
            [1, 5, 9],
            [2, 6, 10],
            [8, 12, 14],
          ],
          [8, 11],
        ],
        [5, 7],
        'A row can start lower than the row above it ends.',
      ],
      [
        [[[5]], [5, 4]],
        [1, 0],
      ],
      [[[[1, 2, 3]], [2]], [2]],
      [
        [
          [[1], [4], [4]],
          [4, 3],
        ],
        [3, 1],
      ],
      [
        [
          [
            [2, 2],
            [2, 2],
          ],
          [2, 1],
        ],
        [4, 0],
      ],
      [
        [
          [
            [1, 10],
            [2, 11],
            [3, 12],
          ],
          [10, 3],
        ],
        [4, 3],
      ],
      [[[[3, 4]], []], []],
      [
        [
          [
            [1, 1, 1, 9],
            [1, 7, 8, 9],
            [6, 7, 9, 9],
          ],
          [7, 9, 8],
        ],
        [7, 12, 8],
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 800 }, (_, r) => Array.from({ length: 800 }, (_, c) => 1 + r * 997 + c * 1009 + ((r * c) >> 4))), Array.from({ length: 4000 }, (_, i) => 1200000 + ((i * 7919) % 10007) * 50)]',
    ask: [
      ['Is a price equal to the budget included?', 'Yes.', true],
      [
        'Does each row start above the end of the row before?',
        'No. Only the order inside rows and columns is certain.',
        true,
      ],
      ['Can prices repeat?', 'Yes, and each cell counts.', true],
      ['Is there a discount for nonprofits?', 'Maybe, but not in this table.', false],
    ],
    hints: [
      'Pick a corner of the table where one comparison tells you something about a whole row or a whole column.',
      'Start at the top right. If that price fits, everything to its left fits too. If it doesn’t, everything below it is too expensive as well.',
      'Stand in the top right corner. If the price fits, add the number of cells from the start of the row up to here and go one row down. If not, go one column left. Stop at the edge of the table.',
    ],
    js: `function countWithin(prices, budgets) {
  return budgets.map((budget) => {
    let row = 0
    let column = prices[0].length - 1
    let count = 0
    while (row < prices.length && column >= 0) {
      if (prices[row][column] <= budget) {
        count += column + 1
        row++
      } else column--
    }
    return count
  })
}`,
    py: `def count_within(prices, budgets):
    def count(budget):
        column = len(prices[0])  # how many prices fit in the current row
        total = 0
        for row in prices:
            while column > 0 and row[column - 1] > budget:
                column -= 1
            total += column
        return total

    return [count(budget) for budget in budgets]`,
    cost: {
      time: 'O(b · (r + c))',
      space: 'O(1)',
      why: 'For each of the b budgets, every step leaves a row or a column behind for good. So I take at most r plus c steps instead of visiting all cells.',
    },
    follow: [
      'How would you find the k-th lowest price in the table?',
      'I’d search on the price itself. For a price in the middle of the range, I count how many cells are at most that price with this same walk, then go lower or higher. The smallest price with a count of at least k is the answer.',
    ],
  },
  {
    id: 'middle-response',
    title: 'The middle response time of two regions',
    pattern: 'search',
    level: 3,
    minutes: 40,
    fn: 'middleTimes',
    params: [
      ['east', 'number[]'],
      ['west', 'number[]'],
      ['picks', 'number[][]'],
    ],
    out: 'number[]',
    prompt: [
      'Two server regions report their response times in milliseconds. `east` and `west` are both sorted from fast to slow.',
      'The team wants to leave out slow outliers in different ways. Each entry in `picks` is a pair `[x, y]`: take the `x` fastest times from `east` and the `y` fastest from `west` together.',
      'For each pick, return the median of the times taken. With an odd number of times, that’s the middle one in sorted order. With an even number, it’s the average of the two middle ones, which can end in .5.',
    ],
    limits: [
      '0 to 100,000 times in each region',
      '0 to 40,000 picks',
      'Each pick takes at least one time and never more than a region has',
      'Times are whole numbers from 1 to 1,000,000,000',
    ],
    cases: [
      [
        [
          [1, 4, 9],
          [2, 3, 8, 10],
          [
            [3, 4],
            [1, 1],
            [2, 0],
          ],
        ],
        [4, 1.5, 2.5],
        'All seven times have 4 in the middle. The second pick takes 1 and 2, the third takes 1 and 4.',
      ],
      [
        [
          [1, 2, 3],
          [10, 20, 30],
          [
            [3, 3],
            [3, 1],
            [1, 3],
          ],
        ],
        [6.5, 2.5, 15],
      ],
      [
        [
          [],
          [5, 7],
          [
            [0, 1],
            [0, 2],
          ],
        ],
        [5, 6],
        'One region can be empty.',
      ],
      [[[4, 4], [4, 4], [[2, 2]]], [4]],
      [
        [
          [100],
          [1, 2, 3, 4],
          [
            [1, 4],
            [1, 0],
            [1, 1],
          ],
        ],
        [3, 100, 50.5],
      ],
      [
        [
          [2, 2, 5],
          [2, 6],
          [
            [3, 2],
            [2, 1],
          ],
        ],
        [2, 2],
      ],
      [
        [
          [1, 2, 3],
          [1, 2, 3],
          [
            [3, 0],
            [0, 3],
            [2, 2],
            [1, 2],
          ],
        ],
        [2, 2, 1.5, 1],
      ],
      [[[10, 20], [5], []], []],
      [
        [
          [7, 8, 9, 10, 11],
          [1],
          [
            [5, 1],
            [4, 1],
            [5, 0],
          ],
        ],
        [8.5, 8, 9],
      ],
      [
        [
          [999999999, 1000000000],
          [1000000000],
          [
            [2, 1],
            [2, 0],
          ],
        ],
        [1000000000, 999999999.5],
      ],
    ],
    show: 3,
    big: '() => { const rise = (step) => { let t = 0; return Array.from({ length: 100000 }, (_, i) => (t += 1 + ((i * step) % 97))) }; return [rise(7919), rise(104729), Array.from({ length: 40000 }, (_, i) => [100000 - ((i * 31) % 30000), 100000 - ((i * 17) % 40000)])] }',
    ask: [
      ['Are both lists sorted?', 'Yes, from fast to slow.', true],
      ['Can one side of a pick be 0?', 'Yes, but not both.', true],
      [
        'Is it fine to merge the lists for each pick?',
        'It gives the right answer, but it’s too slow for this many picks.',
        true,
      ],
      ['Where are the regions?', 'Far apart, but it doesn’t matter for the median.', false],
    ],
    hints: [
      'You don’t need the merged list, only the point where it splits into a fast half and a slow half.',
      'If you decide how many times of the fast half come from one region, the other number follows. Only one split puts everything on the left at or below everything on the right.',
      'Search over the shorter pick for how many of its times belong to the left half. If its next time is smaller than the last left time of the other region, take more, otherwise take fewer. The median comes from the largest time on the left and, for an even count, the smallest on the right.',
    ],
    js: `function middleTimes(east, west, picks) {
  const median = (a, n, b, m) => {
    if (n > m) return median(b, m, a, n)
    const half = (n + m + 1) >> 1
    let low = 0
    let high = n
    while (low < high) {
      const take = (low + high) >> 1
      if (a[take] < b[half - take - 1]) low = take + 1
      else high = take
    }
    const other = half - low
    const left = Math.max(low > 0 ? a[low - 1] : -Infinity, other > 0 ? b[other - 1] : -Infinity)
    if ((n + m) % 2) return left
    const right = Math.min(low < n ? a[low] : Infinity, other < m ? b[other] : Infinity)
    return (left + right) / 2
  }
  return picks.map(([x, y]) => median(east, x, west, y))
}`,
    py: `from math import inf

def middle_times(east, west, picks):
    def median(a, n, b, m):
        if n > m:
            a, n, b, m = b, m, a, n
        half = (n + m + 1) // 2
        low, high = 0, n
        while low < high:
            take = (low + high) // 2
            if a[take] < b[half - take - 1]:
                low = take + 1
            else:
                high = take
        other = half - low
        left = max(a[low - 1] if low > 0 else -inf, b[other - 1] if other > 0 else -inf)
        if (n + m) % 2:
            return left
        right = min(a[low] if low < n else inf, b[other] if other < m else inf)
        return (left + right) / 2

    return [median(east, x, west, y) for x, y in picks]`,
    cost: {
      time: 'O(p log n)',
      space: 'O(1)',
      why: 'For each of the p picks, I halve the choices in the shorter list, which has at most n times. I never build a merged list.',
    },
    follow: [
      'How would you find the 95th percentile instead?',
      'It’s the same search with another split. The left part gets 95 percent of the times instead of half. I’d also have to keep the search range valid, because the left part can now be larger than one of the lists.',
    ],
  },
]
