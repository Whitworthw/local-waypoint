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
import scale from './scale.js'
import product from './product.js'
import models from './models.js'
import library from './library.js'
import motion from './motion.js'
import market from './market.js'
import cases from './cases.js'
import people from './people.js'
import behavioral from './behavioral.js'
import search from './job-search.js'
import typescript from './typescript.js'
import patterns from './patterns.js'
import pyprep from './pyprep.js'
import platforms from './platform.js'
import analysis from './analysis.js'
import backend from './backend.js'
import testing from './testing.js'
import assistants from './assistants.js'
import onboarding from './onboarding.js'
import peopleops from './peopleops.js'
import bizops from './bizops.js'
import program from './program.js'

const order = [
  'js',
  'data',
  'layout',
  'dom',
  'react',
  'typescript',
  'systems',
  'studio',
  'workflow',
  'testing',
  'assistants',
  'team',
  'production',
  'backend',
  'analysis',
  'vercel',
  'platform',
  'operate',
  'growth',
  'architecture',
  'field',
  'leadership',
  'strategy',
  'onboarding',
  'peopleops',
  'bizops',
  'program',
  'capstone',
  // Interview practice, added in 3.1.0. Add a module next to its topic, and keep the order of the others.
  'coding',
  'pyprep',
  'patterns',
  'utilities',
  'interfaces',
  'browser',
  'design',
  'scale',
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
  ...scale,
  ...product,
  ...models,
  ...library,
  ...motion,
  ...market,
  ...cases,
  ...people,
  ...behavioral,
  ...search,
  ...typescript,
  ...patterns,
  ...pyprep,
  ...platforms,
  ...analysis,
  ...backend,
  ...testing,
  ...assistants,
  ...onboarding,
  ...peopleops,
  ...bizops,
  ...program,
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
    'Learn it, build it, get hired',
    'Everything in order: engineering, design, data, operations, people and interviews.',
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
      'typescript',
      'systems',
      'workflow',
      'testing',
      'assistants',
      'team',
      'production',
      'vercel',
      'platform',
      'operate',
      'capstone',
      'onboarding',
      'coding',
      'patterns',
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
      'typescript',
      'systems',
      'studio',
      'testing',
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
      'assistants',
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
      'analysis',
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
      'analysis',
      'backend',
      'workflow',
      'assistants',
      'team',
      'production',
      'architecture',
      'vercel',
      'platform',
      'operate',
      'strategy',
      'onboarding',
      'cases',
      'models',
      'coding',
      'pyprep',
      'scale',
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
      'onboarding',
      'team',
      'strategy',
      'architecture',
      'production',
      'program',
      'workflow',
      'growth',
      'field',
      'people',
      'peopleops',
      'product',
      'design',
      'scale',
      'behavioral',
      'loop',
    ],
  ],
  [
    'backend',
    'Full-stack & back end',
    'Full-Stack & Back-End Engineering',
    'Build APIs, store data safely, test your work and pass the coding rounds.',
    [
      'js',
      'data',
      'typescript',
      'workflow',
      'backend',
      'analysis',
      'testing',
      'assistants',
      'production',
      'vercel',
      'platform',
      'operate',
      'architecture',
      'onboarding',
      'coding',
      'pyprep',
      'patterns',
      'utilities',
      'browser',
      'design',
      'scale',
      'behavioral',
      'loop',
    ],
  ],
  [
    'hr',
    'People & HR',
    'People & HR Operations',
    'Hire fairly, onboard well and handle the conversations that others avoid.',
    [
      'onboarding',
      'peopleops',
      'people',
      'leadership',
      'analysis',
      'program',
      'assistants',
      'behavioral',
      'loop',
    ],
  ],
  [
    'operations',
    'Business & operations',
    'Business & Operations',
    'Run a process with numbers, plan for peaks and stay calm in an incident.',
    [
      'onboarding',
      'bizops',
      'analysis',
      'program',
      'strategy',
      'leadership',
      'assistants',
      'field',
      'product',
      'cases',
      'behavioral',
      'loop',
    ],
  ],
  [
    'program',
    'Program & product planning',
    'Program & Product Planning',
    'Set goals, align teams, manage risk and write what gets decisions.',
    [
      'onboarding',
      'program',
      'team',
      'strategy',
      'analysis',
      'bizops',
      'leadership',
      'architecture',
      'assistants',
      'product',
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
