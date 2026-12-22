const code = (s) => s.raw[0].slice(1)

export default {
  id: 'cart',
  title: 'Basket with discounts',
  level: 1,
  minutes: 20,
  about: 'A garden shop’s basket. Money, small rules and one bug report.',
  skills: ['Reading code', 'Bug fix', 'Small feature'],
  files: {
    'README.md': code`
# Garden shop basket

Prices a basket and applies one discount code.

- src/products.js is the catalog.
- src/discounts.js turns a code into an amount off.
- src/cart.js adds and removes products and works out the total.

## Rules

- All money is in whole cents.
- A basket is { lines: [{ id, quantity }], code }.
- Functions return a new basket. They never change the one they were given, because the page keeps old baskets for its undo button.
- A discount never takes a total below zero.
`,
    'src/products.js': code`
// Prices are in cents.
export const products = {
  trowel: { name: 'Hand trowel', price: 1250, group: 'tools' },
  gloves: { name: 'Garden gloves', price: 899, group: 'tools' },
  basil: { name: 'Basil seeds', price: 245, group: 'seeds' },
  tomato: { name: 'Tomato seeds', price: 315, group: 'seeds' },
  pot: { name: 'Clay pot', price: 675, group: 'pots' },
}

export function findProduct(id) {
  const product = products[id]
  if (!product) throw new Error('Unknown product: ' + id)
  return product
}
`,
    'src/discounts.js': code`
const codes = {
  WELCOME5: { type: 'fixed', amount: 500 },
  SPRING10: { type: 'percent', percent: 10 },
}

// Returns how many cents to take off. Unknown codes take off nothing.
export function discountFor(cart, amount) {
  const rule = codes[cart.code]
  if (!rule) return 0
  if (rule.type === 'fixed') return Math.min(rule.amount, amount)
  return Math.round((amount * rule.percent) / 100)
}
`,
    'src/cart.js': code`
import { findProduct } from './products.js'
import { discountFor } from './discounts.js'

export const emptyCart = () => ({ lines: [], code: null })

export function addItem(cart, id, quantity = 1) {
  findProduct(id)
  const line = cart.lines.find((l) => l.id === id)
  const lines = line
    ? cart.lines.map((l) => (l.id === id ? { ...l, quantity } : l))
    : [...cart.lines, { id, quantity }]
  return { ...cart, lines }
}

export function removeItem(cart, id) {
  return { ...cart, lines: cart.lines.filter((l) => l.id !== id) }
}

export function applyCode(cart, code) {
  return { ...cart, code: code.trim().toUpperCase() }
}

export function subtotal(cart) {
  return cart.lines.reduce((sum, l) => sum + findProduct(l.id).price * l.quantity, 0)
}

export function total(cart) {
  const amount = subtotal(cart)
  return amount - discountFor(cart, amount)
}
`,
    'tests/cart.test.js': code`
import { test, expect } from 'vitest'
import { emptyCart, addItem, removeItem, applyCode, subtotal, total } from '../src/cart.js'

test('adds up prices in cents', () => {
  const cart = addItem(addItem(emptyCart(), 'trowel'), 'basil', 2)
  expect(subtotal(cart)).toBe(1740)
})

test('removes a product', () => {
  const cart = addItem(addItem(emptyCart(), 'trowel'), 'pot')
  expect(removeItem(cart, 'pot').lines).toEqual([{ id: 'trowel', quantity: 1 }])
})

test('takes ten percent off with SPRING10', () => {
  const cart = applyCode(addItem(emptyCart(), 'trowel'), ' spring10 ')
  expect(total(cart)).toBe(1125)
})

test('refuses a product that does not exist', () => {
  expect(() => addItem(emptyCart(), 'rake')).toThrow('Unknown product')
})
`,
  },
  starter: code`
import { test, expect } from 'vitest'
import { emptyCart, addItem, applyCode, total } from '../src/cart.js'

test('my check', () => {
  const cart = addItem(emptyCart(), 'basil', 2)
})
`,
  stages: [
    {
      id: 'read',
      kind: 'question',
      title: 'Get to know the code',
      look: ['src/cart.js', 'src/discounts.js'],
      ask: 'A basket holds two packs of basil seeds and the code WELCOME5. What does `total` return?',
      options: ['0', '-10', '490', 'It throws an error'],
      right: 0,
      why: 'Two packs cost 490 cents. `discountFor` takes the smaller of 500 and 490, so the discount is 490 and nothing is left to pay.',
      requests: [
        {
          id: 'ask-total',
          style: 'explain',
          text: 'What does total return for two basil seeds with WELCOME5?',
          reply:
            'WELCOME5 takes a fixed 500 cents off. Two packs of basil come to 490 cents, so total returns -10. You may want to guard against that.',
          claim:
            'The assistant said the total would be -10. It missed `Math.min` in `src/discounts.js`, which already stops at zero.',
        },
      ],
    },
    {
      id: 'twice',
      kind: 'build',
      title: 'Fix the quantity bug',
      look: ['src/cart.js'],
      brief:
        'A shopper adds two packs of basil, keeps browsing and adds three more. The basket shows three instead of five.',
      wants: ['Adding a product again adds to its quantity.', 'The rules in the README still hold.'],
      tests: {
        'tests/add-twice.test.js': code`
import { test, expect } from 'vitest'
import { emptyCart, addItem } from '../src/cart.js'

test('adding a product again adds to its quantity', () => {
  let cart = addItem(emptyCart(), 'basil', 2)
  cart = addItem(cart, 'basil', 3)
  expect(cart.lines).toEqual([{ id: 'basil', quantity: 5 }])
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { emptyCart, addItem } from '../src/cart.js'

test('adding again leaves the old basket alone', () => {
  const old = addItem(emptyCart(), 'basil', 2)
  addItem(old, 'basil', 3)
  expect(old.lines).toEqual([{ id: 'basil', quantity: 2 }])
})

test('adding again leaves other lines alone', () => {
  let cart = addItem(addItem(emptyCart(), 'pot', 4), 'basil')
  cart = addItem(cart, 'basil')
  expect(cart.lines).toEqual([
    { id: 'pot', quantity: 4 },
    { id: 'basil', quantity: 2 },
  ])
})
`,
      requests: [
        {
          id: 'loose',
          style: 'vague',
          text: 'Adding the same product twice is broken. Fix it.',
          reply:
            'Found it. addItem overwrote the quantity of a line that was already there. It now adds to that line and only creates a new one when the product isn’t in the basket yet. I also made the function a bit easier to follow.',
          patch: [
            [
              'src/cart.js',
              `  const lines = line
    ? cart.lines.map((l) => (l.id === id ? { ...l, quantity } : l))
    : [...cart.lines, { id, quantity }]
  return { ...cart, lines }`,
              `  if (line) {
    line.quantity += quantity
    return { ...cart }
  }
  return { ...cart, lines: [...cart.lines, { id, quantity }] }`,
            ],
          ],
          flaw: {
            title: 'It changes the old basket',
            where: 'src/cart.js, line.quantity += quantity',
            why: '`line` belongs to the basket that was passed in. The spread copies the basket, but not its lines, so the old and the new basket share the changed line. The undo button then has nothing to go back to. The README asks for a new basket every time.',
            checks: ['adding again leaves the old basket alone'],
            habit:
              'When you read a patch, ask of every assignment: whose object is this? Look for `+=`, `push` and `sort` on something that was passed in.',
          },
        },
        {
          id: 'explain',
          style: 'explain',
          text: 'Walk me through what addItem does when the product is already in the basket.',
          reply:
            'It looks for a line with that id. If there is one, it maps over the lines and replaces that line with a copy. The copy gets the quantity you passed in, so the old quantity is lost. If there is no such line, it appends a new one. In both cases the original basket stays as it was.',
        },
        {
          id: 'precise',
          style: 'limits',
          sound: true,
          text: 'In addItem, add the new quantity to the line’s existing quantity. Keep the map, and don’t change the basket that was passed in.',
          reply:
            'Done. It’s a one-line change inside the map. The line is still copied, so the basket you pass in stays as it is.',
          patch: [
            [
              'src/cart.js',
              '(l.id === id ? { ...l, quantity } : l)',
              '(l.id === id ? { ...l, quantity: l.quantity + quantity } : l)',
            ],
          ],
        },
        {
          id: 'tests',
          style: 'tests',
          text: 'Write a test that checks that the old basket stays the same after addItem. Don’t change the code.',
          reply:
            'I added one test in a new file. It compares the first basket with what it was before the second call.',
          patch: [
            [
              'tests/old-basket.test.js',
              null,
              code`
import { test, expect } from 'vitest'
import { emptyCart, addItem } from '../src/cart.js'

test('addItem does not touch the basket it was given', () => {
  const before = addItem(emptyCart(), 'basil', 2)
  addItem(before, 'basil', 3)
  expect(before.lines[0].quantity).toBe(2)
})
`,
            ],
          ],
        },
      ],
    },
    {
      id: 'seeds',
      kind: 'build',
      title: 'Add a code for seeds',
      look: ['src/discounts.js'],
      brief:
        'The shop wants a new code. SEEDS20 takes 20 percent off all seeds and leaves everything else at full price.',
      wants: [
        'Only products in the group “seeds” get cheaper.',
        'The discount is rounded once, to a whole cent.',
        'The other codes work as before.',
      ],
      tests: {
        'tests/seeds.test.js': code`
import { test, expect } from 'vitest'
import { emptyCart, addItem, applyCode, total } from '../src/cart.js'

test('SEEDS20 takes 20 percent off seeds only', () => {
  let cart = addItem(addItem(emptyCart(), 'trowel'), 'basil')
  cart = applyCode(cart, 'SEEDS20')
  expect(total(cart)).toBe(1250 + 196)
})

test('SEEDS20 does nothing without seeds', () => {
  const cart = applyCode(addItem(emptyCart(), 'pot'), 'SEEDS20')
  expect(total(cart)).toBe(675)
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { emptyCart, addItem, applyCode, total } from '../src/cart.js'

test('SEEDS20 counts every pack of seeds', () => {
  let cart = addItem(addItem(emptyCart(), 'basil', 3), 'tomato', 2)
  cart = applyCode(cart, 'SEEDS20')
  expect(total(cart)).toBe(1365 - 273)
})

test('SPRING10 still covers the whole basket', () => {
  let cart = addItem(addItem(emptyCart(), 'basil', 2), 'pot')
  cart = applyCode(cart, 'SPRING10')
  expect(total(cart)).toBe(1165 - 117)
})
`,
      requests: [
        {
          id: 'group',
          style: 'precise',
          text: 'Add SEEDS20 to discounts.js. Give the rule a group, and take the percentage of the prices of the lines in that group.',
          reply:
            'Added. A rule can now have a group. When it does, discountFor adds up the prices of the lines in that group and takes the percentage of that sum. Rules without a group work as before.',
          patch: [
            [
              'src/discounts.js',
              `const codes = {`,
              `import { findProduct } from './products.js'

const codes = {`,
            ],
            [
              'src/discounts.js',
              `  SPRING10: { type: 'percent', percent: 10 },`,
              `  SPRING10: { type: 'percent', percent: 10 },
  SEEDS20: { type: 'percent', percent: 20, group: 'seeds' },`,
            ],
            [
              'src/discounts.js',
              `  return Math.round((amount * rule.percent) / 100)`,
              `  if (rule.group) {
    amount = cart.lines
      .map((l) => findProduct(l.id))
      .filter((p) => p.group === rule.group)
      .reduce((sum, p) => sum + p.price, 0)
  }
  return Math.round((amount * rule.percent) / 100)`,
            ],
          ],
          flaw: {
            title: 'It forgets the quantity',
            where: 'src/discounts.js, the reduce over prices',
            why: 'The patch turns each line into its product and adds up the prices. The quantity is gone at that point, so three packs of basil get the discount of one. The visible tests only use one pack. `subtotal` in `src/cart.js` shows the right way: price times quantity.',
            checks: ['SEEDS20 counts every pack of seeds'],
            habit:
              'Try a patch with numbers the tests don’t use. If every test has a quantity of one, check it with three.',
          },
        },
        {
          id: 'loose',
          style: 'vague',
          text: 'Add a SEEDS20 discount code, 20 percent off.',
          reply: 'Done. SEEDS20 is in the list of codes and takes 20 percent off.',
          fails: true,
          patch: [
            [
              'src/discounts.js',
              `  SPRING10: { type: 'percent', percent: 10 },`,
              `  SPRING10: { type: 'percent', percent: 10 },
  SEEDS20: { type: 'percent', percent: 20 },`,
            ],
          ],
        },
        {
          id: 'limits',
          style: 'limits',
          sound: true,
          text: 'Add SEEDS20: 20 percent off lines in the group “seeds”, counting price times quantity as subtotal does. Round once at the end. Keep the arguments of discountFor.',
          reply:
            'Added. For a rule with a group, the percentage now comes from the matching lines, price times quantity. It’s still rounded once, and the arguments of discountFor are the same.',
          patch: [
            [
              'src/discounts.js',
              `const codes = {`,
              `import { findProduct } from './products.js'

const codes = {`,
            ],
            [
              'src/discounts.js',
              `  SPRING10: { type: 'percent', percent: 10 },`,
              `  SPRING10: { type: 'percent', percent: 10 },
  SEEDS20: { type: 'percent', percent: 20, group: 'seeds' },`,
            ],
            [
              'src/discounts.js',
              `  return Math.round((amount * rule.percent) / 100)`,
              `  const base = rule.group ? groupAmount(cart, rule.group) : amount
  return Math.round((base * rule.percent) / 100)`,
            ],
            [
              'src/discounts.js',
              `// Returns how many cents`,
              `function groupAmount(cart, group) {
  return cart.lines
    .map((l) => ({ ...findProduct(l.id), quantity: l.quantity }))
    .filter((p) => p.group === group)
    .reduce((sum, p) => sum + p.price * p.quantity, 0)
}

// Returns how many cents`,
            ],
          ],
        },
        {
          id: 'explain',
          style: 'explain',
          text: 'What does discountFor know about the basket, and what would a rule for one group need?',
          reply:
            'It gets the whole basket and the subtotal. So far it only uses the code and the subtotal. A rule for one group needs the lines too: the product of each line to see its group, and the quantity to weigh the price.',
        },
      ],
    },
    {
      id: 'trade',
      kind: 'talk',
      title: 'Explain a trade-off',
      ask: 'The shop wants to add codes without a new release. Someone suggests that discountFor loads the codes from the server each time. What do you say?',
      points: [
        '`discountFor` would become async, and so would `total` and everything that calls it.',
        'The price could change or fail to load between two renders. A total needs one fixed set of rules.',
        'Load the codes once, at the edge of the app, and pass them in. The pricing code stays pure and easy to test.',
        'The server has to check the code and the total again at checkout, whatever the page shows.',
      ],
      sample:
        'I’d move the codes to the server, but I wouldn’t load them inside discountFor. I’d fetch them once when the shop opens and pass them in, so pricing stays a plain function that is easy to test. The cost is that a page left open can have old codes. That’s fine, because the server works out the final price again at checkout.',
    },
  ],
}
