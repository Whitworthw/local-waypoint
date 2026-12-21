import { decision, round } from './workshop.js'
const code = (lesson) => ({ mode: 'js', ...lesson })
const page = (lesson) => ({ mode: 'html', ...lesson })
const mdn = 'https://developer.mozilla.org/en-US/docs/'

export default [
  {
    id: 'motion',
    since: '3.1.0',
    title: 'Creative coding & motion',
    summary: 'Animate by time, draw sharply, choose the right technology and present the work.',
    milestone: 'Walk a panel through one project, from the idea to what you would change.',
    lessons: [
      code({
        id: 'motion-map',
        title: 'Map one range to another',
        minutes: 7,
        why: 'Scroll position becomes opacity. A pointer becomes an angle. Volume becomes the height of a bar. Creative code maps ranges all day.',
        steps: [
          'Find how far the value is through the first range, from 0 to 1.',
          'Use that share to find the matching place in the second range. The second range may run backward, such as 1 to 0.',
          'Clamp the share between 0 and 1 when the result must stay in range. Decide what happens if the first range has no width.',
        ],
        example: `scroll 250 in 0–1000   → 0.25
0.25 in 1–0             → opacity 0.75`,
        task: 'Write mapRange(value, fromStart, fromEnd, toStart, toEnd). Return the matching value and never leave the second range. If fromStart equals fromEnd, return toStart.',
        starter: `function mapRange(value, fromStart, fromEnd, toStart, toEnd) {
  return value / fromEnd * toEnd
}
const result = mapRange(250, 0, 1000, 1, 0)`,
        solution: `function mapRange(value, fromStart, fromEnd, toStart, toEnd) {
  if (fromStart === fromEnd) return toStart
  const share = (value - fromStart) / (fromEnd - fromStart)
  const safe = Math.min(1, Math.max(0, share))
  if (safe === 1) return toEnd
  return toStart + safe * (toEnd - toStart)
}
const result = mapRange(250, 0, 1000, 1, 0)`,
        tests: [
          ['A range can run backward', 'result===0.75'],
          ['Ranges need not start at 0', 'mapRange(15,10,20,100,200)===150'],
          [
            'Values outside stay at the ends',
            'mapRange(-50,0,100,0,1)===0&&mapRange(999,0,100,5,10)===10&&mapRange(1,0,1,0.3,0.9)<=0.9',
          ],
          ['The first range can run backward too', 'mapRange(75,100,0,0,1)===0.25'],
          ['Clamps with a backward target', 'mapRange(200,0,100,1,0)===0&&mapRange(-1,0,100,1,0)===1'],
          ['A range without width returns the start', 'mapRange(5,3,3,7,9)===7'],
        ],
        hint: 'Work out `share` first and clamp that. Clamping the final value is harder when the second range runs backward. Return toEnd itself at the end, because decimals can land a hair past it.',
        takeaway: 'Turn everything into a share from 0 to 1, then into what you need.',
      }),
      code({
        id: 'motion-time',
        title: 'Animate by time, not by frame',
        minutes: 8,
        why: 'Moving 5 pixels per frame looks right on your screen and runs twice as fast on a 120 Hz display. Time is the same everywhere.',
        steps: [
          '`requestAnimationFrame` passes a timestamp. Subtract the start time to know how long the animation has run.',
          'Progress is elapsed ÷ duration, clamped to 1. A slow frame then skips ahead and does not make the animation longer.',
          'Easing bends the progress. `1 - (1 - t) ** 3` starts fast and settles softly. It must return 0 at 0 and 1 at 1.',
        ],
        example: `duration 300 ms, from 0 to 200, ease out
  0 ms    0
150 ms  175
300 ms  200`,
        task: 'Write positionAt(elapsed, duration, from, to). Use the ease-out formula 1 - (1 - t) ** 3. Before the start return from, and after the end return exactly to. A duration of 0 jumps to the end.',
        starter: `function positionAt(elapsed, duration, from, to) {
  return from + (elapsed / 16) * 5
}
const result = positionAt(150, 300, 0, 200)`,
        solution: `function positionAt(elapsed, duration, from, to) {
  if (elapsed >= duration) return to
  if (elapsed <= 0) return from
  const t = elapsed / duration
  const eased = 1 - (1 - t) ** 3
  return from + (to - from) * eased
}
const result = positionAt(150, 300, 0, 200)`,
        tests: [
          ['Follows the ease-out curve', 'result===175'],
          ['Starts and ends exactly', 'positionAt(0,300,10,20)===10&&positionAt(300,300,0.3,0.9)===0.9'],
          ['A late frame does not overshoot', 'positionAt(5000,300,0,200)===200'],
          ['Time before the start holds still', 'positionAt(-20,300,10,200)===10'],
          ['Can move backward', 'positionAt(150,300,200,0)===25'],
          ['A duration of 0 jumps to the end', 'positionAt(0,0,5,9)===9'],
        ],
        hint: 'Handle the end first with `elapsed >= duration`. That covers a duration of 0 too.',
        takeaway: 'Ask “where should it be now?” on every frame. Never “how far did I move?”',
        docs: mdn + 'Web/API/Window/requestAnimationFrame',
      }),
      code({
        id: 'motion-follow',
        title: 'Follow a pointer smoothly',
        minutes: 9,
        why: 'A label trails behind the cursor. The usual trick, “move 10% closer each frame,” feels heavier on a slow screen and lighter on a fast one.',
        steps: [
          'Moving a fixed share per frame depends on how many frames there are.',
          'Use the time since the last frame, dt. The share that is left after dt seconds is `Math.exp(-rate * dt)`.',
          'Two short steps now land in the same place as one long step. The target can change at any time.',
        ],
        example: `left = Math.exp(-rate * dt)
next = target + (current - target) * left

rate 10, dt 0.1 s → 37% of the distance is left`,
        task: 'Write follow(current, target, rate, dt). dt is in seconds. Return the next position with the formula above.',
        starter: `function follow(current, target, rate, dt) {
  return current + (target - current) * 0.1
}
const result = follow(0, 100, 10, 0.1).toFixed(1)`,
        solution: `function follow(current, target, rate, dt) {
  const left = Math.exp(-rate * dt)
  return target + (current - target) * left
}
const result = follow(0, 100, 10, 0.1).toFixed(1)`,
        tests: [
          ['Covers the right distance', 'result==="63.2"'],
          [
            '60 and 120 frames a second end in the same place',
            '(()=>{let a=0,b=0;for(let i=0;i<30;i++)a=follow(a,100,8,1/60);for(let i=0;i<60;i++)b=follow(b,100,8,1/120);return Math.abs(a-b)<1e-9&&a>97})()',
          ],
          ['No time means no movement', 'follow(20,100,10,0)===20'],
          ['A long pause never overshoots', '(()=>{const p=follow(0,100,10,60);return p<=100&&p>99.9})()'],
          ['Works toward a smaller value', '(()=>{const p=follow(100,0,10,0.1);return p>36&&p<37})()'],
        ],
        hint: 'Calculate the share that is left, then multiply the distance from the target by it.',
        takeaway: 'Put dt into every simulation, so the feel does not depend on the screen.',
        challenge: 'When should this effect not run at all?',
        model:
          'When the person prefers reduced motion, the label should sit at the cursor or in a fixed place. I would also stop the loop when nothing moves, when the tab is hidden and when the element is off screen, to save the battery. Keyboard and touch users have no hovering pointer, so the label’s information must also be available without it.',
      }),
      page({
        id: 'motion-canvas',
        title: 'Draw a sharp canvas',
        minutes: 9,
        why: 'Your drawing looks crisp on an old monitor and blurry on a phone. A canvas has two sizes, and they have to agree with the screen.',
        steps: [
          'The CSS size is how large the canvas looks. The `width` and `height` attributes are how many pixels it has.',
          '`devicePixelRatio` says how many screen pixels fill one CSS pixel. Multiply the CSS size by it and round.',
          'Scale the drawing context by the same ratio, so your drawing code keeps using CSS pixels. Setting the width also clears the canvas and resets the scale.',
        ],
        example: `CSS size 200 × 100, ratio 2
canvas.width   400
canvas.height  200
ctx.setTransform(2, 0, 0, 2, 0, 0)`,
        task: 'Finish fit(canvas, width, height, ratio). Set the CSS size in pixels and the pixel size for the ratio, and scale the context so that 1 unit is 1 CSS pixel. Calling it twice must not scale twice. Return the context.',
        starter: `<canvas id="art" role="img" aria-label="A violet square"></canvas>
<script>
  function fit(canvas, width, height, ratio) {
    canvas.width = width
    canvas.height = height
    return canvas.getContext('2d')
  }
  const art = document.querySelector('#art')
  const ctx = fit(art, 200, 100, window.devicePixelRatio)
  ctx.fillStyle = '#6d4aff'
  ctx.fillRect(20, 20, 60, 60)
</script>`,
        solution: `<canvas id="art" role="img" aria-label="A violet square"></canvas>
<script>
  function fit(canvas, width, height, ratio) {
    canvas.style.width = width + 'px'
    canvas.style.height = height + 'px'
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    const ctx = canvas.getContext('2d')
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    return ctx
  }
  const art = document.querySelector('#art')
  const ctx = fit(art, 200, 100, window.devicePixelRatio)
  ctx.fillStyle = '#6d4aff'
  ctx.fillRect(20, 20, 60, 60)
</script>`,
        tests: [
          [
            'A ratio of 2 doubles the pixels, not the size',
            '(()=>{const c=document.createElement("canvas");document.body.append(c);fit(c,200,100,2);const r=c.getBoundingClientRect();const ok=c.width===400&&c.height===200&&Math.round(r.width)===200&&Math.round(r.height)===100;c.remove();return ok})()',
          ],
          [
            'Drawing still uses CSS pixels',
            '(()=>{const c=document.createElement("canvas");const x=fit(c,50,50,2);x.fillRect(0,0,25,25);const inside=x.getImageData(48,48,1,1).data[3],outside=x.getImageData(52,52,1,1).data[3];return inside===255&&outside===0})()',
          ],
          [
            'Calling it twice does not scale twice',
            '(()=>{const c=document.createElement("canvas");fit(c,50,50,2);const x=fit(c,50,50,2);return x.getTransform().a===2&&x.getTransform().d===2})()',
          ],
          [
            'Uneven ratios work too',
            '(()=>{const c=document.createElement("canvas");const x=fit(c,101,51,1.5);return Math.abs(c.width-151.5)<1&&Math.abs(c.height-76.5)<1&&x.getTransform().a===1.5})()',
          ],
        ],
        hint: '`setTransform` replaces the scale. `scale` multiplies the one that is already there.',
        takeaway: 'Two sizes, one ratio: CSS for the layout, pixels for sharpness.',
        docs: mdn + 'Web/API/Window/devicePixelRatio',
      }),
      page({
        id: 'motion-compare',
        title: 'Build a before and after slider',
        minutes: 9,
        why: 'A portfolio piece lets people drag a line between two images. Many versions work only with a mouse. A native range input gives you the keyboard, touch and a value for free.',
        steps: [
          'Stack the two images. Clip the top one with `clip-path: inset(0 0 0 50%)`, where the last number is the share to hide from the left.',
          'Put an `<input type="range">` with a label under them, or over them. Its value sets the clip.',
          'Set the clip once at the start too. Give each image its own text alternative.',
        ],
        example: `<label>Compare <input type="range" min="0" max="100" value="50"></label>

after.style.clipPath = 'inset(0 0 0 ' + range.value + '%)'`,
        task: 'Add a range input from 0 to 100 that starts at 50, with the label “Compare”. Its value hides that share of the After layer from the left, right from the start and on every input event.',
        starter: `<style>
  .stage { position: relative; width: 260px; height: 120px }
  .stage div { position: absolute; inset: 0; display: grid; place-items: center }
  #before { background: #dcd9e8 }
  #after { background: #6d4aff; color: white }
</style>
<div class="stage">
  <div id="before" role="img" aria-label="Before: gray poster">Before</div>
  <div id="after" role="img" aria-label="After: violet poster">After</div>
</div>
<script>
  const after = document.querySelector('#after')
</script>`,
        solution: `<style>
  .stage { position: relative; width: 260px; height: 120px }
  .stage div { position: absolute; inset: 0; display: grid; place-items: center }
  #before { background: #dcd9e8 }
  #after { background: #6d4aff; color: white }
</style>
<div class="stage">
  <div id="before" role="img" aria-label="Before: gray poster">Before</div>
  <div id="after" role="img" aria-label="After: violet poster">After</div>
</div>
<label>Compare <input type="range" min="0" max="100" value="50"></label>
<script>
  const after = document.querySelector('#after')
  const range = document.querySelector('input')
  function update() {
    after.style.clipPath = 'inset(0 0 0 ' + range.value + '%)'
  }
  range.addEventListener('input', update)
  update()
</script>`,
        tests: [
          [
            'The slider has a name, a range and a start',
            '(()=>{const r=q("input[type=range]");return r.min==="0"&&r.max==="100"&&r.value==="50"&&r.labels.length===1&&r.labels[0].textContent.includes("Compare")})()',
          ],
          [
            'Half of After is hidden at the start',
            '/inset\\(0(px|%)? 0(px|%)? 0(px|%)? 50%\\)/.test(getComputedStyle(q("#after")).clipPath)',
          ],
          [
            'Moving the slider changes the clip',
            '(async()=>{const r=q("input[type=range]");r.value="80";r.dispatchEvent(new Event("input",{bubbles:true}));await wait(20);return /80%\\)/.test(getComputedStyle(q("#after")).clipPath)})()',
          ],
          [
            'Both ends work',
            '(async()=>{const r=q("input[type=range]");r.value="100";r.dispatchEvent(new Event("input",{bubbles:true}));const all=/100%\\)/.test(getComputedStyle(q("#after")).clipPath);r.value="0";r.dispatchEvent(new Event("input",{bubbles:true}));return all&&!/[1-9]\\d*%/.test(getComputedStyle(q("#after")).clipPath)})()',
          ],
          [
            'Both layers keep their description',
            'q("#before").getAttribute("aria-label").length>0&&q("#after").getAttribute("aria-label").length>0',
          ],
        ],
        hint: 'Write one `update` function. Call it once yourself and once for each `input` event.',
        takeaway: 'Look for a native control before you build a gesture.',
        docs: mdn + 'Web/HTML/Reference/Elements/input/range',
      }),
      decision({
        id: 'motion-tech',
        title: 'Choose what draws the picture',
        minutes: 6,
        why: 'A map with 20 pins and a star field with 50,000 dots need different tools. The wrong choice shows up late, when the demo already looks good.',
        steps: [
          'HTML and SVG give each shape its own element. You get CSS, events and accessibility. Thousands of moving elements get slow.',
          'Canvas 2D draws into one element. It handles thousands of simple shapes. You manage hit testing and accessibility yourself.',
          'WebGL and WebGPU use the graphics card for tens of thousands of moving points or 3D. They take longer to build and need a fallback.',
        ],
        example:
          'Icon that changes shape           SVG\nChart, 40 bars with tooltips       SVG or HTML\nDrawing app, 5,000 strokes         Canvas 2D\n50,000 moving particles            WebGL or WebGPU',
        task: 'A museum wants a map of 60 artworks. Visitors tab through them, open details and zoom. What do you choose?',
        options: [
          [
            'SVG or HTML elements, since 60 items need focus, names and events.',
            'The browser gives you links, focus and zoomable text. 60 elements are no problem.',
          ],
          [
            'WebGL from the start, so that the map can grow to a million items.',
            'You would rebuild focus, text and links by hand for a size nobody has asked for.',
          ],
          [
            'One canvas, because a canvas is always faster than elements.',
            'At 60 items there is no speed to win, and a canvas has nothing to tab to by itself.',
          ],
        ],
        correct: 0,
        hint: 'What do visitors have to do with each artwork?',
        takeaway: 'Choose by interaction and count. Then prove it with a rough test on a slow phone.',
        challenge: 'The star field needs 50,000 dots and has to be accessible. How?',
        model:
          'I would draw the dots with WebGL and treat them as one image with a useful description. Things people can act on, such as ten named stars, would be real buttons above the canvas, or a list next to it. With reduced motion, the field stays still. If WebGL is missing, a static picture replaces it and the list still works.',
        docs: mdn + 'Web/API/Canvas_API',
      }),
      decision({
        id: 'motion-budget',
        title: 'Fit the work into a frame',
        minutes: 6,
        why: 'At 60 frames a second, everything has to finish in 16.7 milliseconds. At 120, you have 8.3. The browser needs part of that for itself.',
        steps: [
          'Record a trace on a slow device. Look at one long frame, not at the average.',
          '`transform` and `opacity` can usually run without new layout. Animating `width`, `top` or `box-shadow` makes the browser do more on every frame.',
          'Do less: fewer particles, a smaller blur, a pause when off screen. Move heavy math to a worker.',
        ],
        example:
          'One frame, 31 ms\n  script    4 ms   update 200 cards\n  layout   14 ms   because top changes\n  paint    11 ms   large blurred shadows\n  other     2 ms',
        task: 'Which change helps most?',
        options: [
          [
            'Rewrite the update loop to run in 2 ms, since scripts block the page.',
            'It saves 2 of 31 ms. Layout and paint take 25.',
          ],
          [
            'Lower the frame rate to 30, so that each frame has 33 ms.',
            'It would just fit, and it would look worse on every device.',
          ],
          [
            'Move cards with transform and draw the shadow without the large blur.',
            'It goes after the 14 ms of layout and the 11 ms of paint, the two largest parts.',
          ],
        ],
        correct: 2,
        hint: 'Which two lines take the most time?',
        takeaway: 'Read one bad frame, then remove the largest cost.',
        challenge: 'Set a performance budget for a campaign page with animation.',
        model:
          'On a mid-range phone: main content within 2.5 seconds, 95% of frames under 16.7 ms while animating, less than 200 KB of script for the effect, and nothing moving off screen. With reduced motion, a still version. We test it before each review, because it is easier to keep a budget than to win one back.',
        docs: 'https://web.dev/articles/animations-guide',
      }),
      round({
        id: 'motion-round',
        title: 'Mock round: present a project',
        why: 'Creative and design engineering roles usually include a portfolio review. The panel wants your decisions and your part in the work, more than a tour of screens.',
        steps: [
          'Pick one real project you may talk about, or use the poster slider from this module. Set the timer and present out loud.',
          'Mark what you covered. Leave out client names or numbers you may not share.',
          'You pass with at least half of the points in every answer.',
        ],
        example:
          'Who and why → my part → the hard decision → proof → what I would change\n\nShow it early. Talk while it moves.',
        task: 'The panel has a designer, an engineer and a producer. You have one project.',
        prompts: [
          {
            ask: 'Introduce the project and your part in it.',
            minutes: 4,
            points: [
              'Said who it was for and what it had to achieve',
              'Showed the work within the first minute',
              'Separated your part from the team’s',
              'Named the main limit, such as time, device or budget',
            ],
            model:
              'This is a comparison slider for a poster restoration. The museum wanted visitors to see what changed without reading a long text. It had to run on a five-year-old tablet in the gallery. A designer made the layout. I built the interaction and tested it with eight visitors. We had two weeks. Here it is: drag, or use the arrow keys.',
          },
          {
            ask: 'What was the hardest decision, and what else did you consider?',
            minutes: 5,
            points: [
              'Described a real choice between at least two options',
              'Gave a reason tied to people or to a limit',
              'Mentioned evidence, such as a test or a prototype',
              'Admitted what the choice cost',
            ],
            model:
              'I had a custom drag handle that felt lovely with a mouse. In the first test, two visitors with shaky hands kept losing it, and it had no keyboard support. I compared fixing it with using a native range input. The input took a day, worked with every device we had and looked a little plainer. I gave up a springy effect that I liked.',
          },
          {
            ask: 'The engineer asks: how does it perform, and how do you know?',
            minutes: 4,
            points: [
              'Named the device that was tested',
              'Gave a measurement or explained how you would take one',
              'Explained one technique, such as clip-path or transform',
              'Covered reduced motion or a fallback',
            ],
            model:
              'I tested on the gallery tablet, not on my laptop. Changing the clip only repaints the picture, so there is no new layout. In the trace, frames stayed under 10 ms. The images are sized for that screen, about 180 KB each. Nothing moves until you touch it, so reduced motion needs no special version. Without JavaScript, both posters appear side by side.',
          },
          {
            ask: 'What would you do differently now?',
            minutes: 3,
            points: [
              'Chose something that mattered to people or to the team',
              'Explained what you learned, without blaming anyone',
              'Said how you would check the improvement',
            ],
            model:
              'I tested with visitors in week two. By then the design was fixed. I would bring a rough version to the gallery on day three. I would also ask about lighting, because the gray was hard to see near the window. To check it, I would watch five people and count how many find the slider without help.',
          },
        ],
        hint: 'Prepare one sentence for each part: who, my part, the decision, the proof, the lesson.',
        takeaway: 'Show the work early. Spend your time on decisions.',
      }),
    ],
  },
]
