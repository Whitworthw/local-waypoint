'use strict'
// Random Python expressions for tests/check-python.cjs --fuzz. The same seed gives the same expressions.
module.exports = function expressions(seed, count) {
  let state = seed >>> 0
  const random = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const under = (n) => Math.floor(random() * n)
  const pick = (a) => a[under(a.length)]
  const many = (f, max = 5) => Array.from({ length: under(max + 1) }, f)
  const chars = 'aabbccABC xyz  019_-.,;\\n\\té'
    .match(/\\.|[\s\S]/g)
    .concat(['ß', '😀', "'", '"', 'İ', '²'])
  const digits = (n) => Array.from({ length: n }, () => under(10)).join('')

  const int = () =>
    pick([
      () => under(4),
      () => under(20) - 10,
      () => under(1000) - 500,
      () => `${pick(['', '-'])}1${digits(under(30))}`,
      () => pick(['2**53', '-2**53', '2**53+1', '2**63', '2**31', '-2**31', '2**32', '10**18']),
    ])()
  const small = () => under(9) - 3
  const float = () =>
    pick([
      () => `${under(100) - 50}.${digits(1 + under(3))}`,
      () => `${under(10)}.0`,
      () =>
        pick([
          '0.1',
          '0.5',
          '1.5',
          '2.5',
          '-0.0',
          '1e16',
          '1e22',
          '1e-5',
          '1.1e300',
          '5e-324',
          "float('inf')",
          "float('-inf')",
          '123456789.125',
          '0.000123',
        ]),
      () => `${under(10)}.${digits(16)}e${under(40) - 20}`,
    ])()
  const number = () => pick([int, int, float, () => pick(['True', 'False'])])()
  const plain = () => `'${many(() => pick([...'abcXYZ 019_-']), 6).join('')}'`
  const str = () => {
    const s = many(() => pick(chars), 8).join('')
    return "'" + s.replace(/'/g, "\\'") + "'"
  }
  const words = () => `[${many(str, 4).join(', ')}]`
  const paren = (x) => `(${x})`
  const atom = () => pick([number, number, str, () => 'None', () => `(${int()}, ${str()})`])()
  const value = (depth = 0) =>
    depth > 1
      ? atom()
      : pick([atom, atom, () => list(depth + 1), () => tuple(depth + 1), () => dict(depth + 1), set])()
  const list = (depth = 0) =>
    pick([
      () => `[${many(int, 6).join(', ')}]`,
      () => `[${many(number, 6).join(', ')}]`,
      () => `[${many(str).join(', ')}]`,
      () => `[${many(() => value(depth)).join(', ')}]`,
      () => `[${many(() => `(${under(3)}, ${pick([int, str])()})`).join(', ')}]`,
    ])()
  const tuple = (depth = 0) =>
    `(${many(() => value(depth), 3)
      .map((x) => x + ', ')
      .join('')})`
  const dict = (depth = 0) =>
    `{${many(() => `${pick([small, str, float, () => `(${small()}, ${small()})`])()}: ${value(depth)}`, 4).join(', ')}}`
  // Python shows sets of text in a random order, so sets hold small ints, and are sorted where the order could differ.
  const set = () =>
    pick([
      () => `{${[under(8), ...many(() => under(8), 4)].join(', ')}}`,
      () => 'set()',
      () => `frozenset([${many(() => under(8), 4).join(', ')}])`,
    ])()
  const numbers = () => `[${many(pick([number, () => `(${under(5)}, ${under(5)})`]), 8).join(', ')}]`
  const width = () => pick(['', '', under(14)])
  const spec = () =>
    pick([
      () =>
        `${pick(['', '', '<', '>', '^', '=', '*<', '0>', '_^', '*='])}${pick(['', '', '+', '-', ' '])}${pick(['', '', '', '#'])}${pick(['', '', '0'])}${width()}${pick(['', '', '', ',', '_'])}${pick(['', '', '.0', '.1', '.2', '.3', '.10'])}${pick(['', '', 'd', 'f', 'e', 'g', '%', 'x', 'b', 'o', 'X', 's', 'G', 'E', 'n', 'c'])}`,
    ])()
  const call = (f, ...a) => `${f}(${a.join(', ')})`
  const slice = () =>
    `[${pick(['', small()])}:${pick(['', small()])}${pick(['', '', `:${pick([-3, -2, -1, 1, 2, 3])}`])}]`
  const bounds = () => pick(['', '', `, ${small()}`, `, ${small()}, ${small()}`])

  const kinds = {
    arithmetic: () =>
      `${paren(number())} ${pick(['+', '-', '*', '/', '//', '%', '//', '%'])} ${paren(number())}`,
    power: () =>
      `${paren(pick([small, float])())} ** ${paren(pick([small, small, () => pick(['0.5', '-0.5', '2.0', '1.5', '-1'])])())}`,
    bits: () =>
      pick([
        () => `${paren(int())} ${pick(['&', '|', '^'])} ${paren(int())}`,
        () => `${paren(int())} ${pick(['<<', '>>'])} ${under(70)}`,
        () => `~${paren(int())}`,
      ])(),
    divmod: () => call('divmod', number(), number()),
    compare: () => `${paren(value())} ${pick(['<', '>', '<=', '>=', '==', '!='])} ${paren(value())}`,
    numbers: () => `${paren(number())} ${pick(['<', '>', '<=', '>=', '==', '!='])} ${paren(number())}`,
    round: () =>
      pick([
        () => call('round', number(), small()),
        () => call('round', float()),
        () => call('int', float()),
        () => call('round', `${under(1000)}.${digits(3)}5`, under(5)),
        () => call('round', int(), -under(5)),
      ])(),
    convert: () =>
      pick([
        () => call(pick(['int', 'float']), str()),
        () => call('int', `'${pick(['', '-', '+', ' '])}${digits(1 + under(20))}'`),
        () =>
          call(
            'int',
            `'${pick(['1f', '0x1F', '777', '0b101', 'zz', '12', '0o17'])}'`,
            pick([0, 2, 8, 10, 16, 36]),
          ),
        () => call('float', `'${float().replace(/float|[()']/g, '')}'`),
        () => call('str', number()),
        () => call('bool', value()),
        () => call('list', value()),
        () => call('tuple', value()),
        () => call('dict', value()),
        () => call('sorted', call('set', numbers())),
      ])(),
    base: () => call(pick(['hex', 'bin', 'oct', 'abs', 'hash']), pick([int, int, number])()),
    pow3: () => call('pow', int(), pick([small, int])(), int()),
    format: () => call('format', pick([number, number, str])(), `'${spec()}'`),
    fstring: () =>
      `f'{${paren(pick([number, () => plain().replace(/'/g, '"'), () => `(${int()}, None)`])())}${pick(['', '!r', '!s', '!a'])}${pick(['', ':' + spec()])}}'`,
    percent: () =>
      `'%${pick(['', '', '-', '+', ' ', '0', '#', '-0'])}${width()}${pick(['', '', '.0', '.2', '.5'])}${pick([...'dixXoeEfFgGsrc%'])}' % ${paren(pick([number, number, atom])())}`,
    dotformat: () =>
      `'${pick(['{}', '{0}', '{:>5}', '{!r}', '{:.2f}', '{0!s:^9}', '{} {}', '{1} {0}', '{a}', '{0[0]}', '{{{}}}', '{:{}}', '{0} {}', '{'])}'.format(${many(atom, 3).join(', ')})`,
    text1: () =>
      `${str()}.${pick('upper lower title capitalize swapcase casefold strip lstrip rstrip split rsplit splitlines isalpha isdigit isalnum isspace isupper islower istitle isnumeric isdecimal isidentifier isprintable isascii'.split(' '))}()`,
    text2: () =>
      `${str()}.${pick('find rfind count index rindex startswith endswith'.split(' '))}(${pick([str, () => `'${pick(chars).replace("'", "\\'")}'`])()}${bounds()})`,
    text3: () =>
      `${str()}.${pick('split rsplit partition rpartition strip lstrip rstrip removeprefix removesuffix'.split(' '))}(${str()})`,
    text4: () =>
      pick([
        () => `${str()}.${pick(['split', 'rsplit'])}(${pick(['None', "' '", "'a'", "'b'"])}, ${small()})`,
        () => `${str()}.replace(${str()}, ${str()}${pick(['', `, ${small()}`])})`,
        () => `${str()}.${pick(['center', 'ljust', 'rjust'])}(${under(14)}${pick(['', ", '*'"])})`,
        () => `${str()}.zfill(${under(12)})`,
        () => `${str()}.join(${pick([words, words, str, list])()})`,
        () => `${str()}.expandtabs(${under(6)})`,
      ])(),
    textOps: () =>
      pick([
        () => `${str()}${slice()}`,
        () => `${str()}[${small()}]`,
        () => `${str()} + ${atom()}`,
        () => `${str()} * ${small()}`,
        () => `${str()} in ${paren(pick([str, value])())}`,
        () => call('repr', str()),
        () => call('ascii', str()),
        () => call(pick(['len', 'sorted', 'list', 'max', 'min', 'set.__len__ and len']), str()),
        () => call('list', call('map', 'ord', str())),
      ])(),
    listOps: () =>
      pick([
        () => `${list()}${slice()}`,
        () => `${list()}[${small()}]`,
        () => `${list()} + ${list()}`,
        () => `${list()} * ${small()}`,
        () => `${paren(value())} in ${list()}`,
        () => `${list()}.index(${atom()}${bounds()})`,
        () => `${list()}.count(${atom()})`,
      ])(),
    sort: () =>
      call(
        'sorted',
        list() +
          pick([
            '',
            '',
            ', reverse=True',
            ', key=str',
            ', key=lambda x: str(x)[::-1]',
            ', key=repr, reverse=True',
          ]),
      ),
    reduceList: () =>
      call(
        pick(['sum', 'max', 'min', 'len', 'any', 'all', 'set.__len__ and sorted', 'list']),
        pick([list, list, tuple, set])(),
      ),
    largest: () =>
      pick([
        () => call(pick(['max', 'min']), value(), value()),
        () => call(pick(['max', 'min']), list(), pick(['key=str', 'default=0', 'key=lambda x: 0'])),
      ])(),
    pairs: () =>
      pick([
        () => call('list', call('zip', list(), pick([list, str])())),
        () => call('list', call('enumerate', list(), small())),
        () => call('dict', call('zip', words(), list())),
        () => call('list', call('reversed', pick([list, tuple, dict])())),
        () => call('list', call('range', small(), under(20), pick([-3, -2, -1, 1, 2, 3])) + slice()),
      ])(),
    dictOps: () =>
      pick([
        dict,
        () => `${dict()} | ${dict()}`,
        () => `${dict()} == ${dict()}`,
        () => `${dict()}.get(${pick([small, str, value])()})`,
        () => `${dict()}[${pick([small, str, value])()}]`,
        () => `list(${dict()}.${pick(['keys', 'values', 'items'])}())`,
        () => `${paren(value())} in ${dict()}`,
        () => `${dict()}.pop(${small()}${pick(['', ', None'])})`,
        () => call('len', dict()),
      ])(),
    setOps: () =>
      pick([
        () => `${set()} ${pick(['&', '|', '-', '^', '<', '<=', '>', '>=', '==', '!='])} ${set()}`,
        () =>
          `${set()}.${pick('union intersection difference symmetric_difference issubset issuperset isdisjoint'.split(' '))}(${pick([numbers, set, set])()})`,
        () => `${paren(value())} in ${set()}`,
        () => call('sorted', call('set', `[${many(() => under(500) - 250, 12).join(', ')}]`)),
        () => call('len', call('set', list())),
      ])(),
    counter: () =>
      pick([
        () => call('Counter', str()) + '.most_common()',
        () =>
          `${call('Counter', str())} ${pick(['+', '-', '&', '|', '<=', '=='])} ${call('Counter', str())}`,
        () => call('Counter', list()),
        () => `sorted(${call('Counter', str())}.items())`,
      ])(),
    deque: () =>
      pick([
        () => call('deque', list(), pick([under(5), 'None'])),
        () => `rotated(${list()}, ${small()})`,
        () => `deque(${list()})[${small()}]`,
      ])(),
    bisect: () =>
      call(pick(['bisect_left', 'bisect_right']), `sorted([${many(small, 8).join(', ')}])`, small()),
    heap: () =>
      pick([
        () => `heaped(${list()})`,
        () => call(pick(['nlargest', 'nsmallest']), small(), list()),
        () => `pushed(${list()})`,
      ])(),
    iter: () =>
      'list(' +
      pick([
        () => call('permutations', list() + '[:4]', pick([small(), 'None'])),
        () => call('combinations', list() + '[:5]', small()),
        () => call('combinations_with_replacement', list() + '[:4]', under(4)),
        () => call('product', list() + '[:3]', list() + '[:3]'),
        () => call('accumulate', `[${many(number).join(', ')}]`),
        () => call('chain', list(), str()),
        () =>
          call(
            'islice',
            list(),
            pick([under(4), `${under(4)}, ${under(8)}`, `${under(4)}, None, ${1 + under(3)}`]),
          ),
        () => call('zip_longest', list(), str()),
        () => call('pairwise', list()),
        () => call('batched', list(), 1 + under(3)),
        () => call('map', 'str', list()),
      ])() +
      ')',
    group: () => `[(k, len(list(g))) for k, g in groupby(${pick([list, str])()})]`,
    math: () =>
      call(
        'math.' +
          pick(['floor', 'ceil', 'trunc', 'sqrt', 'isqrt', 'fabs', 'frexp', 'ulp', 'isfinite', 'modf']),
        number(),
      ),
    math2: () =>
      pick([
        () =>
          call(
            'math.' +
              pick([
                'gcd',
                'lcm',
                'comb',
                'perm',
                'copysign',
                'fmod',
                'isclose',
                'hypot',
                'remainder',
                'nextafter',
              ]),
            number(),
            number(),
          ),
        () => call('math.hypot', ...many(float, 4)),
        () => call('math.dist', `[${float()}, ${float()}]`, `[${float()}, ${float()}]`),
        () => call('math.' + pick(['fsum', 'prod']), `[${many(number).join(', ')}]`),
      ])(),
    sums: () => call('sum', `[${many(number, 7).join(', ')}]`),
    json: () =>
      pick([
        () => call('json.dumps', value()),
        () => call('json.dumps', value(), `indent=${under(3)}`),
        () => `json.loads(json.dumps(${pick([list, dict])()}))`,
        () =>
          call(
            'json.loads',
            `'${pick(['[1, 2]', '{"a": 1}', '"x"', '1.50', '[1,]', '{"a" 1}', '[1 2]', '-', '-5e3', 'tru', '[[], {}]', ' 7 ', '{"a": [1, {"b": null}]}'])}${pick(['', '', '', ' ', ']', 'x'])}'`,
          ),
      ])(),
    stats: () =>
      call(
        pick(['mean', 'median', 'mode', 'pvariance', 'variance', 'stdev', 'pstdev', 'fmean']),
        `[${many(pick([() => under(50), () => `${under(50)}.${digits(2)}`]), 7).join(', ')}]`,
      ),
    regex: () => {
      const piece = () =>
        pick([
          'a',
          'b',
          '.',
          '\\d',
          '\\w',
          '\\s',
          '[ab]',
          '[^a]',
          '[a-c]',
          '\\b',
          '^',
          '$',
          '(a)',
          '(b|c)',
          '(?:ab)',
          '\\W',
          '\\D',
          '[\\w-]',
          'x',
          '(?=a)',
          '(?!b)',
          '(?<=a)',
          '\\1',
          ')',
          '(',
        ])
      const p = Array.from(
        { length: 1 + under(4) },
        () => piece() + pick(['', '', '', '*', '+', '?', '*?', '+?', '{2}', '{1,2}', '{,1}', '|']),
      ).join('')
      const s =
        "'" +
        many(() => pick(['a', 'b', 'c', 'x', '1', ' ', '-', 'é', '\\n', 'aa', 'ab']), 7).join('') +
        "'"
      return pick([
        () => `re.findall(r'${p}', ${s})`,
        () => `re.sub(r'${p}', '<>', ${s})`,
        () => `re.split(r'${p}', ${s})`,
        () => `found(re.${pick(['search', 'match', 'fullmatch'])}(r'${p}', ${s}))`,
        () => `[m.span() for m in re.finditer(r'${p}', ${s})]`,
      ])()
    },
    dates: () => {
      const d = () => `date(${1990 + under(60)}, ${1 + under(12)}, ${1 + under(29)})`
      const t = () =>
        `timedelta(days=${small()}, hours=${pick([small(), '1.5'])}, minutes=${under(200)}, seconds=${under(100)})`
      return pick([
        () => `${d()} - ${d()}`,
        () => `${d()} + ${t()}`,
        () => `${t()} ${pick(['+', '-', '/', '//', '%', '<', '=='])} ${t()}`,
        () => `str(${t()} * ${pick([small(), '0.5'])})`,
        () => `${d()}.strftime('%a %d %b %Y %j %w')`,
        () => `${d()}.weekday()`,
        () => `str(datetime.combine(${d()}, time(${under(24)}, ${under(60)})) - ${t()})`,
      ])()
    },
  }
  const names = Object.keys(kinds)
  return Array.from({ length: count }, () => kinds[pick(names)]())
}
module.exports.setup = `import math, json, re
from collections import *
from itertools import *
from bisect import *
from heapq import *
from statistics import *
from datetime import *
def rotated(a, n):
    d = deque(a)
    d.rotate(n)
    return d
def heaped(a):
    heapify(a)
    return a
def pushed(a):
    h = []
    for x in a: heappush(h, x)
    return h, [heappop(h) for _ in a]
def found(m):
    return m and (m.group(), m.groups(), m.span(), m.lastindex)
`
