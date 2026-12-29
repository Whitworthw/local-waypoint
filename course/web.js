// A practice prompt, an editable starting point and independent behavior checks.
// Measure the same layout at several sizes without resizing the learner's preview.
const mdn = (page) => 'https://developer.mozilla.org/en-US/docs/Web/' + page
const arr = (method) => mdn('JavaScript/Reference/Global_Objects/Array/' + method)
const grid = (property) => mdn('CSS/Reference/Properties/' + property)
const measure = (width, check) => `(() => {
  const box = document.querySelector('.frame')
  const before = box.style.cssText
  try {
    box.style.width = '${width}px'
    const items = Array.from(box.children, el => el.getBoundingClientRect())
    const css = getComputedStyle(box)
    const near = (a,b) => Math.abs(a-b) < 1
    return ${check}
  } finally { box.style.cssText = before }
})()`

// Reuse the exact same visual fixtures in the starter and the worked answer.
const board = (rules, markup) => `<style>
  .frame > * {
    background: #d9eeff;
    color: #153353;
    padding: 10px;
    border-radius: 6px;
    font: 500 14px/1.5 system-ui;
  }
  ${rules}
</style>
<div class="frame">
  ${markup}
</div>`
const tiles = `<div>Forms</div>
  <div>Icons</div>
  <div>Menus</div>
  <div>Cards</div>`
const panels = `<header>Review queue</header>
  <nav>Filters</nav>
  <main>3 changes</main>`
const labeled = `<label for="query">Find a pattern</label>
<input id="query" type="search">
<button type="button">Clear</button>`
const shell = (areas) => `<style>
  .space { container-type: inline-size }
  .frame {
    display: grid;
    gap: 8px;
    grid-template-areas: "top" "side" "list";
  }
  header { grid-area: top }
  nav { grid-area: side }
  main { grid-area: list }
  .frame > * {
    padding: 10px;
    background: #d9eeff;
    color: #153353;
    border-radius: 6px;
  }
  nav { background: #def5db }
  ${areas}
</style>
<div class="space" style="width:100%">
  <div class="frame">
    ${panels}
  </div>
</div>`
const queryLayout = (width, check) =>
  measure(width, check)
    .replace("querySelector('.frame')", "querySelector('.space')")
    .replace('box.children', "box.querySelector('.frame').children")

const layout = {
  id: 'layout',
  title: 'HTML & CSS',
  summary: 'Brush up on accessible controls. Use Grid to lay out real screens at any width.',
  milestone: 'Build a responsive dashboard',
  lessons: [
    {
      id: 'layout-label',
      title: 'Make search accessible',
      minutes: 3,
      mode: 'html',
      why: 'Clicking a visible label should focus its field. Screen readers also use that label to tell someone what to type.',
      steps: [
        'Give the input a unique `id`. Set the label’s `for` to that same value.',
        'A placeholder disappears as you type. Keep the label visible.',
        'Use a real `button` for actions. It already handles Tab, Enter and Space. Choose `type="button"` to avoid submitting a form.',
      ],
      example: `<label for="name">Project name</label>
<input id="name" placeholder="e.g. Orbit">
<button type="button">Rename</button>`,
      task: 'Replace the two spans with a connected label and a non-submit button. Keep the text and input. Click the label to try it. No JavaScript needed.',
      starter: `<span>Find a pattern</span>
<input id="query" type="search">
<span>Clear</span>`,
      hint: 'Use `<label for="query">…</label>`. The action needs `<button type="button">…</button>`.',
      solution: labeled,
      tests: [
        [
          'The search field has the visible label “Find a pattern”',
          `Array.from(document.querySelector('input#query[type="search"]').labels).some(el => el.innerText.trim() === 'Find a pattern')`,
        ],
        [
          'Clear is a keyboard-ready, non-submit button',
          `Array.from(document.querySelectorAll('button[type="button"]')).some(el => !el.disabled && el.tabIndex >= 0 && el.innerText.trim() === 'Clear')`,
        ],
        [
          'One field and one button, nothing doubled',
          `document.querySelectorAll('input').length === 1 && document.querySelectorAll('button').length === 1`,
        ],
      ],
      takeaway: 'Choose the right HTML first. It gives you useful keyboard behavior for free.',
      docs: mdn('HTML/Reference/Elements/label'),
    },
    {
      id: 'layout-toolbar',
      title: 'Line up a toolbar',
      minutes: 4,
      mode: 'html',
      why: 'A label and action fit on one row on desktop. A narrow panel should let them wrap instead of clipping the action.',
      steps: [
        '`display: flex` puts the direct children in a row by default. Use it when the main problem runs in one direction.',
        '`align-items: center` lines up the centers across that row. `gap` adds space between items without pushing the edges out.',
        '`flex-wrap: wrap` starts another line if needed. `box-sizing: border-box` counts padding and borders inside your chosen width.',
      ],
      example: `.tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.tag { box-sizing: border-box; width: 90px }`,
      task: 'Turn .tools into a wrapping flex row with vertically centered items and a 12px gap. Keep the input exactly 140px wide including padding and borders.',
      starter: `<style>
  .tools { /* row styles */ }
  input { box-sizing: content-box; width: 140px; padding: 10px }
</style>
<div class="tools">
  ${labeled}
</div>`,
      hint: 'Group `display`, `flex-wrap`, `align-items` and `gap` on the parent. Put `box-sizing` on the input.',
      solution: `<style>
  .tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }
  input {
    box-sizing: border-box;
    width: 140px;
    padding: 10px;
  }
</style>
<div class="tools">
  ${labeled}
</div>`,
      tests: [
        [
          'The flex row wraps when short on space',
          `((s) => s.display.includes('flex') && s.flexDirection === 'row' && s.flexWrap === 'wrap')(getComputedStyle(document.querySelector('.tools')))`,
        ],
        [
          'Items are centered with a 12px gap',
          `((s) => s.alignItems === 'center' && s.columnGap === '12px' && s.rowGap === '12px')(getComputedStyle(document.querySelector('.tools')))`,
        ],
        [
          'A 140px input includes its padding and border',
          `((s) => s.boxSizing === 'border-box' && s.width === '140px' && s.paddingLeft === '10px')(getComputedStyle(document.querySelector('input')))`,
        ],
      ],
      takeaway: 'Flex handles one line at a time. Use Grid when columns need to line up across rows.',
      docs: mdn('CSS/Guides/Flexible_box_layout/Basic_concepts'),
    },
    {
      id: 'layout-grid',
      title: 'Think in Grid tracks',
      minutes: 5,
      mode: 'html',
      why: 'A gallery looks calmer when every card lines up with the one below it. The parent can set all those widths.',
      steps: [
        'A track is one column or one row. `display: grid` makes each direct child a grid item.',
        '`grid-template-columns: 1fr 2fr` splits the leftover width into three shares. The second column takes two of them.',
        'Start with 310px. Subtract a 10px gap. The remaining 300px splits into 100px and 200px.',
        'The browser fills a row, then creates the next. `repeat(2, 1fr)` is shorthand for `1fr 1fr`.',
      ],
      example: `.gallery {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 10px;
}
/* 310px → [100] 10 [200]
             [100] 10 [200] */`,
      task: 'Use .frame to lay out two equal columns with 12px gaps in both directions. Let the four cards flow into two rows.',
      starter: board(
        `.frame {
    /* Set up the grid here */
  }`,
        tiles,
      ),
      hint: 'Use `display: grid`, `grid-template-columns: repeat(2, 1fr)` and `gap`. No need to set any rows.',
      solution: board(
        `.frame {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }`,
        tiles,
      ),
      tests: [
        [
          'Grid has a 12px gap in both directions',
          measure(320, `css.display === 'grid' && css.columnGap === '12px' && css.rowGap === '12px'`),
        ],
        [
          'At 320px, each card is 154px wide',
          measure(320, `items.length === 4 && items.every(r => near(r.width, 154))`),
        ],
        [
          'At 500px, two cards per row still line up',
          measure(
            500,
            `items.every(r => near(r.width, 244)) && near(items[0].x, items[2].x) && near(items[1].y, items[0].y) && items[3].y > items[1].y`,
          ),
        ],
      ],
      takeaway: 'Subtract the gaps first. Then divide the leftover space among the fr tracks.',
      docs: mdn('CSS/Guides/Grid_layout/Basic_concepts'),
    },
    {
      id: 'layout-minmax',
      title: 'Contain a long filename',
      minutes: 6,
      mode: 'html',
      why: 'One long filename can push a grid wider than the screen. A flexible column can still have a stubborn minimum width.',
      steps: [
        'A single `1fr` track has an automatic minimum. A long unbroken word can set that minimum.',
        '`minmax(0, 1fr)` lets the track shrink all the way to zero. The word still needs a plan.',
        '`overflow-wrap: anywhere` lets text break when needed. Test with a real filename before handing the layout to design.',
      ],
      example: `.row {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
}
.title { overflow-wrap: anywhere }`,
      task: 'Keep the first column at 80px and the 8px gap. Let the second track shrink with minmax and wrap the filename with `overflow-wrap: anywhere`. Show the whole name.',
      starter: board(
        `.frame {
    display: grid;
    grid-template-columns: 80px 1fr;
    gap: 8px;
  }
  .name { /* keep it readable */ }`,
        `<div>File</div>
  <div class="name">NavigationComponentAccessibilityReviewFinal.pdf</div>`,
      ),
      hint: 'Set `grid-template-columns: 80px minmax(0, 1fr)` and add `overflow-wrap: anywhere` to .name.',
      solution: board(
        `.frame {
    display: grid;
    grid-template-columns: 80px minmax(0, 1fr);
    gap: 8px;
  }
  .name { overflow-wrap: anywhere }`,
        `<div>File</div>
  <div class="name">NavigationComponentAccessibilityReviewFinal.pdf</div>`,
      ),
      tests: [
        [
          'At 240px, the two tracks use 80px and 152px',
          measure(
            240,
            `css.display === 'grid' && near(items[0].width,80) && near(items[1].width,152) && near(items[1].left - items[0].right,8)`,
          ),
        ],
        [
          'Long text wraps without horizontal overflow',
          measure(
            220,
            `getComputedStyle(box.querySelector('.name')).overflowWrap === 'anywhere' && box.scrollWidth <= box.clientWidth && box.querySelector('.name').scrollHeight <= box.querySelector('.name').clientHeight && box.querySelector('.name').scrollWidth <= box.querySelector('.name').clientWidth`,
          ),
        ],
        ['The filename column grows with the panel', measure(640, `near(items[1].width,552)`)],
        [
          'The track shrinks even before the text can wrap',
          measure(
            240,
            `(name => { name.style.overflowWrap = 'normal'; try { return near(name.getBoundingClientRect().width,152) } finally { name.style.overflowWrap = '' } })(box.querySelector('.name'))`,
          ),
        ],
      ],
      takeaway: 'Size the track and decide how content behaves inside it. These are separate jobs.',
      docs: mdn('CSS/Reference/Values/minmax'),
    },
    {
      id: 'layout-auto-fit',
      title: 'Let cards choose a row',
      minutes: 7,
      mode: 'html',
      why: 'Your gallery appears both in a sidebar and on a full page. Counting columns by screen size misses that difference.',
      steps: [
        '`repeat(auto-fit, …)` creates as many columns as can fit. Unused tracks collapse so the cards can stretch.',
        'Set a comfortable minimum card width and a flexible maximum with `minmax(120px, 1fr)`.',
        'If the panel is only 100px wide, 120px will overflow. `min(100%, 120px)` picks the smaller value.',
        'At 380px with 10px gaps, three cards fit exactly. Try predicting how many fit at 250px.',
      ],
      example: `.gallery {
  display: grid;
  grid-template-columns:
    repeat(auto-fit, minmax(min(100%, 150px), 1fr));
  gap: 8px;
}`,
      task: 'Make .frame fit as many 120px cards as possible with a 10px gap. Split extra space evenly, allow a single narrower card, and collapse empty columns.',
      starter: board(
        `.frame {
    display: grid;
    gap: 10px;
    grid-template-columns: 1fr;
  }`,
        tiles,
      ),
      hint: 'Read inside out. `min(100%, 120px)` is the smallest allowed size. Put that in `minmax(…, 1fr)` inside `repeat(auto-fit, …)`.',
      solution: board(
        `.frame {
    display: grid;
    gap: 10px;
    grid-template-columns:
      repeat(auto-fit, minmax(min(100%, 120px), 1fr));
  }`,
        tiles,
      ),
      tests: [
        [
          'A single card fits a 100px panel',
          measure(
            100,
            `css.display === 'grid' && near(items[0].width,100) && box.scrollWidth <= box.clientWidth`,
          ),
        ],
        [
          '249px fits one column, 250px fits two',
          `${measure(249, 'near(items[0].width,249)')} && ${measure(250, 'near(items[0].width,120) && near(items[1].y, items[0].y)')}`,
        ],
        [
          '380px fits three, with 10px gaps',
          measure(
            380,
            `near(items[2].y,items[0].y) && near(items[3].top - items[0].bottom,10) && near(items[1].left - items[0].right,10)`,
          ),
        ],
        [
          'At 800px, four cards fill all the space',
          measure(800, `items.length === 4 && items.every(r => near(r.width,192.5))`),
        ],
      ],
      takeaway:
        'Auto-fit makes the card width drive the layout. A single rule can replace several breakpoints.',
      docs: mdn('CSS/Reference/Values/repeat'),
    },
    {
      id: 'layout-span',
      title: 'Place a featured card',
      minutes: 5,
      mode: 'html',
      why: 'One announcement needs to fill the top row even when the number of columns changes.',
      steps: [
        'Grid lines are the edges between tracks. Three columns have four vertical lines.',
        '`grid-column: 1 / 3` starts on line one and stops on line three. It covers two tracks.',
        '`-1` means the last line of the explicit grid. Use it for a full-width item.',
        'Keep the HTML in reading order. Moving an item visually does not change keyboard order.',
      ],
      example: `/*  1       2       3       4
    |   A   |   B   |   C   | */
.wide { grid-column: span 2 }
.full { grid-column: 1 / -1 }`,
      task: 'Make the first card span the entire row. Leave the other three cards side by side below it. Use a rule that still works with two columns.',
      starter: board(
        `.frame {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .frame > :first-child { /* place it */ }`,
        tiles,
      ),
      hint: 'Set `grid-column: 1 / -1` on the first child only.',
      solution: board(
        `.frame {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .frame > :first-child { grid-column: 1 / -1 }`,
        tiles,
      ),
      tests: [
        [
          'The first card fills all three tracks',
          measure(
            440,
            `css.display === 'grid' && near(items[0].width,440) && items[0].bottom < items[1].top`,
          ),
        ],
        [
          'The second row holds three equal cards',
          measure(
            440,
            `items.length === 4 && items.slice(1).every(r => near(r.y,items[1].y) && near(r.width,424/3))`,
          ),
        ],
        [
          'The first card also fills a two-column grid',
          measure(
            360,
            `(() => { box.style.gridTemplateColumns = 'repeat(2, 1fr)'; return near(box.children[0].getBoundingClientRect().width,360) && near(box.children[1].getBoundingClientRect().width,176) })()`,
          ),
        ],
      ],
      takeaway: 'Name the start and end lines for precise placement. Leave the other cards in normal flow.',
      docs: grid('grid-column'),
    },
    {
      id: 'layout-areas',
      title: 'Draw a layout with names',
      minutes: 6,
      mode: 'html',
      why: 'When a teammate sketches a dashboard, you can translate that sketch directly into CSS.',
      steps: [
        'Give each child a name with `grid-area`. The name is a label you choose.',
        'Write one quoted string per row in `grid-template-areas`. Each row needs the same number of cells.',
        'Repeat a name to span cells. Each named block must make a rectangle. A dot leaves a hole.',
      ],
      example: `.page {
  display: grid;
  grid-template-areas:
    "nav nav"
    "map key";
}
aside { grid-area: key }`,
      task: 'Use the names top, side and list. Make top span the first row. Place side on the left of list in row two. Keep the 100px first column and 8px gap.',
      starter: board(
        `.frame {
    display: grid;
    grid-template-columns: 100px 1fr;
    gap: 8px;
    /* Draw the two rows */
  }
  header { /* top */ }
  nav { /* side */ }
  main { /* list */ }`,
        panels,
      ),
      hint: 'Set `grid-template-areas: "top top" "side list"` on .frame and `grid-area: top` on header. Name nav and main too.',
      solution: board(
        `.frame {
    display: grid;
    grid-template-columns: 100px 1fr;
    gap: 8px;
    grid-template-areas:
      "top top"
      "side list";
  }
  header { grid-area: top }
  nav { grid-area: side }
  main { grid-area: list }`,
        panels,
      ),
      tests: [
        [
          'The template maps top, side and list',
          measure(360, `css.gridTemplateAreas.replace(/["'\\s]/g, '') === 'toptopsidelist'`),
        ],
        [
          'The header fills the top row',
          measure(360, `near(items[0].width,360) && near(items[1].top - items[0].bottom,8)`),
        ],
        [
          'The sidebar takes 100px on the left of the list',
          measure(
            360,
            `near(items[1].width,100) && near(items[1].y,items[2].y) && near(items[2].left - items[1].right,8) && near(items[2].width,252)`,
          ),
        ],
      ],
      takeaway:
        'A named grid is a tiny floor plan. Reading the strings should tell you where each piece goes.',
      docs: grid('grid-template-areas'),
    },
    {
      id: 'layout-dashboard',
      title: 'Build a responsive dashboard',
      minutes: 10,
      mode: 'html',
      why: 'A review queue opens in a narrow drawer or a wide workspace. The same HTML needs to work in both places.',
      steps: [
        'Start small. The starter stacks the title, filters and changes in reading order.',
        'A media query checks the viewport. A container query can check the width available inside the app.',
        'Set `container-type: inline-size` on a wrapper. A matching `@container` rule can then change the layout of its children.',
        'Try changing the wrapper’s inline width to 300px, then 500px. The same three elements should rearrange.',
      ],
      example: `.wrapper { container-type: inline-size }
.cards { display: grid }
@container (min-width: 360px) {
  .cards {
    grid-template-columns: 1fr 1fr;
  }
}`,
      task: 'At 400px and up, span the header over two columns. Put filters in a 120px left column and let changes fill the rest. Keep the 8px gap and the stacked layout below 400px.',
      starter: shell('/* Add your wide layout here */'),
      hint: 'Inside `@container (min-width: 400px)` update .frame. Set `grid-template-columns: 120px minmax(0, 1fr)` and draw two rows with the existing area names.',
      solution: shell(`@container (min-width: 400px) {
    .frame {
      grid-template-columns: 120px minmax(0, 1fr);
      grid-template-areas:
        "top top"
        "side list";
    }
  }`),
      tests: [
        [
          'At 399px the three items still stack',
          queryLayout(
            399,
            `items.length === 3 && items.every(r => near(r.width,399)) && items[0].bottom < items[1].top && items[1].bottom < items[2].top`,
          ),
        ],
        [
          'At 400px the header spans the row, with a 120px sidebar below',
          queryLayout(
            400,
            `near(items[0].width,400) && near(items[1].top - items[0].bottom,8) && near(items[1].width,120) && near(items[1].left,items[0].left) && near(items[2].top,items[1].top)`,
          ),
        ],
        [
          'At 700px the list grows to 572px',
          queryLayout(
            700,
            `near(items[1].width,120) && near(items[2].left - items[1].right,8) && near(items[2].width,572)`,
          ),
        ],
      ],
      takeaway:
        'You can now move a working dashboard between panels without writing separate layouts for each page.',
      docs: mdn('CSS/Guides/Containment/Container_queries'),
    },
  ],
}

// Preserve the sample run when the learner compares their code with an answer.
function build(signature, sample, starter, answer, setup = '') {
  const write = (lines) => `${signature} {
${lines
  .split('\n')
  .map((line) => (line ? '  ' + line : ''))
  .join('\n')}
}

${setup}const result = ${sample}`
  return { mode: 'js', starter: write(starter), solution: write(answer) }
}

const js = {
  id: 'js',
  title: 'JavaScript essentials',
  summary: 'Turn tiny interface decisions into functions, from a button label to a reusable stepper.',
  milestone: 'Build the logic for a quantity stepper',
  lessons: [
    {
      id: 'js-quantity',
      title: 'Read a number from text',
      minutes: 4,
      why: 'An input can look like a number and still give you text. That is how a quantity of 2 turns into 21 when you click “+”.',
      steps: [
        'A string holds text like `"2"`. A number like `2` supports arithmetic. A boolean is either `true` or `false`.',
        '`const` gives a value a name. Use `let` if that name will point to a new value later.',
        '`+` joins strings when one side is text. Call `Number(text)` before adding.',
        'A function takes input in parentheses. `return` hands the answer back to its caller.',
      ],
      example: `const raw = "4"
raw + 1            // "41"
Number(raw) + 1    // 5

function double(text) {
  return Number(text) * 2
}
double("4")        // 8`,
      task: 'Fix nextQty so a valid whole-number string becomes a number one larger. The preview shows the value named result. Aim for 3 without quotes.',
      ...build('function nextQty(text)', 'nextQty("2")', 'return text + 1', 'return Number(text) + 1'),
      hint: 'Wrap `text` in `Number(…)` before you add 1. Check that you return a number.',
      tests: [
        ['"2" becomes the number 3', 'nextQty("2") === 3'],
        ['"0" becomes 1', 'nextQty("0") === 1'],
        ['"19" becomes 20', 'nextQty("19") === 20'],
      ],
      takeaway: 'Convert inputs at the edge of the app so the rest of your code can rely on their types.',
      docs: mdn('JavaScript/Guide/Grammar_and_types'),
    },
    {
      id: 'js-conditions',
      title: 'Pick a button label',
      minutes: 4,
      why: 'A button can read “Saving”, “Save” or “Saved”. The order of your checks decides what happens when two things are true.',
      steps: [
        'Use `===` to compare both type and value. `0 === "0"` is false.',
        'An `if` with an early return answers the most important case first. The function stops there.',
        'For the last two choices, `condition ? yes : no` picks one value. This is the ternary operator.',
      ],
      example: `function invite(loading, count) {
  if (loading) return "Loading"
  return count === 0 ? "Invite" : "Add more"
}
invite(false, 2)  // "Add more"`,
      task: 'Return “Saving” whenever saving is true. Otherwise return “Save” for unsaved changes (dirty is true) or “Saved” if there are none.',
      ...build(
        'function buttonText(saving, dirty)',
        'buttonText(false, true)',
        '// Check the busy state first',
        'if (saving) return "Saving"\nreturn dirty ? "Save" : "Saved"',
      ),
      hint: 'Handle `if (saving) return "Saving"` first. Then use `return dirty ? … : …`.',
      tests: [
        [
          'Saving wins even with unsaved changes',
          'buttonText(true,true) === "Saving" && buttonText(true,false) === "Saving"',
        ],
        ['Unsaved edits show Save', 'buttonText(false,true) === "Save"'],
        ['Nothing changed shows Saved', 'buttonText(false,false) === "Saved"'],
      ],
      takeaway: 'List your UI states in priority order before writing the conditions.',
      docs: mdn('JavaScript/Reference/Operators/Conditional_operator'),
    },
    {
      id: 'js-clean',
      title: 'Write a reusable arrow',
      minutes: 5,
      why: 'A tag typed as “ UX ” should match “ux”. A single cleanup function keeps the comparison consistent.',
      steps: [
        '`const clean = text => …` defines an arrow function. `text` is the input. Call it with `clean(" UX ")`.',
        '`trim()` removes surrounding spaces. `toLowerCase()` changes case. Each returns a new string, so you can chain them.',
        'A short arrow returns its expression. With braces you need to write `return` yourself.',
      ],
      example: `const shout = s => s.trim().toUpperCase()
shout(" hey ")  // "HEY"

const echo = s => { return s }
echo("hey")     // "hey"`,
      task: 'Finish the clean helper. sameTag should return true for matching tags after cleanup. Keep spaces inside a tag.',
      ...build(
        'function sameTag(a, b)',
        'sameTag(" UX ", "ux")',
        'const clean = text => text\nreturn clean(a) === clean(b)',
        'const clean = text => text.trim().toLowerCase()\nreturn clean(a) === clean(b)',
      ),
      hint: '`text.trim().toLowerCase()` is one expression. Put it directly after `=>`.',
      tests: [
        ['Outer spaces and case are ignored', 'sameTag(" CSS","css  ") === true'],
        ['Inner spaces still matter', 'sameTag("UI Kit","UIKit") === false'],
        ['A different word is different', 'sameTag("grid","graph") === false'],
      ],
      takeaway: 'Call the same helper on both sides. One definition keeps the rule easy to change.',
      docs: mdn('JavaScript/Reference/Functions/Arrow_functions'),
    },
    {
      id: 'js-prefs',
      title: 'Keep zero as a choice',
      minutes: 5,
      why: 'A reader picked zero preview lines for privacy. A broad fallback could accidentally show part of each email.',
      steps: [
        'An object groups named values. `const { prefs } = user` takes the prefs field out into its own variable.',
        '`prefs?.inbox?.lines` stops safely if a value before `?.` is null or undefined.',
        '`value ?? 3` falls back only for null or undefined. `value || 3` also replaces zero, false and the empty string.',
      ],
      example: `const menu = { settings: { rows: 0 } }
const { settings } = menu
settings?.rows ?? 4     // 0
settings?.rows || 4     // 4
settings?.font ?? "M"   // "M"`,
      task: 'Read user.prefs.inbox.lines. Return 3 if that setting is missing or null. Keep zero. You always get a user object.',
      ...build(
        'function previewLines(user)',
        'previewLines({ prefs: { inbox: { lines: 0 } } })',
        'const { prefs } = user\n// Read the nested setting safely',
        'const { prefs } = user\nreturn prefs?.inbox?.lines ?? 3',
      ),
      hint: 'Use `?.` on every step that might be missing. Finish with `?? 3`.',
      tests: [
        ['A preference of 0 stays 0', 'previewLines({prefs:{inbox:{lines:0}}}) === 0'],
        ['Missing sections use 3', 'previewLines({}) === 3 && previewLines({prefs:{}}) === 3'],
        ['Null uses the default', 'previewLines({prefs:{inbox:{lines:null}}}) === 3'],
        ['A saved value of 5 stays 5', 'previewLines({prefs:{inbox:{lines:5}}}) === 5'],
      ],
      takeaway: 'Use a fallback that respects valid choices. Missing and zero mean different things.',
      docs: mdn('JavaScript/Reference/Operators/Nullish_coalescing'),
    },
    {
      id: 'js-copy',
      title: 'Update without overwriting',
      minutes: 6,
      why: 'A settings preview needs to show edits and still support Cancel. Overwriting the saved object would lose the original.',
      steps: [
        '`const b = a` gives you two names for the same object. A change to b also shows up in a.',
        '`{ ...a, title: "New" }` copies the fields first. The last value written for title wins.',
        'This is a shallow copy. Copy each nested object along the path you change. Unchanged branches can stay shared.',
      ],
      example: `const post = { id: 4, meta: { likes: 1 } }
const next = {
  ...post,
  meta: { ...post.meta, likes: 2 }
}
post.meta.likes  // 1
next.meta.likes  // 2`,
      task: 'Return a new profile with prefs.dark set to the boolean on. Keep all other fields and leave the old profile and prefs untouched. Both objects exist.',
      ...build(
        'function setDark(profile, on)',
        'setDark({ id: 1, prefs: { size: 14 } }, true)',
        'return profile',
        'return {\n  ...profile,\n  prefs: { ...profile.prefs, dark: on }\n}',
      ),
      hint: 'Copy twice with `{ ...profile, prefs: { ...profile.prefs, dark: on } }`.',
      tests: [
        [
          'Other fields survive at both levels',
          '((p) => p.id === 7 && p.prefs.size === 18 && p.prefs.dark === true)(setDark({id:7,prefs:{size:18}},true))',
        ],
        ['Turning dark mode off works too', 'setDark({prefs:{dark:true}},false).prefs.dark === false'],
        [
          'The previous profile and prefs stay untouched',
          '(() => { const p={prefs:{dark:false}}; const old=p.prefs; const n=setDark(p,true); return p !== n && p.prefs === old && old !== n.prefs && old.dark === false })()',
        ],
      ],
      takeaway: 'Copy the path you edit. React can then tell the old and new values apart.',
      docs: mdn('JavaScript/Reference/Operators/Spread_syntax'),
    },
    {
      id: 'js-loop',
      title: 'Walk through a list',
      minutes: 5,
      why: 'An inbox badge needs a count. A loop lets you see each decision before you learn array shortcuts.',
      steps: [
        '`const tabs = ["Home", "Work"]` creates an array. Indexes start at 0, so `tabs[0]` is “Home”.',
        '`for (const tab of tabs)` hands you one value at a time. An empty array skips the loop.',
        'Start a counter with `let`. Add one with `count += 1`. Return after the loop so every row gets a turn.',
      ],
      example: `let total = 0
for (const size of [4, 7, 2]) {
  total += size
}
// 0 → 4 → 11 → 13`,
      task: 'Count messages whose read field is false. Return zero for an empty inbox. Every read field is a boolean.',
      ...build(
        'function unread(messages)',
        'unread([{ read: false }, { read: true }])',
        'let count = 0\n// Inspect each message\nreturn count',
        'let count = 0\nfor (const message of messages) {\n  if (!message.read) count += 1\n}\nreturn count',
      ),
      hint: 'Use `for (const message of messages)`. Inside, `!message.read` means the message is unread.',
      tests: [
        ['Unread messages count once each', 'unread([{read:false},{read:true},{read:false}]) === 2'],
        ['Read messages are skipped', 'unread([{read:true},{read:true}]) === 0'],
        ['An empty inbox gives 0', 'unread([]) === 0'],
      ],
      takeaway:
        'Trace a loop on paper by writing the counter after each item. An early return ends the whole function.',
      docs: mdn('JavaScript/Reference/Statements/for...of'),
    },
    {
      id: 'js-callback',
      title: 'Pass a function to a function',
      minutes: 5,
      why: 'A button needs to know what to do later. A callback lets its caller choose whether a click saves, shares or opens a dialog.',
      steps: [
        'A function is a value. `save` passes the function itself. `save()` runs it now and passes back its result.',
        'A callback is a function you give to another function to call. It can run right away or later.',
        'Give the callback a useful input. Return its result if the next step needs it.',
      ],
      example: `function apply(value, transform) {
  return transform(value)
}
const double = n => n * 2
apply(6, double)  // 12`,
      task: 'Trim the raw search text. If it is empty, return null without calling search. Otherwise call search once with the trimmed text and return its answer.',
      ...build(
        'function submitQuery(raw, search)',
        'submitQuery(" icons ", text => text.toUpperCase())',
        '// Only call search when you have a query',
        'const query = raw.trim()\nif (!query) return null\nreturn search(query)',
      ),
      hint: '`if (!query) return null` handles the empty string. `search(query)` runs the callback.',
      tests: [
        [
          'The callback receives clean text and returns its answer',
          'submitQuery(" UI Kit ", q => q + "!") === "UI Kit!"',
        ],
        [
          'One valid query calls search once',
          '(() => { let calls=0; const n=submitQuery("go", q => {calls++; return q.length}); return n === 2 && calls === 1 })()',
        ],
        [
          'A blank query skips search and returns null',
          '(() => { let calls=0; return submitQuery("  ", () => calls++) === null && calls === 0 })()',
        ],
      ],
      takeaway: 'Pass behavior into a function to reuse the same steps with different actions.',
      docs: 'https://developer.mozilla.org/en-US/docs/Glossary/Callback_function',
    },
    {
      id: 'js-stepper',
      title: 'Build a quantity stepper',
      minutes: 9,
      why: 'Two products each have plus and minus controls. Editing one quantity should leave the other alone.',
      steps: [
        'A closure is a function that remembers variables from where it was created. An inner function can keep using a variable after the outer call returns.',
        'Create a new variable inside each call to the outer function. Each returned handler now has its own memory.',
        'On each click, update that value and return it. Use `Math.max(0, n)` to keep the count at zero or above.',
      ],
      example: `function makeCounter() {
  let n = 0
  return () => {
    n += 1
    return n
  }
}
const a = makeCounter()
const b = makeCounter()
a()  // 1
a()  // 2
b()  // 1`,
      task: 'Return a function that adds a numeric delta to a starting quantity. Save and return the new total on every call. Stop at zero. Each stepper must be independent.',
      ...build(
        'function makeStepper(start)',
        '[change(1), change(-5), change(1)]',
        'let count = start\nreturn delta => {\n  // Update before returning\n  return count\n}',
        'let count = start\nreturn delta => {\n  count = Math.max(0, count + delta)\n  return count\n}',
        'const change = makeStepper(2)\n',
      ),
      hint: 'Keep `let count = start` outside the returned function. Inside, assign `count = Math.max(0, count + delta)`.',
      tests: [
        [
          'The same handler remembers its total',
          '(() => {const step=makeStepper(2);return step(1)===3 && step(3)===6 && step(-1)===5})()',
        ],
        [
          'After a big decrease, the next increment starts at zero',
          '(() => {const step=makeStepper(1);return step(-5)===0 && step(1)===1})()',
        ],
        [
          'Two steppers keep separate quantities',
          '(() => {const a=makeStepper(1); const b=makeStepper(10); return b(-2)===8 && a(1)===2 && b(1)===9})()',
        ],
      ],
      takeaway:
        'You built a small stateful control. Every time you call makeStepper, you get a fresh piece of memory.',
      docs: mdn('JavaScript/Guide/Closures'),
    },
  ],
}

const data = {
  id: 'data',
  title: 'Working with data',
  summary: 'Transform lists, move cards without losing data and load search results with async functions.',
  milestone: 'Build a searchable review queue',
  lessons: [
    {
      id: 'data-map',
      title: 'Map data to labels',
      minutes: 5,
      why: 'The server returns a list of people. A menu only needs their names. Each person should produce one label.',
      steps: [
        '`items.map(fn)` builds a new array. The callback fn runs once for each item and returns its replacement.',
        'Read `rows.map(row => row.name)` as “take each row and give me its name.” Order and length stay the same.',
        'The second callback argument is the zero-based index. Add 1 to show position numbers starting at 1.',
      ],
      example: `const people = [{ name: "Ada" }, { name: "Sam" }]
people.map(person => person.name)
// ["Ada", "Sam"]

people.map((person, i) => (i + 1) + ". " + person.name)
// ["1. Ada", "2. Sam"]`,
      task: 'Return a list of titles, trimmed on both ends, in the original order. Each card has a string title. Keep duplicates.',
      ...build(
        'function titles(cards)',
        'titles([{ title: " Save " }, { title: "Share" }])',
        'return cards.map(card => card)',
        'return cards.map(card => card.title.trim())',
      ),
      hint: '`array.map((item, index, array) => newValue)` returns an array. Only item is needed here. Return `card.title.trim()` for each card.',
      tests: [
        [
          'Two cards become two clean strings',
          `JSON.stringify(titles([{title:" Edit "},{title:"Add"}])) === '["Edit","Add"]'`,
        ],
        [
          'Duplicates and blank titles keep their places',
          `JSON.stringify(titles([{title:"A"},{title:" "},{title:"A"}])) === '["A","","A"]'`,
        ],
        ['Empty input produces an empty array', `JSON.stringify(titles([])) === '[]'`],
      ],
      takeaway:
        'Use map when every item needs a new form. Returning nothing gives you an array of undefined values.',
      docs: arr('map'),
    },
    {
      id: 'data-filter',
      title: 'Filter a list',
      minutes: 5,
      why: 'A review tab should show just the open cards. Switching tabs should bring every card back.',
      steps: [
        '`items.filter(test)` creates a new list. The callback answers one question for each item. A truthy answer means keep it.',
        'Each kept object is still the same object. Filtering a list does not make a deep copy.',
        'Use `&&` to require both checks. Use `||` if either one will do.',
      ],
      example: `const ages = [1, 20, 4, 12]
ages.filter(days => days <= 7)
// [1, 4]

ages.map(days => days <= 7)
// [true, false, true, false]`,
      task: 'Keep only cards with status "open" owned by the given name. Return those original cards in order. Leave the source array alone.',
      ...build(
        'function myOpen(cards, name)',
        'myOpen([\n  { owner: "Nico", status: "open" },\n  { owner: "Nico", status: "closed" }\n], "Nico")',
        'return cards.filter(card => true)',
        'return cards.filter(card =>\n  card.status === "open" && card.owner === name\n)',
      ),
      hint: '`array.filter((item, index, array) => keep)` returns matching items. Check `card.status` and `card.owner` with `===`.',
      tests: [
        [
          'Only open cards for this owner remain',
          '(() => {const a={owner:"Sam",status:"open"}; const c=[a,{owner:"Sam",status:"draft"},{owner:"Z",status:"open"}]; const n=myOpen(c,"Sam");return n.length===1 && n[0]===a && c.length===3})()',
        ],
        [
          'Kept objects stay in order',
          '(() => {const a={owner:"A",status:"open"};const b={...a};const list=[a,b];const n=myOpen(list,"A");return n!==list && n[0]===a && n[1]===b})()',
        ],
        [
          'No matches gives an empty array',
          `JSON.stringify(myOpen([{owner:"Sam",status:"open"}],"Lee")) === "[]"`,
        ],
      ],
      takeaway: 'Filter changes which items appear. Map changes what each item looks like.',
      docs: arr('filter'),
    },
    {
      id: 'data-find',
      title: 'Find one item or check many',
      minutes: 5,
      why: 'A toolbar needs the selected card, a warning if any work is blocked and a signal when all work is approved.',
      steps: [
        '`find` gives back the first matching item, or undefined when nothing matches.',
        '`some` gives back true when at least one item matches. An empty array returns false.',
        '`every` gives back true when no item fails. An empty array also returns true, so check the length before enabling a bulk action.',
      ],
      example: `const sizes = [12, 28, 40]
sizes.find(n => n > 20)   // 28
sizes.some(n => n > 20)   // true
sizes.every(n => n > 20)  // false

const none = []
none.every(n => n > 20)   // true`,
      task: 'Return an object with selected (first matching id or null), blocked (any card is blocked), and ready (at least one card and all are approved). Each flag is a boolean.',
      ...build(
        'function toolbar(cards, id)',
        'toolbar([{id: 4, blocked: false, approved: true}], 4)',
        'return { selected: null, blocked: false, ready: false }',
        'return {\n  selected: cards.find(c => c.id === id) ?? null,\n  blocked: cards.some(c => c.blocked),\n  ready: cards.length > 0 && cards.every(c => c.approved)\n}',
      ),
      hint: '`array.find(test)` returns a value. `array.some(test)` and `array.every(test)` return booleans. Replace a missing selection with `?? null`.',
      tests: [
        [
          'Return the selected object and notice any block',
          '(() => {const a={id:2,blocked:false,approved:true}; const t=toolbar([{id:1,blocked:true,approved:false},a],2); return t.selected===a && t.blocked===true && t.ready===false})()',
        ],
        [
          'All approved makes a nonempty queue ready',
          '((t)=>t.ready===true && t.blocked===false && t.selected===null)(toolbar([{id:1,approved:true,blocked:false}],9))',
        ],
        [
          'An empty queue is never ready',
          '((t)=>t.ready===false && t.blocked===false && t.selected===null)(toolbar([],0))',
        ],
        [
          'Unapproved work is not ready, and the first match wins',
          '(() => {const a={id:1,blocked:false,approved:false}, b={id:1,blocked:false,approved:true}; const t=toolbar([a,b],1); return t.selected===a && t.blocked===false && t.ready===false})()',
        ],
      ],
      takeaway:
        'Pick the method by the kind of answer you need. Find gives one item. Some and every answer yes or no.',
      docs: arr('find'),
    },
    {
      id: 'data-reduce',
      title: 'Reduce a list to a total',
      minutes: 6,
      why: 'A designer wants one time estimate for today’s reviews. Each card adds a few minutes to the total.',
      steps: [
        '`reduce` combines many items into one result. The accumulator is your running answer.',
        'The initial value comes after the callback. Start at 0 for a sum so an empty list also works.',
        'Each callback receives the last answer and the next item. The value you return becomes the next running answer.',
      ],
      example: `const times = [3, 5, 2]
times.reduce((sum, n) => sum + n, 0)
// start: 0
// 0 + 3 → 3
// 3 + 5 → 8
// 8 + 2 → 10`,
      task: 'Sum the minutes on all cards. Treat a missing or null estimate as zero. Return a number, including for an empty queue.',
      ...build(
        'function totalMinutes(cards)',
        'totalMinutes([{minutes: 3}, {}, {minutes: 7}])',
        'return cards.reduce((sum, card) => {\n  return sum\n}, 0)',
        'return cards.reduce((sum, card) => {\n  return sum + (card.minutes ?? 0)\n}, 0)',
      ),
      hint: '`array.reduce((acc, item, index, array) => nextAcc, start)`. Add `(card.minutes ?? 0)` to sum. The parentheses handle missing minutes before the addition.',
      tests: [
        ['Add the values inside the cards', 'totalMinutes([{minutes:3},{minutes:5},{minutes:2}]) === 10'],
        [
          'A missing estimate adds zero',
          'totalMinutes([{minutes:3}, {}, {minutes:7}, {minutes:null}]) === 10',
        ],
        ['No cards means zero minutes', 'totalMinutes([]) === 0'],
      ],
      takeaway:
        'Think of reduce as a loop that carries one answer forward. Give it a sensible starting value.',
      docs: arr('reduce'),
    },
    {
      id: 'data-slice',
      title: 'Show one page at a time',
      minutes: 5,
      why: 'A page of ten cards should leave the next ten available. Removing the first page would break Back.',
      steps: [
        '`slice(start, end)` copies part of an array. It includes the start and stops just before the end.',
        'Page numbers start at 1. Array indexes start at 0. Subtract 1 from the page number before multiplying by page size.',
        'If the end goes past the last item, slice simply stops. If the start is past the end, you get an empty array.',
      ],
      example: `const tabs = ["A", "B", "C", "D", "E"]
// index       0    1    2    3    4
tabs.slice(2, 4)  // ["C", "D"]
tabs.slice(-2)    // ["D", "E"]
tabs.length       // 5`,
      task: 'Return the given page of items. page and size are positive integers. Page 1 starts at the first item. Keep the source unchanged.',
      ...build(
        'function pageOf(items, page, size)',
        'pageOf(["A", "B", "C", "D", "E"], 2, 2)',
        'const start = 0\nreturn items.slice(start)',
        'const start = (page - 1) * size\nreturn items.slice(start, start + size)',
      ),
      hint: '`array.slice(start, endExclusive)`. If page 2 starts at index 2 with size 2, stop at 4.',
      tests: [
        ['The first page starts at index zero', 'JSON.stringify(pageOf([1,2,3],1,2)) === "[1,2]"'],
        [
          'The middle page skips the right number of items',
          'JSON.stringify(pageOf([1,2,3,4,5,6,7],2,3)) === "[4,5,6]"',
        ],
        [
          'A partial page works and leaves the input alone',
          '(() => {const a=[1,2,3];return JSON.stringify(pageOf(a,2,2))==="[3]" && JSON.stringify(a)==="[1,2,3]"})()',
        ],
        ['A page beyond the end is empty', 'JSON.stringify(pageOf([1],2,1)) === "[]"'],
      ],
      takeaway: 'Slice reads a range. The ending index belongs to the next page.',
      docs: arr('slice'),
    },
    {
      id: 'data-move',
      title: 'Move a card in an array',
      minutes: 7,
      why: 'A drag gesture gives you two indexes. The dropped card must land at its final index without erasing the old order needed for Undo.',
      steps: [
        'Save the item at the starting index. Remove one item there using `toSpliced(from, 1)`.',
        'Insert the saved item into the shorter list with `toSpliced(to, 0, item)`. Zero means delete nothing.',
        'The destination here is the final index. There is no need to subtract 1 when moving forward.',
        '`splice` edits the array it receives. `toSpliced` returns a new array. For older browsers, call splice on a copy made with `[...items]`.',
      ],
      example: `const list = ["A", "B", "C", "D"]
const item = list[1]                  // B
const rest = list.toSpliced(1, 1)     // A C D
const next = rest.toSpliced(3, 0, item)
// A C D B`,
      task: 'Return a new array with the item at from moved to final index to. Both indexes are valid. Leave the original untouched even when both indexes match.',
      ...build(
        'function move(items, from, to)',
        'move(["A", "B", "C", "D"], 1, 3)',
        'const item = items[from]\n// Remove once, insert once\nreturn items',
        'const item = items[from]\nconst rest = items.toSpliced(from, 1)\nreturn rest.toSpliced(to, 0, item)',
      ),
      hint: '`array.toSpliced(start, deleteCount, ...items)` returns the edited copy. Remove from the original, then insert into the copy.',
      tests: [
        ['Move a middle item to the end', 'JSON.stringify(move([1,2,3,4],1,3)) === "[1,3,4,2]"'],
        [
          'Move backward without changing the source',
          '(() => {const a=[1,2,3];return JSON.stringify(move(a,2,0))==="[3,1,2]" && JSON.stringify(a)==="[1,2,3]"})()',
        ],
        [
          'Moving to the same spot still returns a copy',
          '(() => {const a=[1,2];const b=move(a,1,1);return a!==b && JSON.stringify(b)==="[1,2]"})()',
        ],
        [
          'The moved object keeps its identity',
          '(() => {const a={id:12}; return move([a,{}],0,1)[1]===a})()',
        ],
      ],
      takeaway: 'Save, remove, insert. Agree on what the drop index means before you write the code.',
      docs: arr('toSpliced'),
    },
    {
      id: 'data-sort',
      title: 'Sort by a number',
      minutes: 5,
      why: 'A “quickest first” toggle should put 3 minutes ahead of 12. The default string comparison puts “12” ahead of “3”.',
      steps: [
        '`toSorted(compare)` returns a sorted copy. `sort(compare)` changes the array in place.',
        'The comparison gets two items. A negative result puts a first, a positive result puts b first and zero keeps their relative order.',
        'Use `a - b` for ascending numbers. Swap them for descending order.',
      ],
      example: `const times = [12, 3, 7]
times.toSorted()                 // [12, 3, 7]
times.toSorted((a, b) => a - b)  // [3, 7, 12]
times.toSorted((a, b) => b - a)  // [12, 7, 3]`,
      task: 'Return a new array of the same cards, shortest time first. All minutes are numbers. Preserve the order of tied cards and the original list.',
      ...build(
        'function quickest(cards)',
        'quickest([{minutes:12},{minutes:3},{minutes:7}])',
        'return cards.toSorted()',
        'return cards.toSorted((a, b) => a.minutes - b.minutes)',
      ),
      hint: '`array.toSorted((a, b) => number)` needs a signed number. Compare `a.minutes - b.minutes`.',
      tests: [
        [
          '3 comes before 7 and 12',
          'JSON.stringify(quickest([{minutes:12},{minutes:3},{minutes:7}]).map(c=>c.minutes)) === "[3,7,12]"',
        ],
        [
          'Ties keep their order and object identity',
          '(() => {const a={minutes:3},b={minutes:3}; const n=quickest([a,b]);return n[0]===a && n[1]===b})()',
        ],
        [
          'The original stays in place',
          '(() => {const c=[{minutes:2},{minutes:1}];const n=quickest(c);return n!==c && c[0].minutes===2})()',
        ],
      ],
      takeaway:
        'Decide what goes first, then return a signed difference. Keep the unsorted order available for reset.',
      docs: arr('toSorted'),
    },
    {
      id: 'data-async',
      title: 'Wait for a response',
      minutes: 8,
      why: 'The review queue loads over a network. A server error and a successful empty list need different messages.',
      steps: [
        'A promise represents a future result. An `async` function returns a promise. `await` pauses that function while the browser can keep working.',
        '`await fetch(url)` gives a response. A 404 or 500 can still resolve, so check `response.ok` before parsing.',
        '`await response.json()` reads and parses the body. `try` and `catch` handle a rejected request or unreadable JSON.',
        'Here the request is a function passed in for testing. You can simulate every outcome without a network.',
      ],
      example: `async function loadUser(request) {
  try {
    const response = await request()
    if (!response.ok) return null
    return await response.json()
  } catch {
    return null
  }
}

const fake = async () => ({
  ok: true, json: async () => ({ name: "Sam" })
})
await loadUser(fake)  // { name: "Sam" }`,
      task: 'Call request once. On success the body is { cards: [...] }. Return that array, even if empty. Return null on a bad status without reading the body. Also return null on a failed request or JSON error.',
      ...build(
        'async function loadCards(request)',
        'await loadCards(async () => ({\n  ok: true, json: async () => ({ cards: ["Menu"] })\n}))',
        '// Use the supplied request, not a real network call\nreturn null',
        'try {\n  const response = await request()\n  if (!response.ok) return null\n  const body = await response.json()\n  return body.cards\n} catch {\n  return null\n}',
      ),
      hint: 'Use `try { … } catch { return null }`. Await both `request()` and `response.json()` inside try.',
      tests: [
        [
          'A good response returns only the cards from one request',
          'await (async () => {let calls=0;const cards=await loadCards(async()=>{calls++;return {ok:true,json:async()=>({cards:[2,3]})}});return calls===1 && JSON.stringify(cards)==="[2,3]"})()',
        ],
        [
          'A successful empty list stays empty',
          'JSON.stringify(await loadCards(async()=>({ok:true,json:async()=>({cards:[]})})))==="[]"',
        ],
        [
          'Bad status skips the body',
          'await (async () => {let parsed=false;const value=await loadCards(async()=>({ok:false,json:async()=>{parsed=true;return {cards:[]}}}));return !parsed && value===null})()',
        ],
        [
          'Network errors and unreadable JSON return null',
          '(await loadCards(async()=>{throw Error("offline")}))===null && (await loadCards(async()=>({ok:true,json:async()=>{throw Error("invalid")}})))===null',
        ],
      ],
      takeaway: 'Check the status, then read the body. Separate “nothing to show” from “could not load.”',
      docs: mdn('API/Fetch_API/Using_Fetch'),
    },
    {
      id: 'data-queue',
      title: 'Build a searchable queue',
      minutes: 10,
      why: 'A reviewer wants to find open work and see the smallest tasks first. The same search must work with or without capital letters.',
      steps: [
        'Clean the query once. `title.toLowerCase().includes(query)` checks for a substring. An empty string matches every title.',
        'Filter out closed cards and nonmatches. Sort the matches while you still have minutes available.',
        'Map the sorted cards to their titles at the end. Keep the original capitalization for the screen.',
        'Try an empty list, an empty query and a missing title match. Each should give you a useful result.',
      ],
      example: `const words = ["Search", "Save", "Edit"]
const query = " S ".trim().toLowerCase()
words
  .filter(w => w.toLowerCase().includes(query))
  .toSorted((a, b) => a.length - b.length)
  .map(w => w.toUpperCase())
// ["SAVE", "SEARCH"]`,
      task: 'Return the original titles of open cards matching the trimmed query anywhere, ignoring case. Order by minutes, shortest first. A blank query shows all open titles. Preserve the input.',
      ...build(
        'function queue(cards, raw)',
        'queue([\n  { title: "Search", status: "open", minutes: 12 },\n  { title: "Save", status: "open", minutes: 3 },\n  { title: "Send", status: "closed", minutes: 2 }\n], " S ")',
        'const query = raw.trim().toLowerCase()\n// Filter, order, then transform\nreturn []',
        'const query = raw.trim().toLowerCase()\nreturn cards\n  .filter(c => c.status === "open" &&\n    c.title.toLowerCase().includes(query))\n  .toSorted((a, b) => a.minutes - b.minutes)\n  .map(c => c.title)',
      ),
      hint: '`filter(card => …)` keeps cards, `toSorted((a, b) => …)` orders them and `map(card => …)` extracts the titles. Check for `"open"` explicitly.',
      tests: [
        [
          'Ignore case, trim the query and skip closed cards',
          `JSON.stringify(queue([{title:"Date Picker",status:"open",minutes:8},{title:"Date",status:"closed",minutes:5},{title:"Radio",status:"open",minutes:1}]," AT ")) === '["Date Picker"]'`,
        ],
        [
          'A blank query returns open titles, quickest first',
          `JSON.stringify(queue([{title:"Tabs",status:"open",minutes:12},{title:"Info",status:"open",minutes:2},{title:"Icon",status:"draft",minutes:1}]," ")) === '["Info","Tabs"]'`,
        ],
        [
          'No matches or no cards gives an empty list',
          'JSON.stringify(queue([{title:"Nav",status:"open",minutes:2}],"zzz"))==="[]" && JSON.stringify(queue([],""))==="[]"',
        ],
        [
          'The input stays untouched',
          '(() => {const cards=[{title:"A",status:"open",minutes:7},{title:"B",status:"open",minutes:2}];const before=JSON.stringify(cards);queue(cards,"");return before===JSON.stringify(cards)})()',
        ],
      ],
      takeaway:
        'You built the data layer for a search UI. In DOM & events, you’ll connect a filter to a real input field.',
      docs: arr('filter'),
    },
  ],
}

function interact(markup, script, answer) {
  const write = (source) => `${markup}
<script>
${source}
</script>`
  return { mode: 'html', starter: write(script), solution: write(answer) }
}
const setText = (text, check) => `(() => {
  const input = document.querySelector("input")
  const before = input.value
  const send = value => {
    input.value = value
    input.dispatchEvent(new Event("input", {bubbles:true}))
  }
  try {
    send(${JSON.stringify(text)})
    return ${check}
  } finally { send(before) }
})()`
const formTest = (text, check) => `(() => {
  const input = document.querySelector("input")
  const output = document.querySelector("output")
  const value = input.value, contents = output.textContent
  const submit = new Event("submit", {cancelable:true,bubbles:true})
  try {
    input.value = ${JSON.stringify(text)}
    document.querySelector('form').dispatchEvent(submit)
    return ${check}
  } finally { input.value = value; output.textContent = contents }
})()`
const player = `<button type="button" aria-pressed="false">Pin</button>
<output>Unpinned</output>`
const renderList = `const list = document.querySelector("ul")
function render(names) {
  list.replaceChildren()
  for (const name of names) {
    const item = document.createElement("li")
    item.textContent = name
    list.append(item)
  }
}`
const promptList = `<label>Filter reviews <input type="search"></label>
<p role="status"></p>
<ul></ul>`
const listData = `const names = ["Save", "Search", "Edit", "Share"]
const field = document.querySelector("input")
const statusLine = document.querySelector('[role="status"]')`
const sampleUI = `<label>Review ID <input value="A"></label>
<output>Waiting</output>`
const lookup = `const output = document.querySelector("output")
async function show(id, lookup) {
  const title = await lookup(id)
  output.textContent = title
}`
const simulate = `const field = document.querySelector("input")
const demo = id => new Promise(resolve =>
  setTimeout(() => resolve("Review " + id),
    id === "A" ? 600 : 40)
)
field.addEventListener("input", () => {
  show(field.value, demo)
})`

const dom = {
  id: 'dom',
  title: 'DOM & events',
  summary: 'Wire HTML to real behavior. Practice form input, keyboard access and a live search experience.',
  milestone: 'Build a live review filter',
  lessons: [
    {
      id: 'dom-text',
      title: 'Find and update an element',
      minutes: 4,
      why: 'A review count changes after the page has loaded. You can update the label in place without refreshing the page.',
      steps: [
        'The browser turns HTML into a tree of objects called the DOM. In `<p><b>3</b> left</p>` the bold element is a child of the paragraph.',
        '`document.querySelector("#count")` returns the first element that matches the CSS selector, or null if none match.',
        'Set `textContent` to replace the text inside an element. Choose the smallest element you need so you keep the other content.',
        'Place this script below the markup. That way the element is already in the tree when the script runs.',
      ],
      example: `<p>Tasks <strong id="count">0</strong></p>
<script>
const badge = document.querySelector("#count")
badge.textContent = 3
</script>`,
      task: 'Complete showCount(n) so only the number in #remaining changes. Keep the surrounding sentence. The sample should read “4 reviews left”.',
      ...interact(
        `<p><strong id="remaining">0</strong> reviews left</p>`,
        `function showCount(n) {
  // Find the number and update it
}
showCount(4)`,
        `function showCount(n) {
  const badge = document.querySelector("#remaining")
  badge.textContent = n
}
showCount(4)`,
      ),
      hint: 'Call `document.querySelector("#remaining")`, then assign the number to its `.textContent`.',
      tests: [
        [
          'Display “4 reviews left” on load',
          `document.querySelector('p').textContent.trim() === "4 reviews left"`,
        ],
        [
          'Calling showCount again updates the same label',
          `(() => { const badge=document.querySelector('#remaining');try { showCount(12);return badge.isConnected && badge.textContent==="12" && document.querySelector("p").textContent.trim()==="12 reviews left" } finally {showCount(4)} })()`,
        ],
        [
          'Zero is visible too',
          `(() => {try {showCount(0);return document.querySelector("#remaining").textContent==="0"} finally {showCount(4)} })()`,
        ],
      ],
      takeaway:
        'Select the exact node that owns the changing text. Update that node and keep the rest of the page intact.',
      docs: mdn('API/Document/querySelector'),
    },
    {
      id: 'dom-input',
      title: 'Respond as someone types',
      minutes: 5,
      why: 'A short review title needs a live character counter. A paste, a deletion and a keystroke should all refresh the number.',
      steps: [
        '`addEventListener("input", handler)` subscribes to edits. Pass a function so the browser can call it for each edit.',
        '`input.value` is the text currently in the field. `input.textContent` does not tell you what someone typed.',
        'Read `value.length` for this basic counter. It counts UTF-16 units, so an emoji can take more than one.',
        'Call your update function once on load as well. Filling an input from HTML does not fire an input event.',
      ],
      example: `const field = document.querySelector("input")
const label = document.querySelector("output")
function update() {
  label.textContent = field.value.length
}
field.addEventListener("input", update)
update()`,
      task: 'Show how many of 20 characters remain. Update on load and every input event. Display just the number. Try typing, pasting and clearing.',
      ...interact(
        `<label>Title <input value="Menu" maxlength="20"></label>
<output></output>`,
        `const field = document.querySelector("input")
const counter = document.querySelector("output")
function update() {
  // How many are left?
}
// Subscribe and run once`,
        `const field = document.querySelector("input")
const counter = document.querySelector("output")
function update() {
  counter.textContent = 20 - field.value.length
}
field.addEventListener("input", update)
update()`,
      ),
      hint: 'Set `counter.textContent = 20 - field.value.length`. Register `field.addEventListener("input", update)`, then call `update()`.',
      tests: [
        ['Menu leaves 16 on load', 'document.querySelector("output").textContent.trim() === "16"'],
        [
          'Pasting “Design system” leaves 7',
          setText('Design system', 'document.querySelector("output").textContent.trim() === "7"'),
        ],
        [
          'Clearing resets to 20',
          setText('', 'document.querySelector("output").textContent.trim() === "20"'),
        ],
        [
          'At the limit, display zero',
          setText('01234567890123456789', 'document.querySelector("output").textContent.trim() === "0"'),
        ],
      ],
      takeaway:
        'Start with one update function. Run it once to initialize the UI, then again on each relevant event.',
      docs: mdn('API/Element/input_event'),
    },
    {
      id: 'dom-toggle',
      title: 'Keep a toggle in sync',
      minutes: 6,
      why: 'A pinned review needs a visible cue and a state that screen readers can announce. The two should always agree.',
      steps: [
        'Use a native button. Keyboard activation and a pointer both fire its click event.',
        'Keep one boolean as your source of truth. `pinned = !pinned` flips it.',
        'A toggle button exposes its state with `aria-pressed`. Keep its name stable. Use separate text for the visible status.',
        'Attributes contain strings. `setAttribute("aria-pressed", String(pinned))` writes "true" or "false".',
      ],
      example: `let active = false
button.addEventListener("click", () => {
  active = !active
  button.setAttribute("aria-pressed", String(active))
  output.textContent = active ? "On" : "Off"
})`,
      task: 'Wire Pin so each click flips aria-pressed and changes the output between “Pinned” and “Unpinned”. Keep the button label “Pin”.',
      ...interact(
        player,
        `const button = document.querySelector("button")
const output = document.querySelector("output")
let pinned = false
button.addEventListener("click", () => {
  // Flip the state, then update both places
})`,
        `const button = document.querySelector("button")
const output = document.querySelector("output")
let pinned = false
button.addEventListener("click", () => {
  pinned = !pinned
  button.setAttribute("aria-pressed", String(pinned))
  output.textContent = pinned ? "Pinned" : "Unpinned"
})`,
      ),
      hint: 'Inside the click callback, flip `pinned`, write `button.setAttribute("aria-pressed", String(pinned))`, then use a ternary for the output.',
      tests: [
        [
          'Initially unpinned',
          `document.querySelector('button').getAttribute('aria-pressed')==='false' && document.querySelector('output').textContent.trim()==='Unpinned'`,
        ],
        [
          'One click sets both pinned indicators',
          `(() => {const b=document.querySelector("button"); b.click(); try {return b.getAttribute("aria-pressed")==="true" && b.textContent.trim()==="Pin" && document.querySelector("output").textContent.trim()==="Pinned"} finally { b.click() }})()`,
        ],
        [
          'Two clicks restore both indicators',
          `(() => {const b=document.querySelector("button"); b.click(); b.click(); return b.getAttribute("aria-pressed")==="false" && document.querySelector("output").textContent.trim()==="Unpinned"})()`,
        ],
      ],
      takeaway:
        'Update one state value, then draw every cue from it. Keep the control’s accessible name stable.',
      docs: mdn('Accessibility/ARIA/Reference/Attributes/aria-pressed'),
    },
    {
      id: 'dom-submit',
      title: 'Handle a form once',
      minutes: 6,
      why: 'The same action should work when someone presses Enter or clicks Add. A form gives you one place to handle both paths.',
      steps: [
        'Listen for `submit` on the form. A submit button inside the form already starts that event.',
        'Call `event.preventDefault()` right away if JavaScript will handle the action. This keeps the browser from navigating.',
        'Trim the input before checking it. Keep invalid text available for editing. On success, clear the field so it is ready to use again.',
      ],
      example: `form.addEventListener("submit", event => {
  event.preventDefault()
  const name = field.value.trim()
  if (!name) return
  label.textContent = name
  field.value = ""
})`,
      task: 'Handle submit without navigation. If the trimmed name is empty, show “Enter a name” and keep the input. Otherwise show “Added ” plus the trimmed name and clear the field.',
      ...interact(
        `<form>
  <label>Reviewer <input></label>
  <button type="submit">Add</button>
  <output></output>
</form>`,
        `const form = document.querySelector("form")
const field = document.querySelector("input")
const message = document.querySelector("output")
form.addEventListener("submit", event => {
  // Handle both cases
})`,
        `const form = document.querySelector("form")
const field = document.querySelector("input")
const message = document.querySelector("output")
form.addEventListener("submit", event => {
  event.preventDefault()
  const name = field.value.trim()
  if (!name) {
    message.textContent = "Enter a name"
    return
  }
  message.textContent = "Added " + name
  field.value = ""
})`,
      ),
      hint: 'Call `event.preventDefault()` before any return. Use `if (!name)` to show the error, then return early.',
      tests: [
        ['Submit is handled on the form without navigation', formTest('Sam', 'submit.defaultPrevented')],
        [
          'A valid name is trimmed and the field clears',
          formTest('  Nico  ', 'output.textContent === "Added Nico" && input.value === ""'),
        ],
        [
          'An empty name shows an error and preserves the input',
          formTest(
            '   ',
            'submit.defaultPrevented && output.textContent === "Enter a name" && input.value === "   "',
          ),
        ],
      ],
      takeaway:
        'Listen to the action the user means. A submit handler covers keyboard and pointer input together.',
      docs: mdn('API/HTMLFormElement/submit_event'),
    },
    {
      id: 'dom-render',
      title: 'Render a list safely',
      minutes: 6,
      why: 'A component title can literally be “<button>”. It should appear as text without creating a new control.',
      steps: [
        '`document.createElement("li")` creates a row in memory. `list.append(row)` puts it on the page.',
        'Set `textContent` for data supplied by people. The browser displays angle brackets as text. `innerHTML` would parse them as markup.',
        'Call `list.replaceChildren()` once before adding rows. Otherwise every refresh would append duplicates.',
        'This rebuild works for a small, read-only list. Replacing interactive controls can discard focus and unsaved edits.',
      ],
      example: `const row = document.createElement("li")
row.textContent = "<strong>Save</strong>"
list.replaceChildren(row)
// One row containing the literal text`,
      task: 'Finish render(names). Each call should replace the previous rows with one li per name, in order. Preserve names as plain text. An empty array clears the list.',
      ...interact(
        '<ul></ul>',
        `const list = document.querySelector("ul")
function render(names) {
  // Clear once, create one row per name
}
render(["Menu", "<button>"])`,
        `${renderList}
render(["Menu", "<button>"])`,
      ),
      hint: 'Start with `list.replaceChildren()`. In `for (const name of names)` make an li, set its `textContent`, then `list.append(item)`.',
      tests: [
        [
          'Show two rows on load, with literal angle brackets',
          `document.querySelectorAll('ul > li').length===2 && document.querySelector('li:last-child').textContent==='<button>' && !document.querySelector('li button')`,
        ],
        [
          'A refresh replaces old rows and keeps order',
          `(() => {try {render(["Tabs","<b>Test</b>","Link"]);return !document.querySelector("li b") && Array.from(document.querySelectorAll("ul > li"), el=>el.textContent).join("|")==="Tabs|<b>Test</b>|Link"} finally {render(["Menu","<button>"])}})()`,
        ],
        [
          'An empty list clears all rows',
          `(() => {try {render([]);return document.querySelector("ul").children.length===0}finally{render(["Menu","<button>"])}})()`,
        ],
      ],
      takeaway: 'Keep plain text as text. Build the structure with DOM methods you control.',
      docs: mdn('API/Document/createElement'),
    },
    {
      id: 'dom-delegate',
      title: 'Handle clicks on new rows',
      minutes: 7,
      why: 'A review queue grows as data arrives. Adding a separate click listener to every new button is easy to forget.',
      steps: [
        'Click events bubble. A click on an icon reaches its button and then the list that contains it.',
        '`event.target` is the element where the click started. `event.currentTarget` is the element running this listener.',
        '`target.closest("button[data-id]")` walks up to the nearest matching button, including the target itself.',
        'Ignore clicks with no matching button. Read `button.dataset.id` to get the string stored in `data-id`.',
      ],
      example: `// <section><button data-id="8"><b>Edit</b></button></section>
// b → button → section
section.addEventListener("click", event => {
  const button = event.target.closest("button[data-id]")
  if (!button) return
  console.log(button.dataset.id) // "8"
})`,
      task: 'Add one click listener on #rows. Show the clicked button’s data-id in output. Handle nested text and future buttons. Ignore clicks on the container itself.',
      ...interact(
        `<div id="rows">
  <button data-id="a"><b>Menu</b></button>
  <button data-id="b"><b>Card</b></button>
</div>
<output>Select one</output>`,
        `const rows = document.querySelector("#rows")
const output = document.querySelector("output")
// Listen once on rows`,
        `const rows = document.querySelector("#rows")
const output = document.querySelector("output")
rows.addEventListener("click", event => {
  const item = event.target.closest("button[data-id]")
  if (!item) return
  output.textContent = item.dataset.id
})`,
      ),
      hint: 'Use `rows.addEventListener("click", event => { … })` and `event.target.closest("button[data-id]")`. Guard against null before reading the id.',
      tests: [
        [
          'A direct button click shows its id',
          `(() => {const o=document.querySelector("output");document.querySelector("button").click();const ok=o.textContent==="a";o.textContent="Select one";return ok})()`,
        ],
        [
          'A click on the bold text works too',
          `(() => {const o=document.querySelector("output"); document.querySelector('[data-id="b"] b').click(); const ok=o.textContent==="b";o.textContent="Select one";return ok})()`,
        ],
        [
          'Later buttons work and empty space is ignored',
          `(() => { const b=document.createElement("button"),o=document.querySelector("output"),box=document.querySelector("#rows"); b.dataset.id="new"; box.append(b); try {b.click();box.click();return o.textContent==="new"} finally{b.remove();o.textContent="Select one"}})()`,
        ],
      ],
      takeaway:
        'For a changing list, listen on a stable parent. Use the click target to work out which child acted.',
      docs: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling',
    },
    {
      id: 'dom-race',
      title: 'Ignore a late response',
      minutes: 8,
      why: 'Someone types A and then AB. A slow response for A arrives last and replaces the right results. The newest request should win.',
      steps: [
        'Each call starts work and pauses at `await`. A second call can run while the first is waiting.',
        'Give each request its own number before waiting. Store the latest number outside the function.',
        'After waiting, compare the numbers. If yours is older, return before touching the UI.',
        'The demo uses a timer instead of a server. Clear the field. Type A, then B quickly. A takes 600ms and AB takes 40ms.',
      ],
      example: `let latest = 0
async function refresh(read) {
  latest += 1
  const mine = latest
  const value = await read()
  if (mine !== latest) return
  label.textContent = value
}`,
      task: 'Fix show(id, lookup) so only the most recently started call writes its title into output. Assume lookups succeed. Leave the demo connected.',
      ...interact(
        sampleUI,
        `${lookup}
${simulate}`,
        `const output = document.querySelector("output")
let latest = 0
async function show(id, lookup) {
  latest += 1
  const mine = latest
  const title = await lookup(id)
  if (mine !== latest) return
  output.textContent = title
}
${simulate}`,
      ),
      hint: 'Put `let latest = 0` outside show. Inside, increment it and save its current value before `await`. Compare again afterward.',
      tests: [
        [
          'A single lookup shows its result',
          `await (async()=>{const o=document.querySelector("output"); try {await show("M",async id=>"Title "+id);return o.textContent==="Title M"}finally{o.textContent="Waiting"}})()`,
        ],
        [
          'A slow earlier result cannot overwrite the latest one',
          `await (async()=>{const o=document.querySelector("output");let finish;const slow=new Promise(r=>{finish=r});try {const a=show("A",()=>slow);await show("AB",async()=>"New");finish("Old");await a;return o.textContent==="New"}finally{o.textContent="Waiting"}})()`,
        ],
        [
          'Two calls for the same id still prefer the newer request',
          `await (async()=>{const o=document.querySelector("output");let finish;const slow=new Promise(r=>{finish=r});try {const a=show("X",()=>slow);await show("X",async()=>"Fresh");finish("Stale");await a;return o.textContent==="Fresh"}finally{o.textContent="Waiting"}})()`,
        ],
      ],
      takeaway:
        'The order of completion can differ from the order of intent. Check which request is current before painting.',
      docs: mdn('JavaScript/Reference/Operators/await'),
    },
    {
      id: 'dom-review',
      title: 'Build a live review filter',
      minutes: 12,
      why: 'A reviewer wants quick feedback while searching, including a clear message when there are no results.',
      steps: [
        'Keep the original names. Each edit derives a fresh list of matches from that full list.',
        'Use one update function to read the field, filter the names and draw the list. A render helper is already in place.',
        'Use the same list to calculate the count. The `role="status"` region can announce changes without moving keyboard focus.',
        'Call update on load and on input. Keep the field in place while the list changes.',
      ],
      example: `const matches = ["Menu", "Search", "Map"]
  .filter(name => name.toLowerCase().includes("m"))
// ["Menu", "Map"]
const label = matches.length
  ? "Found " + matches.length
  : "Try again"`,
      task: 'Show all four names on load. As you type, trim the query and match anywhere, ignoring case. Preserve order and casing. Show “Matches: 4” with the current count, or “No matches” for zero. Clearing restores all names.',
      ...interact(
        promptList,
        `${listData}
${renderList}
function update() {
  // Read, filter, render and announce
}
// Run on input and on load`,
        `${listData}
${renderList}
function update() {
  const query = field.value.trim().toLowerCase()
  const matches = names.filter(name =>
    name.toLowerCase().includes(query)
  )
  render(matches)
  statusLine.textContent = matches.length
    ? "Matches: " + matches.length
    : "No matches"
}
field.addEventListener("input", update)
update()`,
      ),
      hint: 'Use `field.value.trim().toLowerCase()`. Check `name.toLowerCase().includes(query)` inside `names.filter(…)`. Pass the new list to render and its length to the status text.',
      tests: [
        [
          'All four names and count appear on load',
          `Array.from(document.querySelectorAll("ul > li"),r=>r.textContent).join("|")==="Save|Search|Edit|Share" && document.querySelector('[role="status"]').textContent.trim()==="Matches: 4"`,
        ],
        [
          '“ AR ” shows Search and Share in order',
          setText(
            ' AR ',
            `Array.from(document.querySelectorAll("ul > li"),r=>r.textContent).join("|")==="Search|Share" && document.querySelector('[role="status"]').textContent.trim()==="Matches: 2" && document.querySelector("input")===input`,
          ),
        ],
        [
          'No matches clears the list and announces it',
          setText(
            'xyz',
            `!document.querySelector("ul li") && document.querySelector('[role="status"]').textContent.trim()==="No matches"`,
          ),
        ],
        [
          'Clearing a filter brings every name back',
          setText(
            'edit',
            `(() => {const one=document.querySelectorAll("ul li").length===1;send("");return one && document.querySelectorAll("ul li").length===4 && document.querySelector('[role="status"]').textContent.trim()==="Matches: 4"})()`,
          ),
        ],
      ],
      takeaway:
        'You built a working UI from data and events. React uses the same idea of deriving a view from current state.',
      docs: mdn('Accessibility/ARIA/Reference/Roles/status_role'),
    },
  ],
}

export default [layout, js, data, dom]
