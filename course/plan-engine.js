// The job ad reader and the day-by-day plan. Pure code without a page, so the tests run it in Node.
// Everything stays on this computer: an ad is only compared with the words in plan-data.js.
import { byUnit, lessonById, paths } from './catalog.js'
import { problems as bank, patterns } from './bank/index.js'
import { byModule, dueQuestions } from './quiz.js'
import { roleById } from './careers-data.js'
import {
  adRounds,
  assistMinutes,
  coders,
  corrections,
  decoys,
  everyone,
  gaps,
  headings,
  hints,
  lightCoding,
  roleRounds,
  roundTopics,
  roundNames,
  skills,
  titles,
} from './plan-data.js'

export const skillById = Object.fromEntries(skills.map((s) => [s.id, s]))
export const roundById = Object.fromEntries(adRounds.map((r) => [r.id, r]))
export const gapById = Object.fromEntries(gaps.map((g) => [g.id, g]))

// ---- Dates. A day is a text such as 2027-01-15, and day math never touches a clock,
// so daylight saving changes and time zones can't move it.
const pad = (n) => String(n).padStart(2, '0')
export const localDay = (at = Date.now()) => {
  const d = new Date(at)
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
}
const parts = (iso) => iso.split('-').map(Number)
export const dayNumber = (iso) => {
  const [y, m, d] = parts(iso)
  return Date.UTC(y, m - 1, d) / 86400000
}
export const isoDay = (n) => new Date(n * 86400000).toISOString().slice(0, 10)
export const validDay = (iso) =>
  /^\d{4}-\d{2}-\d{2}$/.test(iso || '') && Number.isFinite(dayNumber(iso)) && isoDay(dayNumber(iso)) === iso
// The first moment of a day here, in milliseconds. A local clock may skip midnight; Date moves on then.
export const startOf = (iso) => {
  const [y, m, d] = parts(iso)
  return new Date(y, m - 1, d).getTime()
}
export const weekday = (n) => (((n + 4) % 7) + 7) % 7
export const dateText = (iso, options = { weekday: 'long', month: 'long', day: 'numeric' }) => {
  const [y, m, d] = parts(iso)
  return new Date(y, m - 1, d, 12).toLocaleDateString('en-US', options)
}

// ---- Words
const quote = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
function compile(word) {
  const context = word.startsWith('~')
  const first = word.startsWith('^')
  let w = context || first ? word.slice(1) : word
  const exact = w.startsWith('=')
  if (exact) w = w.slice(1)
  const open = w.endsWith('*')
  if (open) w = w.slice(0, -1)
  const body = [...w]
    .map((c) => (c === ' ' ? '[\\s-]+' : c === '?' ? '[sz]' : c === '’' ? "[’']" : quote(c)))
    .join('')
  const start = first ? '^' : '(?<![\\p{L}\\p{N}_])'
  const pattern = `${start}${body}${open ? '[\\p{L}]*' : ''}(?![\\p{L}\\p{N}_]|[+#](?![\\p{L}\\p{N}]))`
  let re, any
  return {
    context,
    exact,
    size: w.length,
    // The longest plain piece. A text without it can’t have the word, and that check is much faster.
    key: (w.toLowerCase().match(/[a-z0-9]+/g) || ['']).reduce((a, b) => (b.length > a.length ? b : a)),
    // Made on first use, because hundreds of them would slow the start of the app.
    get re() {
      return (re ??= new RegExp(pattern, exact ? 'gu' : 'giu'))
    },
    get any() {
      return (any ??= new RegExp(pattern, 'giu'))
    },
  }
}
const lookup = new Map()
const enter = (word, target) => {
  if (!lookup.has(word)) lookup.set(word, Object.assign(compile(word), { targets: [] }))
  if (target) lookup.get(word).targets.push(target)
}
for (const w of decoys) enter(w)
for (const s of skills) for (const w of s.words) enter(w, s.id)
for (const g of gaps) for (const w of g.words) enter(w, g.id)
// The longest word wins its place in the text. A decoy beats a skill of the same length.
const allWords = [...lookup.values()].sort((a, b) => b.size - a.size || a.targets.length - b.targets.length)
const techIds = new Set([
  ...skills.filter((s) => /^(Code|Back end|Data|AI)$/.test(s.group)).map((s) => s.id),
  ...gaps
    .filter((g) => !['certificates', 'degree', 'clearance', 'employment-law', 'payroll'].includes(g.id))
    .map((g) => g.id),
])
const shouty = (line) => {
  const letters = line.replace(/[^\p{L}]/gu, '')
  return letters.length > 12 && letters.replace(/[^\p{Lu}]/gu, '').length / letters.length > 0.7
}
// Find every word in one line, longest first.
function scan(line) {
  const small = line.toLowerCase()
  const taken = []
  const free = (a, b) => !taken.some(([x, y]) => a < y && b > x)
  const waiting = []
  const found = []
  const caps = shouty(line)
  for (const w of allWords) {
    if (!small.includes(w.key)) continue
    for (const m of line.matchAll(caps ? w.any : w.re)) {
      const from = m.index
      const to = from + m[0].length
      if (!free(from, to)) continue
      if (w.targets.length && (w.context || (w.exact && caps))) {
        waiting.push({ w, from, to, text: m[0] })
        continue
      }
      taken.push([from, to])
      if (w.targets.length) found.push({ w, from, to, text: m[0] })
    }
  }
  // Short names such as Go, R and C need a neighbor that is clearly a tool.
  const tech = () => found.filter((f) => f.w.targets.some((t) => techIds.has(t)))
  for (let again = true; again;) {
    again = false
    for (const f of waiting) {
      if (f.used || !free(f.from, f.to)) continue
      // Two short names can vouch for each other, as in “Node/Express” or “Go, R”.
      const twins = waiting.filter(
        (o) => o !== f && o.w !== f.w && /^\p{Lu}/u.test(o.text) && /^\p{Lu}/u.test(f.text) && !caps,
      )
      if (!inContext(line, f, [...tech(), ...twins])) continue
      f.used = again = true
      taken.push([f.from, f.to])
      found.push(f)
    }
  }
  return found.sort((a, b) => a.from - b.from)
}
// Every skill named in a text that isn't an ad, such as a line of a résumé.
export const wordsIn = (line) => {
  const out = []
  for (const f of scan(line))
    for (const id of f.w.targets) out.push({ id, word: f.text.replace(/\s+/g, ' ') })
  return out
}
const glue = /^\s*(?:[,/|•·&+()]|and|or|and\/or|, and|, or|,\s*(?:and|or))\s*(?:some |also )?\s*\(?$/i
// A tool name in a list is followed by more of the list, not by the rest of a sentence.
const ends = /^\s*(?:[,/|;:.()&+·•]|$|(?:and|or|is|are|experience|skills)\b)/i
function inContext(line, f, tech) {
  const before = line.slice(0, f.from)
  const after = line.slice(f.to)
  for (const t of tech) {
    const between =
      t.to <= f.from ? line.slice(t.to, f.from) : f.to <= t.from ? line.slice(f.to, t.from) : ''
    if (glue.test(between) && ends.test(after)) return true
  }
  // Alone on its line, or alone after a label such as “Languages:”.
  if (/(^|:)\s*[-–•*·]?\s*$/.test(before) && /^\s*[.;]?\s*$/.test(after)) return true
  if (!/\p{Lu}/u.test(f.text))
    return /^(?:\s|-)(?:api|apis|language|framework|developer|library)\b/i.test(after)
  if (
    /\b(?:experience (?:with|in|using|writing)|knowledge of|proficien(?:t|cy) (?:in|with)|fluent in|fluency in|skilled in|familiar(?:ity)? with|written in|programming in|background in|services in|languages? like|languages? such as|such as|years of|years in|using|know|learn)\s+(?:modern\s+)?$/i.test(
      before,
    ) &&
    /^(?:[\s.,;)]|$)/.test(after)
  )
    return true
  return /^\s+(?:programming|language|developer|engineer|services?|microservices|backend|codebase|experience|framework)\b/i.test(
    after,
  )
}

// ---- Lines, headings and wording
const headingWords = Object.entries(headings).map(([kind, text]) => [
  kind,
  text
    .split('|')
    .sort((a, b) => b.length - a.length)
    .map((w) => (w.endsWith('*') ? quote(w.slice(0, -1)) + '\\w*' : quote(w)).replace(/’/g, "[’']?")),
])
const headingStart = headingWords.map(([kind, list]) => [
  kind,
  new RegExp(`^(?:the |your |our )?(?:${list.join('|')})\\s*(?::|\\(|–|—|$|\\?)`, 'i'),
])
const tidy = (line) =>
  line
    .replace(/[\u00a0\u2007\u202f]/g, ' ')
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/^[\s>*#_•·●▪◦‣–—-]+/, '')
    .replace(/[*_]{2,}/g, '')
    .replace(/\s+/g, ' ')
    .trim()
// Headings in the ad’s own words, such as “What we hope you have”. Only for short lines without a bullet.
const looseHeadings = [
  ['process', /\b(?:interview|hiring|selection|recruitment)s? (?:process|steps?|stages?|loop|rounds?)$/i],
  ['process', /^how (?:we|you[’']ll|our) .{0,20}(?:interview|hire|hiring)/i],
  [
    'nice',
    /^(?:we|it|you|what|things|some).{0,25}\b(?:love to see|nice|a plus|bonus|great if|even better)\b/i,
  ],
  ['nice', /^(?:bonus|preferred|desir)/i],
  ['skip', /^(?:compensation|benefits|perks|pay|salary|total rewards|what(?:[’']s| is) in it for you)\b/i],
  [
    'must',
    /^(?:ideal|we[’']d|skills|things) .{0,25}\b(?:background|candidate|profile|person|want|expect|hire)$/i,
  ],
  [
    'must',
    /^(?:you|what|things|who).{0,40}\b(?:have|need|needs|bring|fit|hope|know|are|looking for|expect)$/i,
  ],
  ['must', /^you.{0,20} (?:fit|match|thrive|succeed)\b.{0,25}$/i],
  [
    'work',
    /^(?:here[’']s what|what|how|your|things|you[’']ll|you[’']d|a day).{0,40}\b(?:do|doing|own|work|work on|like|responsible for|build|deliver|lead|make|impact|involves?|handle|(?:look|looks) like in (?:this|the) role)$/i,
  ],
]
function headingOf(line, bullet) {
  if (line.length > 90 && !/^.{2,45}:/.test(line)) return ''
  for (const kind of ['process', 'nice', 'skip', 'must', 'work', 'about']) {
    const re = headingStart.find(([k]) => k === kind)[1]
    if (re.test(line)) return kind
  }
  // “We’d want: 2 years in HR, …” has its heading in front.
  const start = /^([^:.,]{3,45}):\s/.exec(line)?.[1]
  if (!start && (bullet || line.length > 60 || /[.!]$/.test(line))) return ''
  const words = start || line.replace(/\s*[:?…]+$/, '')
  return looseHeadings.find(([, re]) => re.test(words))?.[0] || ''
}
// One entry for each line or sentence, with the section it stands in.
function sentences(ad) {
  const out = []
  let section = ''
  // “QUALIFICATIONS | A degree …” is a heading and its text on one line.
  const rows = ad
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .flatMap((row) => {
      const cut = row.indexOf(' | ')
      return cut > 0 && cut < 60 && headingOf(tidy(row.slice(0, cut)), false)
        ? [row.slice(0, cut), row.slice(cut + 3)]
        : [row]
    })
  for (const raw of rows) {
    const line = tidy(raw)
    if (!line) continue
    const bullet = /^\s*(?:[>*•·●▪◦‣–—-]|\d+[.)])\s/.test(raw)
    const safe = line.replace(/\b(e\.g|i\.e|etc|vs|incl|approx|B\.S|B\.A|M\.S)\.\s/gi, (m) =>
      m.replace(/\.\s$/, '.\u0001'),
    )
    const pieces = safe.split(/(?<=[.!?;])\s+(?=[\p{Lu}\p{N}(•])/u)
    for (const part of pieces) {
      const text = part.replace(/\u0001/g, ' ').trim()
      const kind = headingOf(text, bullet)
      // “Bonus: Docker.” in the middle of a paragraph only covers its own sentence.
      const inline = kind === 'nice' && pieces.length > 1
      if (kind && !inline) section = kind
      if (text)
        out.push({
          text,
          section: inline ? kind : section,
          heading: !!kind && /^[^:]{0,60}:?$/.test(text) && text.length < 70,
        })
    }
  }
  return out
}
const niceWords =
  /\b(?:a plus|big plus|is a bonus|bonus|nice[- ]to[- ]have|ideally|preferred|preferably|desirable|desired|would be (?:great|nice|helpful)|helpful|not required|isn[’']t required|advantageous|kudos|an? (?:\w+ )?advantage|an asset|optional|good to have|we don[’']t expect)\b/i
const mustWords =
  /\b(?:must|required|requires?|essential|mandatory|at least|minimum|you have|you[’']ve|proven|strong|solid|deep|expert|expertise|proficien\w+|fluent|\d+\s*\+?\s*(?:years|yrs))\b/i
// “React required, Vue a plus” and “React, ideally with Vue” each make only Vue optional.
function optional(line, f) {
  const m = niceWords.exec(line)
  if (!m) return false
  if (/^(?:ideally|preferably)$/i.test(m[0])) return f.from > m.index
  // “Knowledge of FMLA, calm, Spanish is an advantage” is only about the last part.
  const comma = line.lastIndexOf(', ', m.index)
  if (comma > 0 && f.to <= comma && !/\b(?:and|or)\b/.test(line.slice(comma, m.index)) && /^a/i.test(m[0]))
    return false
  const before = line
    .slice(0, m.index)
    .replace(/\b(?:not|isn[’']t) (?:required|essential)\b/gi, (x) => ' '.repeat(x.length))
  const firm = [...before.matchAll(/\b(?:must|required|essential)\b/gi)].pop()
  return !firm || f.from > firm.index
}
function denied(line, f) {
  const before = line.slice(0, f.from)
  const near = before
    .split(/[.;:!?]|, but | but /)
    .pop()
    .slice(-60)
  if (/\bnot (?:only|just)\b/i.test(near)) return false
  return /\b(?:no|without|don[’']t (?:need|use|expect|require)|do not (?:need|use|require)|doesn[’']t (?:need|require|use)|not (?:looking for|using|a)|never|won[’']t (?:need|use)|instead of|rather than|moved? (?:off|away from))\b[^,]*$/i.test(
    near,
  )
}

// ---- Title, role and seniority
const titleRe = titles.map(({ role, words }) => [
  role,
  words
    .sort((a, b) => b.length - a.length)
    .map((w) => ({
      w,
      re: new RegExp(`(?<![\\p{L}\\p{N}])${quote(w).replace(/ /g, '[\\s-]+')}s?(?![\\p{L}\\p{N}])`, 'iu'),
    })),
])
const otherPeople =
  /\b(?:with|to|and|our|the|by|from|alongside|between|for|of|including|like|support|supporting|partner(?:ing)?|other|across|manages?|hire|hiring|recruit(?:ing)?)\s+(?:\w+[\s,]+){0,3}$/i
function titleIn(line) {
  let best = null
  for (const [role, list] of titleRe)
    for (const { w, re } of list) {
      const m = re.exec(line)
      if (!m) continue
      const hit = { role, text: m[0], at: m.index, size: w.length }
      if (!best || hit.size > best.size || (hit.size === best.size && hit.at < best.at)) best = hit
    }
  return best
}
function findRole(lines, found) {
  const votes = {}
  const vote = (role, n, why) => {
    votes[role] ||= { n: 0, why: [] }
    votes[role].n += n
    if (why && !votes[role].why.includes(why)) votes[role].why.push(why)
  }
  lines.forEach(({ text, section }, i) => {
    const hit = titleIn(text)
    if (!hit || section === 'skip' || section === 'process') return
    const before = text.slice(0, hit.at)
    if (
      /\b(?:looking for|hiring|seeking|searching for|need|join us as|as|title:|position:|role:|job:|become)\s+(?:an?|our|the|your next)?\s*(?:[\w-]+\s+){0,3}$/i.test(
        before,
      ) &&
      !/\b(?:such|same|well) as\b/i.test(before)
    )
      vote(hit.role, 10, hit.text)
    else if (i < 4 && text.length < 110 && !otherPeople.test(before))
      vote(hit.role, i === 0 ? 14 : 9, hit.text)
    else if (!otherPeople.test(before)) vote(hit.role, 1)
  })
  const ids = new Set(found.map((f) => f.id))
  const points = {}
  for (const [role, list] of Object.entries(hints))
    points[role] = list.split(' ').filter((id) => ids.has(id)).length
  const titled = Object.keys(votes).some((r) => votes[r].n >= 5)
  // “Software engineer” alone can mean either side of the stack. The skills decide.
  if (
    votes.backend?.why.some((w) => /^software (?:engineer|developer)$/i.test(w)) &&
    points.frontend > points.backend + 1
  )
    vote('frontend', votes.backend.n + 1, 'more front-end than back-end skills')
  for (const [role, n] of Object.entries(points)) vote(role, titled ? n * 0.3 : n)
  const [first, second] = Object.entries(votes).sort((a, b) => b[1].n - a[1].n)
  if (!first || (!titled && (first[1].n < 3 || first[1].n === second?.[1].n)))
    return { role: '', why: '', sure: false }
  return {
    role: first[0],
    why: first[1].why[0] || 'the skills it lists',
    sure: titled,
  }
}
const levels = [
  ['intern', /\b(?:intern|internship|working student|apprentice(?:ship)?)\b/i],
  [
    'junior',
    /\b(?:junior|jr\.?|entry[- ]level|new grad(?:uate)?s?|early career|associate(?! director)|graduate (?:role|program|engineer))\b/i,
  ],
  ['lead', /\b(?:staff|principal|lead|head of|director|distinguished)\b/i],
  [
    'senior',
    /\b(?:senior|sr\.?|experienced)\b(?! (?:leaders?|leadership|stakeholders?|management|managers|executives?|engineers|colleagues|team|people|staff|members|partners))/i,
  ],
  [
    'mid',
    /\b(?:mid[- ]level|mid[- ]senior|intermediate|engineer ii|analyst ii|designer ii|developer ii|level ii)\b/i,
  ],
]
export const levelNames = {
  intern: 'Internship',
  junior: 'Entry level',
  mid: 'Mid level',
  senior: 'Senior',
  lead: 'Lead or staff',
}
function seniority(lines, role) {
  let years = 0
  let yearsText = ''
  for (const { text, section } of lines) {
    if (section === 'skip' || section === 'process' || section === 'about') continue
    for (const m of text.matchAll(
      /(\d{1,2})\)?\s*(?:\+|or more|plus)?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs?)\b['’]?(?=(.{0,70}))/gi,
    )) {
      if (/\b(?:old|ago|in business|anniversary|warranty|contract|vesting)\b/i.test(m[2])) continue
      if (
        !(section === 'must' && /\+/.test(m[0])) &&
        !/\b(?:experience|working|building|managing|leading|in|with|of|as|writing|running|designing|developing)\b/i.test(
          m[2],
        )
      )
        continue
      if (
        /\b(?:we|company|founded|for over|for more than)\b[^.]{0,30}$/i.test(text.slice(0, m.index)) &&
        !/experience/i.test(m[2])
      )
        continue
      if (+m[1] > years && +m[1] < 26) {
        years = +m[1]
        yearsText = (m[0] + m[2])
          .replace(/^(\d+)\)/, '$1')
          .replace(/^(.{0,60})(?:\s.*)?$/, '$1')
          .trim()
      }
    }
  }
  const titled = (text) => {
    const hit = titleIn(text)
    return hit && !otherPeople.test(text.slice(0, hit.at))
  }
  const tops = lines.slice(0, 4).filter((l, i) => l.text.length < 110 && (i === 0 || titled(l.text)))
  const named = lines.filter(
    (l) => /\b(?:as|looking for|hiring|seeking)\s+an?\b/i.test(l.text) && titleIn(l.text),
  )
  for (const { text } of [...tops, ...named]) {
    const hit = titleIn(text)
    const near = hit ? text.slice(Math.max(0, hit.at - 40), hit.at + hit.text.length + 25) : text
    for (const [level, re] of levels) {
      const m = re.exec(near)
      // “Lead” inside a title such as “engineering lead manager” says nothing new.
      if (m) return { level, years, why: m[0] }
    }
  }
  // Years say little about the level of a manager.
  if (!years || role === 'manager') return { level: '', years, why: yearsText }
  return {
    level: years >= 8 ? 'lead' : years >= 5 ? 'senior' : years >= 2 ? 'mid' : 'junior',
    years,
    why: yearsText,
  }
}

// ---- Interview rounds that the ad names
const aboutRounds = (line) =>
  /\b(?:interview (?:process|steps?|stages?|loop|rounds?)|you[’']ll (?:interview|meet) with|(?:one|two|three|four|\d) .{0,30}(?:rounds?|interviews)\b|rounds? (?:is|are|has|with)\b|we interview|(?:our|the) process (?:is|has|includes|takes)|recruiter (?:call|screen))/i.test(
    line,
  ) && !/\b(?:funding|seed|investors?|conduct(?:ing)?|run|running|train)\b/i.test(line)
function roundsIn(lines) {
  const out = new Map()
  for (const entry of lines) {
    const { text, section, heading } = entry
    if (heading || !(section === 'process' || (section !== 'skip' && aboutRounds(text)))) continue
    for (const r of adRounds) {
      const m = r.re.exec(text)
      if (!m || out.has(r.id)) continue
      if (/\b(?:no|without|never)\b[^,.;]{0,25}$/i.test(text.slice(0, m.index))) continue
      out.set(r.id, { id: r.id, word: m[0], line: text, at: lines.indexOf(entry) * 1000 + m.index })
    }
  }
  return [...out.values()].sort((a, b) => a.at - b.at).map((r, at) => ({ ...r, at }))
}

const rank = { must: 3, nice: 2, mentioned: 1 }
const jobWords =
  /\b(?:experience|responsibilit\w+|requirements?|qualifications?|candidates?|salary|apply|applicants?|hiring|role|position|full[- ]time|part[- ]time|you[’']ll|you will|team|benefits|years|remote|hybrid|job|skills|join us|looking for|employment|stakeholders?)\b/gi
let last = { ad: null }
export function readAd(ad) {
  const text = String(ad || '').slice(0, 12000)
  if (last.ad === text) return last.result
  const lines = sentences(text)
  const hits = new Map()
  for (const { text: line, section, heading } of lines) {
    // How they interview says which rounds come, and not what the job needs.
    // A work permit or a background check counts anywhere, also in the small print.
    const small = section === 'skip' || section === 'process' || aboutRounds(line)
    for (const f of scan(line)) {
      if (small ? !f.w.targets.includes('clearance') : denied(line, f)) continue
      const said = optional(line, f)
      const level = /\bdifference between\b/i.test(line)
        ? 'mentioned'
        : section === 'nice' || said
          ? 'nice'
          : section === 'must'
            ? 'must'
            : section === 'work' || section === 'about'
              ? /\b(?:must|required)\b/i.test(line)
                ? 'must'
                : 'mentioned'
              : mustWords.test(line)
                ? 'must'
                : 'mentioned'
      for (const id of f.w.targets) {
        const old = hits.get(id) || { id, level, count: 0, words: [], lines: [] }
        if (rank[level] > rank[old.level]) old.level = level
        old.count++
        const word = f.text.replace(/\s+/g, ' ')
        if (!old.words.some((w) => w.toLowerCase() === word.toLowerCase())) old.words.push(word)
        if (!heading && old.lines.length < 3 && !old.lines.includes(line)) old.lines.push(line)
        hits.set(id, old)
      }
    }
  }
  const role = findRole(
    lines,
    [...hits.values()].filter((f) => skillById[f.id]),
  )
  // Some words mean something else in other jobs, such as “root cause” in a warehouse.
  for (const [id, re, roles, other] of corrections) {
    const hit = hits.get(id)
    if (!hit || !roles.split(' ').includes(role.role) || !hit.words.every((w) => re.test(w))) continue
    hits.delete(id)
    if (other && !hits.has(other)) hits.set(other, { ...hit, id: other })
  }
  const order = (a, b) => rank[b.level] - rank[a.level] || b.count - a.count
  const found = [...hits.values()]
  const taught = found.filter((f) => skillById[f.id]).sort(order)
  const missing = found.filter((f) => gapById[f.id]).sort(order)
  const words = text.split(/\s+/).filter(Boolean).length
  const signals = new Set((text.match(jobWords) || []).map((w) => w.toLowerCase())).size
  const named = role.sure
  const kind = !words
    ? 'empty'
    : signals < 3 && !(named && (words < 40 || taught.length + missing.length >= 2))
      ? 'other'
      : words < 40 || taught.length + missing.length < 2
        ? 'short'
        : 'ok'
  // Don’t guess from a text that isn’t a job ad.
  const result =
    kind === 'other' || kind === 'empty'
      ? {
          kind,
          skills: [],
          gaps: [],
          rounds: [],
          role: '',
          roleWhy: '',
          sure: false,
          level: '',
          years: 0,
          levelWhy: '',
        }
      : (() => {
          const { level, years, why } = seniority(lines, role.role)
          return {
            kind,
            skills: taught,
            gaps: missing,
            rounds: roundsIn(lines),
            role: role.role,
            roleWhy: role.why,
            sure: role.sure,
            level,
            years,
            levelWhy: why,
          }
        })()
  last = { ad: text, result }
  return result
}

// ---- What to study
export const hasLesson = (id) => !!lessonById[id]
const unitLessons = (id) => byUnit[id]?.lessons || []
export const hasPlan = (plan) => !!plan && !!roleById[plan.role] && validDay(plan.started)

// The skills the learner kept, with how strongly the ad asks for each. A skill added by hand is a must.
export function chosenSkills(plan) {
  const found = Object.fromEntries(readAd(plan.ad).skills.map((s) => [s.id, s]))
  return (plan.skills || [])
    .filter((id) => skillById[id])
    .map((id) => ({ ...skillById[id], level: found[id]?.level || 'must', added: !found[id] }))
    .sort((a, b) => rank[b.level] - rank[a.level])
}
// Every round with the reason it’s in the plan. The learner’s own choice counts most: a round that was
// added or removed by hand is kept next to the skills, as “round-coding” or “no-round-coding”.
export const allRounds = ['coding', 'assist', 'design', 'behavioral', 'role']
export function roundChoices(plan) {
  const base = roleRounds[plan.role] || { rounds: ['behavioral', 'role'] }
  const wanted = chosenSkills(plan)
  const by = {}
  const named = readAd(plan.ad).rounds
  for (const r of named) {
    const { kind } = roundById[r.id]
    if (kind && !by[kind]) by[kind] = { why: 'ad', word: r.word, line: r.line, at: r.at }
  }
  const usual = (kind) => (by[kind] ||= { why: 'role' })
  for (const kind of base.rounds) usual(kind)
  // An ad that lists its rounds is right about them. Only guess from the skills when it doesn’t.
  const needs = (kind, name) => {
    if (named.length > 2) return
    const s = wanted.find((s) => s[name] && s.level === 'must')
    if (s) by[kind] ||= { why: 'skill', word: s.name }
  }
  needs('coding', 'coding')
  needs('design', 'design')
  if (plan.role === 'ux') needs('coding', 'code')
  const own = new Set(plan.skills || [])
  if (own.has('round-coding') || (by.coding && !own.has('no-round-coding'))) usual('assist')
  return allRounds.map((kind) => {
    const on = own.has('round-' + kind) || (!!by[kind] && !own.has('no-round-' + kind))
    return { kind, on, usual: !!by[kind], why: own.has('round-' + kind) ? 'you' : '', ...by[kind] }
  })
}
export function roundsFor(plan) {
  const base = roleRounds[plan.role] || { rounds: ['behavioral', 'role'] }
  const found = Object.fromEntries(roundChoices(plan).map((r) => [r.kind, r]))
  const place = (kind) => {
    const at = base.rounds.indexOf(kind)
    return found[kind].why === 'ad' ? found[kind].at : 20 + (at < 0 ? 5 : at)
  }
  // Rounds that the ad names come first, then the usual order for the role.
  const list = allRounds.filter((k) => found[k].on).sort((a, b) => place(a) - place(b))
  const rounds = list.filter((k) => k !== 'assist')
  const coding = !found.coding.on
    ? null
    : base.patterns
      ? { patterns: base.patterns, level: base.level }
      : lightCoding
  return {
    rounds,
    assist: found.assist.on,
    coding: coding && { patterns: coding.patterns.split(' '), level: coding.level },
  }
}
// Lessons in groups: 1 what the role and the ad test, 2 more depth on the same skills, 3 the rest of the path.
export function studyList(plan) {
  const role = roleById[plan.role]
  const out = new Map()
  let batch = 0
  const add = (group, why, ids) => {
    batch++
    for (const id of ids)
      if (hasLesson(id) && !out.has(id)) out.set(id, { id, group, why, batch: group === 1 ? batch : 0 })
  }
  const wanted = chosenSkills(plan)
  const { rounds, coding } = roundsFor(plan)
  // Lessons from a module that a skill names but plan-data.js can’t list yet.
  const firsts = (s, n) => [...s.lessons.filter(hasLesson).slice(0, n), ...newModules(s).slice(0, n)]
  const musts = wanted.filter((s) => s.level === 'must')
  add(1, 'For every interview', everyone.slice(0, 1))
  add(1, 'Core for this role', role?.skills.map(([, id]) => id) || [])
  if (coding) add(1, 'For coding rounds', coders)
  for (const r of readAd(plan.ad).rounds) add(1, 'The ad names this round', roundById[r.id].lessons)
  for (const s of musts) add(1, 'The ad asks for ' + s.name, firsts(s, 1))
  if (rounds.includes('design')) {
    const systems = ['backend', 'manager'].includes(plan.role) ? unitLessons('scale').slice(0, 3) : []
    add(1, 'For design rounds', ['design-scope', 'system-interview', ...systems.map((l) => l.id)])
  }
  add(1, 'For every interview', everyone)
  for (const s of musts) add(1, 'The ad asks for ' + s.name, firsts(s, 2))
  for (const s of wanted.filter((s) => s.level !== 'must'))
    add(1, 'The ad mentions ' + s.name, firsts(s, 1))
  for (const s of wanted) add(2, 'More on ' + s.name, [...s.lessons, ...newModules(s)])
  for (const [, , module] of role?.skills || [])
    add(
      2,
      'More on ' + byUnit[module]?.title,
      unitLessons(module).map((l) => l.id),
    )
  if (plan.role === 'backend')
    add(
      2,
      'For design rounds',
      unitLessons('scale').map((l) => l.id),
    )
  add(
    2,
    'For every interview',
    [...unitLessons('behavioral'), ...unitLessons('loop')].map((l) => l.id),
  )
  const path = paths.find((p) => p.id === role?.path)
  add(
    3,
    'From the ' + (path?.label || 'full') + ' path',
    (path?.lessons || []).map((l) => l.id),
  )
  // Keep the order above between the steps and the modules, and the lesson order inside each module.
  const list = [...out.values()]
  const seen = {}
  const chunk = (l) => [l.group, l.batch, lessonById[l.id].unit].join()
  list.forEach((l, i) => (seen[chunk(l)] ??= i))
  const place = (l) => unitLessons(lessonById[l.id].unit).findIndex((x) => x.id === l.id)
  return list.sort((a, b) => a.group - b.group || seen[chunk(a)] - seen[chunk(b)] || place(a) - place(b))
}
// Modules that came later and may be missing, so their lessons are looked up by module.
const newModules = (s) =>
  s.modules.filter((m) => m === 'scale' || m === 'pyprep').flatMap((m) => unitLessons(m).map((l) => l.id))

export function problemList(plan, problems = bank) {
  const { coding } = roundsFor(plan)
  if (!coding) return []
  const place = Object.fromEntries(patterns.map((p, i) => [p.id, i]))
  const turn = {}
  return problems
    .filter((p) => coding.patterns.includes(p.pattern) && p.level <= coding.level)
    .map((p) => {
      const k = p.pattern + p.level
      turn[k] = (turn[k] || 0) + 1
      return { p, turn: turn[k] }
    })
    .sort((a, b) => a.p.level - b.p.level || a.turn - b.turn || place[a.p.pattern] - place[b.p.pattern])
    .map(({ p }) => p)
}

// ---- Progress, read from what really happened
// The same rule as in the story bank.
export const wholeStory = (s) => !s.gone && [s.situation, s.action, s.result].every((t) => !!t?.trim())
function progress(state, today) {
  const cutoff = startOf(today)
  const { records = {}, extras = {} } = state
  const room = extras.room?.runs || []
  const quick = extras.quick || { cards: {}, runs: [] }
  const solved = extras.problems?.solved || {}
  const assist = Object.values(extras.assist?.done || {})
  const stories = (extras.stories?.items || []).filter(wholeStory)
  const told = extras.stories?.runs || []
  const within = (at, from, to) => at >= from && at < to
  return {
    cutoff,
    records,
    quick,
    room,
    solved,
    stories,
    told,
    passed: (id) => !!records[id]?.passed,
    passedBefore: (id) => !!records[id]?.passed && records[id].passed < cutoff,
    startedBefore: (id) => {
      const first = records[id]?.events?.find((e) => e.type === 'check')?.at
      return !!first && first < cutoff
    },
    solvedBefore: (id) => !!solved[id] && solved[id].at < cutoff,
    runs: (kind) =>
      kind === 'assist'
        ? assist
        : room.filter((r) =>
            kind === 'behavioral' ? isBehavioral(r) : r.kind === kind && !isBehavioral(r),
          ),
    // Did this item happen on the given day?
    did(item, from, to) {
      if (item.kind === 'lesson') return !!records[item.lesson]?.passed
      if (item.kind === 'problem') return !!solved[item.problem]
      if (item.kind === 'story') return stories.length >= item.count
      if (item.kind === 'tell') return told.some((r) => within(r.at, from, to))
      if (item.kind === 'mock') return this.runs(item.round).some((r) => within(r.at, from, to))
      if (item.kind === 'test')
        return quick.runs.some((r) => within(r.at, from, to) && r.unit === item.unit && r.kind !== 'check')
      if (item.kind === 'check') return quick.runs.some((r) => within(r.at, from, to))
      return false
    },
  }
}

// What the interview room offers for a kind of round. The room saves a behavioral round as
// kind “role” with the lesson as its topic, so the topic decides here.
const isBehavioral = (r) => r.kind === 'behavioral' || roundTopics.behavioral.split(' ').includes(r.topic)
const talkTime = (l) => (l.prompts || []).reduce((n, p) => n + p.minutes + 1, 0) || l.minutes
export function nextRound(kind, role, runs, level = 2) {
  if (kind === 'assist') return { minutes: assistMinutes, href: '#assist', topic: '' }
  if (kind === 'coding') {
    const n = Math.min(level, runs.length < 2 ? 1 : runs.length < 6 ? 2 : 3)
    return { minutes: [20, 35, 45][n - 1], href: '#room/coding/' + n, topic: '' }
  }
  const systems = role === 'backend' || role === 'manager'
  const list = (
    kind === 'role'
      ? (roundTopics.role[role] || 'loop-round').split(' ')
      : [
          ...(kind === 'design' && systems
            ? unitLessons('scale')
                .filter((l) => l.mode === 'round')
                .map((l) => l.id)
            : []),
          ...roundTopics[kind].split(' '),
        ]
  ).filter((id) => lessonById[id]?.mode === 'round')
  if (!list.length) return { minutes: 20, href: '#room', topic: '' }
  const count = (id) => runs.filter((r) => r.topic === id).length
  const id = list.reduce((a, b) => (count(b) < count(a) ? b : a))
  return { minutes: talkTime(lessonById[id]), href: '#room/' + id, topic: id }
}

// ---- The plan
const horizon = 365
const calmMax = 30
const mockAt = [2, 4, 6, 9, 12, 16, 20, 25]
const fewMocks = [2, 6, 12, 20]
const storyGoal = (n) => (n >= 14 ? 8 : n >= 5 ? 5 : n >= 2 ? 3 : 1)

export function buildPlan(plan, state, today, { problems = bank } = {}) {
  if (!hasPlan(plan)) return null
  const now = dayNumber(today)
  const date = validDay(plan.date) ? plan.date : ''
  const away = date ? dayNumber(date) - now : null
  const budget = [15, 30, 60, 90].includes(plan.minutes) ? plan.minutes : 30
  const p = progress(state, today)
  const manual = new Set(plan.done || [])
  const { rounds, coding, assist } = roundsFor(plan)
  const study = studyList(plan)
  const practice = problemList(plan, problems)
  const base = {
    date,
    away,
    started: plan.started,
    minutes: budget,
    role: plan.role,
    rounds,
    coding: !!coding,
  }
  if (date && away < 0) return { ...base, mode: 'past', days: [], next: null, left: null }

  const length = date ? Math.min(away, horizon) : 28
  const lessons = study.filter((l) => !p.passedBefore(l.id))
  const todo = practice.filter((x) => !p.solvedBefore(x.id))
  const planned = new Set()
  const before = { stories: p.stories.filter((s) => s.at < p.cutoff).length }
  const goal = storyGoal(length)
  let storyNo = before.stories
  let carry = null

  // Micro tests come back after the lessons of a module: first two days later, then further apart.
  const spacing = {}
  for (const l of Object.keys(lessonById)) {
    const at = p.records[l]?.passed
    if (!at || at >= p.cutoff) continue
    const u = (spacing[lessonById[l].unit] ??= { study: 0, test: 0, count: 0 })
    u.study = Math.max(u.study, dayNumber(localDay(at)))
  }
  for (const r of p.quick.runs || [])
    if (r.at < p.cutoff && r.unit && r.kind !== 'check' && spacing[r.unit]) {
      spacing[r.unit].test = Math.max(spacing[r.unit].test, dayNumber(localDay(r.at)))
      spacing[r.unit].count++
    }
  const own = new Set(study.filter((l) => l.group < 3).map((l) => lessonById[l.id].unit))
  const testDue = (n) =>
    Object.entries(spacing)
      .filter(
        ([unit, u]) =>
          own.has(unit) &&
          byModule(unit).length >= 4 &&
          (u.test < u.study ? n - u.study >= 2 : n - u.test >= [7, 16, 35][Math.min(u.count, 3) - 1]),
      )
      .sort((a, b) => a[1].test - b[1].test || a[1].study - b[1].study || (a[0] < b[0] ? -1 : 1))[0]?.[0]

  // Mock rounds hang on the interview date, so they stay put when the plan is made again.
  const last = now + length
  const light = (n) => weekday(n) === 0 && (!date || last - n > 2) && length > 6
  const mocks = new Set()
  const spots = date
    ? [...(budget > 15 ? mockAt : fewMocks), ...Array.from({ length: 60 }, (_, i) => 32 + i * 7)]
    : Array.from({ length }, (_, i) => i)
        .filter((i) => weekday(now + i) === 3)
        .map((i) => length - i)
  for (const s of spots) {
    let n = last - s
    if (light(n)) n--
    if (n >= now && n < last && !(date && n === last - 1)) mocks.add(n)
  }
  if (plan.started === today && length > 2) mocks.delete(now)
  const kinds = assist ? [...rounds, 'assist'] : rounds
  const runs = Object.fromEntries(kinds.map((k) => [k, p.runs(k).filter((r) => r.at < p.cutoff)]))
  const nextMock = () => kinds.reduce((a, b) => (runs[b].length < runs[a].length ? b : a))

  const days = []
  for (let i = 0; i < length; i++) {
    const n = now + i
    const iso = isoDay(n)
    const left = date ? away - i : null
    const items = []
    const used = () => items.reduce((t, x) => t + x.minutes, 0)
    const push = (x) => items.push(x)
    const check = () =>
      push({
        id: 'check',
        kind: 'check',
        title: '60-second check',
        note: 'Five quick questions',
        minutes: 2,
        href: '#quick/check',
      })
    const test = (unit) => {
      push({
        id: 'test-' + unit,
        kind: 'test',
        unit,
        title: 'Micro test: ' + byUnit[unit].title,
        note: 'Brings back what you learned earlier',
        minutes: 4,
        href: '#quick/test/' + unit,
      })
      spacing[unit].test = n
      spacing[unit].count++
    }
    const tell = () =>
      push({
        id: 'tell',
        kind: 'tell',
        title: 'Say one story out loud',
        note: 'Two minutes, without reading',
        minutes: 5,
        href: '#stories',
      })
    const story = () => {
      storyNo++
      push({
        id: 'story-' + storyNo,
        kind: 'story',
        count: storyNo,
        title: `Write story ${storyNo} of ${Math.max(goal, storyNo)}`,
        note: 'For questions such as “Tell me about a time…”',
        minutes: 12,
        href: '#stories',
      })
    }
    // Things to do away from the app. The learner ticks them, and the tick remembers its day.
    const mark = (name) => (plan.done || []).find((id) => id.startsWith(name + '-' + date))
    const own1 = (name, title, note, minutes, href) =>
      push({
        id: name + '-' + date,
        kind: 'own',
        title,
        note,
        minutes,
        href,
        manual: mark(name) || name + '-' + date + '-on-' + today,
      })

    let kind = 'study'
    if (date && left === 1) {
      kind = 'calm'
      const cap = Math.min(budget, calmMax)
      own1('ready', 'Get everything ready', 'Time, time zone, link or address, charger, water, ID', 8, '')
      if (cap >= 30) storyNo ? tell() : story()
      check()
    } else if (light(n)) {
      kind = 'light'
      const due = testDue(n)
      if (due) test(due)
      else check()
      if (budget > 15) storyNo ? tell() : story()
    } else {
      const reserve = budget + 2
      const asked = mark('ask')
      const askDay = plan.started === today && length > 3 && !asked ? 1 : 0
      if (date && left > 1 && i === askDay && (!asked || asked.endsWith('-on-' + today)))
        own1(
          'ask',
          'Ask the recruiter three things',
          'Which rounds, which tools and what the AI rules are',
          5,
          '#learn/loop-recruiter',
        )
      if (mocks.has(n) && kinds.length) {
        kind = 'mock'
        const k = nextMock()
        const round = nextRound(k, plan.role, runs[k], coding?.level)
        runs[k] = [...runs[k], { topic: round.topic }]
        push({
          id: 'mock-' + k,
          kind: 'mock',
          round: k,
          title: k === 'assist' ? 'A round with an AI assistant' : 'Mock round: ' + roundNames[k],
          note: 'In one go, with the clock running',
          minutes: round.minutes,
          href: round.href,
        })
      }
      // Small budgets get a test at most every other day.
      const due = (budget > 15 || n % 2 === 0) && used() + 4 <= reserve && testDue(n)
      if (due) test(due)
      const room = () => reserve - used()
      if (carry && room() >= 5) {
        const part = Math.min(carry.rest, room())
        push({ ...carry.item, title: 'Finish: ' + carry.item.plain, minutes: part })
        carry.rest -= part
        if (carry.rest <= 0) carry = null
      }
      // Stories: a few days a week when there’s time, any day when there isn’t.
      const storyDay =
        ([1, 3, 5].includes(weekday(n)) || (goal - storyNo) * 2 >= last - n - 1) &&
        (length < 4 || !lessons.some((l) => l.id === 'story-bank'))
      if (!carry && storyNo < goal && storyDay && room() >= 12 && (budget > 15 || items.length === 0))
        story()
      let turn = coding && n % 2 ? 'problem' : 'lesson'
      let main = items.some((x) => ['story', 'mock', 'lesson', 'problem'].includes(x.kind))
      const lessonItem = (l, why = l.why) => {
        const x = lessonById[l.id]
        planned.add(l.id)
        const s = (spacing[x.unit] ??= { study: 0, test: 0, count: 0 })
        s.study = n
        lessons.splice(lessons.indexOf(l), 1)
        const again = p.startedBefore(l.id)
        return {
          id: 'lesson-' + l.id,
          kind: 'lesson',
          lesson: l.id,
          group: l.group,
          plain: x.title,
          title: again ? 'Finish: ' + x.title : x.title,
          note: why,
          minutes: x.minutes,
          href: '#learn/' + l.id,
        }
      }
      const problemItem = (x) => {
        todo.splice(todo.indexOf(x), 1)
        planned.add('problem-' + x.id)
        return {
          id: 'problem-' + x.id,
          kind: 'problem',
          problem: x.id,
          plain: x.title,
          title: x.title,
          note: 'Coding problem · ' + (patterns.find((q) => q.id === x.pattern)?.title || 'Practice'),
          minutes: x.minutes,
          href: '#problems/' + x.id,
        }
      }
      // A later lesson may go first when it fits, but never ahead of an earlier one in its module.
      const pickLesson = (space) => {
        const units = new Set()
        for (const l of lessons.slice(0, 12)) {
          const { unit, minutes } = lessonById[l.id]
          if (!units.has(unit) && minutes <= space) return lessonItem(l)
          units.add(unit)
        }
      }
      const pickProblem = (space) => {
        for (const x of todo.slice(0, 8)) {
          const first = patterns.find((q) => q.id === x.pattern)?.lesson
          const open = first && lessons.find((l) => l.id === first)
          if (open) {
            if (lessonById[first].minutes <= space)
              return lessonItem(open, 'Before the next coding problem')
            continue
          }
          if (x.minutes <= space) return problemItem(x)
        }
      }
      while (!carry && room() >= 4 && items.length < 9) {
        const next =
          turn === 'problem'
            ? pickProblem(room()) || pickLesson(room())
            : pickLesson(room()) || (coding && pickProblem(room()))
        if (next) {
          push(next)
          main = true
          turn = coding && turn === 'lesson' ? 'problem' : 'lesson'
          continue
        }
        // Too long for one day: start it now and finish it on the next study day.
        const days2 = date ? left > 2 : i < length - 1
        const big =
          !main &&
          days2 &&
          (turn === 'problem' && todo[0]
            ? problemItem(todo[0])
            : lessons[0]
              ? lessonItem(lessons[0])
              : todo[0] && problemItem(todo[0]))
        if (big) {
          const part = room()
          push({ ...big, title: 'Start: ' + big.plain, minutes: part, long: big.minutes })
          carry = { item: big, rest: big.minutes - part }
        }
        break
      }
      if (!items.length) {
        check()
        if (storyNo) tell()
      }
      // In the last two weeks, keep the stories warm.
      if (date && left <= 14 && storyNo >= goal && room() >= 5 && !items.some((x) => x.kind === 'tell'))
        tell()
    }
    const from = i ? startOf(iso) : p.cutoff
    const to = startOf(isoDay(n + 1))
    for (const x of items) x.done = x.manual ? manual.has(x.manual) : p.did(x, from, to)
    days.push({ date: iso, kind, items, minutes: used(), over: used() > budget + 2 })
  }
  const open = days[0]?.items.filter((x) => !x.done) || []
  // Someone with a round today should start it early, but one small thing first is easier to begin.
  const next = open[0] || null
  const core = study.filter((l) => l.group === 1)
  const missing = lessons.filter((l) => l.group === 1)
  const deeper = lessons.filter((l) => l.group === 2)
  return {
    ...base,
    mode: date ? (away === 0 ? 'today' : 'date') : 'rolling',
    days,
    next,
    tomorrow: days[1]?.items.find((x) => !x.done) || null,
    left: {
      core: missing.map((l) => l.id),
      deeper: deeper.length,
      deeperMinutes: deeper.reduce((t, l) => t + lessonById[l.id].minutes, 0),
      extra: lessons.filter((l) => l.group === 3).length,
      problems: todo.length,
      stories: Math.max(0, goal - storyNo),
      cut: date ? Math.max(0, away - horizon) : 0,
    },
    core: { total: core.length, done: core.filter((l) => p.passed(l.id)).length },
    due: dueQuestions(p.quick.cards || {}, p.cutoff).length,
  }
}
// The smallest choice of minutes that fits all of the core lessons, if there is one.
export function enoughMinutes(plan, state, today, options) {
  for (const minutes of [15, 30, 60, 90])
    if (
      minutes > plan.minutes &&
      !buildPlan({ ...plan, minutes }, state, today, options)?.left?.core.length
    )
      return minutes
  return 0
}

// ---- Readiness. It counts practice, and only practice.
const share = (a, b) => (b ? Math.min(1, a / b) : 0)
export function readiness(plan, state, today, { problems = bank } = {}) {
  const p = progress(state, today)
  const { rounds, coding } = roundsFor(plan)
  const recent = p.cutoff - 45 * 86400000
  const mocks = (kind) => {
    const list = p
      .runs(kind)
      .filter((r) => r.at >= recent)
      .slice(-3)
    const worth = list.map((r) => {
      const s = Object.values(r.scores || {})
      return s.length ? s.reduce((a, b) => a + b, 0) / s.length / 4 : 0.5
    })
    return {
      part: worth.reduce((a, b) => a + b, 0) / 3,
      text: `${list.length} of 3 recent mock rounds`,
      short: list.length < 3,
    }
  }
  const lessonPart = (ids) => {
    const all = [...new Set(ids)].filter(hasLesson)
    const done = all.filter(p.passed).length
    return {
      part: share(done, all.length),
      text: `${done} of ${all.length} lessons`,
      short: done < all.length,
    }
  }
  const core = studyList(plan).filter((l) => l.group === 1)
  const make = (kind, list) => {
    const total = list.reduce((t, [w]) => t + w, 0)
    const score = Math.round((list.reduce((t, [w, x]) => t + w * x.part, 0) / total) * 100)
    // Point at the part that would move the number most.
    const [, weakest] = [...list].sort((a, b) => b[0] * (1 - b[1].part) - a[0] * (1 - a[1].part))[0]
    return {
      kind,
      name: roundNames[kind],
      score,
      parts: list.map(([, x]) => x.text),
      next: score < 100 ? weakest.next : null,
    }
  }
  return rounds.map((kind) => {
    const mock = {
      ...mocks(kind),
      next: ['Do a mock round', nextRound(kind, plan.role, p.runs(kind), coding?.level).href],
    }
    const open = (ids, label = 'Open the next lesson') => {
      const id = ids.find((x) => hasLesson(x) && !p.passed(x))
      return id ? [label, '#learn/' + id] : ['Take a micro test', '#quick']
    }
    if (kind === 'coding') {
      const list = problemList(plan, problems)
      const goal = Math.min(list.length, coding.patterns.length * Math.min(2, coding.level))
      const right = list
        .filter((x) => p.solved[x.id])
        .reduce((t, x) => t + (p.solved[x.id].hints >= 3 ? 0.5 : 1), 0)
      const count = list.filter((x) => p.solved[x.id]).length
      const ids = [
        ...coders,
        ...patterns.filter((x) => coding.patterns.includes(x.id)).map((x) => x.lesson),
      ]
      const parts = [
        [25, { ...lessonPart(ids), next: open(ids) }],
        [30, mock],
      ]
      if (goal)
        parts.splice(1, 0, [
          45,
          {
            part: share(right, goal),
            text: `${count} of ${goal} problems`,
            next: ['Solve a problem', '#problems'],
          },
        ])
      return make(kind, parts)
    }
    if (kind === 'design') {
      const ids = [
        ...unitLessons(plan.role === 'backend' ? 'architecture' : 'design'),
        ...(plan.role === 'backend' ? unitLessons('scale') : []),
      ].map((l) => l.id)
      ids.unshift('design-scope')
      return make(kind, [
        [50, { ...lessonPart(ids), next: open(ids) }],
        [50, mock],
      ])
    }
    if (kind === 'behavioral') {
      const ids = unitLessons('behavioral').map((l) => l.id)
      const n = p.stories.length
      const told = p.told.filter((r) => r.at >= recent).length
      return make(kind, [
        [25, { ...lessonPart(ids), next: open(ids) }],
        [
          35,
          {
            part: share(n, 8),
            text: `${Math.min(n, 8)} of 8 stories written`,
            next: ['Write a story', '#stories'],
          },
        ],
        [
          15,
          {
            part: share(told, 5),
            text: `${Math.min(told, 5)} of 5 told out loud lately`,
            next: ['Say a story out loud', '#stories'],
          },
        ],
        [25, mock],
      ])
    }
    const other = /^(coding|patterns|behavioral|loop)$/
    const ids = core.map((l) => l.id).filter((id) => !other.test(lessonById[id].unit))
    const questions = [...new Set(ids.map((id) => lessonById[id].unit))].flatMap(byModule)
    const goal = Math.min(40, questions.length)
    const known = questions.filter((q) => p.quick.cards?.[q.id]?.box >= 1).length
    return make('role', [
      [45, { ...lessonPart(ids), next: open(ids) }],
      [
        25,
        {
          part: share(known, goal),
          text: `${Math.min(known, goal)} of ${goal} questions known`,
          next: ['Take a micro test', '#quick'],
        },
      ],
      [30, mock],
    ])
  })
}

// ---- Calendar file (RFC 5545)
const clean = (s) =>
  String(s)
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
// Lines may be 75 bytes long. Never cut a character in half.
export function fold(line) {
  const size = (c) => new TextEncoder().encode(c).length
  let out = ''
  let used = 0
  for (const c of line) {
    if (used + size(c) > 74) {
      out += '\r\n '
      used = 1
    }
    out += c
    used += size(c)
  }
  return out
}
const compact = (iso) => iso.replaceAll('-', '')
const utc = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '')
const kindTitle = {
  study: 'Interview prep',
  light: 'Interview prep, light day',
  mock: 'Interview prep, mock round',
  calm: 'Interview prep, calm day',
}
export function calendar(result, { company = '', time = '', now = Date.now(), days = 366 } = {}) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Local Waypoint//Interview plan//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Interview plan',
  ]
  const timed = /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  // The name stays the same when the file is saved again, so a calendar can update its entries.
  // The interview has one name for the whole plan, so it moves along with a new date.
  const event = (iso, name, title, text, minutes) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${name}-${result.started}@local-waypoint`,
      'DTSTAMP:' + utc(now),
      'SEQUENCE:' + Math.floor(now / 60000),
    )
    if (timed && minutes) {
      const [y, m, d] = parts(iso)
      const [h, min] = time.split(':').map(Number)
      const from = new Date(y, m - 1, d, h, min).getTime()
      lines.push('DTSTART:' + utc(from), 'DTEND:' + utc(from + minutes * 60000))
    } else {
      lines.push(
        'DTSTART;VALUE=DATE:' + compact(iso),
        'DTEND;VALUE=DATE:' + compact(isoDay(dayNumber(iso) + 1)),
        'TRANSP:TRANSPARENT',
      )
    }
    lines.push('SUMMARY:' + clean(title), 'DESCRIPTION:' + clean(text), 'END:VEVENT')
  }
  for (const d of result.days.slice(0, days)) {
    const items = d.items.filter((x) => !x.done)
    if (!items.length) continue
    const minutes = items.reduce((t, x) => t + x.minutes, 0)
    event(
      d.date,
      'plan-' + d.date,
      `${kindTitle[d.kind]} (${minutes} min)`,
      items.map((x) => `- ${x.title} (${x.minutes} min)`).join('\n'),
      Math.max(10, minutes),
    )
  }
  if (result.date)
    event(
      result.date,
      'interview',
      'Interview' + (company ? ': ' + company : ''),
      'You prepared for this. Read your notes once, then put them away.',
    )
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
