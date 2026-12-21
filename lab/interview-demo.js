'use strict';

// Each preview keeps its own state. It never reads the editor or runs a solution.
function interviewDemo(set, index) {
  const root = make('div', undefined, 'ivDemo');
  const uid = 'ivDemo-' + (interviewDemo.serial = (interviewDemo.serial || 0) + 1);
  const top = make('div', undefined, 'ivdTop');
  const body = make('div', undefined, 'ivdBody');
  const status = make('div', undefined, 'ivdStatus');
  status.setAttribute('role', 'status');
  root.append(top, body);
  function intro(title, cue) {
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', title);
    top.append(make('strong', title), make('span', cue));
  }
  function action(label, fn, name) {
    const el = button(label, fn);
    el.type = 'button';
    if (name) el.setAttribute('aria-label', name);
    return el;
  }
  function controls(a, b) {
    const group = make('div', undefined, 'ivdActions');
    group.append(a, b);
    return group;
  }
  if (set.id === 'search') {
    intro(
      'Try the search',
      [
        'Try “ma” or clear the box.',
        'Labels starting with your text come first. Only three fit.',
        'Use ↑ and ↓ to skip the unavailable row.',
      ][index],
    );
    const labels = index === 2 ? ['Maps', 'Maple', 'Roadmap'] : set.parts[index].cases[0][0][0];
    const field = make('input');
    field.type = 'text';
    field.autocomplete = 'off';
    field.value = 'map';
    field.placeholder = 'Search pages';
    field.setAttribute('aria-label', 'Search pages');
    field.setAttribute('role', 'combobox');
    field.setAttribute('aria-autocomplete', 'list');
    const list = make('div', undefined, 'ivdResults');
    list.id = uid + '-results';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Matching pages');
    field.setAttribute('aria-controls', list.id);
    const left = make('div');
    left.append(field, status);
    body.append(left, list);
    let selected = -1;
    function select(i) {
      selected = i;
      Array.from(list.children).forEach((item, n) => item.setAttribute('aria-selected', String(i === n)));
      if (i >= 0) field.setAttribute('aria-activedescendant', list.children[i].id);
      else field.removeAttribute('aria-activedescendant');
      status.textContent =
        i >= 0
          ? 'Position ' + i + ' · ' + list.children[i].textContent
          : !field.value.trim()
            ? 'Type to see matches'
            : list.childElementCount + (list.childElementCount === 1 ? ' match' : ' matches');
    }
    function refresh() {
      replace(list);
      const term = field.value.trim().toLowerCase();
      const results = term ? labels.filter((label) => label.toLowerCase().includes(term)) : [];
      if (index === 1)
        results.sort(
          (a, b) => Number(b.toLowerCase().startsWith(term)) - Number(a.toLowerCase().startsWith(term)),
        );
      results.slice(0, index === 1 ? 3 : labels.length).forEach((label, i) => {
        const row = make('div');
        const start = label.toLowerCase().indexOf(term);
        const match = make('span');
        match.append(
          label.slice(0, start),
          make('mark', label.slice(start, start + term.length)),
          label.slice(start + term.length),
        );
        row.append(match);
        row.id = list.id + '-' + i;
        row.setAttribute('role', 'option');
        if (index === 2 && label === 'Maple') {
          row.setAttribute('aria-disabled', 'true');
          row.append(make('small', 'Unavailable'));
        } else
          row.onclick = () => {
            field.focus();
            select(i);
          };
        list.append(row);
      });
      list.hidden = !list.childElementCount;
      field.setAttribute('aria-expanded', String(!list.hidden));
      select(-1);
    }
    function move(direction) {
      const choices = Array.from(list.children, (row, i) =>
        row.hasAttribute('aria-disabled') ? -1 : i,
      ).filter((i) => i >= 0);
      if (!choices.length) {
        status.textContent = 'No available choices';
        return;
      }
      const start = selected === -1 && direction === -1 ? 0 : choices.indexOf(selected);
      select(choices[(start + direction + choices.length) % choices.length]);
    }
    field.oninput = refresh;
    field.onkeydown = (event) => {
      if (event.isComposing) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        move(event.key === 'ArrowDown' ? 1 : -1);
      } else if (event.key === 'Escape') {
        field.value = '';
        refresh();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (selected >= 0) {
          field.value = list.children[selected].textContent;
          refresh();
        }
      }
    };
    if (index === 2)
      left.append(
        controls(
          action('↑ Up', () => move(-1)),
          action('↓ Down', () => move(1)),
        ),
      );
    refresh();
  } else if (set.id === 'tree') {
    intro(
      'Try the menu',
      [
        'Open a group to see which IDs appear.',
        'Pick a page to trace its path.',
        'Try → to open or enter. Try ← to close or go up.',
      ][index],
    );
    const menu = make('div', undefined, 'ivdMenu');
    const info = make('div');
    info.append(make('strong', ['Visible IDs', 'Path to page', 'Keyboard focus'][index]), status);
    body.append(menu, info);
    const rows = [
      { id: 'ui', label: 'UI' },
      { id: 'form', label: 'Forms', parent: 'ui' },
      { id: 'btn', label: 'Button', parent: 'form' },
      { id: 'tab', label: 'Tab', parent: 'ui' },
      { id: 'api', label: 'API' },
    ];
    const byId = (id) => rows.find((r) => r.id === id);
    const parents = (row) => (row.parent ? [...parents(byId(row.parent)), byId(row.parent)] : []);
    const open = new Set(index === 1 ? ['ui', 'form'] : ['ui']);
    let active = index === 1 ? 'btn' : 'ui';
    function draw() {
      for (const row of rows) {
        const el = row.el;
        el.hidden = parents(row).some((p) => !open.has(p.id));
        el.setAttribute('aria-current', String(row.id === active));
        if (row.child) el.setAttribute('aria-expanded', String(open.has(row.id)));
      }
      const current = byId(active);
      status.textContent =
        index === 0
          ? rows
              .filter((r) => !r.el.hidden)
              .map((r) => r.id)
              .join(' · ')
          : index === 1
            ? [...parents(current), current].map((r) => r.label).join(' / ')
            : current.label +
              ' · ' +
              (open.size
                ? rows
                    .filter((r) => open.has(r.id))
                    .map((r) => r.label)
                    .join(', ') + ' open'
                : 'All groups closed');
    }
    function move(right) {
      const row = byId(active);
      if (right && row.child) {
        if (open.has(active)) active = row.child.id;
        else open.add(active);
      } else if (!right && !open.delete(active) && row.parent) active = row.parent;
      draw();
      byId(active).el.focus({ preventScroll: true });
    }
    for (const row of rows) {
      row.child = rows.find((item) => item.parent === row.id);
      const el = (row.el = action(row.label, () => {
        active = row.id;
        if (row.child && !open.delete(active)) open.add(active);
        draw();
      }));
      el.style.paddingLeft = 8 + parents(row).length * 16 + 'px';
      el.onkeydown = (event) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        active = row.id;
        move(event.key === 'ArrowRight');
      };
      if (index === 2)
        el.onfocus = () => {
          active = row.id;
          draw();
        };
      menu.append(el);
    }
    if (index === 2)
      info.append(
        controls(
          action('← Left', () => move(false)),
          action('Right →', () => move(true)),
        ),
      );
    draw();
  } else {
    intro(
      'Inspect the cards',
      [
        'Compare the original titles with the cleaned text.',
        'See which copy of each ID makes it through.',
        'Compare suggested links with approved paths.',
      ][index],
    );
    body.classList.add('ivdCardBody');
    const cases = set.parts[index].cases;
    const output = make('div', undefined, 'ivdOutput');
    output.setAttribute('aria-live', 'polite');
    let inputMode = false;
    function draw() {
      const [args, expected] = cases[Number(picker.value)];
      raw.setAttribute('aria-pressed', String(inputMode));
      checked.setAttribute('aria-pressed', String(!inputMode));
      replace(output);
      if (inputMode) {
        const lines = args.map((value, i) => set.parts[index].params[i] + ' = ' + JSON.stringify(value));
        output.append(make('pre', lines.join('\n')));
      } else if (!expected.length) output.append(make('span', 'No cards to show'));
      else
        for (const card of expected) {
          const tile = make('div', undefined, 'ivdTile');
          if (typeof card === 'string') tile.textContent = card;
          else
            tile.append(
              make('small', 'ID ' + card.id + ' · ' + (card.type || card.href || 'note')),
              make('strong', card.title),
            );
          output.append(tile);
        }
    }
    const picker = make('select');
    picker.setAttribute('aria-label', 'Card example');
    cases.forEach((_, i) => {
      const option = make('option', 'Example ' + (i + 1));
      option.value = String(i);
      picker.append(option);
    });
    picker.onchange = draw;
    const raw = action('Input', () => {
      inputMode = true;
      draw();
    });
    const checked = action('On screen', () => {
      inputMode = false;
      draw();
    });
    const bar = controls(raw, checked);
    bar.append(picker);
    body.append(bar, output);
    draw();
  }
  return root;
}
