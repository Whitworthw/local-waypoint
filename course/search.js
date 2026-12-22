const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
export const shortcut = (key) => (mac ? '⌘ ' : 'Ctrl ') + key

// Every word has to appear somewhere in the lesson. Titles come first because
// Enter opens the first match.
export function search(lessons, query, moduleTitle) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const has = (text) => words.every((word) => text.toLowerCase().includes(word))
  const matches = lessons.filter((l) =>
    has([l.title, moduleTitle(l), l.task, l.why, l.example, l.challenge, ...l.steps].join(' ')),
  )
  const titled = matches.filter((l) => has(l.title))
  return [...titled, ...matches.filter((l) => !titled.includes(l))]
}

// Pages and coding problems that match. An exact page name goes first.
const pages = [
  ['room', 'Interview room', 'mock interview round timer scorecard'],
  ['problems', 'Coding problems', 'algorithms data structures practice python leetcode'],
  ['assist', 'Rounds with an AI assistant', 'ai coding interview copilot'],
  ['plan', 'Interview plan', 'job ad date schedule calendar'],
  ['stories', 'Story bank', 'behavioral star record voice'],
  ['quick', 'Micro tests', 'quiz cram'],
  ['playground', 'Playground', 'codepen sandbox'],
  ['arcade', 'Comet Coder', 'game math'],
  ['company', 'Runway', 'game company'],
  ['careers', 'Careers', 'roles jobs amazon apple google meta netflix'],
  ['how', 'How learning works here', 'adhd focus research'],
]
export function findPages(query, problems) {
  const text = query.trim().toLowerCase()
  if (text.length < 3) return []
  const words = text.split(/\s+/)
  const has = (s) => words.every((w) => s.toLowerCase().includes(w))
  return [
    ...pages
      .filter(([, title, more]) => has(title + ' ' + more))
      .map(([id, title]) => ({
        href: '#' + id,
        title,
        kind: 'Page',
        exact: title.toLowerCase().startsWith(text),
      })),
    ...problems
      .filter((p) => has(p.title))
      .slice(0, 6)
      .map((p) => ({ href: '#problems/' + p.id, title: p.title, kind: 'Coding problem' })),
  ].sort((a, b) => Number(!!b.exact) - Number(!!a.exact))
}
