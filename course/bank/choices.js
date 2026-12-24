// Intervals and greedy, backtracking, dynamic programming, grids and math, and class design.

// Long call sequences, written as text: calls end with a semicolon, `_` is null and `''` is empty text.
const value = (word) => {
  if (word === '_') return null
  if (word === "''") return ''
  if (word === 'true' || word === 'false') return word === 'true'
  if (word.startsWith('[')) return word.slice(1, -1).split('|').filter(Boolean)
  return /^-?\d+$/.test(word) ? Number(word) : word
}
const values = (text) => text.trim().split(/\s+/).map(value)
const calls = (text) => text.split(';').map(values)

export default [
  // Intervals and greedy
  {
    id: 'outage-minutes',
    title: 'Minutes of downtime',
    pattern: 'intervals',
    level: 1,
    minutes: 15,
    fn: 'outageMinutes',
    params: [['reports', 'number[][]']],
    out: 'number',
    prompt: [
      'Several monitoring tools watch the same service. Each report is `[start, end]`: the service was down from minute `start` up to minute `end`. Minutes are counted from the day of the launch.',
      'Two tools often report the same outage, so reports can overlap. They come in no particular order.',
      'Return how many minutes the service was down. A minute counts once, however many reports cover it.',
    ],
    limits: ['0 to 60,000 reports', '0 ≤ start < end ≤ 1,000,000,000'],
    cases: [
      [
        [
          [
            [60, 90],
            [80, 120],
            [200, 210],
          ],
        ],
        70,
        'Down from 60 to 120 and from 200 to 210. The minutes from 80 to 90 count once.',
      ],
      [
        [
          [
            [0, 100],
            [20, 30],
            [90, 95],
          ],
        ],
        100,
        'The two short reports sit inside the long one.',
      ],
      [[[]], 0],
      [
        [
          [
            [50, 60],
            [10, 20],
            [15, 55],
          ],
        ],
        50,
      ],
      [
        [
          [
            [10, 20],
            [20, 30],
          ],
        ],
        20,
      ],
      [
        [
          [
            [5, 10],
            [5, 10],
            [5, 10],
          ],
        ],
        5,
      ],
      [
        [
          [
            [1, 10],
            [2, 3],
            [4, 5],
            [9, 12],
            [30, 31],
          ],
        ],
        12,
      ],
      [
        [
          [
            [3, 4],
            [0, 1000000000],
          ],
        ],
        1000000000,
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 60000 }, (_, i) => { const k = (i * 7919) % 60000; return [k * 9000, k * 9000 + 6000 + (k % 7) * 1000] })]',
    ask: [
      ['Are the reports sorted?', 'No. They arrive in any order.', true],
      ['Can one report sit completely inside another?', 'Yes, and it adds nothing then.', true],
      [
        'If one report ends at 20 and the next starts at 20, is a minute lost or counted twice?',
        'Neither. 10 to 20 and 20 to 30 make 20 minutes.',
        true,
      ],
      ['Which monitoring tools are these?', 'The numbers work the same for all of them.', false],
    ],
    hints: [
      'If the reports came in order of time, what would you need to remember while you read them?',
      'After sorting by start, only the latest end so far matters. Everything before it is already counted.',
      'Sort by start and keep the latest end. For each report, add only the part that lies after that end, then move the end forward if the report ends later.',
    ],
    js: `function outageMinutes(reports) {
  const sorted = [...reports].sort((a, b) => a[0] - b[0])
  let total = 0
  let covered = 0
  for (const [start, end] of sorted) {
    if (end <= covered) continue
    total += end - Math.max(start, covered)
    covered = end
  }
  return total
}`,
    py: `def outage_minutes(reports):
    total = 0
    covered = 0
    for start, end in sorted(reports):
        if end <= covered:
            continue
        total += end - max(start, covered)
        covered = end
    return total`,
    cost: {
      time: 'O(n log n)',
      space: 'O(n)',
      why: 'Sorting takes the most time. After that it’s one pass, and the space is the sorted copy.',
    },
    follow: [
      'What if reports keep coming in all day and you need the total at any time?',
      'I’d keep the merged outages in a sorted structure. Each new report joins the ones it overlaps, and I adjust the total by the difference. Every outage is merged away at most once, so it stays cheap.',
    ],
  },
  {
    id: 'add-a-booking',
    title: 'Add a room booking',
    pattern: 'intervals',
    level: 2,
    minutes: 20,
    fn: 'addBooking',
    params: [
      ['booked', 'number[][]'],
      ['added', 'number[]'],
    ],
    out: 'number[][]',
    prompt: [
      'A room display shows when the room is taken. `booked` is a list of `[start, end]` blocks, sorted by start, with free time between any two blocks.',
      'Someone books the room for one more block, `added`. Double bookings are allowed. On the display, blocks that overlap or touch become one block.',
      'Return the new list of blocks, sorted by start.',
    ],
    limits: ['0 to 100,000 blocks in `booked`', '0 ≤ start < end ≤ 1,000,000,000'],
    cases: [
      [
        [
          [
            [60, 90],
            [120, 150],
            [200, 240],
          ],
          [80, 130],
        ],
        [
          [60, 150],
          [200, 240],
        ],
        'The new block connects the first two.',
      ],
      [
        [
          [
            [60, 90],
            [200, 240],
          ],
          [100, 120],
        ],
        [
          [60, 90],
          [100, 120],
          [200, 240],
        ],
      ],
      [
        [
          [
            [10, 20],
            [30, 40],
          ],
          [20, 30],
        ],
        [[10, 40]],
        'Touching blocks become one.',
      ],
      [[[], [5, 9]], [[5, 9]]],
      [
        [[[10, 20]], [1, 5]],
        [
          [1, 5],
          [10, 20],
        ],
      ],
      [
        [[[10, 20]], [25, 30]],
        [
          [10, 20],
          [25, 30],
        ],
      ],
      [
        [
          [
            [10, 50],
            [70, 80],
          ],
          [20, 30],
        ],
        [
          [10, 50],
          [70, 80],
        ],
      ],
      [
        [
          [
            [10, 20],
            [30, 40],
            [50, 60],
          ],
          [5, 70],
        ],
        [[5, 70]],
      ],
      [
        [
          [
            [10, 20],
            [30, 40],
            [50, 60],
          ],
          [35, 45],
        ],
        [
          [10, 20],
          [30, 45],
          [50, 60],
        ],
      ],
    ],
    show: 3,
    big: '() => [Array.from({ length: 100000 }, (_, i) => [i * 10000, i * 10000 + 6000]), [25000, 999895000]]',
    ask: [
      ['Do blocks that only touch become one?', 'Yes. 10 to 20 and 20 to 30 become 10 to 30.', true],
      [
        'Is the list already sorted, without overlaps?',
        'Yes, and there’s always a gap between two blocks.',
        true,
      ],
      ['Can the new block swallow several others?', 'Yes, even all of them.', true],
      ['How many people fit in the room?', 'That has no effect on the times.', false],
    ],
    hints: [
      'The list is already sorted. How much of it does the new block really change?',
      'There are three groups: blocks that end before the new one starts, blocks that meet it, and blocks that start after it ends.',
      'Copy the first group. Stretch the new block over every block that it meets, using the smallest start and the largest end. Add it once, then copy the rest.',
    ],
    js: `function addBooking(booked, added) {
  let [start, end] = added
  const before = []
  const after = []
  for (const block of booked) {
    if (block[1] < start) before.push(block)
    else if (block[0] > end) after.push(block)
    else {
      start = Math.min(start, block[0])
      end = Math.max(end, block[1])
    }
  }
  return [...before, [start, end], ...after]
}`,
    py: `def add_booking(booked, added):
    start, end = added
    before, after = [], []
    for block in booked:
        if block[1] < start:
            before.append(block)
        elif block[0] > end:
            after.append(block)
        else:
            start = min(start, block[0])
            end = max(end, block[1])
    return before + [[start, end]] + after`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'Each block is looked at once, and the result can be as long as the input.',
    },
    follow: [
      'Could you find the place faster than by reading the whole list?',
      'Yes, two binary searches find the first and last block that the new one meets. Building a new list still takes O(n), so it only pays off if I can edit the list in place or keep the blocks in a tree.',
    ],
  },
  {
    id: 'loading-docks',
    title: 'Enough loading docks',
    pattern: 'intervals',
    level: 2,
    minutes: 20,
    fn: 'docksNeeded',
    params: [['trucks', 'number[][]']],
    out: 'number',
    prompt: [
      'A warehouse plans its new building. `trucks` holds one `[arrival, departure]` pair for each truck on a busy day, in no particular order. A truck keeps its dock from arrival to departure.',
      'Return the smallest number of docks that lets every truck unload without waiting. A dock is free again at the minute of the departure, so another truck can arrive in that same minute.',
    ],
    limits: ['0 to 100,000 trucks', '0 ≤ arrival < departure ≤ 1,000,000,000'],
    cases: [
      [
        [
          [
            [8, 20],
            [10, 14],
            [14, 18],
            [19, 25],
          ],
        ],
        2,
        'The first truck stays long. The other three can take turns at a second dock.',
      ],
      [
        [
          [
            [10, 20],
            [20, 30],
          ],
        ],
        1,
        'The second truck arrives as the first one leaves.',
      ],
      [[[]], 0],
      [[[[7, 8]]], 1],
      [
        [
          [
            [1, 5],
            [1, 5],
            [1, 5],
          ],
        ],
        3,
      ],
      [
        [
          [
            [8, 12],
            [3, 5],
            [5, 8],
          ],
        ],
        1,
      ],
      [
        [
          [
            [1, 10],
            [2, 3],
            [4, 5],
            [6, 7],
          ],
        ],
        2,
      ],
      [
        [
          [
            [20, 30],
            [0, 50],
            [10, 20],
            [30, 40],
          ],
        ],
        2,
      ],
      [
        [
          [
            [1, 10],
            [2, 7],
            [3, 19],
            [8, 12],
            [10, 20],
            [11, 30],
          ],
        ],
        4,
      ],
      [
        [
          [
            [4, 12],
            [18, 28],
            [0, 4],
          ],
        ],
        1,
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 100000 }, (_, i) => [(i * 7919) % 100000, 200000 + ((i * 104729) % 100000)])]',
    ask: [
      [
        'Can a truck use a dock in the same minute that another truck leaves it?',
        'Yes. That needs only one dock.',
        true,
      ],
      ['Are the trucks sorted by arrival?', 'No.', true],
      ['Do I need to say which truck goes to which dock?', 'No, only the number of docks.', true],
      ['What do the trucks carry?', 'Only the times matter here.', false],
    ],
    hints: [
      'Imagine standing in the yard all day. At which moment do you need the most docks?',
      'The number of docks in use changes only when a truck arrives or leaves. It doesn’t matter which truck leaves.',
      'Sort the arrivals and the departures separately. Go through the arrivals. If the earliest open departure is not later, reuse that dock and move on to the next departure. Otherwise add a dock.',
    ],
    js: `function docksNeeded(trucks) {
  const arrivals = trucks.map((t) => t[0]).sort((a, b) => a - b)
  const departures = trucks.map((t) => t[1]).sort((a, b) => a - b)
  let docks = 0
  let next = 0
  for (const arrival of arrivals) {
    if (departures[next] <= arrival) next++
    else docks++
  }
  return docks
}`,
    py: `def docks_needed(trucks):
    arrivals = sorted(t[0] for t in trucks)
    departures = sorted(t[1] for t in trucks)
    docks = 0
    next_free = 0
    for arrival in arrivals:
        if departures[next_free] <= arrival:
            next_free += 1
        else:
            docks += 1
    return docks`,
    cost: {
      time: 'O(n log n)',
      space: 'O(n)',
      why: 'I sort two lists and then walk through each of them once.',
    },
    follow: [
      'How would you also tell each truck which dock to use?',
      'I’d go through the trucks by arrival and keep the busy docks in a heap, ordered by departure. If the first dock is free, the truck gets it. Otherwise it gets a new number.',
    ],
  },
  {
    id: 'demo-day-clashes',
    title: 'Clashes on demo day',
    pattern: 'intervals',
    level: 2,
    minutes: 20,
    fn: 'fewestToDrop',
    params: [['demos', 'number[][]']],
    out: 'number',
    prompt: [
      'Teams signed up for demo day, and each picked a time without looking at the others. `demos` holds one `[start, end]` pair for each demo. There is only one stage.',
      'Return the smallest number of demos that you have to cancel so that no two of the others overlap. A demo can start at the moment that another one ends.',
    ],
    limits: ['0 to 100,000 demos', '0 ≤ start < end ≤ 1,000,000,000'],
    cases: [
      [
        [
          [
            [9, 12],
            [10, 11],
            [11, 13],
          ],
        ],
        1,
        'Without the first demo, the other two fit back to back.',
      ],
      [
        [
          [
            [1, 100],
            [2, 3],
            [3, 4],
            [5, 6],
          ],
        ],
        1,
        'One long demo blocks the three short ones.',
      ],
      [[[]], 0],
      [
        [
          [
            [1, 5],
            [5, 9],
          ],
        ],
        0,
      ],
      [
        [
          [
            [3, 7],
            [3, 7],
            [3, 7],
            [3, 7],
          ],
        ],
        3,
      ],
      [
        [
          [
            [1, 10],
            [9, 12],
            [11, 20],
          ],
        ],
        1,
        'The shortest demo is the one to cancel.',
      ],
      [
        [
          [
            [7, 9],
            [1, 4],
            [3, 8],
            [4, 7],
          ],
        ],
        1,
      ],
      [
        [
          [
            [0, 4],
            [4, 8],
            [8, 12],
            [12, 16],
            [6, 10],
            [3, 5],
            [3, 5],
            [3, 5],
            [11, 13],
            [11, 13],
            [11, 13],
          ],
        ],
        7,
      ],
      [[[[4, 5]]], 0],
    ],
    show: 2,
    big: '() => [Array.from({ length: 100000 }, (_, i) => { const s = (i * 7919) % 1000003; return [s, s + 5 + (i % 50)] })]',
    ask: [
      ['Is it a clash if one demo ends when the next one starts?', 'No, that works.', true],
      [
        'Are some demos more important than others?',
        'No. You only want to cancel as few as possible.',
        true,
      ],
      ['Can I move a demo to a different time?', 'No. A demo stays where it is or it’s cancelled.', true],
      ['Will the demos be recorded?', 'That doesn’t change the schedule.', false],
    ],
    hints: [
      'Turn the question around: how many demos can you keep?',
      'Which demo should go first on the stage? The one that leaves the most time for the rest.',
      'Sort by end time. Keep a demo if it starts at or after the end of the last one that you kept. Every other demo is cancelled.',
    ],
    js: `function fewestToDrop(demos) {
  const sorted = [...demos].sort((a, b) => a[1] - b[1])
  let dropped = 0
  let freeAt = 0
  for (const [start, end] of sorted) {
    if (start >= freeAt) freeAt = end
    else dropped++
  }
  return dropped
}`,
    py: `def fewest_to_drop(demos):
    dropped = 0
    free_at = 0
    for start, end in sorted(demos, key=lambda d: d[1]):
        if start >= free_at:
            free_at = end
        else:
            dropped += 1
    return dropped`,
    cost: {
      time: 'O(n log n)',
      space: 'O(n)',
      why: 'It’s one sort and one pass. The space is the sorted copy.',
    },
    follow: [
      'What if every demo has a score and you want to keep the highest total?',
      'Then the greedy choice is wrong, because one long demo can be worth more than three short ones. I’d sort by end and use dynamic programming: skip a demo, or take it plus the best result before its start, which a binary search finds.',
    ],
  },
  {
    id: 'mast-relay',
    title: 'Fewest radio hops',
    pattern: 'intervals',
    level: 2,
    minutes: 25,
    fn: 'fewestHops',
    params: [['reach', 'number[]']],
    out: 'number',
    prompt: [
      'Radio masts stand in a line along a railway. Mast `i` can send a message to any of the next `reach[i]` masts. A mast with reach `0` can only receive.',
      'A message starts at the first mast. Return the fewest hops that bring it to the last mast, or `-1` if it can’t get there. With only one mast, the answer is `0`.',
    ],
    limits: ['1 to 100,000 masts', '0 ≤ reach[i] ≤ 100,000'],
    cases: [
      [
        [[4, 1, 1, 3, 1, 1, 1]],
        2,
        'From mast 0 to mast 3, then to mast 6. The longest first hop would need three.',
      ],
      [[[2, 1, 0, 4]], -1, 'Every way ends at mast 2, which can’t send.'],
      [[[0]], 0],
      [[[0, 1]], -1],
      [[[5, 0, 0]], 1],
      [[[1, 1, 1, 1]], 3],
      [[[3, 4, 1, 1, 0, 3, 0, 0, 0]], 3],
      [[[2, 3, 1, 0, 2, 0, 9]], 3],
      [[[1, 2, 0, 1, 0]], 3],
      [[[3, 2, 0, 1, 1]], 2],
    ],
    show: 2,
    big: '() => [Array.from({ length: 100000 }, (_, i) => 49000 - (i % 1000) * 3)]',
    ask: [
      [
        'Can a mast send to a nearer mast than its reach allows?',
        'Yes, to any of the next masts within its reach.',
        true,
      ],
      ['Can a message go backwards?', 'No, only forward along the line.', true],
      ['What if there is just one mast?', 'The message is already there, so return 0.', true],
      ['How long is one message?', 'Every hop counts the same, whatever the message is.', false],
    ],
    hints: [
      'After one hop, the message can be at a whole range of masts. What about after two?',
      'You don’t have to decide on a mast. Track how far you can get with the current number of hops, and how far with one more.',
      'Walk along the masts and update the farthest mast in reach. When you come to the end of the current range, count a hop and extend the range to the farthest mast. If that doesn’t move you forward, return -1.',
    ],
    js: `function fewestHops(reach) {
  const last = reach.length - 1
  let hops = 0
  let rangeEnd = 0
  let farthest = 0
  for (let i = 0; i < last; i++) {
    farthest = Math.max(farthest, i + reach[i])
    if (i === rangeEnd) {
      if (farthest === i) return -1
      hops++
      rangeEnd = farthest
    }
  }
  return hops
}`,
    py: `def fewest_hops(reach):
    hops = 0
    range_end = 0
    farthest = 0
    for i in range(len(reach) - 1):
        farthest = max(farthest, i + reach[i])
        if i == range_end:
            if farthest == i:
                return -1
            hops += 1
            range_end = farthest
    return hops`,
    cost: { time: 'O(n)', space: 'O(1)', why: 'Each mast is visited once, and I only keep three numbers.' },
    follow: [
      'How is this related to a breadth-first search?',
      'It’s the same idea. Each range is one level of the search. Because the masts are in a line, a level is always one unbroken stretch, so two numbers replace the queue.',
    ],
  },
  {
    id: 'shuttle-loop',
    title: 'Where the shuttle can start',
    pattern: 'intervals',
    level: 2,
    minutes: 25,
    fn: 'startStop',
    params: [
      ['charge', 'number[]'],
      ['use', 'number[]'],
    ],
    out: 'number',
    prompt: [
      'An electric shuttle drives a loop around a campus. At stop `i` it gains `charge[i]` units of energy. The drive from stop `i` to the next one takes `use[i]` units, and after the last stop comes stop `0`.',
      'The shuttle starts with an empty battery and charges at its first stop before it drives off. The battery has no upper limit. It may arrive with exactly 0 units, but it can never go below 0.',
      'Return the number of the stop where it can start and complete one full loop. If several stops work, return the lowest number. If none works, return `-1`.',
    ],
    limits: ['1 to 100,000 stops', 'Both lists have the same length', '0 ≤ charge[i], use[i] ≤ 100,000'],
    cases: [
      [
        [
          [3, 1, 5, 2],
          [2, 4, 1, 3],
        ],
        2,
        'From stop 2, the battery holds 4, 3, 4 and then 1.',
      ],
      [
        [
          [2, 3],
          [3, 3],
        ],
        -1,
        'The loop takes 6 units, but the stops give only 5.',
      ],
      [
        [
          [1, 1, 1],
          [1, 1, 1],
        ],
        0,
        'Every stop works, so the lowest number wins.',
      ],
      [[[5], [5]], 0],
      [[[4], [5]], -1],
      [
        [
          [0, 0, 6],
          [2, 2, 2],
        ],
        2,
      ],
      [
        [
          [6, 1, 5, 3],
          [9, 1, 2, 3],
        ],
        1,
      ],
      [
        [
          [5, 0, 5, 0],
          [1, 4, 1, 4],
        ],
        0,
      ],
      [
        [
          [1, 2, 9, 1],
          [2, 3, 3, 5],
        ],
        2,
      ],
      [
        [
          [4, 4, 5, 4, 2, 4],
          [5, 4, 3, 4, 1, 0],
        ],
        1,
      ],
    ],
    show: 3,
    big: '() => { const n = 100000; const charge = Array(n).fill(1); const use = Array(n).fill(0); use[n - 2] = n; charge[n - 1] = n; return [charge, use] }',
    ask: [
      ['What if more than one stop works?', 'Return the lowest number.', true],
      ['Can the battery be full?', 'No, it holds any amount.', true],
      ['May the shuttle arrive with exactly 0 units?', 'Yes. It charges there and goes on.', true],
      ['How many seats does it have?', 'That doesn’t matter for the energy.', false],
    ],
    hints: [
      'First ask a simpler question: is there enough energy for the whole loop?',
      'Suppose you start at stop 2 and run out on the way to stop 7. Could stop 4 have worked? You came to stop 4 with 0 or more, so no.',
      'Go around once with a running balance. When it drops below 0, no stop so far works, so start again at the next one with a balance of 0. At the end, the start is right if the total of all gains covers all drives.',
    ],
    js: `function startStop(charge, use) {
  let total = 0
  let battery = 0
  let start = 0
  for (let i = 0; i < charge.length; i++) {
    const gain = charge[i] - use[i]
    total += gain
    battery += gain
    if (battery < 0) {
      start = i + 1
      battery = 0
    }
  }
  return total < 0 ? -1 : start
}`,
    py: `def start_stop(charge, use):
    total = 0
    battery = 0
    start = 0
    for i, (gained, used) in enumerate(zip(charge, use)):
        total += gained - used
        battery += gained - used
        if battery < 0:
            start = i + 1
            battery = 0
    return start if total >= 0 else -1`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'One loop is enough, because a failed stretch rules out every stop in it.',
    },
    follow: [
      'Why don’t you have to check that the start really works?',
      'The total is 0 or more, and every stretch before the start ended below 0. So the part from the start to the end has enough left over to pay for all of them.',
    ],
  },
  {
    id: 'night-delivery',
    title: 'Fewest charging stops',
    pattern: 'intervals',
    level: 3,
    minutes: 35,
    fn: 'fewestCharges',
    params: [
      ['distance', 'number'],
      ['charged', 'number'],
      ['chargers', 'number[][]'],
    ],
    out: 'number',
    prompt: [
      'An electric van has to drive `distance` kilometers along one road before morning. It starts with enough energy for `charged` kilometers.',
      'Each entry in `chargers` is `[position, boost]`. A stop at that kilometer adds enough energy for `boost` more kilometers. The van can use each charger once, and its battery has room for everything. The chargers are sorted by position.',
      'Return the fewest stops that get the van to its destination, or `-1` if it can’t arrive. Reaching a charger or the destination with nothing left is fine.',
    ],
    limits: [
      '0 to 100,000 chargers',
      '1 ≤ distance, charged, boost ≤ 1,000,000,000',
      '0 < position < distance',
      'Two chargers can share a position',
    ],
    cases: [
      [
        [
          100,
          40,
          [
            [20, 30],
            [35, 50],
            [60, 20],
          ],
        ],
        2,
        'With the chargers at 35 and 20, it can drive 120 kilometers. No single one is enough.',
      ],
      [[50, 60, [[10, 5]]], 0],
      [[50, 10, [[20, 100]]], -1, 'The van can’t even reach the first charger.'],
      [[30, 10, [[10, 20]]], 1],
      [[10, 9, []], -1],
      [[10, 10, []], 0],
      [
        [
          100,
          50,
          [
            [10, 10],
            [20, 45],
            [50, 10],
            [90, 5],
          ],
        ],
        2,
      ],
      [
        [
          90,
          15,
          [
            [5, 20],
            [15, 30],
            [40, 10],
            [45, 50],
          ],
        ],
        2,
      ],
      [
        [
          40,
          10,
          [
            [5, 10],
            [5, 10],
            [10, 10],
          ],
        ],
        3,
      ],
      [
        [
          22,
          5,
          [
            [1, 8],
            [2, 5],
            [4, 6],
          ],
        ],
        3,
      ],
      [
        [
          60,
          20,
          [
            [10, 5],
            [20, 5],
            [24, 100],
          ],
        ],
        2,
      ],
      [
        [
          100,
          20,
          [
            [10, 20],
            [30, 20],
            [70, 90],
          ],
        ],
        -1,
      ],
      [
        [
          28,
          6,
          [
            [1, 3],
            [6, 6],
            [13, 8],
            [20, 5],
            [21, 6],
            [27, 9],
          ],
        ],
        4,
      ],
      [
        [
          26,
          11,
          [
            [4, 2],
            [5, 8],
            [6, 5],
            [11, 2],
            [20, 7],
          ],
        ],
        3,
      ],
    ],
    show: 3,
    big: '() => [1000000000, 1000000, Array.from({ length: 100000 }, (_, i) => [(i + 1) * 9999, 9000 + ((i * 7919) % 6000)])]',
    ask: [
      ['Is there a limit to what the battery holds?', 'No. It has room for everything you add.', true],
      [
        'Can I take only part of what a charger gives?',
        'You could, but it never helps. A stop always adds the full boost.',
        true,
      ],
      ['Can two chargers be at the same position?', 'Yes. Using both counts as two stops.', true],
      ['What does the van deliver?', 'It doesn’t affect the energy.', false],
    ],
    hints: [
      'When do you really have to decide whether a charger was worth a stop?',
      'Drive on until you’d run out. Then look back at the chargers you passed: which one do you wish you had used?',
      'Collect the boosts of all chargers within reach in a max-heap. While the destination is out of reach, take the largest boost and count one stop. If the heap is empty at that point, return -1.',
    ],
    js: `class MaxHeap {
  constructor() {
    this.items = []
  }
  push(value) {
    const { items } = this
    let i = items.push(value) - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (items[parent] >= value) break
      items[i] = items[parent]
      i = parent
    }
    items[i] = value
  }
  pop() {
    const { items } = this
    const top = items[0]
    const value = items.pop()
    if (!items.length) return top
    let i = 0
    while (2 * i + 1 < items.length) {
      let child = 2 * i + 1
      if (items[child + 1] > items[child]) child++
      if (items[child] <= value) break
      items[i] = items[child]
      i = child
    }
    items[i] = value
    return top
  }
}

function fewestCharges(distance, charged, chargers) {
  const passed = new MaxHeap()
  let reach = charged
  let stops = 0
  let next = 0
  while (reach < distance) {
    while (next < chargers.length && chargers[next][0] <= reach) passed.push(chargers[next++][1])
    if (!passed.items.length) return -1
    reach += passed.pop()
    stops++
  }
  return stops
}`,
    py: `import heapq

def fewest_charges(distance, charged, chargers):
    passed = []
    reach = charged
    stops = 0
    i = 0
    while reach < distance:
        while i < len(chargers) and chargers[i][0] <= reach:
            heapq.heappush(passed, -chargers[i][1])
            i += 1
        if not passed:
            return -1
        reach -= heapq.heappop(passed)
        stops += 1
    return stops`,
    cost: {
      time: 'O(n log n)',
      space: 'O(n)',
      why: 'Each charger goes into the heap once and comes out at most once, and each step takes O(log n).',
    },
    follow: [
      'What changes if the battery has a maximum?',
      'Then I can’t decide afterwards, because the energy might not have fit. I’d go back to dynamic programming over charger and energy left, or a shortest-path search if the numbers are small enough.',
    ],
  },

  // Backtracking
  {
    id: 'speaking-order',
    title: 'Every speaking order',
    pattern: 'backtrack',
    level: 1,
    minutes: 15,
    fn: 'speakingOrders',
    params: [
      ['names', 'string[]'],
      ['late', 'string'],
    ],
    out: 'string[][]',
    prompt: [
      'A few people present at a team meeting, one after the other. You want to see every possible order before you choose one.',
      'One of them, `late`, joins a little after the start and can’t go first. If everyone is on time, `late` is an empty string.',
      'Return all orders that work. Each order holds every name exactly once. The orders can come in any sequence. If no order works, return an empty list.',
    ],
    limits: ['1 to 7 different names of 1 to 20 letters', '`late` is one of the names or an empty string'],
    cases: [
      [
        [['Ada', 'Ben', 'Cleo'], 'Ben'],
        [
          ['Ada', 'Ben', 'Cleo'],
          ['Ada', 'Cleo', 'Ben'],
          ['Cleo', 'Ada', 'Ben'],
          ['Cleo', 'Ben', 'Ada'],
        ],
        'Ben can be second or third.',
      ],
      [
        [['Ada', 'Ben'], ''],
        [
          ['Ada', 'Ben'],
          ['Ben', 'Ada'],
        ],
      ],
      [[['Ada'], ''], [['Ada']]],
      [[['Ada'], 'Ada'], [], 'The only speaker can’t go first, so nothing works.'],
      [[['Noor', 'Eli'], 'Noor'], [['Eli', 'Noor']]],
      [
        [['Kai', 'Ivy', 'Omar'], ''],
        [
          ['Kai', 'Ivy', 'Omar'],
          ['Kai', 'Omar', 'Ivy'],
          ['Ivy', 'Kai', 'Omar'],
          ['Ivy', 'Omar', 'Kai'],
          ['Omar', 'Kai', 'Ivy'],
          ['Omar', 'Ivy', 'Kai'],
        ],
      ],
      [
        [['Al', 'Alma', 'Bo', 'Cy'], 'Al'],
        [
          ['Alma', 'Al', 'Bo', 'Cy'],
          ['Alma', 'Al', 'Cy', 'Bo'],
          ['Alma', 'Bo', 'Al', 'Cy'],
          ['Alma', 'Bo', 'Cy', 'Al'],
          ['Alma', 'Cy', 'Al', 'Bo'],
          ['Alma', 'Cy', 'Bo', 'Al'],
          ['Bo', 'Al', 'Alma', 'Cy'],
          ['Bo', 'Al', 'Cy', 'Alma'],
          ['Bo', 'Alma', 'Al', 'Cy'],
          ['Bo', 'Alma', 'Cy', 'Al'],
          ['Bo', 'Cy', 'Al', 'Alma'],
          ['Bo', 'Cy', 'Alma', 'Al'],
          ['Cy', 'Al', 'Alma', 'Bo'],
          ['Cy', 'Al', 'Bo', 'Alma'],
          ['Cy', 'Alma', 'Al', 'Bo'],
          ['Cy', 'Alma', 'Bo', 'Al'],
          ['Cy', 'Bo', 'Al', 'Alma'],
          ['Cy', 'Bo', 'Alma', 'Al'],
        ],
      ],
    ],
    compare: 'order',
    show: 2,
    ask: [
      ['Do the orders have to come in a certain sequence?', 'No, any sequence is fine.', true],
      ['Can two people have the same name?', 'No, all names are different.', true],
      ['What if the only speaker is late?', 'Then no order works. Return an empty list.', true],
      ['How long is each talk?', 'You only need the order.', false],
    ],
    hints: [
      'How would you write all orders of three names by hand without missing one?',
      'Fix the first person, then list every order of the people who are left. The same rule works for each place after that.',
      'Build one order step by step. At each step, try every name that isn’t used yet, but skip the late person at the first place. Go deeper, then take the name back. Save a copy when the order is full.',
    ],
    js: `function speakingOrders(names, late) {
  const orders = []
  const order = []
  const used = new Set()
  function fill() {
    if (order.length === names.length) {
      orders.push([...order])
      return
    }
    for (const name of names) {
      if (used.has(name) || (order.length === 0 && name === late)) continue
      order.push(name)
      used.add(name)
      fill()
      order.pop()
      used.delete(name)
    }
  }
  fill()
  return orders
}`,
    py: `def speaking_orders(names, late):
    orders = []
    order = []
    used = set()

    def fill():
        if len(order) == len(names):
            orders.append(order[:])
            return
        for name in names:
            if name in used or (not order and name == late):
                continue
            order.append(name)
            used.add(name)
            fill()
            order.pop()
            used.remove(name)

    fill()
    return orders`,
    cost: {
      time: 'O(n · n!)',
      space: 'O(n)',
      why: 'There are up to n! orders and copying one takes n steps. The space is for the current order, without the result.',
    },
    follow: [
      'What if you only need the number of orders?',
      'Then I don’t build them. It’s n! without a late person. With one, it’s (n - 1) · (n - 1)!, because n - 1 people can go first and the rest can be in any order.',
    ],
  },
  {
    id: 'exact-packs',
    title: 'Pack an exact order',
    pattern: 'backtrack',
    level: 2,
    minutes: 20,
    fn: 'packWays',
    params: [
      ['sizes', 'number[]'],
      ['total', 'number'],
    ],
    out: 'number[][]',
    prompt: [
      'A shop sells coffee filters in packs of fixed sizes. A customer wants exactly `total` filters. You can use each pack size as often as you like, or not at all.',
      'Return every combination of packs that adds up to exactly `total`. Write a combination as a list of pack sizes. `[3, 3, 6]` and `[3, 6, 3]` are the same combination, so return only one of them.',
      'The combinations, and the sizes inside each one, can be in any order. If nothing works, return an empty list.',
    ],
    limits: ['1 to 10 different sizes', '1 ≤ size, total ≤ 100', 'At most 1,000 combinations'],
    cases: [
      [
        [[3, 4, 6], 12],
        [
          [3, 3, 3, 3],
          [3, 3, 6],
          [4, 4, 4],
          [6, 6],
        ],
      ],
      [[[4, 6], 9], [], 'Even sizes never add up to 9.'],
      [
        [[8, 3, 2], 8],
        [[8], [2, 3, 3], [2, 2, 2, 2]],
      ],
      [[[5], 5], [[5]]],
      [[[5], 15], [[5, 5, 5]]],
      [[[10, 20], 5], []],
      [[[9, 2, 3], 5], [[2, 3]]],
      [
        [[6, 4, 9], 18],
        [
          [9, 9],
          [6, 6, 6],
          [6, 4, 4, 4],
        ],
      ],
      [
        [[1, 2], 4],
        [
          [1, 1, 1, 1],
          [1, 1, 2],
          [2, 2],
        ],
      ],
      [
        [[10, 2], 12],
        [
          [2, 10],
          [2, 2, 2, 2, 2, 2],
        ],
      ],
    ],
    compare: 'deep',
    show: 2,
    big: '() => [[7, 3, 6, 4, 5], 60]',
    ask: [
      ['Can I use the same size more than once?', 'Yes, as often as you like.', true],
      ['Is the same mix in a different order a new combination?', 'No. Return each mix once.', true],
      ['Are the sizes sorted?', 'No, and they’re all different.', true],
      ['Which brand are the filters?', 'Any brand. Only the numbers count.', false],
    ],
    hints: [
      'How can you write down combinations so that the same mix never appears in two different orders?',
      'Decide on a fixed order of sizes. Once you move on to the next size, you never go back to an earlier one.',
      'Sort the sizes. From the current position, try each size from there on, subtract it, and continue from the same position. Save a copy at 0. Stop when a size is larger than what’s left.',
    ],
    js: `function packWays(sizes, total) {
  const sorted = [...sizes].sort((a, b) => a - b)
  const ways = []
  const packs = []
  function add(from, left) {
    if (left === 0) {
      ways.push([...packs])
      return
    }
    for (let i = from; i < sorted.length && sorted[i] <= left; i++) {
      packs.push(sorted[i])
      add(i, left - sorted[i])
      packs.pop()
    }
  }
  add(0, total)
  return ways
}`,
    py: `def pack_ways(sizes, total):
    sizes = sorted(sizes)
    ways = []
    packs = []

    def add(start, left):
        if left == 0:
            ways.append(packs[:])
            return
        for i in range(start, len(sizes)):
            if sizes[i] > left:
                break
            packs.append(sizes[i])
            add(i, left - sizes[i])
            packs.pop()

    add(0, total)
    return ways`,
    cost: {
      time: 'O(n^(t/m))',
      space: 'O(t/m)',
      why: 'Here t is the total and m is the smallest size. A combination has at most t/m packs with up to n choices each. In practice the fixed order cuts off most of that.',
    },
    follow: [
      'What if the customer only asks how many combinations there are?',
      'Then I’d use dynamic programming. For each size, I update how many ways there are to reach every total. That takes O(n · total) and never builds a list.',
    ],
  },
  {
    id: 'welcome-bags',
    title: 'All possible welcome bags',
    pattern: 'backtrack',
    level: 2,
    minutes: 20,
    fn: 'welcomeBags',
    params: [['items', 'string[]']],
    out: 'string[][]',
    prompt: [
      'You have a table of gifts for a new colleague. `items` lists every gift, and the same thing can be there more than once. Two mugs are the same to everyone.',
      'Return every different bag you could pack from these gifts. The empty bag counts, and so does the bag with everything. Each bag can only appear once.',
      'The bags, and the gifts inside each bag, can be in any order.',
    ],
    limits: ['0 to 24 items, with names of 1 to 20 lowercase letters', 'At most 1,000 different bags'],
    cases: [
      [
        [['mug', 'pen', 'mug']],
        [[], ['mug'], ['pen'], ['mug', 'mug'], ['mug', 'pen'], ['mug', 'mug', 'pen']],
        'The two mugs are the same, so there is only one bag with a single mug.',
      ],
      [[['cap']], [[], ['cap']]],
      [[[]], [[]], 'With no gifts, the empty bag is the only one.'],
      [[['pen', 'pen', 'pen']], [[], ['pen'], ['pen', 'pen'], ['pen', 'pen', 'pen']]],
      [
        [['mug', 'pen', 'cap']],
        [
          [],
          ['mug'],
          ['pen'],
          ['cap'],
          ['mug', 'pen'],
          ['mug', 'cap'],
          ['pen', 'cap'],
          ['mug', 'pen', 'cap'],
        ],
      ],
      [
        [['pen', 'mug', 'pen', 'mug']],
        [
          [],
          ['pen'],
          ['mug'],
          ['pen', 'pen'],
          ['mug', 'mug'],
          ['pen', 'mug'],
          ['pen', 'pen', 'mug'],
          ['pen', 'mug', 'mug'],
          ['pen', 'pen', 'mug', 'mug'],
        ],
      ],
      [
        [['cap', 'pen', 'cap', 'cap']],
        [
          [],
          ['cap'],
          ['cap', 'cap'],
          ['cap', 'cap', 'cap'],
          ['pen'],
          ['pen', 'cap'],
          ['pen', 'cap', 'cap'],
          ['pen', 'cap', 'cap', 'cap'],
        ],
      ],
      [[['tea', 'tea']], [[], ['tea'], ['tea', 'tea']]],
    ],
    compare: 'deep',
    show: 3,
    big: "() => [Array.from({ length: 24 }, (_, i) => ['mug', 'pen', 'cap'][i % 3])]",
    ask: [
      ['Are two mugs different from each other?', 'No. A bag with either mug is the same bag.', true],
      ['Does the empty bag count?', 'Yes.', true],
      ['Are equal items next to each other in the list?', 'Not always.', true],
      ['What color are the mugs?', 'All the same. You can ignore it.', false],
    ],
    hints: [
      'Where do duplicates come from if you choose yes or no for each single gift?',
      'Think in kinds, not single gifts. For each kind, the only question is how many go into the bag.',
      'Count each kind. Go through the kinds one at a time and try every amount from none to all of them. When you’ve decided on every kind, save a copy of the bag.',
    ],
    js: `function welcomeBags(items) {
  const counts = new Map()
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1)
  const kinds = [...counts]
  const bags = []
  const bag = []
  function choose(k) {
    if (k === kinds.length) {
      bags.push([...bag])
      return
    }
    const [item, count] = kinds[k]
    choose(k + 1)
    for (let i = 0; i < count; i++) {
      bag.push(item)
      choose(k + 1)
    }
    bag.length -= count
  }
  choose(0)
  return bags
}`,
    py: `from collections import Counter

def welcome_bags(items):
    bags = [[]]
    for item, count in Counter(items).items():
        bags = [bag + [item] * n for bag in bags for n in range(count + 1)]
    return bags`,
    cost: {
      time: 'O(n · b)',
      space: 'O(n)',
      why: 'Here b is the number of different bags, and copying one takes up to n steps. The space is for the bag in progress, without the result.',
    },
    follow: [
      'How many bags will there be?',
      'For each kind I can take 0 up to all of them, so I multiply count plus one over all kinds. If everything is different, that’s 2 to the power of n.',
    ],
  },
  {
    id: 'read-the-code-aloud',
    title: 'A code without dashes',
    pattern: 'backtrack',
    level: 2,
    minutes: 25,
    fn: 'possibleCodes',
    params: [
      ['digits', 'string'],
      ['parts', 'number'],
      ['highest', 'number'],
    ],
    out: 'string[]',
    prompt: [
      'A device code is a row of whole numbers with dashes between them, such as `12-0-3`. A customer read one to the support team, but left out the dashes. You have all the `digits` in the right order.',
      'The code has exactly `parts` numbers. Each one is from 0 to `highest` and has no extra zero in front. So `0` is fine, but `03` and `00` are not.',
      'Return every code that it could have been, with dashes, in any order. Use all the digits. If none is possible, return an empty list.',
    ],
    limits: ['1 to 40 digits', '1 ≤ parts ≤ 14', '9 ≤ highest ≤ 999', 'At most 1,000 possible codes'],
    cases: [
      [['1203', 3, 50], ['1-20-3', '12-0-3'], '`1-2-03` has an extra zero in front of the 3.'],
      [['25525', 2, 255], ['255-25'], 'Every other cut makes a number above 255.'],
      [['000', 3, 9], ['0-0-0']],
      [['000', 2, 9], []],
      [['12', 3, 9], [], 'Two digits can’t make three numbers.'],
      [['7', 1, 9], ['7']],
      [['99', 1, 50], []],
      [['5050', 2, 50], ['50-50']],
      [
        ['110020', 4, 110],
        ['1-10-0-20', '11-0-0-20', '1-100-2-0', '110-0-2-0'],
      ],
      [
        ['1234', 2, 999],
        ['1-234', '12-34', '123-4'],
      ],
    ],
    compare: 'order',
    show: 2,
    big: "() => ['1'.repeat(40), 14, 255]",
    ask: [
      ['Is 0 allowed as a number?', 'Yes, as a single 0. Not 00 or 03.', true],
      ['Is `highest` itself allowed?', 'Yes.', true],
      ['Do I have to use all the digits?', 'Yes, in the order given.', true],
      ['Which device is it?', 'All devices use the same kind of code.', false],
    ],
    hints: [
      'If you decide where the first number ends, what’s left to solve?',
      'The rest is the same task with fewer digits and one number less. Give up early when the digits left are too many or too few for the numbers left.',
      'Try one digit, then two, then three for the next number. Skip a number above the maximum, and stop after a leading zero. Go on with the rest, and save the code when both the digits and the numbers are used up.',
    ],
    js: `function possibleCodes(digits, parts, highest) {
  const width = String(highest).length
  const codes = []
  const code = []
  function cut(start) {
    const left = digits.length - start
    const missing = parts - code.length
    if (left < missing || left > missing * width) return
    if (missing === 0) {
      codes.push(code.join('-'))
      return
    }
    const longest = digits[start] === '0' ? 1 : Math.min(width, left)
    for (let size = 1; size <= longest; size++) {
      const number = digits.slice(start, start + size)
      if (Number(number) > highest) break
      code.push(number)
      cut(start + size)
      code.pop()
    }
  }
  cut(0)
  return codes
}`,
    py: `def possible_codes(digits, parts, highest):
    width = len(str(highest))
    codes = []
    code = []

    def cut(start):
        left = len(digits) - start
        missing = parts - len(code)
        if left < missing or left > missing * width:
            return
        if missing == 0:
            codes.append('-'.join(code))
            return
        longest = 1 if digits[start] == '0' else min(width, left)
        for end in range(start + 1, start + longest + 1):
            number = digits[start:end]
            if int(number) > highest:
                break
            code.append(number)
            cut(end)
            code.pop()

    cut(0)
    return codes`,
    cost: {
      time: 'O(3^p)',
      space: 'O(p)',
      why: 'Here p is the number of parts. Each number has at most three lengths, and the check on the digits left cuts off most dead ends.',
    },
    follow: [
      'What if you only need to know how many codes are possible?',
      'Then I’d remember the count for each pair of start position and numbers left. Many different cuts lead to the same pair, so it’s only digits times parts states.',
    ],
  },
  {
    id: 'word-on-the-wall',
    title: 'Trace a word on the wall',
    pattern: 'backtrack',
    level: 2,
    minutes: 25,
    fn: 'canTrace',
    params: [
      ['rows', 'string[]'],
      ['word', 'string'],
    ],
    out: 'boolean',
    prompt: [
      'The office has a wall of letter tiles. `rows` holds the letters, one string for each row, and all rows have the same length.',
      'You trace a word with your finger: start on any tile, then move to the tile above, below, left or right. You can’t move diagonally, and you can use each tile only once per word.',
      'Return `true` if you can trace `word`, and `false` if not.',
    ],
    limits: [
      '1 to 100 rows and columns',
      '1 to 60 letters in `word`',
      'Walls with more than 20 tiles have mixed letters, so most paths end after a few steps',
      'Only the letters A to Z',
    ],
    cases: [
      [
        [['PLAN', 'OTES', 'REAM'], 'TEAM'],
        true,
        'Start at the T, go down to the E in the last row, then right.',
      ],
      [
        [['PLAN', 'OTES', 'REAM'], 'POET'],
        false,
        'From the O, both E tiles are too far. Diagonal moves don’t count.',
      ],
      [[['PLAN', 'OTES', 'REAM'], 'PLP'], false, 'There is only one P, and you can use it once.'],
      [[['A'], 'A'], true],
      [[['A'], 'AA'], false],
      [[['AAA', 'ABC'], 'AAABC'], true],
      [[['SEES', 'EXXE', 'SEEN'], 'SEESEN'], true],
      [[['ABCD'], 'DCBA'], true],
      [[['ABA', 'AAA', 'ABB'], 'AAAABA'], true],
      [[['AB', 'BB', 'AA', 'BA'], 'ABABAABB'], true],
      [[['ABCD'], 'ABD'], false],
      [[['AAB', 'AXA', 'AAA'], 'AAAAAAAB'], true, 'The way leads around the whole wall.'],
      [[['CBBC', 'BCBA', 'ABAA', 'CCCA'], 'BCABC'], true],
    ],
    show: 3,
    big: "() => { const word = Array.from({ length: 60 }, (_, i) => 'QRSTUVW'[(i * i) % 7]).join(''); const rows = Array.from({ length: 99 }, (_, r) => Array.from({ length: 100 }, (_, c) => 'QRSTUVW'[(r * 3 + c * 5 + r * c) % 7]).join('')); return [[...rows, 'X'.repeat(40) + word], word] }",
    ask: [
      ['Can I move diagonally?', 'No, only up, down, left and right.', true],
      ['Can I use the same tile twice in one word?', 'No.', true],
      [
        'Can the word run in any direction and turn corners?',
        'Yes, backwards and around corners too.',
        true,
      ],
      ['How big is one tile?', 'All tiles are the same size, so it doesn’t matter.', false],
    ],
    hints: [
      'How would you look for the word with your finger? What do you do when the next letter isn’t around?',
      'Every tile with the first letter is a possible start. From a tile, the task is the same again with the rest of the word.',
      'From a matching tile, mark it as used and try its four neighbors for the next letter. If none works, remove the mark before you go back, because another path may need this tile.',
    ],
    js: `function canTrace(rows, word) {
  const wall = rows.map((row) => [...row])
  function trace(r, c, i) {
    if (wall[r]?.[c] !== word[i]) return false
    if (i === word.length - 1) return true
    wall[r][c] = ''
    const found =
      trace(r - 1, c, i + 1) || trace(r + 1, c, i + 1) || trace(r, c - 1, i + 1) || trace(r, c + 1, i + 1)
    wall[r][c] = word[i]
    return found
  }
  return wall.some((row, r) => row.some((_, c) => trace(r, c, 0)))
}`,
    py: `def can_trace(rows, word):
    wall = [list(row) for row in rows]
    height, width = len(wall), len(wall[0])

    def trace(r, c, i):
        if not (0 <= r < height and 0 <= c < width) or wall[r][c] != word[i]:
            return False
        if i == len(word) - 1:
            return True
        wall[r][c] = ''
        found = (
            trace(r - 1, c, i + 1)
            or trace(r + 1, c, i + 1)
            or trace(r, c - 1, i + 1)
            or trace(r, c + 1, i + 1)
        )
        wall[r][c] = word[i]
        return found

    return any(trace(r, c, 0) for r in range(height) for c in range(width))`,
    cost: {
      time: 'O(t · 3^k)',
      space: 'O(t)',
      why: 'Here t is the number of tiles and k the length of the word. After the first step there are three ways to go. Most paths end early, because the next letter doesn’t match.',
    },
    follow: [
      'What would you do if most tiles showed the same letter?',
      'First I’d check that the wall has enough of each letter. Then I’d start from the end of the word whose letter is rarer, because fewer starts means far fewer paths.',
    ],
  },
  {
    id: 'sensor-plan',
    title: 'Sensors that don’t interfere',
    pattern: 'backtrack',
    level: 3,
    minutes: 35,
    fn: 'sensorPlans',
    params: [['floor', 'string[]']],
    out: 'number',
    prompt: [
      'A square office floor is divided into `n` rows and `n` columns. In `floor`, a `.` is a free spot and a `#` is a spot with a pillar, where nothing can be installed.',
      'You need one motion sensor in every row. Two sensors interfere if they’re in the same column or on the same diagonal, at any distance. Pillars don’t block the signal.',
      'Return the number of different ways to place all `n` sensors so that none of them interfere.',
    ],
    limits: ['1 ≤ n ≤ 11'],
    cases: [
      [
        [['....', '....', '....', '....']],
        2,
        'The sensors go to columns 1, 3, 0, 2 or to columns 2, 0, 3, 1.',
      ],
      [[['.#..', '....', '....', '....']], 1, 'The pillar rules out the first of the two ways.'],
      [[['.']], 1],
      [[['#']], 0],
      [[['..', '..']], 0],
      [
        [['...', '#..', '..#']],
        0,
        'A pillar stands between the first and the last spot of column 0, but sensors there would still interfere.',
      ],
      [[['.....', '.....', '.....', '.....', '.....']], 10],
      [[['.....', '.....', '..#..', '.....', '.....']], 8],
      [[['......', '......', '......', '......', '......', '......']], 4],
      [
        [['........', '........', '........', '........', '........', '........', '........', '........']],
        92,
      ],
      [[['....', '####', '....', '....']], 0],
    ],
    show: 3,
    big: "() => [Array.from({ length: 11 }, (_, r) => Array.from({ length: 11 }, (_, c) => ((r * 5 + c * 3) % 11 === 0 ? '#' : '.')).join(''))]",
    ask: [
      ['Does a pillar between two sensors stop the interference?', 'No, it only takes away a spot.', true],
      ['Are mirrored or turned plans counted separately?', 'Yes. Count every placement.', true],
      ['Do you need the plans or just the number?', 'Only the number.', true],
      ['What do the sensors cost?', 'You need n of them either way.', false],
    ],
    hints: [
      'Since each row gets exactly one sensor, what do you have to decide for each row?',
      'Work row by row. For a spot, you need a fast answer to three questions: is the column taken, and is either diagonal taken? All spots on one diagonal share the same sum or the same difference of row and column.',
      'Keep three sets: columns, row plus column, and row minus column. For each free spot in the row that is in none of them, add it to all three, count the ways for the next row, and take it out again. After the last row, that’s one way.',
    ],
    js: `function sensorPlans(floor) {
  const n = floor.length
  const columns = new Set()
  const sums = new Set()
  const differences = new Set()
  function place(row) {
    if (row === n) return 1
    let ways = 0
    for (let c = 0; c < n; c++) {
      if (floor[row][c] === '#' || columns.has(c) || sums.has(row + c) || differences.has(row - c)) continue
      columns.add(c)
      sums.add(row + c)
      differences.add(row - c)
      ways += place(row + 1)
      columns.delete(c)
      sums.delete(row + c)
      differences.delete(row - c)
    }
    return ways
  }
  return place(0)
}`,
    py: `def sensor_plans(floor):
    n = len(floor)
    columns, sums, differences = set(), set(), set()

    def place(row):
        if row == n:
            return 1
        ways = 0
        for c in range(n):
            if floor[row][c] == '#' or c in columns or row + c in sums or row - c in differences:
                continue
            columns.add(c)
            sums.add(row + c)
            differences.add(row - c)
            ways += place(row + 1)
            columns.remove(c)
            sums.remove(row + c)
            differences.remove(row - c)
        return ways

    return place(0)`,
    cost: {
      time: 'O(n!)',
      space: 'O(n)',
      why: 'Each row has at least one column less to choose from than the row before. The diagonals cut off much more, but the growth stays steep.',
    },
    follow: [
      'How would you make it faster?',
      'I’d store the taken columns and diagonals as bits in three numbers. Then one operation gives me all free spots in a row. On a floor without pillars, I’d also count only the left half of the first row and double it. If n is odd, I’d add the middle spot once.',
    ],
  },

  // Dynamic programming
  {
    id: 'promo-calendar',
    title: 'Plan the promo days',
    pattern: 'dynamic',
    level: 1,
    minutes: 15,
    fn: 'bestPromoPlan',
    params: [
      ['gains', 'number[]'],
      ['rest', 'number'],
    ],
    out: 'number',
    prompt: [
      'An online shop can run a one-day promotion. `gains[i]` is the extra profit that a promotion on day `i` would bring.',
      'Customers get tired of it, so after each promotion at least `rest` full days have to pass before the next one. With a `rest` of 2, a promotion on day 0 allows the next one on day 3.',
      'Return the highest total extra profit. You can run as many promotions as the rule allows, or none.',
    ],
    limits: ['0 to 5,000 days', '0 ≤ gains[i] ≤ 100,000', '0 ≤ rest ≤ 5,000'],
    cases: [
      [[[5, 1, 1, 9, 4], 1], 14, 'Days 0 and 3 bring 5 + 9.'],
      [[[4, 6, 5, 1, 7], 2], 13, 'Days 1 and 4 have exactly two days between them.'],
      [[[], 3], 0],
      [[[7], 2], 7],
      [[[8, 1, 1, 8], 1], 16],
      [[[3, 5, 3], 1], 6, 'The single best day isn’t part of the best plan.'],
      [[[3, 4, 3], 0], 10],
      [[[2, 9, 4], 5], 9],
      [[[0, 0, 0], 1], 0],
    ],
    show: 2,
    big: '() => [Array.from({ length: 5000 }, (_, i) => ((i * 7919) % 997) + 1), 3]',
    ask: [
      [
        'Does a rest of 1 mean one free day between two promotions?',
        'Yes. Day 0 and day 2 work, day 0 and day 1 don’t.',
        true,
      ],
      ['Can the rest be 0?', 'Yes. Then you can run one every day.', true],
      ['Can a promotion lose money?', 'No, every gain is 0 or more.', true],
      ['What does the shop sell?', 'Only the profit per day matters.', false],
    ],
    hints: [
      'Look at the last day only. What are your two options for it?',
      'Either you skip the day and keep the best result so far, or you use it and add the best result from before the rest.',
      'Store the best total for the first 0, 1, 2 and more days. For each day, take the larger of the total one day earlier and today’s gain plus the total from `rest` + 1 days earlier. Use 0 when that is before the first day.',
    ],
    js: `function bestPromoPlan(gains, rest) {
  // best[i] is the highest total for the first i days
  const best = [0]
  gains.forEach((gain, day) => {
    const before = best[Math.max(0, day - rest)]
    best.push(Math.max(best[day], before + gain))
  })
  return best[gains.length]
}`,
    py: `def best_promo_plan(gains, rest):
    # best[i] is the highest total for the first i days
    best = [0]
    for day, gain in enumerate(gains):
        before = best[max(0, day - rest)]
        best.append(max(best[day], before + gain))
    return best[-1]`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'Each day needs one comparison of two totals that I already have.',
    },
    follow: [
      'How would you also return the days themselves?',
      'I’d walk back through the totals. If a day’s total is the same as the one before, the day was skipped. Otherwise I note the day and jump back past the rest.',
    ],
  },
  {
    id: 'steepest-section',
    title: 'Where the race gets hard',
    pattern: 'dynamic',
    level: 2,
    minutes: 18,
    fn: 'biggestGain',
    params: [['changes', 'number[]']],
    out: 'number',
    prompt: [
      'A bike race goes up and down. `changes[i]` is how many meters higher the end of kilometer `i` is than its start. It’s negative if the road goes down.',
      'The organizers want to time the hardest section: one or more kilometers in a row in which the riders gain the most height, all ups and downs added together.',
      'Return the gain of that section. If the road only goes down, return the gain of the section that loses the least.',
    ],
    limits: ['1 to 200,000 kilometers', 'Each change is a whole number from -1,000 to 1,000'],
    cases: [
      [[[30, -50, 40, -10, 60, -80, 20]], 90, '40 - 10 + 60. The short descent in between is worth it.'],
      [[[-30, -10, -20]], -10, 'The section needs at least one kilometer.'],
      [[[25]], 25],
      [[[-5]], -5],
      [[[10, 20, 30]], 60],
      [[[50, -60, 40]], 50],
      [[[-20, 70, -10, 0]], 70],
      [[[8, -3, 5, -20, 9, -1, 1]], 10],
      [[[0, -4, 0]], 0],
      [[[15, -14, 2, -1, 14, -40, 13]], 16],
    ],
    show: 2,
    big: '() => [Array.from({ length: 200000 }, (_, i) => ((i * 7919 + (i >> 5) * 13) % 2001) - 1000)]',
    ask: [
      [
        'Can the section have a descent in the middle?',
        'Yes, if the climb after it makes up for that.',
        true,
      ],
      [
        'Can I return 0 for a road that only goes down?',
        'No. The section has at least one kilometer, so the answer can be negative.',
        true,
      ],
      ['Do you need the start and the end of the section?', 'No, only the gain.', true],
      [
        'How long is the race?',
        'The length of the list tells you, up to 200,000 kilometers. Pack a snack.',
        false,
      ],
    ],
    hints: [
      'Stand at the end of one kilometer. What’s the best section that ends exactly here?',
      'It either continues the best section that ended one kilometer earlier, or it starts fresh with this one. When is starting fresh better?',
      'Keep two numbers: the best gain that ends here and the best gain so far. For each kilometer, the first one becomes the larger of this change alone and this change plus the old value. Then update the second. Start both with the first kilometer.',
    ],
    js: `function biggestGain(changes) {
  let endingHere = -Infinity
  let best = -Infinity
  for (const change of changes) {
    endingHere = Math.max(change, endingHere + change)
    best = Math.max(best, endingHere)
  }
  return best
}`,
    py: `def biggest_gain(changes):
    ending_here = best = changes[0]
    for change in changes[1:]:
        ending_here = max(change, ending_here + change)
        best = max(best, ending_here)
    return best`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'Each kilometer needs two comparisons, and the answer for one of them depends only on the one before.',
    },
    follow: [
      'What if the race is a loop, and the section can cross the finish line?',
      'Then there are two cases. Either the section doesn’t cross the line, which is this solution, or the part that’s left out is one stretch in the middle. For that, I find the stretch with the lowest gain and subtract it from the total. If every change is negative, only the first case counts.',
    ],
  },
  {
    id: 'credit-packs',
    title: 'Fewest credit packs',
    pattern: 'dynamic',
    level: 2,
    minutes: 20,
    fn: 'fewestPacks',
    params: [
      ['packs', 'number[]'],
      ['credits', 'number'],
    ],
    out: 'number',
    prompt: [
      'A translation tool sells credits in packs. `packs` lists the sizes on offer, and you can buy each size as often as you like.',
      'A customer needs exactly `credits` credits, because unused ones expire. Return the smallest number of packs that adds up to exactly that amount. Return `-1` if it can’t be done, and `0` if the customer needs no credits.',
    ],
    limits: ['1 to 12 different sizes', '1 ≤ pack size ≤ 10,000', '0 ≤ credits ≤ 10,000'],
    cases: [
      [[[1, 3, 4], 6], 2, 'Two packs of 3. Taking the largest pack first would need three packs.'],
      [[[4, 6], 7], -1],
      [[[5], 0], 0],
      [[[9, 6, 1], 12], 2],
      [[[7, 5], 24], 4, 'Two packs of 7 and two packs of 5.'],
      [[[7, 5], 18], -1],
      [[[3], 9], 3],
      [[[20, 50], 10], -1],
      [[[2, 5, 10], 27], 4],
    ],
    show: 3,
    big: '() => [[37, 61, 89, 144, 233], 10000]',
    ask: [
      ['Can I buy the same size several times?', 'Yes, there’s no limit.', true],
      ['Is it all right to buy a few credits too many?', 'No, it has to be the exact amount.', true],
      ['Is there always a pack of size 1?', 'No, so some amounts are impossible.', true],
      ['What does a pack cost?', 'You only count packs here.', false],
    ],
    hints: [
      'Why does it fail to always take the largest pack that fits? Try 6 credits with packs of 1, 3 and 4.',
      'Think about the last pack you buy. Whatever is left before it is a smaller amount, and you want the best answer for that.',
      'Fill a table from 0 up to the amount. For each amount, look at every pack that fits, take the best answer for the amount without that pack, and add 1. Mark amounts that can’t be reached as infinite.',
    ],
    js: `function fewestPacks(packs, credits) {
  const fewest = Array(credits + 1).fill(Infinity)
  fewest[0] = 0
  for (let amount = 1; amount <= credits; amount++) {
    for (const pack of packs) {
      if (pack <= amount) fewest[amount] = Math.min(fewest[amount], fewest[amount - pack] + 1)
    }
  }
  return fewest[credits] === Infinity ? -1 : fewest[credits]
}`,
    py: `def fewest_packs(packs, credits):
    fewest = [0] + [float('inf')] * credits
    for amount in range(1, credits + 1):
        for pack in packs:
            if pack <= amount:
                fewest[amount] = min(fewest[amount], fewest[amount - pack] + 1)
    return fewest[credits] if fewest[credits] != float('inf') else -1`,
    cost: {
      time: 'O(n · c)',
      space: 'O(c)',
      why: 'For each of the c amounts, I try all n pack sizes once.',
    },
    follow: [
      'How would you tell the customer which packs to buy?',
      'I’d store the last pack used for each amount. Then I start at the full amount and subtract that pack again and again until I reach 0.',
    ],
  },
  {
    id: 'cheapest-aisle-route',
    title: 'The robot’s cheapest route',
    pattern: 'dynamic',
    level: 2,
    minutes: 20,
    fn: 'cheapestRoute',
    params: [['energy', 'number[][]']],
    out: 'number',
    prompt: [
      'A picking robot crosses a warehouse from the top left square to the bottom right square. It can only move one square right or one square down.',
      '`energy[r][c]` is what the square costs when the robot is on it. The first and the last square count too. A square with `-1` is blocked by a shelf, and the robot can’t enter it.',
      'Return the lowest total energy for a route, or `-1` if there is no route.',
    ],
    limits: ['1 to 300 rows and columns', 'Each square is -1 or from 0 to 1,000'],
    cases: [
      [
        [
          [
            [2, 1, 6],
            [5, 1, 3],
            [1, 4, 2],
          ],
        ],
        9,
        'Right, down, right, down: 2 + 1 + 1 + 3 + 2.',
      ],
      [
        [
          [
            [1, -1, 1],
            [1, 1, -1],
            [9, 1, 1],
          ],
        ],
        5,
        'The shelves leave only one good way.',
      ],
      [
        [
          [
            [1, -1],
            [-1, 1],
          ],
        ],
        -1,
      ],
      [[[[-1]]], -1],
      [[[[0]]], 0],
      [[[[4, 2, 3]]], 9],
      [
        [
          [
            [1, 1, 9],
            [2, 9, 9],
            [2, 1, 1],
          ],
        ],
        7,
        'The cheaper first step leads to a more expensive route.',
      ],
      [
        [
          [
            [-1, 1],
            [1, 1],
          ],
        ],
        -1,
      ],
      [
        [
          [
            [1, 1],
            [1, -1],
          ],
        ],
        -1,
      ],
      [
        [
          [
            [0, -1, 0, 0],
            [0, 0, 0, -1],
            [-1, 5, 0, 0],
          ],
        ],
        0,
      ],
      [[[[3], [-1], [2]]], -1],
    ],
    show: 3,
    big: '() => [Array.from({ length: 300 }, (_, r) => Array.from({ length: 300 }, (_, c) => (r && c && (r * 31 + c * 17) % 11 === 0 ? -1 : (r * 7919 + c * 104729) % 1000)))]',
    ask: [
      ['Does the first square count?', 'Yes, and so does the last one.', true],
      ['Can the first or the last square be blocked?', 'Yes. Then there’s no route.', true],
      ['Can the robot go back up or to the left?', 'No, only right and down.', true],
      ['How fast is the robot?', 'You’re asked for energy, not time.', false],
    ],
    hints: [
      'From which squares can the robot come to the last one?',
      'The cheapest way to a square is the cheaper of the ways to the square above it and the square on its left, plus its own cost.',
      'Go row by row and store the lowest cost for each square. A blocked square costs infinity, and so does anything outside of the grid. The first square is just its own cost.',
    ],
    js: `function cheapestRoute(energy) {
  const width = energy[0].length
  // best[c] is the lowest cost to reach column c in the current row
  const best = Array(width).fill(Infinity)
  best[0] = 0
  for (const row of energy) {
    for (let c = 0; c < width; c++) {
      const before = c > 0 ? Math.min(best[c], best[c - 1]) : best[c]
      best[c] = row[c] === -1 ? Infinity : before + row[c]
    }
  }
  return best[width - 1] === Infinity ? -1 : best[width - 1]
}`,
    py: `def cheapest_route(energy):
    blocked = float('inf')
    width = len(energy[0])
    # best[c] is the lowest cost to reach column c in the current row
    best = [0] + [blocked] * (width - 1)
    for row in energy:
        for c, cost in enumerate(row):
            before = min(best[c], best[c - 1]) if c > 0 else best[c]
            best[c] = blocked if cost == -1 else before + cost
    return best[-1] if best[-1] != blocked else -1`,
    cost: {
      time: 'O(r · c)',
      space: 'O(c)',
      why: 'Each square is computed once, and one row of results is enough.',
    },
    follow: [
      'What if the robot could move in all four directions?',
      'Then a square no longer depends only on the ones above and to the left, so this order breaks. I’d use Dijkstra’s algorithm with a heap, because no cost is negative.',
    ],
  },
  {
    id: 'battery-trader',
    title: 'Buy, store, sell, cool down',
    pattern: 'dynamic',
    level: 2,
    minutes: 25,
    fn: 'bestBatteryIncome',
    params: [['prices', 'number[]']],
    out: 'number',
    prompt: [
      'A home battery holds exactly one unit of energy. `prices[i]` is the price of one unit in hour `i`. It’s the same for buying and for selling.',
      'In each hour, the battery can do one thing: buy a unit if it’s empty, sell its unit if it’s full, or wait. After a sale it has to cool down, so it can’t buy in the very next hour.',
      'The battery starts empty. Return the highest income after all costs. It never has to trade, so the result is at least `0`.',
    ],
    limits: ['0 to 100,000 hours', '0 ≤ prices[i] ≤ 10,000'],
    cases: [
      [[[3, 8, 4, 2, 9]], 12, 'Buy at 3, sell at 8, cool down, buy at 2, sell at 9.'],
      [[[2, 5, 1, 4]], 3, 'After selling at 5, the battery has to cool down while the price is 1.'],
      [[[]], 0],
      [[[5]], 0],
      [[[9, 7, 4]], 0],
      [[[4, 4]], 0],
      [[[1, 5, 9]], 8],
      [[[6, 1, 3, 2, 4, 7]], 6],
      [[[1, 4, 2, 6, 3, 8]], 8],
      [[[2, 9, 1, 1, 9, 1, 1, 9]], 23],
    ],
    show: 2,
    big: '() => [Array.from({ length: 100000 }, (_, i) => (i * 7919 + (i % 13) * 577) % 10000)]',
    ask: [
      ['Can the battery hold more than one unit?', 'No, it’s either empty or full.', true],
      ['Can it sell and buy in the same hour?', 'No, only one action per hour.', true],
      ['What if it’s still full at the end?', 'That’s allowed, but the unit is worth nothing then.', true],
      ['Who built the battery?', 'The rules are all that matter.', false],
    ],
    hints: [
      'At the end of an hour, in which different situations can the battery be?',
      'There are three: full, just sold, or empty and ready to buy. For each one, ask which situation you could have come from.',
      'Keep the best income for all three and update them together every hour. Full comes from full or from ready with a purchase. Just sold comes from full. Ready comes from ready or from just sold.',
    ],
    js: `function bestBatteryIncome(prices) {
  let full = -Infinity
  let sold = -Infinity
  let ready = 0
  for (const price of prices) {
    const before = { full, sold, ready }
    full = Math.max(before.full, before.ready - price)
    sold = before.full + price
    ready = Math.max(before.ready, before.sold)
  }
  return Math.max(ready, sold)
}`,
    py: `def best_battery_income(prices):
    full = float('-inf')
    sold = float('-inf')
    ready = 0
    for price in prices:
        full, sold, ready = max(full, ready - price), full + price, max(ready, sold)
    return max(ready, sold)`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'There are three numbers to update for each hour, and nothing else to store.',
    },
    follow: [
      'What if the cooldown takes several hours?',
      'I’d keep the ready values of the last hours in a list. Buying in hour i then looks at the best income from before the last sale that has cooled down. The time stays O(n).',
    ],
  },
  {
    id: 'split-the-hashtag',
    title: 'Words inside a hashtag',
    pattern: 'dynamic',
    level: 2,
    minutes: 25,
    fn: 'fewestWords',
    params: [
      ['tag', 'string'],
      ['words', 'string[]'],
    ],
    out: 'number',
    prompt: [
      'A screen reader should read hashtags as words. `tag` is a hashtag without the `#`, written in one piece. `words` is the list of words that the reader knows.',
      'Split the whole tag into known words. You can use a word more than once, and every letter has to belong to exactly one word.',
      'Many tags can be split in several ways, and fewer words usually sound better. Return the smallest number of words, or `-1` if the tag can’t be split.',
    ],
    limits: [
      '1 to 1,000 letters in `tag`',
      '0 to 1,000 different words of 1 to 20 letters',
      'Only the letters a to z',
    ],
    cases: [
      [['teamday', ['day', 'team', 'tea', 'm']], 2, '`team` and `day`.'],
      [
        ['carpetshop', ['car', 'carpets', 'pet', 'shop']],
        3,
        'It starts with `carpets`, but then `hop` is left over.',
      ],
      [['teams', ['team']], -1],
      [['hahaha', ['ha']], 3],
      [['a', []], -1],
      [['open', ['open']], 1],
      [['abcd', ['a', 'b', 'c', 'd', 'ab', 'cd']], 2],
      [['notebooksale', ['note', 'books', 'notebook', 'ale', 'sale', 'notebooks']], 2],
      [['go', ['gopher', 'g']], -1],
      [['redesign', ['re', 'red', 'design', 'sign', 'e']], 2],
    ],
    show: 3,
    big: "() => ['a'.repeat(999) + 'b', Array.from({ length: 20 }, (_, i) => 'a'.repeat(i + 1))]",
    ask: [
      ['Can I use a word more than once?', 'Yes.', true],
      ['Do all letters have to be used?', 'Yes, nothing can be left over.', true],
      ['Is upper and lower case mixed?', 'No, everything is lowercase.', true],
      ['Which app is the hashtag from?', 'They all look the same without the #.', false],
    ],
    hints: [
      'Always taking the longest word can lead to a dead end. What do you know if the last word is `shop`?',
      'If a known word ends at some position, the answer there depends only on the answer at the position where that word starts.',
      'For each position from left to right, store the fewest words that reach it. Position 0 needs none. Look back up to 20 letters. If the letters in between are a known word, compare that earlier answer plus 1.',
    ],
    js: `function fewestWords(tag, words) {
  const known = new Set(words)
  const longest = Math.max(0, ...words.map((word) => word.length))
  // fewest[i] is the answer for the first i letters
  const fewest = [0]
  for (let end = 1; end <= tag.length; end++) {
    fewest[end] = Infinity
    for (let start = Math.max(0, end - longest); start < end; start++) {
      if (fewest[start] + 1 < fewest[end] && known.has(tag.slice(start, end))) {
        fewest[end] = fewest[start] + 1
      }
    }
  }
  return fewest[tag.length] === Infinity ? -1 : fewest[tag.length]
}`,
    py: `def fewest_words(tag, words):
    known = set(words)
    longest = max((len(word) for word in words), default=0)
    # fewest[i] is the answer for the first i letters
    fewest = [0] + [float('inf')] * len(tag)
    for end in range(1, len(tag) + 1):
        for start in range(max(0, end - longest), end):
            if fewest[start] + 1 < fewest[end] and tag[start:end] in known:
                fewest[end] = fewest[start] + 1
    return fewest[-1] if fewest[-1] != float('inf') else -1`,
    cost: {
      time: 'O(n · w²)',
      space: 'O(n + words)',
      why: 'Here w is the longest word. For each position I look back at most w letters, and cutting out a piece takes up to w steps.',
    },
    follow: [
      'How would you return the words themselves?',
      'I’d also store where the last word starts for each position. From the end, I jump back from start to start and collect the pieces in reverse.',
    ],
  },
  {
    id: 'climbing-scores',
    title: 'The longest climb',
    pattern: 'dynamic',
    level: 2,
    minutes: 25,
    fn: 'longestClimb',
    params: [['scores', 'number[]']],
    out: 'number',
    prompt: [
      'A product team has one satisfaction score per release, in the order of the releases. For a slide, they want to show only releases where each score is higher than the one shown before it.',
      'They can leave out any releases, but they can’t change the order. Equal scores don’t count as higher.',
      'Return the largest number of releases that the slide can show.',
    ],
    limits: ['0 to 100,000 releases', '-1,000,000 ≤ score ≤ 1,000,000'],
    cases: [
      [[[3, 1, 4, 2, 5, 6]], 4, 'For example 3, 4, 5, 6.'],
      [[[5, 5, 5]], 1, 'Equal scores aren’t a climb.'],
      [[[]], 0],
      [[[9, 7, 4]], 1],
      [[[1, 2, 3]], 3],
      [[[50, 1, 2, 3]], 3],
      [[[1, 9, 2, 8, 3, 7, 4]], 4, 'The releases don’t have to be neighbors.'],
      [[[-3, -1, -2, 0]], 3],
      [[[4, 10, 4, 3, 8, 9, 3, 11]], 4],
      [[[2, 6, 3, 4, 1, 2, 9, 5, 8]], 5],
    ],
    show: 2,
    big: '() => [Array.from({ length: 100000 }, (_, i) => ((i * 7919) % 100003) + i)]',
    ask: [
      ['Can two equal scores follow each other?', 'No, each one has to be strictly higher.', true],
      ['Do the releases have to be next to each other?', 'No, you can leave out any in between.', true],
      ['Do you need the releases or only how many?', 'Only how many.', true],
      ['What color is the slide?', 'That’s up to the design team.', false],
    ],
    hints: [
      'Suppose you have two climbs of the same length. Which one is easier to continue?',
      'The one that ends lower. So for each length, you only need the lowest score that a climb of that length can end with.',
      'Those lowest ends are always sorted. For each score, use a binary search to find the first end that is not lower, and replace it. If there is none, add the score at the end. The number of ends is the answer.',
    ],
    js: `function longestClimb(scores) {
  // ends[i] is the lowest last score of a climb with i + 1 releases
  const ends = []
  for (const score of scores) {
    let low = 0
    let high = ends.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (ends[middle] < score) low = middle + 1
      else high = middle
    }
    ends[low] = score
  }
  return ends.length
}`,
    py: `from bisect import bisect_left

def longest_climb(scores):
    # ends[i] is the lowest last score of a climb with i + 1 releases
    ends = []
    for score in scores:
        i = bisect_left(ends, score)
        if i == len(ends):
            ends.append(score)
        else:
            ends[i] = score
    return len(ends)`,
    cost: {
      time: 'O(n log n)',
      space: 'O(n)',
      why: 'Each score needs one binary search in a list that is never longer than the answer.',
    },
    follow: [
      'Is the list of ends itself a valid climb?',
      'Not always, because a later low score can replace an early end. To return a real climb, I’d store the previous release for each one and walk back from the last.',
    ],
  },
  {
    id: 'fair-task-split',
    title: 'Split the work fairly',
    pattern: 'dynamic',
    level: 2,
    minutes: 25,
    fn: 'smallestGap',
    params: [['hours', 'number[]']],
    out: 'number',
    prompt: [
      'Two colleagues take over a project. `hours` holds the estimate for each open task. Every task goes to exactly one of them, and tasks can’t be shared.',
      'Return the smallest possible difference between their total hours. One of them may end up with no tasks at all.',
    ],
    limits: ['0 to 60 tasks', '1 ≤ hours[i] ≤ 500'],
    cases: [
      [[[8, 7, 6, 5, 4]], 0, '8 + 7 and 6 + 5 + 4 are both 15.'],
      [[[1, 1, 10]], 8, 'The long task alone is more than all the others.'],
      [[[]], 0],
      [[[9]], 9],
      [[[5, 5]], 0],
      [[[3, 3, 2, 2, 2]], 0, 'Handing out the longest task first gives 7 and 5.'],
      [[[2, 4, 6, 9]], 1],
      [[[10, 10, 10, 3]], 7],
      [[[7, 7, 7, 7, 1]], 1],
      [[[20, 14, 13, 12, 1]], 4],
    ],
    show: 2,
    big: '() => [Array.from({ length: 60 }, (_, i) => 101 + ((i * 7919) % 397))]',
    ask: [
      ['Do both need the same number of tasks?', 'No, only the hours count.', true],
      ['Do all tasks have to be handed out?', 'Yes.', true],
      ['Are the hours whole numbers?', 'Yes, at least 1 each.', true],
      ['Which colleague gets more?', 'It doesn’t matter, only the difference does.', false],
    ],
    hints: [
      'If you know the hours of one person, do you still have to compute those of the other?',
      'The question becomes: which totals can one person reach? You want the one that is closest to half of all hours.',
      'Start with the total 0. For each task, every reachable total plus the task is reachable too. At the end, take the largest reachable total up to half. The gap is all hours minus twice that total.',
    ],
    js: `function smallestGap(hours) {
  const all = hours.reduce((sum, h) => sum + h, 0)
  const half = Math.floor(all / 2)
  const reachable = Array(half + 1).fill(false)
  reachable[0] = true
  for (const h of hours) {
    // From high to low, so that each task is used only once
    for (let total = half; total >= h; total--) {
      if (reachable[total - h]) reachable[total] = true
    }
  }
  return all - 2 * reachable.lastIndexOf(true)
}`,
    py: `def smallest_gap(hours):
    everything = sum(hours)
    reachable = {0}
    for h in hours:
        reachable |= {total + h for total in reachable}
    return min(abs(everything - 2 * total) for total in reachable)`,
    cost: {
      time: 'O(n · s)',
      space: 'O(s)',
      why: 'Here s is the sum of all hours. For each task I go through every possible total once.',
    },
    follow: [
      'What if there were only 30 tasks, but each could take a billion seconds?',
      'Then a table of totals is too large. I’d split the tasks into two halves, list the 2¹⁵ sums of each half, sort them, and look for the best pair with two pointers.',
    ],
  },
  {
    id: 'cheapest-correction',
    title: 'The cheapest correction',
    pattern: 'dynamic',
    level: 3,
    minutes: 35,
    fn: 'cheapestFix',
    params: [
      ['typed', 'string'],
      ['target', 'string'],
      ['add', 'number'],
      ['remove', 'number'],
      ['replace', 'number'],
    ],
    out: 'number',
    prompt: [
      'A spelling checker compares what someone typed with a word from its list. It turns `typed` into `target` with three kinds of steps: add one letter anywhere, remove one letter, or replace one letter with another.',
      'Each kind of step has its own price: `add`, `remove` and `replace`. Letters that stay as they are cost nothing.',
      'Return the lowest total price that turns `typed` into `target`.',
    ],
    limits: [
      '0 to 1,000 letters in each word',
      'Only the letters a to z',
      '1 ≤ add, remove, replace ≤ 100',
    ],
    cases: [
      [['kofee', 'coffee', 1, 1, 1], 2, 'Replace the k with a c and add an f.'],
      [['kofee', 'coffee', 1, 1, 3], 3, 'Now it’s cheaper to remove the k and add a c than to replace it.'],
      [['', 'abc', 2, 5, 5], 6],
      [['abc', '', 2, 5, 5], 15],
      [['', '', 1, 1, 1], 0],
      [['same', 'same', 4, 4, 4], 0],
      [['ab', 'ba', 1, 1, 5], 2],
      [['xabcdef', 'abcdef', 1, 1, 1], 1],
      [['abc', 'axc', 4, 3, 9], 7],
      [['abcde', 'de', 1, 2, 1], 6],
      [['planing', 'planning', 3, 1, 1], 3],
      [['sunday', 'monday', 5, 5, 2], 4],
    ],
    show: 2,
    big: "() => ['abcde'.repeat(200), 'badce'.repeat(200), 3, 2, 4]",
    ask: [
      [
        'Can replacing cost more than removing and adding?',
        'Yes. Then remove and add is the better way.',
        true,
      ],
      ['Can either word be empty?', 'Yes, both can.', true],
      [
        'Is swapping two neighboring letters a single step?',
        'No. You need the three kinds of steps for it.',
        true,
      ],
      ['Which language is the word in?', 'Letters are letters. The method is the same.', false],
    ],
    hints: [
      'Look at the last letter of both words. If they’re equal, what’s left to do?',
      'If they differ, one of three steps comes last. Each one leaves the same question for two shorter beginnings of the words.',
      'Fill a table with the price for each pair of beginnings. The first row only adds and the first column only removes. Every other cell takes the best of three: from above plus remove, from the left plus add, and from the diagonal plus replace, or plus nothing if the letters match.',
    ],
    js: `function cheapestFix(typed, target, add, remove, replace) {
  // prices[j] turns the letters typed so far into the first j letters of the target
  let prices = Array.from({ length: target.length + 1 }, (_, j) => j * add)
  for (let i = 1; i <= typed.length; i++) {
    const next = [i * remove]
    for (let j = 1; j <= target.length; j++) {
      const keep = prices[j - 1] + (typed[i - 1] === target[j - 1] ? 0 : replace)
      next[j] = Math.min(keep, prices[j] + remove, next[j - 1] + add)
    }
    prices = next
  }
  return prices[target.length]
}`,
    py: `def cheapest_fix(typed, target, add, remove, replace):
    # prices[j] turns the letters typed so far into the first j letters of the target
    prices = [j * add for j in range(len(target) + 1)]
    for i, letter in enumerate(typed, 1):
        row = [i * remove]
        for j, wanted in enumerate(target, 1):
            keep = prices[j - 1] + (0 if letter == wanted else replace)
            row.append(min(keep, prices[j] + remove, row[j - 1] + add))
        prices = row
    return prices[-1]`,
    cost: {
      time: 'O(m · n)',
      space: 'O(n)',
      why: 'There’s one cell for each pair of positions, and I only need the row before the current one.',
    },
    follow: [
      'The checker has 50,000 words. How do you find the closest ones quickly?',
      'I wouldn’t compare all of them. A trie lets words with the same beginning share their rows, and I can drop a branch as soon as its whole row is above the best price so far.',
    ],
  },

  // Grids, math and text
  {
    id: 'missing-laptop',
    title: 'The laptop that didn’t come back',
    pattern: 'grids',
    level: 1,
    minutes: 10,
    fn: 'missingLaptop',
    params: [['scans', 'number[]']],
    out: 'number',
    prompt: [
      'The IT desk lends out laptops. Each laptop is scanned once when it leaves and once when it comes back. `scans` holds the laptop numbers of the whole day, in the order of the scans.',
      'Tonight, exactly one laptop is still out, so its number was scanned only once. Return that number.',
      'Try to do it without a set or a table that grows with the list.',
    ],
    limits: [
      '1 to 200,000 scans',
      '1 ≤ number ≤ 1,000,000,000',
      'Every number appears exactly twice, except for one',
    ],
    cases: [
      [[[7, 3, 7, 9, 3]], 9, '7 and 3 came back.'],
      [[[12]], 12],
      [[[5, 5, 8]], 8],
      [[[4, 6, 6, 1, 4]], 1],
      [[[1000000000, 2, 999999999, 2, 1000000000]], 999999999],
      [[[1, 2, 3, 1, 2, 3, 6]], 6],
      [[[30, 10, 20, 20, 10]], 30],
    ],
    show: 2,
    big: '() => [Array.from({ length: 199999 }, (_, i) => (i < 100000 ? i + 1 : i - 99999))]',
    ask: [
      ['Is it always exactly one laptop?', 'Yes. All others were scanned exactly twice.', true],
      [
        'Are the two scans of a laptop next to each other?',
        'Not always. Other scans can come in between.',
        true,
      ],
      ['Can a laptop go out twice in one day?', 'No.', true],
      ['Who has the laptop?', 'The desk will find out once it has the number.', false],
    ],
    hints: [
      'A set of open laptops works. Can a single number do the same job?',
      'You need an operation where the second scan cancels the first one, whatever happens in between. Look at the bits of each number.',
      'Combine all numbers with exclusive or (XOR). A number combined with itself is 0, and the order doesn’t matter. So all pairs disappear and the single number stays.',
    ],
    js: `function missingLaptop(scans) {
  let open = 0
  for (const laptop of scans) open ^= laptop
  return open
}`,
    py: `def missing_laptop(scans):
    still_out = 0
    for laptop in scans:
        still_out ^= laptop
    return still_out`,
    cost: { time: 'O(n)', space: 'O(1)', why: 'It’s one pass with a single number in memory.' },
    follow: [
      'What if two laptops are still out?',
      'Then the result is both numbers combined with XOR. I pick any bit that is 1 in it, because the two laptops differ there. I split all scans by that bit and do the same thing in each group.',
    ],
  },
  {
    id: 'add-long-numbers',
    title: 'Add numbers that are too long',
    pattern: 'grids',
    level: 1,
    minutes: 15,
    fn: 'addLong',
    params: [
      ['a', 'string'],
      ['b', 'string'],
    ],
    out: 'string',
    prompt: [
      'A finance system stores very large whole numbers as text, because they don’t fit into a normal number. `a` and `b` are two of them.',
      'Return their sum as text, without extra zeros in front. Don’t convert a whole input into a number, and don’t use a type for big numbers. Work with the digits.',
    ],
    limits: [
      '1 to 10,000 digits each',
      'Only the digits 0 to 9, no sign',
      'No extra zeros in front, but `0` itself is possible',
    ],
    cases: [
      [['958', '67'], '1025'],
      [['0', '0'], '0'],
      [['999', '1'], '1000', 'One carry runs through all the digits.'],
      [['5', '12345'], '12350'],
      [['0', '78'], '78'],
      [['99999999999999999999', '1'], '100000000000000000000'],
      [
        ['123456789012345678901234567890', '987654321098765432109876543210'],
        '1111111110111111111011111111100',
      ],
      [
        ['9007199254740993', '0'],
        '9007199254740993',
        'A normal JavaScript number would turn the 3 into a 2.',
      ],
    ],
    show: 3,
    ask: [
      ['Can the numbers have different lengths?', 'Yes.', true],
      ['Can they be negative or have decimals?', 'No, they’re whole numbers from 0 up.', true],
      ['May I convert the text into a big integer?', 'No. The point is to add the digits yourself.', true],
      ['Which currency is it?', 'The sum is the same in every currency.', false],
    ],
    hints: [
      'How did you add two long numbers on paper?',
      'Start at the last digit of both numbers and remember what you carry. If one number runs out, use 0 for its missing digits.',
      'Go from right to left while there are digits or a carry left. Add both digits and the carry, write down the last digit of that sum, and carry the rest. Reverse what you wrote at the end.',
    ],
    js: `function addLong(a, b) {
  const digits = []
  let i = a.length - 1
  let j = b.length - 1
  let carry = 0
  while (i >= 0 || j >= 0 || carry) {
    const sum = Number(a[i--] ?? 0) + Number(b[j--] ?? 0) + carry
    digits.push(sum % 10)
    carry = sum > 9 ? 1 : 0
  }
  return digits.reverse().join('')
}`,
    py: `def add_long(a, b):
    digits = []
    i, j = len(a) - 1, len(b) - 1
    carry = 0
    while i >= 0 or j >= 0 or carry:
        total = carry
        if i >= 0:
            total += int(a[i])
        if j >= 0:
            total += int(b[j])
        digits.append(str(total % 10))
        carry = total // 10
        i -= 1
        j -= 1
    return ''.join(reversed(digits))`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'Here n is the longer length. Each digit is used once, and the result has at most one digit more.',
    },
    follow: [
      'Why do you collect the digits in a list and not put each one in front of a string?',
      'Putting a digit in front can copy the whole string every time, which adds up to O(n²). A list that I reverse once stays O(n).',
    ],
  },
  {
    id: 'turn-the-photo',
    title: 'Turn a photo',
    pattern: 'grids',
    level: 2,
    minutes: 20,
    fn: 'turnPhoto',
    params: [
      ['pixels', 'number[][]'],
      ['turns', 'number'],
    ],
    out: 'number[][]',
    prompt: [
      'A photo editor has a button that turns a square photo by 90 degrees clockwise. `pixels` holds the rows of the photo from top to bottom, and `turns` says how often someone pressed the button.',
      'Return the photo after all the turns. In an interview, you’d be asked to change `pixels` itself and not to build a second grid, so try it that way and return `pixels` at the end.',
    ],
    limits: ['1 to 200 rows, with as many columns as rows', '0 ≤ turns ≤ 1,000,000,000'],
    cases: [
      [
        [
          [
            [1, 2],
            [3, 4],
          ],
          1,
        ],
        [
          [3, 1],
          [4, 2],
        ],
        'The left column becomes the top row, read from bottom to top.',
      ],
      [
        [
          [
            [5, 0, 0],
            [5, 0, 0],
            [5, 5, 5],
          ],
          1,
        ],
        [
          [5, 5, 5],
          [5, 0, 0],
          [5, 0, 0],
        ],
        'It was a capital L. Now its long side is at the top.',
      ],
      [
        [
          [
            [1, 2],
            [3, 4],
          ],
          0,
        ],
        [
          [1, 2],
          [3, 4],
        ],
      ],
      [
        [
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
          ],
          2,
        ],
        [
          [9, 8, 7],
          [6, 5, 4],
          [3, 2, 1],
        ],
      ],
      [
        [
          [
            [1, 2],
            [3, 4],
          ],
          3,
        ],
        [
          [2, 4],
          [1, 3],
        ],
      ],
      [
        [
          [
            [1, 2],
            [3, 4],
          ],
          4,
        ],
        [
          [1, 2],
          [3, 4],
        ],
      ],
      [[[[5]], 7], [[5]]],
      [
        [
          [
            [1, 2, 3, 4],
            [5, 6, 7, 8],
            [9, 10, 11, 12],
            [13, 14, 15, 16],
          ],
          5,
        ],
        [
          [13, 9, 5, 1],
          [14, 10, 6, 2],
          [15, 11, 7, 3],
          [16, 12, 8, 4],
        ],
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 200 }, (_, r) => Array.from({ length: 200 }, (_, c) => r * 200 + c)), 999999999]',
    ask: [
      ['Is the photo always square?', 'Yes.', true],
      ['Can someone press the button very often?', 'Yes, up to a billion times.', true],
      ['Should I change the grid itself?', 'Yes, if you can. Then return it.', true],
      ['What’s in the photo?', 'The numbers are just pixels.', false],
    ],
    hints: [
      'What does the photo look like after four turns?',
      'So at most three turns matter. For one turn, think of two simple steps that you can do in place, such as mirroring.',
      'Take the remainder of turns divided by 4. For each turn, turn the rows upside down, so that the last row comes first. Then swap each pixel above the diagonal with its partner below.',
    ],
    js: `function turnPhoto(pixels, turns) {
  for (let turn = 0; turn < turns % 4; turn++) {
    pixels.reverse()
    for (let r = 0; r < pixels.length; r++) {
      for (let c = r + 1; c < pixels.length; c++) {
        ;[pixels[r][c], pixels[c][r]] = [pixels[c][r], pixels[r][c]]
      }
    }
  }
  return pixels
}`,
    py: `def turn_photo(pixels, turns):
    for _ in range(turns % 4):
        pixels.reverse()
        for r in range(len(pixels)):
            for c in range(r + 1, len(pixels)):
                pixels[r][c], pixels[c][r] = pixels[c][r], pixels[r][c]
    return pixels`,
    cost: {
      time: 'O(n²)',
      space: 'O(1)',
      why: 'Each of the n² pixels moves a fixed number of times, and at most three turns are needed.',
    },
    follow: [
      'What if the photo isn’t square?',
      'Then the number of rows and columns changes with each turn, so it no longer fits in the same grid. I’d build a new one, where pixel (r, c) moves to row c and column height - 1 - r.',
    ],
  },
  {
    id: 'shelf-walk',
    title: 'Walk around the storage room',
    pattern: 'grids',
    level: 2,
    minutes: 20,
    fn: 'inspectionWalk',
    params: [['boxes', 'number[][]']],
    out: 'number[]',
    prompt: [
      'A camera robot takes pictures of all boxes in a storage room. `boxes` is a grid of box numbers.',
      'The robot starts at the top left and drives along the outer edge: right, down, left and up again. Then it does the same with the next ring inside, until it has passed every box once.',
      'Return the box numbers in the order of the pictures. The same number can be in the room more than once.',
    ],
    limits: ['1 to 400 rows and columns', 'The grid doesn’t have to be square'],
    cases: [
      [
        [
          [
            [10, 20, 30],
            [80, 90, 40],
            [70, 60, 50],
          ],
        ],
        [10, 20, 30, 40, 50, 60, 70, 80, 90],
      ],
      [
        [
          [
            [7, 3, 9, 1],
            [2, 8, 4, 6],
            [5, 1, 3, 2],
          ],
        ],
        [7, 3, 9, 1, 6, 2, 3, 1, 5, 2, 8, 4],
        'The last ring is a single row, and each box still counts once.',
      ],
      [[[[4]]], [4]],
      [[[[1, 2, 3]]], [1, 2, 3]],
      [[[[1], [2], [3]]], [1, 2, 3]],
      [
        [
          [
            [1, 2],
            [3, 4],
          ],
        ],
        [1, 2, 4, 3],
      ],
      [
        [
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
            [10, 11, 12],
            [13, 14, 15],
          ],
        ],
        [1, 2, 3, 6, 9, 12, 15, 14, 13, 10, 7, 4, 5, 8, 11],
      ],
      [
        [
          [
            [1, 1, 2],
            [2, 3, 3],
            [1, 2, 1],
          ],
        ],
        [1, 1, 2, 3, 1, 2, 1, 2, 3],
        'Some boxes share a number. Each one gets its own picture.',
      ],
      [
        [
          [
            [1, 2],
            [3, 4],
            [5, 6],
          ],
        ],
        [1, 2, 4, 6, 5, 3],
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 400 }, (_, r) => Array.from({ length: 400 }, (_, c) => r * 400 + c))]',
    ask: [
      ['Is the room always square?', 'No, it can be any rectangle, even a single row.', true],
      [
        'Can two boxes have the same number?',
        'Yes, so you can’t use the number to see where you’ve been.',
        true,
      ],
      ['Does the robot always go clockwise?', 'Yes, starting at the top left.', true],
      ['What’s in the boxes?', 'The robot only reads the numbers.', false],
    ],
    hints: [
      'After one full ring, what’s left is a smaller room. How can you describe that room with four numbers?',
      'Keep the borders: top, bottom, left and right. Each side of a ring runs along one of them.',
      'Walk the top row, then the right column below it. Only if there is more than one row and more than one column left, walk the bottom row back and the left column up. Then move all four borders inward.',
    ],
    js: `function inspectionWalk(boxes) {
  const walk = []
  let top = 0
  let left = 0
  let bottom = boxes.length - 1
  let right = boxes[0].length - 1
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) walk.push(boxes[top][c])
    for (let r = top + 1; r <= bottom; r++) walk.push(boxes[r][right])
    if (top < bottom && left < right) {
      for (let c = right - 1; c >= left; c--) walk.push(boxes[bottom][c])
      for (let r = bottom - 1; r > top; r--) walk.push(boxes[r][left])
    }
    top++
    left++
    bottom--
    right--
  }
  return walk
}`,
    py: `def inspection_walk(boxes):
    walk = []
    top, left = 0, 0
    bottom, right = len(boxes) - 1, len(boxes[0]) - 1
    while top <= bottom and left <= right:
        walk.extend(boxes[top][left:right + 1])
        for r in range(top + 1, bottom + 1):
            walk.append(boxes[r][right])
        if top < bottom and left < right:
            for c in range(right - 1, left - 1, -1):
                walk.append(boxes[bottom][c])
            for r in range(bottom - 1, top, -1):
                walk.append(boxes[r][left])
        top += 1
        left += 1
        bottom -= 1
        right -= 1
    return walk`,
    cost: {
      time: 'O(r · c)',
      space: 'O(1)',
      why: 'Every box is read once. Apart from the result, I only keep the four borders.',
    },
    follow: [
      'How would you find out which picture shows the box in row r and column c, without the whole walk?',
      'The ring number is the smallest distance to any edge. I add up the sizes of the rings outside of it, which is a simple formula, and then count the steps along that one ring.',
    ],
  },
  {
    id: 'ticket-code',
    title: 'A code from a huge power',
    pattern: 'grids',
    level: 2,
    minutes: 20,
    fn: 'ticketCode',
    params: [
      ['base', 'number'],
      ['steps', 'number'],
      ['size', 'number'],
    ],
    out: 'number',
    prompt: [
      'An event app makes ticket codes. It starts with 1 and multiplies by `base` exactly `steps` times. The code is the remainder when you divide the result by `size`.',
      'With a base of 3, 4 steps and a size of 10, the result is 81 and the code is 1.',
      'Return the code. The full result can have far more digits than your computer can store, so you can’t compute it first. Don’t use a built-in function that does the whole job.',
    ],
    limits: ['1 ≤ base ≤ 1,000,000,000', '0 ≤ steps ≤ 1,000,000,000,000,000', '1 ≤ size ≤ 10,000,000'],
    cases: [
      [[3, 4, 10], 1, '3 · 3 · 3 · 3 = 81, and the remainder is 1.'],
      [[2, 10, 1000], 24],
      [[5, 0, 7], 1, 'No steps, so it’s still the 1 from the start.'],
      [[5, 0, 1], 0, 'Every number has the remainder 0 when you divide by 1.'],
      [[7, 1, 5], 2],
      [[10, 3, 10], 0],
      [[1, 1000000000, 97], 1],
      [[2, 5000000000, 1000003], 46524],
      [[1000000000, 3, 9999991], 9000648],
      [[123456789, 1000000000000000, 9999991], 3601003],
    ],
    show: 3,
    big: '() => [987654321, 999999999999999, 9999973]',
    ask: [
      ['What if the size is 1?', 'Then the code is always 0.', true],
      ['Can there be 0 steps?', 'Yes. Then you take the remainder of 1.', true],
      ['Can the base be larger than the size?', 'Yes. You can take its remainder first.', true],
      ['What event is it for?', 'It makes no difference to the code.', false],
    ],
    hints: [
      'You can take the remainder after every multiplication without changing the final code. That keeps the numbers small, but there are still far too many steps.',
      'If you know the result for 8 steps, how do you get the one for 16 with a single multiplication?',
      'Keep a result of 1 and square the base again and again, always with the remainder. Halve the steps each time. When the number of steps is odd, multiply the result by the current base. Stop at 0 steps.',
    ],
    js: `function ticketCode(base, steps, size) {
  let code = 1 % size
  let power = base % size
  while (steps > 0) {
    if (steps % 2 === 1) code = (code * power) % size
    power = (power * power) % size
    // Not >> 1, because that only works up to 32 bits
    steps = Math.floor(steps / 2)
  }
  return code
}`,
    py: `def ticket_code(base, steps, size):
    code = 1 % size
    power = base % size
    while steps > 0:
        if steps % 2 == 1:
            code = code * power % size
        power = power * power % size
        steps //= 2
    return code`,
    cost: {
      time: 'O(log n)',
      space: 'O(1)',
      why: 'The number of steps n is halved each time, so even 10¹⁵ steps need only about 50 rounds.',
    },
    follow: [
      'Why does the limit of 10,000,000 for the size matter in JavaScript?',
      'The largest product is just under 10¹⁴, and whole numbers are exact up to about 9 · 10¹⁵. With a size of a billion, products would lose digits, so I’d use BigInt.',
    ],
  },
  {
    id: 'amount-in-words',
    title: 'Write an amount in words',
    pattern: 'grids',
    level: 3,
    minutes: 30,
    fn: 'amountInWords',
    params: [['cents', 'number']],
    out: 'string',
    prompt: [
      'Some checks and contracts still need the amount in words. `cents` is an amount in US cents. Return it in lowercase English words.',
      'Write the dollars first, then ` and `, then the cents: `two dollars and five cents`. Leave out a part that is zero, together with the `and`. For 0 cents, return `zero dollars`. Exactly one is `one dollar` or `one cent`.',
      'Put a hyphen into the numbers from 21 to 99 where it belongs, as in `forty-two`. Don’t put `and` or commas inside a number: 1,342 is `one thousand three hundred forty-two`.',
    ],
    limits: ['0 ≤ cents ≤ 99,999,999,999', 'That is less than one billion dollars'],
    cases: [
      [[205], 'two dollars and five cents'],
      [[134200], 'one thousand three hundred forty-two dollars'],
      [[101], 'one dollar and one cent'],
      [[0], 'zero dollars'],
      [[1], 'one cent'],
      [[90], 'ninety cents'],
      [[100], 'one dollar'],
      [[1112], 'eleven dollars and twelve cents'],
      [[11000], 'one hundred ten dollars'],
      [[100000000], 'one million dollars', 'There are no thousands, so they aren’t mentioned.'],
      [[1000001300], 'ten million thirteen dollars'],
      [[1234567], 'twelve thousand three hundred forty-five dollars and sixty-seven cents'],
      [[1500080019], 'fifteen million eight hundred dollars and nineteen cents'],
      [
        [99999999999],
        'nine hundred ninety-nine million nine hundred ninety-nine thousand nine hundred ninety-nine dollars and ninety-nine cents',
      ],
      [
        [2054135786],
        'twenty million five hundred forty-one thousand three hundred fifty-seven dollars and eighty-six cents',
      ],
    ],
    show: 3,
    big: '() => [81817161514]',
    ask: [
      ['What should 0 cents give?', '`zero dollars`.', true],
      [
        'Is it “one hundred and ten” or “one hundred ten”?',
        '“one hundred ten”. The only `and` is between dollars and cents.',
        true,
      ],
      ['Can the amount be negative?', 'No.', true],
      ['Who signs the check?', 'That’s not part of the text.', false],
    ],
    hints: [
      'Say 12,345,678 out loud. Which part of the pattern repeats?',
      'Every group of three digits is read the same way, followed by million, thousand or nothing. So you mainly need a helper for 0 to 999.',
      'In the helper, handle hundreds first, then numbers below 20 from a list, then tens and ones with a hyphen. Split the dollars into millions, thousands and the rest, skip empty groups, and add the words. Add dollars and cents at the very end, with the special cases for zero and one.',
    ],
    js: `const small = (
  'zero one two three four five six seven eight nine ten eleven twelve thirteen ' +
  'fourteen fifteen sixteen seventeen eighteen nineteen'
).split(' ')
const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

// The words for 1 to 999,999,999
function toWords(n) {
  for (const [size, name] of [[1000000, 'million'], [1000, 'thousand'], [100, 'hundred']]) {
    if (n >= size) {
      const rest = n % size
      return toWords(Math.floor(n / size)) + ' ' + name + (rest ? ' ' + toWords(rest) : '')
    }
  }
  if (n < 20) return small[n]
  return tens[Math.floor(n / 10)] + (n % 10 ? '-' + small[n % 10] : '')
}

function amountInWords(cents) {
  const count = (n, unit) => toWords(n) + ' ' + unit + (n === 1 ? '' : 's')
  const dollars = Math.floor(cents / 100)
  const rest = cents % 100
  const parts = []
  if (dollars || !rest) parts.push(count(dollars, 'dollar'))
  if (rest) parts.push(count(rest, 'cent'))
  return parts.join(' and ')
}`,
    py: `SMALL = (
    'zero one two three four five six seven eight nine ten eleven twelve thirteen '
    'fourteen fifteen sixteen seventeen eighteen nineteen'
).split()
TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

def to_words(n):
    for size, name in [(1_000_000, 'million'), (1000, 'thousand'), (100, 'hundred')]:
        if n >= size:
            count, rest = divmod(n, size)
            return to_words(count) + ' ' + name + (' ' + to_words(rest) if rest else '')
    if n < 20:
        return SMALL[n]
    ten, one = divmod(n, 10)
    return TENS[ten] + ('-' + SMALL[one] if one else '')

def amount_in_words(cents):
    def count(n, unit):
        return to_words(n) + ' ' + unit + ('' if n == 1 else 's')

    dollars, rest = divmod(cents, 100)
    parts = []
    if dollars or not rest:
        parts.append(count(dollars, 'dollar'))
    if rest:
        parts.append(count(rest, 'cent'))
    return ' and '.join(parts)`,
    cost: {
      time: 'O(d)',
      space: 'O(d)',
      why: 'Here d is the number of digits. Each group of three digits adds a few words, and there are at most three groups.',
    },
    follow: [
      'How would you support other languages?',
      'I wouldn’t stretch this code. Word order, gender and plurals differ too much, so I’d use a library with rules per language and keep tests with real examples for each one.',
    ],
  },

  // Design a class
  {
    id: 'live-viewers',
    title: 'Count recent views',
    pattern: 'design',
    level: 1,
    minutes: 15,
    cls: 'ViewCounter',
    methods: [
      ['constructor', [['span', 'number']]],
      ['add', [['second', 'number']], 'void'],
      ['count', [['second', 'number']], 'number'],
    ],
    prompt: [
      'A video page shows how many views it had recently. Build a `ViewCounter` that counts the views of the last `span` seconds.',
      '`add(second)` records one view in that second. `count(second)` returns the number of views in the last `span` seconds, and that includes the current second. With a span of 10, `count(30)` covers the seconds 21 to 30.',
      'The seconds never go down from one call to the next, across both methods. Several calls can happen in the same second.',
    ],
    limits: ['1 ≤ span ≤ 100,000', '0 ≤ second ≤ 1,000,000,000', 'Up to 100,000 calls'],
    cases: [
      [
        [
          ['constructor', 10],
          ['add', 21],
          ['add', 25],
          ['count', 30],
          ['count', 31],
        ],
        [null, null, null, 2, 1],
        'At second 31, the view from second 21 is too old.',
      ],
      [
        [
          ['constructor', 5],
          ['count', 3],
        ],
        [null, 0],
      ],
      [
        [
          ['constructor', 60],
          ['add', 7],
          ['add', 7],
          ['add', 7],
          ['count', 7],
        ],
        [null, null, null, null, 3],
        'Views in the same second all count.',
      ],
      [
        [
          ['constructor', 1],
          ['add', 4],
          ['count', 4],
          ['count', 5],
        ],
        [null, null, 1, 0],
      ],
      [
        [
          ['constructor', 3],
          ['add', 0],
          ['add', 1],
          ['count', 2],
          ['count', 3],
          ['count', 4],
        ],
        [null, null, null, 2, 1, 0],
      ],
      [
        [
          ['constructor', 100],
          ['add', 1],
          ['count', 1000000000],
          ['add', 1000000000],
          ['count', 1000000000],
        ],
        [null, null, 0, null, 1],
      ],
      [
        calls(`
          constructor 5; count 3; count 4; count 4; add 8; add 12; count 12; add 16; add 17;
          count 18; add 22; add 26; add 27; count 28; count 28; add 32; add 36; count 38; add 39;
          add 40; add 41; count 42; add 42; count 43; count 44; add 46; add 48; add 51; add 52;
          add 53; add 56; add 60; add 64; count 64; count 68; add 68; count 68; add 69; add 73;
          count 73; count 77; add 79; add 79; count 82; count 83; add 86; add 86; add 87; add 88;
          count 88; count 91; add 95; count 96; count 102; add 103; count 103; add 106; count 106;
          count 107; add 108
        `),
        values(`
          _ 0 0 0 _ _ 2 _ _ 2 _ _ _ 2 2 _ _ 1 _ _ _ 3 _ 4 3 _ _ _ _ _ _ _ _ 2 1 _ 2 _ _ 2 1 _ _ 2
          2 _ _ _ _ 4 2 _ 1 0 _ 1 _ 2 2 _
        `),
      ],
      [
        calls(`
          constructor 40; count 0; add 1; add 40; count 43; add 46; add 125; add 126; add 129;
          add 130; count 132; add 133; add 134; count 135; add 176; count 177; count 178; add 179;
          add 182; count 221; count 223; count 266; count 267; count 268; add 268; add 269;
          count 270; add 273; count 312; add 312; add 312; add 353; add 356; count 356; add 357;
          add 357; add 360; add 360; add 399; count 400; count 400; add 401; add 402; add 405;
          add 408
        `),
        values(`
          _ 0 _ _ 1 _ _ _ _ _ 4 _ _ 6 _ 1 1 _ _ 1 0 0 0 0 _ _ 2 _ 1 _ _ _ _ 2 _ _ _ _ _ 1 1 _ _ _
          _
        `),
      ],
    ],
    show: 3,
    ask: [
      ['Does the current second count?', 'Yes. It’s the last one of the span.', true],
      ['Can the time go backwards?', 'No, it stays the same or goes up.', true],
      ['Can there be many views in the same second?', 'Yes, and all of them count.', true],
      ['How long is the video?', 'The counter only sees when a view happens.', false],
    ],
    hints: [
      'Which views can you forget for good, and when?',
      'The oldest view is always the first one to get too old. Which structure gives you the oldest item at once?',
      'Keep the seconds in a queue. When you count, remove items from the front as long as they’re at or before the current second minus the span. The length of the queue is the answer.',
    ],
    js: `class ViewCounter {
  constructor(span) {
    this.span = span
    this.views = []
    this.first = 0
  }
  add(second) {
    this.views.push(second)
  }
  count(second) {
    // Moving an index is cheaper than taking items off the front
    while (this.views[this.first] <= second - this.span) this.first++
    return this.views.length - this.first
  }
}`,
    py: `from collections import deque

class ViewCounter:
    def __init__(self, span):
        self.span = span
        self.views = deque()

    def add(self, second):
        self.views.append(second)

    def count(self, second):
        while self.views and self.views[0] <= second - self.span:
            self.views.popleft()
        return len(self.views)`,
    cost: {
      time: 'O(1) on average per call',
      space: 'O(n)',
      why: 'One count can skip many old views, but each view is only skipped once.',
    },
    follow: [
      'What if there are millions of views per second?',
      'I’d stop storing single views. One counter per second is enough, in an array with one slot for each second of the span. Old slots are reset when they’re used again, so the memory stays fixed.',
    ],
  },
  {
    id: 'profile-cache',
    title: 'Keep recent profiles in memory',
    pattern: 'design',
    level: 2,
    minutes: 25,
    cls: 'ProfileCache',
    methods: [
      ['constructor', [['limit', 'number']]],
      ['get', [['id', 'number']], 'string'],
      [
        'put',
        [
          ['id', 'number'],
          ['name', 'string'],
        ],
        'number',
      ],
    ],
    prompt: [
      'A chat app keeps some user profiles in memory, so that it doesn’t have to load them again. Build a `ProfileCache` with room for `limit` profiles.',
      '`get(id)` returns the name for this id, or an empty string if it isn’t in the cache. `put(id, name)` stores a profile, or changes the name if the id is already there.',
      'When a new profile doesn’t fit, the cache first drops the one that nobody has used for the longest time. A `get` that finds something counts as use, and so does every `put`. `put` returns the id that it dropped, or `-1` if it dropped nothing.',
      'Both methods should take constant time on average.',
    ],
    limits: [
      '1 ≤ limit ≤ 10,000',
      '1 ≤ id ≤ 1,000,000,000',
      'Names have 1 to 20 letters',
      'Up to 100,000 calls',
    ],
    cases: [
      [
        [
          ['constructor', 2],
          ['put', 1, 'Ana'],
          ['put', 2, 'Raj'],
          ['get', 1],
          ['put', 3, 'Lin'],
          ['get', 2],
        ],
        [null, -1, -1, 'Ana', 2, ''],
        'Ana was read after Raj was stored, so Raj has to go.',
      ],
      [
        [
          ['constructor', 1],
          ['put', 5, 'Mia'],
          ['put', 6, 'Tom'],
          ['get', 5],
          ['get', 6],
        ],
        [null, -1, 5, '', 'Tom'],
      ],
      [
        [
          ['constructor', 3],
          ['get', 9],
        ],
        [null, ''],
      ],
      [
        [
          ['constructor', 2],
          ['put', 1, 'Ana'],
          ['put', 2, 'Raj'],
          ['put', 1, 'Anna'],
          ['put', 3, 'Lin'],
          ['get', 1],
        ],
        [null, -1, -1, -1, 2, 'Anna'],
        'A new name counts as use and doesn’t need more room.',
      ],
      [
        [
          ['constructor', 2],
          ['put', 1, 'Ana'],
          ['put', 2, 'Raj'],
          ['get', 7],
          ['put', 3, 'Lin'],
          ['get', 1],
          ['get', 2],
        ],
        [null, -1, -1, '', 1, '', 'Raj'],
      ],
      [
        [
          ['constructor', 1],
          ['put', 4, 'Zoe'],
          ['put', 4, 'Zoë'],
          ['get', 4],
        ],
        [null, -1, -1, 'Zoë'],
      ],
      [
        [
          ['constructor', 3],
          ['put', 10, 'A'],
          ['put', 9, 'B'],
          ['put', 2, 'C'],
          ['get', 10],
          ['put', 1, 'D'],
          ['put', 9, 'E'],
        ],
        [null, -1, -1, -1, 'A', 9, 2],
        'The ids are not in order of use.',
      ],
      [
        calls(`
          constructor 4; put 3 Ben; put 7 Cleo; put 1 Ivy; get 7; get 8; get 6; get 8; put 6 Hana;
          get 3; get 4; put 4 Gus; put 1 Ivy; put 4 Ada; put 8 Fay; get 8; put 7 Ben; put 6 Ada;
          put 7 Hana; put 6 Ben; get 1; get 5; put 1 Cleo; put 1 Ada; get 3; put 1 Ivy; get 1;
          put 6 Ada; put 2 Gus; get 7; put 2 Cleo; put 7 Cleo; put 3 Dev; put 4 Ada; put 8 Eli;
          get 8; put 2 Cleo; get 8; get 3; put 3 Dev; put 6 Eli; get 4; put 5 Fay; get 8;
          put 7 Eli; get 2; put 3 Hana; put 4 Hana; put 8 Dev; get 4; get 5; get 8; get 1;
          put 6 Eli; get 2; put 3 Ben; put 7 Ada; put 7 Ivy; get 2; put 4 Dev; put 2 Gus; get 4;
          get 6; get 8; get 3; get 1; put 3 Ada; get 8; get 7; get 4
        `),
        values(`
          _ -1 -1 -1 Cleo '' '' '' -1 Ben '' 1 7 -1 6 Fay 3 1 -1 -1 '' '' 4 -1 '' -1 Ivy -1 8 Hana
          -1 -1 1 6 2 Eli 7 Eli Dev -1 4 '' 2 Eli 3 '' 6 5 -1 Hana '' Dev '' 7 '' -1 4 -1 '' 8 6
          Dev '' '' Ben '' -1 '' Ivy Dev
        `),
      ],
      [
        calls(`
          constructor 2; put 3 Ivy; put 1 Dev; put 2 Dev; get 2; get 4; get 1; get 1; put 1 Dev;
          put 1 Cleo; get 4; put 4 Hana; get 1; put 2 Cleo; get 4; get 2; get 1; get 2; put 1 Cleo;
          put 4 Ben; get 3; get 4; put 4 Hana; get 1; put 4 Fay; get 2; put 3 Hana; get 2; get 3;
          put 3 Ivy; get 4; put 2 Ben; put 1 Ivy; get 2; put 1 Fay; put 3 Dev; put 2 Cleo; get 4;
          put 2 Gus; put 4 Gus
        `),
        values(`
          _ -1 -1 3 Dev '' Dev Dev -1 -1 '' 2 Cleo 4 '' Cleo Cleo Cleo -1 2 '' Ben -1 Cleo -1 '' 1
          '' Hana -1 Fay 3 4 Ben -1 2 1 '' -1 3
        `),
      ],
    ],
    show: 2,
    ask: [
      ['Does a `get` that finds nothing count as use?', 'No. There’s nothing to use.', true],
      ['Does changing a name count as use?', 'Yes, every `put` does.', true],
      ['Can the limit be 0?', 'No, it’s at least 1.', true],
      ['What’s in a profile picture?', 'The cache only stores names.', false],
    ],
    hints: [
      'You need two things at once: find a profile by id, and know which one was used least recently. Which structure is good at each?',
      'A map finds an id at once. For the order of use, you need a list where you can take out any entry and move it to the end without shifting the others.',
      'In an interview, that’s a map plus a linked list with links in both directions. JavaScript’s Map and Python’s OrderedDict already remember an order, so there you can delete an entry and add it again on every use. The first entry is then the one to drop.',
    ],
    js: `class ProfileCache {
  constructor(limit) {
    this.limit = limit
    // A Map keeps the order of insertion, so the first entry is the oldest
    this.names = new Map()
  }
  get(id) {
    const name = this.names.get(id)
    if (name === undefined) return ''
    this.names.delete(id)
    this.names.set(id, name)
    return name
  }
  put(id, name) {
    let dropped = -1
    if (!this.names.delete(id) && this.names.size === this.limit) {
      dropped = this.names.keys().next().value
      this.names.delete(dropped)
    }
    this.names.set(id, name)
    return dropped
  }
}`,
    py: `from collections import OrderedDict

class ProfileCache:
    def __init__(self, limit):
        self.limit = limit
        self.names = OrderedDict()

    def get(self, id):
        if id not in self.names:
            return ''
        self.names.move_to_end(id)
        return self.names[id]

    def put(self, id, name):
        dropped = -1
        if id not in self.names and len(self.names) == self.limit:
            dropped, _ = self.names.popitem(last=False)
        self.names[id] = name
        self.names.move_to_end(id)
        return dropped`,
    cost: {
      time: 'O(1) per call',
      space: 'O(limit)',
      why: 'Each call does a fixed number of map operations, and the map never holds more than the limit.',
    },
    follow: [
      'How would you do it without an ordered map?',
      'With a plain map from id to node and a doubly linked list in order of use. To use a node, I unlink it and put it at the end. To drop one, I take the node at the front. A dummy node at each end saves me the special cases.',
    ],
  },
  {
    id: 'settings-history',
    title: 'What was the setting back then?',
    pattern: 'design',
    level: 2,
    minutes: 20,
    cls: 'SettingsHistory',
    methods: [
      ['constructor', []],
      [
        'set',
        [
          ['name', 'string'],
          ['value', 'string'],
          ['time', 'number'],
        ],
        'void',
      ],
      [
        'get',
        [
          ['name', 'string'],
          ['time', 'number'],
        ],
        'string',
      ],
    ],
    prompt: [
      'After an incident, a team wants to know which settings were active at a certain moment. Build a `SettingsHistory`.',
      '`set(name, value, time)` records that the setting `name` has this value from `time` on. `get(name, time)` returns the value that was active at `time`. If the setting had no value yet, it returns an empty string.',
      'The times in `set` never go down. If the same setting is set twice at the same time, the later call wins. `get` can ask about any time, in any order.',
    ],
    limits: [
      '0 ≤ time ≤ 1,000,000,000',
      'Names and values have 1 to 20 letters',
      'Up to 100,000 calls. Your `get` should be faster than reading the whole history of a setting',
    ],
    cases: [
      [
        [
          ['constructor'],
          ['set', 'theme', 'light', 10],
          ['set', 'theme', 'dark', 20],
          ['get', 'theme', 15],
          ['get', 'theme', 20],
        ],
        [null, null, null, 'light', 'dark'],
        'A value is active from its own time on.',
      ],
      [
        [['constructor'], ['set', 'retries', 'three', 5], ['get', 'retries', 4], ['get', 'timeout', 9]],
        [null, null, '', ''],
        'It’s too early for the first one, and the second was never set.',
      ],
      [
        [['constructor'], ['get', 'theme', 0]],
        [null, ''],
      ],
      [
        [
          ['constructor'],
          ['set', 'mode', 'fast', 7],
          ['set', 'mode', 'safe', 7],
          ['get', 'mode', 7],
          ['get', 'mode', 6],
        ],
        [null, null, null, 'safe', ''],
      ],
      [
        [['constructor'], ['set', 'a', 'on', 0], ['get', 'a', 0], ['get', 'a', 1000000000]],
        [null, null, 'on', 'on'],
      ],
      [
        [
          ['constructor'],
          ['set', 'a', 'x', 1],
          ['set', 'b', 'y', 2],
          ['set', 'a', 'z', 3],
          ['get', 'b', 3],
          ['get', 'a', 2],
          ['get', 'b', 1],
        ],
        [null, null, null, null, 'y', 'x', ''],
      ],
      [
        [
          ['constructor'],
          ['set', 'a', 'x', 1],
          ['set', 'a', 'y', 5],
          ['get', 'a', 9],
          ['set', 'a', 'z', 8],
          ['get', 'a', 9],
          ['get', 'a', 6],
        ],
        [null, null, null, 'y', null, 'z', 'y'],
      ],
      [
        calls(`
          constructor; set region auto 2; set theme beta 4; set plan auto 7; get theme 10;
          set plan auto 14; get region 5; get region 12; get theme 6; get plan 11;
          set plan auto 17; get region 3; get region 9; get theme 14; get plan 5; get plan 1;
          set region low 20; set region low 23; set plan on 26; get plan 3; get plan 22;
          get theme 10; set region auto 27; set theme auto 29; get region 25; get plan 29;
          set theme on 30; set theme beta 37; set theme beta 44; get plan 10; get region 10;
          set plan beta 46; get plan 42; get plan 26; get plan 38; get theme 0; get region 1;
          get theme 5; get theme 42; set region on 49; set theme off 56; get theme 30;
          get region 10; set region low 59; set theme high 60; get theme 38; get region 36;
          set theme auto 63; set theme auto 64; set plan on 65; get plan 11; get plan 7;
          get region 1; get region 58; get theme 3; set theme high 67; get plan 46; get plan 36;
          set theme on 70; set theme beta 73; set theme on 73; get region 56; get region 52;
          set plan off 73; set plan auto 73; set theme off 73; get region 15; get region 64;
          get plan 30; get theme 11
        `),
        values(`
          _ _ _ _ beta _ auto auto beta auto _ auto auto beta '' '' _ _ _ '' auto beta _ _ low on
          _ _ _ auto auto _ on on on '' '' beta beta _ _ on auto _ _ beta auto _ _ _ auto auto ''
          on '' _ beta on _ _ _ on on _ _ _ auto low on beta
        `),
      ],
      [
        calls(`
          constructor; set theme beta 4; set region auto 5; set plan off 6; get region 6;
          set plan off 13; set region off 13; get plan 15; set theme beta 13; get plan 10;
          set region beta 20; get theme 14; get region 10; get theme 7; set plan on 20;
          get region 22; get region 0; set theme on 20; get region 8; get theme 15; get theme 1;
          set theme auto 23; set theme on 25; get region 12; set plan auto 27; get region 28;
          get plan 24; set theme high 30; set theme auto 33; set region beta 36; get plan 12;
          get region 24; get plan 32; get theme 15; get theme 30; set plan high 38; set plan on 40;
          get region 25; set region on 43; set plan off 44
        `),
        values(`
          _ _ _ _ auto _ _ off _ off _ beta auto beta _ beta '' _ auto beta '' _ _ auto _ beta on
          _ _ _ off beta auto beta high _ _ beta _ _
        `),
      ],
    ],
    show: 2,
    ask: [
      ['Do new values always come in order of time?', 'Yes, the times in `set` never go down.', true],
      [
        'What if I ask for a time between two changes?',
        'The earlier of the two values is still active.',
        true,
      ],
      ['What if a setting changes twice at the same time?', 'The later call wins.', true],
      ['Who changed the setting?', 'You don’t need to store that.', false],
    ],
    hints: [
      'The changes of one setting already arrive in order. How does that help you to search?',
      'Keep a separate list of changes for each name. You’re looking for the last change at or before the time.',
      'Find the list by name in a map. Then use a binary search for the first change that is later than the time. The change just before it is the answer, and if there is none, return an empty string.',
    ],
    js: `class SettingsHistory {
  constructor() {
    this.changes = new Map()
  }
  set(name, value, time) {
    if (!this.changes.has(name)) this.changes.set(name, [])
    this.changes.get(name).push([time, value])
  }
  get(name, time) {
    const list = this.changes.get(name) ?? []
    let low = 0
    let high = list.length
    // Find the first change after the time
    while (low < high) {
      const middle = (low + high) >> 1
      if (list[middle][0] <= time) low = middle + 1
      else high = middle
    }
    return low > 0 ? list[low - 1][1] : ''
  }
}`,
    py: `from bisect import bisect_right
from collections import defaultdict

class SettingsHistory:
    def __init__(self):
        self.times = defaultdict(list)
        self.values = defaultdict(list)

    def set(self, name, value, time):
        self.times[name].append(time)
        self.values[name].append(value)

    def get(self, name, time):
        if name not in self.times:
            return ''
        i = bisect_right(self.times[name], time)
        return self.values[name][i - 1] if i > 0 else ''`,
    cost: {
      time: 'O(1) for set, O(log n) for get',
      space: 'O(n)',
      why: 'A new change goes to the end of its list. A get halves the list of one setting until the place is found.',
    },
    follow: [
      'What if changes could arrive late, with an older time?',
      'Then I’d have to insert them in the middle, which takes O(n) in an array. If it’s rare, that’s fine. If it happens a lot, I’d use a balanced tree, or a database with an index on name and time.',
    ],
  },
  {
    id: 'standby-list',
    title: 'A standby list with quick exits',
    pattern: 'design',
    level: 2,
    minutes: 25,
    cls: 'StandbyList',
    methods: [
      ['constructor', []],
      ['add', [['name', 'string']], 'boolean'],
      ['remove', [['name', 'string']], 'boolean'],
      ['pick', [['number', 'number']], 'string'],
    ],
    prompt: [
      'A support team draws helpers from a standby list. Build a `StandbyList` that stores each name once, in places numbered from 0.',
      '`add(name)` puts a new name in the place after the last one and returns `true`. If the name is already on the list, nothing changes and it returns `false`.',
      '`remove(name)` returns `false` if the name isn’t there. Otherwise it takes the name off the list and returns `true`. The person in the last place then moves into the free place. Everyone else stays where they are.',
      '`pick(number)` gets a number from a random generator and returns the name in place `number` modulo the current size, or an empty string if the list is empty. All three methods should take constant time on average.',
    ],
    limits: ['0 ≤ number ≤ 1,000,000,000', 'Names have 1 to 20 letters', 'Up to 100,000 calls'],
    cases: [
      [
        [
          ['constructor'],
          ['add', 'Ada'],
          ['add', 'Ben'],
          ['add', 'Cleo'],
          ['remove', 'Ada'],
          ['pick', 0],
          ['pick', 3],
        ],
        [null, true, true, true, true, 'Cleo', 'Ben'],
        'Cleo moves from the last place to place 0. With two people left, 3 modulo 2 is 1.',
      ],
      [
        [['constructor'], ['pick', 5], ['add', 'Ada'], ['add', 'Ada'], ['pick', 5]],
        [null, '', true, false, 'Ada'],
      ],
      [
        [['constructor'], ['remove', 'Ada']],
        [null, false],
      ],
      [
        [
          ['constructor'],
          ['add', 'Ada'],
          ['remove', 'Ada'],
          ['remove', 'Ada'],
          ['pick', 0],
          ['add', 'Ada'],
          ['pick', 0],
        ],
        [null, true, true, false, '', true, 'Ada'],
      ],
      [
        [
          ['constructor'],
          ['add', 'Ada'],
          ['add', 'Ben'],
          ['remove', 'Ben'],
          ['add', 'Ben'],
          ['pick', 1],
          ['remove', 'Ben'],
          ['pick', 1],
        ],
        [null, true, true, true, true, 'Ben', true, 'Ada'],
        'Removing the last person moves nobody.',
      ],
      [
        [
          ['constructor'],
          ['add', 'Ada'],
          ['add', 'Ben'],
          ['add', 'Cleo'],
          ['add', 'Dev'],
          ['remove', 'Ben'],
          ['remove', 'Dev'],
          ['pick', 0],
          ['pick', 1],
          ['pick', 2],
        ],
        [null, true, true, true, true, true, true, 'Ada', 'Cleo', 'Ada'],
        'Dev moves to place 1 first, and then Cleo does.',
      ],
      [
        calls(`
          constructor; remove Eli; pick 619; remove Gus; remove Ada; remove Gus; add Dev; pick 632;
          add Fay; add Ben; add Hana; remove Ada; remove Ada; remove Ivy; pick 488; add Cleo;
          pick 669; remove Eli; add Fay; pick 591; remove Eli; add Ivy; add Ben; pick 571; add Dev;
          pick 555; remove Cleo; remove Hana; remove Hana; add Fay; pick 258; add Ada; add Ivy;
          remove Cleo; add Ivy; add Ada; pick 637; pick 913; add Ben; remove Ivy; remove Gus;
          add Ben; pick 453; remove Gus; add Ada; add Cleo; pick 382; pick 33; pick 437; add Ada;
          remove Ada; add Ada; add Fay; pick 733; add Gus; add Eli; pick 285; pick 681; add Eli;
          add Cleo; add Dev; remove Ivy; add Ivy; pick 898; add Cleo; pick 443; remove Hana;
          remove Hana; add Ben; add Dev; pick 293; pick 881; add Fay; remove Hana; pick 553;
          add Dev; add Dev; remove Ivy; remove Dev; add Eli
        `),
        values(`
          _ false '' false false false true Dev true true true false false false Dev true Cleo
          false false Fay false true false Fay false Hana true true false false Ben true false
          false false false Ben Ivy false true false false Fay false false true Ben Ada Ben false
          true true false Cleo true true Gus Ben false false false false true Ben false Cleo false
          false false false Gus Fay false false Fay false false true true false
        `),
      ],
      [
        calls(`
          constructor; add Ivy; pick 406; add Ben; add Ben; pick 925; add Fay; pick 915; add Ivy;
          pick 675; add Ada; add Ivy; add Ada; remove Ben; add Ivy; remove Hana; add Ada;
          remove Cleo; pick 949; pick 539; add Ada; add Ada; add Dev; pick 127; pick 20;
          remove Ivy; pick 625; add Cleo; add Ivy; pick 753; add Cleo; add Eli; remove Cleo;
          pick 180; add Eli; remove Gus; add Ben; remove Eli; remove Ada; pick 801; add Fay;
          add Eli; add Hana; add Fay; pick 265; add Fay; add Ivy; add Gus; remove Hana; pick 180
        `),
        values(`
          _ true Ivy true false Ben true Ivy false Ivy true false false true false false false
          false Ada Fay false false true Dev Ivy true Ada true true Cleo false true true Dev false
          false true true true Ivy false true true false Ivy false false true true Dev
        `),
      ],
    ],
    show: 2,
    ask: [
      [
        'Does the order stay the same when someone leaves?',
        'Not quite. The last person takes the free place.',
        true,
      ],
      ['Can the same name be on the list twice?', 'No. The second `add` returns false.', true],
      ['What does `pick` return for an empty list?', 'An empty string.', true],
      ['When does the shift start?', 'The list doesn’t care about the time.', false],
    ],
    hints: [
      '`pick` needs direct access by place. `remove` needs to find a name fast. Which two structures give you that?',
      'Use an array for the places, and a map that knows the place of each name. The rule about the last person means that nobody else has to move.',
      'To remove a name, look up its place, write the last name of the array there, and update that name’s place in the map. Then shorten the array and delete the removed name from the map. Check that it also works for the last person.',
    ],
    js: `class StandbyList {
  constructor() {
    this.names = []
    this.places = new Map()
  }
  add(name) {
    if (this.places.has(name)) return false
    this.places.set(name, this.names.length)
    this.names.push(name)
    return true
  }
  remove(name) {
    const place = this.places.get(name)
    if (place === undefined) return false
    const last = this.names.at(-1)
    this.names[place] = last
    this.places.set(last, place)
    this.names.pop()
    this.places.delete(name)
    return true
  }
  pick(number) {
    return this.names.length ? this.names[number % this.names.length] : ''
  }
}`,
    py: `class StandbyList:
    def __init__(self):
        self.names = []
        self.places = {}

    def add(self, name):
        if name in self.places:
            return False
        self.places[name] = len(self.names)
        self.names.append(name)
        return True

    def remove(self, name):
        if name not in self.places:
            return False
        place = self.places[name]
        last = self.names[-1]
        self.names[place] = last
        self.places[last] = place
        self.names.pop()
        del self.places[name]
        return True

    def pick(self, number):
        return self.names[number % len(self.names)] if self.names else ''`,
    cost: {
      time: 'O(1) on average per call',
      space: 'O(n)',
      why: 'Each call does a few steps in the map and at the end of the array. Nothing has to shift.',
    },
    follow: [
      'Is it a fair draw if you take a random number modulo the size?',
      'Almost. If the range of the generator isn’t a multiple of the size, the first places come up slightly more often. With a large range you won’t notice. For a strict draw, I’d throw away numbers from the uneven end and draw again.',
    ],
  },
  {
    id: 'drafts-inside-drafts',
    title: 'A price list with drafts',
    pattern: 'design',
    level: 2,
    minutes: 25,
    cls: 'PriceList',
    methods: [
      ['constructor', []],
      [
        'set',
        [
          ['item', 'string'],
          ['price', 'number'],
        ],
        'void',
      ],
      ['remove', [['item', 'string']], 'boolean'],
      ['get', [['item', 'string']], 'number'],
      ['open', [], 'void'],
      ['keep', [], 'boolean'],
      ['discard', [], 'boolean'],
    ],
    prompt: [
      'A café edits its prices and sometimes changes its mind. Build a `PriceList`. `set(item, price)` adds an item or changes its price. `remove(item)` takes it off the list and returns `true`, or `false` if it isn’t there. `get(item)` returns the current price, or `-1` if there is none.',
      '`open()` starts a draft. From then on, all changes belong to it, and `get` already shows them. `discard()` ends the draft and undoes everything that changed since it was opened. `keep()` ends it and leaves the changes in place.',
      'You can open a draft while another one is open. `keep` and `discard` always end the one opened last. If you keep an inner draft and later discard the outer one, the inner changes are undone as well.',
      '`keep` and `discard` return `true`, or `false` if no draft is open. Opening a draft shouldn’t copy the whole list.',
    ],
    limits: ['0 ≤ price ≤ 1,000,000', 'Item names have 1 to 20 lowercase letters', 'Up to 100,000 calls'],
    cases: [
      [
        [
          ['constructor'],
          ['set', 'tea', 3],
          ['open'],
          ['set', 'tea', 4],
          ['get', 'tea'],
          ['discard'],
          ['get', 'tea'],
        ],
        [null, null, null, null, 4, true, 3],
        'The draft shows 4. Without it, the price is 3 again.',
      ],
      [
        [
          ['constructor'],
          ['open'],
          ['set', 'tea', 3],
          ['open'],
          ['set', 'tea', 5],
          ['keep'],
          ['get', 'tea'],
          ['discard'],
          ['get', 'tea'],
        ],
        [null, null, null, null, null, true, 5, true, -1],
        'The inner draft was kept, but the outer one was discarded, and it held all the changes.',
      ],
      [
        [['constructor'], ['keep'], ['discard'], ['get', 'tea'], ['remove', 'tea']],
        [null, false, false, -1, false],
      ],
      [
        [
          ['constructor'],
          ['set', 'cake', 6],
          ['open'],
          ['remove', 'cake'],
          ['get', 'cake'],
          ['discard'],
          ['get', 'cake'],
        ],
        [null, null, null, true, -1, true, 6],
        'An undo brings removed items back.',
      ],
      [
        [
          ['constructor'],
          ['open'],
          ['set', 'pie', 0],
          ['get', 'pie'],
          ['keep'],
          ['get', 'pie'],
          ['discard'],
        ],
        [null, null, null, 0, true, 0, false],
        'A price of 0 is a real price.',
      ],
      [
        [
          ['constructor'],
          ['set', 'tea', 1],
          ['open'],
          ['set', 'tea', 2],
          ['set', 'tea', 3],
          ['remove', 'tea'],
          ['set', 'tea', 4],
          ['discard'],
          ['get', 'tea'],
        ],
        [null, null, null, null, null, true, null, true, 1],
      ],
      [
        [
          ['constructor'],
          ['set', 'tea', 1],
          ['open'],
          ['set', 'tea', 2],
          ['open'],
          ['set', 'tea', 3],
          ['discard'],
          ['get', 'tea'],
          ['keep'],
          ['get', 'tea'],
          ['keep'],
        ],
        [null, null, null, null, null, null, true, 2, true, 2, false],
      ],
      [
        [
          ['constructor'],
          ['open'],
          ['open'],
          ['set', 'pie', 7],
          ['keep'],
          ['open'],
          ['set', 'tea', 2],
          ['remove', 'pie'],
          ['keep'],
          ['get', 'pie'],
          ['discard'],
          ['get', 'tea'],
          ['get', 'pie'],
        ],
        [null, null, null, null, true, null, null, true, true, -1, true, -1, -1],
      ],
    ],
    show: 2,
    ask: [
      ['Does `get` show changes from an open draft?', 'Yes, right away.', true],
      [
        'What if I keep an inner draft and discard the outer one?',
        'Then the inner changes are gone, too.',
        true,
      ],
      ['Can a price be 0?', 'Yes. So don’t mix up a price of 0 with a missing item.', true],
      ['How good is the cake?', 'Excellent, but that doesn’t change the task.', false],
    ],
    hints: [
      'You could copy the whole list for every draft. What would you need to remember if you may only store what changed?',
      'Before each change, write down what was there before. Read backward, these notes undo everything. Drafts end in reverse order, just like the parts of a stack.',
      'Keep one map with the current prices, one list of notes with the item and its old price, and a stack that holds the length of the notes at each `open`. To discard, take notes off the end and restore them until that length is reached. To keep, just take the length off the stack. The notes stay, because an outer draft may still need them.',
    ],
    js: `class PriceList {
  constructor() {
    this.prices = new Map()
    this.notes = [] // pairs of an item and its price before a change
    this.drafts = [] // how many notes there were when each draft was opened
  }
  note(item) {
    if (this.drafts.length) this.notes.push([item, this.prices.get(item)])
  }
  set(item, price) {
    this.note(item)
    this.prices.set(item, price)
  }
  remove(item) {
    if (!this.prices.has(item)) return false
    this.note(item)
    return this.prices.delete(item)
  }
  get(item) {
    return this.prices.get(item) ?? -1
  }
  open() {
    this.drafts.push(this.notes.length)
  }
  keep() {
    if (!this.drafts.length) return false
    this.drafts.pop()
    if (!this.drafts.length) this.notes = []
    return true
  }
  discard() {
    if (!this.drafts.length) return false
    const length = this.drafts.pop()
    while (this.notes.length > length) {
      const [item, price] = this.notes.pop()
      if (price === undefined) this.prices.delete(item)
      else this.prices.set(item, price)
    }
    return true
  }
}`,
    py: `class PriceList:
    def __init__(self):
        self.prices = {}
        self.notes = []  # pairs of an item and its price before a change
        self.drafts = []  # how many notes there were when each draft was opened

    def note(self, item):
        if self.drafts:
            self.notes.append((item, self.prices.get(item)))

    def set(self, item, price):
        self.note(item)
        self.prices[item] = price

    def remove(self, item):
        if item not in self.prices:
            return False
        self.note(item)
        del self.prices[item]
        return True

    def get(self, item):
        return self.prices.get(item, -1)

    def open(self):
        self.drafts.append(len(self.notes))

    def keep(self):
        if not self.drafts:
            return False
        self.drafts.pop()
        if not self.drafts:
            self.notes = []
        return True

    def discard(self):
        if not self.drafts:
            return False
        length = self.drafts.pop()
        while len(self.notes) > length:
            item, price = self.notes.pop()
            if price is None:
                self.prices.pop(item, None)
            else:
                self.prices[item] = price
        return True`,
    cost: {
      time: 'O(1) on average per call',
      space: 'O(n)',
      why: 'Here n is the number of calls. One discard can undo many changes, but each change is written down once and undone at most once.',
    },
    follow: [
      'What if two people have drafts open at the same time?',
      'One shared list of notes no longer works, because the drafts don’t end in reverse order. I’d give each draft its own changes on top of the kept prices. When someone keeps a draft, I’d check if a price they changed was changed by someone else since they started, and let them decide.',
    ],
  },
  {
    id: 'help-center-search',
    title: 'Suggestions while you type',
    pattern: 'design',
    level: 3,
    minutes: 40,
    cls: 'SearchSuggestions',
    methods: [
      ['constructor', []],
      ['record', [['term', 'string']], 'void'],
      ['suggest', [['prefix', 'string']], 'string[]'],
    ],
    prompt: [
      'The search box of a help center suggests what other people searched for. Build `SearchSuggestions`.',
      '`record(term)` counts one search for exactly this term. `suggest(prefix)` returns up to three terms that start with `prefix`, most searched first. If two terms have the same count, the one that comes first in alphabetical order goes first.',
      'A term starts with itself, so it can be suggested for its full text. An empty prefix matches every term. If nothing matches, return an empty list.',
      'People type fast, so the time for `suggest` shouldn’t grow with the number of terms.',
    ],
    limits: [
      '1 to 50 letters in a term, 0 to 50 in a prefix',
      'Only the letters a to z',
      'Up to 100,000 calls',
    ],
    cases: [
      [
        [
          ['constructor'],
          ['record', 'refund'],
          ['record', 'return'],
          ['record', 'refund'],
          ['suggest', 're'],
          ['suggest', 'ret'],
        ],
        [null, null, null, null, ['refund', 'return'], ['return']],
        'Two people searched for `refund`, so it goes first.',
      ],
      [
        [
          ['constructor'],
          ['record', 'invoice'],
          ['record', 'invite'],
          ['suggest', 'inv'],
          ['suggest', 'pay'],
        ],
        [null, null, null, ['invite', 'invoice'], []],
        'Both have one search. `invite` comes first in the alphabet.',
      ],
      [
        [['constructor'], ['suggest', '']],
        [null, []],
      ],
      [
        [
          ['constructor'],
          ['record', 'pay'],
          ['record', 'payment'],
          ['record', 'payment'],
          ['suggest', 'pay'],
          ['suggest', 'payments'],
        ],
        [null, null, null, null, ['payment', 'pay'], []],
      ],
      [
        [
          ['constructor'],
          ['record', 'da'],
          ['record', 'dc'],
          ['record', 'db'],
          ['record', 'dd'],
          ['suggest', 'd'],
          ['record', 'dd'],
          ['suggest', 'd'],
          ['record', 'dc'],
          ['suggest', 'd'],
        ],
        [
          null,
          null,
          null,
          null,
          null,
          ['da', 'db', 'dc'],
          null,
          ['dd', 'da', 'db'],
          null,
          ['dc', 'dd', 'da'],
        ],
        'There is only room for three, and the ranking changes with each search.',
      ],
      [
        [
          ['constructor'],
          ['record', 'team'],
          ['record', 'app'],
          ['record', 'team'],
          ['suggest', ''],
          ['suggest', 'eam'],
          ['suggest', 'team'],
        ],
        [null, null, null, null, ['team', 'app'], [], ['team']],
      ],
      [
        calls(`
          constructor; record limit; record logo; record plan; record lost; record lost;
          record plus; suggest plan; record plus; record login; record price; suggest x;
          record plans; record log; record log; suggest lo; record login; record log; suggest x;
          record plus; suggest l; suggest lo; record plan; record plan; record log; suggest l;
          record login; record price; suggest plan; record lost; record lost; record log;
          record lost; record login; record logo; record login; record plan; record plus;
          record plus; suggest log; suggest log; suggest lo; record plans; suggest pl; suggest x;
          record login; record price; suggest li; record price; record logout; suggest lost;
          suggest lost; suggest li; record logo; suggest lo; record login; record lost;
          record plan; record plan; record limit; record log; suggest p; suggest logi; record lost;
          record plan; suggest lo; record plan; record price; record login; suggest l;
          record price; record lost; suggest li; record plus; record login; suggest plan;
          record lost; record price; record plans; suggest x
        `),
        values(`
          _ _ _ _ _ _ _ [plan] _ _ _ [] _ _ _ [log|lost|login] _ _ [] _ [log|login|lost]
          [log|login|lost] _ _ _ [log|login|lost] _ _ [plan|plans] _ _ _ _ _ _ _ _ _ _
          [log|login|logo] [log|login|logo] [log|login|lost] _ [plus|plan|plans] [] _ _ [limit] _
          _ [lost] [lost] [limit] _ [login|log|lost] _ _ _ _ _ _ [plan|plus|price] [login] _ _
          [login|lost|log] _ _ _ [login|lost|log] _ _ [limit] _ _ [plan|plans] _ _ _ []
        `),
      ],
      [
        calls(`
          constructor; record lost; record plans; record plans; record plans; suggest x;
          record lost; suggest x; suggest li; suggest logi; record plan; record login; suggest li;
          suggest plan; suggest pl; record logo; suggest li; suggest li; record plans; suggest x;
          record logout; record price; record price; record plans; record plan; suggest logi;
          suggest l; record price; suggest logi; suggest p; record log; record log; record logout;
          record plans; suggest x; suggest lo; record price; record lost; record plan;
          suggest plan; record plus; suggest lost; suggest li; suggest pl; record limit;
          record plan; record limit; suggest pl; record logout; suggest logi
        `),
        values(`
          _ _ _ _ _ [] _ [] [] [] _ _ [] [plans|plan] [plans|plan] _ [] [] _ [] _ _ _ _ _ [login]
          [lost|login|logo] _ [login] [plans|price|plan] _ _ _ _ [] [log|logout|lost] _ _ _
          [plans|plan] _ [lost] [] [plans|plan|plus] _ _ _ [plans|plan|plus] _ [login]
        `),
      ],
    ],
    show: 2,
    ask: [
      ['How are ties decided?', 'By alphabetical order.', true],
      ['Is a term also a match for its own full text?', 'Yes.', true],
      [
        'Which happens more often, recording or suggesting?',
        'Suggesting. It runs on every key press, so make that one fast.',
        true,
      ],
      ['Which languages does the help center support?', 'For now, only the letters a to z.', false],
    ],
    hints: [
      'Someone types `r`, `re` and `ref`. How could each step use the work of the step before?',
      'Store the terms in a tree of letters, where each prefix is one node. Then finding a prefix takes as many steps as it has letters. What could you store in each node so that you never have to look below it?',
      'Keep the three best terms in every node. After a search is recorded, only the nodes along that term can change. In each of them, add the term if it’s missing, sort by count and then by alphabet, and keep three. This works because counts only go up.',
    ],
    js: `class SearchSuggestions {
  constructor() {
    this.counts = new Map()
    this.root = { next: new Map(), top: [] }
  }
  record(term) {
    this.counts.set(term, (this.counts.get(term) ?? 0) + 1)
    let node = this.root
    this.rank(node, term)
    for (const letter of term) {
      if (!node.next.has(letter)) node.next.set(letter, { next: new Map(), top: [] })
      node = node.next.get(letter)
      this.rank(node, term)
    }
  }
  rank(node, term) {
    const { counts } = this
    if (!node.top.includes(term)) node.top.push(term)
    node.top.sort((a, b) => counts.get(b) - counts.get(a) || (a < b ? -1 : 1))
    node.top.length = Math.min(node.top.length, 3)
  }
  suggest(prefix) {
    let node = this.root
    for (const letter of prefix) {
      node = node.next.get(letter)
      if (!node) return []
    }
    return [...node.top]
  }
}`,
    py: `from collections import Counter

class Node:
    def __init__(self):
        self.next = {}
        self.top = []

class SearchSuggestions:
    def __init__(self):
        self.counts = Counter()
        self.root = Node()

    def record(self, term):
        self.counts[term] += 1
        node = self.root
        self.rank(node, term)
        for letter in term:
            node = node.next.setdefault(letter, Node())
            self.rank(node, term)

    def rank(self, node, term):
        if term not in node.top:
            node.top.append(term)
        node.top.sort(key=lambda t: (-self.counts[t], t))
        del node.top[3:]

    def suggest(self, prefix):
        node = self.root
        for letter in prefix:
            if letter not in node.next:
                return []
            node = node.next[letter]
        return node.top[:]`,
    cost: {
      time: 'O(k) per call',
      space: 'O(total letters)',
      why: 'Here k is the length of the term or prefix. Each node on the way only sorts up to four terms, which is a fixed amount of work.',
    },
    follow: [
      'What if old searches should count less over time?',
      'Then counts can go down, and the stored top three may miss a term that moves up. I’d count in time slots, such as days, and rebuild the rankings in the background on a schedule. Suggestions can be a few minutes old.',
    ],
  },
]
