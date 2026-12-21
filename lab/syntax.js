'use strict';

// A small lexer for the JS exercises. No evaluation or HTML parsing, even for
// incomplete answers. Keep the original whitespace, including blank lines.
(() => {
  const keyword =
    /^(?:async|await|break|case|catch|class|const|continue|default|delete|do|else|export|extends|finally|for|from|function|if|import|in|instanceof|let|new|of|return|static|switch|this|throw|try|typeof|var|void|while|yield)$/;
  const builtIn =
    /^(?:Array|Boolean|Date|Error|JSON|Map|Math|Number|Object|Promise|RegExp|Set|String|Symbol|WeakMap|WeakSet|console|document|window)$/;
  const literal = /^(?:true|false|undefined|null|NaN|Infinity)$/;
  const token =
    /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?|\x60(?:\\[\s\S]|[^\x60\\])*\x60?|(?:0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d+)(?:[eE][+-]?[\d_]+)?)n?|[$_\p{ID_Start}][$\p{ID_Continue}]*|\.{3}|\?\.|[!?=<>+*/&|^%~:-]+/gu;

  function kind(value, source, start) {
    if (value.startsWith('//') || value.startsWith('/*')) return 'comment';
    if (/^["'\x60]/.test(value)) return 'string';
    if (/^[\d.]/.test(value) && value !== '...') return 'number';
    if (!/^[$_\p{ID_Start}]/u.test(value)) return 'op';
    const member = source[start - 1] === '.';
    if (!member && keyword.test(value)) return 'keyword';
    if (!member && literal.test(value)) return 'literal';
    if (!member && builtIn.test(value)) return 'builtin';
    const next = source.slice(start + value.length).trimStart()[0];
    if (next === '(') return 'call';
    if (member || next === ':') return 'property';
    return '';
  }
  function paint(node, source) {
    const fragment = document.createDocumentFragment();
    let offset = 0;
    for (const match of source.matchAll(token)) {
      const type = kind(match[0], source, match.index);
      if (!type) continue;
      if (match.index > offset) fragment.append(source.slice(offset, match.index));
      const span = make('span', match[0]);
      span.dataset.js = type;
      fragment.append(span);
      offset = match.index + match[0].length;
    }
    if (offset < source.length) fragment.append(source.slice(offset));
    node.classList.add('jsSource');
    node.replaceChildren(fragment);
  }

  // Keep native text editing, selection, undo, accessibility and the original
  // input handlers. The noninteractive overlay only paints the visible glyphs.
  const editors = new WeakMap();
  function bind(input) {
    if (editors.has(input)) return editors.get(input)();
    const frame = make('div', undefined, 'jsField');
    const mirror = make('div', undefined, 'jsMirror');
    mirror.setAttribute('aria-hidden', 'true');
    input.before(frame);
    frame.append(input, mirror);
    function scroll() {
      mirror.scrollTop = input.scrollTop;
      mirror.scrollLeft = input.scrollLeft;
    }
    function measure() {
      const css = getComputedStyle(input);
      for (const prop of [
        'fontFamily',
        'fontSize',
        'fontStyle',
        'fontWeight',
        'lineHeight',
        'letterSpacing',
        'tabSize',
        'padding',
      ])
        mirror.style[prop] = css[prop];
      // Preserve fractional widths when two grid columns divide a pixel.
      const width = parseFloat(css.width) - input.clientLeft - parseFloat(css.borderRightWidth);
      mirror.style.left = input.clientLeft + 'px';
      mirror.style.top = input.clientTop + 'px';
      mirror.style.width = (Math.abs(width - input.clientWidth) < 1 ? width : input.clientWidth) + 'px';
      mirror.style.height = input.clientHeight + 'px';
      scroll();
    }
    function update(e) {
      const value = input.value;
      const active = !!value && !e?.isComposing && value.length <= 16000;
      paint(mirror, active ? value : '');
      frame.classList.toggle('isPainted', active);
      scroll();
    }
    input.addEventListener('input', update);
    input.addEventListener('compositionend', update);
    input.addEventListener('scroll', scroll, { passive: true });
    measure();
    if (typeof ResizeObserver === 'function') new ResizeObserver(measure).observe(input);
    editors.set(input, update);
    update();
  }

  const blocks = [
    '#snippet .line',
    '.editor textarea',
    '.editor .head',
    '.cramSource',
    '.closureCode',
    '.hintCall',
    '.hintExample',
    '.uiExample',
    '.callShape',
    '.methodSyntax',
    '#help>pre',
    '#example',
    '.mockHelp>pre',
    '.mockFollow pre',
    '.sheet pre',
    '#traceArea pre',
    '.tutorMsg:not(.mine) pre:not(.docComment,[data-plain])',
    '.tutorMsg:not(.mine) code',
  ].join(',');
  function decorate(node) {
    if (node.matches('textarea')) return bind(node);
    if (node.matches('.head') && node.querySelector('#keyword')) {
      // The guided editor reuses these IDs across questions.
      const label = node.querySelector('#keyword').nextSibling;
      if (label?.nodeType === 3) {
        const name = make('span', label.data);
        paint(name, label.data);
        label.replaceWith(name);
      }
      return;
    }
    if (node.textContent.length <= 16000) paint(node, node.textContent);
  }
  // Questions and hint cards are created on demand. Inspect only newly added
  // subtrees. Ignore our own paint and timers, tutor prose and live results.
  const observer = new MutationObserver((records) => {
    const pending = new Set();
    for (const { target, addedNodes, type } of records) {
      if (target.matches('.jsMirror,.livePreview *')) continue;
      if (type === 'attributes' || target.matches('pre.callShape,#example')) pending.add(target);
      for (const child of addedNodes) {
        if (child.nodeType !== 1 || !child.isConnected) continue;
        if (child.matches(blocks)) pending.add(child);
        if (child.childElementCount) child.querySelectorAll(blocks).forEach((el) => pending.add(el));
      }
    }
    if (!pending.size) return;
    observer.disconnect();
    try {
      pending.forEach(decorate);
    } finally {
      observe();
    }
  });
  function observe() {
    for (const root of [document.querySelector('main'), $('tutorLog')])
      observer.observe(root, { childList: true, subtree: true });
    // populateEditor sets both the saved value and placeholder on each move.
    observer.observe($('code'), { attributes: true, attributeFilter: ['placeholder'] });
  }
  document.querySelectorAll(blocks).forEach(decorate);
  observe();
})();
