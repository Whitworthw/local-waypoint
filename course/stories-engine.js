// Rules for the story bank. Pure code: no React, no storage, no guessing with AI.
// Notes only point at the learner's own words. They never write a sentence for the story.
import { fields, followUps, marks, questions, themeById, themes } from './stories-data.js'

export const pace = 140 // words a minute at a calm speed
export const maxThemes = 6
export const maxStories = 60
export const enough = 6
const plainText = (s) => (s || '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"')
export const words = (s) => (s || '').trim().split(/\s+/).filter(Boolean).length
export const spoken = (s) => Math.round((words(s) / pace) * 60)
export const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
export const about = (s) => (s < 60 ? s + ' seconds' : clock(s) + ' minutes')

export const filled = (story, id) => !!(story[id] || '').trim()
export const hasText = (story) => filled(story, 'title') || fields.some((f) => filled(story, f.id))
export const live = (items) => items.filter((s) => !s.gone)
export const nameOf = (story) => story.title.trim() || 'Untitled story'
// Ready to tell: a situation, what you did and what came of it. Task and lesson make it better.
export const isReady = (story) => ['situation', 'action', 'result'].every((id) => filled(story, id))
export const nextField = (story) => fields.find((f) => !filled(story, f.id))?.id || null
export const storySeconds = (story) => spoken(fields.map((f) => story[f.id]).join(' '))

// The saved record has one list of names. Themes and the notes someone chose to ignore share it.
const quietMark = 'ok-'
export const themesOf = (story) => story.tags.filter((t) => themeById[t])
export const quietOf = (story) =>
  story.tags.filter((t) => t.startsWith(quietMark)).map((t) => t.slice(quietMark.length))
export function toggleTheme(story, id) {
  const has = story.tags.includes(id)
  if (!themeById[id] || (!has && themesOf(story).length >= maxThemes)) return story.tags
  // Themes come first, so a long list can never push one out.
  return has
    ? story.tags.filter((t) => t !== id)
    : [...themesOf(story), id, ...story.tags.filter((t) => !themeById[t])]
}
export const setQuiet = (story, id, on) => {
  const rest = story.tags.filter((t) => t !== quietMark + id)
  return on ? [...rest, quietMark + id] : rest
}

const count = (text, pattern) => (text.match(pattern) || []).length
const buzz =
  /\b(synerg\w*|leverag(?:e|ed|ing)|utili[sz](?:e|ed|es|ing)|paradigm\w*|holistic\w*|best[- ]in[- ]class|low[- ]hanging fruit|move the needle|circle back|deep[- ]dive[ds]?|value[- ]adds?|ideat\w*|operationali[sz]\w*|actionable|(?:the|have|had|enough|no|any) bandwidth(?= (?:to|for))|learnings|thought leader\w*|boil the ocean|stakeholder alignment|cross[- ]functional\w*|deliverables?)\b/gi
// Names that a recruiter knows, and words that people put in capitals to stress them.
const known = (
  'US USA UK EU TV OK ID PDF HR IT AI CEO FAQ DIY PC USB GPS ATM ER NGO PHD MBA AM PM CV SMS WC BBC NYC LA DC ' +
  'UI UX API CSS HTML SQL URL PTO GPA Q1 Q2 Q3 Q4 ' +
  'NOT NO YES AND BUT ALL ANY NEVER ALWAYS ONLY VERY MY ME WE HE SHE IT THEY THE WHY HOW WHAT EVERY'
).split(' ')
const explains = (text, name) => text.includes('(' + name + ')') || text.includes(name + ' (')
export function jargon(raw) {
  const text = plainText(raw)
  const found = [...text.matchAll(buzz)].map((m) => m[0])
  const letters = count(text, /[a-z]/gi)
  // Someone who types in capitals isn't using abbreviations.
  if (letters && count(text, /[A-Z]/g) / letters < 0.5)
    for (const [name] of text.matchAll(/\b[A-Z][A-Z0-9]{1,5}\b/g)) {
      if (!known.includes(name) && !explains(text, name)) found.push(name)
    }
  return [...new Map(found.map((w) => [w.toLowerCase(), w])).values()].slice(0, 3)
}
// Only what is said about people. "A crazy week", "the report was useless" and "I had no idea" are fine.
const person =
  '(?:he|she|they|you|boss|managers?|supervisor|lead|director|colleagues?|coworkers?|team|teammates?|clients?|customers?|people|company|workplace|culture|guy|person)'
const harshWords = '(?:incompetent|lazy|useless|stupid|clueless|hopeless|toxic|crazy|terrible)'
const blameWords = [
  new RegExp(
    '\\b' +
      person +
      "(?: (?:was|were|is|are)|'(?:s|re))(?: (?:just|so|very|really|pretty|completely|totally|always|a|an))* (" +
      harshWords +
      ')\\b',
    'gi',
  ),
  new RegExp('\\b(' + harshWords + ' ' + person + ')\\b', 'gi'),
  /\b(idiots?|(?:his|her|their|your) (?:own )?(?:fault|mistake)|(?:he|she|they|manager|boss|team) (?:was|were) to blame)\b/gi,
  // The same words about yourself are honest, so the subject counts.
  /(?<!\b(?:i|we|i'd|we'd|and) )\b(never listen(?:s|ed)|(?:didn't|did not|doesn't) care(?! for)|had no (?:idea|clue))\b/gi,
]
export function blame(raw) {
  const text = plainText(raw)
  return [
    ...new Set(blameWords.flatMap((r) => [...text.matchAll(r)].map((m) => m[1].toLowerCase()))),
  ].slice(0, 2)
}
const ours = (t) => count(t, /\b(?:[Ww]e|WE|[Oo]ur|us)\b/g)
const mine = (t) => count(t, /\bi\b(?!\.e)|\b(?:my|me|myself)\b/gi)
const choices =
  /\b(decid|decision|chose|choos|picked|instead|rather|because|disagree|option|risk|trade|but\b|however|although|pushed back|refus|declin|convinc|persuad|argu|worr|consider|could have|hesitat|doubt|suggest|whether|compromis|priorit|versus|vs\b|so that|until)/i
const amounts =
  /\d|\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozen|half|third|quarter|twice|double[ds]?|tripled|hundreds?|thousands?|percent|zero|none|nobody|no one|every (?:day|week|time))\b/i
const visible =
  /\b(stopp?ed|still|shipped|launched|merged|moved|agreed|adopted|every day|daily|caught|apologi[sz]ed|took over|started using|signed|renewed|stayed|passed|faster|slower|shorter|longer|cheaper|quicker|fewer|less|dropped|fell|rose|grew|finished|delivered|opened|approved|came back|returned|on time|no longer|not once|thank|hired|promoted|failed|lost|won|cancel|didn't work|did not work|asked (?:me|us|for)|copied)/i
// A claim about how much something changed. A signed contract needs no proof, and neither does a head count.
const change =
  /%|\b(percent|from\b.{1,40}\bto\b|half|twice|double[ds]?|tripled|faster|slower|shorter|longer|cheaper|quicker|fewer|less|cut|saved?|reduced|increased|improved|dropped|fell|rose|grew|went (?:up|down))\b/i
const proof =
  /\b(count|measur|track|timed|compar|survey|report|logs?\b|logged|record|check|ask|told|said|say|saw|see|notic|spreadsheet|dashboard|data\b|list|review|invoice|test|feedback|wrote|thank|confirm|according|watched|trace|monitor|analytics|estimate|roughly|kept|receipt|score|grade|email|message|call)/i
const cliche =
  /\b(communication is (?:key|important)|teamwork (?:is|makes)|hard work (?:pays|always|beats)|never give up|always do (?:my|your) best|anything is possible|be more careful|believe in yourself)\b/i
const list = (found) =>
  found
    .map((w) => '“' + w + '”')
    .join(', ')
    .replace(/, (?=[^,]*$)/, ' and ')

// Notes for one story: { id, field, title, why, how }. Every one can be ignored.
export function notes(story) {
  const out = []
  const add = (id, field, title, why, how) => out.push({ id, field, title, why, how })
  const n = Object.fromEntries(fields.map((f) => [f.id, words(story[f.id])]))
  const text = Object.fromEntries(fields.map((f) => [f.id, plainText(story[f.id])]))

  const all = fields.map((f) => text[f.id]).join(' ')

  if (n.situation > 55)
    add(
      'situation',
      'situation',
      'The setup is about ' + spoken(story.situation) + ' seconds long',
      'Listeners wait for your part. Fifteen seconds is usually enough to follow it.',
      'Cut what you could answer if they ask, such as names, tools or history.',
    )
  else if (n.situation + n.task > 75)
    add(
      'setup',
      'task',
      'Situation and task are long together',
      'They take about ' + spoken(story.situation + ' ' + story.task) + ' seconds before you do anything.',
      'Keep the sentence that the story doesn’t work without.',
    )
  if (n.action >= 10) {
    const [we, i] = [ours(text.action), mine(text.action)]
    if (we && !i)
      add(
        'we',
        'action',
        'This says “we”, but never “I”',
        'It’s generous to your team. But the interviewer can’t tell what you did.',
        'Start two sentences with “I”. Keep “we” for what you really did together.',
      )
    else if (we >= 4 && we > i * 2)
      add(
        'we',
        'action',
        '“We” appears ' + we + ' times, “I” only ' + i,
        'Your own part gets hard to see.',
        'Change one “we” to the person who did it.',
      )
  }
  if (n.action >= 20 && !choices.test([text.situation, text.task, text.action].join(' ')))
    add(
      'choice',
      'action',
      'Where was the hard part?',
      'There’s no choice, doubt or disagreement in it yet. That’s the part that shows how you think.',
      'Was there another way to do it? Say why you didn’t take it.',
    )
  if (n.action >= 6 && n.action < 25 && n.result)
    add(
      'thin',
      'action',
      'Your action is about ' + spoken(story.action) + ' seconds long',
      'This is the part they learn the most from. It can take a minute or more.',
      'What did you do first? And after that?',
    )
  if (n.result >= 5) {
    if (!amounts.test(text.result) && !visible.test(text.result))
      add(
        'number',
        'result',
        'What could someone have seen?',
        'There’s no number and no visible change here yet, so the result is hard to picture.',
        'Use a count, a date or something a person did. If you don’t have one, say what you noticed.',
      )
    else if (change.test(text.result) && !proof.test(text.result))
      add(
        'proof',
        'result',
        'How do you know?',
        '“How did you measure that?” is a common follow-up.',
        'Add where it comes from: a list, a report, or what someone told you. An estimate is fine if you call it one.',
      )
  }
  if (n.lesson && (cliche.test(text.lesson) || (n.lesson < 5 && !mine(text.lesson))))
    add(
      'lesson',
      'lesson',
      'Could anyone have written this?',
      'A general lesson is easy to forget. A habit is easy to believe.',
      'What do you do now that you didn’t do before?',
    )
  // Each word is mentioned once, in the part where a stranger meets it first.
  const seen = new Set()
  for (const f of fields) {
    const terms = jargon(story[f.id]).filter((w) => !seen.has(w.toLowerCase()) && !explains(all, w))
    for (const w of terms) seen.add(w.toLowerCase())
    if (terms.length)
      add(
        'jargon',
        f.id,
        'Would a stranger know ' + list(terms) + '?',
        'The first person you talk to may work in a different field.',
        'Say it the way you’d tell a friend, or explain it in three words.',
      )
    const harsh = blame(story[f.id])
    if (harsh.length)
      add(
        'blame',
        f.id,
        list(harsh) + ' may sound like blame',
        'It may be true. But the listener only hears your side, and wonders how you’d talk about them.',
        'Say what happened and what the other person was trying to do.',
      )
  }
  const total = storySeconds(story)
  const setup = n.situation + n.task > 45
  if (total > 150)
    add(
      'length',
      'all',
      'Out loud, this takes about ' + about(total),
      'Two minutes is a good length. After that, people start to wait for the end.',
      setup
        ? 'Shorten the situation first. Keep your choice and the result.'
        : 'Leave out steps that they can ask about. Keep your choice and the result.',
    )
  return out
}
export const activeNotes = (story) => {
  const quiet = quietOf(story)
  return notes(story).filter((x) => !quiet.includes(x.id))
}

// Which themes have a story that's ready, and which are still open.
export function coverage(items) {
  const own = live(items)
  return themes.map((theme) => {
    const all = own.filter((s) => s.tags.includes(theme.id))
    const ready = all.filter(isReady)
    return { theme, ready, started: all.filter((s) => !isReady(s)), covered: ready.length > 0 }
  })
}
export const gaps = (items) => coverage(items).filter((c) => !c.covered)

// Stories that fit a question, best first. Between equals, the one told less often wins.
export function matches(question, items, runs = []) {
  const told = (s) => runs.filter((r) => r.story === s.id).length
  const overlap = (s) => question.themes.filter((t) => s.tags.includes(t)).length
  const first = (s) => (s.tags.includes(question.themes[0]) ? 1 : 0)
  const rank = (s) => overlap(s) * 2 + first(s) + (isReady(s) ? 3 : 0)
  return live(items)
    .filter(overlap)
    .sort((a, b) => rank(b) - rank(a) || told(a) - told(b))
}

export const inFamily = (q, family) => !family || !q.roles.length || q.roles.includes(family)
export const pool = ({ family = '', theme = '' } = {}) =>
  questions.filter((q) => inFamily(q, family) && (!theme || q.themes.includes(theme)))
// New questions come first, and the ones for the chosen role come up more often. After that,
// the ones with the fewest checks come back, and never the same question twice in a row.
export function draw(filter, runs = [], last = '', random = Math.random) {
  const all = pool(filter)
  const others = all.filter((q) => q.id !== last)
  const from = others.length ? others : all
  if (!from.length) return null
  const latest = new Map(runs.map((r) => [r.question, r]))
  const fresh = from.filter((q) => !latest.has(q.id))
  const score = (q) => latest.get(q.id).marks.length
  const low = fresh.length ? 0 : Math.min(...from.map(score))
  const list = fresh.length ? fresh : from.filter((q) => score(q) === low)
  const weighted = list.flatMap((q) => (filter.family && q.roles.length ? [q, q, q] : [q]))
  return weighted[Math.floor(random() * weighted.length)]
}
// A question to try a certain story on.
export function questionFor(story, runs = [], random = Math.random) {
  const asked = new Set(runs.map((r) => r.question))
  const fit = questions.filter((q) => !q.roles.length && story.tags.includes(q.themes[0]))
  const list = fit.filter((q) => !asked.has(q.id))
  const from = list.length ? list : fit.length ? fit : questions.filter((q) => q.id === 'most-proud')
  return from[Math.floor(random() * from.length)]
}
export function followUp(question, last = '', random = Math.random) {
  const fit = followUps.filter(
    (f) => f.id !== last && (!f.themes.length || f.themes.some((t) => question.themes.includes(t))),
  )
  return fit[Math.floor(random() * fit.length)]
}

// What to say about the length of a spoken answer.
export function lengthNote(seconds) {
  if (seconds < 45) return 'Short. There’s room for one choice and why you made it.'
  if (seconds < 90) return 'Brief and easy to follow. Add a reason or a result if you left one out.'
  if (seconds <= 135) return 'A good length. The listener still has time to ask.'
  if (seconds <= 180) return 'A little long. Shorten the background first.'
  return 'Long. Try it once more with half the background.'
}
// Where a two-minute answer usually is after some seconds.
export const cue = (seconds) =>
  seconds < 25
    ? 'Set the scene'
    : seconds < 90
      ? 'What you did, and why'
      : seconds < 110
        ? 'What changed, and how you know'
        : seconds < 120
          ? 'What you learned'
          : seconds < 150
            ? 'Bring it to an end'
            : 'Finish this sentence, then stop'

// Long pauses in a recording. Loudness is measured in slices of 50 ms and compared with the
// recording's own quiet and loud parts. Returns null when the two are too close to tell apart.
export function findPauses(samples, rate, shortest = 3) {
  const size = Math.max(1, Math.round(rate * 0.05))
  const loud = []
  for (let i = 0; i + size <= samples.length; i += size) {
    let sum = 0
    for (let n = i; n < i + size; n++) sum += samples[n] * samples[n]
    loud.push(Math.sqrt(sum / size))
  }
  if (loud.length < 20) return null
  const sorted = [...loud].sort((a, b) => a - b)
  const at = (p) => sorted[Math.floor((sorted.length - 1) * p)]
  const [quiet, voice] = [at(0.05), at(0.97)]
  if (voice < 0.004) return { silent: true, pauses: [] }
  if (voice < quiet * 4) return null
  const limit = Math.max(voice * 0.08, Math.min(quiet * 2.5, voice * 0.3))
  const pauses = []
  let start = -1 // Silence before the first word isn't a pause in the answer.
  for (let i = 0; i < loud.length; i++) {
    if (loud[i] <= limit) continue
    const length = (i - start - 1) * 0.05
    if (start >= 0 && length >= shortest) pauses.push(Math.round(length * 10) / 10)
    start = i
  }
  return { silent: false, pauses }
}
export function pauseNote(found) {
  if (found?.failed) return 'This browser couldn’t measure the pauses. You can still listen to it.'
  if (!found) return 'Pauses couldn’t be measured. There’s too much sound in the background.'
  if (found.silent) return 'This recording is almost silent. Check which microphone your browser uses.'
  if (!found.pauses.length) return 'No pause longer than 3 seconds.'
  const longest = Math.max(...found.pauses)
  return found.pauses.length === 1
    ? 'One pause of ' + longest + ' seconds. A pause to think is fine.'
    : found.pauses.length +
        ' pauses longer than 3 seconds. The longest took ' +
        longest +
        '. Pauses to think are fine.'
}

// One gentle next step for the first screen.
export function nextStep(items, runs) {
  const own = live(items)
  if (!own.length)
    return {
      title: 'Find your first story',
      text: 'Five minutes, one question at a time. Rough notes are enough for today.',
      label: 'Start',
      href: '#stories/find',
    }
  const open = own.filter((s) => !isReady(s)).sort((a, b) => b.at - a.at)[0]
  if (open)
    return {
      title: 'Pick up where you left off',
      text: '“' + nameOf(open) + '” is waiting for one short answer.',
      label: 'Continue',
      href: '#stories/write/' + open.id + '/' + nextField(open),
    }
  if (!runs.length)
    return {
      title: 'Say one out loud',
      text: 'You have a story that’s ready. Telling it once shows you more than reading it five times.',
      label: 'Practice',
      href: '#stories/practice',
    }
  const missing = gaps(own)
  const told = Math.max(0, ...runs.map((r) => r.at)) > Math.max(...own.map((s) => s.at))
  if (own.length < enough && missing.length && told)
    return {
      title: 'Fill one gap',
      text: 'You don’t have a story yet for “' + missing[0].theme.name + '”.',
      label: 'Find a moment',
      href: '#stories/find/' + missing[0].theme.id,
    }
  return {
    title: 'Practice one question',
    text: 'Think for 30 seconds, answer in two minutes. One is enough for today.',
    label: 'Practice',
    href: '#stories/practice',
  }
}
// The latest answer for each question, newest first.
export function results(runs) {
  const latest = new Map()
  for (const r of runs) {
    const q = questions.find((x) => x.id === r.question)
    if (q) latest.set(q.id, { q, run: r, times: (latest.get(q.id)?.times || 0) + 1 })
  }
  return [...latest.values()].sort((a, b) => b.run.at - a.run.at)
}
export function suggestion(items, runs) {
  const done = results(runs)
  if (!done.length) return null
  const missed = marks
    .map(([id, label]) => ({ id, label, n: done.filter((d) => !d.run.marks.includes(id)).length }))
    .sort((a, b) => b.n - a.n)[0]
  const weak = done
    .filter((d) => d.run.marks.length < 4)
    .sort((a, b) => a.run.marks.length - b.run.marks.length)[0]
  if (weak)
    return {
      text: 'Try “' + weak.q.ask + '” once more. The second time is usually much easier.',
      id: weak.q.id,
    }
  if (done.length >= 3 && missed.n >= 2)
    return { text: 'In your next answer, listen for one thing: “' + missed.label + '.”', id: '' }
  const tried = new Set(done.flatMap((d) => d.q.themes))
  const fresh = coverage(items).find((c) => c.covered && !tried.has(c.theme.id))
  if (fresh) {
    const q = questions.find((x) => !x.roles.length && x.themes[0] === fresh.theme.id)
    return { text: 'You have a story for “' + fresh.theme.name + '” that you haven’t told yet.', id: q.id }
  }
  return { text: 'You’re in good shape. Take a new question, or stop here for today.', id: '' }
}

// The first sentence, for the overview. Abbreviations such as "Dr." don't end one.
export function firstSentence(raw, max = 180) {
  const text = (raw || '').trim().replace(/\s+/g, ' ')
  const end = [...text.matchAll(/[.!?]["”’]?(?=\s+["“‘]?[A-Z0-9])/g)].find(
    (m) => !/\b(?:Dr|Mr|Mrs|Ms|St|No|vs|e\.g|i\.e|approx|[A-Z])$/.test(text.slice(0, m.index)),
  )
  const first = end ? text.slice(0, end.index + end[0].length) : text
  return first.length <= max ? first : first.slice(0, first.lastIndexOf(' ', max) || max).trimEnd() + '…'
}
const heading = (s, mark) => s + '\n' + mark.repeat(Math.min(s.length, 60)) + '\n'
export function exportText(items, when = new Date()) {
  const own = live(items).filter(hasText)
  const date = when.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
  const parts = [heading('My stories', '='), 'Saved on ' + date + '. Private notes for interviews.\n']
  for (const s of own) {
    parts.push(heading(nameOf(s), '-'))
    const tags = themesOf(s).map((t) => themeById[t].name)
    if (tags.length) parts.push('Good for: ' + tags.join(', ') + '\n')
    for (const f of fields) if (filled(s, f.id)) parts.push(f.name + '\n' + s[f.id].trim() + '\n')
  }
  parts.push(heading('Which story for which theme', '-'))
  for (const c of coverage(own))
    parts.push(c.theme.name + ': ' + (c.ready.map(nameOf).join(', ') || 'no story yet'))
  return parts.join('\n') + '\n'
}

export const newId = (now = Date.now(), random = Math.random) =>
  's' +
  now.toString(36) +
  Math.floor(random() * 46656)
    .toString(36)
    .padStart(3, '0')
export const blank = (id, now = Date.now()) => ({
  id,
  title: '',
  tags: [],
  situation: '',
  task: '',
  action: '',
  result: '',
  lesson: '',
  at: now,
  gone: false,
})
export const erased = (story, now = Date.now()) => ({ ...blank(story.id, now), gone: true })
// Put changed stories back in their place. New ones go first. Deleted ones go last, so that the
// limit on saved items can only ever drop those.
export function place(items, changed) {
  const next = new Map(changed.map((s) => [s.id, s]))
  const known = new Set(items.map((s) => s.id))
  const all = [...changed.filter((s) => !known.has(s.id)), ...items.map((s) => next.get(s.id) || s)]
  return [...all.filter((s) => !s.gone), ...all.filter((s) => s.gone)]
}
