import { decision } from './workshop.js'
const code = (lesson) => ({ mode: 'js', ...lesson })
const mdn = 'https://developer.mozilla.org/en-US/docs/'

export default [
  {
    id: 'coding',
    since: '3.1.0',
    title: 'Coding interviews',
    summary: 'Spot the pattern behind a question: lookup, window, search, stack, tree or graph.',
    milestone: 'Build a cache that forgets old entries and explain what each operation costs.',
    lessons: [
      decision({
        id: 'code-clarify',
        title: 'Start before you type',
        minutes: 5,
        why: 'An interviewer says, “Find the first ticket ID that repeats.” Two people can write working code and solve different problems.',
        steps: [
          'Restate the task in your own words. Ask about input size, missing values and what to return when there is no answer.',
          'Work one small example by hand, then one awkward example. Say the expected result out loud.',
          'Describe a simple approach and its cost. Improve it before coding if the input is large. Test with your examples at the end.',
        ],
        example:
          "firstRepeat(['T4', 'T9', 'T9', 'T4'])\n\nEarliest second sighting → 'T9'\nEarliest first sighting  → 'T4'",
        task: 'The example shows two fair readings of “first.” What should you do before coding?',
        options: [
          [
            'Ask which repeat counts as first, using this list as the example.',
            'One concrete list settles the meaning in a few seconds. It also gives you a test for later.',
          ],
          [
            'Pick the reading that is easier to code and mention it if they object.',
            'You might finish the wrong problem. The interviewer may not stop you.',
          ],
          [
            'Write both versions so that one of them is sure to match.',
            'That spends your time twice and hides that you never asked.',
          ],
        ],
        correct: 0,
        hint: 'Which move costs ten seconds and removes the doubt?',
        takeaway: 'A small awkward example is the fastest way to agree on a requirement.',
        challenge: 'Say your first 60 seconds out loud for: “Remove duplicate contacts from a list.”',
        model:
          'I want to check what makes two contacts the same. Is it the email, ignoring case and spaces? If two entries differ in phone number, which one do we keep? How many contacts should I plan for? For Ana with a@x.co and ANA with A@x.co, I would expect one result, the first. If that is right, I will keep a Set of cleaned emails and walk the list once.',
      }),
      decision({
        id: 'code-cost',
        title: 'Count the work in a loop',
        minutes: 6,
        why: 'A report takes a blink with 100 orders and freezes with 20,000. Big O notation describes how the work grows as the input grows.',
        steps: [
          'O(n) grows in step with the input. Double the list and you double the work. One pass over a list is O(n).',
          'A scan inside a scan multiplies. `filter` with `includes` inside checks up to n × m pairs, or O(n × m).',
          'A `Set` or `Map` usually answers `has` in about the same time at any size. Building one is a single O(m) pass and uses O(m) memory.',
        ],
        example:
          'orders.filter(o => flagged.includes(o.id))\n\n20,000 orders × 20,000 flagged IDs\nUp to 400,000,000 comparisons',
        task: 'Which change removes the most work from the example?',
        options: [
          [
            'Swap filter for a plain for loop to skip the callback on every order.',
            'Each step gets slightly cheaper. The number of comparisons stays the same.',
          ],
          [
            'Build a Set of flagged IDs once, then test each order with has.',
            'That is about 20,000 steps to build the Set and 20,000 to check it, instead of up to 400 million.',
          ],
          [
            'Sort the orders by ID first so that includes finds each match sooner.',
            'The inner scan reads flagged, so the order of orders does not help. Sorting adds work.',
          ],
        ],
        correct: 1,
        hint: 'Look for the scan that repeats for every order.',
        takeaway: 'Find the repeated scan. A lookup built once often replaces it.',
        challenge: 'Explain the time and memory trade to someone who has never heard of Big O.',
        model:
          'Today we read the whole flagged list again for every order. I would write the flagged IDs on index cards once, so each check is one quick look. It costs some extra memory for the cards. With 20,000 of each, we go from up to 400 million checks to about 40,000 steps.',
        docs: mdn + 'Web/JavaScript/Reference/Global_Objects/Set',
      }),
      code({
        id: 'code-pairs',
        title: 'Find two that add up',
        minutes: 8,
        why: 'A gift page suggests two items that use up a gift card exactly. Comparing every pair works for ten items and crawls for ten thousand.',
        steps: [
          'For each price, work out the partner it needs: `total - price`.',
          'Keep a `Map` from each price you have passed to its position. Ask the map for the partner before adding the current price.',
          'One pass is O(n) time and O(n) memory. Checking every pair is O(n²) time and no extra memory.',
        ],
        example: `const seen = new Map()
seen.set(8, 0)
seen.has(15)  // false, keep going
seen.get(8)   // 0, its position`,
        task: 'Write pairFor(prices, total). Return the positions of two different items that add up to total, smaller position first, or null. If several pairs work, choose the one that is complete soonest. If that still ties, use the earliest first item.',
        starter: `function pairFor(prices, total) {
  return null
}
const result = pairFor([8, 20, 15, 10], 25)`,
        solution: `function pairFor(prices, total) {
  const seen = new Map()
  for (const [i, price] of prices.entries()) {
    const partner = total - price
    if (seen.has(partner)) return [seen.get(partner), i]
    if (!seen.has(price)) seen.set(price, i)
  }
  return null
}
const result = pairFor([8, 20, 15, 10], 25)`,
        tests: [
          ['Finds the pair and returns positions', 'JSON.stringify(pairFor([8,20,15,10],25))==="[2,3]"'],
          ['One item cannot pair with itself', 'pairFor([10,3],20)===null'],
          ['Two equal prices can pair', 'JSON.stringify(pairFor([10,3,10],20))==="[0,2]"'],
          ['Position 0 and a price of 0 count', 'JSON.stringify(pairFor([0,4,9],4))==="[0,1]"'],
          ['The pair completed soonest wins', 'JSON.stringify(pairFor([1,7,3,9],10))==="[1,2]"'],
          ['The earliest first item breaks a tie', 'JSON.stringify(pairFor([5,5,20],25))==="[0,2]"'],
          ['An empty list has no pair', 'pairFor([],0)===null'],
          [
            'Handles 80,000 prices quickly',
            '(()=>{const big=Array.from({length:80000},(_,i)=>i*2);const t=Date.now();return pairFor(big,-1)===null&&Date.now()-t<400})()',
          ],
        ],
        hint: 'Check `seen.has(total - price)` first, then store the current price. Use `has`, because position 0 is falsy.',
        takeaway: 'When you need “have I seen its partner?”, reach for a Map.',
        docs: mdn + 'Web/JavaScript/Reference/Global_Objects/Map',
      }),
      code({
        id: 'code-window',
        title: 'Slide a window over a list',
        minutes: 9,
        why: 'Your analytics team asks for the longest stretch of a visit without returning to a page. Restarting the count at every page repeats work.',
        steps: [
          'Keep a window with a start and an end. Move the end forward one item at a time.',
          'When the new item is already inside the window, move the start just past its last position.',
          'The start only moves forward. An old sighting from before the window must not pull it back.',
        ],
        example: `pages   home  cart  home  pay
window  [----------]            home, cart
              [----------------] cart, home, pay
longest 3`,
        task: 'Write longestRun(pages). Return the length of the longest consecutive stretch with no repeated page. Do not restart the count at every page.',
        starter: `function longestRun(pages) {
  return new Set(pages).size
}
const result = longestRun(['home', 'cart', 'pay', 'pay', 'help'])`,
        solution: `function longestRun(pages) {
  const last = new Map()
  let start = 0
  let best = 0
  for (const [i, page] of pages.entries()) {
    if (last.has(page)) start = Math.max(start, last.get(page) + 1)
    last.set(page, i)
    best = Math.max(best, i - start + 1)
  }
  return best
}
const result = longestRun(['home', 'cart', 'pay', 'pay', 'help'])`,
        tests: [
          ['Stops at a page that was just open', 'longestRun(["home","cart","pay","pay","help"])===3'],
          ['Counts a stretch in the middle of a visit', 'longestRun(["a","a","b","c","c","d"])===3'],
          ['An empty visit is 0', 'longestRun([])===0'],
          ['A page reloaded three times is 1', 'longestRun(["a","a","a"])===1'],
          ['An old sighting cannot move the start back', 'longestRun(["a","b","b","a"])===2'],
          ['Counts the stretch, not the unique pages', 'longestRun(["a","b","a","b","c","c","d"])===3'],
          ['The longest stretch can come first', 'longestRun(["a","b","c","d","d","a"])===4'],
          [
            'Does not restart at every page',
            '(()=>{const many=Array.from({length:10000},(_,i)=>"p"+i);const t=Date.now();return longestRun(many)===10000&&Date.now()-t<200})()',
          ],
        ],
        hint: 'Store each page’s latest position. Use `Math.max(start, last + 1)` so the window never moves backward.',
        takeaway: 'If restarting repeats work, keep a window and move each edge forward once.',
      }),
      code({
        id: 'code-binary',
        title: 'Search a sorted list',
        minutes: 9,
        why: 'A video player needs the first caption at or after the current time. The captions are sorted, so you can skip half of what is left with every look.',
        steps: [
          'Keep a range that must contain the answer. Look at the middle value.',
          'If the middle is too small, the answer is to its right. Otherwise the middle might be the answer, so keep it in range.',
          'Stop when the range is empty. This takes O(log n) looks: about 17 for 100,000 captions.',
        ],
        example: `times  [0, 4, 9, 15]   target 5
low 0, high 4 → middle 2 holds 9, keep it
low 0, high 2 → middle 1 holds 4, too small
low 2, high 2 → answer 2`,
        task: 'Write firstAtLeast(times, target). Return the position of the first value that is at least target. Return times.length when every value is smaller. The list is sorted and can hold repeats.',
        starter: `function firstAtLeast(times, target) {
  return times.indexOf(target)
}
const result = firstAtLeast([0, 4, 9, 15], 5)`,
        solution: `function firstAtLeast(times, target) {
  let low = 0
  let high = times.length
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (times[middle] < target) low = middle + 1
    else high = middle
  }
  return low
}
const result = firstAtLeast([0, 4, 9, 15], 5)`,
        tests: [
          ['Finds the next larger value', 'firstAtLeast([0,4,9,15],5)===2'],
          ['An exact match counts', 'firstAtLeast([0,4,9,15],9)===2'],
          ['The first of several equal values wins', 'firstAtLeast([1,4,4,4,4,8],4)===1'],
          ['Before the first value is 0', 'firstAtLeast([3,6],1)===0'],
          ['After the last value is the length', 'firstAtLeast([3,6],7)===2'],
          ['An empty list returns 0', 'firstAtLeast([],7)===0'],
          [
            'Reads fewer than 40 of 100,000 values',
            '(()=>{let reads=0;const big=new Proxy(Array.from({length:100000},(_,i)=>i*2),{get(t,k){if(typeof k==="string"&&/^\\d+$/.test(k))reads++;return Reflect.get(t,k)}});return firstAtLeast(big,150001)===75001&&reads<40})()',
          ],
        ],
        hint: 'Start `high` at `times.length`, one past the end. When the middle is big enough, set `high = middle`, not `middle - 1`.',
        takeaway:
          'State what the range promises. Every branch must keep that promise and shrink the range.',
      }),
      code({
        id: 'code-stack',
        title: 'Match what you opened',
        minutes: 8,
        why: 'A formula field should warn about a missing bracket before someone saves. The last bracket opened has to be the first one closed.',
        steps: [
          'A stack is a list where you add and remove at the same end. In JavaScript, use `push` and `pop`.',
          'Push the closing bracket you expect when you meet an opening one. When a closing bracket arrives, it must equal the one you pop.',
          'At the end the stack must be empty. Something left over was never closed.',
        ],
        example: `( [ ] )   push ), push ], pop ], pop )  → empty, fine
( [ ) ]   push ), push ], pop ] ≠ )    → wrong order`,
        task: 'Write balanced(text). Return true when every (, [ and { is closed in the right order. Ignore all other characters.',
        starter: `function balanced(text) {
  return text.split('(').length === text.split(')').length
}
const result = balanced('sum([1, 2)]')`,
        solution: `function balanced(text) {
  const closes = { '(': ')', '[': ']', '{': '}' }
  const expected = []
  for (const mark of text) {
    if (closes[mark]) expected.push(closes[mark])
    else if (')]}'.includes(mark) && expected.pop() !== mark) return false
  }
  return expected.length === 0
}
const result = balanced('sum([1, 2)]')`,
        tests: [
          ['Accepts nested pairs with other text', 'balanced("if (a[0]) { b() }")===true'],
          ['Rejects pairs closed in the wrong order', 'balanced("sum([1, 2)]")===false'],
          ['Rejects a bracket left open', 'balanced("(a[0]")===false'],
          ['Rejects a close with nothing open', 'balanced("a)")===false'],
          ['Rejects a close that comes first', 'balanced(")(")===false'],
          ['Text without brackets is fine', 'balanced("")===true&&balanced("total")===true'],
        ],
        hint: 'A lookup such as `{ "(": ")" }` tells you what to push. Compare it with `expected.pop()`.',
        takeaway: 'Nested structure that must close in reverse order is a stack.',
        docs: mdn + 'Web/JavaScript/Reference/Global_Objects/Array/pop',
      }),
      code({
        id: 'code-tree',
        title: 'Flatten a comment thread',
        minutes: 9,
        why: 'A comment can have replies, and each reply can have more. A list view needs every comment in reading order with its depth for the indent.',
        steps: [
          'A tree is an item that contains more items of the same shape. Recursion fits: handle one item, then call the same function for its children.',
          'Pass the depth down as an argument. Add 1 for each level.',
          'Visiting a comment before its replies is called depth-first order. Visiting each comment once is O(n). The short version below also copies replies at every level, so a very deep thread costs more. Pushing into one shared list avoids that.',
        ],
        example: `Ana            depth 0
  Ben          depth 1
    Ana        depth 2
  Cy           depth 1
Dee            depth 0`,
        task: 'Write outline(comments). Return a flat list of { id, depth } in reading order. Each comment has an id and may have a replies list. Leave the input unchanged.',
        starter: `function outline(comments, depth = 0) {
  return comments.map(c => ({ id: c.id, depth }))
}
const result = outline([
  { id: 'ana', replies: [{ id: 'ben', replies: [{ id: 'ana-2' }] }, { id: 'cy' }] },
  { id: 'dee' }
])`,
        solution: `function outline(comments, depth = 0) {
  return comments.flatMap(c => [
    { id: c.id, depth },
    ...outline(c.replies ?? [], depth + 1)
  ])
}
const result = outline([
  { id: 'ana', replies: [{ id: 'ben', replies: [{ id: 'ana-2' }] }, { id: 'cy' }] },
  { id: 'dee' }
])`,
        tests: [
          [
            'Replies follow their parent with the right depth',
            'JSON.stringify(result)===JSON.stringify([{id:"ana",depth:0},{id:"ben",depth:1},{id:"ana-2",depth:2},{id:"cy",depth:1},{id:"dee",depth:0}])',
          ],
          ['An empty thread is an empty list', 'JSON.stringify(outline([]))==="[]"'],
          [
            'An empty replies list is fine',
            'JSON.stringify(outline([{id:1,replies:[]}]))===JSON.stringify([{id:1,depth:0}])',
          ],
          [
            'The input is unchanged',
            '(()=>{const data=[{id:1,replies:[{id:2}]}];const before=JSON.stringify(data);outline(data);return JSON.stringify(data)===before})()',
          ],
          [
            'Works 200 levels deep',
            '(()=>{let c={id:200};for(let i=199;i>=0;i--)c={id:i,replies:[c]};const r=outline([c]);return r.length===201&&r[200].depth===200})()',
          ],
        ],
        hint: '`flatMap` can return the comment followed by `...outline(c.replies ?? [], depth + 1)`.',
        takeaway: 'Write the rule for one node. Let the same function handle its children.',
        docs: mdn + 'Web/JavaScript/Reference/Global_Objects/Array/flatMap',
      }),
      code({
        id: 'code-graph',
        title: 'Find the shortest route',
        minutes: 11,
        why: 'Research wants to know how many clicks separate two help pages. Pages link back to each other, so a careless walk never ends.',
        steps: [
          'Breadth-first search explores in rings: every page one click away, then two clicks, and so on. The first time you reach a page is the shortest route.',
          'Remember visited pages in a `Set`. Mark a page when you add it to the queue, so you never add it twice.',
          'The cost is O(pages + links), because you handle each page and each link at most once.',
        ],
        example: `home → search, guide
guide → search, refund
refund → home

home to refund   ring 1: search, guide
                 ring 2: refund → 2 clicks`,
        task: 'Write clicks(links, from, to). links maps a page to the pages it links to. Return the fewest clicks between two pages, 0 for the same page and -1 when there is no route. A page may be missing from links.',
        starter: `function clicks(links, from, to) {
  return links[from].includes(to) ? 1 : -1
}
const site = {
  home: ['search', 'guide'],
  guide: ['search', 'refund'],
  refund: ['home']
}
const result = clicks(site, 'home', 'refund')`,
        solution: `function clicks(links, from, to) {
  const seen = new Set([from])
  let ring = [from]
  for (let count = 0; ring.length; count++) {
    if (ring.includes(to)) return count
    const next = []
    for (const page of ring) {
      for (const link of links[page] ?? []) {
        if (seen.has(link)) continue
        seen.add(link)
        next.push(link)
      }
    }
    ring = next
  }
  return -1
}
const site = {
  home: ['search', 'guide'],
  guide: ['search', 'refund'],
  refund: ['home']
}
const result = clicks(site, 'home', 'refund')`,
        tests: [
          ['Counts clicks through another page', 'result===2'],
          ['The same page is 0 clicks', 'clicks(site,"home","home")===0'],
          ['A page with no way out returns -1', 'clicks(site,"search","home")===-1'],
          ['Loops end', 'clicks({a:["b"],b:["a"]},"a","z")===-1'],
          [
            'Takes the shorter route even when it is listed later',
            'clicks({a:["b","e"],b:["c"],c:["d"],d:["z"],e:["z"]},"a","z")===2',
          ],
          [
            'Shared links stay fast',
            '(()=>{const g={};for(let i=0;i<40;i++)g["p"+i]=["p"+(i+1),"q"+(i+1)],g["q"+i]=["p"+(i+1),"q"+(i+1)];const t=Date.now();return clicks(g,"p0","p40")===40&&Date.now()-t<300})()',
          ],
        ],
        hint: 'Keep a list for the current ring and build the next one. Skip any page already in `seen`.',
        takeaway: 'For the fewest steps, search in rings and mark what you have seen.',
      }),
      code({
        id: 'code-intervals',
        title: 'Merge meeting times',
        minutes: 9,
        why: 'A shared calendar should show one busy block when three meetings overlap. The meetings arrive in any order.',
        steps: [
          'Sort by start time. After that, a meeting can only overlap the block you are building.',
          'If a meeting starts at or before the block ends, extend the block. Otherwise begin a new one.',
          'Extend to the later of the two ends. A short meeting inside a long one must not shorten it. Sorting makes this O(n log n).',
        ],
        example: `9–12, 10–11   →  9–12   (inside)
9–10, 10–11   →  9–11   (touching)
9–10, 11–12   →  two blocks`,
        task: 'Write busy(meetings). Each meeting is [start, end]. Return merged blocks in time order. Meetings that touch become one block. Leave the input and its pairs unchanged.',
        starter: `function busy(meetings) {
  return meetings
}
const result = busy([[13, 14], [9, 12], [10, 11], [12, 13]])`,
        solution: `function busy(meetings) {
  const blocks = []
  for (const [start, end] of meetings.toSorted((a, b) => a[0] - b[0])) {
    const block = blocks.at(-1)
    if (block && start <= block[1]) block[1] = Math.max(block[1], end)
    else blocks.push([start, end])
  }
  return blocks
}
const result = busy([[13, 14], [9, 12], [10, 11], [12, 13]])`,
        tests: [
          ['Merges overlaps and touching times', 'JSON.stringify(result)==="[[9,14]]"'],
          [
            'A short meeting inside a long one changes nothing',
            'JSON.stringify(busy([[9,12],[10,11]]))==="[[9,12]]"',
          ],
          [
            'Keeps separate blocks in time order',
            'JSON.stringify(busy([[15,16],[9,10]]))==="[[9,10],[15,16]]"',
          ],
          ['Sorts by number, not by text', 'JSON.stringify(busy([[10,11],[9,9.5]]))==="[[9,9.5],[10,11]]"'],
          ['No meetings means no blocks', 'JSON.stringify(busy([]))==="[]"'],
          [
            'The input is unchanged',
            '(()=>{const m=[[2,3],[1,2]];const before=JSON.stringify(m);busy(m);return JSON.stringify(m)===before})()',
          ],
        ],
        hint: 'Sort a copy with a numeric compare. Push a new pair such as `[start, end]`, so changing a block never touches the input.',
        takeaway: 'Sorting first often turns “compare everything” into “compare with the last one.”',
        docs: mdn + 'Web/JavaScript/Reference/Global_Objects/Array/toSorted',
      }),
      code({
        id: 'code-rank',
        title: 'Rank the most common searches',
        minutes: 8,
        why: 'A search team wants the top terms from a log. The counting is easy. Ties and unusual words are where answers go wrong.',
        steps: [
          'Count with a `Map`. A plain object already has inherited names such as `constructor`, which can break a count.',
          'Sort entries by count, highest first. Decide the tie rule and put it in the same compare function.',
          'Sorting every entry is O(k log k) for k different words. Mention a heap only if k is huge and you need a few results.',
        ],
        example: `cat 3, dog 2, ant 2
top 2 → cat, ant   (ant beats dog alphabetically)`,
        task: 'Write topSearches(words, count). Return up to count different words, most common first. Break ties alphabetically with < and >. Words are already clean lowercase text.',
        starter: `function topSearches(words, count) {
  return [...new Set(words)].slice(0, count)
}
const result = topSearches(['dog', 'cat', 'ant', 'cat', 'dog', 'cat', 'ant'], 2)`,
        solution: `function topSearches(words, count) {
  const tally = new Map()
  for (const word of words) tally.set(word, (tally.get(word) ?? 0) + 1)
  return [...tally]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, count)
    .map(([word]) => word)
}
const result = topSearches(['dog', 'cat', 'ant', 'cat', 'dog', 'cat', 'ant'], 2)`,
        tests: [
          ['Ranks by count, then alphabetically', 'JSON.stringify(result)===JSON.stringify(["cat","ant"])'],
          [
            'Counts above 9 sort as numbers',
            'topSearches([...Array(10).fill("b"),...Array(9).fill("a")],1)[0]==="b"',
          ],
          [
            'Handles a word like constructor',
            'topSearches(["constructor","a","constructor"],1)[0]==="constructor"',
          ],
          [
            'Asking for more returns what exists',
            'JSON.stringify(topSearches(["b","a"],5))===JSON.stringify(["a","b"])',
          ],
          ['Zero results is an empty list', 'topSearches(["a"],0).length===0'],
          ['An empty log is an empty list', 'topSearches([],3).length===0'],
        ],
        hint: 'Compare counts first: `b[1] - a[1] || …`. The second half runs only when the counts are equal.',
        takeaway: 'Say the tie rule out loud. It is usually the hidden half of the question.',
        docs: mdn + 'Web/JavaScript/Reference/Global_Objects/Map',
      }),
      code({
        id: 'code-cache',
        title: 'Build a cache that forgets',
        minutes: 14,
        why: 'An image viewer keeps recent photos in memory. Without a limit it grows until the tab crashes. A least recently used (LRU) cache drops whatever nobody has touched for the longest time.',
        steps: [
          'A `Map` remembers the order in which keys were added. The first key is the oldest.',
          'Reading or updating a key makes it the most recent. Delete it and add it again to move it to the end.',
          'After adding, remove the first key if the cache is over its limit. Each operation takes about the same time at any size, or O(1) on average.',
        ],
        example: `limit 2
put a, put b      a b
get a             b a   (a is recent now)
put c             a c   (b is dropped)`,
        task: 'Finish the Recent class. get(key) returns the value or undefined and marks the key as recently used. put(key, value) adds or updates a value and drops the least recently used key when the cache is over its limit.',
        starter: `class Recent {
  constructor(limit) {
    this.limit = limit
    this.items = new Map()
  }
  get(key) {
    return this.items.get(key)
  }
  put(key, value) {
    this.items.set(key, value)
  }
}
const photos = new Recent(2)
photos.put('a', 1)
photos.put('b', 2)
photos.get('a')
photos.put('c', 3)
const result = [photos.get('a'), photos.get('b'), photos.get('c')]`,
        solution: `class Recent {
  constructor(limit) {
    this.limit = limit
    this.items = new Map()
  }
  get(key) {
    if (!this.items.has(key)) return undefined
    const value = this.items.get(key)
    this.items.delete(key)
    this.items.set(key, value)
    return value
  }
  put(key, value) {
    this.items.delete(key)
    this.items.set(key, value)
    if (this.items.size > this.limit) {
      const oldest = this.items.keys().next().value
      this.items.delete(oldest)
    }
  }
}
const photos = new Recent(2)
photos.put('a', 1)
photos.put('b', 2)
photos.get('a')
photos.put('c', 3)
const result = [photos.get('a'), photos.get('b'), photos.get('c')]`,
        tests: [
          ['Drops the key nobody used', 'JSON.stringify(result)==="[1,null,3]"&&result[1]===undefined'],
          [
            'Updating a key also makes it recent',
            '(()=>{const c=new Recent(2);c.put("a",1);c.put("b",2);c.put("a",9);c.put("c",3);return c.get("a")===9&&c.get("b")===undefined&&c.get("c")===3})()',
          ],
          [
            'Updating a key does not drop another one',
            '(()=>{const c=new Recent(2);c.put("a",1);c.put("b",2);c.put("b",3);return c.get("a")===1&&c.get("b")===3})()',
          ],
          [
            'A stored 0 or empty text still counts as used',
            '(()=>{const c=new Recent(2);c.put("a",0);c.put("b","");if(c.get("a")!==0)return false;c.put("c",1);return c.get("a")===0&&c.get("b")===undefined})()',
          ],
          [
            'Looking for a missing key changes nothing',
            '(()=>{const c=new Recent(2);c.put("a",1);c.get("zzz");c.put("b",2);return c.get("a")===1&&c.get("b")===2&&c.get("zzz")===undefined})()',
          ],
          [
            'Works with a limit of one',
            '(()=>{const c=new Recent(1);c.put("a",1);c.put("b",2);return c.get("a")===undefined&&c.get("b")===2})()',
          ],
        ],
        hint: 'Deleting a key and setting it again moves it to the end. `items.keys().next().value` is the oldest key. Use `has`, so a stored 0 still counts.',
        takeaway: 'Pick a data structure whose built-in order already answers the question.',
        challenge:
          'Explain what each operation costs and when you would use a different rule than “least recent.”',
        model:
          'Get and put each do a few Map operations, so they take about the same time at any size. Memory grows with the limit, not with the number of photos seen. I would add an expiry time if entries go stale, or limit total bytes instead of the count, because one photo can be 100 times larger than another.',
        docs: mdn + 'Web/JavaScript/Reference/Global_Objects/Map',
      }),
    ],
  },
]
