import web from './web.js'
import react from './react.js'
import pro from './pro.js'
import team from './team.js'
import studio from './studio.js'
import growth from './growth.js'
import field from './field.js'
import strategy from './strategy.js'
import quality from './production.js'
import algorithms from './algorithms.js'
import utilities from './utilities.js'
import components from './components.js'
import browser from './browser.js'
import design from './design.js'
import product from './product.js'
import models from './models.js'
import library from './library.js'
import motion from './motion.js'
import market from './market.js'
import cases from './cases.js'
import people from './people.js'
import behavioral from './behavioral.js'
import search from './job-search.js'

const order = [
  'js',
  'data',
  'layout',
  'dom',
  'react',
  'systems',
  'studio',
  'workflow',
  'team',
  'production',
  'vercel',
  'growth',
  'architecture',
  'field',
  'leadership',
  'strategy',
  'capstone',
  // Interview practice, added in 3.1.0. New modules go at the end, so paths in progress keep their order.
  'coding',
  'utilities',
  'interfaces',
  'browser',
  'design',
  'library',
  'motion',
  'product',
  'market',
  'models',
  'cases',
  'people',
  'behavioral',
  'loop',
]
// If a lesson must get a new id, map the old one here: { 'old-id': 'new-id' }.
// Saved work and backups that use the old id then carry over.
export const renamed = {}
const all = [
  ...web,
  ...react,
  ...pro,
  ...team,
  ...studio,
  ...growth,
  ...field,
  ...strategy,
  ...quality,
  ...algorithms,
  ...utilities,
  ...components,
  ...browser,
  ...design,
  ...product,
  ...models,
  ...library,
  ...motion,
  ...market,
  ...cases,
  ...people,
  ...behavioral,
  ...search,
]
export const units = order.map((id) => all.find((u) => u.id === id))
if (all.length !== order.length || new Set(units).size !== order.length || units.includes(undefined))
  throw Error('Each course module must appear exactly once.')
for (const [i, u] of units.entries()) {
  u.index = i
  u.interview = i >= order.indexOf('coding')
  u.lessons = u.lessons.map((l, n) => ({
    since: u.since,
    ...l,
    unit: u.id,
    n,
    final: n === u.lessons.length - 1,
  }))
}
export const lessons = units.flatMap((u) => u.lessons)
export const lessonById = Object.fromEntries(lessons.map((l) => [l.id, l]))
export const byUnit = Object.fromEntries(units.map((u) => [u.id, u]))
export const paths = [
  [
    'all',
    'Full course',
    'Front-End & UX Engineering',
    'Follow the whole course, from the basics to a React project.',
    order,
  ],
  [
    'frontend',
    'Front-end & UX',
    'Front-End & UX Engineering',
    'Build interfaces, debug interactions and ship a working React app.',
    [
      'js',
      'data',
      'layout',
      'dom',
      'react',
      'systems',
      'workflow',
      'team',
      'production',
      'vercel',
      'capstone',
      'coding',
      'utilities',
      'interfaces',
      'browser',
      'design',
      'product',
      'behavioral',
      'loop',
    ],
  ],
  [
    'systems',
    'Design systems',
    'Design Systems & Platforms',
    'Build accessible components, plan migrations and guide adoption.',
    [
      'layout',
      'dom',
      'react',
      'systems',
      'studio',
      'production',
      'architecture',
      'team',
      'leadership',
      'interfaces',
      'library',
      'browser',
      'design',
      'behavioral',
      'loop',
    ],
  ],
  [
    'creative',
    'Creative technology',
    'Creative Technology',
    'Turn an interaction idea into a prototype and test it with people.',
    [
      'layout',
      'dom',
      'react',
      'studio',
      'systems',
      'workflow',
      'growth',
      'capstone',
      'motion',
      'interfaces',
      'browser',
      'product',
      'behavioral',
      'loop',
    ],
  ],
  [
    'marketing',
    'Web & marketing',
    'Web & Marketing Technology',
    'Manage web publishing, test growth ideas and own the launch.',
    [
      'growth',
      'team',
      'production',
      'vercel',
      'systems',
      'architecture',
      'field',
      'strategy',
      'market',
      'product',
      'browser',
      'behavioral',
      'loop',
    ],
  ],
  [
    'delivery',
    'AI & customer delivery',
    'AI & Customer Delivery',
    'Scope a pilot, integrate a service and show what works to a customer.',
    [
      'field',
      'data',
      'workflow',
      'team',
      'production',
      'architecture',
      'vercel',
      'strategy',
      'cases',
      'models',
      'coding',
      'product',
      'behavioral',
      'loop',
    ],
  ],
  [
    'management',
    'Engineering management',
    'Engineering Management',
    'Practice team decisions, stakeholder updates and platform tradeoffs.',
    [
      'leadership',
      'team',
      'strategy',
      'architecture',
      'production',
      'workflow',
      'growth',
      'field',
      'people',
      'product',
      'design',
      'behavioral',
      'loop',
    ],
  ],
].map(([id, label, title, goal, ids]) => ({
  id,
  label,
  title,
  goal,
  modules: ids.map((id) => byUnit[id]),
  lessons: ids.flatMap((id) => byUnit[id].lessons),
}))
