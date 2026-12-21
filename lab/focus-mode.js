'use strict';

// Focus changes only the presentation. Keep the live exercise, draft, selection
// and clocks in place, including when the user opens or closes the tutor.
(() => {
  const html = document.documentElement;
  const toggle = $('focusToggle'),
    hint = $('focusHint');
  const storageKey = 'js-practice-focus';
  let preferred = false;
  try {
    if (!fresh) preferred = sessionStorage.getItem(storageKey) === 'on';
  } catch {}

  // Coding questions already have their own hints, events and syntax cards.
  // The two multiple-choice activities get the same on-demand syntax cards.
  const cue = make('section', undefined, 'questionCue');
  cue.id = 'questionCue';
  cue.setAttribute('aria-label', 'Question hint');
  cue.hidden = true;
  let nativeHint = null;
  function reflectHint() {
    const open = nativeHint ? nativeHint.getAttribute('aria-expanded') === 'true' : !cue.hidden;
    hint.setAttribute('aria-expanded', String(open));
    hint.querySelector('span').textContent = open ? 'Hide hint' : 'Hint';
  }
  const watchHint = new MutationObserver(reflectHint);
  function sync() {
    const prediction = !$('practice').hidden && !$('predict').hidden;
    const cram = !$('cram').hidden && $('cramQuestion');
    const editor = document.querySelector(
      '#practice:not([hidden]) #coding:not([hidden]), #drills:not([hidden]) .exerciseGrid, #interview:not([hidden]) .exerciseGrid',
    );
    const available = Boolean(prediction || cram || editor);
    const active = preferred && available;
    toggle.hidden = !available;
    hint.hidden = !active;
    if (active) html.dataset.focus = 'on';
    else delete html.dataset.focus;
    $('focusLabel').textContent = active ? 'Exit focus' : 'Focus';
    toggle.title = active ? 'Exit focus mode (Esc)' : 'Focus on this question';
    toggle.setAttribute('aria-label', active ? 'Exit focus mode' : 'Enter focus mode');
    watchHint.disconnect();
    nativeHint = null;
    cue.hidden = true;
    cue.remove();
    if (!active) {
      hint.removeAttribute('aria-controls');
      reflectHint();
      return;
    }
    if (editor) {
      nativeHint = editor.querySelector('.actions button[aria-controls]');
      hint.setAttribute('aria-controls', nativeHint.getAttribute('aria-controls'));
      watchHint.observe(nativeHint, { attributes: true, attributeFilter: ['aria-expanded'] });
    } else {
      const snippet = prediction
        ? $('predict').querySelector('.prediction')
        : cram.querySelector('.cramSource');
      snippet.after(cue);
      hint.setAttribute('aria-controls', cue.id);
    }
    reflectHint();
  }
  hint.onclick = () => {
    if (nativeHint) {
      nativeHint.click();
      return;
    }
    if (cue.hidden) {
      if (morning.visible) {
        const key = morning.current.key;
        replace(cue, syntaxHints([key]));
      } else {
        const keys = hintKeysFor(coach.lesson, true);
        journal.help('hint', keys[0]);
        replace(
          cue,
          make('p', coach.lesson.readCode),
          syntaxHints(keys, (key) => journal.help('syntax', key)),
        );
      }
    }
    cue.hidden = !cue.hidden;
    reflectHint();
    if (!cue.hidden) cue.scrollIntoView({ block: 'nearest' });
  };

  function switchMode() {
    preferred = !preferred;
    try {
      if (!fresh) sessionStorage.setItem(storageKey, preferred ? 'on' : 'off');
    } catch {}
    sync();
    const main = document.querySelector('main');
    if (main.animate && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      main.animate([{ opacity: 0.85 }, { opacity: 1 }], { duration: 175, easing: 'ease-out' });
    }
  }
  toggle.onclick = switchMode;
  document.addEventListener('keydown', (event) => {
    if (
      !html.dataset.focus ||
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      event.isComposing ||
      event.repeat ||
      tutor.isOpen ||
      event.target.closest?.('#tutorPanel')
    )
      return;
    event.preventDefault();
    switchMode();
  });

  // Observe route and question boundaries only, never keystrokes or timer ticks.
  const views = new MutationObserver(sync);
  views.observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
  for (const id of ['interview', 'drills', 'cram']) views.observe($(id), { childList: true });
  sync();
})();
