'use strict';

// Each topic has two independent exercises. No model calls or chat text in a plan.
const cramBank = { ...morningBank, ...morningArrays };
const cramLabel = (k) => (k === 'ternary' ? 'Ternary ? :' : topics[k].label);
const predictionKeys = [
  'arrow',
  'nullish',
  'filter',
  'reduce',
  'Map',
  'sort',
  'splice',
  'Set',
  'closure',
  'Promise.all',
];
const guidedKeys = [
  'arrow',
  'optional',
  'map',
  'reduce',
  'Map',
  'sort',
  'splice',
  'Set',
  'closure',
  'Promise.all',
];
const arrayKeys = [
  'map',
  'filter',
  'reduce',
  'reduce',
  'sort',
  'splice',
  'splice',
  'swap',
  'remainder',
  'Set',
];

function questionTopics(question) {
  const q = question.toLowerCase();
  const found = new Set(conceptNames(question));
  const aliases = [
    [/\?\?|\b(?:nullish|double question mark)\b/, 'nullish'],
    [/\?\.|\boptional chaining\b/, 'optional'],
    [
      /\b(?:ternary|conditional operator|single question mark)\b|(?:^|\s)\?\s+(?:and|vs|:)|\?[^?]+ : /,
      'ternary',
    ],
    [/\b(?:seed|accumulator|reducer|initial value|running total|reduce)\b/, 'reduce'],
    [/=>|\b(?:arrow functions?|implicit return|curly braces|explicit return)\b/, 'arrow'],
    [
      /\b(?:reorder\w*|mov(?:e|ing) (?:an? |the )?(?:items?|elements?|tabs?|array)|array movement)\b/,
      'splice',
    ],
    [/\b(?:dedup\w*|unique values|remove duplicates)\b/, 'Set'],
    [/\b(?:comparator|numeric sort|sort(?:ing)? numbers)\b/, 'sort'],
    [/\b(?:promise[s]?|await)\b/, 'async'],
    [/\b(?:modulo|wrap around|wraparound)\b/, 'remainder'],
    [/\b(?:truthy|falsy|predicate)\b/, 'filter'],
  ];
  for (const [rule, key] of aliases) if (rule.test(q)) found.add(key);
  if (found.has('Promise.all')) found.delete('async');
  // Avoid reading ordinary English words as API names.
  for (const k of ['at', 'with', 'every', 'some', 'find', 'Set', 'join', 'includes']) {
    if (
      found.has(k) &&
      !new RegExp(
        '(?:\\.|\\b(?:new|the|does|use|is|vs|and|about|explain)\\s+)' + k + '\\b|\\b' + k + '\\s*\\(',
        'i',
      ).test(q) &&
      !(k === 'Set' && (/\bSet\b/.test(question) || /dedup|unique|duplicates/.test(q)))
    )
      found.delete(k);
  }
  return [...found].filter((k) => Object.hasOwn(cramBank, k));
}

function makeCramPlan(state, log, chats, mocks = {}, practice = {}) {
  const stats = new Map();
  function item(key) {
    if (!stats.has(key))
      stats.set(key, { key, misses: 0, failed: 0, unresolved: false, asks: 0, named: 0, hints: 0 });
    return stats.get(key);
  }
  for (const [i, d] of guidedLessons.entries()) {
    const choice = state.answers?.[i];
    if (Number.isInteger(choice) && choice !== d.correct) item(predictionKeys[i]).misses++;
  }
  for (const [bank, keys] of [
    ['guided', guidedKeys],
    ['arrays', arrayKeys],
  ]) {
    const events = log[bank]?.events || [];
    keys.forEach((key, i) => {
      const current = events.filter((e) => e.round === i + 1);
      const tests = current.filter(
        (e) => e.type === 'run' && ['failed', 'syntax error', 'time limit', 'passed'].includes(e.status),
      );
      const failures = tests.filter((e) => e.status !== 'passed');
      const prior =
        current.some((e) => e.type === 'restored' && e.passed === false) ||
        (bank === 'guided' && state.passed?.[i] === false);
      if (failures.length || prior) {
        const entry = item(key);
        entry.failed += failures.length || 1;
        entry.unresolved ||= tests.at(-1)?.status !== 'passed';
        // A missing return and a zero replaced by || deserve their own review.
        if (
          key !== 'arrow' &&
          failures.some(
            (e) => /=>\s*\{[^{}]*\}/.test(e.code) && e.results?.some((t) => /undefined/.test(t.issue)),
          )
        )
          item('arrow').related = true;
        if (bank === 'guided' && i === 1 && failures.some((e) => /\|\|/.test(e.code)))
          item('nullish').related = true;
      }
      const hints = current.filter((e) => ['answer', 'hint'].includes(e.type)).length;
      if (hints) item(key).hints += hints;
    });
  }

  // Match each mock part to the nearest refresher topic, not to its page number.
  const mockTopics = {
    search: ['filter', 'slice', 'remainder'],
    tree: ['forOf', 'push', 'includes'],
    cards: ['optional', 'Set', 'filter'],
  };
  for (const [id, keys] of Object.entries(mockTopics)) {
    keys.forEach((key, i) => {
      const events = mocks[id]?.parts?.[i]?.events;
      if (!Array.isArray(events)) return;
      const runs = events.filter(
        (e) => e.type === 'run' && ['passed', 'failed', 'syntax error', 'time limit'].includes(e.status),
      );
      const failures = runs.filter((e) => e.status !== 'passed').length;
      const hints = events.filter((e) => ['answer', 'hint'].includes(e.type)).length;
      if (!failures && !hints) return;
      const entry = item(key);
      entry.failed += failures;
      entry.unresolved ||= failures > 0 && runs.at(-1)?.status !== 'passed';
      entry.hints += hints;
    });
  }
  // Keep earlier mistakes in the plan, but a successful retry clears the
  // unresolved flag on that question. Visiting the picker alone adds nothing.
  for (const [topic, rounds] of Object.entries(practice?.topics || {})) {
    const key = topic === 'uiClosures' ? 'closure' : topic;
    if (!Object.hasOwn(cramBank, key) || !Array.isArray(rounds)) continue;
    const pending = new Set();
    for (const r of rounds)
      for (const p of r.parts || []) {
        for (const e of p.events || []) {
          if (e.type === 'run' && e.status === 'passed') pending.delete(p.n);
          if (e.type === 'run' && ['failed', 'syntax error', 'time limit'].includes(e.status)) {
            item(key).failed++;
            pending.add(p.n);
          }
          if (['hint', 'answer', 'skip'].includes(e.type)) item(key).hints++;
        }
      }
    if (pending.size) item(key).unresolved = true;
  }
  for (const [thread, turns] of Object.entries(chats)) {
    if (!Array.isArray(turns)) continue;
    const [area, n] = thread.split('-');
    let last = [];
    for (const turn of turns) {
      if (typeof turn?.question !== 'string') continue;
      // A specific question about reduce on the map page belongs to reduce.
      const explicit = questionTopics(turn.question);
      let keys = explicit;
      if (
        !keys.length &&
        /^(?:why|how so|what about|explain it|give me an example|say more|simpler|and if)\b/i.test(
          turn.question,
        )
      )
        keys = last;
      if (!keys.length) {
        const fromPage =
          area === 'guided'
            ? (turn.phase === 'predict' ? predictionKeys : guidedKeys)[n]
            : area === 'arrays'
              ? arrayKeys[n]
              : area === 'reference'
                ? thread.slice(10)
                : area === 'trace'
                  ? ['map', 'reduce', 'splice', 'swap', 'filter', 'reduce', 'splice'][n]
                  : area === 'mock'
                    ? mockTopics[n]?.[+thread.split('-')[2]]
                    : area === 'drills' && n === 'uiClosures'
                      ? 'closure'
                      : area === 'cram' || area === 'drills'
                        ? n
                        : null;
        const related = turn.reviewTopic ? questionTopics(turn.reviewTopic)[0] : null;
        const key = [related, turn.topic, fromPage].find((k) => Object.hasOwn(cramBank, k));
        if (key) keys = [key];
      }
      last = keys.slice(0, 3);
      for (const k of last) {
        const s = item(k);
        s.asks++;
        if (explicit.includes(k)) s.named++;
      }
    }
  }
  const score = (s) =>
    s.misses * 9 +
    (s.unresolved ? 7 : 0) +
    Math.min(s.failed, 3) * 2 +
    Math.min(s.asks, 3) * 3 +
    Math.min(s.named, 2) * 2 +
    Math.min(s.hints, 2) +
    (s.related ? 3 : 0);
  const ranked = [...stats.values()].sort((a, b) => score(b) - score(a));
  // Reserve representation for both signals when either would be crowded out.
  const chosen = new Set();
  function choose(s) {
    if (s && chosen.size < 5) chosen.add(s);
  }
  choose(ranked.find((s) => s.misses || s.failed));
  choose(ranked.find((s) => s.named) || ranked.find((s) => s.asks));
  ranked.forEach(choose);
  for (const k of ['map', 'reduce', 'splice', 'filter', 'nullish']) choose(item(k));
  return [...chosen]
    .sort((a, b) => score(b) - score(a))
    .map((s) => {
      const reasons = [];
      if (s.misses) reasons.push('Missed prediction');
      if (s.failed) reasons.push(s.unresolved ? 'Failed test run' : 'Needed a retry');
      if (s.asks) reasons.push(s.asks === 1 ? 'Tutor question' : s.asks + ' tutor questions');
      if (!reasons.length && s.hints) reasons.push('Used help');
      if (!reasons.length && s.related) reasons.push('Related to a failed test');
      return {
        key: s.key,
        reason: reasons.slice(0, 2).join(' · ') || 'Warm-up',
        personal: reasons.length > 0,
      };
    });
}
