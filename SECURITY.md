# Security

**Report a problem in private:** use [Report a vulnerability](https://github.com/Whitworthw/local-waypoint/security/advisories/new) on GitHub. Please don't open a public issue for it. Only the latest version gets fixes.

What matters most here:

- code from a lesson, a problem, the playground or a loaded backup that reaches saved work or the network
- another website that reaches the optional local server or its API key
- anything that sends a learner's work somewhere without their action

How it's built: the offline file has a content policy that blocks every request. Learner code runs in a worker or a sandboxed frame with its own origin. The optional server listens on `127.0.0.1` only, checks the host, the origin and a value that is new for each start, and keeps the OpenAI key out of the browser.

Known limits: some browsers share storage between all HTML files opened from a disk, so another local file could read saved work. A key saved with `--save` is plain text in the home folder, readable by that user only. The browser console and extensions can read what the page can.
