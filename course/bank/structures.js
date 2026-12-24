// Linked lists, trees, graphs and heaps.
// JavaScript has no heap, so the samples that need one start with this. `before(a, b)` says if a comes out first.
const heap = `class Heap {
  constructor(before) {
    this.before = before
    this.items = []
  }
  get size() {
    return this.items.length
  }
  get top() {
    return this.items[0]
  }
  push(item) {
    const { items, before } = this
    let i = items.push(item) - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (!before(items[i], items[parent])) break
      ;[items[i], items[parent]] = [items[parent], items[i]]
      i = parent
    }
  }
  pop() {
    const { items, before } = this
    const top = items[0]
    const last = items.pop()
    if (!items.length) return top
    items[0] = last
    let i = 0
    while (true) {
      let child = 2 * i + 1
      if (child + 1 < items.length && before(items[child + 1], items[child])) child++
      if (child >= items.length || !before(items[child], items[i])) return top
      ;[items[i], items[child]] = [items[child], items[i]]
      i = child
    }
  }
}
`

export default [
  // Linked lists
  {
    id: 'newest-reply-first',
    title: 'Newest reply first',
    pattern: 'linked',
    level: 1,
    minutes: 10,
    fn: 'newestFirst',
    params: [['replies', 'list']],
    out: 'list',
    prompt: [
      'A support ticket keeps its replies in a linked list, from oldest to newest. Each node holds the number of one reply.',
      'The new design shows the newest reply at the top. Turn the list around by changing the links, and return the new first node.',
    ],
    limits: [
      '0 to 100,000 replies',
      'Reply numbers are whole numbers from 1 to 1,000,000. They can repeat.',
    ],
    cases: [
      [[[11, 12, 15]], [15, 12, 11], 'Reply 15 is the newest, so it comes first.'],
      [[[8, 3]], [3, 8], 'The order of the list counts, not the size of the numbers.'],
      [[[]], []],
      [[[42]], [42]],
      [[[5, 5, 9, 5]], [5, 9, 5, 5]],
      [[[1, 2, 3, 4, 5, 6]], [6, 5, 4, 3, 2, 1]],
    ],
    show: 2,
    big: '() => [Array.from({ length: 100000 }, (_, i) => i + 1)]',
    ask: [
      ['Can the ticket have no replies?', 'Yes. Then return the empty list.', true],
      [
        'May I build a second list?',
        'It would pass, but the goal is to reuse the nodes with constant extra memory.',
        true,
      ],
      [
        'How long can the list get?',
        'Up to 100,000 nodes, so a recursive solution can run out of stack.',
        true,
      ],
      ['Who wrote the replies?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Draw three boxes with arrows. Which arrows are different when you’re done?',
      'Each node should point to the one before it. What do you lose the moment you change its link?',
      'Walk through the list and remember the previous node. Save the next node, point the current one back, then move both forward. The last node you visited is the new start.',
    ],
    js: `function newestFirst(replies) {
  let previous = null
  let current = replies
  while (current) {
    const next = current.next
    current.next = previous
    previous = current
    current = next
  }
  return previous
}`,
    py: `def newest_first(replies):
    previous = None
    current = replies
    while current:
        following = current.next
        current.next = previous
        previous = current
        current = following
    return previous`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'I touch every reply once, and I only ever hold on to three nodes.',
    },
    follow: [
      'What if only the replies from position a to position b should turn around?',
      'I’d stop at the node before a, turn b - a + 1 nodes around with the same loop, and connect both ends again. A dummy node in front saves me a special case for a = 1.',
    ],
  },
  {
    id: 'one-visitor-log',
    title: 'One log for two doors',
    pattern: 'linked',
    level: 1,
    minutes: 12,
    fn: 'joinLogs',
    params: [
      ['north', 'list'],
      ['south', 'list'],
    ],
    out: 'list',
    prompt: [
      'An office has a north door and a south door. Each door keeps a linked list of entry times, in seconds since midnight, from earliest to latest.',
      'Combine the two into one linked list, from earliest to latest, and return its first node. Keep every entry, even if two people came in during the same second.',
    ],
    limits: ['0 to 50,000 entries per door', 'Times are whole numbers from 0 to 86,399'],
    cases: [
      [
        [
          [100, 250, 900],
          [180, 260],
        ],
        [100, 180, 250, 260, 900],
      ],
      [[[300, 300], [300]], [300, 300, 300], 'Three people came in, so there are three entries.'],
      [[[], []], []],
      [[[], [0]], [0]],
      [
        [[5, 6, 7], []],
        [5, 6, 7],
      ],
      [
        [
          [70, 80, 90],
          [1, 2],
        ],
        [1, 2, 70, 80, 90],
      ],
      [
        [
          [0, 86399],
          [0, 1, 86399, 86399],
        ],
        [0, 0, 1, 86399, 86399, 86399],
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 50000 }, (_, i) => i), Array.from({ length: 50000 }, (_, i) => i + 10)]',
    ask: [
      ['Can a door have no entries?', 'Yes, one or both lists can be empty.', true],
      [
        'What about two equal times?',
        'Keep both. You can’t tell them apart in the result, so their order doesn’t matter.',
        true,
      ],
      ['May I reuse the nodes?', 'Yes. Nobody needs the two separate logs afterward.', true],
      ['Which door is busier?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Both lists are already in order. Where can the earliest entry of all be?',
      'Only the two front nodes compete for the next place. The winner’s list moves on by one.',
      'Start with a dummy node and a pointer to the end of the result. Attach the smaller front node again and again. When one list runs out, attach the rest of the other one in a single step.',
    ],
    js: `function joinLogs(north, south) {
  const start = new ListNode()
  let end = start
  while (north && south) {
    if (north.val <= south.val) {
      end.next = north
      north = north.next
    } else {
      end.next = south
      south = south.next
    }
    end = end.next
  }
  end.next = north || south
  return start.next
}`,
    py: `def join_logs(north, south):
    start = end = ListNode()
    while north and south:
        if north.val <= south.val:
            end.next = north
            north = north.next
        else:
            end.next = south
            south = south.next
        end = end.next
    end.next = north or south
    return start.next`,
    cost: {
      time: 'O(n + m)',
      space: 'O(1)',
      why: 'Each comparison places one entry for good, and I reuse the nodes that are already there.',
    },
    follow: [
      'How would you sort one long, unsorted linked list?',
      'Merge sort. I’d find the middle with a slow and a fast pointer, sort both halves, and join them with this function. That’s O(n log n).',
    ],
  },
  {
    id: 'cancel-from-the-back',
    title: 'Cancel a print job from the back',
    pattern: 'linked',
    level: 2,
    minutes: 20,
    fn: 'cancelJob',
    params: [
      ['jobs', 'list'],
      ['place', 'number'],
    ],
    out: 'list',
    prompt: [
      'A printer keeps its waiting jobs in a linked list. New jobs join at the back, and the printer doesn’t know how many there are.',
      'Remove the job at position `place`, counted from the back, so that `1` is the last job. Return the first node of the list. If the list has fewer than `place` jobs, leave it as it is.',
      'Try to do it in a single walk through the list.',
    ],
    limits: [
      '0 to 100,000 jobs',
      '`place` is a whole number from 1 to 1,000,000',
      'Job numbers can repeat',
    ],
    cases: [
      [[[21, 22, 23, 24, 25], 2], [21, 22, 23, 25], 'Counted from the back, 25 is first and 24 is second.'],
      [[[7, 8, 9], 3], [8, 9], 'The third job from the back is the first one in the list.'],
      [[[7, 8, 9], 4], [7, 8, 9], 'There is no fourth job, so nothing changes.'],
      [
        [[7, 8, 9], 1],
        [7, 8],
      ],
      [[[5], 1], []],
      [[[], 1], []],
      [
        [[4, 4, 4, 6], 2],
        [4, 4, 6],
      ],
      [
        [[6, 4, 6, 4, 6], 3],
        [6, 4, 4, 6],
      ],
      [
        [[1, 2], 1000000],
        [1, 2],
      ],
    ],
    show: 3,
    big: '() => [Array.from({ length: 100000 }, (_, i) => i + 1), 1]',
    ask: [
      ['What if `place` is larger than the list?', 'Return the list unchanged.', true],
      [
        'Can the first job be the one to remove?',
        'Yes. Then the second job becomes the start of the list.',
        true,
      ],
      ['Can I trust the job number to find it?', 'No, numbers can repeat. Only the position counts.', true],
      ['How many pages does the job have?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'You can’t walk backward. How could you notice that you’re exactly `place` nodes before the end?',
      'Two pointers with a fixed gap reach the end together. When the front one runs out, the back one is where you need it.',
      'Put a dummy node before the list. Move the front pointer `place` steps ahead, and stop if the list is too short. Then move both until the front one is at the last node. The back one now sits right before the job to remove.',
    ],
    js: `function cancelJob(jobs, place) {
  const start = new ListNode(0, jobs)
  let front = start
  for (let i = 0; i < place; i++) {
    front = front.next
    if (!front) return jobs
  }
  let back = start
  while (front.next) {
    front = front.next
    back = back.next
  }
  back.next = back.next.next
  return start.next
}`,
    py: `def cancel_job(jobs, place):
    start = ListNode(0, jobs)
    front = start
    for _ in range(place):
        front = front.next
        if not front:
            return jobs
    back = start
    while front.next:
        front = front.next
        back = back.next
    back.next = back.next.next
    return start.next`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'The front pointer sees each job once, and the back pointer follows it at a fixed distance.',
    },
    follow: [
      'What would you change if people cancel jobs all day?',
      'I’d use a doubly linked list and a lookup table from job to node. Then cancelling a known job takes constant time, without any walk.',
    ],
  },
  {
    id: 'buddy-order',
    title: 'Pair new hires with veterans',
    pattern: 'linked',
    level: 2,
    minutes: 25,
    fn: 'buddyOrder',
    params: [['team', 'list']],
    out: 'list',
    prompt: [
      'A linked list holds a team’s employee numbers, from the person who joined first to the person who joined last.',
      'For a buddy lunch, seat them in this order: the first, the last, the second, the second to last, and so on, until everyone has a seat.',
      'Rearrange the nodes themselves and return the first one. Try to use only constant extra memory.',
    ],
    limits: [
      '0 to 100,000 people',
      'Employee numbers are whole numbers from 1 to 1,000,000. Don’t rely on their order.',
    ],
    cases: [
      [[[1, 2, 3, 4, 5, 6]], [1, 6, 2, 5, 3, 4]],
      [
        [[10, 20, 30, 40, 50]],
        [10, 50, 20, 40, 30],
        'With an odd number of people, the middle one sits last.',
      ],
      [[[]], []],
      [[[9]], [9]],
      [[[9, 4]], [9, 4]],
      [[[9, 4, 7]], [9, 7, 4]],
      [[[3, 1, 4, 2]], [3, 2, 1, 4], 'Positions count, not the size of the numbers.'],
      [[[8, 7, 6, 5, 4, 3, 2]], [8, 2, 7, 3, 6, 4, 5]],
    ],
    show: 2,
    big: '() => [Array.from({ length: 100000 }, (_, i) => i + 1)]',
    ask: [
      ['Who sits last if the number is odd?', 'The person in the middle of the original list.', true],
      [
        'Can I copy the nodes into an array?',
        'That works, and it’s a fair first answer. Then try it without the extra memory.',
        true,
      ],
      ['Are the employee numbers sorted?', 'Not always. Use the order of the list.', true],
      ['What’s for lunch?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Finding the last person again and again is slow. In which direction would you like to walk through the second half?',
      'This is three small tasks in a row: find the middle, turn the second half around, and weave the two halves together.',
      'Let a slow pointer take one step while a fast one takes two. Cut the list after the slow pointer. Reverse the second part. Then take one node from each part in turn, starting with the first part.',
    ],
    js: `function buddyOrder(team) {
  if (!team) return null
  let slow = team
  let fast = team
  while (fast.next && fast.next.next) {
    slow = slow.next
    fast = fast.next.next
  }

  let node = slow.next
  slow.next = null
  let back = null
  while (node) {
    const next = node.next
    node.next = back
    back = node
    node = next
  }

  let front = team
  while (back) {
    const nextFront = front.next
    const nextBack = back.next
    front.next = back
    back.next = nextFront
    front = nextFront
    back = nextBack
  }
  return team
}`,
    py: `def buddy_order(team):
    if not team:
        return None
    slow = fast = team
    while fast.next and fast.next.next:
        slow = slow.next
        fast = fast.next.next

    node = slow.next
    slow.next = None
    back = None
    while node:
        following = node.next
        node.next = back
        back = node
        node = following

    front = team
    while back:
        next_front = front.next
        next_back = back.next
        front.next = back
        back.next = next_front
        front = next_front
        back = next_back
    return team`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'That’s three walks in a row, not one inside the other, and I only move links.',
    },
    follow: [
      'How would you check if a list reads the same in both directions?',
      'The first two steps are the same. I’d find the middle and reverse the second half, then compare the halves node by node. Afterward I’d turn the second half back, so the caller gets the list as it was.',
    ],
  },
  {
    id: 'call-goes-round',
    title: 'The call that goes round and round',
    pattern: 'linked',
    level: 2,
    minutes: 20,
    fn: 'loopSize',
    params: [
      ['next', 'number[]'],
      ['start', 'number'],
    ],
    out: 'number',
    prompt: [
      'In a phone system, every desk either answers calls or forwards them to one other desk. `next[i]` is the desk that gets the calls of desk `i`, or `-1` if someone answers at desk `i`. Desks are numbered from 0.',
      'A call comes in at desk `start`. If someone answers in the end, return `0`. If the call goes round forever, return the number of desks in the loop.',
      'Desks that the call passes only once, on its way into the loop, don’t count. Try to use only constant extra memory, and don’t change `next`.',
    ],
    limits: [
      '1 to 200,000 desks',
      '`start` is the number of a desk',
      'Each `next[i]` is -1 or the number of a desk. A desk can even forward to itself',
    ],
    cases: [
      [
        [[2, 0, 3, 4, 2], 1],
        3,
        'The call goes 1, 0, 2, 3, 4 and back to 2. Desks 2, 3 and 4 are the loop.',
      ],
      [[[1, 2, -1], 0], 0, 'Someone answers at desk 2.'],
      [[[1, 0, 3, -1], 2], 0, 'Desks 0 and 1 are a loop, but this call never gets there.'],
      [[[-1], 0], 0],
      [[[0], 0], 1, 'A desk that forwards to itself is a loop of one.'],
      [[[1, 1], 0], 1],
      [[[1, 2, 3, 0], 2], 4],
      [[[4, 0, 1, 2, 3, 0], 5], 5],
      [[[3, 5, 0, 1, 2, 3], 4], 3],
      [[[1, 2, 3, 4, 5, 3], 0], 3],
    ],
    show: 3,
    big: '() => [Array.from({ length: 200000 }, (_, i) => (i === 199999 ? 60000 : i + 1)), 0]',
    ask: [
      [
        'Is the first desk always part of the loop?',
        'No. The call can pass other desks before it gets there.',
        true,
      ],
      ['Can a desk forward to itself?', 'Yes. That’s a loop of one desk.', true],
      [
        'May I keep a set of the desks I’ve seen?',
        'That works, and it’s a fair first answer. Then try it without the set.',
        true,
      ],
      ['What is the call about?', 'Nobody will ever know. It doesn’t change the task.', false],
    ],
    hints: [
      'Read `next` as a linked list: each desk is a node with one link. How could you notice that you’re going in circles without writing down where you’ve been?',
      'Two walkers with different speeds: on a circular track, the faster one catches up with the slower one. If the track has an end, the faster one simply arrives.',
      'Move one pointer by one desk and the other by two. If the fast one reaches -1, return 0. If they meet, they’re inside the loop. Leave one there, walk the other around until it’s back, and count the steps.',
    ],
    js: `function loopSize(next, start) {
  let slow = start
  let fast = start
  do {
    if (next[fast] === -1 || next[next[fast]] === -1) return 0
    slow = next[slow]
    fast = next[next[fast]]
  } while (slow !== fast)

  // Both are in the loop now, so one more round measures it.
  let size = 1
  for (let desk = next[slow]; desk !== slow; desk = next[desk]) size++
  return size
}`,
    py: `def loop_size(next, start):
    slow = fast = start
    while True:
        if next[fast] == -1 or next[next[fast]] == -1:
            return 0
        slow = next[slow]
        fast = next[next[fast]]
        if slow == fast:
            break

    # Both are in the loop now, so one more round measures it.
    size = 1
    desk = next[slow]
    while desk != slow:
        desk = next[desk]
        size += 1
    return size`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'Once the slow pointer is in the loop, the gap to the fast one shrinks by one with every step. So they meet within one round, and the count takes one more.',
    },
    follow: [
      'How would you find the first desk of the loop?',
      'After the two pointers meet, I put one back at the start and move both one desk at a time. They meet again exactly where the loop begins. That works because the way from the start to the loop is as long as the way from the meeting point to it, apart from full rounds.',
    ],
  },
  {
    id: 'warehouse-walk',
    title: 'Up one aisle, down the next',
    pattern: 'linked',
    level: 3,
    minutes: 30,
    fn: 'walkingOrder',
    params: [
      ['bins', 'list'],
      ['size', 'number'],
    ],
    out: 'list',
    prompt: [
      'A linked list holds the bins of a warehouse, aisle by aisle. Every aisle has `size` bins, except the last one, which can have fewer.',
      'Pickers walk up the first aisle, down the second, up the third, and so on. So the bins of every second aisle are visited in reverse. That includes the last aisle, if it’s its turn, even when it’s short.',
      'Relink the nodes into walking order and return the first one. Use constant extra memory.',
    ],
    limits: ['0 to 100,000 bins', '`size` is a whole number from 1 to 100,000', 'Bin numbers can repeat'],
    cases: [
      [
        [[1, 2, 3, 4, 5, 6, 7, 8], 3],
        [1, 2, 3, 6, 5, 4, 7, 8],
        'The aisles are 1 2 3, then 4 5 6 in reverse, then 7 8.',
      ],
      [[[1, 2, 3, 4, 5], 3], [1, 2, 3, 5, 4], 'The short second aisle is walked in reverse, too.'],
      [[[], 2], []],
      [[[6], 1], [6]],
      [[[6, 5, 4, 3], 1], [6, 5, 4, 3], 'An aisle with one bin looks the same in both directions.'],
      [
        [[1, 2, 3], 5],
        [1, 2, 3],
      ],
      [
        [[1, 2, 3], 3],
        [1, 2, 3],
      ],
      [
        [[1, 2, 3, 4], 2],
        [1, 2, 4, 3],
      ],
      [
        [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 2],
        [1, 2, 4, 3, 5, 6, 8, 7, 9, 10, 11],
      ],
      [
        [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 3],
        [1, 2, 3, 6, 5, 4, 7, 8, 9, 11, 10],
      ],
      [
        [[2, 2, 7, 2, 9, 9, 1, 3], 4],
        [2, 2, 7, 2, 3, 1, 9, 9],
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 100000 }, (_, i) => i + 1), 2]',
    ask: [
      [
        'What happens to a short last aisle?',
        'Treat it like the others. If it’s an even aisle, reverse the bins it has.',
        true,
      ],
      ['Is the first aisle ever reversed?', 'No. Aisles 2, 4, 6 and so on are.', true],
      [
        'May I change the numbers in the nodes?',
        'No, move the nodes. In real code, a node may hold a lot more than a number.',
        true,
      ],
      ['What’s in the bins?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Solve one reversed aisle first. Which nodes outside the aisle need a new link?',
      'Always keep the last node that’s already in its final place. The next aisle hangs from it.',
      'For an even turn, just move that node `size` steps forward. For an odd turn, reverse up to `size` nodes. Then hang the reversed part behind the finished node, and link the aisle’s old first node to whatever comes next. That old first node is now the last finished one.',
    ],
    js: `function walkingOrder(bins, size) {
  const start = new ListNode(0, bins)
  let done = start
  let reversed = false
  while (done.next) {
    if (reversed) {
      const first = done.next
      let previous = null
      let node = first
      for (let i = 0; i < size && node; i++) {
        const next = node.next
        node.next = previous
        previous = node
        node = next
      }
      done.next = previous
      first.next = node
      done = first
    } else {
      for (let i = 0; i < size && done.next; i++) done = done.next
    }
    reversed = !reversed
  }
  return start.next
}`,
    py: `def walking_order(bins, size):
    start = ListNode(0, bins)
    done = start
    is_reversed = False
    while done.next:
        if is_reversed:
            first = done.next
            previous, node = None, first
            count = 0
            while node and count < size:
                following = node.next
                node.next = previous
                previous = node
                node = following
                count += 1
            done.next = previous
            first.next = node
            done = first
        else:
            count = 0
            while done.next and count < size:
                done = done.next
                count += 1
        is_reversed = not is_reversed
    return start.next`,
    cost: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'Every bin is passed once, either by the walk or by the reversal, and I keep a handful of pointers.',
    },
    follow: [
      'What if a short last aisle had to stay in its normal order?',
      'Before I reverse an aisle, I’d look `size` nodes ahead. If the list ends before that, I stop. Each node is seen at most twice, so it’s still linear.',
    ],
  },

  // Trees
  {
    id: 'approval-levels',
    title: 'How many levels of approval?',
    pattern: 'trees',
    level: 1,
    minutes: 10,
    fn: 'approvalLevels',
    params: [['chart', 'tree']],
    out: 'number',
    prompt: [
      'In this company, nobody has more than two direct reports, so the org chart is a binary tree. The person at the top is the root.',
      'Return the number of levels in the chart: the number of people on the longest way down from the top, counting both ends.',
    ],
    limits: [
      '0 to 10,000 people',
      'At most 500 levels',
      'Employee numbers are whole numbers from 1 to 1,000,000',
    ],
    cases: [
      [[[1, 2, 3, null, 4]], 3, 'The longest way down is 1, 2, 4.'],
      [[[1, 2]], 2],
      [[[]], 0, 'Nobody works here yet.'],
      [[[7]], 1],
      [[[1, null, 2, null, 3, null, 4]], 4],
      [[[1, 2, 3, 4, 5, 6, 7]], 3],
      [[[1, 2, 3, null, null, 4, null, null, 5]], 4],
    ],
    show: 2,
    ask: [
      ['Can the chart be empty?', 'Yes. Return 0 then.', true],
      [
        'Do I count people or the lines between them?',
        'People. A chart with one person has one level.',
        true,
      ],
      ['Are the numbers in the nodes important?', 'No, only the shape counts.', true],
      ['Do people work in the same city?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Imagine that each direct report already knows how many levels are below them, including their own.',
      'The answer for one person depends only on the answers for their two sides.',
      'A missing person has 0 levels. Everyone else has 1 more than the larger answer of their two sides.',
    ],
    js: `function approvalLevels(chart) {
  if (!chart) return 0
  return 1 + Math.max(approvalLevels(chart.left), approvalLevels(chart.right))
}`,
    py: `def approval_levels(chart):
    if not chart:
        return 0
    return 1 + max(approval_levels(chart.left), approval_levels(chart.right))`,
    cost: {
      time: 'O(n)',
      space: 'O(h)',
      why: 'I ask each person once. The memory is the call stack, which gets as deep as the chart is tall.',
    },
    follow: [
      'What if the chart could be a chain of a million people?',
      'Recursion would run out of stack. I’d go level by level with a queue instead and count the levels.',
    ],
  },
  {
    id: 'settings-drift',
    title: 'Settings that drifted',
    pattern: 'trees',
    level: 1,
    minutes: 15,
    fn: 'countDrift',
    params: [
      ['live', 'tree'],
      ['approved', 'tree'],
    ],
    out: 'number',
    prompt: [
      'Two binary trees hold settings: `live` is what runs right now, and `approved` is what the team agreed on. Lay one tree on top of the other, root on root, left on left and right on right.',
      'Count the places that differ. A place differs if both trees have a node there with different values, or if only one of the trees has a node there.',
    ],
    limits: [
      '0 to 10,000 nodes per tree',
      'At most 500 levels',
      'Values are whole numbers from -1,000 to 1,000',
    ],
    cases: [
      [
        [
          [5, 3, 8],
          [5, 3, 9],
        ],
        1,
        'Only the right child is different.',
      ],
      [
        [
          [5, 3],
          [5, null, 3],
        ],
        2,
        'One tree has a left child and the other has a right child. Those are two places.',
      ],
      [[[], []], 0],
      [[[], [1, 2, 3]], 3],
      [[[1, 2, 3], []], 3],
      [
        [
          [1, 2, 3, 4],
          [1, 2, 3, 4],
        ],
        0,
      ],
      [
        [
          [1, 2, 3, 4, 5],
          [9, 2, 3, 4, 6],
        ],
        2,
        'A different root doesn’t end the comparison.',
      ],
      [[[1, 2, null, 3, 4], [1]], 3, 'All three nodes below the root exist in one tree only.'],
      [[[0], []], 1],
    ],
    show: 2,
    ask: [
      [
        'If a whole branch is missing, is that one difference?',
        'No. Count each node of that branch.',
        true,
      ],
      ['Do I go on below two different values?', 'Yes. Their children are compared as usual.', true],
      ['Can a tree be empty?', 'Yes, one or both can be.', true],
      [
        'Who changed the live settings?',
        'A good question for the team, but it doesn’t change the task.',
        false,
      ],
    ],
    hints: [
      'Put one finger on each root and move both the same way. What are the possible situations?',
      'Look at one place at a time: both missing, one missing, or both there. Then let the two sides below count their own differences.',
      'If both nodes are missing, the answer is 0. Otherwise add 1 if one is missing or the values differ, plus the counts for the left pair and the right pair. A missing node has two missing children.',
    ],
    js: `function countDrift(live, approved) {
  if (!live && !approved) return 0
  const here = live && approved && live.val === approved.val ? 0 : 1
  return (
    here +
    countDrift(live?.left, approved?.left) +
    countDrift(live?.right, approved?.right)
  )
}`,
    py: `def count_drift(live, approved):
    if not live and not approved:
        return 0
    here = 0 if live and approved and live.val == approved.val else 1
    left = count_drift(live and live.left, approved and approved.left)
    right = count_drift(live and live.right, approved and approved.right)
    return here + left + right`,
    cost: {
      time: 'O(n + m)',
      space: 'O(h)',
      why: 'I visit each place at most once, and the call stack is as deep as the taller tree.',
    },
    follow: [
      'What if the trees are huge and almost always equal?',
      'I’d store a hash in each node that covers its whole branch. Equal hashes mean I can skip the branch, so I only walk down to the real changes.',
    ],
  },
  {
    id: 'lopsided-belts',
    title: 'Lopsided conveyor belts',
    pattern: 'trees',
    level: 2,
    minutes: 20,
    fn: 'countLopsided',
    params: [['belts', 'tree']],
    out: 'number',
    prompt: [
      'A sorting center sends parcels through junctions. Each junction leads to at most two more, so the whole center is a binary tree.',
      'The height of a side is the number of junctions on its longest way down. A side without junctions has height 0. A junction is lopsided if the heights of its two sides differ by 2 or more.',
      'Return the number of lopsided junctions.',
    ],
    limits: ['0 to 100,000 junctions', 'At most 500 levels'],
    cases: [
      [
        [[1, 2, 3, 4, null, null, null, 5]],
        2,
        'At junction 1, the heights are 3 and 1. At junction 2, they are 2 and 0.',
      ],
      [[[1, 2, 3, 4]], 0, 'The heights at the top are 2 and 1. A difference of 1 is fine.'],
      [[[]], 0],
      [[[1]], 0],
      [[[1, null, 2, null, 3, null, 4]], 2],
      [
        [[1, 2, 3, 4, null, null, 5, 6, null, null, 7]],
        2,
        'Both sides of the top have the same height, but junctions 2 and 3 are lopsided.',
      ],
      [[[1, 2, 3, 4, 5, 6, null, 7]], 0],
      [[[1, 2, 3, 4, 5, null, null, 6, 7, 8, 9]], 1, 'Only the top is lopsided, with heights 3 and 1.'],
      [
        [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
        0,
        'The left side has far more junctions, but only the height counts.',
      ],
    ],
    show: 2,
    big: `() => {
      let s = 7
      const next = () => (s = (s * 48271) % 2147483647)
      return [Array.from({ length: 120000 }, (_, i) => (i > 100 && next() % 5 === 0 ? null : i))]
    }`,
    ask: [
      ['Does a difference of 1 count?', 'No. It has to be 2 or more.', true],
      [
        'Do I compare the number of junctions or the height?',
        'The height, so only the longest way down on each side.',
        true,
      ],
      ['Do I check only the top junction?', 'No, count every lopsided junction in the tree.', true],
      ['How fast are the belts?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'If you measure the height again for every junction, you walk the same belts many times. What could a junction hand up to its parent?',
      'Work from the bottom up. When both sides have reported their height, you can judge the junction and report its own height.',
      'Write a helper that returns the height. It asks the left side, then the right side, adds 1 to a counter if the two differ by 2 or more, and returns 1 plus the larger one.',
    ],
    js: `function countLopsided(belts) {
  let lopsided = 0
  const height = (node) => {
    if (!node) return 0
    const left = height(node.left)
    const right = height(node.right)
    if (Math.abs(left - right) >= 2) lopsided++
    return 1 + Math.max(left, right)
  }
  height(belts)
  return lopsided
}`,
    py: `def count_lopsided(belts):
    lopsided = 0

    def height(node):
        nonlocal lopsided
        if not node:
            return 0
        left = height(node.left)
        right = height(node.right)
        if abs(left - right) >= 2:
            lopsided += 1
        return 1 + max(left, right)

    height(belts)
    return lopsided`,
    cost: {
      time: 'O(n)',
      space: 'O(h)',
      why: 'Each junction measures and judges itself in one visit, so I never measure a side twice.',
    },
    follow: [
      'What if you only need to know whether there’s any lopsided junction?',
      'I’d let the helper return -1 as soon as it finds one and pass that straight up. Then I can skip everything I haven’t visited yet.',
    ],
  },
  {
    id: 'best-budget-level',
    title: 'The level that gained the most',
    pattern: 'trees',
    level: 2,
    minutes: 20,
    fn: 'bestLevel',
    params: [['teams', 'tree']],
    out: 'number',
    prompt: [
      'Each node of a binary tree is a team, and its value is how much the team’s budget changed this year. The change can be negative.',
      'Add up the changes of all teams on the same level. The root is level 1, its children are level 2, and so on.',
      'Return the number of the level with the highest total. If several levels share the highest total, return the one closest to the top. Return `0` if there are no teams.',
    ],
    limits: [
      '0 to 100,000 teams',
      'At most 500 levels',
      'Changes are whole numbers from -10,000 to 10,000',
    ],
    cases: [
      [[[4, 7, -2, 3, 1, 5]], 3, 'The totals are 4, 5 and 9.'],
      [[[6, 2, 4]], 1, 'Both levels add up to 6, so the upper one wins.'],
      [[[]], 0],
      [[[-5]], 1],
      [[[-5, -1, -2, -9]], 2, 'The totals are -5, -3 and -9. The best one is still negative.'],
      [[[1, 10, -20, 2, 3]], 3, 'The single best team is on level 2, but level 3 has the best total.'],
      [[[0, 5, -5, 0]], 1],
      [[[-1, null, -2, null, 8, 1]], 3],
      [[[4, 3, 3, 1, 1, 1, 1]], 2, 'The totals are 4, 6 and 4. The average per team doesn’t matter.'],
    ],
    show: 2,
    big: `() => {
      let s = 11
      const next = () => (s = (s * 48271) % 2147483647)
      return [Array.from({ length: 100000 }, () => (next() % 20001) - 10000)]
    }`,
    ask: [
      [
        'What if two levels have the same total?',
        'Return the one closer to the top, so the smaller number.',
        true,
      ],
      ['Can every total be negative?', 'Yes. The highest one still wins.', true],
      [
        'Does counting start at 0 or 1?',
        'The root is level 1. The answer 0 is only for an empty tree.',
        true,
      ],
      ['Which currency is it?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'In which order would you like to visit the teams, so that you can finish one total before the next one starts?',
      'Visit the tree level by level. Everyone you collect while you go through one level is exactly the next level.',
      'Start with a list that holds the root. Add up its values and collect all children in a new list. Compare the total with the best one so far, and only replace it if the new one is strictly higher. Go on with the new list until it’s empty.',
    ],
    js: `function bestLevel(teams) {
  let best = 0
  let highest = -Infinity
  let row = teams ? [teams] : []
  for (let level = 1; row.length; level++) {
    let total = 0
    const below = []
    for (const team of row) {
      total += team.val
      if (team.left) below.push(team.left)
      if (team.right) below.push(team.right)
    }
    if (total > highest) {
      highest = total
      best = level
    }
    row = below
  }
  return best
}`,
    py: `def best_level(teams):
    best, highest = 0, float('-inf')
    row = [teams] if teams else []
    level = 1
    while row:
        total = sum(team.val for team in row)
        if total > highest:
            best, highest = level, total
        row = [child for team in row for child in (team.left, team.right) if child]
        level += 1
    return best`,
    cost: {
      time: 'O(n)',
      space: 'O(w)',
      why: 'Each team is in exactly one row. I keep one row and the next, so the memory is about the widest level.',
    },
    follow: [
      'Could you do it with depth-first search?',
      'Yes. I’d pass the level number down and add each value to a list of totals at that index. The memory is then the height plus one total per level.',
    ],
  },
  {
    id: 'price-tree-check',
    title: 'Can we trust the price tree?',
    pattern: 'trees',
    level: 2,
    minutes: 20,
    fn: 'isSearchable',
    params: [['prices', 'tree']],
    out: 'boolean',
    prompt: [
      'A shop keeps its prices in a binary tree so that it can find them fast. That only works under one rule: for every node, all prices in its left branch are lower, and all prices in its right branch are higher.',
      'After a messy import, nobody is sure that the rule still holds. Return `true` if it holds for every node, and `false` if it doesn’t. The same price twice breaks the rule.',
    ],
    limits: [
      '0 to 100,000 nodes',
      'At most 500 levels',
      'Prices are whole numbers from -2,147,483,648 to 2,147,483,647. Discounts are negative.',
    ],
    cases: [
      [[[50, 30, 70, 20, 40]], true],
      [
        [[50, 30, 70, null, null, 45, 80]],
        false,
        '45 is lower than its parent 70, but it sits in the right branch of 50.',
      ],
      [[[]], true, 'Without prices, nothing breaks the rule.'],
      [[[5]], true],
      [[[5, 5]], false],
      [[[5, null, 5]], false],
      [[[0, -5, null, null, 3]], false, '3 is in the left branch of 0.'],
      [[[-2147483648, null, 2147483647]], true],
      [[[2147483647, 2147483647]], false],
      [[[50, 20, 70, 10, 30, null, null, null, null, 25, 60]], false],
      [[[3, 1, 5, 0, 2, 4, 6]], true],
      [[[3, 5, 1]], false],
    ],
    show: 2,
    big: `() => {
      const n = 100000
      const tree = Array(n)
      let price = 0
      const fill = (i) => {
        if (i >= n) return
        fill(2 * i + 1)
        tree[i] = price++
        fill(2 * i + 2)
      }
      fill(0)
      return [tree]
    }`,
    ask: [
      ['Are equal prices allowed?', 'No. Lower and higher are strict.', true],
      ['Is it enough that each node fits its parent?', 'No. It has to fit every node above it.', true],
      ['Is an empty tree fine?', 'Yes, return true.', true],
      ['What does the shop sell?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Compare one node with its two children. Which broken trees would you miss?',
      'Every step down narrows the range of prices that are still allowed.',
      'Pass a lower and an upper limit down the tree, starting without limits. Each price must be strictly between them. On the way left, the price becomes the new upper limit. On the way right, it becomes the new lower limit.',
    ],
    js: `function isSearchable(prices) {
  const fits = (node, low, high) => {
    if (!node) return true
    if (node.val <= low || node.val >= high) return false
    return fits(node.left, low, node.val) && fits(node.right, node.val, high)
  }
  return fits(prices, -Infinity, Infinity)
}`,
    py: `def is_searchable(prices):
    def fits(node, low, high):
        if not node:
            return True
        if not low < node.val < high:
            return False
        return fits(node.left, low, node.val) and fits(node.right, node.val, high)

    return fits(prices, float('-inf'), float('inf'))`,
    cost: {
      time: 'O(n)',
      space: 'O(h)',
      why: 'I check each price once against two limits, and the call stack is as deep as the tree.',
    },
    follow: [
      'Is there another way to check it?',
      'I can visit the left branch, then the node, then the right branch. In a correct tree, that gives the prices in rising order, so I only compare each one with the one before.',
    ],
  },
  {
    id: 'kth-best-score',
    title: 'The k-th best score',
    pattern: 'trees',
    level: 2,
    minutes: 20,
    fn: 'kthBest',
    params: [
      ['scores', 'tree'],
      ['k', 'number'],
    ],
    out: 'number',
    prompt: [
      'A sales contest stores its scores in a binary search tree. For every node, all scores on its left are lower and all scores on its right are higher. No score appears twice.',
      'Return the `k`-th highest score. With `k = 1`, that’s the best one. Return `-1` if there are fewer than `k` scores.',
      'Try not to visit more of the tree than you need.',
    ],
    limits: [
      '0 to 100,000 scores',
      'At most 500 levels',
      'Scores are whole numbers from 0 to 1,000,000',
      '`k` is at least 1',
    ],
    cases: [
      [[[50, 30, 70, 20, 40, 60, 80], 3], 60, 'From the top, the scores are 80, 70, 60.'],
      [[[50, 30, 70], 4], -1, 'There are only three scores.'],
      [[[], 1], -1],
      [[[0], 1], 0],
      [[[50, 30, 70, 20, 40, 60, 80], 1], 80],
      [[[50, 30, 70, 20, 40, 60, 80], 7], 20],
      [[[50, 30, 70, 20, 40, 60, 80], 5], 40],
      [
        [[90, 10, null, 5, 60, null, null, 40, 70], 2],
        70,
        'The second best score is deep in the left branch.',
      ],
      [[[10, null, 20, null, 30], 2], 20],
      [[[4, 2, null, 0], 3], 0],
    ],
    show: 2,
    big: `() => {
      const n = 100000
      const tree = Array(n)
      let score = 0
      const fill = (i) => {
        if (i >= n) return
        fill(2 * i + 1)
        tree[i] = score++
        fill(2 * i + 2)
      }
      fill(0)
      return [tree, 50000]
    }`,
    ask: [
      ['Do I count from the best or from the worst?', 'From the best. `k = 1` is the highest score.', true],
      ['What if `k` is too large?', 'Return -1. No real score is negative.', true],
      ['Can two people share a score?', 'Not in this tree. Every score is unique.', true],
      ['What can they win?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Where in this tree is the highest score? And where is the one after it?',
      'If you visit the right branch, then the node, then the left branch, the scores come from highest to lowest.',
      'Keep a stack. Go right as far as you can and stack every node on the way. Take the top one and count it. If it’s the k-th, you’re done. Otherwise do the same with its left branch.',
    ],
    js: `function kthBest(scores, k) {
  const waiting = []
  let node = scores
  while (node || waiting.length) {
    while (node) {
      waiting.push(node)
      node = node.right
    }
    node = waiting.pop()
    if (--k === 0) return node.val
    node = node.left
  }
  return -1
}`,
    py: `def kth_best(scores, k):
    waiting = []
    node = scores
    while node or waiting:
        while node:
            waiting.append(node)
            node = node.right
        node = waiting.pop()
        k -= 1
        if k == 0:
            return node.val
        node = node.left
    return -1`,
    cost: {
      time: 'O(h + k)',
      space: 'O(h)',
      why: 'I walk down once to the best score and then visit k nodes in order. The rest of the tree stays untouched.',
    },
    follow: [
      'What if scores change all the time and you’re asked for many different k?',
      'I’d store the size of its branch in every node. Then each step tells me whether to go right, stop or go left, so one question takes O(h). Every insert has to update the sizes on its way down.',
    ],
  },
  {
    id: 'closest-shared-lead',
    title: 'Who can settle this?',
    pattern: 'trees',
    level: 2,
    minutes: 25,
    fn: 'closestLead',
    params: [
      ['chart', 'tree'],
      ['first', 'number'],
      ['second', 'number'],
    ],
    out: 'number',
    prompt: [
      'Two people disagree, and you’re looking for the closest person in charge of both. The org chart is a binary tree with a unique employee number in each node.',
      'Return the number of the lowest person in the chart whose part of the chart contains both `first` and `second`. A person’s part is the person and everyone below them. So if one of the two leads the other, that lead is the answer.',
      'People leave, and lists get old: if `first` or `second` isn’t in the chart, return `-1`.',
    ],
    limits: [
      '0 to 100,000 people',
      'At most 500 levels',
      'Employee numbers are whole numbers from 1 to 1,000,000, in no particular order',
    ],
    cases: [
      [
        [[8, 3, 12, 6, 1, null, 9], 6, 1],
        3,
        'Person 3 leads both of them. Person 8 does too, but is further up.',
      ],
      [[[8, 3, 12, 6, 1, null, 9], 3, 6], 3, 'Person 3 leads person 6, so no one else is needed.'],
      [[[8, 3, 12, 6, 1, null, 9], 6, 77], -1, 'Person 77 isn’t in the chart.'],
      [[[8, 3, 12, 6, 1, null, 9], 1, 9], 8],
      [[[8, 3, 12, 6, 1, null, 9], 9, 12], 12],
      [[[], 1, 2], -1],
      [[[5], 5, 5], 5, 'Both numbers can be the same person.'],
      [[[5], 5, 4], -1],
      [[[5, 4], 6, 6], -1],
      [[[2, 9, 4, null, 7, null, null, 1, 3], 3, 1], 7],
      [[[2, 9, 4, null, 7, null, null, 1, 3], 3, 4], 2],
    ],
    show: 3,
    big: '() => [Array.from({ length: 100000 }, (_, i) => i + 1), 99999, 100000]',
    ask: [
      ['Can the answer be one of the two people?', 'Yes, if that person leads the other one.', true],
      ['Is everyone I get in the chart?', 'Not always. If one is missing, return -1.', true],
      [
        'Can `first` and `second` be equal?',
        'Yes. Then the answer is that person, if they’re in the chart.',
        true,
      ],
      ['Do the numbers follow an order, like in a search tree?', 'No, they’re random.', true],
      ['What is the disagreement about?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Think about one person in the middle of the chart. What would they need to hear from their two sides?',
      'Let every part of the chart report how many of the two people it contains. The answer is the lowest place where that number reaches 2.',
      'Visit both sides first, then the person. Add up what the sides found, plus 1 for each number the person matches. The first time the sum is 2, write that person down. If it never happens, someone is missing.',
    ],
    js: `function closestLead(chart, first, second) {
  let lead = -1
  const found = (node) => {
    if (!node) return 0
    let count = found(node.left) + found(node.right)
    if (node.val === first) count++
    if (node.val === second) count++
    if (count === 2 && lead === -1) lead = node.val
    return count
  }
  found(chart)
  return lead
}`,
    py: `def closest_lead(chart, first, second):
    lead = -1

    def found(node):
        nonlocal lead
        if not node:
            return 0
        count = found(node.left) + found(node.right)
        count += (node.val == first) + (node.val == second)
        if count == 2 and lead == -1:
            lead = node.val
        return count

    found(chart)
    return lead`,
    cost: {
      time: 'O(n)',
      space: 'O(h)',
      why: 'I may have to look at everyone, because the numbers have no order, but I look at each person only once.',
    },
    follow: [
      'What if you get thousands of these questions about the same chart?',
      'I’d prepare the lead and the level of each person once. For a question, I lift the lower person to the same level and then move both up together until they meet. That’s O(h) per question.',
    ],
  },
  {
    id: 'restore-the-help-bot',
    title: 'Restore the help bot',
    pattern: 'trees',
    level: 3,
    minutes: 30,
    fn: 'restoreTree',
    params: [
      ['parentsFirst', 'number[]'],
      ['leftToRight', 'number[]'],
    ],
    out: 'tree',
    prompt: [
      'A help bot asks yes-or-no questions, stored in a binary tree. The tree is gone, but two exports of it survived. Both contain every question number once.',
      '`parentsFirst` lists each question, then everything in its left branch, then everything in its right branch. `leftToRight` lists everything in the left branch, then the question, then everything in the right branch. Both follow their rule inside every branch, too.',
      'Rebuild the tree and return its root.',
    ],
    limits: [
      '0 to 200,000 questions',
      'At most 500 levels',
      'All numbers are different, and the two exports always fit together',
    ],
    cases: [
      [
        [
          [4, 2, 9, 5, 7],
          [2, 4, 5, 9, 7],
        ],
        [4, 2, 9, null, null, 5, 7],
        'Question 4 is the root. Only question 2 comes before it from left to right, so the left branch is just 2.',
      ],
      [
        [
          [1, 2],
          [1, 2],
        ],
        [1, null, 2],
        '2 comes after 1 from left to right, so it’s in the right branch.',
      ],
      [
        [
          [1, 2],
          [2, 1],
        ],
        [1, 2],
      ],
      [[[], []], []],
      [[[6], [6]], [6]],
      [
        [
          [1, 2, 3],
          [3, 2, 1],
        ],
        [1, 2, null, 3],
      ],
      [
        [
          [1, 2, 3],
          [2, 3, 1],
        ],
        [1, 2, null, null, 3],
      ],
      [
        [
          [1, 2, 3],
          [1, 3, 2],
        ],
        [1, null, 2, 3],
      ],
      [
        [
          [8, 3, 1, 6, 5, 10, 14, 13],
          [1, 3, 5, 6, 8, 10, 13, 14],
        ],
        [8, 3, 10, 1, 6, null, 14, null, null, 5, null, 13],
      ],
      [
        [
          [-3, 7, 0, 2],
          [0, 7, -3, 2],
        ],
        [-3, 7, 2, 0],
      ],
    ],
    show: 2,
    big: `() => {
      const n = 200000
      const first = []
      const middle = []
      const walk = (i) => {
        if (i > n) return
        first.push(i)
        walk(2 * i)
        middle.push(i)
        walk(2 * i + 1)
      }
      walk(1)
      return [first, middle]
    }`,
    ask: [
      [
        'Can a number appear twice?',
        'No, and that matters. With repeats, more than one tree could fit.',
        true,
      ],
      ['Can the exports contradict each other?', 'No. They always come from the same tree.', true],
      ['Is it a search tree?', 'No. The numbers have no order that you can use.', true],
      ['What does question 4 ask?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'One export gives away the root at once. What does the other one tell you about that root?',
      'The position of the root in `leftToRight` splits everything else into the left and the right branch. Each branch is the same task again, only smaller.',
      'Store the position of each number in `leftToRight` in a lookup table. Move through `parentsFirst` one number at a time: each one is the root of the range you’re working on. Build the left range first, then the right one. An empty range has no node.',
    ],
    js: `function restoreTree(parentsFirst, leftToRight) {
  const place = new Map(leftToRight.map((value, i) => [value, i]))
  let next = 0
  const build = (from, to) => {
    if (from > to) return null
    const value = parentsFirst[next++]
    const middle = place.get(value)
    const left = build(from, middle - 1)
    const right = build(middle + 1, to)
    return new TreeNode(value, left, right)
  }
  return build(0, leftToRight.length - 1)
}`,
    py: `def restore_tree(parents_first, left_to_right):
    place = {value: i for i, value in enumerate(left_to_right)}
    upcoming = iter(parents_first)

    def build(start, end):
        if start > end:
            return None
        value = next(upcoming)
        middle = place[value]
        left = build(start, middle - 1)
        right = build(middle + 1, end)
        return TreeNode(value, left, right)

    return build(0, len(left_to_right) - 1)`,
    cost: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'The lookup table finds each split at once, so every question costs the same small amount of work.',
    },
    follow: [
      'How would you save a tree so that one export is enough?',
      'I’d write the parents first and add a marker for every missing child. Then the shape is part of the text, and I can read it back in one pass, even with repeated values.',
    ],
  },
  {
    id: 'best-cable-line',
    title: 'The most profitable line',
    pattern: 'trees',
    level: 3,
    minutes: 35,
    fn: 'bestLine',
    params: [['network', 'tree']],
    out: 'number',
    prompt: [
      'A telecom company wants to sell a part of its network. The network is a binary tree, and each node is a street cabinet with its yearly profit. Some cabinets lose money.',
      'The part for sale must be a single line: a chain of connected cabinets that never forks and never visits a cabinet twice. It can start and end anywhere, it doesn’t have to include the root, and a single cabinet is a line, too.',
      'Return the highest total profit that a line can have. The line needs at least one cabinet.',
    ],
    limits: [
      '1 to 100,000 cabinets',
      'At most 500 levels',
      'Profits are whole numbers from -1,000 to 1,000',
    ],
    cases: [
      [[[6, 3, 5, 9, null, -2, 12]], 35, 'The line 9, 3, 6, 5, 12 goes up to the root and down again.'],
      [[[-20, 8, 7, 13, 4]], 25, 'The line 13, 8, 4 leaves out the root.'],
      [[[-3]], -3, 'You have to pick at least one cabinet.'],
      [[[-8, -2, -5]], -2],
      [[[2, -1]], 2],
      [[[1, 2, 3]], 6],
      [
        [[1, 5, 5, 5, 5]],
        16,
        'Going down to both children of a cabinet and also up to its parent would be a fork.',
      ],
      [[[10, -4, 6, 9, 1]], 21, 'Losing 4 on the way is worth it to reach the 9.'],
      [[[10, -9, 6, 8, 1]], 16],
      [[[0, -1, null, 7, 7, 6, null, null, 6]], 25],
    ],
    show: 2,
    big: `() => {
      let s = 5
      const next = () => (s = (s * 48271) % 2147483647)
      return [Array.from({ length: 100000 }, () => (next() % 2001) - 1000)]
    }`,
    ask: [
      ['Can the answer be negative?', 'Yes, if every cabinet loses money.', true],
      ['Does the line have to go through the root?', 'No. It can be anywhere in the tree.', true],
      ['Can the line go up and then down again?', 'Yes, once. That’s still a line without a fork.', true],
      ['Can the network be empty?', 'No, there is at least one cabinet.', true],
      ['Who’s buying?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Every line has one highest cabinet. What does the line look like, seen from there?',
      'Each cabinet answers two different questions: what’s the best line with me at the top, and what’s the best chain that I can offer to my parent?',
      'Get the best chain of each side, and use 0 if it would lose money. The cabinet plus both chains is a candidate for the answer. To the parent, hand up the cabinet plus only the better chain, because both would fork. Start the best total below every possible value.',
    ],
    js: `function bestLine(network) {
  let best = -Infinity
  const chain = (node) => {
    if (!node) return 0
    const left = Math.max(0, chain(node.left))
    const right = Math.max(0, chain(node.right))
    best = Math.max(best, node.val + left + right)
    return node.val + Math.max(left, right)
  }
  chain(network)
  return best
}`,
    py: `def best_line(network):
    best = float('-inf')

    def chain(node):
        nonlocal best
        if not node:
            return 0
        left = max(0, chain(node.left))
        right = max(0, chain(node.right))
        best = max(best, node.val + left + right)
        return node.val + max(left, right)

    chain(network)
    return best`,
    cost: {
      time: 'O(n)',
      space: 'O(h)',
      why: 'Each cabinet is the top of its best line exactly once, and I work that out from two numbers.',
    },
    follow: [
      'How would you return the cabinets of the line, not just the total?',
      'I’d remember the top cabinet of the best line, and for every cabinet which side its best chain takes. At the end, I follow those choices down from the top on both sides.',
    ],
  },

  // Graphs
  {
    id: 'largest-spill',
    title: 'The largest puddle',
    pattern: 'graphs',
    level: 1,
    minutes: 15,
    fn: 'largestSpill',
    params: [['floor', 'string[]']],
    out: 'number',
    prompt: [
      'Sensors in a warehouse floor show which tiles are wet. Each string in `floor` is one row: `#` is a wet tile and `.` is a dry one.',
      'Wet tiles that touch on a side belong to the same puddle. Tiles that touch only at a corner don’t.',
      'Return the number of tiles in the largest puddle, or `0` if the floor is dry.',
    ],
    limits: ['0 to 30 rows with 1 to 30 tiles each', 'All rows have the same length'],
    cases: [
      [[['##..', '.#.#', '...#']], 3, 'The puddle on the left has 3 tiles, the one on the right has 2.'],
      [[['#.', '.#']], 1, 'The two wet tiles touch only at a corner, so they are two puddles.'],
      [[[]], 0],
      [[['...', '...']], 0],
      [[['#']], 1],
      [[['#.###', '#.#.#', '###.#']], 11],
      [[['##', '##']], 4, 'Count each tile once, even if there are several ways to reach it.'],
      [[['#..#', '#..#', '....', '.###']], 3],
      [[['..#', '..#', '###']], 5],
    ],
    show: 2,
    ask: [
      ['Do corners connect two tiles?', 'No, only the four sides do.', true],
      ['Can the floor be empty or completely dry?', 'Yes, both. Return 0.', true],
      ['May I change the input?', 'Better not. Keep your own record of the tiles you’ve counted.', true],
      ['What was spilled?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'You stand on a wet tile. How do you find its whole puddle without counting a tile twice?',
      'Go through all tiles. Each time you find a wet one that you haven’t seen, explore its puddle to the end.',
      'Exploring means: skip tiles that are outside, dry or already seen. Otherwise mark the tile and return 1 plus the results of its four neighbors. Keep the largest result.',
    ],
    js: `function largestSpill(floor) {
  const seen = floor.map((row) => Array(row.length).fill(false))
  const measure = (row, col) => {
    if (floor[row]?.[col] !== '#' || seen[row][col]) return 0
    seen[row][col] = true
    return (
      1 +
      measure(row - 1, col) +
      measure(row + 1, col) +
      measure(row, col - 1) +
      measure(row, col + 1)
    )
  }

  let largest = 0
  for (let row = 0; row < floor.length; row++) {
    for (let col = 0; col < floor[row].length; col++) {
      largest = Math.max(largest, measure(row, col))
    }
  }
  return largest
}`,
    py: `def largest_spill(floor):
    seen = set()

    def measure(row, col):
        if not (0 <= row < len(floor) and 0 <= col < len(floor[row])):
            return 0
        if floor[row][col] == '.' or (row, col) in seen:
            return 0
        seen.add((row, col))
        return (
            1
            + measure(row - 1, col)
            + measure(row + 1, col)
            + measure(row, col - 1)
            + measure(row, col + 1)
        )

    return max(
        (measure(row, col) for row in range(len(floor)) for col in range(len(floor[row]))),
        default=0,
    )`,
    cost: {
      time: 'O(rows × columns)',
      space: 'O(rows × columns)',
      why: 'Every tile is marked once and looked at by at most four neighbors.',
    },
    follow: [
      'What if the floor had a million tiles?',
      'One long puddle could make the recursion too deep. I’d keep my own stack of tiles to visit in an array. The rest stays the same.',
    ],
  },
  {
    id: 'robot-to-the-dock',
    title: 'Get the robot to its dock',
    pattern: 'graphs',
    level: 2,
    minutes: 20,
    fn: 'stepsToDock',
    params: [['floor', 'string[]']],
    out: 'number',
    prompt: [
      'A cleaning robot has to get back to its dock before the battery runs out. Each string in `floor` is one row of the map: `R` is the robot, `D` is the dock, `#` is a shelf and `.` is free floor.',
      'In one step, the robot moves one tile up, down, left or right. It can’t drive through shelves or leave the map.',
      'Return the smallest number of steps to the dock, or `-1` if the robot can’t get there.',
    ],
    limits: [
      '1 to 300 rows with 1 to 300 tiles each',
      'All rows have the same length',
      'The map has exactly one `R` and one `D`',
    ],
    cases: [
      [[['R..', '.#.', '..D']], 4, 'Both ways around the shelf take 4 steps.'],
      [[['R#D']], -1, 'The shelf blocks the only way.'],
      [[['RD']], 1],
      [[['D.R']], 2],
      [[['R#.', '#..', '..D']], -1, 'The robot can’t move through the corner between two shelves.'],
      [[['R...#', '###..', 'D....']], 8],
      [[['.....', '.###.', '.#R#.', '.#.#.', '...#D']], 16],
      [[['....', '.R..', '....', '...D']], 4],
      [[['R', '.', '.', 'D']], 3],
    ],
    show: 2,
    big: `() => {
      const floor = Array.from({ length: 300 }, (_, row) =>
        Array.from({ length: 300 }, (_, col) => (row % 4 === 1 && col % 5 === 2 ? '#' : '.')),
      )
      floor[0][0] = 'R'
      floor[299][299] = 'D'
      return [floor.map((row) => row.join(''))]
    }`,
    ask: [
      ['Can the robot move diagonally?', 'No, only up, down, left and right.', true],
      ['What if there’s no way?', 'Return -1.', true],
      ['Does every step cost the same?', 'Yes, one step per tile.', true],
      ['Do I need to return the route?', 'No, only the number of steps.', true],
      ['Which brand is the robot?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'If you follow one path to its end, how do you know that no other path is shorter?',
      'Spread out like a wave: first all tiles that are one step away, then all that are two steps away. The first time the wave touches the dock, you have the answer.',
      'Start with the robot’s tile in a list. In each round, add 1 to the steps and collect all free neighbors that you haven’t seen. Mark a tile when you add it, not when you visit it later. Stop at the dock, or when a round finds nothing new.',
    ],
    js: `function stepsToDock(floor) {
  const startRow = floor.findIndex((row) => row.includes('R'))
  const startCol = floor[startRow].indexOf('R')
  const seen = floor.map((row) => Array(row.length).fill(false))
  seen[startRow][startCol] = true

  let wave = [[startRow, startCol]]
  for (let steps = 1; wave.length; steps++) {
    const next = []
    for (const [row, col] of wave) {
      const around = [
        [row - 1, col],
        [row + 1, col],
        [row, col - 1],
        [row, col + 1],
      ]
      for (const [r, c] of around) {
        const tile = floor[r]?.[c]
        if (!tile || tile === '#' || seen[r][c]) continue
        if (tile === 'D') return steps
        seen[r][c] = true
        next.push([r, c])
      }
    }
    wave = next
  }
  return -1
}`,
    py: `from collections import deque


def steps_to_dock(floor):
    rows, cols = len(floor), len(floor[0])
    start = next((r, row.index('R')) for r, row in enumerate(floor) if 'R' in row)
    seen = {start}
    queue = deque([(start, 0)])
    while queue:
        (row, col), steps = queue.popleft()
        if floor[row][col] == 'D':
            return steps
        for r, c in ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)):
            if 0 <= r < rows and 0 <= c < cols and floor[r][c] != '#' and (r, c) not in seen:
                seen.add((r, c))
                queue.append(((r, c), steps + 1))
    return -1`,
    cost: {
      time: 'O(rows × columns)',
      space: 'O(rows × columns)',
      why: 'Every tile joins the wave at most once, and I check four neighbors each time.',
    },
    follow: [
      'What if the robot could push through one shelf on its way?',
      'Then a tile alone isn’t enough to describe where I am. I’d search over pairs: the tile, and whether the push is used up. That’s twice as many states, and the wave works the same way.',
    ],
  },
  {
    id: 'nearest-help-desk',
    title: 'How far is the next help desk?',
    pattern: 'graphs',
    level: 2,
    minutes: 25,
    fn: 'tripsToDesk',
    params: [
      ['count', 'number'],
      ['shuttles', 'number[][]'],
      ['desks', 'number[]'],
    ],
    out: 'number[]',
    prompt: [
      'A company has `count` offices, numbered from `0` to `count - 1`. Each pair `[a, b]` in `shuttles` is a shuttle that runs between offices `a` and `b` in both directions. `desks` lists the offices that have an IT help desk.',
      'For every office, find the smallest number of shuttle rides to an office with a help desk. An office with its own desk needs 0 rides. If no desk can be reached, the number is `-1`.',
      'Return the numbers in the order of the offices.',
    ],
    limits: [
      '1 to 50,000 offices and 0 to 100,000 shuttles',
      '0 to 50,000 help desks, all in different offices',
      'A pair can appear more than once, and never links an office to itself',
    ],
    cases: [
      [
        [
          5,
          [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 4],
          ],
          [0, 4],
        ],
        [0, 1, 2, 1, 0],
        'Office 2 is in the middle, two rides from either desk.',
      ],
      [
        [
          4,
          [
            [0, 1],
            [2, 3],
          ],
          [1],
        ],
        [1, 0, -1, -1],
        'No shuttle connects offices 2 and 3 with the desk in office 1.',
      ],
      [[1, [], []], [-1]],
      [[1, [], [0]], [0]],
      [
        [
          3,
          [
            [0, 1],
            [1, 2],
          ],
          [],
        ],
        [-1, -1, -1],
      ],
      [
        [
          3,
          [
            [2, 1],
            [1, 0],
          ],
          [2, 0, 1],
        ],
        [0, 0, 0],
      ],
      [
        [
          6,
          [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 4],
            [4, 5],
            [5, 0],
          ],
          [3],
        ],
        [3, 2, 1, 0, 1, 2],
        'The shuttles form a circle, so office 0 has two ways of the same length.',
      ],
      [
        [
          7,
          [
            [6, 5],
            [5, 4],
            [4, 3],
            [3, 2],
            [2, 1],
            [1, 0],
            [6, 0],
            [0, 6],
          ],
          [6, 2],
        ],
        [1, 1, 0, 1, 2, 1, 0],
      ],
    ],
    show: 2,
    big: `() => {
      const count = 50000
      const shuttles = []
      for (let i = 1; i < count; i++) shuttles.push([i, (i - 1) >> 1])
      return [count, shuttles, Array.from({ length: 10000 }, (_, i) => count - 1 - i)]
    }`,
    ask: [
      ['Do shuttles run in both directions?', 'Yes, always.', true],
      [
        'Can there be offices without any connection?',
        'Yes. They get -1, unless they have a desk themselves.',
        true,
      ],
      ['Can there be no help desk at all?', 'Yes. Then every number is -1.', true],
      ['Is the desk open on weekends?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'A search from every office repeats a lot of work. What if you turned the question around?',
      'Start at the help desks, at all of them at the same time. The first wave that reaches an office comes from its nearest desk.',
      'Build a list of neighbors for each office. Fill the result with -1, set every desk to 0, and put all desks in the queue. Take offices from the front. Each neighbor that still has -1 gets one more ride than the current office and joins the queue.',
    ],
    js: `function tripsToDesk(count, shuttles, desks) {
  const neighbors = Array.from({ length: count }, () => [])
  for (const [a, b] of shuttles) {
    neighbors[a].push(b)
    neighbors[b].push(a)
  }

  const rides = Array(count).fill(-1)
  for (const desk of desks) rides[desk] = 0
  const queue = [...desks]
  for (const office of queue) {
    for (const next of neighbors[office]) {
      if (rides[next] !== -1) continue
      rides[next] = rides[office] + 1
      queue.push(next)
    }
  }
  return rides
}`,
    py: `from collections import deque


def trips_to_desk(count, shuttles, desks):
    neighbors = [[] for _ in range(count)]
    for a, b in shuttles:
        neighbors[a].append(b)
        neighbors[b].append(a)

    rides = [-1] * count
    for desk in desks:
        rides[desk] = 0
    queue = deque(desks)
    while queue:
        office = queue.popleft()
        for other in neighbors[office]:
            if rides[other] == -1:
                rides[other] = rides[office] + 1
                queue.append(other)
    return rides`,
    cost: {
      time: 'O(offices + shuttles)',
      space: 'O(offices + shuttles)',
      why: 'All desks share one search, so each office joins the queue once, no matter how many desks there are.',
    },
    follow: [
      'What if people also want to know which desk is the nearest?',
      'I’d keep a second list. Each desk starts with its own number, and every office copies the number from the office that reached it first.',
    ],
  },
  {
    id: 'launch-order',
    title: 'What has to happen first?',
    pattern: 'graphs',
    level: 2,
    minutes: 25,
    fn: 'launchOrder',
    params: [
      ['count', 'number'],
      ['needs', 'number[][]'],
    ],
    out: 'number[]',
    prompt: [
      'A product launch has `count` tasks, numbered from `0` to `count - 1`. Each pair `[task, first]` in `needs` means that `first` must be finished before `task` can start.',
      'Return all tasks in an order that respects every pair. If several orders work, any of them is fine.',
      'If no order works because tasks wait for each other in a circle, return an empty list.',
    ],
    limits: [
      '1 to 80,000 tasks',
      '0 to 160,000 pairs. A pair can appear more than once, and `task` and `first` can be the same.',
    ],
    cases: [
      [
        [
          5,
          [
            [0, 3],
            [1, 3],
            [4, 0],
            [4, 1],
            [2, 4],
          ],
        ],
        [3, 0, 1, 4, 2],
        'Task 3 comes first and task 2 last. 3, 1, 0, 4, 2 is right, too.',
      ],
      [
        [
          3,
          [
            [0, 1],
            [1, 2],
            [2, 1],
          ],
        ],
        [],
        'Tasks 1 and 2 wait for each other, so none of the three can start.',
      ],
      [[1, []], [0]],
      [
        [3, []],
        [0, 1, 2],
      ],
      [[2, [[1, 1]]], [], 'Task 1 waits for itself, so it can never start.'],
      [
        [
          5,
          [
            [1, 0],
            [2, 1],
            [3, 2],
            [1, 3],
          ],
        ],
        [],
        'Tasks 0 and 4 could be done, but 1, 2 and 3 form a circle.',
      ],
      [
        [
          3,
          [
            [0, 2],
            [0, 2],
            [1, 0],
          ],
        ],
        [2, 0, 1],
        'The same pair can appear twice.',
      ],
      [
        [
          5,
          [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 4],
          ],
        ],
        [4, 3, 2, 1, 0],
      ],
      [
        [
          6,
          [
            [0, 5],
            [3, 5],
            [3, 4],
            [1, 4],
            [2, 3],
            [1, 2],
          ],
        ],
        [4, 5, 0, 3, 2, 1],
      ],
    ],
    show: 2,
    valid: `(out, [count, needs], expected) => {
      if (!Array.isArray(out)) return false
      if (!expected.length) return !out.length
      const place = new Map(out.map((task, i) => [task, i]))
      if (out.length !== count || place.size !== count) return false
      for (let task = 0; task < count; task++) if (!place.has(task)) return false
      return needs.every(([task, first]) => place.get(first) < place.get(task))
    }`,
    big: `() => {
      const count = 80000
      const needs = []
      for (let i = 0; i + 5001 < count; i++) needs.push([i, i + 5000], [i, i + 5001])
      return [count, needs]
    }`,
    ask: [
      ['Which order do you want if there are several?', 'Any order that respects all pairs.', true],
      [
        'Does the list include tasks without any pair?',
        'Yes. All tasks have to be in it, anywhere you like.',
        true,
      ],
      [
        'What if only some of the tasks are in a circle?',
        'Still return an empty list. The launch can’t be finished.',
        true,
      ],
      ['What product is it?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Which tasks can you start right away? What changes when one of them is done?',
      'Count for each task how many others it still waits for. A task is ready when its count reaches 0.',
      'For each task, list the tasks that wait for it. Put every task with count 0 in a queue. When you take one out, add it to the order and lower the count of everyone who waited for it. New zeros join the queue. If the order is shorter than `count` at the end, there’s a circle.',
    ],
    js: `function launchOrder(count, needs) {
  const waiting = Array(count).fill(0)
  const unlocks = Array.from({ length: count }, () => [])
  for (const [task, first] of needs) {
    waiting[task]++
    unlocks[first].push(task)
  }

  const order = []
  for (let task = 0; task < count; task++) if (!waiting[task]) order.push(task)
  for (const done of order) {
    for (const task of unlocks[done]) if (--waiting[task] === 0) order.push(task)
  }
  return order.length === count ? order : []
}`,
    py: `from collections import deque


def launch_order(count, needs):
    waiting = [0] * count
    unlocks = [[] for _ in range(count)]
    for task, first in needs:
        waiting[task] += 1
        unlocks[first].append(task)

    ready = deque(task for task in range(count) if waiting[task] == 0)
    order = []
    while ready:
        done = ready.popleft()
        order.append(done)
        for task in unlocks[done]:
            waiting[task] -= 1
            if waiting[task] == 0:
                ready.append(task)
    return order if len(order) == count else []`,
    cost: {
      time: 'O(tasks + pairs)',
      space: 'O(tasks + pairs)',
      why: 'Each task enters the order once, and each pair lowers one count once.',
    },
    follow: [
      'Each task takes some days, and any number can run in parallel. When is the launch?',
      'I’d use the same order. A task starts when the latest of its needed tasks ends, and its own end is that plus its days. The launch is the latest end of all.',
    ],
  },
  {
    id: 'two-calm-shifts',
    title: 'Two calm shifts',
    pattern: 'graphs',
    level: 2,
    minutes: 25,
    fn: 'canSplit',
    params: [
      ['people', 'number'],
      ['conflicts', 'number[][]'],
    ],
    out: 'boolean',
    prompt: [
      'You plan a morning and an evening shift for `people` employees, numbered from `0` to `people - 1`. Each pair `[a, b]` in `conflicts` means that `a` and `b` can’t work in the same shift.',
      'Everyone gets exactly one shift. The shifts can have different sizes, and one of them can even be empty.',
      'Return `true` if a plan without any conflict exists, and `false` if it doesn’t.',
    ],
    limits: [
      '0 to 50,000 people and 0 to 100,000 pairs',
      'A pair can appear more than once, and nobody has a conflict with themselves',
    ],
    cases: [
      [
        [
          4,
          [
            [0, 1],
            [1, 2],
            [2, 3],
          ],
        ],
        true,
        '0 and 2 work in the morning, 1 and 3 in the evening.',
      ],
      [
        [
          3,
          [
            [0, 1],
            [1, 2],
            [2, 0],
          ],
        ],
        false,
        'Three people who all avoid each other need three shifts.',
      ],
      [[0, []], true],
      [[5, []], true],
      [
        [
          7,
          [
            [0, 1],
            [2, 3],
            [4, 5],
            [5, 6],
            [6, 4],
          ],
        ],
        false,
        'The first people are easy to split. The problem is in the group of 4, 5 and 6.',
      ],
      [
        [
          4,
          [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 0],
          ],
        ],
        true,
      ],
      [
        [
          5,
          [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 4],
            [4, 0],
          ],
        ],
        false,
      ],
      [
        [
          4,
          [
            [0, 1],
            [2, 3],
            [1, 2],
          ],
        ],
        true,
        'If you fix the shifts of 2 and 3 too early, you may miss the plan that works.',
      ],
      [
        [
          2,
          [
            [1, 0],
            [0, 1],
          ],
        ],
        true,
      ],
      [
        [
          3,
          [
            [1, 0],
            [2, 1],
          ],
        ],
        true,
        'A pair works in both directions, no matter who is named first.',
      ],
      [
        [
          5,
          [
            [0, 4],
            [1, 4],
            [2, 4],
            [3, 4],
          ],
        ],
        true,
      ],
      [
        [
          4,
          [
            [0, 1],
            [2, 3],
            [0, 2],
          ],
        ],
        true,
      ],
    ],
    show: 2,
    big: `() => {
      const people = 50000
      const conflicts = []
      const above = (i) => (i - 1) >> 1
      for (let i = 1; i < people; i++) {
        conflicts.push([i, above(i)])
        if (i > 6) conflicts.push([i, above(above(above(i)))])
      }
      return [people, conflicts]
    }`,
    ask: [
      ['Do both shifts need the same size?', 'No. Any split is fine, even everyone in one shift.', true],
      [
        'Can there be separate groups without conflicts between them?',
        'Yes, so make sure that you check every group.',
        true,
      ],
      ['Do you need the plan itself?', 'No, only whether there is one.', true],
      ['Why don’t they get along?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Put person 0 in the morning shift. For whom is the shift now decided?',
      'Every conflict forces the opposite shift. Follow these forced choices until you run into a contradiction or run out of people.',
      'Build a list of conflicts for each person. For everyone without a shift, choose one and start a search there. Each conflict partner without a shift gets the opposite one. If a partner already has the same shift, the answer is `false`.',
    ],
    js: `function canSplit(people, conflicts) {
  const avoids = Array.from({ length: people }, () => [])
  for (const [a, b] of conflicts) {
    avoids[a].push(b)
    avoids[b].push(a)
  }

  const shift = Array(people).fill(0)
  for (let start = 0; start < people; start++) {
    if (shift[start]) continue
    shift[start] = 1
    const open = [start]
    while (open.length) {
      const person = open.pop()
      for (const other of avoids[person]) {
        if (shift[other] === shift[person]) return false
        if (shift[other]) continue
        shift[other] = -shift[person]
        open.push(other)
      }
    }
  }
  return true
}`,
    py: `def can_split(people, conflicts):
    avoids = [[] for _ in range(people)]
    for a, b in conflicts:
        avoids[a].append(b)
        avoids[b].append(a)

    shift = [0] * people
    for start in range(people):
        if shift[start]:
            continue
        shift[start] = 1
        to_visit = [start]
        while to_visit:
            person = to_visit.pop()
            for other in avoids[person]:
                if shift[other] == shift[person]:
                    return False
                if not shift[other]:
                    shift[other] = -shift[person]
                    to_visit.append(other)
    return True`,
    cost: {
      time: 'O(people + pairs)',
      space: 'O(people + pairs)',
      why: 'Each person gets a shift once, and I look at each conflict from both sides.',
    },
    follow: [
      'What if you had three shifts?',
      'Then a conflict no longer forces one choice, and the problem becomes hard in general. For a small team I’d use backtracking. For a large one I’d go for a good plan that may not be perfect.',
    ],
  },
  {
    id: 'last-missing-cable',
    title: 'When is everyone online?',
    pattern: 'graphs',
    level: 2,
    minutes: 25,
    fn: 'connectedAfter',
    params: [
      ['offices', 'number'],
      ['cables', 'number[][]'],
    ],
    out: 'number',
    prompt: [
      'A technician links `offices` offices, numbered from `0` to `offices - 1`. The pairs in `cables` are in the order of the work: `[a, b]` is a cable between offices `a` and `b`. Data flows in both directions and can pass through other offices.',
      'After how many cables can every office reach every other one for the first time? Return that number, or `-1` if it never happens.',
    ],
    limits: [
      '1 to 20,000 offices and 0 to 40,000 cables',
      'A pair can appear more than once, and never links an office to itself',
    ],
    cases: [
      [
        [
          4,
          [
            [0, 1],
            [2, 3],
            [1, 0],
            [1, 2],
            [0, 3],
          ],
        ],
        4,
        'After three cables there are two separate pairs. The fourth cable joins them.',
      ],
      [
        [
          4,
          [
            [0, 1],
            [2, 3],
          ],
        ],
        -1,
        'Every office has a cable, but the two pairs never meet.',
      ],
      [[1, []], 0, 'A single office doesn’t need a cable.'],
      [[2, []], -1],
      [[2, [[1, 0]]], 1],
      [
        [
          3,
          [
            [0, 1],
            [0, 1],
            [1, 0],
            [2, 1],
          ],
        ],
        4,
        'The second and third cable don’t bring in anyone new.',
      ],
      [
        [
          5,
          [
            [0, 1],
            [1, 2],
            [2, 0],
            [3, 4],
          ],
        ],
        -1,
      ],
      [
        [
          6,
          [
            [0, 1],
            [2, 3],
            [4, 5],
            [1, 3],
            [0, 2],
            [5, 2],
            [0, 5],
          ],
        ],
        6,
      ],
    ],
    show: 2,
    big: `() => {
      const offices = 20000
      const cables = []
      for (let i = 1; i < offices - 1; i++) cables.push([i, (i - 1) >> 1])
      for (let i = 0; i < 20000; i++) cables.push([(i * 7) % 9973, 9973 + ((i * 11) % 9973)])
      cables.push([offices - 1, 0])
      return [offices, cables]
    }`,
    ask: [
      [
        'Does a connection through other offices count?',
        'Yes. Two offices don’t need a cable of their own.',
        true,
      ],
      [
        'Can the same cable appear twice?',
        'Yes. The second one still counts as a cable, but it changes nothing.',
        true,
      ],
      ['What’s the answer for a single office?', '0. It’s complete before the work starts.', true],
      ['How long are the cables?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'At the start, every office is its own group. What can a cable do to the number of groups?',
      'A cable either joins two groups into one or stays inside a group. You’re done when only one group is left.',
      'Give each office a pointer to another member of its group, and let one member per group be the leader. For each cable, follow the pointers to both leaders. If they differ, point one leader to the other and lower the number of groups. When it’s 1, return the position of the cable. Shorten the pointers on the way to keep the walks short.',
    ],
    js: `function connectedAfter(offices, cables) {
  if (offices === 1) return 0
  const parent = Array.from({ length: offices }, (_, i) => i)
  const size = Array(offices).fill(1)
  const leader = (office) => {
    while (parent[office] !== office) {
      parent[office] = parent[parent[office]]
      office = parent[office]
    }
    return office
  }

  let groups = offices
  for (let i = 0; i < cables.length; i++) {
    let large = leader(cables[i][0])
    let small = leader(cables[i][1])
    if (large === small) continue
    if (size[large] < size[small]) [large, small] = [small, large]
    parent[small] = large
    size[large] += size[small]
    if (--groups === 1) return i + 1
  }
  return -1
}`,
    py: `def connected_after(offices, cables):
    if offices == 1:
        return 0
    parent = list(range(offices))
    size = [1] * offices

    def leader(office):
        while parent[office] != office:
            parent[office] = parent[parent[office]]
            office = parent[office]
        return office

    groups = offices
    for used, (a, b) in enumerate(cables, start=1):
        large, small = leader(a), leader(b)
        if large == small:
            continue
        if size[large] < size[small]:
            large, small = small, large
        parent[small] = large
        size[large] += size[small]
        groups -= 1
        if groups == 1:
            return used
    return -1`,
    cost: {
      time: 'O(offices + cables)',
      space: 'O(offices)',
      why: 'Strictly, there’s a tiny extra factor for finding a leader. With short pointers and the smaller group joining the larger one, it stays below 5 in practice.',
    },
    follow: [
      'What if you could only use a normal graph search?',
      'More cables never disconnect anyone, so I can use binary search over the number of cables and run one search per guess. That’s about 16 searches here instead of 40,000.',
    ],
  },
  {
    id: 'fastest-delivery',
    title: 'The fastest delivery',
    pattern: 'graphs',
    level: 3,
    minutes: 35,
    fn: 'fastestDelivery',
    params: [
      ['waits', 'number[]'],
      ['roads', 'number[][]'],
      ['start', 'number'],
      ['goal', 'number'],
    ],
    out: 'number',
    prompt: [
      'A parcel travels between hubs, numbered from 0. Each entry `[a, b, minutes]` in `roads` is a road between hubs `a` and `b` that takes the same time in both directions.',
      'When a parcel passes through hub `i`, it waits there for `waits[i]` minutes before it goes on. It doesn’t wait at `start` or at `goal`.',
      'Return the smallest number of minutes from `start` to `goal`, or `-1` if there’s no way.',
    ],
    limits: [
      '1 to 50,000 hubs and 0 to 100,000 roads',
      'Roads take 1 to 100,000 minutes, and waits are 0 to 1,000 minutes',
      'Two hubs can have several roads between them',
    ],
    cases: [
      [
        [
          [0, 10, 1, 0],
          [
            [0, 1, 5],
            [1, 3, 5],
            [0, 2, 8],
            [2, 3, 8],
          ],
          0,
          3,
        ],
        17,
        'Through hub 1, it’s 5 + 10 + 5 = 20 minutes. Through hub 2, it’s 8 + 1 + 8 = 17.',
      ],
      [[[9, 9], [[0, 1, 4]], 0, 1], 4, 'There’s no waiting at the first and the last hub.'],
      [[[3, 3, 3], [[0, 1, 2]], 0, 2], -1],
      [[[7], [], 0, 0], 0, 'The parcel is already there.'],
      [
        [
          [0, 0, 0, 0],
          [
            [0, 3, 50],
            [0, 1, 10],
            [1, 2, 10],
            [2, 3, 10],
          ],
          0,
          3,
        ],
        30,
        'More roads can still be faster than one direct road.',
      ],
      [
        [
          [0, 0],
          [
            [0, 1, 9],
            [1, 0, 4],
            [0, 1, 6],
          ],
          0,
          1,
        ],
        4,
      ],
      [
        [
          [5, 1, 5, 1],
          [
            [3, 1, 2],
            [1, 0, 2],
            [3, 2, 1],
            [2, 0, 1],
          ],
          3,
          0,
        ],
        5,
      ],
      [
        [
          [0, 0, 0, 0, 0],
          [
            [0, 1, 10],
            [0, 2, 1],
            [2, 1, 2],
            [1, 3, 1],
            [3, 4, 1],
          ],
          0,
          4,
        ],
        5,
        'Hub 1 is found first through a slow road, and then through a faster way.',
      ],
      [
        [
          [0, 100, 0, 0, 0],
          [
            [0, 1, 1],
            [1, 4, 1],
            [0, 2, 20],
            [2, 3, 20],
            [3, 4, 20],
          ],
          0,
          4,
        ],
        60,
      ],
      [
        [
          [7, 5, 5, 0],
          [
            [3, 0, 1],
            [2, 0, 6],
            [1, 3, 12],
            [1, 3, 4],
            [1, 0, 2],
            [3, 0, 6],
            [2, 1, 11],
            [2, 1, 7],
            [1, 3, 1],
            [1, 2, 7],
          ],
          3,
          2,
        ],
        13,
      ],
      [
        [
          [3, 3, 2],
          [
            [2, 1, 11],
            [2, 0, 5],
            [2, 1, 9],
            [2, 0, 4],
            [2, 1, 1],
          ],
          2,
          0,
        ],
        4,
      ],
      [
        [
          [3, 3, 2],
          [
            [2, 1, 11],
            [2, 0, 5],
            [2, 1, 9],
            [2, 1, 6],
            [2, 0, 4],
            [2, 0, 9],
            [2, 1, 1],
          ],
          2,
          0,
        ],
        4,
      ],
    ],
    show: 2,
    big: `() => {
      let s = 3
      const next = (max) => (s = (s * 48271) % 2147483647) % max
      const hubs = 50000
      const roads = []
      for (let i = hubs - 2; i >= 0; i--) {
        roads.push([i, i + 1, 1 + next(1000)])
        if (i > 5) roads.push([i, i - 2 - next(4), 1 + next(3000)])
      }
      return [Array.from({ length: hubs }, () => next(1001)), roads, 0, hubs - 1]
    }`,
    ask: [
      ['Does the parcel wait at the first or last hub?', 'No, only at hubs that it passes through.', true],
      ['Can I use a road in both directions?', 'Yes, it takes the same time either way.', true],
      ['Can a road take 0 or negative time?', 'No, every road takes at least 1 minute.', true],
      ['What if `start` and `goal` are the same?', 'Then the answer is 0.', true],
      ['What’s in the parcel?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'A normal wave counts roads. Why does that give wrong answers here, and what should decide which hub comes next?',
      'Always go on from the hub that you can reach the earliest. Nothing you find later can beat its time, because no road takes negative time.',
      'Keep the best known time for each hub, and a min-heap of times with hubs. JavaScript has no heap, so plan a few minutes to write a small one. Take out the earliest entry and skip it if you already know a better time. Leaving a hub adds its wait, except at the start. If a neighbor’s time gets better, save it and add it to the heap. You’re done when the goal comes out.',
    ],
    js:
      heap +
      `
function fastestDelivery(waits, roads, start, goal) {
  const neighbors = waits.map(() => [])
  for (const [a, b, minutes] of roads) {
    neighbors[a].push([b, minutes])
    neighbors[b].push([a, minutes])
  }

  const best = waits.map(() => Infinity)
  best[start] = 0
  const open = new Heap((a, b) => a[0] < b[0])
  open.push([0, start])
  while (open.size) {
    const [time, hub] = open.pop()
    if (hub === goal) return time
    if (time > best[hub]) continue
    const leave = hub === start ? time : time + waits[hub]
    for (const [next, minutes] of neighbors[hub]) {
      if (leave + minutes >= best[next]) continue
      best[next] = leave + minutes
      open.push([best[next], next])
    }
  }
  return -1
}`,
    py: `import heapq


def fastest_delivery(waits, roads, start, goal):
    neighbors = [[] for _ in waits]
    for a, b, minutes in roads:
        neighbors[a].append((b, minutes))
        neighbors[b].append((a, minutes))

    best = [float('inf')] * len(waits)
    best[start] = 0
    heap = [(0, start)]
    while heap:
        time, hub = heapq.heappop(heap)
        if hub == goal:
            return time
        if time > best[hub]:
            continue
        leave = time if hub == start else time + waits[hub]
        for other, minutes in neighbors[hub]:
            if leave + minutes < best[other]:
                best[other] = leave + minutes
                heapq.heappush(heap, (best[other], other))
    return -1`,
    cost: {
      time: 'O(r log r) for r roads',
      space: 'O(hubs + roads)',
      why: 'Each road can add an entry to the heap at most twice, and each push or pop takes a logarithmic number of steps.',
    },
    follow: [
      'What if the parcel may use at most three roads?',
      'The earliest arrival at a hub may have used too many roads, so one best time per hub isn’t enough. I’d go in three rounds instead: each round extends the times of the round before by one road.',
    ],
  },

  // Heaps and top results
  {
    id: 'largest-invoices',
    title: 'The largest invoices',
    pattern: 'heaps',
    level: 1,
    minutes: 10,
    fn: 'largestInvoices',
    params: [
      ['amounts', 'number[]'],
      ['k', 'number'],
    ],
    out: 'number[]',
    prompt: [
      'An auditor wants to look at the `k` largest invoices of the month. `amounts` holds the amounts in dollars, in no particular order.',
      'Return the `k` largest amounts, the largest first. An amount that appears several times counts several times. If there are fewer than `k` invoices, return all of them.',
    ],
    limits: [
      '0 to 100,000 invoices',
      'Amounts are whole numbers from -1,000,000 to 1,000,000. Refunds are negative.',
      '`k` is at least 1',
    ],
    cases: [
      [
        [[120, 900, 45, 300], 2],
        [900, 300],
      ],
      [[[80, 80, 20, 70], 3], [80, 80, 70], 'Two invoices of 80 are two invoices.'],
      [[[], 3], []],
      [[[5, 9], 10], [9, 5], 'There are only two, but they are still sorted.'],
      [[[9, 10, 100, 1], 2], [100, 10], 'Compare numbers, not text. As text, 9 would come last.'],
      [[[-50, -5, -500], 1], [-5]],
      [
        [[0, -3, 7, 0], 4],
        [7, 0, 0, -3],
      ],
    ],
    show: 2,
    big: '() => [Array.from({ length: 100000 }, (_, i) => ((i * 7919) % 1000003) - 1000), 50000]',
    ask: [
      [
        'Do repeated amounts count once or several times?',
        'Several times. Each one is its own invoice.',
        true,
      ],
      ['Does the order of the result matter?', 'Yes, from largest to smallest.', true],
      ['Can `k` be larger than the list?', 'Yes. Return everything then.', true],
      ['Who sent the invoices?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'What’s the simplest thing that would put the largest amounts next to each other?',
      'Sorting everything is a perfectly good first answer. Then ask yourself: if `k` is tiny, how much of that work did you need?',
      'Simple way: sort a copy from largest to smallest and take the first `k`. Better for a small `k`: keep a min-heap of the `k` largest amounts so far, and throw out the smallest one when it gets too full.',
    ],
    js: `function largestInvoices(amounts, k) {
  return [...amounts].sort((a, b) => b - a).slice(0, k)
}`,
    py: `import heapq


def largest_invoices(amounts, k):
    return heapq.nlargest(k, amounts)`,
    cost: {
      time: 'O(n log n)',
      space: 'O(n)',
      why: 'The sort does all the work. With a heap of size k, as in the Python version, it’s O(n log k), which pays off when k is small.',
    },
    follow: [
      'What if the invoices don’t fit in memory?',
      'I’d read them one by one and keep a min-heap with k amounts. If a new one is larger than the smallest in the heap, it takes its place. That needs memory for k numbers only. JavaScript has no built-in heap, so I’d write a small one.',
    ],
  },
  {
    id: 'nearest-repair-crews',
    title: 'Send the nearest crews',
    pattern: 'heaps',
    level: 2,
    minutes: 20,
    fn: 'nearestCrews',
    params: [
      ['crews', 'number[][]'],
      ['site', 'number[]'],
      ['k', 'number'],
    ],
    out: 'number[]',
    prompt: [
      'A water pipe bursts at `site`, given as `[x, y]`. `crews[i]` is the position `[x, y]` of repair crew `i`.',
      'Return the indexes of the `k` crews that are nearest in a straight line, the nearest first. If two crews are equally far away, the one with the lower index comes first. If there are fewer than `k` crews, return all of them.',
    ],
    limits: [
      '0 to 70,000 crews',
      'Coordinates are whole numbers from -10,000 to 10,000',
      '`k` is at least 1',
    ],
    cases: [
      [
        [
          [
            [5, 5],
            [1, 0],
            [0, 3],
          ],
          [0, 0],
          2,
        ],
        [1, 2],
        'Crew 1 is 1 away and crew 2 is 3 away.',
      ],
      [
        [
          [
            [4, 1],
            [2, 3],
            [0, 1],
          ],
          [2, 1],
          2,
        ],
        [0, 1],
        'All three are 2 away, so the lower indexes win.',
      ],
      [[[], [3, 3], 2], []],
      [
        [
          [
            [9, 9],
            [8, 8],
          ],
          [8, 8],
          5,
        ],
        [1, 0],
      ],
      [
        [
          [
            [4, 4],
            [0, 5],
            [6, 0],
          ],
          [0, 0],
          3,
        ],
        [1, 0, 2],
        'Crew 0 is about 5.66 away. Adding 4 and 4 would give 8, which is not the straight line.',
      ],
      [
        [
          [
            [-3, -4],
            [3, 4],
            [0, -5],
            [1, 1],
          ],
          [0, 0],
          3,
        ],
        [3, 0, 1],
      ],
      [
        [
          [
            [100, 0],
            [90, 0],
            [0, 0],
          ],
          [95, 0],
          1,
        ],
        [0],
        'Measure from the site, not from [0, 0].',
      ],
      [
        [
          [
            [10000, 10000],
            [-10000, -9999],
            [-9999, -9999],
          ],
          [-10000, -10000],
          2,
        ],
        [1, 2],
      ],
      [
        [
          [
            [1, 1],
            [1, 1],
            [0, 0],
            [1, 1],
          ],
          [0, 0],
          3,
        ],
        [2, 0, 1],
        'Three crews in the same place: 0 and 1 go, 3 stays.',
      ],
    ],
    show: 2,
    big: `() => {
      let s = 9
      const next = () => ((s = (s * 48271) % 2147483647) % 20001) - 10000
      return [Array.from({ length: 70000 }, () => [next(), next()]), [12, -7], 60000]
    }`,
    ask: [
      ['What if two crews are equally far away?', 'The lower index comes first.', true],
      ['Is that a straight line or along the streets?', 'A straight line.', true],
      ['Do you want the positions or the indexes?', 'The indexes, from nearest to farthest.', true],
      ['How big is the leak?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Do you need the exact distance, or only a number that puts the crews in the right order?',
      'You can skip the square root. And you never need more than the `k` best crews you’ve seen so far. Which one of them should be the easiest to reach?',
      'Keep a heap with the worst crew on top: farthest first, and for equal distances the higher index first. Add each crew, and remove the top one when there are more than `k`. At the end, take them all out and turn the order around. JavaScript has no built-in heap, so say out loud that sorting all crews is the simpler option.',
    ],
    js:
      heap +
      `
function nearestCrews(crews, [siteX, siteY], k) {
  const farther = (a, b) => (a.distance === b.distance ? a.index > b.index : a.distance > b.distance)
  const nearest = new Heap(farther)
  crews.forEach(([x, y], index) => {
    nearest.push({ index, distance: (x - siteX) ** 2 + (y - siteY) ** 2 })
    if (nearest.size > k) nearest.pop()
  })

  const result = []
  while (nearest.size) result.push(nearest.pop().index)
  return result.reverse()
}`,
    py: `import heapq


def nearest_crews(crews, site, k):
    # Python's heap has the smallest item on top, so negative numbers put the worst crew there.
    nearest = []
    for index, (x, y) in enumerate(crews):
        distance = (x - site[0]) ** 2 + (y - site[1]) ** 2
        heapq.heappush(nearest, (-distance, -index))
        if len(nearest) > k:
            heapq.heappop(nearest)
    return [-index for _, index in sorted(nearest, reverse=True)]`,
    cost: {
      time: 'O(n log k)',
      space: 'O(k)',
      why: 'The heap never holds more than k + 1 crews, so each of the n crews costs at most log k steps.',
    },
    follow: [
      'What if the crews never move, and thousands of sites come in?',
      'I’d prepare the map once, for example with a grid of squares. For a site, I search its own square and then ring by ring outward, until no closer crew is possible.',
    ],
  },
  {
    id: 'noisiest-alerts',
    title: 'The noisiest alerts',
    pattern: 'heaps',
    level: 2,
    minutes: 18,
    fn: 'noisiest',
    params: [
      ['alerts', 'string[]'],
      ['k', 'number'],
    ],
    out: 'string[]',
    prompt: [
      'The people on call want to fix the alerts that wake them most often. `alerts` lists the name of every alert that went off this month, in order of time.',
      'Return the `k` names that appear most often, the most frequent first. If two names appear equally often, the one that comes first in the alphabet goes first.',
      'If there are fewer than `k` different names, return all of them.',
    ],
    limits: ['0 to 100,000 alerts', 'Names have 1 to 20 lowercase letters', '1 ≤ k ≤ 1,000'],
    cases: [
      [
        [['disk', 'login', 'disk', 'queue', 'login', 'disk'], 2],
        ['disk', 'login'],
        'Three times `disk`, twice `login`, once `queue`.',
      ],
      [
        [['memory', 'cpu', 'backup'], 2],
        ['backup', 'cpu'],
        'All of them went off once, so the alphabet decides.',
      ],
      [[[], 3], []],
      [[['disk', 'disk'], 5], ['disk']],
      [
        [['cpu', 'disk', 'disk', 'cpu', 'api'], 3],
        ['cpu', 'disk', 'api'],
      ],
      [[['z', 'z', 'z', 'a', 'a', 'm'], 1], ['z']],
      [
        [['b', 'c', 'a', 'c', 'b', 'd', 'd'], 3],
        ['b', 'c', 'd'],
      ],
      [
        [['db', 'd', 'dba', 'db', 'd', 'dba'], 2],
        ['d', 'db'],
        'A name comes before a longer one that starts with it.',
      ],
      [
        [['x', 'y', 'x', 'y', 'y', 'w', 'w', 'w', 'w', 'v'], 4],
        ['w', 'y', 'x', 'v'],
      ],
    ],
    show: 2,
    big: '() => { const name = (n) => "abcdefghij"[n % 10] + "abcdefghij"[Math.floor(n / 10) % 10] + "abcdefghij"[Math.floor(n / 100) % 10] + "abcdefghij"[Math.floor(n / 1000) % 10] + "abcdefghij"[Math.floor(n / 10000)]; return [Array.from({ length: 100000 }, (_, i) => name(i % 3 ? (i * 7919) % 70001 : i % 40000)), 1000] }',
    ask: [
      [
        'What if two alerts went off equally often?',
        'The one that comes first in the alphabet goes first.',
        true,
      ],
      [
        'Can there be fewer than k different alerts?',
        'Yes. Return all of them then, in the same order.',
        true,
      ],
      ['Do you want the counts too?', 'No, only the names.', true],
      ['Who is on call tonight?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'These are two tasks. What do you need to know about each name before you can compare any of them?',
      'Count first. After that, only the different names matter, and there may be far fewer of them than alerts.',
      'Count each name in a map. Sort the names by count, highest first, and by alphabet for equal counts. Take the first `k`. If `k` is small, a heap that never holds more than `k` names saves you the full sort.',
    ],
    js: `function noisiest(alerts, k) {
  const counts = new Map()
  for (const name of alerts) counts.set(name, (counts.get(name) ?? 0) + 1)
  return [...counts.keys()]
    .sort((a, b) => counts.get(b) - counts.get(a) || (a < b ? -1 : 1))
    .slice(0, k)
}`,
    py: `from collections import Counter


def noisiest(alerts, k):
    counts = Counter(alerts)
    # The minus puts high counts first, and equal counts fall back to the name.
    return sorted(counts, key=lambda name: (-counts[name], name))[:k]`,
    cost: {
      time: 'O(n + u log u)',
      space: 'O(u)',
      why: 'I count n alerts in one pass and then sort only the u different names. With a heap of size k, the second part would be O(u log k).',
    },
    follow: [
      'Can you avoid sorting completely if ties can go in any order?',
      'Yes. No count is larger than n, so I put each name into a bucket for its count and read the buckets from the top. That’s O(n) time and O(n) memory.',
    ],
  },
  {
    id: 'shortest-ticket-next',
    title: 'Shortest ticket next',
    pattern: 'heaps',
    level: 2,
    minutes: 25,
    fn: 'ticketOrder',
    params: [['tickets', 'number[][]']],
    out: 'number[]',
    prompt: [
      'One support agent works through a queue. `tickets[i]` is `[arrival, minutes]`: the minute when ticket `i` comes in, and how long it takes.',
      'Whenever the agent is free, they take the waiting ticket that takes the least time. If several take the same time, they take the one with the lowest index. If nothing is waiting, they wait for the next ticket. Once started, a ticket is finished without a break.',
      'Return the indexes of the tickets in the order in which the agent works on them.',
    ],
    limits: [
      '0 to 60,000 tickets, not sorted by arrival',
      'Arrivals are whole numbers from 0 to 1,000,000',
      'Tickets take 1 to 1,000 minutes',
    ],
    cases: [
      [
        [
          [
            [0, 5],
            [1, 3],
            [2, 1],
          ],
        ],
        [0, 2, 1],
        'Ticket 0 is alone at first. At minute 5, both others are waiting, and ticket 2 is shorter.',
      ],
      [
        [
          [
            [0, 4],
            [1, 6],
            [4, 2],
          ],
        ],
        [0, 2, 1],
        'Ticket 2 comes in at minute 4, just when the agent gets free. It counts as waiting.',
      ],
      [[[]], []],
      [[[[7, 3]]], [0]],
      [
        [
          [
            [9, 1],
            [0, 2],
          ],
        ],
        [1, 0],
        'The agent waits from minute 2 to minute 9.',
      ],
      [
        [
          [
            [0, 5],
            [3, 2],
            [1, 2],
          ],
        ],
        [0, 1, 2],
        'Tickets 1 and 2 take equally long. The lower index wins, not the earlier arrival.',
      ],
      [
        [
          [
            [10, 2],
            [20, 9],
            [20, 1],
            [0, 1],
          ],
        ],
        [3, 0, 2, 1],
      ],
      [
        [
          [
            [5, 3],
            [5, 3],
            [5, 1],
            [5, 2],
          ],
        ],
        [2, 3, 0, 1],
      ],
      [
        [
          [
            [0, 10],
            [1, 9],
            [2, 2],
            [11, 1],
            [13, 1],
          ],
        ],
        [0, 2, 3, 4, 1],
        'Ticket 1 waits a long time, because shorter tickets keep coming in.',
      ],
      [
        [
          [
            [9, 1],
            [9, 5],
            [1, 5],
            [7, 5],
            [2, 1],
            [1, 2],
            [8, 3],
          ],
        ],
        [5, 4, 2, 0, 6, 1, 3],
      ],
    ],
    show: 2,
    big: `() => {
      let s = 13
      const next = (max) => (s = (s * 48271) % 2147483647) % max
      return [Array.from({ length: 60000 }, () => [next(1000), 1 + next(1000)])]
    }`,
    ask: [
      [
        'What if a ticket comes in at the minute the agent gets free?',
        'It counts as waiting and can be chosen.',
        true,
      ],
      [
        'Who wins if two tickets take equally long?',
        'The lower index, no matter which came in first.',
        true,
      ],
      ['Can the agent stop a ticket for a shorter one?', 'No. A ticket is always finished first.', true],
      ['Are the tickets sorted by arrival?', 'No. The index doesn’t tell you when a ticket came in.', true],
      ['Is the customer friendly?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Play it through with a clock. Which tickets do you have to look at when the agent gets free?',
      'You need two orders at once: by arrival, to know who is waiting, and by duration, to pick the next one.',
      'Sort the indexes by arrival. Keep a clock and a min-heap of waiting tickets, ordered by minutes and then by index. JavaScript has no built-in heap, so write a small one. In each round: if the heap is empty, move the clock forward to the next arrival if needed. Add every ticket that has come in by now. Take the top one and move the clock by its minutes.',
    ],
    js:
      heap +
      `
function ticketOrder(tickets) {
  const minutes = (i) => tickets[i][1]
  const arrivals = tickets.map((_, i) => i).sort((a, b) => tickets[a][0] - tickets[b][0])
  const waiting = new Heap((a, b) => (minutes(a) === minutes(b) ? a < b : minutes(a) < minutes(b)))
  const order = []
  let clock = 0
  let next = 0
  while (order.length < tickets.length) {
    if (!waiting.size) clock = Math.max(clock, tickets[arrivals[next]][0])
    while (next < arrivals.length && tickets[arrivals[next]][0] <= clock) waiting.push(arrivals[next++])
    const ticket = waiting.pop()
    order.push(ticket)
    clock += minutes(ticket)
  }
  return order
}`,
    py: `import heapq


def ticket_order(tickets):
    arrivals = sorted(range(len(tickets)), key=lambda i: tickets[i][0])
    waiting = []
    order = []
    clock = 0
    upcoming = 0
    while len(order) < len(tickets):
        if not waiting:
            clock = max(clock, tickets[arrivals[upcoming]][0])
        while upcoming < len(arrivals) and tickets[arrivals[upcoming]][0] <= clock:
            i = arrivals[upcoming]
            heapq.heappush(waiting, (tickets[i][1], i))
            upcoming += 1
        minutes, ticket = heapq.heappop(waiting)
        order.append(ticket)
        clock += minutes
    return order`,
    cost: {
      time: 'O(n log n)',
      space: 'O(n)',
      why: 'I sort once, and every ticket goes into the heap once and comes out once.',
    },
    follow: [
      'A long ticket could wait forever. What would you do about that?',
      'I’d let waiting time count. For example, I could order the heap by arrival plus a multiple of the duration. That number never changes while a ticket waits, so the heap still works, and old tickets move to the front over time.',
    ],
  },
  {
    id: 'typical-response-time',
    title: 'The typical response time, live',
    pattern: 'heaps',
    level: 3,
    minutes: 30,
    fn: 'liveMedian',
    params: [['times', 'number[]']],
    out: 'number[]',
    prompt: [
      'A dashboard shows the median response time of a server and updates it after every request. `times` holds the response times in milliseconds, in the order of the requests.',
      'The median is the middle value when all times so far are sorted. If their number is even, it’s the average of the two middle values, so it can end in .5.',
      'Return the median after the first request, after the second, and so on, one number per request.',
    ],
    limits: ['0 to 100,000 requests', 'Times are whole numbers from 0 to 1,000,000'],
    cases: [
      [
        [[40, 10, 20]],
        [40, 25, 20],
        'After two requests, it’s the average of 10 and 40. After three, 20 is in the middle.',
      ],
      [[[5, 6]], [5, 5.5]],
      [[[]], []],
      [[[0]], [0]],
      [[[7, 7, 7, 7]], [7, 7, 7, 7]],
      [[[1, 2, 3, 4, 5]], [1, 1.5, 2, 2.5, 3]],
      [[[5, 4, 3, 2, 1]], [5, 4.5, 4, 3.5, 3]],
      [[[100, 9, 20, 1000]], [100, 54.5, 20, 60], 'Sorted as numbers: 9, 20, 100, 1000.'],
      [[[2, 9, 9, 1, 1, 1, 3]], [2, 5.5, 9, 5.5, 2, 1.5, 2]],
      [[[9, 2, 9, 7, 7, 1]], [9, 5.5, 9, 8, 7, 7]],
      [[[3, 8, 6, 4, 6, 6]], [3, 5.5, 6, 5, 6, 6]],
    ],
    show: 2,
    big: `() => {
      let s = 17
      const next = () => (s = (s * 48271) % 2147483647)
      return [Array.from({ length: 100000 }, () => next() % 1000001)]
    }`,
    ask: [
      [
        'What’s the median of an even number of times?',
        'The average of the two middle ones. Don’t round it.',
        true,
      ],
      ['Is it the median of all times or only the latest ones?', 'Of all times since the start.', true],
      ['Can times repeat?', 'Yes, and each one counts.', true],
      ['Which server is it?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'Sorting everything again after each request is too slow. Which one or two values do you need each time?',
      'Split the times into a lower and an upper half. You only need quick access to the largest one of the lower half and the smallest one of the upper half.',
      'Use a max-heap for the lower half and a min-heap for the upper half. JavaScript has no built-in heap, but one small class can serve both. Put each new time into the lower half, move its largest value to the upper half, and if the upper half is now larger, move its smallest value back. With an odd number, the median is on top of the lower half. Otherwise it’s the average of both tops.',
    ],
    js:
      heap +
      `
function liveMedian(times) {
  const lower = new Heap((a, b) => a > b)
  const upper = new Heap((a, b) => a < b)
  return times.map((time) => {
    lower.push(time)
    upper.push(lower.pop())
    if (upper.size > lower.size) lower.push(upper.pop())
    return lower.size > upper.size ? lower.top : (lower.top + upper.top) / 2
  })
}`,
    py: `import heapq


def live_median(times):
    lower = []  # Negative values, so that the largest one is on top.
    upper = []
    medians = []
    for time in times:
        heapq.heappush(lower, -time)
        heapq.heappush(upper, -heapq.heappop(lower))
        if len(upper) > len(lower):
            heapq.heappush(lower, -heapq.heappop(upper))
        if len(lower) > len(upper):
            medians.append(-lower[0])
        else:
            medians.append((upper[0] - lower[0]) / 2)
    return medians`,
    cost: {
      time: 'O(n log n)',
      space: 'O(n)',
      why: 'Each request causes a few pushes and pops, and the two middle values are always on top of a heap.',
    },
    follow: [
      'What if a rough median is enough, for billions of requests?',
      'I’d count requests in buckets, for example one for every range of 10 milliseconds. Then I walk through the buckets until I’ve passed half of all requests. The memory stays small, and several servers can add up their counts.',
    ],
  },
  {
    id: 'one-activity-feed',
    title: 'One feed from many teams',
    pattern: 'heaps',
    level: 3,
    minutes: 30,
    fn: 'mergeFeeds',
    params: [['feeds', 'list[]']],
    out: 'list',
    prompt: [
      'Every team in a project tool has its own activity feed: a linked list of timestamps, from oldest to newest. `feeds` holds the first node of each feed. A team without any activity has an empty list.',
      'Combine all feeds into one linked list, from oldest to newest, and return its first node. Keep timestamps that appear more than once.',
      'There can be thousands of teams, so think about how you find the next timestamp.',
    ],
    limits: [
      '0 to 12,000 feeds',
      '0 to 100,000 timestamps in total',
      'Timestamps are whole numbers from 0 to 1,000,000,000',
    ],
    cases: [
      [[[[2, 6, 9], [1, 6], [4]]], [1, 2, 4, 6, 6, 9]],
      [[[[], [3, 5], []]], [3, 5], 'Two teams haven’t done anything yet.'],
      [[[]], []],
      [[[[]]], []],
      [[[[], [], []]], []],
      [[[[8, 8, 8]]], [8, 8, 8]],
      [[[[5, 5], [5], [0, 5]]], [0, 5, 5, 5, 5]],
      [[[[100, 200], [9, 1000], [30], [10, 20, 300]]], [9, 10, 20, 30, 100, 200, 300, 1000]],
      [[[[7], [6], [5], [4], [3], [2], [1]]], [1, 2, 3, 4, 5, 6, 7]],
    ],
    show: 2,
    big: `() => {
      let s = 19
      const next = (max) => (s = (s * 48271) % 2147483647) % max
      return [
        Array.from({ length: 12000 }, () => {
          let time = next(1000000)
          return Array.from({ length: 8 }, () => (time += next(1000000)))
        }),
      ]
    }`,
    ask: [
      ['Can a feed be empty?', 'Yes, and there can also be no feeds at all.', true],
      [
        'Do I keep equal timestamps?',
        'Yes, all of them. Their order among each other doesn’t matter.',
        true,
      ],
      ['May I reuse the nodes?', 'Yes. Nobody needs the separate feeds afterward.', true],
      ['How many people are in a team?', 'That doesn’t change the task.', false],
    ],
    hints: [
      'With two feeds, you’d compare the two front nodes. What’s slow about doing that with 12,000 of them?',
      'Only the front node of each feed can be next. Keep these fronts in a structure that always knows the smallest one.',
      'Put the first node of every feed that isn’t empty into a min-heap. JavaScript has no built-in heap, so write a small one. Take out the smallest node, attach it to the result, and put its next node into the heap if there is one. Stop when the heap is empty.',
    ],
    js:
      heap +
      `
function mergeFeeds(feeds) {
  const fronts = new Heap((a, b) => a.val < b.val)
  for (const feed of feeds) if (feed) fronts.push(feed)

  const start = new ListNode()
  let end = start
  while (fronts.size) {
    end.next = fronts.pop()
    end = end.next
    if (end.next) fronts.push(end.next)
  }
  return start.next
}`,
    py: `import heapq


def merge_feeds(feeds):
    # The index decides between equal timestamps, because nodes can't be compared.
    fronts = [(feed.val, i, feed) for i, feed in enumerate(feeds) if feed]
    heapq.heapify(fronts)

    start = end = ListNode()
    while fronts:
        _, i, node = heapq.heappop(fronts)
        end.next = node
        end = node
        if node.next:
            heapq.heappush(fronts, (node.next.val, i, node.next))
    return start.next`,
    cost: {
      time: 'O(n log k)',
      space: 'O(k)',
      why: 'The heap holds one node per feed, so each of the n timestamps costs about log k steps.',
    },
    follow: [
      'Can you do it without a heap?',
      'Yes. I’d merge the feeds in pairs, then merge the results in pairs, until one is left. Each round touches all n nodes, and there are about log k rounds, so it’s just as fast.',
    ],
  },
]
