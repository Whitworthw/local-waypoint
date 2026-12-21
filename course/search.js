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
