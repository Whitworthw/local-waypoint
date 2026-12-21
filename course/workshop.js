// The option and its feedback stay together. The selected answer is stored by index.
export function decision({ options, ...lesson }) {
  return {
    ...lesson,
    mode: 'choice',
    choices: options.map(([text]) => text),
    reasons: options.map(([, why]) => why),
  }
}

// A board is a fixed snapshot. Opening lessons out of order cannot strand a student.
// Only the selected column per card is persisted, never imported rules or functions.
export function gradeBoard(lesson, moves) {
  const tally = lesson.cards.reduce((n, c, i) => n + ((moves[i] ?? 0) === 1 ? c.points : 0), 0)
  const problem = lesson.cards.findIndex((c, i) => (moves[i] ?? 0) !== c.to)
  if (lesson.capacity && tally > lesson.capacity)
    return {
      ok: false,
      feedback:
        'You selected ' +
        tally +
        ' points. Leave room for support by staying at or below ' +
        lesson.capacity +
        '.',
    }
  if (problem !== -1) {
    const card = lesson.cards[problem]
    return { ok: false, feedback: card.id + ' · ' + card.why }
  }
  return { ok: true, feedback: lesson.success }
}
export function describeBoard(lesson, moves) {
  return lesson.cards
    .map((c, i) => c.id + ' · ' + c.title + ' → ' + lesson.columns[moves[i] ?? 0])
    .join('\n')
}

// A mock round is a list of spoken questions with the points a strong answer covers.
export const round = (lesson) => ({
  mode: 'round',
  minutes: lesson.prompts.reduce((n, p) => n + p.minutes, 0),
  ...lesson,
})
// Prompts can change between versions. Read each saved answer by position and drop what no longer fits.
export function readRound(lesson, saved) {
  return lesson.prompts.map((p, i) => {
    const a = Array.isArray(saved) ? saved[i] : null
    return {
      notes: typeof a?.notes === 'string' ? a.notes : '',
      open: a?.open === true,
      hits: Array.isArray(a?.hits)
        ? a.hits.filter((n) => Number.isInteger(n) && n >= 0 && n < p.points.length)
        : [],
    }
  })
}
export function gradeRound(lesson, saved) {
  const answers = readRound(lesson, saved)
  const total = lesson.prompts.reduce((n, p) => n + p.points.length, 0)
  const covered = answers.reduce((n, a) => n + a.hits.length, 0)
  const left = answers.filter((a) => !a.open).length
  if (left)
    return {
      ok: false,
      feedback: 'Answer and score ' + (left === 1 ? 'one more question.' : left + ' more questions.'),
    }
  const weak = lesson.prompts.filter((p, i) => answers[i].hits.length * 2 < p.points.length)
  const score = 'You covered ' + covered + ' of ' + total + ' points.'
  if (weak.length)
    return {
      ok: false,
      feedback:
        score +
        ' Read the sample, then answer again and cover at least half the points for: ' +
        weak[0].ask,
    }
  return { ok: true, feedback: score + ' Practice again until each answer sounds natural.' }
}
export function describeRound(lesson, saved) {
  const answers = readRound(lesson, saved)
  return lesson.prompts
    .map(
      (p, i) =>
        p.ask +
        '\n' +
        (answers[i].notes || 'No notes.') +
        '\nCovered ' +
        answers[i].hits.length +
        ' of ' +
        p.points.length +
        ' points.',
    )
    .join('\n\n')
}
