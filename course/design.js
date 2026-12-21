import { decision, round } from './workshop.js'
const code = (lesson) => ({ mode: 'js', ...lesson })
const mdn = 'https://developer.mozilla.org/en-US/docs/'

export default [
  {
    id: 'design',
    since: '3.1.0',
    title: 'Front-end system design rounds',
    summary: 'Design a feed, a chat and an uploader. Explain the data, the failures and the tradeoffs.',
    milestone: 'Run a full front-end system design round out loud.',
    lessons: [
      decision({
        id: 'design-scope',
        title: 'Turn a vague prompt into a scope',
        minutes: 7,
        why: '“Design a photo feed” has no right answer yet. The first five minutes decide whether the rest of the round has a target.',
        steps: [
          'Ask who uses it and which action matters most. Agree on two or three features and say what is out of scope.',
          'Ask for the numbers that would change the design: items per person, media size, how fresh it must be, slow networks and offline use.',
          'Write the agreed scope where both of you can see it. Come back to it when you defend a choice.',
        ],
        example:
          'In     scroll the feed, like, open a photo\nOut    upload, comments, ads\nScale  1,000 posts per person, 60% on phones\nFresh  new posts within a minute is fine\nMust   usable on a slow network and with a keyboard',
        task: 'The interviewer says, “You decide,” to every question. What should you do?',
        options: [
          [
            'Choose assumptions out loud, write them down and design for those.',
            'You keep moving, and the interviewer can correct a number that matters to them.',
          ],
          [
            'Design for the largest scale you can think of, to be safe.',
            'You will spend the round on problems this product may not have.',
          ],
          [
            'Keep asking until you get exact numbers for each requirement.',
            'They have told you that it is your call. Making a reasonable one is part of the test.',
          ],
        ],
        correct: 0,
        hint: 'What would you do at work if nobody knew the number yet?',
        takeaway: 'State an assumption, write it down and name what would change it.',
        challenge: 'Scope “Design a shared shopping list” in 60 seconds.',
        model:
          'Two to six people share one list and use it in a shop with poor reception. The main actions are adding an item and checking it off. Everyone should see changes within a few seconds when online. It has to work offline and merge later. I will leave out recipes, prices and public lists. If lists had thousands of items, I would revisit how we load them.',
      }),
      decision({
        id: 'design-size',
        title: 'Estimate before you choose',
        minutes: 6,
        why: 'A rough number tells you whether a simple design is enough. Interviewers look at how you get there, not at the decimals.',
        steps: [
          'Start from people: daily users × actions each × requests per action.',
          'A day has 86,400 seconds. Round it to 100,000 for quick math. Then multiply the average by a peak factor, such as 5, and say that it is a guess.',
          'Do the same for size: items on a screen × bytes each. Compare it with what a phone can load in a second or two.',
        ],
        example:
          '1,000,000 people × 10 opens × 2 requests\n= 20,000,000 requests a day\n÷ 100,000 seconds ≈ 200 a second\n× 5 at peak ≈ 1,000 a second',
        task: 'Each request returns 20 posts with 300 KB photos. What does the estimate tell you to work on first?',
        options: [
          [
            'Splitting the API into more services to survive 1,000 requests a second.',
            'That rate alone does not demand it. Measure one well-built service before you split it.',
          ],
          [
            'Photo size and loading, since one page could pull about 6 MB.',
            '20 × 300 KB is 6 MB for one page of posts. Smaller images and loading only what is near the screen help every visitor.',
          ],
          [
            'Compressing the JSON, because it is sent 20 million times a day.',
            'Worth switching on. Text for 20 posts is tiny next to 6 MB of photos.',
          ],
        ],
        correct: 1,
        hint: 'Multiply the photos on one page. Compare that with everything else.',
        takeaway: 'Estimate to find the largest cost. Then design for that.',
        challenge: 'Estimate the storage for one year of text messages in a chat app. Say each assumption.',
        model:
          'Say 1 million daily users send 20 messages each. That is 20 million a day. With text, IDs and timestamps, I will assume 500 bytes each, so 10 GB a day and about 3.7 TB a year before copies and indexes. That fits ordinary databases. Photos would be far larger, so I would store those separately.',
      }),
      decision({
        id: 'design-data',
        title: 'Shape the data for the screen',
        minutes: 7,
        why: 'The same author appears on 12 posts. After they change their photo, three posts show the new one and nine show the old one.',
        steps: [
          'Keep one copy of each thing, stored by ID. Posts point to an author ID. This is called normalized state.',
          'Keep the feed as a list of post IDs. Different screens can hold different lists that point to the same posts.',
          'Load pages with a cursor, a marker for “after this post.” Page numbers shift when new posts arrive.',
        ],
        example:
          "authors  { a7: { name: 'Ana', photo } }\nposts    { p1: { author: 'a7', likes: 3 } }\nfeed     { ids: ['p1', 'p4'], next: 'cursor…' }",
        task: 'Someone likes p1 in the feed, then opens its detail page. How do both stay in step?',
        options: [
          [
            'Load both screens again from the server after each like.',
            'It gets there in the end. Each like costs two extra requests and the count flickers.',
          ],
          [
            'Copy the post into the detail page and pass changes back up.',
            'Two copies need code to agree with each other. A third screen makes it worse.',
          ],
          [
            'Update posts.p1 once. Both screens read the post by its ID.',
            'There is one copy, so there is nothing to synchronize.',
          ],
        ],
        correct: 2,
        hint: 'How many places hold the number of likes?',
        takeaway: 'Store each thing once, by ID. Let lists point to it.',
        challenge: 'When would you not normalize?',
        model:
          'For a small screen that loads once and never edits, the nested response is simpler. I would also start with a data-fetching library that caches each query, and only normalize when the same item appears in several places and changes. The cost of normalizing is extra code to join things back together.',
        docs: 'https://react.dev/learn/choosing-the-state-structure',
      }),
      decision({
        id: 'design-feed',
        title: 'Keep a long feed fast',
        minutes: 7,
        why: 'After ten minutes of scrolling, the page holds 2,000 posts. Memory climbs, taps lag and Back returns to the top.',
        steps: [
          'Keep only the posts near the screen in the page. This is called windowing or virtualization. Empty space above and below keeps the scroll bar honest.',
          'Reserve the height of each photo from its known width and height, so nothing jumps when it loads.',
          'Save the position and the loaded pages, so Back returns to the same post. Give keyboard and screen reader users a “Load more” button or a way past the feed.',
        ],
        example:
          'Loaded    2,000 posts (data only)\nIn page   about 30 posts near the screen\nAbove     spacer 780,000 px\nBelow     spacer 205,000 px',
        task: 'Windowing makes scrolling smooth, but the browser’s Find on page misses most posts. What do you do?',
        options: [
          [
            'Offer a search over all loaded posts and say why in the design.',
            'You name the cost and cover the need. Find on page can only see what is in the page.',
          ],
          [
            'Remove windowing, since built-in browser features always come first.',
            'Then the lag returns for everyone. A tradeoff needs a reason and not a rule.',
          ],
          [
            'Say nothing unless they ask, because few people search a feed.',
            'Interviewers often probe this. Naming the cost first shows that you have used the technique.',
          ],
        ],
        correct: 0,
        hint: 'What did you take away, and who needs it?',
        takeaway: 'Every technique takes something away. Say what, then cover the need.',
        challenge: 'What would you try before windowing?',
        model:
          'I would measure first. If layout and paint are the cost, `content-visibility: auto` with a reserved size lets the browser skip work for posts off screen and keeps them findable. I would check that each post is cheap to render, and cap how many pages stay in memory. Windowing comes next if the page is still slow.',
        docs: mdn + 'Web/CSS/Reference/Properties/content-visibility',
      }),
      decision({
        id: 'design-live',
        title: 'Pick a way to get live updates',
        minutes: 7,
        why: '“Make it real-time” can mean three seconds or 50 milliseconds. The simplest option that meets the need is the easiest to run.',
        steps: [
          'Polling asks again every few seconds. It is simple, works everywhere and wastes requests when nothing changes.',
          'Server-sent events keep one HTTP response open for messages from server to browser. The browser reconnects by itself. Without HTTP/2, it allows only six of these per site, across all tabs.',
          'A WebSocket sends both ways with little delay. You must handle reconnecting, missed messages and scaling the open connections.',
        ],
        example:
          'Order status, changes every few minutes    polling\nLive sports score, one direction           server-sent events\nShared cursor in a document, both ways     WebSocket',
        task: 'A dashboard shows build progress. The server sends an update about once a second for a few minutes. People only watch. What fits best?',
        options: [
          [
            'A WebSocket, because it is the fastest and covers later needs.',
            'It would work. You would take on two-way connection handling that nobody needs today.',
          ],
          [
            'Server-sent events, with a normal request for the current state.',
            'Updates flow one way over plain HTTP. Open the stream, then load the state and skip events that are older than it.',
          ],
          [
            'Polling every 100 milliseconds, so that nobody ever misses an update.',
            'That is ten requests per update, multiplied by every open dashboard.',
          ],
        ],
        correct: 1,
        hint: 'Which direction do messages travel, and how often?',
        takeaway: 'Match direction and speed first. Then plan for the reconnect.',
        challenge: 'A laptop wakes up after an hour. How does your design catch up?',
        model:
          'The connection is gone, so the client reconnects and sends the ID of the last event it saw. The server sends what was missed, or says that the gap is too old. Then the client loads the full state again. The screen shows “Reconnecting” until it is current, so nobody trusts an old number.',
        docs: mdn + 'Web/API/Server-sent_events/Using_server-sent_events',
      }),
      code({
        id: 'design-chat',
        title: 'Merge chat messages',
        minutes: 13,
        why: 'You send a message and see it right away. Then the server’s copy arrives, sometimes twice and sometimes out of order. The chat must show it once, in the right place.',
        steps: [
          'Create a `clientId` before sending. The server returns it with the message, so you can match its copy to yours.',
          'Order confirmed messages by the server’s `seq`. Clocks on two phones do not agree.',
          'Keep messages that are not confirmed yet at the end, in the order they were sent.',
        ],
        example: `sent locally        { clientId: 'c2', text: 'Hi' }
from the server     { clientId: 'c2', text: 'Hi', seq: 8 }
same clientId  →  one message, now confirmed`,
        task: 'Write receive(list, message). Return a new list. A message with a known clientId replaces the old one, but a confirmed message never loses its seq. Sort confirmed messages by seq. Put unconfirmed ones (no seq) after them, in their current order.',
        starter: `function receive(list, message) {
  return [...list, message]
}
let chat = []
chat = receive(chat, { clientId: 'c1', text: 'Hi' })
chat = receive(chat, { clientId: 'x9', text: 'Hello', seq: 7 })
chat = receive(chat, { clientId: 'c1', text: 'Hi', seq: 8 })
const result = chat`,
        solution: `function receive(list, message) {
  const known = list.find(m => m.clientId === message.clientId)
  if (known?.seq !== undefined && message.seq === undefined) return [...list]
  const next = known
    ? list.map(m => m === known ? message : m)
    : [...list, message]
  const confirmed = next.filter(m => m.seq !== undefined).sort((a, b) => a.seq - b.seq)
  const waiting = next.filter(m => m.seq === undefined)
  return [...confirmed, ...waiting]
}
let chat = []
chat = receive(chat, { clientId: 'c1', text: 'Hi' })
chat = receive(chat, { clientId: 'x9', text: 'Hello', seq: 7 })
chat = receive(chat, { clientId: 'c1', text: 'Hi', seq: 8 })
const result = chat`,
        tests: [
          [
            'The server’s copy replaces yours',
            'result.length===2&&result.map(m=>m.clientId).join()==="x9,c1"&&result[1].seq===8',
          ],
          [
            'A message that arrives twice shows once',
            '(()=>{const m={clientId:"a",text:"A",seq:1};return receive(receive([],m),{...m}).length===1})()',
          ],
          [
            'Late messages go in their place, by number',
            '(()=>{let l=[];for(const seq of [10,9,2])l=receive(l,{clientId:"m"+seq,text:"",seq});return l.map(m=>m.seq).join()==="2,9,10"})()',
          ],
          [
            'Waiting messages stay last, in the order sent',
            '(()=>{let l=[];l=receive(l,{clientId:"a",text:""});l=receive(l,{clientId:"b",text:""});l=receive(l,{clientId:"z",text:"",seq:1});return l.map(m=>m.clientId).join()==="z,a,b"})()',
          ],
          [
            'A seq of 0 counts as confirmed',
            '(()=>{let l=receive([],{clientId:"w",text:""});l=receive(l,{clientId:"f",text:"",seq:0});return l[0].clientId==="f"})()',
          ],
          [
            'A late local copy cannot undo a confirmation',
            '(()=>{let l=receive([],{clientId:"a",text:"A",seq:3});l=receive(l,{clientId:"a",text:"A"});return l.length===1&&l[0].seq===3})()',
          ],
          [
            'The new copy replaces the old one, in place',
            '(()=>{const o=Object.freeze({clientId:"a",text:"hi"});const l=receive(receive([o],{clientId:"b",text:"b"}),{clientId:"a",text:"Hi!"});return l.map(m=>m.text).join()==="Hi!,b"&&o.text==="hi"})()',
          ],
          [
            'The old list is unchanged',
            '(()=>{const l=Object.freeze([Object.freeze({clientId:"a",text:"",seq:2})]);const n=receive(l,{clientId:"b",text:"",seq:1});return l.length===1&&n.length===2&&n!==l})()',
          ],
        ],
        hint: 'First replace or add. Then split the list into confirmed and waiting, sort only the confirmed part and join them.',
        takeaway: 'An ID you create before sending turns “is this a repeat?” into a simple lookup.',
        challenge: 'The send fails. What does the person see, and what happens on retry?',
        model:
          'The message stays in the list, marked “Not sent” with a Retry button. A retry uses the same clientId. If the first attempt did reach the server, the server recognizes the ID and returns the same message, so nobody gets it twice. The draft is never lost, even after a reload.',
      }),
      decision({
        id: 'design-upload',
        title: 'Design a large upload',
        minutes: 7,
        why: 'A designer uploads a 2 GB video from a hotel. At 95% the connection drops. Starting over is not acceptable.',
        steps: [
          'Split the file into parts. Send a few at a time and retry only the parts that fail.',
          'Ask your server for short-lived upload addresses, then send the parts straight to storage. The large file does not pass through your app server.',
          'Remember which parts are done, so a new tab can continue once the person picks the same file again. Check the size and type on the server after the upload. A file name proves nothing.',
        ],
        example:
          '1  POST /uploads            → id, addresses for the parts\n2  PUT part 1…40            → straight to storage, 3 at a time\n3  POST /uploads/id/finish  → server checks and joins them\n4  Processing               → status until the video is ready',
        task: 'All parts are uploaded and the server is still converting the video. What should the screen say?',
        options: [
          [
            '“100% complete,” since the upload itself has finished.',
            'The person will share a link that does not work yet.',
          ],
          [
            '“Uploading… 99%” until the server has converted the whole video.',
            'They will keep the laptop open for no reason. The upload is over.',
          ],
          [
            '“Uploaded. Preparing your video. You can close this page.”',
            'It says which part is finished, what is still running and what the person is free to do.',
          ],
        ],
        correct: 2,
        hint: 'What does the person need to decide right now?',
        takeaway: 'Name the state people are in and what they can safely do next.',
        challenge: 'List the states this uploader needs.',
        model:
          'Nothing chosen, checking the file, uploading with progress, paused because the connection dropped, a failed part with retry, processing, ready, and rejected with a reason. Canceling is possible until processing starts. Each state has one main action, and progress is announced at sensible steps and not on every percent.',
        docs: mdn + 'Web/API/Blob/slice',
      }),
      decision({
        id: 'design-offline',
        title: 'Work through a lost connection',
        minutes: 7,
        why: 'An inspector fills in a form in a basement. The app should keep working, then send the report once there is a signal.',
        steps: [
          'Save each change on the device first. IndexedDB holds structured data and files. `localStorage` is small and blocks the page while it writes.',
          'Put each change in an outbox with its own ID. Send the outbox in order when the connection returns.',
          'A service worker can serve the app itself without a network. The online status is only a hint. The real test is whether a request works.',
        ],
        example:
          'Outbox\n  k81  create report 14      sent\n  k82  add photo to 14       sending\n  k83  mark 14 complete      waiting',
        task: 'k82 reached the server, but the reply was lost. The app sends k82 again. How do you avoid a second photo?',
        options: [
          [
            'Wait a full minute before each retry, so that the server can catch up.',
            'The server has already finished. Waiting does not tell it that this is a repeat.',
          ],
          [
            'Have the server remember k82 and return the first result again.',
            'The ID makes the request safe to repeat. This is an idempotency key.',
          ],
          [
            'Ask the inspector whether the photo went through last time.',
            'They cannot know, and the app has all it needs to work it out.',
          ],
        ],
        correct: 1,
        hint: 'What could the request carry so that the server recognizes it?',
        takeaway: 'Save locally, queue with an ID and make every send safe to repeat.',
        challenge: 'Two inspectors edit the same report offline. What happens when both reconnect?',
        model:
          'Each edit carries the version it started from. The first one is saved. The second one no longer matches, so the server returns a conflict and the newer version. Fields that only one person changed can merge on their own. For the rest, we show both values and let the inspector choose. We never drop a change silently.',
        docs: mdn + 'Web/API/IndexedDB_API',
      }),
      decision({
        id: 'design-backend',
        title: 'Follow a save behind the API',
        minutes: 8,
        why: 'Front-end candidates often draw a box that says “backend.” You do not need to design the database. You do need to know what it does to your screen.',
        steps: [
          'A transaction makes several database changes succeed or fail together. An order and its payment record belong in one.',
          'Slow work, such as sending email, goes to a queue. The reply returns before that work is done, and the job may run more than once.',
          'Copies of a database, called replicas, share the reading. They can be a moment behind. A read right after a write may show the old value.',
        ],
        example:
          'PATCH /profile  → main database       saved, new name returned\nGET /profile    → replica, 2 s behind  old name',
        task: 'People change their name, land on the profile page and see the old one. A refresh fixes it. What is the best first step?',
        options: [
          [
            'Show the saved profile from the PATCH reply, then load again later.',
            'You already have the right answer in your hand. If a later load brings an older version, keep the saved one.',
          ],
          [
            'Reload the page automatically until the new name appears.',
            'It hides the cause, adds requests and could loop if the save had failed.',
          ],
          [
            'Tell the backend team to remove the replicas from the design.',
            'They exist to carry the reading load. This screen needs its own answer.',
          ],
        ],
        correct: 0,
        hint: 'Which reply already holds the new name?',
        takeaway: 'Know which reads can be late. Use the reply you already have.',
        challenge: 'Which questions would you ask a backend engineer about a new endpoint?',
        model:
          'Can I safely send the same request twice? What does each error status mean for the person? How is the list ordered and paged? How old can the data be? What is the largest response? Is there a rate limit, and how will I know that I hit it? Who may call it, and where is that checked?',
      }),
      round({
        id: 'design-round',
        title: 'Mock round: design a photo feed',
        why: 'A system design round is a conversation that you lead. Practice speaking, drawing and defending a choice against the clock.',
        steps: [
          'Set the timer and answer each question out loud. Sketch on paper if it helps.',
          'Then open the scoring list and mark only what you actually said.',
          'You pass with at least half of the points in every answer. Use the sample to find one idea to add next time.',
        ],
        example:
          'Scope → screens and state → data and API → speed → failure and access → tradeoffs\n\nSay the plan first: “I’ll spend about five minutes on scope, then draw.”',
        task: 'Answer as if an interviewer asked: “Design a photo feed like the ones on social apps.”',
        prompts: [
          {
            ask: 'What do you want to know before you start, and what will you leave out?',
            minutes: 5,
            points: [
              'Named the main user and the one action that matters most',
              'Asked for numbers that change the design, such as posts per person or photo size',
              'Asked how fresh the feed must be and about slow networks or offline use',
              'Said clearly what is out of scope',
            ],
            model:
              'How many posts does a person see in a visit, how large are the photos and how fresh must they be? If that is up to me: people open the app on a phone to see what friends posted. The key action is scrolling, then liking. I will assume 1,000 available posts, 20 per page, 60% on phones and that a one-minute delay for new posts is fine. It must stay usable on a slow connection and with a keyboard. I will leave out uploading, comments and ads.',
          },
          {
            ask: 'Draw the main components and say where each piece of state lives.',
            minutes: 7,
            points: [
              'Split the screen into a feed, a post and a photo, with a job for each',
              'Kept server data apart from screen state such as an open menu',
              'Stored posts and authors once, by ID',
              'Put shareable state, such as the open photo, in the URL',
            ],
            model:
              'Feed loads pages and decides which posts are in the page. Post shows the author, photo and actions. Photo reserves its space and loads the right size. Posts and authors sit in a cache by ID. The feed is a list of IDs plus a cursor. An open photo is part of the URL, so it can be shared and Back closes it. A menu’s open state stays inside the post.',
          },
          {
            ask: 'Describe the API for loading the feed and for liking a post.',
            minutes: 6,
            points: [
              'Used a cursor and explained why page numbers drift',
              'Included photo width, height and several sizes in the response',
              'Made a like safe to repeat',
              'Said what the client does with an error or an expired session',
            ],
            model:
              'GET /feed?after=cursor returns 20 posts, their authors and the next cursor. I use a cursor because page numbers shift when new posts arrive. Each photo has a width, a height, alternative text and addresses for a few sizes. PUT /posts/p1/like sets the like and DELETE removes it, so a repeat does no harm. A 401 leads to sign-in and back to the same place. Other failures keep the posts on screen and offer a retry.',
          },
          {
            ask: 'The feed is slow on a mid-range phone. What do you do?',
            minutes: 6,
            points: [
              'Measured first and named a metric, such as LCP or INP',
              'Sent smaller photos in a modern format and loaded only those near the screen',
              'Limited the number of posts in the page',
              'Kept the layout from jumping',
            ],
            model:
              'I would look at field data for LCP and INP on that kind of phone, then record a trace. For the first screen, I would put the first posts in the HTML, load the first photo with high priority and choose its size with srcset, in AVIF or WebP. Photos farther down load lazily. If scrolling is slow, I would keep about 30 posts in the page. Every photo has reserved space, so nothing jumps.',
          },
          {
            ask: 'What can go wrong, and how does everyone still get through?',
            minutes: 5,
            points: [
              'Covered a failed page load without losing the posts already shown',
              'Covered a like that fails after it appeared to work',
              'Gave keyboard and screen reader users a way through the feed',
              'Named one tradeoff and what would make you change it',
            ],
            model:
              'If the next page fails, the posts stay and a retry appears below them. A like shows at once and goes back with a message if the save fails. Each post is an article with a heading, photos have alternative text, and a Load more button works without scrolling. I chose polling for new posts. If people expect them within seconds, I would move to server-sent events.',
          },
        ],
        hint: 'Stuck? Say the next heading out loud: scope, state, API, speed, failure. Then ask what the person on the phone needs.',
        takeaway: 'Lead the conversation. Scope, structure, data, speed, failure, tradeoff.',
      }),
    ],
  },
]
