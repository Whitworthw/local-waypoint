'use strict';

// An explanation stays tied to the selected round. Each entry pairs a task
// summary with a reasoning cue and an illustrative case in that lesson.
function explainExercise(question, context) {
  const { d, phase, guided, index, keys = [], choice, run, draft = '' } = context;
  if (!d || !['predict', 'code'].includes(phase)) return null;
  const q = String(question).toLowerCase().replace(/[’']/g, '').trim();
  const prev = (context.previousQuestion || '').toLowerCase();
  const reply = (text) => ({ text, topic: keys[0] || d.method });
  const inline = (s) => '`' + String(s).replaceAll('`', 'ˋ') + '`';
  const lit = (x) => inline(JSON.stringify(x));
  const follow =
    /^(why|how so|say more|another|one more|go on|explain that|simpler|explain it again)[?!. ]*$/.test(q);
  const hint =
    /\b(hints?|clues?|nudge|stuck|lost|need help|where (do|should|can) i (begin|start)|how (do|can|should) i (start|approach|solve) (this|it))\b/.test(
      q,
    ) || /^help( me)?[!?. ]*$/.test(q);
  const clarify =
    /\b(what(s| is) (this|the (task|goal|question|exercise|prompt|problem)) (asking|about|doing)|what (am i|should i|do i|are we) (supposed to|meant to|trying to|do|write|implement|build|return|look for)|what(s| is) (the )?(goal|task|expected (output|result|return)|input|output|expected of me)|what (should|does|will) (this|it|the function|solve|the snippet|the last line) (do|return|output)|(?:explain|clarify|simplify|rephrase|restate|understand|break down|walk me through) (this|it|the (exercise|question|prompt|task|problem|example|code|snippet))\b)/.test(
      q,
    );
  const edge =
    /\b(edge[ -]?cases?|corner cases?|boundary cases?|what (else )?(should|can|do) i test|how (can|do|should) i test (this|it))\b/.test(
      q,
    );
  const output =
    /\b(output|expected (result|return|value)|what (does|should|will) (this|it|solve|the function|the snippet) return|what (should|do) i return)\b/.test(
      q,
    );
  const debug =
    /\b(fail(?:ed|ing|s|ure)?|wrong|incorrect|mistakes?|my (code|solution|answer|test|attempt|function|draft|prediction)|what (am i missing|did i miss)|not working|doesnt work|debug|why (did|does) (it|this) (break|error)|this error|fix (it|this)|why (is|am) (it|this|i) (returning|giving|getting))\b/.test(
      q,
    );
  const predict =
    /\b(my (guess|prediction|choice)|which (choice|option)|why (was|is) [123] (right|wrong))\b/.test(q);
  const another =
    follow &&
    /hint|clue|stuck|what is this asking|explain this|test|failed|code|prediction|mistake|wrong/.test(prev);
  const answer = /\b(give|show|tell|whats|what is) (me )?(the )?(solution|answer)\b/.test(q);
  if (tutorAsksWhy(q) && !debug && !hint && !answer) {
    const specific = /\b(?:exercise|task|prompt|question|round|challenge)\b/.test(q);
    const named = conceptNames(question).length || /\?\?|\?\.|\|\||\bternary\b/.test(q);
    const continuing =
      context.previousTopic && conceptNames(prev).length && !/hint|test|wrong|prediction/.test(prev);
    if (!specific && (named || continuing)) return explainConcept(question, context);
    const reason = phase === 'predict' ? d.predictionUse : d.useCase;
    if (reason) return reply(reason);
  }
  if (!(hint || clarify || edge || output || debug || predict || another || answer)) return null;

  if (phase === 'predict' || (guided && predict)) {
    if (!d.choices) return null;
    if (Number.isInteger(choice) && choice >= 0 && choice < d.choices.length) {
      const picked = inline(d.choices[choice]),
        actual = inline(d.choices[d.correct]);
      return reply(
        (choice === d.correct
          ? 'You got it. The result is ' + picked + '. '
          : 'You picked ' + picked + '. The result is ' + actual + '. ') +
          '\n\n' +
          d.explain +
          (another && d.predictionUse ? '\n\n' + d.predictionUse : ''),
      );
    }
    const clues = [
      'Look inside the braces. The function cleans the text. Which word would send the cleaned text back?',
      'Read the value of `rows` first. What two values would make `??` pick the backup?',
      'Cross out the numbers that fail the test. Count the remaining positions from zero. Does `map` give back a number from the list or its position?',
      'Find the starting total after the comma. For each item, double it before you add it to the total.',
      'Write one row for each letter. Each `set` updates a count. Does changing a count move the row?',
      'Use `b - a` to put the scores in order. Then start at the first position in `slice` and stop just before the second.',
      'Count from zero to find the tab that closes. Close the gap and count again to find D.',
      'Cross out the ID that leaves. When you add it again, which ID has been in the list longer?',
      'Draw a tally for `a` and another for `b`. Each call adds one mark. Does `++n` add the mark before or after you read the total?',
      'Double each number and keep the same order. What does `join` put between the two results?',
    ];
    return reply(
      (clarify ? 'Pick the value of the last line.\n\n' : '') +
        (clues[index] || 'Read one line at a time. What value do you have at the end?'),
    );
  }

  // A short goal, one way to get started and an existing test worth checking.
  const [goal, cue, edgeIndex] = (guided
    ? [
        [
          'Return `true` if the two tags match after cleanup. Otherwise return `false`.',
          'Clean both tags the same way. Lowercase the letters and trim the ends. Keep spaces inside the tag.',
          2,
        ],
        [
          'Read how many lines the user wants to see.',
          'Check each step of the path with `?.`. Use 3 only if the setting is missing or `null`. Zero means the user hid the preview.',
          0,
        ],
        [
          'Make a list of numbered menu labels.',
          'Trim the lines first. Drop the blank ones before you number the rest, starting with 1.',
          3,
        ],
        [
          'Return the cart total in cents.',
          'Start the total at the fee. Then add the price times the quantity for each row. Even an empty cart pays the fee once.',
          1,
        ],
        [
          'List each button clicked at least twice and its count. Keep the order of the first clicks.',
          'Count every click before you remove buttons with just one click. A `Map` remembers which button came first.',
          3,
        ],
        [
          'List the most recent file names, up to the limit.',
          'Sort a copy by `edited`, highest first. Keep ties in their old order. Take the first few files and read their names.',
          3,
        ],
        [
          'Move the dragged tab just before the target tab.',
          'Find both tabs in a copy. Leave it alone if either one is missing or they match. After removing the dragged tab, find the target again because it may have moved.',
          5,
        ],
        [
          'Return the IDs still selected after all the clicks.',
          'For each click, remove the ID if it’s selected. Otherwise add it at the end. A `Set` remembers that order.',
          4,
        ],
        [
          'After each tap, add that button’s new count to the results.',
          'Make one counter per button before the loop. Making a new one on each tap would erase the earlier count.',
          3,
        ],
        [
          'Put the names in one line with a comma and a space between them.',
          'Look up each ID. Use “Guest” for a missing name or `null`. Wait for every name with `Promise.all` before you join them.',
          4,
        ],
      ]
    : [
        [
          'Make one label for each result.',
          'Read `label` from each result in order. Keep repeats and empty labels so every tab gets a spot.',
          3,
        ],
        [
          'List the names of the active cards.',
          'Check `active` while you still have the whole card. Then read the label, even if it’s empty.',
          4,
        ],
        [
          'Add all the scores into one total.',
          'Start at zero so an empty list still has a score. Add each score, including negative numbers.',
          1,
        ],
        [
          'Count how many times each kind appears.',
          'Start with an empty object. Give each new kind a count of one. Each time it comes up again, add one.',
          1,
        ],
        [
          'Return a new list of scores from lowest to highest.',
          'Sort a copy. JavaScript sorts as text by default, so 10 can come before 2. How would you compare two numbers?',
          0,
        ],
        [
          'Put a new tab in the requested spot. Keep every old tab.',
          'Work on a copy. With `splice`, the second number says how many tabs to remove. You want zero.',
          3,
        ],
        [
          'Move one item to its final position. Let the other items slide over.',
          'Check both positions first. In a copy, take out the item at `from`. Put it at `to`, which already describes the final position.',
          7,
        ],
        [
          'Swap two cards. Leave the others where they are.',
          'Check both positions in a copy. Save both cards before you replace either one.',
          6,
        ],
        [
          'Find the next photo, wrapping around in either direction.',
          'Return `-1` if there are no photos. If `%` gives a negative result, add the list length to get back to a valid position.',
          2,
        ],
        [
          'Keep the first visible result for each ID and return its label.',
          'Skip hidden results before you mark an ID as seen. Two different IDs can have the same label.',
          2,
        ],
      ])[index] || [d.prompt, d.starter, 0];

  function example(i) {
    const [args, want] = d.cases[i];
    const inputs = d.params.map((name, j) => inline(name + ' = ' + JSON.stringify(args[j])));
    return ['Case ' + (i + 1) + ' · ' + d.caseLabels[i], ...inputs, 'Expected ' + lit(want)].join('\n');
  }
  if (edge) return reply(example(edgeIndex) + '\n\n' + cue);
  if (debug || (another && /test|failed|code|mistake|wrong/.test(prev))) {
    const changed = run && draft !== run.code;
    const stale = changed ? 'Your draft changed. These results are from the previous run.\n\n' : '';
    const retry = changed ? '\n\nRun tests again to check your edit.' : '';
    if (!run || run.status === 'empty') {
      if (!draft.trim()) return reply('There’s no code to check yet. ' + goal + '\n\n' + cue);
      const check = !/\breturn\b/.test(draft) ? 'Check that `solve` returns a value.' : cue;
      return reply(
        'This draft has no test result yet. ' +
          check +
          '\n\nChoose Run tests to see what your code gives back.',
      );
    }
    if (run.status === 'passed')
      return reply(
        stale +
          'All ' +
          d.cases.length +
          ' tests passed.' +
          (changed ? retry : d.useCase ? '\n\n' + d.useCase : ''),
      );
    if (run.status === 'syntax error')
      return reply(
        stale +
          'JavaScript couldn’t read the code. Check for a missing bracket, parenthesis or arrow.' +
          (run.message ? '\n\n' + inline(run.message) : '') +
          retry,
      );
    if (run.status === 'time limit')
      return reply(
        stale +
          'The last run timed out. Does the loop get closer to stopping each time? If you use `await`, can the step you’re waiting for finish?' +
          retry,
      );
    const bad = run.results?.findIndex((r) => !r.passed) ?? -1;
    if (bad < 0 || !d.cases[bad])
      return reply(
        stale +
          (run.message || 'I don’t have a completed test result yet.') +
          ' Run the current draft to see how it compares.',
      );
    const fail = run.results[bad];
    const result =
      fail.returned == null
        ? 'No value returned.'
        : 'Returned ' + inline(fail.returned) + (fail.truncated ? ' (shortened)' : '');
    let next = cue;
    const issue = fail.issue || '';
    if (/input changed/i.test(issue))
      next = 'The original list changed. Make a copy first, then edit only the copy.';
    else if (/new array/i.test(issue))
      next = 'You gave back the original list. Return a fresh copy even when the list looks the same.';
    else if (/undefined/.test(issue) && /=>\s*\{[^{}]*\}/.test(run.code))
      next = 'Check the arrow function with braces. Does it use `return` to send its result back?';
    else if (/initial value/i.test(issue))
      next =
        'Give `reduce` a starting value after the function. What result should you get for an empty list?';
    else if (/return\s+\w+\.splice\s*\(/.test(run.code))
      next = '`splice` returns the items it took out. The list you edited holds the new order.';
    else if (guided && index === 1 && /\|\|/.test(run.code))
      next =
        '`||` replaces zero with the backup value. Which operator lets someone keep zero preview lines?';
    else if (guided && index === 9 && /object Promise/.test(fail.returned || ''))
      next = 'You joined the names before they were ready. Wait for all of them, then join the strings.';
    else if (issue) next = issue + '\n\n' + cue;
    return reply(stale + example(bad) + '\n' + result + '\n\n' + next + retry);
  }
  if (output || clarify) return reply(goal + '\n\n' + example(0) + '\n\n' + cue);
  return reply((another ? example(edgeIndex) + '\n\n' : '') + cue);
}
