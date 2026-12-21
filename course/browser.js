import { decision } from './workshop.js'
const page = (lesson) => ({ mode: 'html', ...lesson })
const mdn = 'https://developer.mozilla.org/en-US/docs/'

export default [
  {
    id: 'browser',
    since: '3.1.0',
    title: 'Browser, CSS & web security',
    summary: 'Explain what the browser does with your styles, your scripts and your users’ data.',
    milestone: 'Harden a comment box against hostile input.',
    lessons: [
      decision({
        id: 'web-cascade',
        title: 'Work out which style wins',
        minutes: 5,
        why: 'A teammate adds `!important` because their color “doesn’t work.” If you can explain which rule wins, you can fix the cause.',
        steps: [
          'Rules marked `!important` and cascade layers are compared first. After those comes specificity.',
          'Count three groups: IDs, then classes, attributes and pseudo-classes, then elements. Compare the groups from left to right. One class beats any number of elements.',
          'When specificity is equal, the later rule wins. `:where()` counts as zero, which makes it handy for defaults.',
        ],
        example:
          '<div class="panel"><p class="note">Hi</p></div>\n\n.panel .note { color: red }     0,2,0\np.note       { color: blue }    0,1,1\n.note        { color: green }   0,1,0',
        task: 'The three rules are in this order in one style sheet. What color is the text?',
        options: [
          [
            'Green, because the last matching rule wins.',
            'Order only breaks a tie. The other two rules are more specific.',
          ],
          [
            'Blue, because it names both the element and one of the classes.',
            'That is 0,1,1. Two classes, 0,2,0, win in the second group before elements are compared.',
          ],
          [
            'Red, because two classes beat one class and an element.',
            '0,2,0 is higher than 0,1,1. Order never comes into it.',
          ],
        ],
        correct: 2,
        hint: 'Write three numbers for each rule and compare them from the left.',
        takeaway: 'Compare specificity from left to right. Order only breaks ties.',
        challenge:
          'A shared button style keeps losing to page styles. Give a fix that is not `!important`.',
        model:
          'I would find out why the page rule is so specific. If it is an accident, I would simplify it to one class. For the long run, I would put resets, components and page styles in cascade layers, so the order between them is a decision and not a side effect of long selectors.',
        docs: mdn + 'Web/CSS/Guides/Cascade/Specificity',
      }),
      page({
        id: 'web-flex',
        title: 'Shorten a name, keep the button',
        minutes: 7,
        why: 'A long file name pushes the Share button off a phone screen. The row should shorten the name and leave the button alone.',
        steps: [
          'In a flex row, `flex: 1` lets the name take the free space.',
          'A flex item will not shrink below its content by default, because `min-width` is `auto`. Set `min-width: 0` on the name. `overflow: hidden` on the item has the same effect.',
          'Use `overflow: hidden`, `white-space: nowrap` and `text-overflow: ellipsis` to show “…”. Keep the button whole with `flex-shrink: 0`.',
        ],
        example: `.row  { display: flex; gap: 8px }
.text { flex: 1; min-width: 0 }
.icon { flex-shrink: 0 }`,
        task: 'Keep everything inside the 260-pixel row on one line. The name takes the free space and ends with “…” when it is too long. The button keeps its full width.',
        starter: `<style>
  .row { display: flex; align-items: center; gap: 8px; width: 260px; border: 1px solid #9d9fb5 }
  .name { white-space: nowrap }
</style>
<div class="row">
  <span class="name">Quarterly-roadmap-final-final-2.pdf</span>
  <button>Share link</button>
</div>`,
        solution: `<style>
  .row { display: flex; align-items: center; gap: 8px; width: 260px; border: 1px solid #9d9fb5 }
  .name { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis }
  button { flex-shrink: 0; white-space: nowrap }
</style>
<div class="row">
  <span class="name">Quarterly-roadmap-final-final-2.pdf</span>
  <button>Share link</button>
</div>`,
        tests: [
          [
            'The button stays inside the row',
            'q("button").getBoundingClientRect().right<=q(".row").getBoundingClientRect().right+1',
          ],
          [
            'The name is cut off with an ellipsis',
            '(()=>{const n=q(".name"),s=getComputedStyle(n);return n.scrollWidth>n.clientWidth&&s.textOverflow==="ellipsis"&&s.overflowX!=="visible"})()',
          ],
          [
            'The button shows its whole label on one line',
            '(()=>{const b=q("button");return b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().height<45})()',
          ],
          [
            'A short name leaves the button at the right edge',
            '(()=>{const n=q(".name"),old=n.textContent;n.textContent="a.pdf";const gap=q(".row").getBoundingClientRect().right-q("button").getBoundingClientRect().right;n.textContent=old;return gap<12})()',
          ],
        ],
        hint: 'Give the name `flex: 1` and hide its overflow. `overflow: hidden` on the item also lets it shrink. If the text sits in a child, the item needs `min-width: 0`.',
        takeaway: 'Flex items refuse to shrink below their content until you allow it.',
        docs: mdn + 'Web/CSS/Reference/Properties/min-width',
      }),
      page({
        id: 'web-stack',
        title: 'Free a menu trapped behind a card',
        minutes: 8,
        why: 'The menu has `z-index: 999` and still opens behind the next card. A bigger number will not help. The menu is trapped in its card’s layer.',
        steps: [
          'A stacking context is a sealed layer. A `z-index` inside it only competes with others in the same layer.',
          'Several properties create one, such as `transform`, `opacity` below 1, `isolation: isolate`, and `z-index` on a positioned element.',
          'Raise the layer that holds the menu above its neighbor, or move the menu out of it. A native `popover`, or a `dialog` opened with `showModal()`, goes in the top layer, above everything.',
        ],
        example: `Card 1 (transform)          Card 2 (transform)
└ Menu z-index 999          drawn later, so on top
  only counts inside Card 1`,
        task: 'Both cards must keep their transform. Make the open menu appear above the second card and stay clickable.',
        starter: `<style>
  .card { position: relative; transform: translateY(0); height: 60px; width: 200px; margin-bottom: 8px; padding: 8px; background: white; border: 1px solid #9d9fb5 }
  .menu { position: absolute; top: 44px; left: 8px; z-index: 999; margin: 0; padding: 12px; background: #ded9ff }
</style>
<div class="card" id="one">Report
  <div class="menu"><button id="copy">Copy link</button></div>
</div>
<div class="card" id="two">Budget</div>`,
        solution: `<style>
  .card { position: relative; transform: translateY(0); height: 60px; width: 200px; margin-bottom: 8px; padding: 8px; background: white; border: 1px solid #9d9fb5 }
  .menu { position: absolute; top: 44px; left: 8px; z-index: 999; margin: 0; padding: 12px; background: #ded9ff }
  .card:has(.menu) { z-index: 1 }
</style>
<div class="card" id="one">Report
  <div class="menu"><button id="copy">Copy link</button></div>
</div>
<div class="card" id="two">Budget</div>`,
        tests: [
          [
            'The menu button is on top where the cards overlap',
            '(()=>{const r=q("#copy").getBoundingClientRect();const y=Math.max(r.top+2,Math.min(r.bottom-2,q("#two").getBoundingClientRect().top+4));const el=document.elementFromPoint(r.left+r.width/2,y);return !!el&&(el===q("#copy")||!!el.closest(".menu"))})()',
          ],
          [
            'The menu still overlaps the second card',
            'q(".menu").getBoundingClientRect().bottom>q("#two").getBoundingClientRect().top+4',
          ],
          [
            'Both cards keep their transform and place',
            'qa(".card").every(c=>getComputedStyle(c).transform!=="none")&&q("#two").getBoundingClientRect().top>q("#one").getBoundingClientRect().bottom',
          ],
        ],
        hint: 'Which element do you need to raise: the menu, or the card that contains it?',
        takeaway: 'When z-index “doesn’t work,” look for the parent that forms a stacking context.',
        docs: mdn + 'Web/CSS/Guides/Positioned_layout/Stacking_context',
      }),
      decision({
        id: 'web-loading',
        title: 'Choose when a script runs',
        minutes: 6,
        why: 'A script in the page head can hold back everything below it. One attribute changes when it downloads and when it runs.',
        steps: [
          'A plain `<script src>` stops the parser while it downloads and runs.',
          '`defer` downloads alongside parsing and runs after the document is parsed, in order. A `type="module"` script behaves this way by default.',
          '`async` also downloads alongside parsing, then runs as soon as it arrives. The order is not guaranteed and it can interrupt parsing.',
        ],
        example:
          '<script src="app.js">             parse stops\n<script defer src="app.js">       runs after parsing, in order\n<script async src="stats.js">     runs whenever it arrives',
        task: '`charts.js` must be ready before `app.js`, and both read elements in the page. How should the head load them?',
        options: [
          [
            'Add async to both so that neither one blocks the page.',
            'Whichever arrives first runs first. app.js may run before charts.js, or before the elements exist.',
          ],
          [
            'Add defer to both and keep charts.js first.',
            'Both download early, run after parsing and keep their order.',
          ],
          [
            'Leave both plain in the head to be sure of the order.',
            'The order is right, but parsing stops for both. The elements they need do not exist yet.',
          ],
        ],
        correct: 1,
        hint: 'You need two promises: the order and a parsed document.',
        takeaway: 'Use defer or modules for app code. Use async for scripts nobody waits for.',
        challenge: 'A marketing tag arrives with “paste this at the top of the head.” What do you do?',
        model:
          'I would load it with async, or after the page becomes interactive, and check with the vendor that it still counts correctly. I would measure the page with and without it on a slower phone. I would also check consent before it runs and write down who owns it and when we will review it.',
        docs: mdn + 'Web/HTML/Reference/Elements/script',
      }),
      decision({
        id: 'web-bundle',
        title: 'Send less JavaScript',
        minutes: 6,
        why: 'The sign-in page downloads the whole product, including a chart editor that most people never open.',
        steps: [
          'JavaScript costs more than its download. The browser must also parse and run it, which hurts most on slow phones.',
          'Read the bundle report. Look for large libraries, duplicates and code that this page does not use.',
          'Split at a natural wait, such as a route or a dialog, with `import()`. Show a loading state and handle a failed download.',
        ],
        example:
          'Sign-in page, compressed\n  app code          60 KB\n  chart editor     310 KB   used on 1 of 14 routes\n  date library      70 KB   one function used',
        task: 'Which change helps most people on the sign-in page?',
        options: [
          [
            'Load the chart editor with import() when its route opens.',
            'It takes 310 of 440 KB off the first visit. Chart users wait once, on the page that needs it.',
          ],
          [
            'Replace the date library with a smaller one before anything else.',
            'That is worth doing and saves up to 70 KB. The editor is more than four times as large.',
          ],
          [
            'Split the app into one file per component so each part loads alone.',
            'Many tiny files add requests and waiting. The page still needs most of its own 60 KB.',
          ],
        ],
        correct: 0,
        hint: 'Sort by size, then ask who needs each part on this page.',
        takeaway: 'Split by route or by action. Start with the largest thing the page does not use.',
        challenge:
          'After a release, an open tab fails to load the chart editor. Why might that happen, and what should people see?',
        model:
          'The tab still runs the old version and asks for a file name that the new deployment removed. I would keep old files available for a while. In the app I would catch the failed import, explain that a new version is ready and offer a reload after saving the person’s work.',
        docs: mdn + 'Web/JavaScript/Reference/Operators/import',
      }),
      decision({
        id: 'web-render',
        title: 'Find the layout loop',
        minutes: 6,
        why: 'Resizing 300 cards takes half a second. The code is short. The slow part is the order in which it reads and writes.',
        steps: [
          'After a style change, the browser may need new layout before it can answer questions such as `offsetHeight`.',
          'Reading a size right after a write forces that layout immediately. In a loop, it happens again for every item. This is called layout thrashing.',
          'Read everything first, then write everything. Moving things with `transform` usually avoids layout altogether.',
        ],
        example:
          "for (const card of cards) {\n  const width = panel.offsetWidth      // read\n  card.style.width = width / 3 + 'px'  // write\n}",
        task: 'Which version does the least layout work?',
        options: [
          [
            'Wrap the body of the loop in requestAnimationFrame for each card.',
            'The callbacks run in the same frame and still alternate between reading and writing.',
          ],
          [
            'Switch to forEach and store card.style in a variable.',
            'It reads a little nicer. Every step still forces layout after the last write.',
          ],
          [
            'Read panel.offsetWidth once before the loop, then only write.',
            'One read, then 300 writes. The browser can handle all the changes in one layout.',
          ],
        ],
        correct: 2,
        hint: 'How many times does the code ask a question after changing something?',
        takeaway: 'Batch the reads, then batch the writes.',
        challenge: 'Could CSS replace this loop?',
        model:
          'Yes. A grid with three equal columns gives the same result, and the browser updates it when the panel changes. I would keep JavaScript for sizes that CSS cannot express, and use a ResizeObserver there instead of a loop on every resize event.',
        docs: 'https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing',
      }),
      decision({
        id: 'web-session',
        title: 'Decide where a session lives',
        minutes: 6,
        why: 'A tutorial keeps the sign-in token in `localStorage`. It works. It also hands the token to any script that runs on the page.',
        steps: [
          'Any script on your page can read `localStorage`, including an injected one or a hacked dependency.',
          'An `HttpOnly` cookie is hidden from JavaScript. `Secure` limits it to HTTPS. `SameSite` limits when other sites can cause it to be sent.',
          'Cookies are sent automatically, so you also need protection against forged requests. No single setting covers everything.',
        ],
        example:
          'Set-Cookie: session=…; HttpOnly; Secure; SameSite=Lax; Path=/\n\nlocalStorage   theme, draft text, recent searches',
        task: 'You are building a web app with its own server. Where should the session go?',
        options: [
          [
            'In localStorage, encrypted with a key that ships in the app.',
            'The key is in the same page as the token. A script that can read one can read the other.',
          ],
          [
            'In an HttpOnly, Secure, SameSite cookie set by the server.',
            'Page scripts cannot read it. The server controls how long it lasts and can end it.',
          ],
          [
            'In a global variable, so nothing is written to the disk.',
            'Page scripts can still reach it, and a refresh signs people out.',
          ],
        ],
        correct: 1,
        hint: 'Imagine an injected script. What could it read and send away?',
        takeaway: 'Keep credentials where page scripts cannot read them.',
        challenge: 'Does an HttpOnly cookie make cross-site scripting harmless?',
        model:
          'No. An injected script cannot read the cookie, but it can still send requests from the page, and the browser attaches the cookie. The setting limits theft. You still need to prevent the injection with safe output and a content security policy, and ask for a fresh sign-in before risky actions.',
        docs: mdn + 'Web/HTTP/Reference/Headers/Set-Cookie',
      }),
      decision({
        id: 'web-cors',
        title: 'Read a CORS error correctly',
        minutes: 6,
        why: 'The console says a request was “blocked by CORS policy.” Someone suggests turning it off in the browser. That fixes one laptop.',
        steps: [
          'An origin is the scheme, host and port together. By default, a page cannot read responses from another origin.',
          'The other server can allow it with `Access-Control-Allow-Origin`. The browser enforces the rule. The server grants the exception.',
          'For some requests, such as those with a JSON body, the browser first asks permission with an `OPTIONS` request. CORS does not protect your API from people who use other tools.',
        ],
        example:
          'Page     https://app.example.com\nRequest  https://api.example.com/orders\nReply    200, no Access-Control-Allow-Origin\nResult   the server answered, the page may not read it',
        task: 'Your team runs both hosts. What is the right fix?',
        options: [
          [
            'Have the API allow the app’s exact origin and test the OPTIONS reply.',
            'The server that owns the data decides who may read it. An exact origin keeps the exception small.',
          ],
          [
            'Set mode to no-cors in fetch so that the error goes away.',
            'The error disappears and so does the data. The page gets an opaque response that it cannot read.',
          ],
          [
            'Send the API key from the browser, so that the server trusts this page.',
            'The browser rule does not look at keys, and now everyone can see yours.',
          ],
        ],
        correct: 0,
        hint: 'Which side can grant permission to read the response?',
        takeaway: 'The browser enforces CORS. The server that owns the data grants access.',
        challenge: 'Why is `Access-Control-Allow-Origin: *` fine for a font and wrong for account data?',
        model:
          'A public font is the same for everyone, so any site may read it. Account data depends on who asks. Browsers refuse the wildcard for requests with credentials. I would keep a list of exact origins on the server, reply with the one that matches and send `Vary: Origin`. I would never copy whatever Origin arrives into the reply without checking it.',
        docs: mdn + 'Web/HTTP/Guides/CORS',
      }),
      decision({
        id: 'web-csrf',
        title: 'Stop a forged request',
        minutes: 6,
        why: 'Someone signed in to your shop visits another site. That site quietly submits a form to your “change email” address. The browser may attach the session cookie.',
        steps: [
          'Cross-site request forgery (CSRF) uses the fact that cookies travel automatically. The attacker never sees the cookie or the reply.',
          'Use a `SameSite` cookie as one layer. Add a secret token that only your own pages know, or check the `Origin` header on the server.',
          'Never change data on a GET request. A link or an image can trigger one.',
        ],
        example:
          '<!-- on another site -->\n<form action="https://shop.example/email" method="post">\n  <input name="email" value="thief@example.net">\n</form>\n<script>document.forms[0].submit()</script>',
        task: 'The session cookie uses `SameSite=Lax`. Which endpoint is still the easiest target?',
        options: [
          [
            'POST /email, because it changes an account and takes form data.',
            'It is worth a token too. Lax normally keeps the cookie off a cross-site POST.',
          ],
          [
            'DELETE /account, because deleting is the most harmful action.',
            'A plain form cannot send DELETE. A script on another site would need permission from your server first.',
          ],
          [
            'GET /unsubscribe?all=true, because opening a link is enough.',
            'Lax still sends the cookie when someone follows a link to your site. A GET should never change data.',
          ],
        ],
        correct: 2,
        hint: 'Lax allows the cookie when someone navigates to your site from somewhere else.',
        takeaway: 'Reads use GET. Writes use another method and prove that they came from your page.',
        challenge: 'Explain the difference between CSRF and XSS in two sentences.',
        model:
          'With CSRF, another site causes a request and borrows the cookie, but it cannot read your page. With XSS, hostile code runs inside your page and can do anything the person can do there, including reading a CSRF token.',
        docs: mdn + 'Web/Security/Attacks/CSRF',
      }),
      page({
        id: 'web-xss',
        title: 'Harden a comment box',
        minutes: 13,
        why: 'Comments come from strangers. Some of them will contain markup and links that are meant to run code in other people’s browsers.',
        steps: [
          'Cross-site scripting (XSS) happens when text is treated as code. Put text into the page with `textContent`, never with `innerHTML`.',
          'A safe element can still hold a dangerous URL. `javascript:` links run code when clicked. Parse the URL and allow only `https:` and `http:`.',
          'A content security policy is a second line of defense. It can block inline scripts if something slips through. Frameworks escape text for you. Do not count on them for URLs or raw HTML. React 19 blocks `javascript:` links, but others may not.',
        ],
        example: `new URL('javascript:alert(1)').protocol  // 'javascript:'
new URL('https://ana.example').protocol  // 'https:'
new URL('ana.example')                   // throws`,
        task: 'Finish show(comment). Add an <li> that holds the text exactly as written. If comment.site is a valid http or https URL, add a link with the text “Website”. Otherwise add no link. Never use innerHTML.',
        starter: `<ul id="list"></ul>
<script>
  const list = document.querySelector('#list')
  function show(comment) {
    list.innerHTML += '<li>' + comment.text +
      ' <a href="' + comment.site + '">Website</a></li>'
  }
  show({ text: 'Nice work', site: 'https://ana.example' })
  show({ text: 'Use <b> for bold', site: '' })
</script>`,
        solution: `<ul id="list"></ul>
<script>
  const list = document.querySelector('#list')
  function safeLink(text) {
    try {
      const url = new URL(text)
      return ['http:', 'https:'].includes(url.protocol) ? url.href : null
    } catch {
      return null
    }
  }
  function show(comment) {
    const item = document.createElement('li')
    item.textContent = comment.text
    const href = safeLink(comment.site)
    if (href) {
      const link = document.createElement('a')
      link.href = href
      link.textContent = 'Website'
      item.append(' ', link)
    }
    list.append(item)
  }
  show({ text: 'Nice work', site: 'https://ana.example' })
  show({ text: 'Use <b> for bold', site: '' })
</script>`,
        tests: [
          [
            'Shows text and a safe link',
            'qa("#list li").length===2&&qa("#list li")[0].textContent.startsWith("Nice work")&&q("#list li a").textContent==="Website"&&q("#list li a").href==="https://ana.example/"',
          ],
          [
            'Markup stays visible as text',
            'qa("#list li")[1].textContent.trim()==="Use <b> for bold"&&!q("#list b")&&!qa("#list li")[1].querySelector("a")',
          ],
          [
            'An image cannot run code',
            '(async()=>{window.hacked=false;show({text:"<img src=x onerror=\'window.hacked=true\'>",site:""});await wait(80);return !window.hacked&&!q("#list img")&&qa("#list li").at(-1).textContent.includes("<img")})()',
          ],
          [
            'Script links and broken addresses are refused',
            '(()=>{const n=qa("#list a").length;for(const site of ["javascript:alert(1)","JavaScript:alert(1)"," java\\nscript:alert(1)","data:text/html,hi","https://","http-notes"])show({text:"x",site});return qa("#list a").length===n})()',
          ],
          [
            'A quote cannot break out of the link',
            '(()=>{show({text:"y",site:"https://a.example/\\" onclick=\\"window.hacked=true"});const a=qa("#list li").at(-1).querySelector("a");return !a||(!a.hasAttribute("onclick")&&a.href.startsWith("https://a.example/"))})()',
          ],
          [
            'A broken URL does not stop the comment',
            '(()=>{const n=qa("#list li").length;show({text:"z",site:"not a url"});return qa("#list li").length===n+1&&!qa("#list li").at(-1).querySelector("a")})()',
          ],
          [
            'Adding a comment keeps the earlier elements',
            '(()=>{const first=q("#list li");show({text:"w",site:""});return q("#list li")===first})()',
          ],
        ],
        hint: 'Create the elements yourself. Read `new URL(text).protocol` inside a `try`, and compare it with a list of allowed values.',
        takeaway: 'Text goes in as text. For URLs, allow what you know instead of blocking what you fear.',
        challenge: 'Product wants bold and links inside comments. How do you support them safely?',
        model:
          'I would store the comment as plain text or Markdown and turn it into a small set of allowed elements. If we must accept HTML, I would use a maintained sanitizer with a short allowlist, on output, and keep it updated. I would keep the content security policy strict and add these attack strings to the test suite.',
        docs: mdn + 'Web/Security/Attacks/XSS',
      }),
    ],
  },
]
