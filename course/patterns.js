import { decision } from './workshop.js'

const code = (l) => ({ mode: 'js', ...l })
const speed = (expr) => `(()=>{const t=Date.now();const ok=${expr};return ok&&Date.now()-t<400})()`

export default [
  {
    id: 'patterns',
    since: '3.2.0',
    title: 'Harder coding patterns',
    summary: 'The next set of patterns after the basics: running totals, order of work, choices and paths.',
    milestone: 'Name the pattern, code it and say what it costs, all in one sitting.',
    lessons: [
      decision({
        id: 'pat-spot',
        title: 'Name the pattern first',
        minutes: 5,
        why: 'Strong candidates spend two minutes choosing an approach out loud. Typing the first idea costs more time than it saves.',
        steps: [
          'Listen for the shape. “Total between two dates” suggests running totals. “Must come before” suggests an order of work.',
          '“How many ways” or “the cheapest way” suggests building an answer from smaller answers.',
          '“Every combination” suggests trying a choice, going deeper, then undoing it.',
          'Say the simple approach and its cost first. Then say what repeats and how you’d avoid it.',
        ],
        example: `Total for days 3 to 9, asked 1,000 times → running totals
Install B before A                     → order of work
Fewest coins for 63 cents              → build from smaller answers
All seat plans for 4 guests            → choose, go deeper, undo`,
        task: 'You get a list of build tasks, and each names the tasks it needs first. You must return an order that works. Which approach fits?',
        options: [
          [
            'Sort the tasks by how many others they need.',
            'A task with one need can depend on a task with three. Counting needs doesn’t give a valid order.',
          ],
          [
            'Start with tasks that need nothing, and release others as their needs finish.',
            'This is a topological sort. It finds a valid order and also shows when tasks wait on each other forever.',
          ],
          [
            'Try every possible order and return the first one that satisfies all of the needs.',
            'It would work for five tasks. With 20 there are more orders than you could ever check.',
          ],
        ],
        correct: 1,
        hint: 'What can you always do first, without checking anything else?',
        takeaway: 'Match the wording to a shape, say the cost, then code.',
        challenge:
          'You can’t see the pattern in an interview. What do you say and do in the next two minutes?',
        model:
          'I’d solve a small case by hand and say each step. Then I’d describe the simplest solution that works, even if it’s slow, and give its cost. I’d look for the work it repeats, because that usually points to the pattern. If I’m still stuck, I’d say which part is unclear and ask whether my direction makes sense.',
      }),
      code({
        id: 'pat-prefix',
        title: 'Answer range questions with running totals',
        minutes: 8,
        why: 'A dashboard asks for the sales between any two days, thousands of times. Adding up the days again for each question is slow.',
        steps: [
          'Walk the list once and store the total before each position. Start with 0.',
          'The sum from `a` to `b` is the total after `b` minus the total before `a`.',
          'Building costs one pass. Each question then costs a single subtraction.',
        ],
        example: `sales   4   2   5   1
totals  0   4   6  11  12

days 1 to 2 = totals[3] - totals[1] = 11 - 4 = 7`,
        task: 'Write rangeSums(sales, ranges). Each range is [first, last], and both days count. Return the sum for each range.',
        starter: `function rangeSums(sales, ranges) {
  return ranges.map(([first, last]) => sales[last] - sales[first])
}

const result = rangeSums([4, 2, 5, 1], [[1, 2], [0, 3]])`,
        solution: `function rangeSums(sales, ranges) {
  const totals = [0]
  for (const amount of sales) totals.push(totals.at(-1) + amount)
  return ranges.map(([first, last]) => totals[last + 1] - totals[first])
}

const result = rangeSums([4, 2, 5, 1], [[1, 2], [0, 3]])`,
        tests: [
          ['Adds a range in the middle', 'rangeSums([4,2,5,1],[[1,2]])[0]===7'],
          ['Adds the whole list', 'rangeSums([4,2,5,1],[[0,3]])[0]===12'],
          ['One day is its own total', 'rangeSums([4,2,5,1],[[2,2]])[0]===5'],
          ['Handles refunds', 'rangeSums([5,-3,2],[[0,1],[1,2]]).join()==="2,-1"'],
          [
            'Fast for many ranges',
            // Ten rounds with a deadline, so a slow answer fails here and doesn't hit the time limit.
            '(()=>{const s=Array(50000).fill(1),r=Array.from({length:4000},()=>[0,49999]),t=Date.now();for(let i=0;i<10;i++)if(!rangeSums(s,r).every(n=>n===50000)||Date.now()-t>400)return false;return true})()',
          ],
        ],
        hint: 'Make the totals list one longer than the sales list. Then `totals[last + 1] - totals[first]` needs no special case.',
        takeaway: 'When you add up the same stretches again and again, store running totals once.',
      }),
      code({
        id: 'pat-list',
        title: 'Reverse a linked list',
        minutes: 8,
        why: 'Linked lists come up less at work than in interviews. They test whether you can move references without losing any.',
        steps: [
          'Each node has a value and `next`. The last one points to null.',
          'Keep three references: the part already reversed, the current node and the node after it.',
          'Save `next` before you change it. Otherwise the rest of the list is gone.',
        ],
        example: `before   A → B → C → null
step 1   A → null      B → C
step 2   B → A → null  C
after    C → B → A → null`,
        task: 'Write reverse(head). Return the new first node. Reuse the nodes and don’t build an array.',
        starter: `function reverse(head) {
  head.next = null
  return head
}

const list = { value: 1, next: { value: 2, next: { value: 3, next: null } } }
const result = reverse(list)`,
        solution: `function reverse(head) {
  let done = null
  let node = head
  while (node) {
    const after = node.next
    node.next = done
    done = node
    node = after
  }
  return done
}

const list = { value: 1, next: { value: 2, next: { value: 3, next: null } } }
const result = reverse(list)`,
        tests: [
          [
            'Reverses three nodes',
            '(()=>{let n=reverse({value:1,next:{value:2,next:{value:3,next:null}}});const o=[];while(n&&o.length<9){o.push(n.value);n=n.next}return o.join()==="3,2,1"})()',
          ],
          [
            'One node stays the same',
            '(()=>{const n=reverse({value:1,next:null});return n.value===1&&n.next===null})()',
          ],
          ['An empty list is null', 'reverse(null)===null'],
          [
            'Reuses the nodes',
            '(()=>{const b={value:2,next:null},a={value:1,next:b};return reverse(a)===b&&b.next===a&&a.next===null})()',
          ],
        ],
        hint: 'In each turn: save the next node, point back, move both references forward.',
        takeaway: 'Save the next reference before you overwrite it, and name what each pointer means.',
      }),
      code({
        id: 'pat-grid',
        title: 'Count islands in a grid',
        minutes: 9,
        why: 'Grouping connected cells shows up as map regions, seat blocks and image selection. It’s one of the most common grid questions.',
        steps: [
          'Scan every cell. When you find land that you haven’t visited, that’s a new island.',
          'Visit all of the land that touches it and mark it, so it can’t be counted again.',
          'Keep your own list of cells to visit. Very deep recursion can overflow the call stack.',
        ],
        example: `1 1 0 0
0 1 0 1     3 islands
0 0 0 1
1 0 0 0     Diagonal cells don’t touch`,
        task: 'Write islands(grid). Cells are 1 for land and 0 for water. Count groups that connect up, down, left or right. Don’t change the grid. An island can have thousands of cells.',
        starter: `function islands(grid) {
  return grid.flat().filter((cell) => cell === 1).length
}

const result = islands([
  [1, 1, 0, 0],
  [0, 1, 0, 1],
  [0, 0, 0, 1],
  [1, 0, 0, 0],
])`,
        solution: `function islands(grid) {
  const seen = grid.map((row) => row.map(() => false))
  let count = 0
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (!grid[r][c] || seen[r][c]) continue
      count++
      seen[r][c] = true
      const visit = [[r, c]]
      while (visit.length) {
        const [y, x] = visit.pop()
        for (const [a, b] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]]) {
          if (!grid[a]?.[b] || seen[a][b]) continue
          seen[a][b] = true
          visit.push([a, b])
        }
      }
    }
  }
  return count
}

const result = islands([
  [1, 1, 0, 0],
  [0, 1, 0, 1],
  [0, 0, 0, 1],
  [1, 0, 0, 0],
])`,
        tests: [
          ['Counts the example', 'islands([[1,1,0,0],[0,1,0,1],[0,0,0,1],[1,0,0,0]])===3'],
          ['Diagonal land is separate', 'islands([[1,0],[0,1]])===2'],
          ['A ring is one island', 'islands([[1,1,1],[1,0,1],[1,1,1]])===1'],
          ['Arms that meet lower down are one island', 'islands([[1,0,1],[1,1,1]])===1'],
          ['Water only is 0, and so is an empty grid', 'islands([[0,0]])===0 && islands([])===0'],
          [
            'Leaves the grid as it was',
            '(()=>{const g=[[1,1],[0,1]];islands(g);return JSON.stringify(g)==="[[1,1],[0,1]]"})()',
          ],
          ['Handles one huge island', 'islands(Array.from({length:180},()=>Array(180).fill(1)))===1'],
        ],
        hint: 'Mark a cell when you add it to the list, not when you take it out. Then it can’t be added twice.',
        takeaway: 'Scan for a start, spread to everything connected, and mark cells as you go.',
      }),
      code({
        id: 'pat-order',
        title: 'Put tasks in a workable order',
        minutes: 10,
        why: 'Build tools, course plans and database changes all have steps that must wait for others.',
        steps: [
          'Count how many needs each task still has. Also note which tasks wait for it.',
          'Start with every task that needs nothing.',
          'When a task is done, lower the count of the tasks that wait for it. At zero, they’re ready.',
          'If you run out of ready tasks early, the rest wait on each other in a circle.',
        ],
        example: `needs   test ← build ← install
ready   install
done    install → build → test`,
        task: 'Write runOrder(needs). needs maps each task to the tasks it needs first, and every task has an entry. Return the tasks in an order that works, or null when there’s a circle.',
        starter: `function runOrder(needs) {
  return Object.keys(needs).sort((a, b) => needs[a].length - needs[b].length)
}

const result = runOrder({ test: ['build'], build: ['install'], install: [] })`,
        solution: `function runOrder(needs) {
  const left = {}
  const waiting = {}
  for (const [task, before] of Object.entries(needs)) {
    left[task] = before.length
    for (const name of before) (waiting[name] ??= []).push(task)
  }
  const ready = Object.keys(needs).filter((task) => left[task] === 0)
  for (const task of ready) {
    for (const next of waiting[task] ?? []) {
      left[next]--
      if (left[next] === 0) ready.push(next)
    }
  }
  return ready.length === Object.keys(needs).length ? ready : null
}

const result = runOrder({ test: ['build'], build: ['install'], install: [] })`,
        tests: [
          [
            'Follows a chain',
            'runOrder({test:["build"],build:["install"],install:[]}).join()==="install,build,test"',
          ],
          [
            'Every need comes first',
            '(()=>{const n={a:["b","c","d"],b:["e"],c:[],d:["a2"],e:[],a2:["b"]};const o=runOrder(n);return o?.length===6&&Object.entries(n).every(([k,v])=>v.every(x=>o.indexOf(x)<o.indexOf(k)))})()',
          ],
          ['A circle returns null', 'runOrder({a:["b"],b:["a"],c:[]})===null'],
          ['A task that needs itself returns null', 'runOrder({a:["a"]})===null'],
          ['No tasks is an empty list', 'runOrder({}).length===0'],
        ],
        hint: 'A `for…of` loop also visits items that you push to the array while it runs.',
        takeaway: 'Do what is ready, release what was waiting, and check that everything got done.',
      }),
      code({
        id: 'pat-heap',
        title: 'Always take the smallest next',
        minutes: 11,
        why: 'Job queues and route finders keep adding work and always need the most urgent item. Sorting after each new item is wasteful.',
        steps: [
          'A heap is an array read as a tree. The children of `i` are at `2i + 1` and `2i + 2`. Its parent is at `(i - 1) >> 1`.',
          'Push: add at the end, then swap upward while it’s smaller than its parent.',
          'Pop: take the first, move the last to the front, then swap downward with the smaller child.',
          'Both cost about log n steps. Reading the smallest costs one.',
        ],
        example: `      2
    5   3          [2, 5, 3, 9]
  9

push 1 → climbs to the top → [1, 2, 3, 9, 5]`,
        task: 'Finish the MinHeap class. push is done. pop must remove and return the smallest number, or undefined when the heap is empty. Follow one path down, without sorting or searching the whole list.',
        starter: `class MinHeap {
  items = []
  push(value) {
    const { items } = this
    let i = items.push(value) - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (items[parent] <= items[i]) break
      ;[items[parent], items[i]] = [items[i], items[parent]]
      i = parent
    }
  }
  pop() {
    return this.items.shift()
  }
}

const heap = new MinHeap()
for (const n of [5, 9, 2, 7, 1]) heap.push(n)
const result = [heap.pop(), heap.pop(), heap.pop()]`,
        solution: `class MinHeap {
  items = []
  push(value) {
    const { items } = this
    let i = items.push(value) - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (items[parent] <= items[i]) break
      ;[items[parent], items[i]] = [items[i], items[parent]]
      i = parent
    }
  }
  pop() {
    const { items } = this
    const top = items[0]
    const last = items.pop()
    if (items.length) {
      items[0] = last
      let i = 0
      for (;;) {
        let small = i
        for (const child of [2 * i + 1, 2 * i + 2]) {
          if (child < items.length && items[child] < items[small]) small = child
        }
        if (small === i) break
        ;[items[small], items[i]] = [items[i], items[small]]
        i = small
      }
    }
    return top
  }
}

const heap = new MinHeap()
for (const n of [5, 9, 2, 7, 1]) heap.push(n)
const result = [heap.pop(), heap.pop(), heap.pop()]`,
        tests: [
          [
            'Pops in sorted order',
            '(()=>{const h=new MinHeap();[5,9,2,7,1,8,3].forEach(n=>h.push(n));return Array.from({length:7},()=>h.pop()).join()==="1,2,3,5,7,8,9"})()',
          ],
          [
            'Keeps repeated numbers',
            '(()=>{const h=new MinHeap();[2,2,1].forEach(n=>h.push(n));return [h.pop(),h.pop(),h.pop()].join()==="1,2,2"})()',
          ],
          [
            'Empty returns undefined',
            '(()=>{const h=new MinHeap();h.push(4);h.pop();return h.pop()===undefined&&h.items.length===0})()',
          ],
          [
            'Works while items come and go',
            '(()=>{const h=new MinHeap();h.push(5);h.push(3);const a=h.pop();h.push(1);h.push(4);return [a,h.pop(),h.pop(),h.pop()].join()==="3,1,4,5"})()',
          ],
          [
            'Stays fast with many items',
            '(()=>{const h=new MinHeap();for(let i=0;i<60000;i++)h.push(i);const t=Date.now();for(let i=0;i<20000;i++)if(h.pop()!==i||Date.now()-t>300)return false;return true})()',
          ],
        ],
        hint: 'After `items.pop()`, check whether anything is left. If the heap had one item, you’re done.',
        takeaway: 'When you repeatedly need the smallest item from a changing set, use a heap.',
      }),
      code({
        id: 'pat-choose',
        title: 'Try, go deeper, undo',
        minutes: 9,
        why: 'Listing every valid combination comes up in option pickers, schedules and test data. One shape of code covers them all.',
        steps: [
          'Keep one partial answer. At each step, add a choice, go deeper, then remove it again.',
          'When the answer is complete, save a copy. The original keeps changing.',
          'Pass a start position so that you don’t pick the same set twice in another order.',
        ],
        example: `pick 2 from A B C

A → AB save, undo B → AC save, undo C → undo A
B → BC save
C → nothing left`,
        task: 'Write teams(people, size). Return every group of that size, in the order of the list. AB and BA are the same group.',
        starter: `function teams(people, size) {
  const found = []
  const group = []
  function choose(start) {
    if (group.length === size) {
      found.push(group)
      return
    }
    for (let i = start; i < people.length; i++) {
      group.push(people[i])
      choose(i + 1)
    }
  }
  choose(0)
  return found
}

const result = teams(['A', 'B', 'C'], 2)`,
        solution: `function teams(people, size) {
  const found = []
  const group = []
  function choose(start) {
    if (group.length === size) {
      found.push([...group])
      return
    }
    for (let i = start; i < people.length; i++) {
      group.push(people[i])
      choose(i + 1)
      group.pop()
    }
  }
  choose(0)
  return found
}

const result = teams(['A', 'B', 'C'], 2)`,
        tests: [
          [
            'Finds every pair',
            'JSON.stringify(teams(["A","B","C"],2))===\'[["A","B"],["A","C"],["B","C"]]\'',
          ],
          ['Finds groups of three', 'teams([1,2,3,4,5],3).length===10'],
          ['Everyone together is one group', 'JSON.stringify(teams([1,2],2))==="[[1,2]]"'],
          ['Too few people gives no groups', 'teams([1],2).length===0'],
          [
            'Each group is its own list',
            '(()=>{const t=teams([1,2,3],1);return t.length===3&&new Set(t).size===3&&t.flat().join()==="1,2,3"})()',
          ],
        ],
        hint: 'Two things are missing: undo the choice after going deeper, and save a copy with `[...group]`.',
        takeaway: 'Choose, go deeper, undo. Save a copy when the answer is complete.',
      }),
      code({
        id: 'pat-coins',
        title: 'Build an answer from smaller answers',
        minutes: 10,
        why: 'Taking the biggest coin first looks right and fails for some coin sets. Dynamic programming checks every way without repeating work.',
        steps: [
          'Define the smaller question in words: the fewest coins for each amount from 0 up.',
          'The answer for 0 is 0. For a larger amount, try each coin and add 1 to the answer for what’s left.',
          'Fill the list from small to large, so each answer you need is already there.',
        ],
        example: `coins 1, 3, 4        amount 6
biggest first        4 + 1 + 1   3 coins
best                 3 + 3       2 coins

fewest[6] = 1 + min(fewest[5], fewest[3], fewest[2])`,
        task: 'Write fewestCoins(coins, amount). Return the smallest number of coins that makes the amount, or -1 when it can’t be made. You can use each coin many times.',
        starter: `function fewestCoins(coins, amount) {
  let count = 0
  for (const coin of coins.toSorted((a, b) => b - a)) {
    count += Math.floor(amount / coin)
    amount %= coin
  }
  return amount ? -1 : count
}

const result = fewestCoins([1, 3, 4], 6)`,
        solution: `function fewestCoins(coins, amount) {
  const fewest = Array(amount + 1).fill(Infinity)
  fewest[0] = 0
  for (let sum = 1; sum <= amount; sum++) {
    for (const coin of coins) {
      if (coin <= sum) fewest[sum] = Math.min(fewest[sum], fewest[sum - coin] + 1)
    }
  }
  return fewest[amount] === Infinity ? -1 : fewest[amount]
}

const result = fewestCoins([1, 3, 4], 6)`,
        tests: [
          ['Beats taking the biggest first', 'fewestCoins([1,3,4],6)===2'],
          ['Finds a way that skips the biggest', 'fewestCoins([5,3],9)===3'],
          ['Everyday coins', 'fewestCoins([1,5,10,25],63)===6'],
          ['Impossible amounts return -1', 'fewestCoins([4,6],7)===-1'],
          ['Zero needs no coins', 'fewestCoins([2],0)===0'],
          ['Fast for large amounts', speed('fewestCoins([1,7,10,22],20000)>0')],
        ],
        hint: 'Start every amount at Infinity, except 0. An amount that stays at Infinity can’t be made.',
        takeaway: 'Name the smaller question, answer it from small to large, and reuse each answer.',
      }),
      code({
        id: 'pat-prefixes',
        title: 'Suggest words from a prefix',
        minutes: 10,
        why: 'Search boxes suggest matches after two letters. Checking every word on each key press gets slow with a big list.',
        steps: [
          'A trie is a tree of letters. Words that start alike share the same path.',
          'Add a word by walking its letters and creating the missing branches. Mark the end of a word.',
          'To suggest, walk to the end of the prefix. Then collect the words below it.',
        ],
        example: `car, cart, cat

c → a → r ●
        └ t ●
      t ●        ● marks the end of a word`,
        task: 'Finish the Words class. add stores a word. startsWith(prefix) returns all matching words from A to Z.',
        starter: `class Words {
  root = new Map()
  add(word) {
    let node = this.root
    for (const letter of word) {
      if (!node.has(letter)) node.set(letter, new Map())
      node = node.get(letter)
    }
    node.end = true
  }
  startsWith(prefix) {
    return []
  }
}

const words = new Words()
for (const w of ['cart', 'car', 'dog', 'cat']) words.add(w)
const result = words.startsWith('ca')`,
        solution: `class Words {
  root = new Map()
  add(word) {
    let node = this.root
    for (const letter of word) {
      if (!node.has(letter)) node.set(letter, new Map())
      node = node.get(letter)
    }
    node.end = true
  }
  startsWith(prefix) {
    let node = this.root
    for (const letter of prefix) {
      node = node.get(letter)
      if (!node) return []
    }
    const found = []
    function collect(node, word) {
      if (node.end) found.push(word)
      for (const [letter, next] of node) collect(next, word + letter)
    }
    collect(node, prefix)
    return found.sort()
  }
}

const words = new Words()
for (const w of ['cart', 'car', 'dog', 'cat']) words.add(w)
const result = words.startsWith('ca')`,
        tests: [
          [
            'Finds words in order',
            '(()=>{const w=new Words();["cart","car","dog","cat"].forEach(x=>w.add(x));return w.startsWith("ca").join()==="car,cart,cat"})()',
          ],
          [
            'Includes the prefix itself when it’s a word',
            '(()=>{const w=new Words();w.add("go");w.add("gone");return w.startsWith("go").join()==="go,gone"})()',
          ],
          [
            'No match is an empty list',
            '(()=>{const w=new Words();w.add("go");return w.startsWith("x").length===0&&w.startsWith("gone").length===0})()',
          ],
          [
            'An empty prefix returns everything',
            '(()=>{const w=new Words();["b","a"].forEach(x=>w.add(x));return w.startsWith("").join()==="a,b"})()',
          ],
          [
            'Adding twice doesn’t repeat a word',
            '(()=>{const w=new Words();w.add("a");w.add("a");return w.startsWith("a").length===1})()',
          ],
        ],
        hint: 'Pass the word so far into the function that collects. Each branch adds its own letter.',
        takeaway: 'Share the common start, walk to it once, then collect what’s below.',
      }),
      code({
        id: 'pat-groups',
        title: 'Merge groups that share a member',
        minutes: 11,
        why: 'Two sign-ups with the same email belong to one customer. A third with a new email but the same phone joins them too.',
        steps: [
          'Union-find keeps a leader for each item. At first, each item leads itself.',
          '`find` follows leaders to the top. On the way, point items closer to the top to keep it fast.',
          '`join` makes one group’s leader follow the other’s.',
          'At the end, items with the same leader are one group.',
        ],
        example: `sign-up 0   ana@…
sign-up 1   ana@…  555-01
sign-up 2          555-01
sign-up 3   bo@…

0 and 1 share an email, 1 and 2 a phone → {0,1,2} {3}`,
        task: 'Write countPeople(signups). Each sign-up is a list of contact details. Sign-ups that share any detail, directly or through others, are one person. Return the number of people.',
        starter: `function countPeople(signups) {
  const seen = new Set()
  let people = 0
  for (const details of signups) {
    if (!details.some((d) => seen.has(d))) people++
    for (const d of details) seen.add(d)
  }
  return people
}

const result = countPeople([['ana@x.co'], ['555-01'], ['ana@x.co', '555-01'], ['bo@x.co']])`,
        solution: `function countPeople(signups) {
  const leader = signups.map((_, i) => i)
  function find(i) {
    while (leader[i] !== i) {
      leader[i] = leader[leader[i]]
      i = leader[i]
    }
    return i
  }
  const first = new Map()
  signups.forEach((details, i) => {
    for (const d of details) {
      if (first.has(d)) leader[find(i)] = find(first.get(d))
      else first.set(d, i)
    }
  })
  return leader.filter((l, i) => l === i).length
}

const result = countPeople([['ana@x.co'], ['555-01'], ['ana@x.co', '555-01'], ['bo@x.co']])`,
        tests: [
          ['A later sign-up can join two groups', 'countPeople([["a"],["1"],["a","1"],["b"]])===2'],
          ['Follows a chain', 'countPeople([["a","b"],["b","c"],["c","d"]])===1'],
          ['Nothing shared', 'countPeople([["a"],["b"],["c"]])===3'],
          ['A sign-up without details is its own person', 'countPeople([[],["a"],[]])===3'],
          ['No sign-ups is 0', 'countPeople([])===0'],
          [
            'Fast for long chains',
            speed('countPeople(Array.from({length:30000},(_,i)=>["k"+i,"k"+(i+1)]))===1'),
          ],
        ],
        hint: 'Remember the first sign-up that used each detail. When it appears again, join the two groups.',
        takeaway: 'When links arrive one by one and groups merge, keep a leader for each group.',
      }),
    ],
  },
]
