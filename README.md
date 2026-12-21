# Local Waypoint

Practice front-end engineering, UX and team decisions in your browser. Build a React app, take a mock interview or run a sprint in a fictional checkout team.

**[Download Local Waypoint for Mac, Windows or Linux](https://github.com/Whitworthw/local-waypoint/releases/latest/download/local-waypoint.zip)** · [Release notes and checksum](https://github.com/Whitworthw/local-waypoint/releases/latest)

1. **Download** the ZIP above. The green **Code** button on GitHub is for the source files.
2. **Extract** the whole ZIP to a folder you plan to keep.
3. **Double-click `Local Waypoint.html`** and choose **Start learning** or **Choose a role**.

That’s it. The course works offline. You can skip Node.js, Git, accounts and API keys. Use a current desktop browser with JavaScript and local storage enabled.

![Local Waypoint learning path with lesson times, milestones and progress](docs/learning-path.png)

## Where to start

| If you have… | Try… |
| --- | --- |
| 5 minutes | Search for a single lesson, use **Hint** and check your answer. |
| 10 minutes | **Practice → 10-minute cram** uses missed questions and topics from practice chats. |
| 30 minutes | **Practice → 30-minute refresher** alternates predictions and code. |
| 40 minutes | **Practice → Mock interview** offers a search box, navigation tree or card list. |
| A project in mind | Choose **React project board**, build it step by step and download your project. Running the exported React project separately requires Node.js. |

The full course has 17 modules, 131 lessons and 430 extra drills. Pick a role to change the order and scope. A lesson you pass counts everywhere it appears.

| Role path | What you’ll practice |
| --- | --- |
| Front-end & UX | JavaScript, HTML, CSS Grid, DOM events, React, test failures and deployment |
| Design systems | Tokens, accessible components, migration, platform decisions and adoption |
| Creative technology | Prototyping, motion, keyboard behavior, usability studies and handoff |
| Web & marketing | Headless CMS design, localization, performance, analytics and experiments |
| AI & customer delivery | Discovery, API integration, webhooks, AI evaluation and pilot rollout |
| Engineering management | Capacity, feedback, product tradeoffs, incident response and leadership interviews |

## Work through a sprint

Search for **Jira**. Write acceptance criteria, plan with eight points, find issues with JQL, unblock a teammate and decide which tickets are Done. The board simulates a team workflow. It never connects to a real Jira account or changes real tickets.

![Sprint exercise with team capacity and individual ticket controls](docs/sprint.png)

## Keep your progress

- Progress, XP, notes, code and chats live in this browser. Keep the extracted folder in place. Private windows, clearing site data or moving the file can make progress unavailable.
- Before you update or move, save the course via **Progress → Save backup**. Save the drills and mock interviews via **Practice → Practice report → Move progress → Save progress**. Load the two files from the corresponding screens in the new copy.
- The offline file and the optional local server use separate browser storage. You can transfer progress between them with those same backups.
- A study report is for reviewing your work. Use the backup buttons for restoring progress. Review reports before sharing them. They can contain answers, code, notes and conversations.
- Use sample data. Only import your own trusted backups. Practice code can run when you open a lesson.

## Optional AI tutor

Built-in hints, live checks, examples and the practice lab’s built-in help work without AI. To chat with an AI tutor, bring your own [OpenAI API key](https://platform.openai.com/api-keys). API use can incur charges on your account.

1. Install [Node.js](https://nodejs.org/en/download) 22.13 or later. Open a terminal inside the extracted **Local Waypoint** folder, next to `start.cjs`.
2. Run this command and paste your key **only at the hidden terminal prompt**. Press Enter.

   ```sh
   node start.cjs --setup
   ```
3. Open **[http://127.0.0.1:4173](http://127.0.0.1:4173)** or the address printed in the terminal. Keep the terminal open and select **Ask tutor**. In the practice lab, choose the AI option from the tutor menu.

**Ctrl+C** stops the session. The setup prompt keeps the key in server memory for this run. It does not save it in browser storage, backups or the project. When you send an AI question, the local server sends the question, relevant lesson or draft, feedback and up to three recent exchanges to [OpenAI’s GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna). Check AI suggestions before using them.

<details>
<summary>Save a key for this computer or use a password manager</summary>

| Command | Behavior |
| --- | --- |
| `node start.cjs --setup` | Use a hidden prompt for this session only. |
| `node start.cjs --save` | Save a **plain text** key in `.local-waypoint/openai.key` under your home directory. Use only on a private computer. |
| `node start.cjs` | Start with a saved key if one exists. Otherwise run with AI off. |
| `node start.cjs --env` | Use `OPENAI_API_KEY` supplied by your environment or password manager. |
| `node start.cjs --offline` | Start with AI off, ignoring any saved key. |
| `node start.cjs --forget` | Remove the saved key. Stop running sessions too. |

Never put keys in a command, lesson, chat, screenshot or Git commit. If a key is exposed, revoke it in the provider dashboard. See [OpenAI’s key safety guidance](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety).

</details>

## Run from source

With Node.js and Git installed, run the following in a terminal.

```sh
git clone https://github.com/Whitworthw/local-waypoint.git
cd local-waypoint
npm ci
npm start
```

Open the printed local address. For the hidden key prompt, use `npm run setup` instead of `npm start`. See the [development guide](docs/development.md) for tests, the release build and how to add a lesson.

## Troubleshooting

- **No HTML file?** Use the [ready-to-open ZIP](https://github.com/Whitworthw/local-waypoint/releases/latest/download/local-waypoint.zip). GitHub’s source archive requires the developer setup.
- **Browser blocks local files or storage?** Extract everything, then use `node start.cjs --offline` in the folder. The local server listens only on your computer.
- **AI is off?** After setup, open the address the terminal prints. The double-click file always runs without AI.
- **Port in use?** Stop the previous session first or set `WAYPOINT_PORT` to an available port. A new port has separate browser storage.

## Use and credits

You’re welcome to download, run and adapt the project locally for your own learning. The exercises use fictional scenarios and original practice prompts. Product names describe tools you can study. The included libraries, icons and fonts retain their own licenses in **Third-party notices.txt** inside the ZIP.
