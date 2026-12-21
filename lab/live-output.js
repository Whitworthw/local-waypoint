'use strict';

// One preview follows the visible editor. Opening a saved or imported draft
// never executes it. Only edits and an explicit preview request start a worker.
class LiveOutput {
  constructor() {
    this.paused = false;
    this.changed = (e) => {
      this.stop();
      if (e.isComposing || this.paused) return;
      this.schedule();
    };
    window.addEventListener('pagehide', () => this.stop());
  }
  stop() {
    clearTimeout(this.delay);
    clearTimeout(this.limit);
    this.worker?.terminate();
    this.worker = null;
  }
  detach() {
    this.stop();
    this.input?.removeEventListener('input', this.changed);
    this.input?.removeEventListener('compositionend', this.changed);
    this.root?.remove();
    this.input = null;
  }
  bind(input, task) {
    this.detach();
    this.input = input;
    this.task = task;
    const box = (this.root = make('section', undefined, 'livePreview'));
    box.setAttribute('aria-label', 'Live JavaScript preview');
    const header = make('div', undefined, 'liveTop');
    this.status = make('span', undefined, 'liveStatus');
    this.toggle = button(
      '',
      () => {
        this.paused = !this.paused;
        this.stop();
        if (this.paused) this.idle();
        else this.schedule(true);
      },
      'liveToggle',
    );
    header.append(make('strong', 'Live output'), this.status, this.toggle);
    const pair = (this.pair = make('div', undefined, 'livePair'));
    const actual = make('div'),
      expected = make('div');
    this.value = make('pre', undefined, 'liveValue');
    this.expected = make('pre', fmt(task.cases[0][1]), 'liveExpected');
    actual.append(make('span', task.factory ? 'Your output' : 'Returned'), this.value);
    expected.append(make('span', 'Expected'), this.expected);
    pair.append(actual, expected);
    this.message = make('p', undefined, 'liveMessage');
    this.log = make('pre', undefined, 'liveLog');
    this.log.setAttribute('aria-label', 'Console output');
    this.start = button('Preview this draft', () => this.schedule(true), 'liveStart');
    const output = make('div', undefined, 'liveOutput');
    output.setAttribute('role', 'status');
    output.setAttribute('aria-atomic', 'true');
    output.append(pair, this.message, this.log);
    box.append(header, output, this.start);
    input.closest('.editor').querySelector('.runrow').before(box);
    input.addEventListener('input', this.changed);
    input.addEventListener('compositionend', this.changed);
    this.idle();
  }
  idle() {
    const restored = this.input.value.trim() && !this.paused;
    this.draw(
      this.paused ? 'paused' : 'empty',
      this.paused ? 'Paused' : 'Example only',
      this.paused ? '' : restored ? '' : 'Type code to see the result. Use console.log() to see each step.',
    );
    this.start.hidden = !restored;
  }
  draw(state, status, message, actual, logs = []) {
    this.root.dataset.state = state;
    this.status.textContent = status;
    this.toggle.textContent = this.paused ? 'Resume' : 'Pause';
    this.toggle.setAttribute('aria-label', this.paused ? 'Resume live output' : 'Pause live output');
    this.start.hidden = true;
    this.pair.hidden = actual === undefined;
    this.value.textContent = actual ?? '';
    this.message.hidden = !message;
    this.message.textContent = message || '';
    this.log.hidden = !logs.length;
    this.log.textContent = logs.length ? 'console.log\n' + logs.join('\n') : '';
  }
  schedule(now = false) {
    this.stop();
    const { input, task } = this;
    const raw = input.value;
    if (!raw.trim()) return this.idle();
    if (task.template === raw) {
      this.draw('empty', 'Your turn', 'Replace the comment inside ' + task.handler + ' with your code.');
      return;
    }
    this.start.hidden = true;
    this.root.dataset.state = 'typing';
    this.status.textContent = 'Updating…';
    this.toggle.textContent = 'Pause';
    this.toggle.setAttribute('aria-label', 'Pause live output');
    this.delay = setTimeout(
      () => {
        if (this.input !== input || !input.isConnected || raw !== input.value || this.paused) return;
        try {
          const single = { cases: [task.cases[0]] };
          const worker = (this.worker = lessonWorker(task, raw, true));
          const active = () => this.worker === worker && this.input === input && raw === input.value;
          worker.onmessage = (e) => {
            if (!active()) return;
            const { reports, logs } = e.data ?? {};
            if (
              !validTestResults(reports, single) ||
              !Array.isArray(logs) ||
              logs.length > 8 ||
              logs.some((line) => typeof line !== 'string' || line.length > 241)
            )
              return;
            this.stop();
            const result = reports[0];
            const status = result.pass
              ? '✓ Example matches'
              : result.issue
                ? 'Check your code'
                : 'Different result';
            let value =
              result.actual === undefined ? undefined : result.actual + (result.truncated ? '…' : '');
            if (!result.truncated && (value?.startsWith('{') || value?.startsWith('['))) {
              // Show objects and lists in the same notation as the expected result.
              try {
                value = fmt(JSON.parse(value));
              } catch {
                /* undefined and NaN are valid JavaScript but not JSON. */
              }
            }
            const message =
              result.actual === 'undefined'
                ? 'Nothing came back. Put return before the value you want to send back.'
                : result.issue;
            this.draw(
              result.pass ? 'match' : result.issue ? 'issue' : 'different',
              status,
              message,
              value,
              logs,
            );
          };
          worker.onerror = (e) => {
            e.preventDefault();
            if (!active()) return;
            this.stop();
            let detail = (e.message || 'Check the brackets and quotes.').replace(
              /^Uncaught (SyntaxError: )?/,
              '',
            );
            // The browser can point to the closing brace supplied by the editor.
            // The missing step is in the user's unfinished expression above it.
            if (/Unexpected (?:token ['"]?}['"]?|end of input)/.test(detail)) {
              detail = /=>\s*$/.test(raw)
                ? 'What should come back after the arrow? Finish the expression, then close the parentheses.'
                : 'Finish the expression. Check for an open parenthesis, bracket or brace.';
            }
            const line =
              e.lineno > 2 ? 'Line ' + Math.min(raw.split('\n').length, e.lineno - 2) + ' · ' : '';
            this.draw('syntax', 'Check syntax', line + detail);
          };
          this.limit = setTimeout(() => {
            if (!active()) return;
            this.stop();
            this.draw(
              'timeout',
              'Stopped after 1 second',
              'Check whether a loop keeps running or a promise never finishes.',
            );
          }, 1000);
          worker.postMessage(single.cases);
        } catch {
          this.stop();
          this.draw('issue', 'Preview unavailable', 'Your draft is still here. Try Run tests.');
        }
      },
      now ? 0 : 240,
    );
  }
}
