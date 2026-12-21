# Update Local Waypoint

Updates are manual. The app never checks for a new version, downloads one or sends your progress anywhere. You decide when to update, and the old copy keeps working.

## Which version do I have?

- In the app: **Settings → Updates and what's new**. The version is also next to the name at the top.
- In a terminal, inside the folder: `node start.cjs --version`

The newest version is on the [releases page](https://github.com/Whitworthw/local-waypoint/releases/latest).

## Update the double-click copy

1. **Back up.** In your current copy, choose **Progress → Save backup**.
2. **Keep the old folder.** Rename it, for example to `Local Waypoint 3.1.0`.
3. **Extract the new ZIP** to a folder you plan to keep.
4. **Open the new `Local Waypoint.html`** in the same browser.
5. **Check your lessons and XP.** If they are at zero, choose **Progress → Load backup** and pick the file from step 1.

Delete the old folder once the new version works for you.

Coming from 3.0.0? That version saves the practice lab in a second file: **Practice → Practice report → Move progress → Save progress**. Save both. Load the first under **Progress** and the second in the same place in the lab. From 3.1.0 on, one file holds everything.

## Update the local server copy

1. Save a backup, then press **Ctrl+C** in the terminal.
2. Extract the new ZIP next to the old folder.
3. Run `node start.cjs` in the new folder. Use the same options and port as before.

Your progress belongs to the address, such as `http://127.0.0.1:4173`. It appears again as long as the browser and the port are the same. A key saved with `--save` is in your home folder and keeps working.

## Update a Git checkout

```sh
git pull
npm ci
npm start
```

`git status` should be clean before you pull. If you changed lessons, commit them on your own branch first.

## Go back

**Use the old copy.** Open the old folder again. In a checkout, use `git checkout v3.0.0`, then `npm ci`. Lessons you passed in the newer version stay saved, even if the older one can't show them.

**Restore the old progress.** The first time a new version opens, it keeps one copy of the work you had. Choose **Settings → Updates and what's new → Restore this copy** to put it back. This replaces what you did since the update, so save a backup first.

The copy is made only if it fits (about 900,000 characters). The update screen says if it didn't. Your backup file has no such limit.

## What works across versions

| Backup from        | Opened in 3.0.0                           | Opened in 3.1.0     |
| ------------------ | ----------------------------------------- | ------------------- |
| 3.0.0, course file | Yes                                       | Yes                 |
| 3.0.0, lab file    | Yes, in the lab                           | Yes, in the lab     |
| 3.1.0, one file    | Course part only. New lessons are ignored | Yes, course and lab |

Loading a backup merges it with what is there. For each lesson, the newer work wins and attempts are combined.

If you go back to 3.0.0 and need the lab too, save it first in the newer version under **Practice → Practice report → Move progress**.

## Where your progress is

It is in the browser, not in the folder. Clearing site data, a private window or another browser starts from zero.

| Browser                           | Double-click file after an update      | Tested                      |
| --------------------------------- | -------------------------------------- | --------------------------- |
| Chrome 159 on macOS               | Progress appears in the new folder too | Yes                         |
| Safari's engine (WebKit) on macOS | Progress appears in the new folder too | Yes, outside the Safari app |
| Firefox, Edge, Windows and Linux  | Expect to load your backup             | No                          |

Browsers don't promise how they store data for local files. That is why step 1 is always a backup.

## Check the download (optional)

Each release lists a SHA-256 checksum. Compare it with your file:

```sh
shasum -a 256 local-waypoint.zip
```

On Windows, use `Get-FileHash local-waypoint.zip` in PowerShell.
