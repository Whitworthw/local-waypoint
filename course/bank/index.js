// Coding problems for the problem bank and the interview room. docs/problems.md explains the format.
import basics from './basics.js'
import structures from './structures.js'
import choices from './choices.js'

// The order is the order to learn them in.
export const patterns = [
  ['lookup', 'Lookup tables', 'Remember what you’ve seen, so you never search twice.', 'code-pairs'],
  ['pointers', 'Two pointers', 'Walk from two places at once.', 'pat-list'],
  ['window', 'Sliding window', 'Keep a stretch valid while it moves.', 'code-window'],
  ['stack', 'Stacks', 'The last one opened is the first one closed.', 'code-stack'],
  ['search', 'Binary search', 'Halve what’s left with every question.', 'code-binary'],
  ['linked', 'Linked lists', 'Change links, not values.', 'pat-list'],
  ['trees', 'Trees', 'Ask each child, then combine the answers.', 'code-tree'],
  ['graphs', 'Graphs', 'Visit everything once, in the right order.', 'code-graph'],
  ['heaps', 'Heaps & top results', 'Always have the smallest or largest at hand.', 'pat-heap'],
  ['intervals', 'Intervals & greedy', 'Sort first, then take the best next step.', 'code-intervals'],
  ['backtrack', 'Backtracking', 'Choose, go deeper, undo.', 'pat-choose'],
  ['dynamic', 'Dynamic programming', 'Build an answer from smaller answers.', 'pat-coins'],
  ['grids', 'Grids, math & text', 'Careful indexes and small rules.', 'pat-grid'],
  ['design', 'Design a class', 'Pick the data structure that makes each call cheap.', 'code-cache'],
].map(([id, title, idea, lesson]) => ({ id, title, idea, lesson }))
export const levels = ['Warm-up', 'Standard', 'Hard']

export const snake = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()
const pyTypes = {
  number: 'int',
  string: 'str',
  boolean: 'bool',
  tree: 'TreeNode | None',
  list: 'ListNode | None',
  void: 'None',
}
const pyType = (t) => (t.endsWith('[]') ? 'list[' + pyType(t.slice(0, -2)) + ']' : pyTypes[t] || t)
const jsType = (t) => ({ tree: 'TreeNode | null', list: 'ListNode | null' })[t] || t
const nodes = {
  js: {
    tree: '// A TreeNode has val, left and right. A missing child is null.\n',
    list: '// A ListNode has val and next. The last next is null.\n',
  },
  py: {
    tree: '# A TreeNode has val, left and right. A missing child is None.\n',
    list: '# A ListNode has val and next. The last next is None.\n',
  },
}
// What the editor starts with.
export function starter(p, lang) {
  if (lang !== 'py') lang = lang === 'ts' ? 'ts' : 'js'
  if (p.cls) {
    const parts = p.methods.map(([name, params, out]) => {
      if (lang === 'py') {
        const list = ['self', ...params.map(([n, t]) => snake(n) + ': ' + pyType(t))].join(', ')
        return name === 'constructor'
          ? `    def __init__(${list}):\n        pass\n`
          : `    def ${snake(name)}(${list}) -> ${pyType(out)}:\n        pass\n`
      }
      const list = params.map(([n, t]) => (lang === 'ts' ? n + ': ' + jsType(t) : n)).join(', ')
      return `  ${name}(${list})${lang === 'ts' && out ? ': ' + jsType(out) : ''} {\n    \n  }\n`
    })
    return lang === 'py' ? `class ${p.cls}:\n${parts.join('\n')}` : `class ${p.cls} {\n${parts.join('')}}\n`
  }
  const kinds = [...new Set([...p.params.map(([, t]) => t), p.out])].filter((t) => nodes.js[t])
  const note = kinds.map((t) => nodes[lang === 'py' ? 'py' : 'js'][t]).join('')
  if (lang === 'py')
    return `${note}def ${snake(p.fn)}(${p.params.map(([n, t]) => snake(n) + ': ' + pyType(t)).join(', ')}) -> ${pyType(p.out)}:\n    pass\n`
  if (lang === 'ts')
    return `${note}function ${p.fn}(${p.params.map(([n, t]) => n + ': ' + jsType(t)).join(', ')}): ${jsType(p.out)} {\n  \n}\n`
  return `${note}function ${p.fn}(${p.params.map(([n]) => n).join(', ')}) {\n  \n}\n`
}
export const problems = [...basics, ...structures, ...choices]
export const problemById = Object.fromEntries(problems.map((p) => [p.id, p]))
