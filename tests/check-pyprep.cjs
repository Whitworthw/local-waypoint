'use strict'
// The Python lessons on the app's own engine: solutions pass, starters and plausible wrong answers fail,
// and every result equals the one real Python gave. Each result is one word per check: ok, no, or the error.
// After editing a lesson, run `node tests/check-pyprep.cjs --python` with python3.15 installed. It asks
// real Python again and prints what differs from the results stored here.
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const vm = require('node:vm')
const { Worker } = require('node:worker_threads')
const { buildSync } = require('esbuild')
const { lessonById, lessons } = require('../course/catalog.js')
const { bank } = require('../course/questions.js')
const python = require('../course/python.js')

// Lesson: the starter's result, then wrong answers. Each is a name, its result, and what to replace in the solution.
const answers = {
  'py-values': [
    'no | no | no | no',
    ['Forgets to wrap', 'ok | ok | no | no', '(start - before) % (24 * 60)', 'start - before'],
    [
      'Wraps only one day',
      'ok | ok | ok | no',
      '(start - before) % (24 * 60)',
      'start - before + 1440 if start < before else start - before',
    ],
    ['Divides to a decimal', 'no | no | no | no', 'minutes // 60:02', 'minutes / 60:02'],
    ['No leading zero for minutes', 'no | no | ok | no', '% 60:02', '% 60'],
    [
      'Uses text and a number with +',
      "TypeError: unsupported operand type(s) for +: 'int' and 'str' (line 3)",
      "f'{minutes // 60:02}:{minutes % 60:02}'",
      "minutes // 60 + ':' + minutes % 60",
    ],
  ],
  'py-lists': [
    'no | no | no | no',
    ['Takes from the end, also for 0', 'ok | no | ok | ok', 'log[::-1][:n]', 'log[-n:][::-1]'],
    ['Returns what reverse() returns', 'no | no | no | no', 'log[::-1][:n]', 'log[-n:].reverse()'],
    [
      'Reverses the caller’s list',
      'ok | ok | ok | no',
      'return log[::-1][:n]',
      `log.reverse()
    return log[:n]`,
    ],
    ['Keeps the old order', 'no | ok | no | no', 'log[::-1][:n]', 'log[len(log) - n:]'],
    [
      'Counts back by position',
      'ok | ok | IndexError: list index out of range (line 2) | ok',
      'log[::-1][:n]',
      '[log[-i] for i in range(1, n + 1)]',
    ],
  ],
  'py-text': [
    'no | no | no | no | no | no',
    ['Swaps spaces only', 'ok | no | no | no | no | no', "ch if ch.isalnum() else ' '", 'ch'],
    ['Splits at every space', 'ok | no | no | no | ok | no', '.split()', ".split(' ')"],
    [
      'Drops signs without a gap',
      'ok | ok | ok | ok | no | ok',
      "ch if ch.isalnum() else ' '",
      "ch if ch.isalnum() or ch == ' ' else ''",
    ],
    ['Forgets digits', 'ok | no | ok | ok | ok | ok', 'isalnum', 'isalpha'],
    [
      'Joins the JavaScript way',
      "AttributeError: 'list' object has no attribute 'join' (line 5)",
      "'-'.join(''.join(kept).split())",
      "''.join(kept).split().join('-')",
    ],
    ['Keeps capital letters', 'no | no | no | no | no | ok', 'title.lower()', 'title'],
  ],
  'py-copies': [
    'no | no | ok | no | ok',
    [
      'Repeats one row',
      'no | no | ok | no | ok',
      "[['-'] * days for _ in range(people)]",
      "[['-'] * days] * people",
    ],
    [
      'Uses the same row in a comprehension',
      'no | no | ok | no | ok',
      "chart = [['-'] * days for _ in range(people)]",
      `row = ['-'] * days
    chart = [row for _ in range(people)]`,
    ],
    [
      'Copies the outer list only',
      'no | no | ok | no | ok',
      "chart = [['-'] * days for _ in range(people)]",
      "chart = list([['-'] * days] * people)",
    ],
    [
      'Mixes up rows and columns',
      'no | IndexError: list index out of range (line 4) | IndexError: list assignment index out of range (line 4) | no | no',
      "['-'] * days for _ in range(people)",
      "['-'] * people for _ in range(days)",
    ],
    ['Counts from 1', 'no | no | no | ok | ok', 'chart[person][day]', 'chart[person - 1][day - 1]'],
  ],
  'py-dicts': [
    "no | KeyError: 'team' (line 4) | no | ok",
    [
      'A default doesn’t replace None',
      'ok | ok | no | ok',
      "ticket.get('team') or 'unassigned'",
      "ticket.get('team', 'unassigned')",
    ],
    [
      'Reads a missing key',
      "ok | KeyError: 'team' (line 6) | ok | ok",
      "ticket.get('team') or 'unassigned'",
      "ticket['team'] or 'unassigned'",
    ],
    [
      'Reads with a dot',
      "AttributeError: 'dict' object has no attribute 'team' (line 6)",
      "ticket.get('team') or",
      'ticket.team or',
    ],
    [
      'Keeps only the last id',
      'no | ok | ok | ok',
      "teams[team].append(ticket['id'])",
      "teams[team] = [ticket['id']]",
    ],
    ['Uses a plain dictionary', "KeyError: 'billing' (line 7)", 'defaultdict(list)', '{}'],
  ],
  'py-sets': [
    'no | no | no | no | no',
    ['Forgets the first tile', 'no | ok | ok | no | no', '{(x, y)}', 'set()'],
    ['Joins the numbers as text', 'ok | no | no | ok | no', 'seen.add((x, y))', "seen.add(f'{x}{y}')"],
    [
      'Adds a list',
      "TypeError: cannot use 'list' as a set element (unhashable type: 'list') (line 9)",
      'seen.add((x, y))',
      'seen.add([x, y])',
    ],
    [
      'Starts with a dictionary',
      "AttributeError: 'dict' object has no attribute 'add' (line 9)",
      '{(x, y)}',
      '{}',
    ],
    ['Counts every step', 'ok | no | no | ok | ok', 'return len(seen)', 'return len(moves) + 1'],
  ],
  'py-loops': [
    'no | no | no | no | ok',
    ['Counts from 0', 'no | ok | no | ok | ok', 'start=1', 'start=0'],
    [
      'Ignores the longer list',
      'ok | no | no | no | ok',
      `    rows.extend(range(shorter + 1, longer + 1))
`,
      '',
    ],
    [
      'Starts one row early',
      'no | no | no | no | no',
      'range(shorter + 1, longer + 1)',
      'range(shorter, longer + 1)',
    ],
    [
      'Stops one row early',
      'ok | no | no | no | ok',
      'range(shorter + 1, longer + 1)',
      'range(shorter + 1, longer)',
    ],
    ['Appends the range', 'no | no | no | no | no', 'rows.extend', 'rows.append'],
    [
      'Only looks for added rows',
      'ok | ok | no | ok | ok',
      'sorted([len(old), len(new)])',
      'len(old), len(new)',
    ],
  ],
  'py-build': [
    'no | no | ok | no | ok',
    ['Drops free drinks', 'ok | ok | ok | no | ok', 'if cents is not None', 'if cents'],
    ['Includes exactly 500', 'ok | no | ok | ok | ok', '> 500', '>= 500'],
    [
      'Keeps the sold-out ones',
      'ok | ok | no | ok | no',
      'cents > 500 else cents',
      'cents and cents > 500 else cents',
      `        if cents is not None
`,
      '',
    ],
    [
      'Filters out the cheap ones',
      'no | no | ok | no | ok',
      'cents - 100 if cents > 500 else cents',
      'cents - 100',
      'if cents is not None',
      'if cents is not None and cents > 500',
    ],
    [
      'Compares None with a number',
      "TypeError: '>' not supported between instances of 'NoneType' and 'int' (line 3)",
      `        if cents is not None
`,
      '',
    ],
  ],
  'py-lazy': [
    "ok | ok | TypeError: object of type 'generator' has no len() (line 3) | TypeError: object of type 'generator' has no len() (line 3) | ok",
    [
      'Cuts slices',
      "ok | ok | TypeError: object of type 'generator' has no len() (line 2) | TypeError: object of type 'generator' has no len() (line 2) | ok",
      `batch = []
    for item in items:
        batch.append(item)
        if len(batch) == size:
            yield batch
            batch = []
    if batch:
        yield batch`,
      `for i in range(0, len(items), size):
        yield items[i:i + size]`,
    ],
    [
      'Reads everything first',
      'ok | ok | ok | ZeroDivisionError: division by zero (line 3) | ok',
      'for item in items',
      'for item in list(items)',
    ],
    [
      'Reuses one list',
      'no | no | no | ok | ok',
      `batch = []
    if`,
      `batch.clear()
    if`,
    ],
    [
      'Always yields the rest',
      'ok | no | ok | ok | no',
      `    if batch:
        yield batch`,
      '    yield batch',
    ],
    [
      'Drops the rest',
      'no | ok | no | ok | ok',
      `    if batch:
        yield batch
`,
      '',
    ],
    ['Yields when one too many', 'no | no | no | no | ok', '== size', '> size'],
  ],
  'py-sort': [
    'ok | no | ok | ok | ok',
    ['Turns the ties around too', 'ok | no | ok | ok | ok', '(-p[1], p[0])', '(p[1], p[0]), reverse=True'],
    ['Leaves ties in the old order', 'ok | no | ok | ok | ok', '(-p[1], p[0])', '-p[1]'],
    ['Sorts by name first', 'no | no | ok | no | ok', '(-p[1], p[0])', '(p[0], -p[1])'],
    [
      'Uses the result of sort()',
      "TypeError: 'NoneType' object is not iterable (line 3)",
      'sorted(players, key=lambda p: (-p[1], p[0]))',
      'players.sort(key=lambda p: (-p[1], p[0]))',
    ],
    [
      'Sorts the caller’s list',
      'ok | ok | ok | no | ok',
      'best = sorted(players, key=lambda p: (-p[1], p[0]))',
      `players.sort(key=lambda p: (-p[1], p[0]))
    best = players`,
    ],
    [
      'Passes a compare function',
      "TypeError: ranking.<locals>.<lambda>() missing 1 required positional argument: 'b' (line 2)",
      'lambda p: (-p[1], p[0])',
      'lambda a, b: b[1] - a[1]',
    ],
  ],
  'py-defaults': [
    'no | ok | ok | ok',
    ['Shares the default', 'no | ok | ok | ok', 'guests=None', 'guests=[]'],
    ['Ignores an empty list', 'ok | ok | no | ok', 'if guests is None:', 'if not guests:'],
    [
      'Uses or',
      'ok | ok | no | ok',
      `if guests is None:
        guests = []
    guests.append(name)`,
      `guests = guests or []
    guests.append(name)`,
    ],
    [
      'Always copies',
      'ok | ok | no | ok',
      `guests.append(name)
    return guests`,
      'return guests + [name]',
    ],
    [
      'Returns what append() returns',
      'no | no | no | no',
      `guests.append(name)
    return guests`,
      'return guests.append(name)',
    ],
  ],
  'py-counter': [
    'no | no | ok | no',
    [
      'Checks only if it’s in stock',
      'no | ok | ok | no',
      'dict(Counter(needed) - Counter(stock))',
      '{p: n for p, n in Counter(needed).items() if p not in stock}',
    ],
    [
      'Keeps zero and less',
      'ok | ok | no | ok',
      'dict(Counter(needed) - Counter(stock))',
      '{p: n - stock.count(p) for p, n in Counter(needed).items()}',
    ],
    [
      'Uses sets',
      'no | no | ok | no',
      'dict(Counter(needed) - Counter(stock))',
      '{p: 1 for p in set(needed) - set(stock)}',
    ],
    [
      'Subtracts the wrong way',
      'no | no | no | no',
      'Counter(needed) - Counter(stock)',
      'Counter(stock) - Counter(needed)',
    ],
    [
      'Empties the stock list',
      'ok | ok | ok | no',
      'return dict(Counter(needed) - Counter(stock))',
      `short = Counter()
    for part in needed:
        if part in stock:
            stock.remove(part)
        else:
            short[part] += 1
    return dict(short)`,
    ],
  ],
  'py-heap': [
    'no | no | no | ok | ok | ok',
    [
      'Takes the first, not the smallest',
      'ok | ok | no | ok | ok | ok',
      'heapq.heappop(free)',
      'free.pop(0)',
    ],
    ['Averages the work', 'no | no | ok | ok | no | ok', 'return max(free)', 'return sum(calls) // people'],
    ['Returns the first person who is free', 'no | no | ok | ok | no | ok', 'max(free)', 'free[0]'],
    ['Forgets the start time', 'no | ok | ok | no | ok | ok', 'start + minutes', 'minutes'],
    [
      'Sorts the calls first',
      'no | ok | ok | ok | ok | ok',
      'for minutes in calls',
      'for minutes in sorted(calls, reverse=True)',
    ],
    ['Starts without people', 'IndexError: index out of range (line 6)', '[0] * people', '[]'],
  ],
  'py-class': [
    "AttributeError: 'Question' object has no attribute 'yes' (line 6)",
    [
      'Adds both sides',
      'ok | ok | ok | no',
      'max(longest(question.yes), longest(question.no))',
      'longest(question.yes) + longest(question.no)',
    ],
    [
      'Follows only yes',
      'ok | ok | no | no',
      'max(longest(question.yes), longest(question.no))',
      'longest(question.yes)',
    ],
    [
      'Doesn’t handle None',
      "AttributeError: 'NoneType' object has no attribute 'yes' (line 8)",
      `    if question is None:
        return 0
`,
      '',
    ],
    [
      'Doesn’t store no',
      "AttributeError: 'Question' object has no attribute 'no' (line 9)",
      `        self.no = no
`,
      '',
    ],
    ['Forgets to count itself', 'ok | no | no | no', '1 + max', 'max'],
    [
      'Forgets self',
      "NameError: name 'yes' is not defined (line 10)",
      'longest(question.yes), longest(question.no)',
      'longest(yes), longest(no)',
    ],
  ],
  'py-records': [
    'no | no | no | no | ok',
    [
      'Leaves out the decorator',
      'TypeError: Order() takes no arguments (line 11)',
      `@dataclass
`,
      '',
    ],
    [
      'Uses a list as the default',
      "ValueError: mutable default <class 'list'> for field items is not allowed: use default_factory (line 3)",
      'field(default_factory=list)',
      '[]',
    ],
    [
      'Forgets the empty orders',
      'ok | ok | ok | no | ok',
      'order.items and not order.paid',
      'not order.paid',
    ],
    [
      'Writes a class without fields that count',
      'TypeError: Order.__init__() takes 1 positional argument but 3 were given (line 12)',
      `number: int
    items: list[str] = field(default_factory=list)
    paid: bool = False`,
      `number = 0
    items = []
    paid = False`,
    ],
    ['Checks for None', 'ok | ok | ok | no | ok', 'order.items and', 'order.items is not None and'],
    [
      'Puts a default first',
      "TypeError: non-default argument 'number' follows default argument 'note' (line 3)",
      'number: int',
      `note: str = ""
    number: int`,
    ],
  ],
  'py-cache': [
    "UnboundLocalError: cannot access local variable 'total' where it is not associated with a value (line 8)",
    [
      'Ignores the order',
      'no | ok | ok | no | no',
      'return sum(fill(left - length) for length in lengths if length <= left)',
      'return max((fill(left - length) for length in lengths if length <= left), default=0)',
    ],
    ['Counts an empty session as 0', 'no | ok | no | no | no', 'return 1', 'return 0'],
    [
      'Goes below zero',
      'RecursionError: maximum recursion depth exceeded (line 8)',
      ' if length <= left)',
      ')',
    ],
    [
      'Keeps answers between calls',
      'ok | no | ok | no | no',
      `def plans(minutes, lengths):
    @cache
    def fill(left):
        if left == 0:
            return 1
        return sum(fill(left - length) for length in lengths if length <= left)

    return fill(minutes)`,
      `seen = {0: 1}

def plans(minutes, lengths):
    if minutes not in seen:
        seen[minutes] = sum(plans(minutes - n, lengths) for n in lengths if n <= minutes)
    return seen[minutes]`,
    ],
    [
      'Caches a list as input',
      "TypeError: unhashable type: 'list' (line 8)",
      `    @cache
    def fill(left):`,
      `    @cache
    def fill(left, lengths=lengths):`,
      'fill(left - length)',
      'fill(left - length, lengths)',
    ],
    [
      'Assigns without nonlocal',
      "UnboundLocalError: cannot access local variable 'total' where it is not associated with a value (line 8)",
      `    @cache
    def fill(left):
        if left == 0:
            return 1
        return sum(fill(left - length) for length in lengths if length <= left)

    return fill(minutes)`,
      `    total = 0

    def fill(left):
        if left == 0:
            total += 1
        for length in lengths:
            if length <= left:
                fill(left - length)

    fill(minutes)
    return total`,
    ],
  ],
  'py-debug': [
    "KeyError: 'Ana' (line 9)",
    [
      'Whole numbers only',
      "ValueError: invalid literal for int() with base 10: ' 7.5' (line 3)",
      'float(hours)',
      'int(hours)',
    ],
    [
      'Skips only empty lines',
      'ok | ok | ValueError: not enough values to unpack (expected 2, got 1) (line 2) | ok | ok',
      'if not line.strip():',
      "if line == '':",
    ],
    [
      'Leaves the hours as text',
      "TypeError: unsupported operand type(s) for +: 'int' and 'str' (line 11)",
      'float(hours)',
      'hours',
    ],
    [
      'Reads a missing name',
      "KeyError: 'Ana' (line 11)",
      'totals.get(name, 0) + hours',
      'totals[name] + hours',
    ],
    ['Keeps the last hours only', 'no | no | ok | no | ok', 'totals.get(name, 0) + hours', 'hours'],
    ['Keeps the spaces', 'ok | ok | ok | no | ok', 'name.strip()', 'name'],
    ['Stops at a blank line', 'ok | ok | no | ok | ok', 'continue', 'break'],
  ],
  'py-cost': [
    '',
    [
      'Doesn’t remember today',
      'no | ok | no | no | ok',
      `            seen.add(person)
`,
      '',
    ],
    [
      'Loses the order',
      'no | ok | no | ok | ok',
      `seen = set(known)
    fresh = []
    for person in today:
        if person not in seen:
            seen.add(person)
            fresh.append(person)
    return fresh`,
      'return sorted(set(today) - set(known))',
    ],
    ['Forgets the known ones', 'no | no | ok | no | ok', 'set(known)', 'set()'],
    [
      'Adds to the caller’s list',
      'ok | ok | ok | no | ok',
      `seen = set(known)
    fresh = []
    for person in today:
        if person not in seen:
            seen.add(person)
            fresh.append(person)
    return fresh`,
      `seen = set(known)
    fresh = []
    for person in today:
        if person not in seen:
            seen.add(person)
            known.append(person)
            fresh.append(person)
    return fresh`,
    ],
  ],
  'py-interview': [
    'ok | ok | no | no | ok | ok | ok',
    ['Counts second 11 with 1', 'ok | ok | no | ok | ok | ok | ok', 'times[0] <= now', 'times[0] < now'],
    [
      'Flags exactly the limit',
      'ok | no | no | no | no | ok | ok',
      'len(times) > limit',
      'len(times) >= limit',
    ],
    ['Mixes the users', 'ok | ok | ok | ok | no | ok | ok', 'recent[user]', "recent['all']"],
    [
      'Compares text',
      "TypeError: unsupported operand type(s) for -: 'str' and 'int' (line 11)",
      'int(second)',
      'second',
    ],
    [
      'Doesn’t sort the names',
      'ok | ok | ok | ok | ok | no | ok',
      'found = set()',
      'found = []',
      '            found.add(user)',
      `            if user not in found:
                found.append(user)`,
      'sorted(found)',
      'found',
    ],
    [
      'Lists users twice',
      'ok | ok | ok | ok | ok | no | ok',
      'found = set()',
      'found = []',
      'found.add',
      'found.append',
    ],
  ],
}
// What the steps, examples and questions claim: some code, and its last line's value or the error.
const facts = [
  ["[f'{7:02}', 6 / 2, -15 % 60, -7 // 2, int(-7 / 2)]", "['07', 3.0, 45, -4, -3]"],
  [
    `days = ['Mon', 'Tue', 'Wed', 'Thu']
[days[1:3], days[-1], days[::-1], days[-0:], days.sort()]`,
    "[['Tue', 'Wed'], 'Thu', ['Thu', 'Wed', 'Tue', 'Mon'], ['Mon', 'Tue', 'Wed', 'Thu'], None]",
  ],
  [
    `line = '  Ana   Diaz '
[line.split(), line.split(' '), '-'.join(['ana', 'diaz']), ', '.join(str(n) for n in [3, 5])]`,
    "[['Ana', 'Diaz'], ['', '', 'Ana', '', '', 'Diaz', ''], 'ana-diaz', '3, 5']",
  ],
  [
    "[ord('c') - ord('a'), chr(ord('a') + 2), 'é'.isalpha(), '7'.isdigit(), ' '.isalnum()]",
    "[2, 'c', True, True, False]",
  ],
  ["' a  b '.split()", "['a', 'b']"],
  ["'-'.join([3, 5])", 'TypeError: sequence item 0: expected str instance, int found'],
  [
    `title = 'abc'
title[0] = 'x'`,
    "TypeError: 'str' object does not support item assignment (line 2)",
  ],
  [
    `grid = [[0] * 2] * 2
grid[0][0] = 5
grid`,
    '[[5, 0], [5, 0]]',
  ],
  [
    `a = [1]
b = a
b += [2]
c = a
c = c + [3]
[a, a is b, a is c]`,
    '[[1, 2], True, False]',
  ],
  [
    `ages = {}
[ages.get('Ana'), ages.get('Ana', 0)]`,
    '[None, 0]',
  ],
  [
    `ages = {}
ages['Ana']`,
    "KeyError: 'Ana'",
  ],
  [
    `from collections import defaultdict
seats = defaultdict(list)
seats['A']
dict(seats)`,
    "{'A': []}",
  ],
  ['{[1]: 2}', "TypeError: cannot use 'list' as a dict key (unhashable type: 'list')"],
  ['[type({}).__name__, type(set()).__name__]', "['dict', 'set']"],
  ["[len(list(zip([1, 2, 3], [1, 2, 3, 4, 5]))), list(enumerate(['a'], start=1))]", "[3, [(1, 'a')]]"],
  ['list(zip([1], [1, 2], strict=True))', 'ValueError: zip() argument 2 is longer than argument 1'],
  [
    `temps = {'Oslo': -3, 'Rome': 14, 'Lima': None}
[[city for city, t in temps.items() if t is not None], {city: 'cold' if t < 5 else 'mild' for city, t in temps.items() if t is not None}]`,
    "[['Oslo', 'Rome'], {'Oslo': 'cold', 'Rome': 'mild'}]",
  ],
  [
    "[bool(0), bool(''), bool([]), bool({}), bool('0'), bool([0])]",
    '[False, False, False, False, True, True]',
  ],
  [
    `def countdown(n):
    while n > 0:
        yield n
        n -= 1

left = countdown(3)
[list(countdown(3)), next(left), sum(left), sum(left), any(n > 5 for n in [2, 8, 4]), any([]), all([])]`,
    '[[3, 2, 1], 3, 3, 0, True, False, True]',
  ],
  ['len(n for n in [1])', "TypeError: object of type 'generator' has no len()"],
  [
    `trips = [('Rome', 3), ('Oslo', 5), ('Bern', 3)]
[sorted(trips, key=lambda t: t[1]), sorted(trips, key=lambda t: (t[1], t[0]))]`,
    "[[('Rome', 3), ('Bern', 3), ('Oslo', 5)], [('Bern', 3), ('Rome', 3), ('Oslo', 5)]]",
  ],
  [
    `def tag(name, tags=[]):
    tags.append(name)
    return tags

tag('a')
[list(tag('b')), [job() for job in [lambda: n for n in range(3)]]]`,
    "[['a', 'b'], [2, 2, 2]]",
  ],
  [
    `from collections import Counter
votes = Counter(['tea', 'juice', 'tea'])
[votes['tea'], votes['milk'], votes.most_common(1), Counter('noon') == Counter('onno'), 'milk' in votes]`,
    "[2, 0, [('tea', 2)], True, False]",
  ],
  [
    `import bisect
import heapq
queue = []
heapq.heappush(queue, (2, 'reply to Bo'))
heapq.heappush(queue, (1, 'fix login'))
[heapq.heappop(queue), bisect.bisect_left([10, 20, 30], 20), bisect.bisect_right([10, 20, 20, 30], 20), bisect.bisect_left([10, 20, 20, 30], 20)]`,
    "[(1, 'fix login'), 1, 3, 1]",
  ],
  [
    `import heapq
heap = []
heapq.heappush_max(heap, 2)
heapq.heappush_max(heap, 9)
heapq.heappop_max(heap)`,
    '9',
  ],
  [
    `def down(n):
    return 0 if n == 0 else down(n - 1)

[down(900)]`,
    '[0]',
  ],
  [
    `def down(n):
    return 0 if n == 0 else down(n - 1)

deep = False
try:
    down(100000)
except RecursionError:
    deep = True

deep`,
    'True',
  ],
  [
    `from dataclasses import dataclass

@dataclass(frozen=True)
class Seat:
    row: int
    letter: str = 'A'

[Seat(4), Seat(4) == Seat(4, 'A'), len({Seat(4), Seat(4)}), Seat('four').row]`,
    "[Seat(row=4, letter='A'), True, 1, 'four']",
  ],
  [
    `from dataclasses import dataclass, field

@dataclass
class Box:
    items: list = field(default=[])`,
    "ValueError: mutable default <class 'list'> for field items is not allowed: use default_factory (line 3)",
  ],
  [
    `from dataclasses import dataclass

@dataclass
class Box:
    n: int

{Box(1)}`,
    "TypeError: cannot use 'Box' as a set element (unhashable type: 'Box')",
  ],
  [
    `from functools import cache

def paths(rows, cols):
    @cache
    def walk(r, c):
        if r == rows - 1 or c == cols - 1:
            return 1
        return walk(r + 1, c) + walk(r, c + 1)

    return walk(0, 0)

[paths(3, 3), paths(16, 16)]`,
    '[6, 155117520]',
  ],
  [
    `from functools import cache

@cache
def size(items):
    return len(items)

size([1])`,
    "TypeError: unhashable type: 'list'",
  ],
  [
    `def run():
    total = 0
    def add():
        total += 1
    add()
    return total

run()`,
    "UnboundLocalError: cannot access local variable 'total' where it is not associated with a value (line 4)",
  ],
  [
    `count = 1
count + '2'`,
    "TypeError: unsupported operand type(s) for +: 'int' and 'str'",
  ],
  [
    `from collections import deque
line = deque(['Ana', 'Bo'])
line.append('Cy')
[line.popleft(), list(line), ', '.join(['a', 'b', 'c'])]`,
    "['Ana', ['Bo', 'Cy'], 'a, b, c']",
  ],
]
// Right, but slow on purpose. The app stops them after two seconds.
const slow = {
  'py-cost': lessonById['py-cost'].starter,
  'py-cache': lessonById['py-cache'].starter.replace(
    '        if left',
    '        nonlocal total\n        if left',
  ),
}

const unit = lessons.filter((l) => l.unit === 'pyprep')
const jobs = []
const answer = (id, name, code, want) =>
  jobs.push({ id, name, code, want, checks: lessonById[id].tests.map((t) => t[1]) })
for (const l of unit) {
  const [starter, ...wrong] = answers[l.id]
  assert.ok(wrong.length >= 3, l.id + ' needs three wrong answers')
  answer(l.id, 'solution', l.solution, l.tests.map(() => 'ok').join(' | '))
  if (!slow[l.id]?.includes(l.starter)) answer(l.id, 'starter', l.starter, starter)
  for (const [name, want, ...edits] of wrong) {
    let code = l.solution
    for (let i = 0; i < edits.length; i += 2) {
      assert.ok(code.includes(edits[i]), l.id + ' solution changed: ' + name)
      code = code.replaceAll(edits[i], () => edits[i + 1])
    }
    answer(l.id, name, code, want)
  }
}
for (const [code, want] of facts) {
  const lines = code.split('\n')
  // The last line is a value, unless it belongs to a block or sets something.
  const value = /^(\s|\w+\[?\d?\]? = )/.test(lines.at(-1)) ? null : lines.pop()
  jobs.push({ id: 'fact', name: code, code: lines.join('\n'), value, want })
}

const all = (run) => run.map((v) => (v === true ? 'ok' : v === false ? 'no' : v)).join(' | ')
function app({ code, checks, value }) {
  let session
  const attempt = (f) => {
    try {
      return f()
    } catch (e) {
      return python.describe(e)
    }
  }
  const failed = attempt(() => void (session = python.start(code, { print() {} })))
  if (failed) return failed
  if (checks) return all(checks.map((c) => attempt(() => session.truthy(session.eval(c)))))
  return value === null ? 'None' : attempt(() => session.repr(session.eval(value)))
}

if (process.argv.includes('--python')) {
  const reference = `import json, sys, traceback
def describe(e):
    if isinstance(e, SyntaxError): return f'{type(e).__name__}: {e.msg} (line {e.lineno})'
    lines = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == 'lesson']
    return f'{type(e).__name__}: {e}' + (f' (line {lines[-1]})' if lines else '')
def attempt(f):
    try: return f()
    except Exception as e: return describe(e)
def run(job):
    names = {'__name__': '__main__'}
    failed = attempt(lambda: exec(compile(job['code'], 'lesson', 'exec'), names))
    if failed: return failed
    if 'checks' in job: return [attempt(lambda: bool(eval(c, names))) for c in job['checks']]
    return 'None' if job['value'] is None else attempt(lambda: repr(eval(job['value'], names)))
sys.stdout = None
found = [run(job) for job in json.load(sys.stdin)]
sys.stdout = sys.__stdout__
print(json.dumps(found))`
  const { status, stdout, stderr, error } = spawnSync('python3.15', ['-I', '-c', reference], {
    input: JSON.stringify(jobs),
    encoding: 'utf8',
  })
  assert.equal(status, 0, stderr || String(error))
  JSON.parse(stdout).forEach((found, i) => {
    const real = Array.isArray(found) ? all(found) : found
    if (real === jobs[i].want) return
    console.log(jobs[i].id + ': ' + jobs[i].name + '\n  stored ' + jobs[i].want + '\n  Python ' + real)
    process.exitCode = 1
  })
}

let wrong = 0
for (const job of jobs) {
  const got = app(job)
  assert.equal(got, job.want, job.id + ': ' + job.name)
  if (!job.checks) continue
  const passed = got.split(' | ').every((r) => r === 'ok')
  assert.equal(passed, job.name === 'solution', job.id + ' accepts: ' + job.name)
  if (job.name !== 'solution') wrong++
}

// The same lessons in the script the page gives its worker, with the engine bundled as in scripts/build.cjs.
globalThis.PY_ENGINE = buildSync({
  entryPoints: [require.resolve('../course/python.js')],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
  format: 'iife',
  globalName: 'WaypointPython',
}).outputFiles[0].text
const { pythonBody, pythonExprs } = require('../course/runner.js')
const { make } = require('../course/python.js')
for (const l of unit) {
  let data
  const self = { postMessage: (d) => (data = d) }
  vm.runInNewContext(
    pythonBody(make(l.solution, pythonExprs(l.tests)), l.tests),
    { self },
    { timeout: 5000 },
  )
  assert.equal(data.error, undefined, l.id + ' in the page')
  assert.ok(data.output && data.checks.length === l.tests.length, l.id + ' in the page')
  assert.ok(
    data.checks.every((c) => c.ok),
    l.id + ' in the page',
  )
}

const questions = bank.pyprep
assert.equal(questions.length, 24)
for (const l of unit)
  assert.ok(
    questions.some(([id]) => id === l.id),
    l.id + ' needs a question',
  )
for (const [id, ask, , options, why] of questions) {
  assert.equal(lessonById[id]?.unit, 'pyprep', ask)
  assert.equal(options.length, 3, ask)
  assert.equal(new Set(options).size, 3, ask)
  assert.ok(why.trim(), ask)
}

// The last check of a slow answer must still be running when the app would stop it.
const stopped = (id) =>
  new Promise((resolve, reject) => {
    const worker = new Worker(
      `const { parentPort, workerData: [file, code, check] } = require('node:worker_threads')
       const python = require(file)
       const session = python.start(code, { print() {} })
       parentPort.postMessage('ready')
       parentPort.postMessage(session.truthy(session.eval(check)))`,
      {
        eval: true,
        workerData: [require.resolve('../course/python.js'), slow[id], lessonById[id].tests.at(-1)[1]],
      },
    )
    let timer
    worker.on('error', reject)
    worker.on('message', (m) => {
      if (m === 'ready') timer = setTimeout(() => worker.terminate().then(resolve), 2000)
      else {
        clearTimeout(timer)
        reject(Error(id + ' lets a slow answer finish: ' + m))
      }
    })
  })
;(async () => {
  for (const id of Object.keys(slow)) await stopped(id)
  console.log(
    `PASS ${unit.length} Python lessons, ${wrong} wrong answers, ${Object.keys(slow).length} slow ones, ` +
      `${facts.length} facts and ${questions.length} questions`,
  )
})().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
