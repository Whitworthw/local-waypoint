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
