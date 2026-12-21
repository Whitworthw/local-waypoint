import web from './web.js'
import react from './react.js'
import pro from './pro.js'
import team from './team.js'
import studio from './studio.js'
import growth from './growth.js'
import field from './field.js'
import strategy from './strategy.js'
import quality from './production.js'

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
]
const all = [...web, ...react, ...pro, ...team, ...studio, ...growth, ...field, ...strategy, ...quality]
export const units = order.map((id) => all.find((u) => u.id === id))
if (all.length !== order.length || new Set(units).size !== order.length || units.includes(undefined))
  throw Error('Each course module must appear exactly once.')
for (const [i, u] of units.entries()) {
  u.index = i
  u.lessons = u.lessons.map((l, n) => ({ ...l, unit: u.id, n, final: n === u.lessons.length - 1 }))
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
    ],
  ],
  [
    'systems',
    'Design systems',
    'Design Systems & Platforms',
    'Build accessible components, plan migrations and guide adoption.',
    ['layout', 'dom', 'react', 'systems', 'studio', 'production', 'architecture', 'team', 'leadership'],
  ],
  [
    'creative',
    'Creative technology',
    'Creative Technology',
    'Turn an interaction idea into a prototype and test it with people.',
    ['layout', 'dom', 'react', 'studio', 'systems', 'workflow', 'growth', 'capstone'],
  ],
  [
    'marketing',
    'Web & marketing',
    'Web & Marketing Technology',
    'Manage web publishing, test growth ideas and own the launch.',
    ['growth', 'team', 'production', 'vercel', 'systems', 'architecture', 'field', 'strategy'],
  ],
  [
    'delivery',
    'AI & customer delivery',
    'AI & Customer Delivery',
    'Scope a pilot, integrate a service and show what works to a customer.',
    ['field', 'data', 'workflow', 'team', 'production', 'architecture', 'vercel', 'strategy'],
  ],
  [
    'management',
    'Engineering management',
    'Engineering Management',
    'Practice team decisions, stakeholder updates and platform tradeoffs.',
    ['leadership', 'team', 'strategy', 'architecture', 'production', 'workflow', 'growth', 'field'],
  ],
].map(([id, label, title, goal, ids]) => ({
  id,
  label,
  title,
  goal,
  modules: ids.map((id) => byUnit[id]),
  lessons: ids.flatMap((id) => byUnit[id].lessons),
}))
