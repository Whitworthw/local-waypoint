'use strict'
// Check the coding problems: fields, sample solutions in Node and python3, and speed.
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const path = require('node:path')

const text = ['id', 'title', 'js', 'py']
const levels = { 1: [8, 15], 2: [15, 25], 3: [25, 45] }
const snake = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()
// Plain data in, nodes for the solution, plain data out. course/judge.js does the same in the browser.
const nodes = `
class TreeNode{constructor(val=0,left=null,right=null){this.val=val;this.left=left;this.right=right}}
class ListNode{constructor(val=0,next=null){this.val=val;this.next=next}}
const toTree=a=>{if(!a||!a.length)return null;const root=new TreeNode(a[0]);const q=[root];let i=1;for(const n of q){if(i>=a.length)break;for(const side of ['left','right']){if(i<a.length){const v=a[i++];if(v!==null){n[side]=new TreeNode(v);q.push(n[side])}}}}return root}
const fromTree=t=>{const out=[];const q=[t];for(const n of q){if(n){out.push(n.val);q.push(n.left,n.right)}else out.push(null)}while(out.length&&out.at(-1)===null)out.pop();return out}
const toList=a=>{let h=null;for(let i=a.length-1;i>=0;i--)h=new ListNode(a[i],h);return h}
const fromList=n=>{const out=[];for(;n&&out.length<1e6;n=n.next)out.push(n.val);return out}
const into=(v,t)=>t==='tree'?toTree(v):t==='list'?toList(v):t.endsWith('[]')&&/tree|list/.test(t)?v.map(x=>into(x,t.slice(0,-2))):v
const from=(v,t)=>t==='tree'?fromTree(v):t==='list'?fromList(v):t?.endsWith('[]')&&/tree|list/.test(t)?v.map(x=>from(x,t.slice(0,-2))):v===undefined?null:v
`
function runJS(p, argsList) {
  const body = p.cls
    ? `return cases.map(ops=>{let o;return ops.map(([m,...a],i)=>{if(!i){o=new ${p.cls}(...a);return null}const r=o[m](...a);return r===undefined?null:r})})`
    : `const kinds=${JSON.stringify(p.params.map((x) => x[1]))};return cases.map(a=>from(${p.fn}(...a.map((v,i)=>into(v,kinds[i]))),${JSON.stringify(p.out)}))`
  return new Function('cases', nodes + p.js + '\n' + body)(JSON.parse(JSON.stringify(argsList)))
}
const python = `
import sys, json, time
from collections import deque
sys.setrecursionlimit(20000)
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val; self.left = left; self.right = right
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val; self.next = next
def to_tree(a):
    if not a: return None
    root = TreeNode(a[0]); q = deque([root]); i = 1
    while q and i < len(a):
        n = q.popleft()
        for side in ('left', 'right'):
            if i < len(a):
                if a[i] is not None:
                    c = TreeNode(a[i]); setattr(n, side, c); q.append(c)
                i += 1
    return root
def from_tree(t):
    out = []; q = deque([t])
    while q:
        n = q.popleft()
        if n: out.append(n.val); q.append(n.left); q.append(n.right)
        else: out.append(None)
    while out and out[-1] is None: out.pop()
    return out
def to_list(a):
    h = None
    for v in reversed(a): h = ListNode(v, h)
    return h
def from_list(n):
    out = []
    while n and len(out) < 1000000: out.append(n.val); n = n.next
    return out
def into(v, t):
    if t == 'tree': return to_tree(v)
    if t == 'list': return to_list(v)
    if t.endswith('[]') and ('tree' in t or 'list' in t): return [into(x, t[:-2]) for x in v]
    return v
def back(v, t):
    if t == 'tree': return from_tree(v)
    if t == 'list': return from_list(v)
    if t and t.endswith('[]') and ('tree' in t or 'list' in t): return [back(x, t[:-2]) for x in v]
    return v
out = {}
for p in json.load(sys.stdin):
    ns = {'TreeNode': TreeNode, 'ListNode': ListNode}
    try:
        exec(p['py'], ns)
        res = []
        start = time.process_time()
        for args in p['cases']:
            if p['cls']:
                o = None; r = []
                for i, (m, *a) in enumerate(args):
                    if i == 0: o = ns[p['cls']](*a); r.append(None)
                    else: r.append(getattr(o, m)(*a))
                res.append(r)
            else:
                res.append(back(ns[p['fn']](*[into(v, t) for v, t in zip(args, p['kinds'])]), p['out']))
        out[p['id']] = {'res': res, 'ms': round((time.process_time() - start) * 1000)}
    except Exception as e:
        out[p['id']] = {'error': repr(e)}
print(json.dumps(out))
`
const stable = (v) => JSON.stringify(v)
function same(p, got, want, args) {
  if (p.valid) return new Function('return (' + p.valid + ')')()(got, args, want)
  if (p.compare === 'close') {
    const near = (a, b) =>
      Array.isArray(a)
        ? a.length === b.length && a.every((x, i) => near(x, b[i]))
        : typeof a === 'number'
          ? Math.abs(a - b) < 1e-5
          : a === b
    return near(got, want)
  }
  if (p.compare === 'order' || p.compare === 'deep') {
    const norm = (v) =>
      v.map((x) => stable(p.compare === 'deep' && Array.isArray(x) ? [...x].map(stable).sort() : x)).sort()
    return stable(norm(got)) === stable(norm(want))
  }
  return stable(got) === stable(want)
}
function check(list, { patterns }) {
  const problems = []
  const say = (p, m) => problems.push(p.id + ': ' + m)
  const usable = []
  for (const p of list) {
    try {
      for (const k of text) assert.ok(typeof p[k] === 'string' && p[k], k)
      assert.match(p.id, /^[a-z0-9]+(-[a-z0-9]+)*$/)
      assert.ok(
        patterns.some((x) => x.id === p.pattern),
        'pattern',
      )
      assert.ok(
        p.minutes >= levels[p.level][0] && p.minutes <= levels[p.level][1],
        'minutes do not fit the level',
      )
      assert.ok(p.prompt.length >= 1 && p.prompt.length <= 4, 'prompt')
      assert.ok(p.limits.length >= 1, 'limits')
      assert.ok(p.cases.length >= 5, 'at least 5 cases')
      assert.ok(p.show >= 1 && p.show < p.cases.length, 'show')
      assert.equal(p.hints.length, 3, 'three hints')
      assert.ok(p.ask.filter((a) => a[2]).length >= 2 && p.ask.some((a) => !a[2]), 'ask')
      assert.ok(p.cost.time && p.cost.space && p.cost.why, 'cost')
      assert.equal(p.follow.length, 2, 'follow')
      assert.ok(p.cls ? p.methods[0][0] === 'constructor' : p.fn && p.params && p.out, 'signature')
      if (p.level > 1 && !p.cls) assert.ok(p.big, 'big')
      const words = stable([p.title, p.prompt, p.limits, p.ask, p.hints, p.follow, p.cost.why])
      assert.ok(!/—|[a-z]'[a-z]/.test(words), 'use ’ and no long dashes')
      const args = p.cases.map((c) => c[0])
      runJS(p, args).forEach((got, i) => {
        if (!same(p, got, p.cases[i][1], args[i]))
          say(p, 'js case ' + i + ' gives ' + stable(got) + ', expected ' + stable(p.cases[i][1]))
      })
      let big
      if (p.big) {
        big = new Function('return (' + p.big + ')()')()
        // Processor time and the best of three, so that other programs don’t disturb the result
        const cost = () => {
          const start = process.cpuUsage()
          const [want] = runJS(p, [big])
          const { user, system } = process.cpuUsage(start)
          return [want, Math.round((user + system) / 1000)]
        }
        let [want, ms] = cost()
        for (let i = 0; i < 2 && ms > 500; i++) ms = Math.min(ms, cost()[1])
        big = [big, want]
        if (ms > 500) say(p, 'js needs ' + ms + ' ms for the big case. Keep it under 500.')
      }
      usable.push([p, big])
    } catch (e) {
      say(p, e.message.split('\n')[0])
    }
  }
  const input = usable.map(([p, big]) => ({
    id: p.id,
    py: p.py,
    cls: p.cls || '',
    fn: p.fn ? snake(p.fn) : '',
    kinds: p.params?.map((x) => x[1]),
    out: p.out,
    cases: [
      ...p.cases.map((c) => (p.cls ? c[0].map(([m, ...a]) => [snake(m), ...a]) : c[0])),
      ...(big ? [big[0]] : []),
    ],
  }))
  const run = spawnSync('python3', ['-c', python], { input: JSON.stringify(input), maxBuffer: 1e9 })
  if (run.status !== 0)
    return {
      problems: [...problems, 'python3: ' + run.stderr.toString().slice(-600)],
      count: usable.length,
    }
  const results = JSON.parse(run.stdout)
  for (const [p, big] of usable) {
    const r = results[p.id]
    if (r.error) {
      say(p, 'python ' + r.error)
      continue
    }
    if (r.ms > 2500) say(p, 'python needs ' + r.ms + ' ms')
    p.cases.forEach((c, i) => {
      if (!same(p, r.res[i], c[1], c[0]))
        say(p, 'python case ' + i + ' gives ' + stable(r.res[i]) + ', expected ' + stable(c[1]))
    })
    if (big && !same(p, r.res.at(-1), big[1], big[0])) say(p, 'python differs from js on the big case')
  }
  return { problems, count: usable.length }
}
if (require.main === module) {
  const bank = require('../course/bank/index.js')
  const args = process.argv.slice(2)
  let list = bank.problems
  if (args[0] === '--id') list = list.filter((p) => p.id === args[1])
  else if (args[0]) list = require(path.resolve('course/bank', args[0])).default
  const { problems, count } = check(list, bank)
  for (const p of problems) console.error(p)
  const by = Object.groupBy(list, (p) => p.pattern + ' ' + p.level)
  console.log(
    count +
      ' of ' +
      list.length +
      ' problems run. ' +
      Object.entries(by)
        .map(([k, v]) => k + ': ' + v.length)
        .join(', '),
  )
  process.exitCode = problems.length ? 1 : 0
}
module.exports = { check, same, nodes }
