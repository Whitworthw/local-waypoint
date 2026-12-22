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
    cost: { time: 'O(n)', space: 'O(n)', why: 'One pass, and each check in the set takes about the same time.' },
    follow: [
      'What if you can’t use extra memory?',
      'Compare each badge with all earlier ones. That’s O(n²) time, so I’d only do it for short lists.',
    ],
  },
]
