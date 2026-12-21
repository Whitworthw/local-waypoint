'use strict';

// Each signature is an ordinary JavaScript call. The longer type annotations
// describe the method, including optional arguments omitted from the call.
const coreTopics = {
  map: {
    label: 'map()',
    summary: 'Make one new value for each item. The new list, called an array, keeps the original order.',
    useCase: 'A menu needs one button label for each page.',
    uiExample:
      'const pages = [{ title: "Shop" }, { title: "Help" }];\npages.map(page => page.title) // ["Shop", "Help"]',
    syntax: 'pages.map((page, index, array) => page.title)',
    template: 'T, U',
    params: [
      '{function(T, number, T[]): U} callbackFn - Your function returns the value to put in each spot.',
      '{*} [thisArg] - Sets the value of this in a regular function. Arrows ignore this setting.',
    ],
    returns: '{U[]} A new array with the same length.',
    example: 'const xs = [2, 5, 8];\nxs.map(n => n * 2)',
    result: [4, 10, 16],
    callback:
      'The function you give map is called a callback. It gets one page, its position (index) and the full list. Positions start at 0. You can leave out index and array.',
    pitfall: 'With braces, write return inside the function. Without it, each spot gets undefined.',
    effect: 'New array',
    concept: 'Transform',
  },
  filter: {
    label: 'filter()',
    summary: 'Ask a yes or no question about each item. Keep each item that gets a yes, in the same order.',
    useCase: 'A size picker should show only sizes the shopper can buy.',
    uiExample:
      'const sizes = ["S", "M", "L"];\nconst soldOut = "M";\nsizes.filter(size => size !== soldOut) // ["S", "L"]',
    syntax: 'sizes.filter((size, index, array) => size !== soldOut)',
    template: 'T',
    params: [
      '{function(T, number, T[]): *} callbackFn - Your test runs once per item. A result that counts as true keeps the item.',
      '{*} [thisArg] - Sets the value of this in a regular function. Arrows ignore this setting.',
    ],
    returns: '{T[]} A new array of the items that passed.',
    example: 'const xs = [2, 5, 8];\nxs.filter(n => n >= 5)',
    result: [5, 8],
    callback:
      'Return true to keep a size or false to skip it. The test also gets the position (index) and the whole list (array). Leave those out if you only need the size.',
    pitfall: 'filter(Boolean) drops 0, false and empty strings. Test for exactly what you want to keep.',
    effect: 'New array',
    concept: 'Select',
  },
  reduce: {
    label: 'reduce()',
    summary: 'Build one result from a list. For example, add each price to a running total.',
    useCase: 'A checkout page needs one total for everything in the cart.',
    uiExample: 'const prices = [2, 5, 8];\nprices.reduce((total, price) => total + price, 0) // 15',
    syntax: 'prices.reduce((total, price, index, array) => total + price, 0)',
    template: 'T, U',
    params: [
      '{function(U, T, number, T[]): U} callbackFn - Your function returns the running result after each item.',
      '{U} [initialValue] - The value to start with. Use 0 to add prices.',
    ],
    returns: '{U} The final result. It can be a number, an object or even a list.',
    example: 'const xs = [2, 5, 8];\nxs.reduce((acc, n) => acc + n, 0)',
    result: 15,
    callback:
      'The running total is called the accumulator. It comes first, then the next price. You can skip the position (index) and the full list (array) when you only need the total.',
    pitfall:
      'Without a starting value, the first item starts the result. An empty array then throws an error.',
    effect: 'One result',
    concept: 'Combine',
  },
  sort: {
    label: 'sort()',
    summary: 'Put the original array in a new order. A function can decide which of two items comes first.',
    useCase: 'A shopper wants the cheapest tickets at the top of the list.',
    uiExample: 'const prices = [30, 9, 18];\nprices.sort((a, b) => a - b) // [9, 18, 30]',
    syntax: 'prices.sort((a, b) => a - b)',
    template: 'T',
    params: [
      '{function(T, T): number} [compareFn] - Compare a and b. A negative result puts a first. A positive result puts b first. Zero means a tie.',
    ],
    returns: '{T[]} The same array in its new order.',
    example: 'const xs = [10, 2, 1];\n[...xs].sort((a, b) => a - b)',
    result: [1, 2, 10],
    pitfall: 'By default, sort reads numbers as text, so 10 comes before 2. Use a - b for low to high.',
    effect: 'Changes its array',
  },
  slice: {
    label: 'slice()',
    summary: 'Copy part of an array. Start at one position and stop just before the other.',
    useCase: 'A small screen has room for only the first two search suggestions.',
    uiExample: 'const ideas = ["cat", "car", "cafe"];\nideas.slice(0, 2) // ["cat", "car"]',
    syntax: 'ideas.slice(start, end)',
    template: 'T',
    params: [
      '{number} [start=0] - The first position to copy. Position 0 is first. Negative numbers count from the end.',
      '{number} [end] - Stop before this position. Leave it out to copy through the last item.',
    ],
    returns: '{T[]} A new array. Objects inside it are still shared with the original.',
    example: 'const xs = ["A", "B", "C", "D"];\nxs.slice(1, 3)',
    result: ['B', 'C'],
    pitfall: 'The second number marks where to stop. To copy positions 2 and 3, use slice(2, 4).',
    effect: 'New array',
  },
  splice: {
    label: 'splice()',
    summary: 'Remove, add or replace items in the original array. You get back the items you removed.',
    useCase: 'When someone drags a tab, the other tabs need to shift to make room.',
    uiExample:
      'const tabs = ["Mail", "Chat", "Docs"];\nconst [moved] = tabs.splice(2, 1);\ntabs.splice(0, 0, moved);\ntabs // ["Docs", "Mail", "Chat"]',
    syntax: 'tabs.splice(start, deleteCount, ...items)',
    template: 'T',
    params: [
      '{number} start - The first position to change. Start counting at 0. Negative numbers count from the end.',
      '{number} [deleteCount] - How many items to remove. Use 0 to add only. Leave this out to remove the rest.',
      '{...T} items - The new items to put at that spot.',
    ],
    returns: '{T[]} An array of removed items. If you only added items, you get [].',
    example: 'const xs = ["A", "B", "C"];\nconst removed = xs.splice(1, 1, "X");\n({ removed, xs })',
    result: { removed: ['B'], xs: ['A', 'X', 'C'] },
    pitfall:
      'The second number says how many to remove. Use 0 to slide an item in without losing a neighbor.',
    effect: 'Changes its array',
  },
};

const guidedTopics = [
  ['arrow', 'trim', 'toLowerCase'],
  ['optional', 'nullish', 'destructure'],
  ['filter', 'map', 'trim'],
  ['reduce'],
  ['Map', 'forOf', 'filter', 'spread'],
  ['sort', 'slice', 'map', 'toSorted'],
  ['splice', 'indexOf', 'includes', 'spread'],
  ['Set', 'forOf', 'spread'],
  ['closure', 'map'],
  ['Promise.all', 'async', 'map', 'join'],
];
const practiceTopics = [
  ['map', 'arrow'],
  ['filter', 'map'],
  ['reduce'],
  ['reduce', 'nullish', 'destructure'],
  ['sort', 'spread', 'toSorted'],
  ['slice', 'splice', 'toSpliced'],
  ['splice', 'spread', 'destructure'],
  ['swap', 'destructure', 'spread'],
  ['remainder'],
  ['Set', 'filter', 'map'],
];
const topicGroups = [
  ['Transform & combine', ['map', 'filter', 'reduce', 'forEach', 'flatMap']],
  ['Find & check', ['find', 'findIndex', 'indexOf', 'includes', 'some', 'every', 'at']],
  [
    'Copy & reorder',
    ['slice', 'splice', 'sort', 'reverse', 'concat', 'join', 'spread', 'swap', 'remainder'],
  ],
  ['Add & remove', ['push', 'pop', 'shift', 'unshift']],
  ['Return a changed copy', ['toSorted', 'toReversed', 'toSpliced', 'with']],
  ['Functions & values', ['arrow', 'trim', 'toLowerCase', 'destructure', 'optional', 'nullish', 'closure']],
  ['Collections & async', ['Map', 'Set', 'forOf', 'async', 'Promise.all']],
];
const arrayTopics = {
  find: {
    label: 'find()',
    summary: 'Return the first item that passes your test, then stop looking.',
    useCase: 'A profile page needs the name that goes with the selected account.',
    uiExample:
      'const users = [{ id: 4, name: "Ana" }, { id: 7, name: "Sam" }];\nusers.find(user => user.id === 7)?.name // "Sam"',
    syntax: 'tabs.find(tab => tab.active)',
    params: [
      '{function(T, number, T[]): *} predicate - Your test gets the item, its position starting at 0, and the whole array.',
      '{*} [thisArg] - Sets the value of this in a regular function. Arrows ignore this setting.',
    ],
    returns: '{T|undefined} The first match, or undefined if nothing matched.',
    example: 'const tabs = [{ id: "home" }, { id: "cart" }];\ntabs.find(tab => tab.id === "cart")',
    result: { id: 'cart' },
    pitfall: 'If you find an object, editing it also changes the object in the list.',
  },
  findIndex: {
    label: 'findIndex()',
    summary: 'Find the position of the first item that passes your test. This position is called an index.',
    useCase: 'A form can move focus straight to the first blank field.',
    uiExample: 'const fields = ["Lee", "", "CA"];\nfields.findIndex(value => value === "") // 1',
    syntax: 'tabs.findIndex(tab => tab.active)',
    params: [
      '{function(T, number, T[]): *} predicate - Your test gets the item, its position starting at 0, and the whole array.',
      '{*} [thisArg] - Sets the value of this in a regular function. Arrows ignore this setting.',
    ],
    returns: '{number} The first matching position, starting at 0. You get -1 if nothing matched.',
    example: 'const tabs = [{ active: false }, { active: true }];\ntabs.findIndex(tab => tab.active)',
    result: 1,
    pitfall: 'Check for -1 before removing a match. Passing -1 to splice starts at the last item.',
  },
  indexOf: {
    label: 'indexOf()',
    summary: 'Find the first position of an exact match. JavaScript compares values with ===.',
    useCase: 'A checkout progress bar needs to show which step the shopper is on.',
    uiExample:
      'const steps = ["Bag", "Pay", "Done"];\nconst current = steps.indexOf("Pay");\ncurrent + 1 // 2',
    syntax: 'tabs.indexOf(target)',
    params: [
      '{T} searchElement - The value to find.',
      '{number} [fromIndex=0] - Where to start looking. Position 0 is first. Negative numbers count from the end.',
    ],
    returns: '{number} The position of the first match, or -1 if the value is missing.',
    example: 'const tabs = ["home", "cart", "help", "cart"];\ntabs.indexOf("cart", 2)',
    result: 3,
    pitfall: 'The first position is 0. Use index >= 0 to check for a match.',
  },
  includes: {
    label: 'includes()',
    summary: 'Check whether a value appears in the array. The answer is true or false.',
    useCase: 'A saved article needs a filled bookmark icon so readers know they saved it.',
    uiExample: 'const savedIds = [13, 21];\nconst articleId = 21;\nsavedIds.includes(articleId) // true',
    syntax: 'selectedIds.includes(id)',
    params: [
      '{T} searchElement - The value to look for.',
      '{number} [fromIndex=0] - Where to start looking. Position 0 is first. Negative numbers count from the end.',
    ],
    returns: '{boolean} True if the search finds the value. Otherwise false.',
    example: 'const selectedIds = [8, 3, 5];\nselectedIds.includes(3)',
    result: true,
    pitfall: 'Two separate objects can look alike and still be different. Compare their IDs instead.',
  },
  some: {
    label: 'some()',
    summary: 'Check whether at least one item passes. Stop as soon as one does.',
    useCase: 'An inbox needs a dot when even one message is unread.',
    uiExample:
      'const messages = [{ read: true }, { read: false }];\nmessages.some(message => !message.read) // true',
    syntax: 'fields.some(field => field.invalid)',
    params: [
      '{function(T, number, T[]): *} predicate - Your test gets the item, its position starting at 0, and the whole array.',
      '{*} [thisArg] - Sets the value of this in a regular function. Arrows ignore this setting.',
    ],
    returns: '{boolean} True if any item passes. Otherwise false.',
    example: 'const values = ["Nico", "", "CA"];\nvalues.some(value => value.trim() === "")',
    result: true,
    pitfall: 'An empty array gives false. There is nothing to pass the test.',
  },
  every: {
    label: 'every()',
    summary: 'Check whether all items pass. Stop at the first failure.',
    useCase: 'Turn on the Pay button only after the shopper fills in all required fields.',
    uiExample:
      'const required = ["Jo", ""];\nconst canPay = required.every(value => value.trim() !== "");\ncanPay // false',
    syntax: 'fields.every(field => field.valid)',
    params: [
      '{function(T, number, T[]): *} predicate - Your test gets the item, its position starting at 0, and the whole array.',
      '{*} [thisArg] - Sets the value of this in a regular function. Arrows ignore this setting.',
    ],
    returns: '{boolean} True if every item passes. Otherwise false.',
    example: 'const values = ["Nico", "", "CA"];\nvalues.every(value => value.trim() !== "")',
    result: false,
    pitfall:
      'An empty array gives true because nothing failed. Check the length if you need at least one item.',
  },
  forEach: {
    label: 'forEach()',
    summary: 'Do something once for each item. JavaScript ignores what your function returns.',
    useCase: 'Disable all Save buttons during an upload so a second click cannot start another upload.',
    uiExample:
      'const buttons = [{ disabled: false }, { disabled: false }];\nbuttons.forEach(button => button.disabled = true);\nbuttons[1].disabled // true',
    syntax: 'buttons.forEach(button => button.disabled = true)',
    params: [
      '{function(T, number, T[]): *} callback - Your function gets the item, its position starting at 0, and the array.',
      '{*} [thisArg] - Sets the value of this in a regular function. Arrows ignore this setting.',
    ],
    returns:
      '{undefined} Always undefined. Look for changes in the items or in other values your function updates.',
    example:
      'const labels = [];\n["Home", "Cart"].forEach(label => labels.push(label.toUpperCase()));\nlabels',
    result: ['HOME', 'CART'],
    pitfall: 'A return ends just one call. Use a for...of loop with break to stop early.',
  },
  flatMap: {
    label: 'flatMap()',
    summary: 'Make a list for each item, even if it’s empty. Combine those lists into one new array.',
    useCase: 'A search box needs one list of links from several menu sections.',
    uiExample:
      'const sections = [{ links: ["Mail", "Chat"] }, { links: ["Help"] }];\nsections.flatMap(section => section.links) // ["Mail", "Chat", "Help"]',
    syntax: 'groups.flatMap(group => group.items)',
    params: [
      '{function(T, number, T[]): (U|U[])} callback - Your function gets the item, position and array. Return one value or a list.',
      '{*} [thisArg] - Sets the value of this in a regular function. Arrows ignore this setting.',
    ],
    returns: '{U[]} A new array in order. JavaScript opens just one layer of inner arrays.',
    example:
      'const groups = [{ items: ["A", "B"] }, { items: ["C"] }];\ngroups.flatMap(group => group.items)',
    result: ['A', 'B', 'C'],
    pitfall: 'Return [] to skip an item. Forgetting to return adds undefined instead.',
  },
  push: {
    label: 'push()',
    summary: 'Add one or more items to the end of the original array.',
    useCase: 'A new chat message belongs at the bottom, after the older ones.',
    uiExample: 'const chat = ["Ready?"];\nchat.push("Yes");\nchat // ["Ready?", "Yes"]',
    syntax: 'tabs.push(newTab)',
    params: ['{...T} items - The items to add, in order.'],
    returns: '{number} The new number of items.',
    example: 'const tabs = ["A"];\nconst length = tabs.push("B", "C");\n[length, tabs]',
    result: [3, ['A', 'B', 'C']],
    pitfall: 'The return value is a number. Assigning it back to chat would replace the whole list.',
  },
  pop: {
    label: 'pop()',
    summary: 'Take the last item off the original array and give it back.',
    useCase: 'An Undo button needs to take back the most recent edit first.',
    uiExample: 'const edits = ["crop", "rotate"];\nedits.pop() // "rotate"',
    syntax: 'historyStack.pop()',
    params: [],
    returns: '{T|undefined} The item you took out, or undefined if the array was empty.',
    example: 'const tabs = ["A", "B", "C"];\nconst last = tabs.pop();\n[last, tabs]',
    result: ['C', ['A', 'B']],
    pitfall: 'Use at(-1) if you only want to read the last item.',
  },
  shift: {
    label: 'shift()',
    summary: 'Take the first item out of the original array. The others move one place left.',
    useCase: 'A banner should show the oldest waiting alert first and clear it from the queue.',
    uiExample: 'const alerts = ["Saved", "Sent"];\nalerts.shift() // "Saved"',
    syntax: 'queue.shift()',
    params: [],
    returns: '{T|undefined} The item you took out, or undefined if the array was empty.',
    example: 'const queue = ["A", "B", "C"];\nconst first = queue.shift();\n[first, queue]',
    result: ['A', ['B', 'C']],
    pitfall: 'After a shift, the second item becomes the first. Any saved positions may be out of date.',
  },
  unshift: {
    label: 'unshift()',
    summary: 'Add items to the front of the original array. The old items move to the right.',
    useCase: 'A recent files menu should put the file you just opened at the top.',
    uiExample:
      'const recent = ["Notes", "Budget"];\nrecent.unshift("Sketch");\nrecent // ["Sketch", "Notes", "Budget"]',
    syntax: 'tabs.unshift(firstTab)',
    params: ['{...T} items - The items to add at the front, in order.'],
    returns: '{number} The new number of items.',
    example: 'const tabs = ["C"];\nconst length = tabs.unshift("A", "B");\n[length, tabs]',
    result: [3, ['A', 'B', 'C']],
    pitfall: 'One call keeps the order you give it. With two calls, the last addition comes first.',
  },
  at: {
    label: 'at()',
    summary: 'Read one item by position. Count from 0 at the front or from -1 at the back.',
    useCase: 'A chat preview needs the latest message without removing it from the conversation.',
    uiExample: 'const chat = ["Where?", "By the gate"];\nchat.at(-1) // "By the gate"',
    syntax: 'tabs.at(-1)',
    params: ['{number} index - The position to read. Negative numbers count from the end.'],
    returns: '{T|undefined} The item at that position, or undefined if it falls outside the list.',
    example: 'const tabs = ["A", "B", "C"];\n[tabs.at(0), tabs.at(-1)]',
    result: ['A', 'C'],
    pitfall: 'In an array, chat[-1] looks for a property named "-1". Use chat.at(-1) for the last message.',
  },
  concat: {
    label: 'concat()',
    summary: 'Join arrays or single items into a new array. Leave the originals alone.',
    useCase: 'A sidebar needs pinned folders first, followed by recent folders.',
    uiExample:
      'const pinned = ["Team"];\nconst recent = ["Plans", "Photos"];\npinned.concat(recent) // ["Team", "Plans", "Photos"]',
    syntax: 'pinned.concat(recent)',
    params: ['{...(T|T[])} values - Items or arrays to add at the end, in order.'],
    returns: '{T[]} A new array with the added items after the original ones.',
    example: 'const pinned = ["Home"];\npinned.concat(["Docs", "News"], "Help")',
    result: ['Home', 'Docs', 'News', 'Help'],
    pitfall: 'The list is new, but objects inside it are still shared. Editing one can affect both lists.',
  },
  toSorted: {
    label: 'toSorted()',
    summary: 'Make a sorted copy. The original array keeps its order.',
    useCase: 'Show the fastest race times first while keeping the original entry order for another view.',
    uiExample: 'const times = [15, 9, 12];\ntimes.toSorted((a, b) => a - b) // [9, 12, 15]',
    syntax: 'scores.toSorted((a, b) => a - b)',
    params: [
      '{function(T, T): number} [compareFn] - Compare a and b. A negative result puts a first. A positive result puts b first. Zero means a tie.',
    ],
    returns: '{T[]} A new array in sorted order.',
    example:
      'const scores = [10, 2, 1];\nconst ranked = scores.toSorted((a, b) => a - b);\n[ranked, scores]',
    result: [
      [1, 2, 10],
      [10, 2, 1],
    ],
    pitfall: 'Without a comparison function, JavaScript sorts numbers as text. Use a - b for low to high.',
  },
  toSpliced: {
    label: 'toSpliced()',
    summary: 'Add, remove or replace items in a new copy. The original stays the same.',
    useCase: 'A menu editor needs to preview a new link before the owner saves the change.',
    uiExample: 'const menu = ["Home", "Help"];\nmenu.toSpliced(1, 0, "Shop") // ["Home", "Shop", "Help"]',
    syntax: 'tabs.toSpliced(index, 0, newTab)',
    params: [
      '{number} start - The first position to change. Start counting at 0. Negative numbers count from the end.',
      '{number} [deleteCount] - How many items to remove. Use 0 to add only. Leave this out to remove the rest.',
      '{...T} items - The new items to put at that spot.',
    ],
    returns: '{T[]} A new array with your changes.',
    example: 'const tabs = ["A", "C"];\nconst updated = tabs.toSpliced(1, 0, "B");\n[updated, tabs]',
    result: [
      ['A', 'B', 'C'],
      ['A', 'C'],
    ],
    pitfall:
      'toSpliced gives you the edited copy. Plain splice edits the original and gives you the removed items.',
  },
  toReversed: {
    label: 'toReversed()',
    summary: 'Make a copy with the last item first and the first item last.',
    useCase: 'A reader wants to see the newest posts first without changing the saved order.',
    uiExample: 'const dates = ["Mon", "Tue", "Wed"];\ndates.toReversed() // ["Wed", "Tue", "Mon"]',
    syntax: 'tabs.toReversed()',
    params: [],
    returns: '{T[]} A new array in reverse order.',
    example: 'const tabs = ["A", "B", "C"];\n[tabs.toReversed(), tabs]',
    result: [
      ['C', 'B', 'A'],
      ['A', 'B', 'C'],
    ],
    pitfall: 'This flips the order you already have. Use toSorted to rank items by date or price.',
  },
  with: {
    label: 'with()',
    summary: 'Replace one item in a copy. Every other item keeps its place.',
    useCase: 'A theme picker needs a temporary preview of one color change before you save.',
    uiExample: 'const colors = ["navy", "gray"];\ncolors.with(1, "gold") // ["navy", "gold"]',
    syntax: 'tabs.with(index, replacement)',
    params: [
      '{number} index - The position to replace. Count from 0 at the front or -1 at the back.',
      '{T} value - The new item.',
    ],
    returns: '{T[]} A new array of the same length with one change.',
    example: 'const tabs = ["A", "B", "C"];\ntabs.with(-1, "Help")',
    result: ['A', 'B', 'Help'],
    pitfall: 'An invalid position causes a RangeError. Use toSpliced to add a new position.',
  },
  reverse: {
    label: 'reverse()',
    summary: 'Flip the order of the original array. Its last item moves to the front.',
    useCase: 'A route planner can flip the stops for the trip home.',
    uiExample: 'const stops = ["Home", "Park", "Cafe"];\nstops.reverse() // ["Cafe", "Park", "Home"]',
    syntax: 'tabs.reverse()',
    params: [],
    returns: '{T[]} The same array in reverse order.',
    example: 'const tabs = ["A", "B", "C"];\nconst flipped = tabs.reverse();\n[flipped === tabs, tabs]',
    result: [true, ['C', 'B', 'A']],
    pitfall: 'Every view using this array sees the change. Use toReversed() to keep the original order.',
  },
};
const extraTopics = {
  arrow: {
    label: 'Arrow functions',
    summary: 'Use => to write a short function. Put the inputs on the left and the work on the right.',
    useCase: 'A cart badge needs the same short label every time the count changes.',
    uiExample: 'const badge = count => "Cart (" + count + ")";\nbadge(3) // "Cart (3)"',
    syntax: 'const double = n => n * 2',
    signature: 'double(n)',
    params: ['{number} n - The number to double.'],
    returns: '{number} Twice the input number.',
    example: 'const double = n => n * 2;\ndouble(6)',
    result: 12,
    pitfall: 'With braces, write return. To return an object directly, wrap it in parentheses.',
  },
  trim: {
    label: 'trim()',
    summary: 'Remove spaces, tabs and line breaks at both ends of text. Keep spaces in the middle.',
    useCase: 'A form should reject a name made entirely of spaces.',
    uiExample: 'const name = "   ";\nname.trim() === "" // true',
    syntax: 'text.trim()',
    params: [],
    returns: '{string} A new string without extra space at either end.',
    example: 'const text = "  UI Kit  ";\ntext.trim()',
    result: 'UI Kit',
    pitfall: 'The original text stays the same. Use the new string that trim gives you.',
  },
  toLowerCase: {
    label: 'toLowerCase()',
    summary: 'Turn uppercase letters into lowercase letters. You get a new string.',
    useCase: 'A search for “maps” should find the app named “Maps”.',
    uiExample:
      'const appName = "Maps";\nconst search = "maps";\nappName.toLowerCase() === search.toLowerCase() // true',
    syntax: 'text.toLowerCase()',
    params: [],
    returns: '{string} The text in lowercase.',
    example: 'const text = "New Tab";\ntext.toLowerCase()',
    result: 'new tab',
    pitfall: 'Lowercasing leaves extra spaces alone. Use trim() first when someone types the text.',
  },
  destructure: {
    label: 'Destructuring',
    summary: 'Pull values into variables. Pick by name from an object or by position from an array.',
    useCase: 'A profile card needs just the name and city from a larger account record.',
    uiExample:
      'const user = { name: "Max", city: "Oakland", id: 5 };\nconst { name, city } = user;\nname + " in " + city // "Max in Oakland"',
    syntax: 'const { label, id } = tab',
    signature: 'getLabel(tab)',
    params: [
      '{Object} tab - A tab object with a label.',
      '{string} tab.label - The text shown on the tab.',
    ],
    returns: '{string} The text of the tab label.',
    example: 'function getLabel({ label }) { return label; }\ngetLabel({ id: 7, label: "News" })',
    result: 'News',
    pitfall: 'A default fills in a missing or undefined value. If the value is null, it stays null.',
  },
  optional: {
    label: 'Optional chaining (?.)',
    summary:
      'Use ?. to read a value that might be missing. If the left side is null or undefined, you get undefined.',
    useCase: 'A signed-out visitor should still see the page when there is no profile photo to load.',
    uiExample: 'const visitor = {};\nvisitor.profile?.photo // undefined',
    syntax: 'user?.prefs?.theme',
    signature: 'readTheme(user)',
    params: ['{Object|null} user - A user who might have no saved settings.'],
    returns: '{string|undefined} The saved theme, or undefined if the lookup stops early.',
    example: 'const readTheme = user => user?.prefs?.theme;\nreadTheme({ prefs: { theme: "dark" } })',
    result: 'dark',
    pitfall:
      'Check each part that might be missing. In user?.prefs.theme, a missing prefs can still cause an error.',
  },
  nullish: {
    label: 'Nullish coalescing (??)',
    summary: 'Use the value on the right only when the left side is null or undefined.',
    useCase: 'A video player should keep a saved volume of zero so it starts muted.',
    uiExample: 'const savedVolume = 0;\nsavedVolume ?? 50 // 0',
    syntax: 'lines ?? 3',
    signature: 'previewLines(lines)',
    params: ['{number|null} [lines] - How many lines the reader asked to see.'],
    returns: '{number} The number of lines requested, or 3 if none was set.',
    example:
      'const previewLines = lines => lines ?? 3;\n[previewLines(0), previewLines(null), previewLines()]',
    result: [0, 3, 3],
    pitfall: 'The || operator also replaces 0, false and empty strings. Use ?? to keep those values.',
  },
  spread: {
    label: 'Array spread (...)',
    summary: 'Use ... to unpack a list into separate items. Put them in a new array to make a copy.',
    useCase: 'A tab bar needs to show a new tab while keeping the old list for Undo.',
    uiExample: 'const tabs = ["Mail", "News"];\n[...tabs, "Maps"] // ["Mail", "News", "Maps"]',
    syntax: '[...tabs, newTab]',
    signature: 'appendTab(tabs, newTab)',
    params: ['{string[]} tabs - Names of the tabs already open.', '{string} newTab - The new tab name.'],
    returns: '{string[]} A new list with the extra tab at the end.',
    example: 'const appendTab = (tabs, newTab) => [...tabs, newTab];\nappendTab(["Home", "News"], "Maps")',
    result: ['Home', 'News', 'Maps'],
    pitfall:
      'Copying the list still leaves the same objects inside. Editing one object affects both lists.',
  },
  Map: {
    label: 'Map',
    summary: 'Store a value under a key, like a photo ID. Use that key to read or change the value.',
    useCase: 'A thumbnail grid needs to find each photo caption by its ID.',
    uiExample: 'const captions = new Map();\ncaptions.set(42, "Sunset");\ncaptions.get(42) // "Sunset"',
    syntax: 'const counts = new Map()',
    signature: 'new Map(entries)',
    params: ['{Iterable<Array>} [entries] - Pairs of keys and values, such as an ID and its caption.'],
    returns: '{Map} A Map with one value per key. Keys keep the order you first added them.',
    example:
      'const counts = new Map([["save", 1]]);\ncounts.set("save", counts.get("save") + 1);\n[...counts]',
    result: [['save', 2]],
    pitfall: 'get returns undefined for a missing key. Use has to tell whether the key exists.',
  },
  Set: {
    label: 'Set',
    summary: 'Keep each value only once. Values stay in the order you first added them.',
    useCase: 'A signup form should count a selected interest only once, even after repeated clicks.',
    uiExample: 'const selected = new Set(["Art", "Music"]);\nselected.add("Art");\nselected.size // 2',
    syntax: 'const selected = new Set(ids)',
    signature: 'new Set(values)',
    params: ['{Iterable} [values] - Starting values, such as a list of selected IDs.'],
    returns: '{Set} A Set with one entry for each distinct value.',
    example:
      'const selected = new Set(["A", "A", "B"]);\nselected.delete("A");\nselected.add("A");\n[...selected]',
    result: ['B', 'A'],
    pitfall: 'Two objects with the same details still count as two. Use their IDs to avoid duplicates.',
  },
  forOf: {
    label: 'for…of',
    summary: 'Visit each value in order. Use break to stop the loop once you have what you need.',
    useCase: 'A profile icon can show initials when the user has no photo.',
    uiExample:
      'const names = ["Ava", "Lee"];\nlet initials = "";\nfor (const name of names) initials += name[0];\ninitials // "AL"',
    syntax: 'for (const item of items) { console.log(item); }',
    signature: 'firstLong(labels)',
    params: ['{string[]} labels - The menu labels to check in order.'],
    returns: '{string|null} The first label longer than four characters, or null if none match.',
    example:
      'function firstLong(labels) {\n  for (const label of labels) if (label.length > 4) return label;\n  return null; }\nfirstLong(["Home", "Music", "Travel"])',
    result: 'Music',
    pitfall: 'You get the value alone. Loop over items.entries() to get the position and value together.',
  },
  closure: {
    label: 'Closures',
    summary:
      'A function remembers variables from where you made it. It can still use them after the outer function ends.',
    useCase: 'Each Like button needs to remember its own count between clicks.',
    uiExample:
      'const makeLikes = count => () => ++count;\nconst like = makeLikes(0);\nlike();\nlike() // 2',
    syntax: 'const makeCounter = n => () => ++n',
    signature: 'makeCounter(n)',
    params: ['{number} n - The number to start counting from.'],
    returns: '{function(): number} A function that adds 1 to its own count and gives back the new number.',
    example:
      'const makeCounter = n => () => ++n;\nconst a = makeCounter(0);\nconst b = makeCounter(0);\n[a(), a(), b()]',
    result: [1, 2, 1],
    pitfall: 'Make the counter once and use it again. Creating one on every click resets the count.',
  },
  async: {
    label: 'async / await',
    summary:
      'An async function returns a promise. A promise stands for a result that may come later. Use await to wait for it.',
    useCase: 'A Save button should say “Saved” only after the save finishes.',
    uiExample: 'const save = async () => "Saved";\nconst label = await save();\nlabel // "Saved"',
    syntax: 'const label = await loadLabel(id)',
    signature: 'loadLabel(id)',
    params: ['{number} id - The number of the item to show.'],
    returns: '{Promise<string>} A promise that gives you the label when it is ready.',
    example: 'async function loadLabel(id) { return "Item " + id; }\nawait loadLabel(7)',
    result: 'Item 7',
    pitfall:
      'If the promise fails, await throws an error. Use try/catch to show a message or let someone retry.',
  },
  'Promise.all': {
    label: 'Promise.all()',
    summary: 'Wait for several results together. They come back in the order you asked for them.',
    useCase: 'A dashboard needs both the title and the chart before it can show a complete report.',
    uiExample:
      'const loadTitle = async () => "Sales";\nconst loadChart = async () => [4, 7];\nawait Promise.all([loadTitle(), loadChart()]) // ["Sales", [4, 7]]',
    syntax: 'await Promise.all(ids.map(loadLabel))',
    signature: 'Promise.all(values)',
    params: ['{Iterable} values - A list of promises, plain values or both.'],
    returns: '{Promise<Array>} One promise that gives you a list of results when all tasks succeed.',
    example:
      'const loadLabel = async id => "Tab " + id;\nconst ids = [3, 1];\nawait Promise.all(ids.map(loadLabel))',
    result: ['Tab 3', 'Tab 1'],
    pitfall: 'If one task fails, the whole promise fails. Other tasks can still keep running.',
  },
  join: {
    label: 'join()',
    summary: 'Make one string from a list. Put the same text between each pair of items.',
    useCase: 'A path above the page title helps readers see where they are in the site.',
    uiExample: 'const path = ["Home", "Shoes", "Boots"];\npath.join(" / ") // "Home / Shoes / Boots"',
    syntax: 'labels.join(" / ")',
    params: ['{string} [separator=","] - Text to put between items. The default is a comma.'],
    returns: '{string} One string. An empty array gives an empty string.',
    example: 'const labels = ["Home", "News", "Tech"];\nlabels.join(" / ")',
    result: 'Home / News / Tech',
    pitfall: 'A null or undefined item adds no text. The gaps around it still get their separators.',
  },
  remainder: {
    label: 'Remainder (%)',
    summary: 'The % sign gives you what is left after division. Use it to loop back to the start.',
    useCase: 'A Next button should return to the first photo after the last one.',
    uiExample: 'const photoCount = 5;\nconst currentIndex = 4;\n(currentIndex + 1) % photoCount // 0',
    syntax: '((index % length) + length) % length',
    signature: 'wrap(index, length)',
    params: [
      '{number} index - The position you want. It can be negative.',
      '{number} length - The number of items. It must be greater than 0.',
    ],
    returns: '{number} A position from 0 up to the length minus 1.',
    example:
      'const wrap = (index, length) => ((index % length) + length) % length;\n[wrap(-1, 4), wrap(4, 4)]',
    result: [3, 0],
    pitfall:
      'In JavaScript, -1 % 4 gives -1. Add the length and use % again. Check for an empty list first.',
  },
  swap: {
    label: 'Swap with destructuring',
    summary:
      'Trade two values. JavaScript reads both values on the right before it writes either one on the left.',
    useCase: 'A layout editor needs to trade two cards without moving the cards between them.',
    uiExample:
      'const cards = ["Mail", "News", "Maps"];\n[cards[0], cards[2]] = [cards[2], cards[0]];\ncards // ["Maps", "News", "Mail"]',
    syntax: '[copy[a], copy[b]] = [copy[b], copy[a]]',
    signature: 'swap(items, a, b)',
    params: [
      '{Array} items - The starting array.',
      '{number} a - The position of the first item, counting from 0.',
      '{number} b - The position of the second item, counting from 0.',
    ],
    returns: '{Array} A new list with two items swapped. Objects inside are still shared.',
    example:
      'function swap(items, a, b) { const copy = [...items];\n  [copy[a], copy[b]] = [copy[b], copy[a]];\n  return copy; }\nswap(["A", "B", "C"], 0, 2)',
    result: ['C', 'B', 'A'],
    pitfall:
      'End the previous line with a semicolon. Otherwise JavaScript may read the opening bracket as part of that line.',
  },
};

const topics = { ...coreTopics, ...arrayTopics, ...extraTopics };
const comparisonKeys = ['map', 'filter', 'reduce'];
const callbackNotes = {
  map: 'Return the value you want in each spot.',
  filter: 'Return true to keep the item or false to drop it.',
  reduce: 'Return the running result each time. The last one is the answer.',
};

// Syntax only. Names like newValue and keep stand for expressions the learner supplies.
const hintSyntax = {
  map: {
    call: 'items.map((item, index, array) => newValue)',
    read: 'Replace newValue with what you want for each item. The new array keeps one spot per item. You can leave out index (position from 0) and array (the whole list).',
  },
  filter: {
    call: 'items.filter((item, index, array) => keep)',
    read: 'Use a test for keep. True keeps the original item in a new list. False skips it. You can leave out index (position from 0) and array (the whole list).',
  },
  reduce: {
    call: 'items.reduce((result, item, index, array) => nextResult, start)',
    read: 'The last input sets the starting value. Each return feeds the next step. You get the final result. You can skip index (position from 0) and array (the whole list).',
  },
  sort: {
    call: 'items.sort((a, b) => order)',
    read: 'Compare two items. Return a negative number for a first, a positive number for b first, or 0 for a tie. You get the same list back, now sorted.',
  },
  slice: {
    call: 'items.slice(start, end)\nitems.slice()',
    read: 'Copy from start up to, but before, end. Positions start at 0. Skip end to copy the rest. Skip both to copy the whole list. The original stays put.',
  },
  splice: {
    call: 'items.splice(start, deleteCount)\nitems.splice(start, deleteCount, value)\nitems.splice(start, deleteCount, ...newItems)',
    read: 'Edit the original list at start. Remove deleteCount items, then add any new ones there. Use 0 to add only. You get a list of what came out.',
  },
  find: {
    call: 'items.find((item, index, array) => matches)',
    read: 'Use a test for matches. You get the first item that passes, or undefined if none pass. You can skip index (position from 0) and array (the whole list).',
  },
  findIndex: {
    call: 'items.findIndex((item, index, array) => matches)',
    read: 'Test each item. You get the first matching position, starting at 0, or -1 if none match. Your test can skip index (position) and array (the whole list).',
  },
  indexOf: {
    call: 'items.indexOf(value, fromIndex)',
    read: 'Look for an exact value. The optional fromIndex sets where to start. You get the first matching position, counting from 0, or -1 if missing.',
  },
  includes: {
    call: 'items.includes(value, fromIndex)',
    read: 'Check for a value. Leave out fromIndex to search from the beginning. The result is true if the value appears in that part of the list, otherwise false.',
  },
  some: {
    call: 'items.some((item, index, array) => passes)',
    read: 'Return true as soon as one item passes your test. If none pass, you get false. Your test can skip index (position from 0) and array (the whole list).',
  },
  every: {
    call: 'items.every((item, index, array) => passes)',
    read: 'You get true if all items pass your test. One failure gives false. Your test can skip index (position from 0) and array (the whole list).',
  },
  forEach: {
    call: 'items.forEach((item, index, array) => doSomething(item))',
    read: 'Run an action for each item. You can skip index (position from 0) and array (the whole list). forEach ignores what your function returns and gives you undefined.',
  },
  flatMap: {
    call: 'items.flatMap((item, index, array) => newItems)',
    read: 'Return a list for each item. JavaScript combines those lists into one new array, opening one layer. Skip index (position from 0) and array (the whole list) if unused.',
  },
  push: {
    call: 'items.push(value)\nitems.push(...moreItems)',
    read: 'Add one value or several to the end of the original array. The three dots unpack a list. You get the new length.',
  },
  pop: {
    call: 'items.pop()',
    read: 'No inputs needed. Remove the last item from the original array and get that item back. An empty array gives undefined.',
  },
  shift: {
    call: 'items.shift()',
    read: 'No inputs needed. Remove the first item from the original array and get it back. The rest slide left. An empty array gives undefined.',
  },
  unshift: {
    call: 'items.unshift(value)\nitems.unshift(...moreItems)',
    read: 'Add one value or several to the front of the original array in the order you give them. You get the new length.',
  },
  at: {
    call: 'items.at(index)',
    read: 'Give a position. Count from 0 at the front or -1 at the back. You get the item there, or undefined if that position is outside the list.',
  },
  concat: {
    call: 'items.concat(otherItems, value)',
    read: 'Pass one or more lists or single values. You get a new list with the additions at the end. The original lists keep their contents.',
  },
  toSorted: {
    call: 'items.toSorted((a, b) => order)',
    read: 'Compare a and b. Return a negative number for a first, positive for b first, or 0 for a tie. You get a sorted copy. The original stays put.',
  },
  toSpliced: {
    call: 'items.toSpliced(start, deleteCount, ...newItems)',
    read: 'Start at a position, remove deleteCount items and add any new items there. You get the edited copy. The original stays put.',
  },
  toReversed: {
    call: 'items.toReversed()',
    read: 'No inputs needed. You get a new list in the opposite order. The original stays put.',
  },
  with: {
    call: 'items.with(index, value)',
    read: 'Pass a position and a replacement. You get a new array with only that spot changed. Count from 0 at the front or -1 at the back.',
  },
  reverse: {
    call: 'items.reverse()',
    read: 'No inputs needed. Flip the original list so the last item comes first. You get that same list back.',
  },
  arrow: {
    call: 'const short = input => result;\nconst longer = input => { return result; };',
    read: 'Put the input before the arrow and your calculation after it. Both forms return the result. When you use braces, write return inside them.',
  },
  trim: {
    call: 'text.trim()',
    read: 'Call this on a string with nothing inside the parentheses. You get new text without spaces, tabs or line breaks at either end. Spaces inside stay.',
  },
  toLowerCase: {
    call: 'text.toLowerCase()',
    read: 'Call this on a string with nothing inside the parentheses. You get a new string with lowercase letters. Spaces and digits stay put.',
  },
  destructure: {
    call: 'const { field } = record;\nconst [first, second] = items;',
    read: 'Braces pick a field by name. Brackets pick items by position. These lines create variables you can use afterward. You can leave out any names you do not need.',
  },
  optional: {
    call: 'record?.field\nrecord?.[key]',
    read: 'Use a field name or a key stored in a variable. If record is null or undefined, you get undefined. Otherwise you get the field value.',
  },
  nullish: {
    call: 'value ?? backup',
    read: 'Give a value and a backup. You get the backup only if the value is null or undefined. Zero, false and empty text all count as values.',
  },
  spread: {
    call: 'const copy = [...items];\nconst combined = [...first, ...second];\nconst merged = { ...base, ...changes };',
    read: 'The three dots unpack values from a list or Set. Brackets collect them into a new array. Objects inside it are still shared. Braces copy fields into a new object. Later fields win.',
  },
  Map: {
    call: 'const table = new Map();\ntable.set(key, value);\ntable.get(key);\ntable.has(key);',
    read: 'Pass [key, value] pairs or start empty. set stores a value and returns the Map. get returns the value or undefined. has returns true if the key exists.',
  },
  Set: {
    call: 'const group = new Set(values);\ngroup.has(value);\ngroup.add(value);\ngroup.delete(value);',
    read: 'Pass a list or start empty. Each value appears once. has checks if a value exists. add returns the Set. delete returns true if it removed the value, otherwise false.',
  },
  forOf: {
    call: 'for (const item of items) {\n  doSomething(item);\n}',
    read: 'Give the loop a list, string, Map or Set. Each turn gives you the next value. Use break to stop early. The loop itself returns no result.',
  },
  closure: {
    call: 'function makeReader(value) {\n  return () => value;\n}\nconst read = makeReader(input);\nread()',
    read: 'The first call returns a function that remembers value. Call that function later with no inputs to get the remembered value.',
  },
  async: {
    call: 'async function load(input) {\n  const result = await getValue(input);\n  return result;\n}',
    read: 'Calling load gives you a promise. Inside load, await pauses until getValue finishes. On success, the promise gives you the result. On failure, await throws an error.',
  },
  'Promise.all': {
    call: 'const results = await Promise.all(tasks);',
    read: 'Pass one list of promises or plain values. Await the returned promise to get results in the original order. If any promise fails, the group fails.',
  },
  join: {
    call: 'items.join(separator)',
    read: 'Pass the text you want between items. Leave it out for commas or use "" for no gaps. You get one string.',
  },
  remainder: {
    call: 'value % divisor',
    read: 'Give two numbers. You get what is left after division. A negative first number can leave a negative result. Dividing by zero with % gives NaN.',
  },
  swap: {
    call: '[left, right] = [right, left];',
    read: 'Use two variables you can change. JavaScript reads both values on the right before filling either spot on the left. The variables trade values.',
  },
  ternary: {
    call: 'condition ? whenTrue : whenFalse',
    signature: 'buttonLabel(isOpen)',
    params: ['{boolean} isOpen - Whether the menu is open.'],
    returns: '{string} The action to show on the button.',
    example: 'const buttonLabel = isOpen => isOpen ? "Close" : "Open";\nbuttonLabel(false) // "Open"',
    read: 'Start with a test. If it passes, you get the first choice. Otherwise you get the second. Only the chosen side runs.',
  },
  'Number.isInteger': {
    call: 'Number.isInteger(value)',
    read: 'Pass one value. You get true for a whole number, even a negative one. Text and fractions give false. Check separately whether the position is in the list.',
  },
  Boolean: {
    call: 'Boolean(value)\nitems.filter(Boolean)',
    read: 'Boolean turns a value into true or false. Passing it to filter gives you a new list without values like 0, false, empty text, null or undefined.',
  },
  '===': {
    call: 'left === right',
    read: 'Compare two values without changing their types. You get true or false. For example, the number 4 and the text "4" are different.',
  },
  lookup: {
    call: 'const value = record[key];\nrecord[key] = newValue;',
    read: 'Use brackets when a variable holds the field name. Reading gives you its value, or undefined if missing. Assigning a value creates or updates that field on the object.',
  },
};

// Interview exercises distinguish string search from array membership.
Object.assign(hintSyntax, {
  'String.includes': {
    label: 'Text includes()',
    call: 'text.includes(part, start)',
    read: 'Test whether text contains part anywhere. The search is case sensitive. Leave off start to search from the beginning.',
    params: ['{string} part - Text to look for.', '{number} [start=0] - First position to check.'],
    returns: '{boolean} True when the text contains part.',
  },
  startsWith: {
    label: 'startsWith()',
    call: 'text.startsWith(part, start)',
    read: 'Check whether part appears at the beginning or exactly at the optional start position. Case matters.',
    params: ['{string} part - Text to look for.', '{number} [start=0] - Where the match must begin.'],
    returns: '{boolean} True if part starts at that position.',
  },
  recursion: {
    call: 'function visit(node) {\n  if (!node) return;\n  for (const child of node.children ?? []) visit(child);\n}',
    read: 'A function can call itself on a smaller piece. Stop if there’s no node. A node without children ends that path.',
  },
  'Array.isArray': {
    label: 'Array.isArray()',
    call: 'Array.isArray(value)',
    read: 'Check the shape of the data before looping. You get false for plain objects, strings, null and undefined.',
    params: ['{*} value - The value you want to check.'],
    returns: '{boolean} True for arrays.',
  },
  'Object.hasOwn': {
    label: 'Object.hasOwn()',
    call: 'Object.hasOwn(record, key)',
    read: 'Test whether a field belongs directly to this object. First check that record isn’t null or undefined.',
    params: ['{object} record - Object to check.', '{string|symbol} key - Field name.'],
    returns: '{boolean} True for an own field, even if its value is undefined.',
  },
  typeof: {
    call: 'typeof value === "string"',
    read: 'Use typeof to ask what kind of value you have. It reports "object" for null and arrays too, so check those separately.',
  },
  loop: {
    call: 'for (let i = 0; i < count; i++) {\n  // Check one position.\n}',
    read: 'Start at zero. Check the condition before each turn. Increase the counter after each turn. Use break to stop early.',
  },
});
Object.assign(hintSyntax.Boolean, {
  label: 'Boolean()',
  params: ['{*} value - Value to check.'],
  returns: '{boolean} The value converted to true or false.',
});
Object.assign(hintSyntax['Number.isInteger'], {
  label: 'Number.isInteger()',
  params: ['{*} value - Value to check.'],
  returns: '{boolean} True for a whole number.',
});
