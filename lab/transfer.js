'use strict';

// This script precedes course.js in the bundle. Wait for the timer and journal.
document.addEventListener('DOMContentLoaded', () => {
  const root = $('transfer');
  if (!root || fresh) return;

  const panel = make('details'),
    status = make('p'),
    file = make('input');
  status.setAttribute('role', 'status');
  file.type = 'file';
  file.accept = '.json,application/json';
  file.hidden = true;
  const chats = make('input'),
    choice = make('label');
  chats.type = 'checkbox';
  chats.id = 'moveTutorChats';
  choice.append(chats, ' Include my tutor conversations in the file');
  panel.append(
    make('summary', 'Move progress'),
    make(
      'p',
      'Save your refresher, 10 reps, arrays, mock interviews and cram sessions here. Load the file in another browser or in a new copy of WP_NAME. Include chats to personalize the cram session there.',
    ),
    choice,
    button('Save progress', download),
    button('Load progress', () => file.click()),
    file,
    status,
  );
  root.append(panel);

  const format = 'vanilla-js-progress-v1';
  const sizeLimit = 10 * 1024 * 1024;
  const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const text = (x) => typeof x === 'string';
  const flag = (x) => typeof x === 'boolean';
  const index = (x, list) => Number.isInteger(x) && x >= 0 && x < list.length;
  const time = (x) => Number.isFinite(x) && x >= 0 && x <= duration;
  const table = (data, list, test) =>
    object(data) &&
    Object.entries(data).every(([k, v]) => String(+k) === k && index(+k, list) && test(v, +k));
  const date = (x) => text(x) && Number.isFinite(Date.parse(x));
  const testResult = (r) =>
    object(r) &&
    flag(r.passed) &&
    (r.returned === null || text(r.returned)) &&
    (r.issue === undefined || text(r.issue)) &&
    (r.truncated === undefined || flag(r.truncated));
  function validLog(bank, list) {
    return (
      object(bank) &&
      date(bank.trackingSince) &&
      Array.isArray(bank.events) &&
      bank.events.every(
        (e) =>
          object(e) &&
          Number.isInteger(e.round) &&
          index(e.round - 1, list) &&
          text(e.type) &&
          Object.hasOwn(logLabels, e.type) &&
          (date(e.at) || (e.type === 'restored' && e.at === null)) &&
          ['code', 'topic', 'choice', 'status', 'message', 'prediction', 'phase'].every(
            (k) => e[k] === undefined || text(e[k]),
          ) &&
          (e.timerMs === undefined || time(e.timerMs)) &&
          (e.type !== 'run' || (text(e.code) && text(e.status))) &&
          (e.results === undefined || (Array.isArray(e.results) && e.results.every(testResult))),
      )
    );
  }
  function valid(data) {
    if (data?.format !== format || !['practice', 'refresher'].includes(data.view)) return false;
    if (
      data.chats !== undefined &&
      (!object(data.chats) ||
        !Object.entries(data.chats).every(
          ([id, thread]) =>
            /^(?:(?:guided|arrays|trace)-\d+|drills-[\w.]+-\d+|mock-(?:search|tree|cards)-[012]|(?:reference|cram)-[\w.]+|cram|review|modern)$/.test(
              id,
            ) &&
            Array.isArray(thread) &&
            thread.every(
              (t) =>
                object(t) &&
                text(t.question) &&
                text(t.answer) &&
                ['phase', 'topic', 'askedAt', 'source', 'reviewTopic', 'testStatus'].every(
                  (k) => t[k] == null || text(t[k]),
                ),
            ),
        ))
    )
      return false;
    if (data.drills !== undefined && (typeof validDrillData !== 'function' || !validDrillData(data.drills)))
      return false;
    if (
      data.mock !== undefined &&
      (!object(data.mock) ||
        !Object.entries(data.mock).every(([id, item]) => {
          const set = interviewBank.find((s) => s.id === id);
          return (
            set &&
            object(item) &&
            Number.isFinite(item.elapsed) &&
            item.elapsed >= 0 &&
            Array.isArray(item.parts) &&
            item.parts.length === set.parts.length &&
            item.parts.every(
              (p) =>
                object(p) &&
                text(p.draft) &&
                Array.isArray(p.events) &&
                p.events.every(
                  (e) =>
                    object(e) &&
                    text(e.type) &&
                    date(e.at) &&
                    (e.type !== 'run' || (text(e.status) && text(e.code) && text(e.message))) &&
                    (e.results === undefined ||
                      (Array.isArray(e.results) && e.results.every((r) => object(r) && flag(r.passed)))),
                ),
            )
          );
        }))
    )
      return false;
    if (
      data.crams !== undefined &&
      (!Array.isArray(data.crams) ||
        !data.crams.every(
          (run) =>
            object(run) &&
            text(run.day) &&
            date(run.startedAt) &&
            time(run.elapsed) &&
            run.elapsed <= cramDuration &&
            Array.isArray(run.plan) &&
            run.plan.length === 5 &&
            run.plan.every((p) => object(p) && Object.hasOwn(cramBank, p.key) && text(p.reason)) &&
            Array.isArray(run.positions) &&
            run.positions.length === 10 &&
            run.positions.every((n) => [0, 1, 2].includes(n)) &&
            index(run.index, run.positions) &&
            Array.isArray(run.answers) &&
            run.answers.length <= 10 &&
            run.answers.every(
              (a) =>
                object(a) &&
                date(a.at) &&
                flag(a.correct) &&
                time(a.elapsed) &&
                [0, 1, 2].includes(a.choice),
            ),
        ))
    )
      return false;
    const { session: s, arrays: a, log } = data;
    return (
      object(s) &&
      index(s.index, guidedLessons) &&
      ['predict', 'code', 'review'].includes(s.phase) &&
      time(s.elapsed) &&
      table(s.roundTimes, guidedLessons, time) &&
      table(s.answers, guidedLessons, (v, i) => index(v, guidedLessons[i].choices)) &&
      table(s.drafts, guidedLessons, text) &&
      table(s.passed, guidedLessons, flag) &&
      table(s.revealed, guidedLessons, flag) &&
      object(a) &&
      index(a.current, lessons) &&
      Array.isArray(a.done) &&
      a.done.every((i) => index(i, lessons)) &&
      table(a.drafts, lessons, text) &&
      validLog(log?.guided, guidedLessons) &&
      validLog(log?.arrays, lessons)
    );
  }

  function download() {
    try {
      coach.pause();
      morning.pause();
      journal.checkpoint();
      // The journal records tutor usage counts and times only. Chats have their own key.
      const data = {
        format,
        view: guided ? 'refresher' : 'practice',
        session: coach.state,
        arrays: { done: [...seen], current, drafts },
        log: journal.data,
      };
      if (typeof drills !== 'undefined' && drills) data.drills = drills.data;
      mock.pause();
      if (Object.keys(mock.data).length) data.mock = mock.data;
      if (morning.runs.length) data.crams = morning.runs;
      if (chats.checked) data.chats = tutor.chats;
      if (!valid(data)) throw Error();
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      if (blob.size > sizeLimit) throw Error();
      const link = make('a');
      link.download = 'js-progress-' + isoNow().slice(0, 10) + '.json';
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      status.textContent =
        'Load the js-progress file in the other browser or copy. Keep this file private.';
    } catch {
      status.textContent = 'Couldn’t save progress. You can still download your practice report.';
    }
  }

  file.onchange = async () => {
    const selected = file.files[0];
    file.value = '';
    if (!selected) return;
    let data;
    try {
      if (selected.size > sizeLimit) throw Error();
      data = JSON.parse(await selected.text());
      if (data?.format === 'waypoint-v1') {
        status.textContent =
          'This backup holds the whole course and your practice. Load it from Progress → Load backup.';
        return;
      }
      if (!valid(data)) throw Error();
    } catch {
      status.textContent =
        'Choose a JSON file from Save progress, not a practice report. The size limit is 10 MB.';
      return;
    }
    if (
      !confirm(
        'Replace this browser’s refresher and array practice' +
          (data.drills ? ', 10 reps' : '') +
          (data.mock ? ', mock interviews' : '') +
          (data.crams ? ', cram sessions' : '') +
          ' with the saved file? ' +
          (data.chats
            ? 'Tutor chats in the file will be added to this browser.'
            : 'Existing tutor chats will stay here.'),
      )
    ) {
      status.textContent = 'Your current progress is unchanged.';
      return;
    }
    const { session, arrays, log, view } = data;
    const onCram = morning.visible;
    morning.pause();
    coach.pause();
    cancel();
    journal.checkpoint();
    const undo = [];
    const entries = [
      [coach.key, session],
      [key, arrays],
      [journal.key, log],
    ];
    mock.pause();
    if (data.mock) entries.push([mock.key, data.mock]);
    if (data.crams) entries.push([morning.key, data.crams]);
    if (data.drills) entries.push([drills.key, data.drills]);
    const merged = { ...tutor.chats };
    if (data.chats) {
      for (const [id, turns] of Object.entries(data.chats)) {
        const existing = merged[id] || [];
        const known = new Set(existing.map((t) => JSON.stringify([t.askedAt, t.question, t.answer])));
        merged[id] = existing.concat(
          turns.filter((t) => !known.has(JSON.stringify([t.askedAt, t.question, t.answer]))),
        );
      }
      entries.push([tutor.storageName, merged]);
    }
    try {
      for (const [name, value] of entries) {
        const prior = localStorage.getItem(name);
        localStorage.setItem(name, JSON.stringify(value));
        undo.push(() =>
          prior === null ? localStorage.removeItem(name) : localStorage.setItem(name, prior),
        );
      }
    } catch {
      for (const revert of undo.reverse())
        try {
          revert();
        } catch {}
      status.textContent = 'Couldn’t store progress. Check browser storage and free space, then try again.';
      return;
    }
    // Synchronize live state before routing so checkpoint and pagehide use the imported data.
    code.value = '';
    if (data.mock) mock.data = data.mock;
    if (data.crams) {
      morning.runs = data.crams;
      morning.run = data.crams.at(-1)?.day === cramDay() ? data.crams.at(-1) : null;
    }
    if (data.drills) drills.data = data.drills;
    coach.state = session;
    tutor.autoResume = false;
    if (data.chats) {
      tutor.stop();
      tutor.chats = merged;
    }
    morning.foreign.clear();
    journal.data = log;
    seen.clear();
    arrays.done.forEach((i) => seen.add(i));
    Object.keys(drafts).forEach((i) => delete drafts[i]);
    Object.assign(drafts, arrays.drafts);
    current = arrays.current;
    history.replaceState(null, '', '#' + (onCram ? 'cram' : view));
    route();
    tutor.sync(true);
    status.textContent = 'Progress loaded.';
  };
});
