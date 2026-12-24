// The code and the checks are Python. course/python.js runs them in the browser.
const py = (l) => ({ mode: 'js', py: true, ...l })
const docs = 'https://docs.python.org/3/'

export default [
  {
    id: 'pyprep',
    since: '3.3.0',
    title: 'Python for interviews',
    summary: 'Use the JavaScript you know to code interviews in Python, without the usual surprises.',
    milestone: 'Solve a full interview problem in Python and explain what it costs.',
    lessons: [
      py({
        id: 'py-values',
        title: 'Write your first Python function',
        minutes: 6,
        why: 'Most of Python reads like JavaScript without braces. A few operators look the same and give other results, and those cost people points.',
        steps: [
          '`def` starts a function. A colon and four spaces of indentation replace the braces. You don’t need `let` or `const`.',
          '`/` always gives a decimal number: `6 / 2` is `3.0`. `//` divides and rounds down to a whole number.',
          '`%` takes the sign of the right side. `-15 % 60` is `45` in Python and `-15` in JavaScript, so wrapping around a clock just works.',
          'An f-string is Python’s template literal: `f"{hours} h"`. Add `:02` to fill up to two digits. `print()` replaces `console.log()`.',
        ],
        example: `def split_bill(cents, people):
    each = cents // people
    left = cents % people
    return f'{each} each, {left} left over'

print(split_bill(1000, 3))
# 333 each, 1 left over

print(f'{7:02}')
# 07`,
        task: 'Write remind_at(start, before). start is a time in minutes after midnight, and before is how many minutes earlier the reminder goes out. Return the time as text such as "09:05". A reminder can fall on an earlier day.',
        starter: `def remind_at(start, before):
    minutes = start - before
    return f'{minutes / 60}:{minutes % 60}'

result = [remind_at(560, 15), remind_at(10, 30)]`,
        solution: `def remind_at(start, before):
    minutes = (start - before) % (24 * 60)
    return f'{minutes // 60:02}:{minutes % 60:02}'

result = [remind_at(560, 15), remind_at(10, 30)]`,
        tests: [
          ['Fills up to two digits', 'remind_at(560, 15) == "09:05"'],
          ['Midnight is 00:00', 'remind_at(30, 30) == "00:00"'],
          ['Goes back to the evening before', 'remind_at(10, 30) == "23:40"'],
          ['Handles two days earlier', 'remind_at(600, 2880) == "10:00"'],
        ],
        hint: 'Wrap first: `(start - before) % (24 * 60)`. Then use `//` for hours and `%` for minutes.',
        takeaway: 'Use // for whole numbers, and let % wrap negative values for you.',
        docs: docs + 'tutorial/introduction.html',
      }),
      py({
        id: 'py-lists',
        title: 'Cut lists with slices',
        minutes: 6,
        why: 'Slices replace `slice`, `at`, `toReversed` and most copying. They also have one edge that returns everything when you asked for nothing.',
        steps: [
          '`items[a:b]` copies from `a` up to, but not including, `b`. Leave a side out to go to the end: `items[2:]`.',
          'Negative numbers count from the end: `items[-1]` is the last item. A third number is the step, so `items[::-1]` is a reversed copy.',
          '`other = items` gives the same list a second name. `items[:]` makes a copy, but lists inside it are still shared.',
          '`items.reverse()` and `items.sort()` change the list and return `None`. Don’t assign their result.',
        ],
        example: `days = ['Mon', 'Tue', 'Wed', 'Thu']

days[1:3]   # ['Tue', 'Wed']
days[-1]    # 'Thu'

days[::-1]
# ['Thu', 'Wed', 'Tue', 'Mon']

days[-0:]
# all four, because -0 is 0`,
        task: 'Write recent(log, n). log lists events from oldest to newest. Return the last n events, newest first. Leave log as it was.',
        starter: `def recent(log, n):
    return log[-n:].reverse()

result = recent(['login', 'edit', 'save'], 2)`,
        solution: `def recent(log, n):
    return log[::-1][:n]

result = recent(['login', 'edit', 'save'], 2)`,
        tests: [
          ['Newest first', 'recent(["login", "edit", "save"], 2) == ["save", "edit"]'],
          ['Zero events is an empty list', 'recent(["login", "edit"], 0) == []'],
          ['Asking for too many returns them all', 'recent(["login", "edit"], 9) == ["edit", "login"]'],
          [
            'Leaves the log as it was',
            '(lambda log: recent(log, 2) == [3, 2] and log == [1, 2, 3])([1, 2, 3])',
          ],
        ],
        hint: 'Reverse a copy first. Then taking the first `n` items also works for 0.',
        takeaway: 'A slice is a new list. Watch out for [-n:] when n can be 0.',
        docs: docs + 'tutorial/introduction.html#lists',
      }),
      py({
        id: 'py-dicts',
        title: 'Look things up in a dictionary',
        minutes: 7,
        why: 'A dictionary does the job of `Map`, and it’s the tool you’ll reach for most in interviews. It reacts differently when a key is missing.',
        steps: [
          'Read with `ages["Ana"]`. A missing key raises `KeyError`, where JavaScript would give you `undefined`.',
          '`ages.get("Ana")` returns `None` for a missing key. `ages.get("Ana", 0)` lets you choose the fallback.',
          'Dots don’t read keys. Write `ticket["team"]`, never `ticket.team`. Loop over pairs with `ages.items()`.',
          '`defaultdict(list)` makes a fresh list the first time you touch a key. Even reading a missing key adds it.',
        ],
        example: `from collections import defaultdict

seats = defaultdict(list)
seats['A'].append('Ana')
seats['B'].append('Bo')
seats['A'].append('Cy')

print(dict(seats))
# {'A': ['Ana', 'Cy'], 'B': ['Bo']}`,
        task: 'Write by_team(tickets). Each ticket is a dictionary with an id and usually a team. Return a dictionary from each team to its list of ids, in order. If the team is missing or None, use "unassigned".',
        starter: `def by_team(tickets):
    teams = {}
    for ticket in tickets:
        teams[ticket['team']] = [ticket['id']]
    return teams

result = by_team([
    {'id': 1, 'team': 'billing'},
    {'id': 2, 'team': 'login'},
    {'id': 3, 'team': 'billing'},
])`,
        solution: `from collections import defaultdict

def by_team(tickets):
    teams = defaultdict(list)
    for ticket in tickets:
        team = ticket.get('team') or 'unassigned'
        teams[team].append(ticket['id'])
    return dict(teams)

result = by_team([
    {'id': 1, 'team': 'billing'},
    {'id': 2, 'team': 'login'},
    {'id': 3, 'team': 'billing'},
])`,
        tests: [
          [
            'Groups the ids in order',
            'by_team([{"id": 1, "team": "a"}, {"id": 2, "team": "b"}, {"id": 3, "team": "a"}]) == {"a": [1, 3], "b": [2]}',
          ],
          ['A missing team is unassigned', 'by_team([{"id": 4}]) == {"unassigned": [4]}'],
          ['A team of None is unassigned', 'by_team([{"id": 5, "team": None}]) == {"unassigned": [5]}'],
          ['No tickets gives an empty dictionary', 'by_team([]) == {}'],
        ],
        hint: '`ticket.get("team", "unassigned")` still returns `None` if the key exists with that value. Add `or "unassigned"` after `.get("team")`.',
        takeaway: 'Use [] when the key must exist, .get() when it may not, and defaultdict to group.',
        docs: docs + 'tutorial/datastructures.html#dictionaries',
      }),
      py({
        id: 'py-sets',
        title: 'Remember what you’ve seen',
        minutes: 6,
        why: 'In JavaScript, a pair such as `[2, 3]` makes a poor key for a `Set`, because each array is a new object. Python has a type made for this.',
        steps: [
          'A set keeps each value once. Use `seen.add(x)` and `x in seen`.',
          'Start empty with `set()`. Empty braces, `{}`, make a dictionary.',
          'A tuple is a fixed group of values: `(2, 3)`. Two tuples with the same values are equal, so they work in sets and as dictionary keys.',
          'A list can change, so Python refuses it as a key: `TypeError: unhashable type`.',
        ],
        example: `seen = set()
seen.add((2, 3))
seen.add((2, 3))

print(len(seen))         # 1
print((2, 3) in seen)    # True

x, y = (2, 3)
# unpacks, like destructuring`,
        task: 'A cleaning robot starts on tile (0, 0). Write tiles_cleaned(moves), where moves is text made of N, E, S and W. Return how many different tiles it touches, including the first one.',
        starter: `def tiles_cleaned(moves):
    x, y = 0, 0
    seen = {}
    for move in moves:
        if move == 'N':
            y += 1
    return len(seen)

result = tiles_cleaned('NNESWW')`,
        solution: `def tiles_cleaned(moves):
    steps = {'N': (0, 1), 'E': (1, 0), 'S': (0, -1), 'W': (-1, 0)}
    x, y = 0, 0
    seen = {(x, y)}
    for move in moves:
        dx, dy = steps[move]
        x += dx
        y += dy
        seen.add((x, y))
    return len(seen)

result = tiles_cleaned('NNESWW')`,
        tests: [
          ['Counts each new tile', 'tiles_cleaned("NNE") == 4'],
          ['Going back adds nothing', 'tiles_cleaned("NSNS") == 2'],
          ['A round trip ends on a known tile', 'tiles_cleaned("NESW") == 4'],
          ['Without moves, the first tile counts', 'tiles_cleaned("") == 1'],
          ['Tells (1, 11) and (11, 1) apart', 'tiles_cleaned("E" + "N" * 11 + "E" * 10 + "S" * 10) == 33'],
        ],
        hint: 'Start with `seen = {(0, 0)}`. After each move, add the tuple `(x, y)`.',
        takeaway: 'Use set() for “have I seen this?” and tuples for pairs.',
        docs: docs + 'tutorial/datastructures.html#sets',
      }),
      py({
        id: 'py-loops',
        title: 'Loop with enumerate and zip',
        minutes: 6,
        why: 'Interviewers notice `for i in range(len(items))`. Python has a clearer way when you need the position, or two lists side by side.',
        steps: [
          '`for item in items` gives you the values, like `for…of`. `range(3)` gives 0, 1 and 2.',
          '`enumerate(items)` gives the position and the value. `enumerate(items, start=1)` counts from 1.',
          '`zip(a, b)` walks through two lists together. It stops at the end of the shorter one, without a warning.',
        ],
        example: `names = ['Ana', 'Bo']
scores = [8, 6, 9]

for i, name in enumerate(names):
    print(i, name)
# 0 Ana, then 1 Bo

for name, n in zip(names, scores):
    print(name, n)
# Ana 8, then Bo 6. No 9.`,
        task: 'Write changed_rows(old, new) for two versions of a price list. Return the row numbers that differ, counted from 1. If one list is longer, its extra rows count as changed.',
        starter: `def changed_rows(old, new):
    rows = []
    for i, (a, b) in enumerate(zip(old, new)):
        if a != b:
            rows.append(i)
    return rows

result = changed_rows([5, 8, 3], [5, 9, 3, 4])`,
        solution: `def changed_rows(old, new):
    rows = []
    for row, (a, b) in enumerate(zip(old, new), start=1):
        if a != b:
            rows.append(row)
    shorter, longer = sorted([len(old), len(new)])
    rows.extend(range(shorter + 1, longer + 1))
    return rows

result = changed_rows([5, 8, 3], [5, 9, 3, 4])`,
        tests: [
          ['Counts rows from 1', 'changed_rows([5, 8, 3], [5, 9, 2]) == [2, 3]'],
          ['Rows added at the end count', 'changed_rows([5], [5, 6, 7]) == [2, 3]'],
          ['Rows removed at the end count', 'changed_rows([5, 6, 7], [4]) == [1, 2, 3]'],
          ['A new row with None still counts', 'changed_rows([5], [5, None]) == [2]'],
          [
            'Equal lists have no changes',
            'changed_rows([1, 2], [1, 2]) == [] and changed_rows([], []) == []',
          ],
        ],
        hint: 'After the loop, add every row number between the shorter length and the longer one. `rows.extend(range(…))` adds many at once.',
        takeaway: 'enumerate for positions, zip for pairs, and check whether the lengths can differ.',
        docs: docs + 'tutorial/datastructures.html#looping-techniques',
      }),
      py({
        id: 'py-build',
        title: 'Build lists and dictionaries in one line',
        minutes: 7,
        why: 'A comprehension does the work of `map` and `filter` together. You’ll see it in almost every Python solution, so learn to read it both ways.',
        steps: [
          'Say it as a sentence: `[p * 2 for p in prices if p > 10]`. Double p, for each p in prices, if p is above 10.',
          'An `if` at the end filters. A choice between two values goes at the front and needs `else`: `a if test else b`.',
          'Braces with a colon build a dictionary: `{name: len(name) for name in names}`.',
          'As in JavaScript, 0 and empty text count as false. In Python, empty lists and dictionaries do too. Write `is not None` when 0 is a real value.',
        ],
        example: `temps = {'Oslo': -3, 'Rome': 14, 'Lima': None}

[city for city, t in temps.items() if t is not None]
# ['Oslo', 'Rome']

{city: 'cold' if t < 5 else 'mild'
 for city, t in temps.items() if t is not None}
# {'Oslo': 'cold', 'Rome': 'mild'}`,
        task: 'Write sale(prices). prices maps each drink to its price in cents, or to None when it’s sold out. Return a new dictionary without the sold-out drinks. Drinks above 500 cents get 100 cents off.',
        starter: `def sale(prices):
    return {name: cents - 100 for name, cents in prices.items() if cents}

result = sale({'latte': 550, 'tea': 300, 'cocoa': None, 'water': 0})`,
        solution: `def sale(prices):
    return {
        name: cents - 100 if cents > 500 else cents
        for name, cents in prices.items()
        if cents is not None
    }

result = sale({'latte': 550, 'tea': 300, 'cocoa': None, 'water': 0})`,
        tests: [
          [
            'Lowers only the expensive ones',
            'sale({"latte": 550, "tea": 300}) == {"latte": 450, "tea": 300}',
          ],
          ['Exactly 500 stays 500', 'sale({"mocha": 500}) == {"mocha": 500}'],
          ['Leaves out what’s sold out', 'sale({"cocoa": None}) == {}'],
          ['Free water stays on the list', 'sale({"water": 0}) == {"water": 0}'],
          [
            'Leaves the original as it was',
            '(lambda p: sale(p) == {"a": 800} and p == {"a": 900, "b": None})({"a": 900, "b": None})',
          ],
        ],
        hint: 'You need both kinds of `if`: a choice with `else` before `for`, and a filter with `is not None` at the end.',
        takeaway: 'Choose at the front, filter at the end, and test for None by name.',
        docs: docs + 'tutorial/datastructures.html#list-comprehensions',
      }),
      py({
        id: 'py-sort',
        title: 'Sort by more than one thing',
        minutes: 6,
        why: '“Highest score first, ties by name” is part of many interview questions. In Python you describe the sort value, and there’s no compare function to get wrong.',
        steps: [
          '`sorted(items)` returns a new list. Numbers sort as numbers, so 10 comes after 9.',
          '`key` is a function that returns what to sort by: `sorted(words, key=len)`.',
          'Return a tuple to break ties. Python compares the first values, then the second ones.',
          '`reverse=True` turns everything around, the ties too. Put a minus in front of a number to flip only that part.',
        ],
        example: `trips = [('Rome', 3), ('Oslo', 5), ('Bern', 3)]

sorted(trips, key=lambda t: t[1])
# Rome 3, Bern 3, Oslo 5: ties keep their old order

sorted(trips, key=lambda t: (t[1], t[0]))
# Bern 3, Rome 3, Oslo 5`,
        task: 'Write ranking(players). Each player is a tuple of name and points. Return only the names, most points first. Players with equal points go in alphabetical order.',
        starter: `def ranking(players):
    best = sorted(players, key=lambda p: p[1], reverse=True)
    return [name for name, points in best]

result = ranking([('Mia', 40), ('Leo', 90), ('Ada', 40)])`,
        solution: `def ranking(players):
    best = sorted(players, key=lambda p: (-p[1], p[0]))
    return [name for name, points in best]

result = ranking([('Mia', 40), ('Leo', 90), ('Ada', 40)])`,
        tests: [
          [
            'Most points first',
            'ranking([("Mia", 9), ("Leo", 100), ("Ada", 10)]) == ["Leo", "Ada", "Mia"]',
          ],
          [
            'Ties are alphabetical',
            'ranking([("Mia", 40), ("Leo", 90), ("Ada", 40)]) == ["Leo", "Ada", "Mia"]',
          ],
          ['Handles points below zero', 'ranking([("Bo", -5), ("Al", 0)]) == ["Al", "Bo"]'],
          [
            'Leaves the input as it was',
            '(lambda p: ranking(p) == ["B", "A"] and p == [("A", 1), ("B", 2)])([("A", 1), ("B", 2)])',
          ],
          ['No players is an empty list', 'ranking([]) == []'],
        ],
        hint: 'Drop `reverse=True`. Use a key with two parts: `(-p[1], p[0])`.',
        takeaway: 'Return a tuple from key, and negate the numbers that should go from high to low.',
        docs: docs + 'howto/sorting.html',
      }),
      py({
        id: 'py-defaults',
        title: 'Avoid the shared default',
        minutes: 6,
        why: 'JavaScript makes a fresh default for every call. Python makes it once, when it reads `def`. It’s one of the best-known Python interview questions.',
        steps: [
          'With `def add(item, items=[])`, every call without a list shares the same one. Yesterday’s items are still in it.',
          'Use `None` as the default and make the list inside the function.',
          'Test with `is None`. An empty list counts as false, so `items or []` would ignore a list that the caller passed in.',
          'Functions made in a loop have a similar surprise. They look up the loop variable when they run, so all of them see its last value.',
        ],
        example: `def tag(name, tags=[]):
    tags.append(name)
    return tags

tag('new')    # ['new']
tag('sale')   # ['new', 'sale']

jobs = [lambda: n for n in range(3)]
[job() for job in jobs]
# [2, 2, 2]`,
        task: 'Repair add_guest(name, guests). Without a list, it starts a new one. With a list, it adds the name to that same list, even if the list is empty. It always returns the list.',
        starter: `def add_guest(name, guests=[]):
    guests.append(name)
    return guests

dinner = add_guest('Ana')
lunch = add_guest('Bo')
result = [dinner, lunch]`,
        solution: `def add_guest(name, guests=None):
    if guests is None:
        guests = []
    guests.append(name)
    return guests

dinner = add_guest('Ana')
lunch = add_guest('Bo')
result = [dinner, lunch]`,
        tests: [
          ['Each new list starts empty', 'add_guest("Cy") == ["Cy"] and add_guest("Di") == ["Di"]'],
          ['Adds to the list you pass in', 'add_guest("Cy", ["Ana"]) == ["Ana", "Cy"]'],
          ['Uses your empty list, not a new one', '(lambda mine: add_guest("Cy", mine) is mine)([])'],
          ['Works with a named argument', 'add_guest(name="Cy", guests=["Bo"]) == ["Bo", "Cy"]'],
        ],
        hint: 'Set the default to `None`. Then start the function with `if guests is None:`.',
        takeaway: 'Never use a list or dictionary as a default. Use None and create it inside.',
        docs: docs + 'tutorial/controlflow.html#default-argument-values',
      }),
      py({
        id: 'py-counter',
        title: 'Count with Counter',
        minutes: 6,
        why: 'Letters, votes, stock, words: many problems start with “how many of each”. `Counter` does that in one line and leaves you time for the hard part.',
        steps: [
          '`Counter("noon")` counts each item in text or a list. It’s a dictionary with extras.',
          'A missing key counts as 0 and doesn’t raise an error.',
          '`counts.most_common(2)` gives the two largest as pairs of item and count.',
          'You can subtract: `Counter(a) - Counter(b)`. Results of zero or less are dropped.',
        ],
        example: `from collections import Counter

votes = Counter(['tea', 'juice', 'tea'])

votes['tea']    # 2
votes['milk']   # 0

votes.most_common(1)
# [('tea', 2)]

Counter('noon') == Counter('onno')
# True`,
        task: 'Write to_buy(needed, stock). Both are lists of part names, and a name can appear several times. Return a dictionary with the parts you’re short of and how many of each.',
        starter: `def to_buy(needed, stock):
    return {part: 1 for part in needed if part not in stock}

result = to_buy(['bolt', 'bolt', 'nut', 'hinge'], ['bolt', 'nut', 'nut'])`,
        solution: `from collections import Counter

def to_buy(needed, stock):
    return dict(Counter(needed) - Counter(stock))

result = to_buy(['bolt', 'bolt', 'nut', 'hinge'], ['bolt', 'nut', 'nut'])`,
        tests: [
          ['Counts each part', 'to_buy(["bolt", "bolt", "nut"], ["bolt"]) == {"bolt": 1, "nut": 1}'],
          ['Nothing in stock means you buy it all', 'to_buy(["nut", "nut", "nut"], []) == {"nut": 3}'],
          ['Leaves out what you have enough of', 'to_buy(["nut"], ["nut", "nut", "bolt"]) == {}'],
          [
            'Leaves both lists as they were',
            '(lambda n, s: to_buy(n, s) == {"a": 1} and n == ["a", "a"] and s == ["a"])(["a", "a"], ["a"])',
          ],
        ],
        hint: 'Make a Counter from each list and subtract the stock from the need.',
        takeaway: 'Reach for Counter whenever a problem asks how many of each.',
        docs: docs + 'library/collections.html#counter-objects',
      }),
      py({
        id: 'py-heap',
        title: 'Take the smallest with heapq',
        minutes: 8,
        why: 'In JavaScript you’d have to write a heap yourself. In Python it’s an import, and that’s a real advantage in a 40-minute interview.',
        steps: [
          '`heapq` works on a normal list. `heapq.heappush(heap, x)` adds, and `heapq.heappop(heap)` removes and returns the smallest.',
          'Each of those takes about log n steps. Reading `heap[0]`, the smallest, takes one.',
          'For the largest first, push negative numbers and flip the sign when you pop. To carry data along, push a tuple such as `(priority, name)`.',
          'If a list is already sorted, `bisect.bisect_left(items, x)` finds the position for x with a binary search.',
        ],
        example: `import bisect
import heapq

queue = []
heapq.heappush(queue, (2, 'reply to Bo'))
heapq.heappush(queue, (1, 'fix login'))
heapq.heappop(queue)
# (1, 'fix login')

bisect.bisect_left([10, 20, 30], 20)
# 1`,
        task: 'A help desk takes calls in order. Each call goes to the person who is free first. Write all_done(calls, people), where calls lists the minutes per call. Return the minute when the last call ends, or 0 without calls.',
        starter: `import heapq

def all_done(calls, people):
    free = [0] * people
    for i, minutes in enumerate(calls):
        free[i % people] += minutes
    return max(free)

result = all_done([5, 3, 2, 4], 2)`,
        solution: `import heapq

def all_done(calls, people):
    free = [0] * people
    for minutes in calls:
        start = heapq.heappop(free)
        heapq.heappush(free, start + minutes)
    return max(free)

result = all_done([5, 3, 2, 4], 2)`,
        tests: [
          ['Gives each call to whoever is free first', 'all_done([5, 3, 2, 4], 2) == 9'],
          ['Short calls don’t wait for a long one', 'all_done([10, 1, 1, 1, 1], 2) == 10'],
          ['Finds the free person among three', 'all_done([2, 1, 2, 1], 3) == 2'],
          ['One person takes every call', 'all_done([5, 3, 2], 1) == 10'],
          ['More people than calls', 'all_done([5, 3], 4) == 5'],
          ['No calls is 0', 'all_done([], 3) == 0'],
        ],
        hint: '`free` holds the minute when each person is free. Pop the smallest, add the call and push the new time.',
        takeaway: 'When you always need the smallest of a changing group, use heapq.',
        docs: docs + 'library/heapq.html',
      }),
      py({
        id: 'py-class',
        title: 'Write a class for a tree',
        minutes: 8,
        why: 'Tree and linked list questions give you a small class. You should be able to write it from memory and walk through it without a crash on the empty ends.',
        steps: [
          '`__init__` is the constructor. Every method takes `self` first, and `self.name` stores a value. There’s no `new`: write `Node("A")`.',
          'Give branches the default `None`, so that a node without them is short to write.',
          'In a recursive function, handle `None` first. The rest can then trust that there’s a node.',
          'Python stops at about 1,000 nested calls by default. For very deep data, use a loop and your own stack, and say so in the interview.',
        ],
        example: `class Folder:
    def __init__(self, size, first=None, second=None):
        self.size = size
        self.first = first
        self.second = second

def total(folder):
    if folder is None:
        return 0
    a = total(folder.first)
    b = total(folder.second)
    return folder.size + a + b

total(Folder(5, Folder(2), Folder(1)))
# 8`,
        task: 'A form asks follow-up questions. Finish the class Question(text, yes=None, no=None). Then write longest(question): the most questions one person may have to answer. No question at all is 0.',
        starter: `class Question:
    def __init__(self, text):
        self.text = text

def longest(question):
    return 1 + longest(question.yes)

form = Question('Do you rent?')
result = longest(form)`,
        solution: `class Question:
    def __init__(self, text, yes=None, no=None):
        self.text = text
        self.yes = yes
        self.no = no

def longest(question):
    if question is None:
        return 0
    return 1 + max(longest(question.yes), longest(question.no))

form = Question('Do you rent?', Question('Since when?'), Question('Do you own?', Question('Where?')))
result = longest(form)`,
        tests: [
          [
            'A question keeps its text and its branches',
            '(lambda b: Question("A", no=b).no is b and Question("A").yes is None and Question("A").text == "A")(Question("B"))',
          ],
          ['One question is 1, none is 0', 'longest(Question("A")) == 1 and longest(None) == 0'],
          [
            'Follows the no side too',
            'longest(Question("A", None, Question("B", None, Question("C")))) == 3',
          ],
          [
            'Counts one route, not all questions',
            'longest(Question("A", Question("B"), Question("C", Question("D")))) == 3',
          ],
        ],
        hint: 'First return 0 for `None`. Otherwise it’s 1 plus the larger result of the two sides: `max(…, …)`.',
        takeaway: 'Store branches on self, handle None first, then combine both sides.',
        docs: docs + 'tutorial/classes.html#a-first-look-at-classes',
      }),
      py({
        id: 'py-debug',
        title: 'Read the error, fix the program',
        minutes: 9,
        why: 'Your first version will break while someone is watching. Reading the error calmly and naming the cause makes a better impression than typing without a mistake.',
        steps: [
          'Read from the bottom. The last line has the kind of error and the reason. The lines above show where it happened.',
          "`KeyError: 'Ana'` means that the key isn’t in the dictionary. `TypeError` often means text and numbers got mixed. `ValueError` means the type is right, but the value isn’t.",
          'Fix one cause, run it again and read the next message. A new error is progress.',
          'Unsure what a value is? `print(repr(value))` shows the quotes and spaces around text.',
        ],
        example: `Traceback (most recent call last):
  File "main.py", line 9, in <module>
    report(rows)
  File "main.py", line 4, in report
    count = count + row['seats']
TypeError: unsupported operand type(s) for +: 'int' and 'str'

# Start at the last line: seats is text.
# Fix it on line 4: count + int(row['seats'])`,
        task: 'This time sheet program has more than one bug. Repair it so that total_hours(lines) returns the hours per person as numbers. Hours can be 7.5, and blank lines should be skipped.',
        starter: `def read_line(line):
    name, hours = line.split(',')
    return name.strip(), hours

def total_hours(lines):
    totals = {}
    for line in lines:
        name, hours = read_line(line)
        totals[name] += hours
    return totals

result = total_hours(['Ana, 7.5', 'Bo, 8', '', 'Ana, 4'])`,
        solution: `def read_line(line):
    name, hours = line.split(',')
    return name.strip(), float(hours)

def total_hours(lines):
    totals = {}
    for line in lines:
        if not line.strip():
            continue
        name, hours = read_line(line)
        totals[name] = totals.get(name, 0) + hours
    return totals

result = total_hours(['Ana, 7.5', 'Bo, 8', '', 'Ana, 4'])`,
        tests: [
          [
            'Adds up hours per person',
            'total_hours(["Ana, 7", "Bo, 8", "Ana, 4"]) == {"Ana": 11, "Bo": 8}',
          ],
          ['Handles half hours', 'total_hours(["Ana, 7.5", "Ana, 0.5"]) == {"Ana": 8}'],
          ['Skips blank lines, also with spaces', 'total_hours(["", "Bo, 8", "   "]) == {"Bo": 8}'],
          ['Extra spaces don’t make a new person', 'total_hours(["Ana,1", " Ana , 2"]) == {"Ana": 3}'],
          ['An empty sheet gives an empty dictionary', 'total_hours([]) == {}'],
        ],
        hint: 'There are three causes: a name that isn’t in the dictionary yet, hours that are still text, and a line with nothing to split.',
        takeaway: 'Bottom line first, one cause at a time, then run it again.',
        docs: docs + 'tutorial/errors.html',
      }),
      py({
        id: 'py-cost',
        title: 'Know what each line costs',
        minutes: 7,
        why: '“What’s the complexity?” comes after almost every solution. One short line can hide a loop through the whole list.',
        steps: [
          '`x in items` checks a list item by item. With a set or a dictionary it takes about one step, however large they are.',
          '`items.append(x)` and `items.pop()` work at the end and are quick. `items.pop(0)` moves every other item. For a queue, use `deque` and `popleft()`.',
          'Adding to text in a loop can copy it each time. Collect the parts in a list and call `"".join(parts)` once.',
          'Building a set costs one pass and memory for the copy. Do it once, before the loop.',
        ],
        example: `from collections import deque

line = deque(['Ana', 'Bo'])
line.append('Cy')
line.popleft()
# 'Ana', without moving the rest

parts = ['a', 'b', 'c']
', '.join(parts)
# 'a, b, c'`,
        task: 'Write new_visitors(today, known). Both are lists of ids. Return the ids from today that aren’t in known, each one once, in the order of their first visit. Both lists can be long.',
        starter: `def new_visitors(today, known):
    fresh = []
    for person in today:
        if person not in known and person not in fresh:
            fresh.append(person)
    return fresh

result = new_visitors([7, 3, 7, 9], [3, 4])`,
        solution: `def new_visitors(today, known):
    seen = set(known)
    fresh = []
    for person in today:
        if person not in seen:
            seen.add(person)
            fresh.append(person)
    return fresh

result = new_visitors([7, 3, 7, 9], [3, 4])`,
        tests: [
          ['Keeps the order and drops repeats', 'new_visitors([7, 3, 7, 9, 1], [3, 4]) == [7, 9, 1]'],
          ['Everyone is known', 'new_visitors([3, 4], [4, 3]) == []'],
          ['Nobody is known yet', 'new_visitors([2, 1, 2], []) == [2, 1]'],
          [
            'Leaves both lists as they were',
            '(lambda t, k: new_visitors(t, k) == [1] and t == [1, 1, 2] and k == [2])([1, 1, 2], [2])',
          ],
          [
            'Copes with 40,000 ids in each list',
            'new_visitors(list(range(40000)), list(range(40000, 80000))) == list(range(40000))',
          ],
        ],
        hint: 'The starter is right but slow, so it runs out of time. Make one set from `known` before the loop and add each new id to it.',
        takeaway: 'Search in a set, queue with a deque, join text once.',
        docs: docs + 'library/collections.html#deque-objects',
      }),
      py({
        id: 'py-interview',
        title: 'Solve a full interview problem',
        minutes: 15,
        why: 'This is the shape of a real round: messy input, a rule with an edge, and someone who asks what it costs. Talk while you work.',
        steps: [
          'Restate the task and ask about the edges. Is the log sorted? Does exactly the limit count?',
          'Say the simple way first: compare every request with all the others of the same user. Then say what repeats.',
          'Pick the parts you know: `defaultdict(deque)` keeps the recent times per user. Old times leave on the left.',
          'Run one small example by hand, line by line, before you run the code. Then name the time and the memory.',
        ],
        example: `limit 2, window 10

1 ana    [1]
4 ana    [1, 4]
11 ana   [4, 11]      1 is too old
12 ana   [4, 11, 12]  over the limit`,
        task: 'Write flagged(log, limit, window). Each line in log is a second and a user, such as "4 ana", from oldest to newest. Return the users who sent more than limit requests within any window seconds, in alphabetical order. With a window of 10, seconds 1 and 10 count together, but 1 and 11 don’t.',
        starter: `from collections import defaultdict, deque

def flagged(log, limit, window):
    counts = defaultdict(int)
    for line in log:
        second, user = line.split()
        counts[user] += 1
    return sorted(user for user in counts if counts[user] > limit)

result = flagged(['1 ana', '4 ana', '11 ana', '12 ana', '13 bo'], 2, 10)`,
        solution: `from collections import defaultdict, deque

def flagged(log, limit, window):
    recent = defaultdict(deque)
    found = set()
    for line in log:
        second, user = line.split()
        now = int(second)
        times = recent[user]
        times.append(now)
        while times[0] <= now - window:
            times.popleft()
        if len(times) > limit:
            found.add(user)
    return sorted(found)

result = flagged(['1 ana', '4 ana', '11 ana', '12 ana', '13 bo'], 2, 10)`,
        tests: [
          [
            'Finds the user in the example',
            'flagged(["1 ana", "4 ana", "11 ana", "12 ana"], 2, 10) == ["ana"]',
          ],
          ['Exactly the limit is fine', 'flagged(["1 ana", "2 ana"], 2, 10) == []'],
          [
            'Seconds 1 and 10 share a window, 1 and 11 don’t',
            'flagged(["1 bo", "10 bo"], 1, 10) == ["bo"] and flagged(["1 bo", "11 bo"], 1, 10) == []',
          ],
          ['Slow and steady is fine', 'flagged(["1 cy", "50 cy", "99 cy", "150 cy"], 1, 10) == []'],
          ['Keeps users apart', 'flagged(["1 ana", "2 bo", "3 ana", "4 bo"], 2, 10) == []'],
          [
            'Lists each user once, in alphabetical order',
            'flagged(["1 zoe", "1 ana", "2 zoe", "2 ana", "3 zoe"], 1, 10) == ["ana", "zoe"]',
          ],
          ['An empty log gives an empty list', 'flagged([], 1, 10) == []'],
        ],
        hint: 'Keep one deque of times per user. Add the new time, drop times from the left while they’re `<= now - window`, then compare the length with the limit.',
        takeaway: 'Restate, start simple, pick the right containers, test by hand, name the cost.',
        challenge:
          'Your interviewer asks: “What does this cost, and what would change if the log never ends?” Answer out loud in about a minute.',
        model:
          'Each request is added once and removed at most once, so reading n lines takes O(n) time. Sorting the flagged users at the end adds O(u log u) for u users. Memory holds the recent times, which is O(n) in the worst case. For a log that never ends, I’d report a user when they cross the limit and wouldn’t wait for the end. I only need the last limit + 1 times per user, so I’d cap each deque at that length. I’d also remove users who have been quiet for longer than the window. If lines can arrive late, I’d ask how late, because this version relies on the order.',
        docs: docs + 'library/collections.html',
      }),
    ],
  },
]
