const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
export const shortcut = (key) => (mac ? '⌘ ' : 'Ctrl ') + key

// “Résumé” finds “resume”, and a straight apostrophe finds a curly one.
const plain = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '')
    .toLowerCase()
const alike = {
  js: 'javascript',
  ts: 'typescript',
  py: 'python',
  cv: 'resume',
  negotiation: 'negotiat',
  negotiating: 'negotiat',
  frontend: 'front-end',
  backend: 'back-end',
}
const wordsOf = (query) =>
  plain(query)
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (Object.hasOwn(alike, w) ? alike[w] : w))
// Short words such as “AI”, “HR” or “Go” only count as a whole word. Without that, they match almost everything.
const matcher = (query) => {
  const tests = wordsOf(query).map((word) => {
    if (word.length > 2) return (text) => text.includes(word)
    const whole = new RegExp('(^|[^a-z0-9])' + word.replace(/[^a-z0-9]/g, '\\$&') + '($|[^a-z0-9])')
    return (text) => whole.test(text)
  })
  return (text) => tests.length > 0 && tests.every((t) => t(text))
}

// The words next to each other and complete, as in “system design” or “star”.
const phrase = (query) => {
  const text = wordsOf(query)
    .join(' ')
    .replace(/[^a-z0-9 ]/g, '\\$&')
  const whole = new RegExp('(^|[^a-z0-9])' + text + '($|[^a-z0-9])')
  return (title) => whole.test(plain(title))
}

// All words of a lesson, prepared once, because every key press reads them all.
const texts = new WeakMap()
const textOf = (l, module) => {
  if (!texts.has(l))
    texts.set(l, plain([l.title, module, l.task, l.why, l.example, l.challenge, ...l.steps].join(' ')))
  return texts.get(l)
}

// Every word has to appear somewhere in the lesson. Titles come first because
// Enter opens the first match, then lessons from a module with that name.
export function search(lessons, query, moduleTitle) {
  const has = matcher(query)
  const whole = phrase(query)
  const matches = lessons.filter((l) => has(textOf(l, moduleTitle(l))))
  const rank = (l) => {
    const module = moduleTitle(l)
    if (whole(l.title)) return 0
    if (whole(module)) return 1
    if (has(plain(l.title))) return 2
    return has(plain(module)) ? 3 : has(plain(module + ' ' + l.title)) ? 4 : 5
  }
  return matches
    .map((l) => [rank(l), l])
    .sort((a, b) => a[0] - b[0])
    .map(([, l]) => l)
}

// Pages, modules and coding problems that match. An exact page name goes first.
const pages = [
  [
    'room',
    'Interview room',
    'mock interview round timer scorecard coding behavioral system design whiteboard',
  ],
  [
    'problems',
    'Coding problems',
    'algorithms data structures practice python javascript typescript leetcode dsa',
  ],
  ['assist', 'Rounds with an AI assistant', 'ai coding interview copilot agent'],
  ['plan', 'Interview plan', 'job ad description date schedule calendar study plan'],
  ['resume', 'Résumé check', 'resume cv curriculum vitae job ad keywords ats application cover letter'],
  ['stories', 'Story bank', 'behavioral star stories record voice tell me about yourself'],
  ['quick', 'Micro tests', 'quiz cram flashcards review 60-second check'],
  ['lab', 'Practice', 'javascript drills refresher'],
  ['playground', 'Playground', 'codepen sandbox editor'],
  ['arcade', 'Comet Coder', 'game arcade'],
  ['company', 'Runway', 'game company simulation'],
  ['careers', 'Careers', 'roles jobs amazon apple google meta netflix'],
  ['progress', 'Your progress', 'backup save load xp streak badges achievements'],
  ['saved', 'Saved', 'bookmarks notes'],
  ['how', 'How learning works here', 'adhd focus research'],
  [
    'about',
    'About and privacy',
    'license licenses legal delete erase data tracking contact open source bug report',
  ],
]
export function findPages(query, problems, units = []) {
  const text = wordsOf(query).join(' ')
  if (text.length < 2) return []
  const has = matcher(query)
  const whole = phrase(query)
  const named = (title) => {
    const t = plain(title)
    return t.startsWith(text) && !/[a-z0-9]/.test(t[text.length] || '')
  }
  const found = pages
    .filter(([, title, more]) => has(plain(title + ' ' + more)))
    .map(([id, title]) => ({
      href: '#' + id,
      title,
      kind: 'Page',
      exact: text.length > 2 && plain(title).startsWith(text),
    }))
  const modules = units
    .filter((u) => has(plain(u.title)))
    .sort((a, b) => whole(b.title) - whole(a.title))
    .slice(0, 4)
    .map((u) => ({
      href: '#learn/' + u.lessons[0].id,
      unit: u.id,
      title: u.title,
      kind: 'Module · ' + u.lessons.length + ' lessons',
      exact: named(u.title),
    }))
  const tasks =
    text.length < 3
      ? []
      : problems
          .filter((p) => has(plain(p.title)))
          .slice(0, 6)
          .map((p) => ({ href: '#problems/' + p.id, title: p.title, kind: 'Coding problem' }))
  const rank = (p) => (p.exact ? 0 : p.unit ? 1 : 2)
  return [...found, ...modules, ...tasks].sort((a, b) => rank(a) - rank(b))
}
