'use strict';

function tutorContext() {
  if (typeof drills !== 'undefined' && drills?.visible) return drills.context();
  if (typeof mock !== 'undefined' && mock?.visible) return mock.context();
  if (morning.visible) {
    const q = morning.current;
    const a = q ? morning.run.answers[morning.run.index] : null;
    return {
      phase: 'cram',
      scope: q ? '10 min cram · ' + cramLabel(q.key) : '10 min cram',
      thread: q ? 'cram-' + q.key : 'cram',
      keys: q && q.key !== 'ternary' ? [q.key] : [],
      cram: q,
      answer: a,
    };
  }
  const inPractice = !$('practice').hidden;
  const index = guided ? coach.state.index : current;
  const phase = inPractice
    ? guided
      ? coach.state.phase
      : 'code'
    : !$('reference').hidden
      ? 'reference'
      : !$('trace').hidden
        ? 'trace'
        : 'modern';
  const exercise = phase === 'predict' || phase === 'code';
  const d = exercise ? activeLesson() : null;
  const bank = guided ? 'guided' : 'arrays';
  const run = exercise
    ? journal.data[bank].events.findLast((e) => e.type === 'run' && e.round === index + 1)
    : null;
  const choice = guided && coach.answered(index) ? coach.state.answers[index] : null;
  let scope,
    thread,
    keys = [];
  if (exercise) {
    thread = bank + '-' + index;
    scope = (guided ? 'Round ' : 'Array ') + num(index) + ' · ' + (guided ? topicLabels[index] : d.title);
    keys = guided ? guidedTopics[index] : practiceTopics[index];
    const selected = $(phase === 'predict' ? 'predictNotes' : 'codeNotes').dataset.topic;
    if (keys.includes(selected)) keys = [selected, ...keys.filter((k) => k !== selected)];
  } else if (phase === 'trace') {
    thread = 'trace-' + mode;
    scope = 'Walkthrough · ' + traceLabels[mode];
    keys = [
      ['map'],
      ['reduce'],
      ['splice'],
      ['swap'],
      ['filter', 'map'],
      ['reduce'],
      ['splice', 'indexOf'],
    ][mode];
  } else if (phase === 'reference') {
    thread = 'reference-' + library.key;
    scope = 'Quick reference · ' + topics[library.key].label;
    keys = [library.key];
  } else {
    thread = phase;
    scope = phase === 'review' ? 'Session review' : 'What’s new';
  }
  const draft =
    exercise && phase === 'code' ? (guided ? coach.state.drafts[index] : drafts[index]) || '' : '';
  const card = phase === 'review' ? $('review').querySelector('.cram') : null;
  if (card) scope += ' · ' + card.dataset.topic;
  let exampleStep;
  if (phase === 'code' && !$('walkPanel').hidden) {
    const n = Number($('walkStep').dataset.index);
    if (d.steps[n]) {
      const [action, result] = d.steps[n];
      exampleStep = { number: n + 1, action, result, previous: d.steps[n - 1]?.[1] };
      scope += ' · Step ' + (n + 1);
    }
  }
  return { thread, scope, phase, index, guided, d, run, draft, choice, keys, card, exampleStep };
}

function reviewAdvice() {
  // A review question only needs the exercise results, never other transcripts.
  const report = journal.build(false);
  const items = reviewPriorities(report).slice(0, 1);
  if (!items.length)
    return report.summary.complete === 10
      ? 'You passed all ten rounds. Try describing how you would move an item by ID, then write it again from memory.'
      : 'I don’t see a missed question or retry yet. Finish a prediction and run your code. I can use those results to suggest the next thing to practice.';
  const list = items[0].title + ' · ' + items[0].reasons[0];
  const round = report.guided.find((r) => r.title === items[0].title);
  const tip = round
    ? guidedLessons[round.round - 1].tip
    : lessons.find((d) => d.title === items[0].title)?.hint;
  return 'Start here. ' + list + '\n\n' + (tip || 'Retry it without looking at the answer.');
}

// These prompts ask readers to think through a card before choosing an answer.
// Using the card's own explanation here would give away the result.
const tutorCardClues = {
  map: 'What value does the arrow send back for each item? Look closely at the braces and the position.',
  filter: 'Go through the list one item at a time. Which items pass the test?',
  reduce: 'Where does the running total start? Check whether the code supplies a starting value.',
  sort: 'Try comparing two numbers first. Which one comes first under this rule?',
  slice: 'Mark the starting position. Where should you stop copying?',
  splice:
    'Keep two lists on paper. One holds the items you removed. The other holds what’s left. Which one does the last line use?',
  arrow: 'Look at both sides of the arrow. What values go in, and what does the function send back?',
  closure: 'Which variable can the saved function still read when you call it later?',
  Map: 'Which names or IDs does the list remember? Check whether the code saves a new entry or updates one.',
  Set: 'Look at each value, including its quotation marks. Which values count as the same?',
  optional: 'Read from left to right. Which part can be missing without stopping the rest of your code?',
  nullish: 'Does the value on the left mean “missing”, or did someone choose it on purpose?',
  swap: 'Write down both values before each line runs. Is the old value still available when you need it?',
  remainder: 'Do the math inside the parentheses first. How much is left after dividing by the list size?',
  async: 'What happens right away, and what has to wait? Check where the code uses await.',
  'Promise.all': 'Check whether every step succeeds. Which part handles the result if one step fails?',
  spread: 'Which parts get copied? If an item is an object, does the code make a new object too?',
  destructure: 'Match each name on the left with the value it takes from the right.',
  forOf: 'Follow one trip through the loop at a time. When does the running result change?',
  trim: 'Compare the original text with the text the method returns. Which one does the last line read?',
  toLowerCase: 'Look at the letters, spaces and symbols separately. Which ones change?',
  join: 'Mark a gap between each pair of items. What goes into each gap?',
  find: 'Check the items in order. When can you stop looking?',
  findIndex: 'Count positions from zero as you test each item. What if there’s no match?',
  indexOf: 'Where does the search start? Count positions from the beginning of the full list.',
  includes: 'Look at the value you’re searching for. How does it compare with each item in the list?',
  some: 'Can you point to at least one item that passes the test?',
  every: 'Can you point to even one item that fails the test?',
  forEach: 'What happens inside the loop? Check whether the last line reads the list or the return value.',
  flatMap: 'Write down the little list each item makes. What do you get when you put those lists together?',
  push: 'How many items does the call add? Check whether the last line reads the list or the return value.',
  pop: 'Look at the end of the list. Is there an item to take out?',
  shift: 'Mark the first item. What would move if you took that item out?',
  unshift: 'Put the new items at the front. Does the last line ask for the list or its length?',
  at: 'Count backward from the end. Is the position you want still inside the list?',
  concat: 'Track the original list and the new one separately. Which one does the last line use?',
  toSorted: 'Follow the sorting rule on a copy. Does the last line read the copy or the original?',
  toSpliced: 'Mark the starting position. How many items do you remove before adding the new one?',
  toReversed: 'Think about the order of the items and whether the code creates a separate list.',
  with: 'Find the position in the first input. Which item would you replace in a copy?',
  reverse: 'Does the method edit the list it gets or make a separate copy?',
  ternary: 'Check the condition first. Which side of the colon gets to run?',
};

// The same syntax cards can accompany an AI reply or an offline hint.
function tutorSyntaxFor(q, c) {
  const prediction = c.phase === 'predict' && c.choice === null && /^what is this asking/i.test(q);
  const syntax = /^(?:(?:show|give) (?:me )?)?(?:the )?(?:syntax|jsdoc)(?: for this)?[.!? ]*$/i.test(q);
  if (!prediction && !tutorRequestsHint(q) && !(syntax && (c.cram || c.d))) return [];
  return savedTutorHintKeys(tutorHintKeys(c));
}

function tutorHintReply(q, c) {
  const hintKeys = tutorSyntaxFor(q, c);
  if (!hintKeys.length) return null;
  const prediction = c.phase === 'predict' && c.choice === null && /^what is this asking/i.test(q);
  const topic = hintKeys[0];
  let text;
  if (c.phase === 'mock') {
    text = c.d?.hint;
  } else if (c.d) {
    text = explainExercise(prediction ? 'What is this asking?' : 'Give me a hint', c).text;
  } else if (c.cram || c.card) {
    text = tutorCardClues[topic];
  } else {
    text = topics[topic]?.summary;
  }
  return text ? { text, topic, hintKeys, source: 'Built-in hint' } : null;
}

// Only resolve known topic IDs. Old conversations contain plain answers only.
function savedTutorHintKeys(keys) {
  if (!Array.isArray(keys)) return [];
  return [...new Set(keys.filter((k) => typeof k === 'string' && Object.hasOwn(hintSyntax, k)))];
}

function tutorHintTranscript(turn) {
  const lines = savedTutorHintKeys(turn.hintKeys).map((key) => {
    const { call, read } = hintSyntax[key];
    return call + '\n' + read;
  });
  return [turn.answer, ...lines].join('\n\n');
}

function builtInTutor(q, c) {
  const hint = tutorHintReply(q, c);
  if (hint) return hint;
  const reply = (text, topic = c.keys[0] || null) => ({ text, topic });
  const lower = q.toLowerCase().replace(/[’']/g, '');
  if (c.phase === 'mock' && c.d) {
    if (
      /this (exercise|question|task|problem)|what (is this asking|do i (do|write|return))|explain the (task|question|prompt)/.test(
        lower,
      )
    )
      return reply(c.d.prompt);
    if (tutorAsksWhy(q) && c.d.useCase && !conceptNames(q).length) return reply(c.d.useCase);
    if (/\b(?:my (?:code|answer|solution)|solution|answer|stuck|help|mistake|wrong|failed)\b/.test(lower))
      return tutorHintReply('Give me a hint', c);
  }
  if (
    c.exampleStep &&
    /\b(this step|that step|how did (?:we|you|it) get (?:that|this)|explain this example)\b/.test(lower)
  ) {
    const part = c.exampleStep;
    const before = part.previous ? 'Start with `' + part.previous + '`. ' : c.d.useCase + ' ';
    return reply(before + part.action + '\n\n`' + part.result + '`\n\n' + c.d.hint);
  }
  if (c.phase === 'cram' && c.cram?.useCase && tutorAsksWhy(q) && !conceptNames(q).length)
    return reply(
      c.cram.useCase + '\n\n' + (topics[c.cram.key]?.summary || 'Use ? to choose between two values.'),
    );
  if (
    c.phase === 'cram' &&
    /this question|this exercise|why was|give me a hint|explain this answer|my answer/.test(lower)
  ) {
    if (!c.cram)
      return reply('Pick a topic by starting the session. I can explain each question as you go.');
    if (c.answer) return reply(c.cram.why);
    return reply(
      topics[c.cram.key]?.summary ||
        'Check whether the first part is true. If it is, read the choice after ?. Otherwise, read the last choice.',
    );
  }
  if (c.card && /this (card|question|example)|quick recall|give me a hint/.test(lower))
    return reply(c.card.dataset.hint);
  if (/^(hi|hey|hello|yo|help|what can you do)\b[! .?]*$/.test(lower))
    return reply(
      'Ask about a JavaScript method, a line in this exercise, or the result of a test. I can give you a hint while you work.',
    );
  if (
    /what (should|do|can) i (review|practice|revisit|study)|weakest|how (am i doing|did i do)|where (did i struggle|am i struggling)|my progress/.test(
      lower,
    )
  )
    return reply(reviewAdvice());
  if (c.phase === 'trace' && tutorAsksWhy(q) && !conceptNames(q).length)
    return reply(
      $('traceArea').querySelector('.useCase').textContent +
        '\n\n' +
        $('traceArea').querySelector('blockquote').textContent,
    );
  if (c.phase === 'trace' && /step|here|what (happens|changed)|walk me|explain this/.test(lower))
    return reply(
      $('traceArea').querySelector('blockquote')?.textContent +
        ' Move one step at a time and watch the highlighted items.',
    );
  if (
    c.phase === 'reference' &&
    comparisonKeys.includes(c.keys[0]) &&
    /this array|my array|these numbers|this example|this input/.test(lower)
  ) {
    const k = c.keys[0],
      info = traceArray(k, library.values);
    return reply(
      topics[k].summary +
        '\n\nInput ' +
        JSON.stringify(library.values) +
        '\n' +
        info.steps.map((row) => 'Index ' + row[0] + ' · ' + row.slice(2).join(' → ')).join('\n') +
        '\nResult ' +
        JSON.stringify(info.result),
    );
  }
  if (
    /\b(?:give|show|tell|send|write) (?:me )?(?:the |a |full |complete )*(?:answer|solution|code)\b/.test(
      lower,
    ) &&
    c.d
  ) {
    if (c.phase === 'code')
      return reply(
        'Use “See answer” below the editor to view the complete solution and its explanation. For a smaller nudge, ask for a hint.',
      );
    return explainExercise('Give me a hint', c);
  }
  if (c.phase === 'code' && c.run?.results && /\b(?:case|test)\s*#?\d+/.test(lower)) {
    const n = Number(lower.match(/\b(?:case|test)\s*#?(\d+)/)[1]);
    const r = c.run.results[n - 1];
    if (!r)
      return reply(
        'There are ' +
          c.run.results.length +
          ' cases in the last run. Ask for a case between 1 and ' +
          c.run.results.length +
          '.',
      );
    const [args, want] = c.d.cases[n - 1];
    const data = c.d.params.map((p, j) => p + ' = ' + JSON.stringify(args[j]));
    return reply(
      (c.draft !== c.run.code ? 'You’ve edited the code since that run. ' : '') +
        'Case ' +
        n +
        (r.passed ? ' passed. ' : ' failed. ') +
        c.d.caseLabels[n - 1] +
        '.\n\n' +
        data.join('\n') +
        '\nExpected ' +
        JSON.stringify(want) +
        '\nReturned ' +
        (r.returned ?? 'no value') +
        '\n\n' +
        (r.issue || (r.passed ? c.d.why : c.d.hint)),
    );
  }
  if (c.phase === 'code' && c.d && !tutorAsksWhy(q)) {
    const name = c.d.params.find((p) =>
      new RegExp(
        '(?:what (?:is|does)|whats|explain|which (?:one )?is) (?:the )?' + p.toLowerCase() + '\\b',
      ).test(lower),
    );
    if (name) {
      const i = c.d.params.indexOf(name);
      const args = c.d.cases
        .slice(0, 2)
        .map(([values], j) => 'Case ' + (j + 1) + ' · `' + name + ' = ' + JSON.stringify(values[i]) + '`');
      return reply(
        '`' +
          name +
          '` is argument ' +
          (i + 1) +
          ' in `solve(' +
          c.d.params.join(', ') +
          ')`. Its value comes from the test input.\n\n' +
          args.join('\n') +
          '\n\n' +
          c.d.prompt,
      );
    }
    if (/\b(?:for loop|for-loop|loop instead|use a loop)\b/.test(lower))
      return reply(
        'A loop can produce the same result. The tests check the output and whether you changed the inputs. For this exercise, try `' +
          c.d.method +
          '` as well so you can compare the two approaches.',
      );
  }
  if (
    c.d &&
    /^(?:how (?:does|do) (?:this|these|it) work|what does this mean|can you explain|clarify|explain|what do you mean)[ ?!.]*$/.test(
      lower,
    )
  )
    return explainExercise('What is this asking?', c);
  if (
    /^(why|why is that|how come|explain (?:it|that)|can you explain that|say more|and why)[?!. ]*$/.test(
      lower,
    ) &&
    c.previousTopic &&
    Object.hasOwn(topics, c.previousTopic) &&
    !/test|my code|mistake|wrong|prediction|hint/i.test(c.previousQuestion || '')
  ) {
    const t = topics[c.previousTopic];
    return reply(t.useCase + '\n\n' + t.summary + '\n\n' + t.pitfall, c.previousTopic);
  }
  const explicit = conceptNames(q);
  if (
    explicit.length &&
    /^(what|how|why|when|is|can|does|show|explain)/i.test(q) &&
    !/\b(my (test|prediction|answer|code|solution)|fail(?:ed|ing)?|wrong|mistake|error|this exercise)\b/.test(
      lower,
    )
  ) {
    const concept = explainConcept(q, c);
    if (concept) return concept;
  }
  return explainExercise(q, c) || explainConcept(q, c);
}

// Render only text, inline code and fenced code. Never interpret chat as HTML.
function renderTutorText(node, text) {
  // Both new and saved replies use this path. Only the on-screen copy is styled.
  const chunks = text.replace(/\r\n?/g, '\n').split('\x60\x60\x60');
  chunks.forEach((chunk, i) => {
    if (i % 2) {
      const fence = chunk.match(/^[ \t]*([\w.+-]*)[ \t]*\n/);
      const block = make('pre', chunk.slice(fence?.[0].length || 0).trimEnd());
      if (fence?.[1] && !/^(js|javascript|jsx|ts|typescript|json|mjs|cjs)$/i.test(fence[1])) {
        block.dataset.plain = '';
      }
      node.append(block);
    } else {
      // Some replies put a standalone JS statement on its own line without fences.
      const statement =
        /^((?:[ \t]*(?:return |(?:const|let|var) [\w$]+ *=|console\.log\()[^\n]+;[ \t]*(?:\/\/[^\n]*)?(?:\n|$))+)/gm;
      for (const [n, section] of chunk.split(statement).entries()) {
        if (n % 2) {
          node.append(make('pre', section.trimEnd()));
          continue;
        }
        // Unpaired backticks stay literal rather than styling the entire paragraph.
        for (const [j, part] of section.split(/\x60([^\x60\n]+)\x60/g).entries()) {
          if (part) node.append(j % 2 ? make('code', part) : document.createTextNode(part));
        }
      }
    }
  });
}

// Keep a complete thought visible. Never split an inline identifier or code block.
// The saved exchange and every report still contain the unabridged answer.
function renderTutorReply(node, value) {
  if (value.length > 300) {
    const breaks = value.matchAll(/\n\n+|[.!?](?=\s)/g);
    for (const boundary of breaks) {
      const lead = value.slice(0, boundary.index + boundary[0].length).trimEnd();
      if (lead.length > 230 || lead.includes('\x60\x60\x60')) break;
      if (lead.length < 28 || (lead.match(/\x60/g) || []).length % 2) continue;
      renderTutorText(node, lead);
      const more = make('details'),
        label = make('summary', 'More detail');
      more.append(label);
      renderTutorText(more, value.slice(lead.length).trimStart());
      more.ontoggle = () => {
        label.textContent = more.open ? 'Less detail' : 'More detail';
        if (more.open) node.scrollIntoView({ block: 'nearest' });
      };
      node.append(more);
      return;
    }
  }
  renderTutorText(node, value);
}

class PracticeTutor {
  constructor() {
    this.storageName = 'js-tutor-conversations-v1';
    this.chats = {};
    this.gateway = document.documentElement.hasAttribute('data-gateway');
    if (this.gateway) {
      $('tutorMode').hidden = true;
      const select = $('tutorSelector');
      select.value = 'local';
      select.hidden = false;
      if (!fresh)
        try {
          if (localStorage.getItem('js-tutor-mode') === 'ai') select.value = 'ai';
        } catch {}
      select.onchange = () => {
        if (!fresh)
          try {
            localStorage.setItem('js-tutor-mode', select.value);
          } catch {}
        this.clearFailure();
        this.showMode();
        $('tutorStatus').textContent = this.disclosure;
        this.suggest(tutorContext());
      };
      $('tutorUseAI').onclick = () => {
        select.value = 'ai';
        select.onchange();
        $('tutorInput').focus();
      };
    }
    this.showMode();
    this.composers = new Map();
    // Questions typed before this tab reloaded to pick up work from another tab.
    try {
      const kept = JSON.parse(sessionStorage.getItem('js-tutor-questions')) || [];
      sessionStorage.removeItem('js-tutor-questions');
      for (const [thread, text] of kept) if (typeof text === 'string') this.composers.set(thread, text);
    } catch {}
    this.active = null;
    this.autoResume = false;
    this.busy = false;
    this.unsaved = false;
    if (!fresh)
      try {
        const value = JSON.parse(localStorage.getItem(this.storageName) || '{}');
        if (value && typeof value === 'object' && !Array.isArray(value)) this.chats = value;
      } catch {
        this.unsaved = true;
      }
    $('tutorOpen').onclick = () => this.open();
    $('tutorClose').onclick = () => this.close();
    $('tutorClear').onclick = () => this.clear();
    $('tutorForm').onsubmit = (e) => {
      e.preventDefault();
      this.send($('tutorInput').value);
    };
    $('tutorInput').oninput = () => this.composer();
    $('tutorInput').onkeydown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        this.send($('tutorInput').value);
      }
    };
    document.addEventListener('keydown', (e) => {
      if (this.isOpen && e.key === 'Escape' && !e.isComposing) {
        e.preventDefault();
        this.close();
      }
    });
  }
  get isOpen() {
    return !$('tutorPanel').hidden;
  }
  get thread() {
    return this.chats[this.active] || [];
  }
  get storageNote() {
    return fresh || this.unsaved ? 'Saved for this tab only.' : 'Saved in this browser.';
  }
  get useAI() {
    return this.gateway && $('tutorSelector').value === 'ai';
  }
  showMode() {
    $('tutorOffline').hidden = this.useAI;
    $('tutorUseAI').hidden = !this.gateway;
    $('tutorSetup').hidden = this.gateway;
    $('tutorInput').placeholder = this.useAI
      ? 'Ask GPT-6 Luna about this exercise…'
      : 'Ask about this lesson…';
  }
  get disclosure() {
    const note = journal.includeTutorChats
      ? 'Reports include chats.'
      : 'Chats excluded from reports in this tab.';
    if (this.useAI)
      return (
        'OpenAI bills your key and receives your question, recent AI chat, lesson, draft and test feedback. AI can make mistakes. ' +
        note
      );
    return (
      (this.gateway ? 'Built-in help runs locally. ' : 'Built-in help runs locally. ') +
      this.storageNote +
      ' ' +
      note
    );
  }
  persist() {
    if (fresh) return;
    try {
      if (keep(this.storageName, this.chats)) this.unsaved = false;
    } catch {
      this.unsaved = true;
    }
  }
  open() {
    if (typeof mock !== 'undefined' && mock?.visible) mock.pause();
    if (morning.visible) morning.pause(true);
    this.autoResume = coach.running;
    if (this.autoResume) coach.pause();
    this.returnFocus = document.activeElement;
    $('tutorPanel').hidden = false;
    $('tutorOpen').hidden = true;
    $('tutorOpen').setAttribute('aria-expanded', 'true');
    document.body.classList.add('withTutor');
    if (morning.visible) morning.updateControls();
    this.sync(true);
    $('tutorInput').focus({ preventScroll: true });
    fitEditor();
  }
  close() {
    this.stop();
    const resume = this.autoResume;
    this.autoResume = false;
    $('tutorPanel').hidden = true;
    $('tutorOpen').hidden = false;
    $('tutorOpen').setAttribute('aria-expanded', 'false');
    document.body.classList.remove('withTutor');
    if (morning.visible) morning.afterTutor();
    if (resume && guided && !$('practice').hidden && coach.state.phase !== 'review' && !document.hidden)
      coach.start();
    const target =
      this.returnFocus?.isConnected &&
      this.returnFocus !== document.body &&
      !this.returnFocus.closest('[hidden]')
        ? this.returnFocus
        : $('tutorOpen');
    target.focus({ preventScroll: true });
    fitEditor();
  }
  stop() {
    if (this.pending) {
      this.pending.abort();
      if (!$('tutorInput').value) $('tutorInput').value = this.inFlight || '';
    }
    this.pending = null;
    this.busy = false;
    $('tutorSelector').disabled = false;
    this.waiting?.remove();
  }
  clear() {
    if (
      !this.thread.length ||
      !confirm('Clear this tutor conversation? Your practice answers and results will stay saved.')
    )
      return;
    this.stop();
    this.chats[this.active] = [];
    this.persist();
    journal.refreshReport?.();
    $('tutorInput').value = '';
    this.sync(true);
    $('tutorInput').focus();
  }
  resetGuided() {
    this.stop();
    this.autoResume = false;
    for (const key of Object.keys(this.chats))
      if (key.startsWith('guided-') || key === 'review') delete this.chats[key];
    this.composers.clear();
    this.active = null;
    $('tutorInput').value = '';
    this.persist();
  }
  clockLabel() {
    if (!this.isOpen) return;
    if (morning.visible) {
      $('tutorTiming').textContent = morning.active ? 'Timer paused' : '';
      return;
    }
    $('tutorTiming').textContent =
      guided &&
      !$('practice').hidden &&
      coach.state.phase !== 'review' &&
      !coach.running &&
      coach.elapsed &&
      coach.elapsed < duration
        ? 'Timer paused'
        : '';
  }
  composer() {
    const el = $('tutorInput');
    $('tutorSend').disabled = this.busy || !el.value.trim();
    el.style.height = 'auto';
    if (el.scrollHeight) el.style.height = el.scrollHeight + 'px';
  }
  keepQuestions() {
    if (this.active) this.composers.set(this.active, $('tutorInput').value || this.inFlight || '');
    const kept = [...this.composers].filter(([, text]) => text.trim() && !/\bsk-/i.test(text));
    try {
      if (kept.length) sessionStorage.setItem('js-tutor-questions', JSON.stringify(kept));
    } catch {}
  }
  sync(render = false) {
    if (!this.isOpen) return;
    const ctx = tutorContext(),
      switched = ctx.thread !== this.active;
    if (switched) {
      this.stop();
      if (this.active) this.composers.set(this.active, $('tutorInput').value);
      this.active = ctx.thread;
      $('tutorInput').value = this.composers.get(this.active) || '';
      if (!Array.isArray(this.chats[this.active])) this.chats[this.active] = [];
    }
    if (!ctx.d || !ctx.guided) this.autoResume = false;
    $('tutorScope').textContent = ctx.scope;
    this.clockLabel();
    if (switched || render || (!this.thread.length && !this.busy && !this.failure)) {
      this.clearFailure();
      replace($('tutorLog'));
      const welcome =
        ctx.phase === 'cram'
          ? 'Ask about a line of code or the idea behind it.'
          : ctx.phase === 'review'
            ? 'Ask about the card or what to practice next.'
            : ctx.phase === 'predict'
              ? 'Stuck on a line? Ask for a clue before you pick an answer.'
              : ctx.phase === 'mock'
                ? 'Ask about this problem or get a hint with the syntax.'
                : ctx.phase === 'code'
                  ? 'Ask about your code or a failed test.'
                  : 'Ask me about this topic or compare two JavaScript methods.';
      this.message(welcome);
      for (const turn of this.thread) {
        this.message(turn.question, true);
        this.message(turn.answer, false, turn.source, turn.hintKeys);
      }
      $('tutorStatus').textContent = this.disclosure;
    }
    this.suggest(ctx);
    this.composer();
  }
  message(value, user = false, source = 'Tutor', hintKeys) {
    const node = make('div', undefined, 'tutorMsg' + (user ? ' mine' : ''));
    node.append(make('small', user ? 'You' : source));
    if (user) node.append(document.createTextNode(value));
    else {
      // Keep examples and the actual fix visible without opening a disclosure.
      if (source === 'GPT-6 Luna') renderTutorText(node, value);
      else renderTutorReply(node, value);
      const keys = savedTutorHintKeys(hintKeys);
      if (keys.length) {
        const docs = syntaxHints(keys);
        docs.classList.add('tutorHintDocs');
        node.append(docs);
      }
    }
    const root = $('tutorLog');
    root.append(node);
    // Show the start of a long explanation, including on small screens.
    root.scrollTop = root.scrollHeight - Math.max(node.offsetHeight + 26, root.clientHeight);
    return node;
  }
  suggest(ctx) {
    let suggestions;
    if (ctx.phase === 'cram')
      suggestions = ctx.cram
        ? [ctx.answer ? 'Explain this answer' : 'Give me a hint', 'Show the syntax', 'Give me an example']
        : ['What should I review?', 'Compare map and filter', 'What is an accumulator?'];
    else if (ctx.phase === 'predict')
      suggestions = [
        ctx.choice === null ? 'What is this asking?' : 'Explain my prediction',
        'Give me a hint',
        'Why use this in an app?',
      ];
    else if (ctx.phase === 'mock')
      suggestions = [
        ctx.run && ctx.run.status !== 'passed' ? 'Why did my test fail?' : 'What is this asking?',
        'Give me a hint',
        'Show the syntax',
      ];
    else if (ctx.phase === 'code')
      suggestions = [
        ctx.run && ctx.run.status !== 'passed' ? 'Why did my test fail?' : 'What is this asking?',
        'Give me a hint',
        ctx.run ? 'What else should I test?' : 'Why use this in an app?',
      ];
    else if (ctx.phase === 'review')
      suggestions = ['Explain this card', 'What should I review?', 'Compare map and filter'];
    else if (ctx.phase === 'trace')
      suggestions = ['Explain this step', 'Show an example', 'Which methods change the original array?'];
    else if (ctx.phase === 'reference')
      suggestions = [
        comparisonKeys.includes(ctx.keys[0]) ? 'Explain this array' : 'Show me an example',
        'How would I use this in an app?',
        'Show the syntax',
      ];
    else suggestions = ['What is toSpliced?', 'How do I use Set?', 'Compare slice and splice'];
    if (this.thread.length && this.thread.at(-1).topic && ctx.phase !== 'review') {
      if (suggestions[1] !== 'Give me a hint' || this.thread.at(-1).hintKeys)
        suggestions[1] = 'Explain it more simply';
      suggestions[2] = 'Give me an example';
    }
    if (ctx.exampleStep) suggestions[0] = 'Explain this step';
    if (this.useAI && ctx.draft?.trim() && (!ctx.run || ctx.run.code !== ctx.draft)) {
      suggestions[0] = 'Walk through my code';
    }
    const root = $('tutorSuggestions');
    replace(root);
    for (const label of new Set(suggestions)) {
      const b = button(label, () => this.send(label, true));
      b.disabled = this.busy;
      root.append(b);
    }
  }
  async respond(question, ctx) {
    if (this.useAI) {
      // Only a verified gateway completion earns the model label and a chat entry.
      const reply = await askGateway(question, ctx, this.thread, this.pending.signal);
      const keys = tutorSyntaxFor(question, ctx);
      if (keys.length) reply.hintKeys = keys;
      return reply;
    }
    const answer = builtInTutor(question, ctx);
    return answer
      ? { ...answer, source: answer.source || 'Built-in help' }
      : {
          text: 'Which part is confusing? Give me the name or symbol, like filter or ??.',
          topic: null,
          source: 'Built-in help',
        };
  }
  clearFailure() {
    this.failure?.remove();
    this.failedQuestion?.remove();
    this.failure = null;
    this.failedQuestion = null;
  }
  showFailure(error, question, questionNode) {
    const input = $('tutorInput');
    if (!input.value) input.value = question;
    let reason = 'GPT-6 Luna couldn’t respond. Check your connection or try again.';
    if (error.code === 'sensitive') reason = 'Remove the API key from your work before asking the tutor.';
    else if (error.status === 402) reason = 'Check your OpenAI API billing and limits.';
    else if (error.status === 429) reason = 'Too many requests. Wait a minute, then retry.';
    else if (error.status === 401 || error.status === 403)
      reason = 'Check your OpenAI key and the address printed by the server.';
    else if (error.status === 413) reason = 'This request was too long. Shorten your question or code.';
    else if (error.code === 'configuration') reason = 'Run node start.cjs --setup in your terminal.';
    else if (error.code === 'incomplete') reason = 'GPT-6 Luna stopped before it finished the reply.';
    else if (error.name === 'TimeoutError' || error.status === 504)
      reason = 'GPT-6 Luna took too long to respond.';
    else if (error.status >= 500) reason = 'OpenAI is unavailable right now.';
    this.failedQuestion = questionNode;
    this.failure = this.message(
      this.useAI ? reason : 'Built-in help couldn’t answer this question.',
      false,
      this.useAI ? 'AI unavailable' : 'Help unavailable',
    );
    const retry = button('Retry', () => this.send(question, input.value.trim() !== question), 'tutorRetry');
    this.failure.append(retry);
    retry.scrollIntoView({ block: 'nearest' });
  }
  async send(input, suggested = false) {
    const question = input.trim();
    if (!this.isOpen || this.busy || !question) return;
    if (/\bsk-[a-z0-9_-]{16,}/i.test(question)) {
      $('tutorInput').value = '';
      this.message('Keep API keys out of chat. The message was discarded.', false, 'Private input');
      this.composer();
      return;
    }
    this.sync();
    const ctx = tutorContext();
    const previous = this.thread.at(-1);
    const timing = { askedAt: isoNow() };
    if (ctx.card) timing.reviewTopic = ctx.card.dataset.topic;
    if (ctx.exampleStep)
      timing.reviewTopic =
        ctx.d.title + ' · Step ' + ctx.exampleStep.number + ' · ' + ctx.exampleStep.action;
    if (ctx.cram) timing.reviewTopic = cramLabel(ctx.cram.key) + ' · Question ' + (morning.run.index + 1);
    if (ctx.drill && ctx.run) {
      timing.afterAttempt = drills.part.events.filter((e) => e.type === 'run').length;
      timing.testStatus = ctx.run.status;
      timing.editedSinceRun = ctx.run.code !== ctx.draft;
    }
    if (ctx.phase === 'code') {
      journal.checkpoint();
      if (ctx.run) {
        const bank = ctx.guided ? 'guided' : 'arrays';
        timing.afterAttempt = journal.data[bank].events.filter(
          (e) => e.type === 'run' && e.round === ctx.index + 1,
        ).length;
        timing.testStatus = ctx.run.status;
        timing.editedSinceRun = ctx.run.code !== ctx.draft;
      }
    }
    ctx.previousTopic = previous?.topic;
    ctx.previousQuestion = previous?.question;
    const token = (this.pending = new AbortController());
    this.busy = true;
    $('tutorSelector').disabled = true;
    this.inFlight = question;
    if (!suggested) $('tutorInput').value = '';
    this.composer();
    this.suggest(ctx);
    this.clearFailure();
    const questionNode = this.message(question, true);
    this.waiting = this.message(this.useAI ? 'Asking GPT-6 Luna…' : 'Finding a lesson…');
    $('tutorInput').focus({ preventScroll: true });
    try {
      let reply;
      try {
        reply = await this.respond(question, ctx);
      } catch (error) {
        if (!token.signal.aborted) {
          this.waiting.remove();
          this.showFailure(error, question, questionNode);
        }
        return;
      }
      if (token.signal.aborted) return;
      this.waiting.remove();
      if (reply.hintKeys?.length) timing.hintKeys = reply.hintKeys;
      this.thread.push({
        question,
        answer: reply.text,
        topic: reply.topic,
        source: reply.source,
        phase: ctx.drill ? 'drill' : ctx.phase,
        ...timing,
      });
      this.persist();
      this.message(reply.text, false, reply.source, reply.hintKeys);
      if (morning.visible && !morning.run) morning.intro();
      if (ctx.drill) drills.record('tutor');
      else if (ctx.phase === 'mock') mock.record('tutor');
      else if (ctx.d) journal.record('tutor', { phase: ctx.phase });
      journal.refreshReport?.();
      $('tutorStatus').textContent = this.disclosure;
    } finally {
      if (this.pending === token) {
        this.pending = null;
        this.busy = false;
        $('tutorSelector').disabled = false;
        this.composer();
        this.suggest(tutorContext());
      }
    }
  }
}
