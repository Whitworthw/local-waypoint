// Reads a résumé next to a job ad. Pure code without a page, so the tests run it in Node.
// Nothing is sent anywhere, and there is no score: nobody outside a company can know one.
import { gapById, readAd, skillById, wordsIn } from './plan-engine.js'

export const maxText = 20000
const wordsOf = (s) => s.match(/[\p{L}\p{N}][\p{L}\p{N}’'+#.&-]*/gu) || []
const quoteRe = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

// ---- Parts of a résumé
const names = {
  work: 'experience|work experience|professional experience|relevant experience|employment|employment history|work history|career history|internships|internship experience|volunteer experience|volunteering|volunteer work|leadership experience|leadership|military experience|military service|additional experience|other experience|selected experience|teaching experience|research experience',
  projects:
    'projects|personal projects|selected projects|side projects|key projects|academic projects|open source|selected work|portfolio|publications|research',
  skills:
    'skills|technical skills|core skills|key skills|hard skills|soft skills|core competencies|competencies|technologies|tools|tools and technologies|skills and tools|skills and technologies|areas of expertise|expertise|tech stack|technical proficiencies|languages|skills and interests|skills and languages|technical summary',
  education:
    'education|education and training|education and certifications|certifications|certificates|licenses|licenses and certifications|training|courses|coursework|relevant coursework|awards|honors|honors and awards|awards and honors|achievements',
  summary:
    'summary|profile|about|about me|professional summary|career summary|executive summary|summary of qualifications|professional profile|highlights',
  objective: 'objective|career objective|professional objective',
  other:
    'interests|hobbies|hobbies and interests|references|contact|contact information|additional information|additional|personal details|personal information|activities|affiliations',
}
const partOf = new Map(Object.entries(names).flatMap(([id, list]) => list.split('|').map((w) => [w, id])))
// “E X P E R I E N C E” is a heading to a person and ten single letters to a program.
const spaced = /(?<![\p{L}\p{N}])(?:\p{L} ){3,}\p{L}(?![\p{L}\p{N}])/u
const headingOf = (line) => {
  const flat = spaced.test(line) ? line.replace(/(?<=(?:^| )\p{L}) (?=\p{L}(?: |$))/gu, '') : line
  const plain = flat
    .toLowerCase()
    .replace(/[&+/]/g, ' and ')
    .replace(/[^\p{L} ]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return plain.length < 45 ? partOf.get(plain) || '' : ''
}
const bulletRe = /^\s*(?:[•·●▪■◦‣○➢➤✓*–—-]|\u2022|\uf0b7|o(?=\s{2,}|\t))\s*/
const months =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|spring|summer|fall|autumn|winter)\\.?'
const year = '(?:19|20)\\d{2}'
const oneDate = `(?:(?:${months}|\\d{1,2}\\s*/)\\s*(?:\\d{1,2},?\\s+)?)?${year}`
export const dateRe = new RegExp(
  `${oneDate}\\s*(?:-|–|—|to|until)\\s*(?:${oneDate}|present|now|current|today|ongoing)|(?:${months}|\\d{1,2}\\s*/)\\s*${year}|\\b(?:since\\s+)?${year}\\b`,
  'i',
)
// A list of names, such as “React, Node.js, SQL” or “Tools: Figma, Jira”.
const isList = (text) => {
  if (
    /^(?:technologies|tech(?:nical)? ?stack|tech|tools?|stack|environment|skills|languages|frameworks)\b[^.]{0,20}:/i.test(
      text,
    )
  )
    return true
  const parts = text.split(/\s*[,;|/•·]\s*/).filter(Boolean)
  return parts.length > 2 && wordsOf(text).length / parts.length < 2.7
}

// The résumé as separate lines. from and to are places in the text, so a line can be replaced later.
export function readLines(text) {
  const out = []
  let part = ''
  let at = 0
  let open = null
  for (const raw of text.split('\n')) {
    const from = at
    at += raw.length + 1
    const line = raw.trim()
    if (!line) {
      open = null
      continue
    }
    const mark = bulletRe.exec(raw)?.[0].length || 0
    const bullet = mark > raw.length - raw.trimStart().length
    const heading = headingOf(line)
    if (heading) {
      part = heading
      out.push({ text: line, part, heading: true, from, to: from + raw.length })
      open = null
      continue
    }
    // Text copied from a PDF breaks long lines. The rest of a line starts without a mark.
    if (
      !bullet &&
      open &&
      !dateRe.test(line) &&
      (/^[\p{Ll}(&%$]/u.test(line) ||
        (open.bullet && /(?:[,;–-]|\b(?:and|or|the|a|to|of|for|with|in|by|from|on|at))$/i.test(open.text)))
    ) {
      open.text += ' ' + line
      open.to = from + raw.trimEnd().length
      continue
    }
    open = {
      text: raw.slice(mark).trim(),
      part,
      bullet,
      heading: false,
      from: from + (bullet ? mark : raw.length - raw.trimStart().length),
      to: from + raw.trimEnd().length,
    }
    if (open.text) out.push(open)
    else open = null
  }
  for (const l of out) {
    l.words = wordsOf(l.text).length
    l.list = !l.heading && isList(l.text)
    // A line that describes work, and not a job title, a date or a list of tools.
    l.item =
      !l.heading &&
      !l.list &&
      (l.part === 'work' || l.part === 'projects' || (!part && l.bullet)) &&
      l.words > 3 &&
      (l.bullet || (l.words > 7 && !dateRe.test(l.text)))
  }
  return out
}

// ---- What the ad asks for, and where the résumé shows it
const rank = { must: 0, mentioned: 1, nice: 2 }
// “front end”, “front-end” and “frontend” are the same word, and so are “test” and “tests”.
const hasWord = (text, word) =>
  new RegExp(
    '(?<![\\p{L}\\p{N}])' +
      word
        .trim()
        .split(/[\s-]+/)
        .map(quoteRe)
        .join('[\\s-]*') +
      '(?:e?s)?(?![\\p{L}\\p{N}])',
    'iu',
  ).test(text)

const isChoice = (line, a, b) => {
  const place = (words) => {
    const word = words.find((w) => line.includes(w))
    return word ? [line.indexOf(word), line.indexOf(word) + word.length] : null
  }
  const [x, y] = [place(a), place(b)].sort((p, q) => (p?.[0] ?? 0) - (q?.[0] ?? 0))
  if (!x || !y || x[1] > y[0]) return false
  // “Go or Java”, “Go, Java or C#” and “Go/Java”, also when more names follow.
  const between = line.slice(x[1], y[0])
  const after = line.slice(y[1], y[1] + 40)
  const list = /^\s*(?:[,/]|or|,\s*or)\s*(?:[\w.#+]+\s*(?:[,/]|or|,\s*or)\s*)*$/i
  return (
    list.test(between) && (/\bor\b|\//i.test(between) || /^\s*(?:,\s*[\w.#+]+\s*)*,?\s*or\b/i.test(after))
  )
}

export function compare(lines, ad) {
  const read = readAd(ad)
  if (read.kind === 'empty' || read.kind === 'other') return { kind: read.kind, wants: [] }
  const hits = new Map()
  for (const line of lines) {
    if (line.heading) continue
    for (const { id, word } of wordsIn(line.text)) {
      const old = hits.get(id) || { words: [], shown: null, listed: null }
      if (!old.words.some((w) => w.toLowerCase() === word.toLowerCase())) old.words.push(word)
      if (line.item) old.shown ||= line
      else old.listed ||= line
      hits.set(id, old)
    }
  }
  const text = lines.map((l) => l.text).join('\n')
  const wants = [...read.skills, ...read.gaps]
    // A work permit, a clearance or a background check is a condition, not something to show in a line.
    .filter((w) => w.id !== 'clearance')
    .map((w) => {
      const known = skillById[w.id] || gapById[w.id]
      const mine = hits.get(w.id)
      const other = w.words.filter((word) => !hasWord(text, word))
      const exact = other.length < w.words.length
      return {
        id: w.id,
        name: known.name,
        level: w.level,
        lesson: skillById[w.id]?.lessons[0] || '',
        advice: gapById[w.id]?.advice || '',
        ad: w.words,
        from: w.lines,
        // The ad’s words that the résumé never uses, and the résumé’s own words for the same topic.
        other,
        mine: mine?.words || [],
        line: mine?.shown?.text || mine?.listed?.text || '',
        state: !mine && !exact ? 'missing' : !exact ? 'near' : mine?.shown ? 'shown' : 'listed',
      }
    })
    // One word can stand for two topics here, such as PostgreSQL for SQL and databases. Show it once.
    .filter((w, i, all) => all.findIndex((x) => x.ad.join() === w.ad.join()) === i)
    .sort((a, b) => rank[a.level] - rank[b.level])
  // “Go or Java” asks for one of them.
  for (const w of wants)
    w.either = wants
      .filter((x) => x !== w && w.from.some((l) => x.from.includes(l) && isChoice(l, w.ad, x.ad)))
      .map((x) => x.name)
  return { kind: read.kind, wants, role: read.role, level: read.level, years: read.years }
}

// ---- Lines worth a second look
const weakStart =
  /^(?:was |were |been )?(?:primarily |mainly |also )?(?:responsible for|in charge of|tasked with|duties (?:included|include|were)|responsibilities (?:included|include)|worked (?:on|with|in|as)|working (?:on|with)|helped(?: to| with)?|helping|assisted(?: in| with)?|assisting|involved in|participated in|exposed to|familiar with|dealt with|handled)\b/i
const claims =
  /\b(?:team[- ]player|hard[- ]?working|results?[- ](?:driven|oriented)|self[- ]starter|self[- ]motivated|go[- ]getter|detail[- ]oriented|think(?:ing)? outside (?:of )?the box|out[- ]of[- ]the[- ]box|synerg\w+|highly motivated|proven track record|rock ?star|ninja|guru|wear(?:ing)? many hats|dynamic (?:professional|individual|environment)|best[- ]of[- ]breed|excellent communication skills|strong communicator|fast learner|quick learner|passionate)\b/i
// “I built” is about you. “Engineer I” and “Phase I” are not.
const self =
  /(?<![\p{L}\p{N}/&.-])(?:(?<!\p{Lu}\p{L}+ )I(?=\s+\p{Ll}|[’'](?:m|ve|d|ll)\b)|[Mm]y|[Mm]yself|[Ww]e|[Oo]ur|[Hh]e|[Ss]he)(?![\p{L}\p{N}/])/u
const numberWords =
  /\b(?:half|halv(?:ed|ing)|twice|double[ds]?|tripled?|quadrupled|two|three|four|five|six|seven|eight|nine|ten|dozens?|hundreds?|thousands?|millions?|weekly|daily|monthly|first|only|zero)\b/i
const tools =
  /\b(?:[A-Z]{1,4}[-.]?\d{1,4}|(?:Python|HTML|CSS|ES|Java|Node|React|Angular|Vue|Web|Windows|Office|ISO|SOC|Section|Tier|Level|Phase|Q[1-4]|H[12])[ -]?\d[\d.]*)\b/g
// A number that says something. A year, a version or a law’s name doesn’t.
export const counts = (text) => {
  const rest = text.replace(tools, ' ').replace(new RegExp(`\\b${year}\\b`, 'g'), ' ')
  return /\d/.test(rest) || numberWords.test(rest)
}
const opener = (text) => (/^[\p{L}-]+/u.exec(text)?.[0] || '').toLowerCase()

export function lineNotes(lines) {
  const items = lines.filter((l) => l.item)
  const out = []
  const first = {}
  for (const l of items) (first[opener(l.text)] ||= []).push(l)
  for (const l of lines) {
    if (l.heading || (!l.item && l.part !== 'summary' && l.part !== 'objective')) continue
    const notes = []
    const weak = l.item && weakStart.exec(l.text)
    if (weak)
      notes.push({
        id: 'start',
        text: `“${weak[0]}” hides what you did. Start with the action: built, cut, ran, taught, fixed.`,
      })
    const claim = claims.exec(l.text)
    if (claim)
      notes.push({
        id: 'claim',
        text: `“${claim[0]}” is easy to say and hard to check. Swap it for something you did that shows it.`,
      })
    const me = self.exec(l.text)
    if (me) notes.push({ id: 'self', text: `Leave out “${me[0]}”. A résumé is read as yours without it.` })
    if (l.words > 35)
      notes.push({ id: 'long', text: `${l.words} words. Cut it to about 25, or make two lines.` })
    const twice = /(?<![\p{L}\p{N}])(\p{L}{2,}) \1(?![\p{L}\p{N}])/iu.exec(l.text)
    if (twice && !/^(?:that|had)$/i.test(twice[1]))
      notes.push({ id: 'twice', text: `“${twice[0]}” repeats a word.` })
    if (notes.length) out.push({ line: l, notes })
  }
  return {
    notes: out,
    items: items.length,
    counted: items.filter((l) => counts(l.text)).length,
    // Lines that could carry a number, without the ones that already have a note.
    bare: items.filter((l) => !counts(l.text) && !out.some((n) => n.line === l)),
    repeats: Object.entries(first)
      .filter(([w, list]) => w.length > 2 && list.length > 2 && list.length / items.length > 0.2)
      .map(([word, list]) => ({ word, times: list.length })),
  }
}

// ---- The document as a whole
const places = (role) => ({
  code: ['frontend', 'backend'].includes(role),
  show: role === 'ux',
})
export function wholeNotes(text, lines, role = '', years = 0) {
  const out = []
  const add = (id, title, note) => out.push({ id, title, note })
  const total = wordsOf(text).length
  const parts = new Set(lines.filter((l) => l.heading).map((l) => l.part))
  if (/\ufffd|\(cid:\d+\)|[\ue000-\uf0b6\uf0b8-\uf8ff]{2,}/.test(text))
    add(
      'garbled',
      'Some letters don’t survive copying',
      'Your text has broken characters. Hiring software may read the same ones. Export the PDF again from your editor, with a common font.',
    )
  if (lines.some((l) => spaced.test(l.text)))
    add(
      'spaced',
      'Some words arrive as single letters',
      'Letters typed with spaces between them, as in “S K I L L S”, aren’t words to a program. Type the word normally and use letter spacing instead.',
    )
  if (!/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/u.test(text))
    add(
      'email',
      'No email address in this text',
      'If it’s in your document, it may sit in a header or a text box that software skips. Put it in the normal text at the top.',
    )
  if (!parts.has('work') && !parts.has('projects'))
    add(
      'experience',
      'No “Experience” heading found',
      'Use a plain heading such as Experience or Projects. People skim for it, and software sorts by it.',
    )
  else if (!lines.some((l) => (l.part === 'work' || l.part === 'projects') && dateRe.test(l.text)))
    add(
      'dates',
      'No dates in your experience',
      'Add a start and an end to each job, for example “Mar 2022 – Present”.',
    )
  if (!parts.has('skills'))
    add(
      'skills',
      'No “Skills” heading found',
      'A short list helps a recruiter who searches for one tool. Keep it to what you could talk about.',
    )
  const blank =
    /\[(?:your|company|name|insert|city|x|y|z|number|date)[^\]]{0,30}\]|\blorem ipsum\b|\bTODO\b|\bTBD\b|\bX{2,}%?|\bx%/i.exec(
      text,
    )
  if (blank)
    add('blank', `“${blank[0]}” looks unfinished`, 'Fill it in or take it out before you send this.')
  const personal =
    /\b(?:date of birth|d\.?o\.?b\.?|born (?:on|in)|marital status|married|single|nationality|religion|gender|social security|ssn|passport (?:no|number)|age)\s*:/i.exec(
      text,
    )
  if (personal)
    add(
      'personal',
      `“${personal[0].replace(/\s*:$/, '')}” isn’t expected in the US`,
      'US employers don’t need your age, family status, religion or ID numbers on a résumé. Some other countries do ask for a few of these.',
    )
  if (/\breferences?\b.{0,25}\b(?:available|upon|on request|furnished)\b/i.test(text))
    add(
      'references',
      'References can go',
      'Employers ask when they want them. Use the line for something you did.',
    )
  if (parts.has('objective'))
    add(
      'objective',
      'An objective says what you want',
      'Replace it with one or two sentences on what you bring to this job, or leave it out.',
    )
  if (total > 1050 || (total > 650 && years > 0 && years < 5))
    add(
      'length',
      `${total.toLocaleString('en-US')} words is ${total > 1050 ? 'more than two pages' : 'more than one page'}`,
      'One page suits less than ten years of experience, and two are the usual limit. Cut the oldest and the least related lines first.',
    )
  const need = places(role)
  const linked =
    /\b(?:github|gitlab|bitbucket|codepen|behance|dribbble|https?:\/\/|www\.)|\b[\w-]+\.(?:dev|io|me|design|com|net|org)\//i.test(
      text,
    )
  if ((need.code || need.show) && !linked)
    add(
      'links',
      need.show ? 'No link to a portfolio' : 'No link to your work',
      need.show
        ? 'Design roles are usually judged on work you can open. Add a link you’ve tested in a private window.'
        : 'If you have code or a project people can open, add the link. Test it in a private window first.',
    )
  return out
}

const adText =
  /\b(?:you[’']ll|you will|we[’']re looking for|we are looking for|equal opportunity|what we offer|our benefits|apply now|join us|join our)\b/gi
const english = /\b(?:the|and|of|to|with|for|in|on|by|from)\b/gi
export function kindOf(text, lines) {
  const total = wordsOf(text).length
  if (!total) return 'empty'
  if (total < 60) return 'short'
  if ((text.match(english) || []).length / total < 0.025) return 'language'
  const headed = lines.some((l) => l.heading && ['work', 'education', 'projects'].includes(l.part))
  if ((text.match(adText) || []).length > 1 && !headed) return 'ad'
  return 'ok'
}

export function checkResume(text, ad = '') {
  const clean = String(text || '')
    .replace(/\r\n?/g, '\n')
    .slice(0, maxText)
  const lines = readLines(clean)
  const kind = kindOf(clean, lines)
  const match = compare(lines, ad)
  return {
    kind,
    text: clean,
    lines,
    match,
    ...lineNotes(lines),
    whole: wholeNotes(clean, lines, match.role, match.years),
  }
}
export const replaceLine = (text, line, next) =>
  text.slice(0, line.from) + next.replace(/\s*\n\s*/g, ' ').trim() + text.slice(line.to)

// ---- Word files. A .docx is a ZIP with one XML file for the text.
// read(xml) returns a document, so the page uses the browser’s parser and nothing is ever run.
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
export function wordText(doc) {
  const issues = []
  const named = (node, name) => [...node.getElementsByTagNameNS(W, name)]
  const inside = (node, name) => {
    for (let n = node.parentNode; n; n = n.parentNode) if (n.localName === name) return true
    return false
  }
  if (named(doc, 'txbxContent').length)
    issues.push(
      'Part of your text is in text boxes. Many programs skip those, so move it into the normal text.',
    )
  const columns = named(doc, 'cols').some((c) => Number(c.getAttributeNS(W, 'num')) > 1)
  if (named(doc, 'tbl').length || columns)
    issues.push(
      (columns ? 'Your file uses columns.' : 'Your file uses a table.') +
        ' Some programs read across both sides at once. A single column is the safe choice.',
    )
  const seen = new Set()
  const rows = []
  for (const p of named(doc, 'p')) {
    // Word saves a text box twice. Fallback is the copy for old versions.
    if (inside(p, 'Fallback')) continue
    let line = ''
    const walk = (node) => {
      for (const n of node.childNodes) {
        if (n.localName === 'p' || n.localName === 'Fallback') continue
        if (n.namespaceURI === W && n.localName === 't') line += n.textContent
        else if (n.namespaceURI === W && n.localName === 'tab') line += '\t'
        else if (n.namespaceURI === W && (n.localName === 'br' || n.localName === 'cr')) line += '\n'
        else if (n.namespaceURI === W && n.localName === 'noBreakHyphen') line += '-'
        else if (n.namespaceURI !== W || !['pPr', 'rPr', 'delText', 'instrText'].includes(n.localName))
          walk(n)
      }
    }
    walk(p)
    const list =
      named(p, 'numPr').length > 0 || /list/i.test(named(p, 'pStyle')[0]?.getAttributeNS(W, 'val') || '')
    const text = line.replace(/[ \u00a0]+/g, ' ').trimEnd()
    if (inside(p, 'txbxContent')) {
      if (seen.has(text)) continue
      seen.add(text)
    }
    rows.push(list && text.trim() ? '• ' + text.trim() : text)
  }
  return {
    text: rows
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
    issues,
  }
}
