# EnochEvilClone

A free, open-source, local-first desktop notch assistant inspired by [Enoch](https://enoch.monster13liar.xyz/) by [@monster13liar](https://x.com/monster13liar). This is an independent project, not affiliated with or endorsed by Enoch or its creator. No Enoch source code, proprietary artwork, account data or desktop binaries are included.

[Desktop render](docs/screens/desktop.jpg) · [Narrow browser render](docs/screens/narrow.jpg) · [Windows build instructions](docs/RELEASE.md)

## Run and test

Install Node.js 24, then run `npm ci` and `npm start`. This opens the Electron notch. Escape collapses it. On macOS, the menu bar opens the notch, Command–Comma opens Settings, and Command–Q quits. On Windows and Linux, Ctrl+Shift+Q quits. See the [public release gates](docs/PUBLIC-LAUNCH.md) and [Windows packaging notes](docs/RELEASE.md) before distributing a build. The interface can also be tested from a local development server with the existing split HTML, style and script files.

Try these typed requests in **Ask**:

| Say | What happens |
| --- | --- |
| `Add task Submit slides tomorrow at 09:30` | Adds a task with a local due time. |
| `What should I work on next?` | Finds the earliest overdue or dated task, then undated work. Brief shows the same next dated task. |
| `Complete slides` | Completes a unique match; asks which one when several match. |
| `How am I doing?` | Shows how many actions remain for each unmet daily target. |
| `Remind me in ten seconds to stretch` | Shows a local alert with **Snooze 5 min** and **Dismiss**. If the notch is closed, it opens. |
| `Start focus for 10 minutes` | Starts the Controls countdown. Say `stop focus` to cancel. |
| `Open Spotify` | Opens the official player only after on-screen approval. |

The sample tasks are removable in Settings without touching your own tasks. Tasks, goal counts, settings, reminders and the focus deadline stay in local storage. Daily counts reset at local midnight. An expired reminder is picked up once when the app is next open; it does not notify while the process is quit. Unread alerts stay queued across restarts; dismissing one clears only that alert. The compact notch shows an active focus countdown and unread reminder count together. Enable **Keep reminders compact** in Settings to badge incoming reminders without reopening the notch. Focus completion can still reopen it.

### What is and isn’t verified

- The public interactive reference and the desktop-width build both measure 500 px wide. At desktop width, the speech bubble, task inset and first progress track were compared at the same scale. Original character artwork, extra navigation and content differences are deliberate. This is not a pixel-diff pass for the installed app.
- The browser uses on-device speech recognition only when the platform explicitly supports it, never a silent cloud fallback. The desktop shell denies microphone and other browser permissions; native wake-word, OS audio and playback, real hardware-notch fitting, and vendor integrations are not implemented. No AI provider or account required for the local planner.
- `npm test`: state, due-time parsing, prioritization, commands, and recurrence. `python verify.py` and `python gauntlet_qa.py`: real user workflows across desktop and narrow Chromium, including reload, remount, keyboard, approval and timing. Requires Playwright/Pillow and Chromium. A Windows ZIP build does not prove interactive behaviour on Windows. See release checklist for the separate install/smoke gate.

### Reference provenance

- [Enoch public demo](https://enoch.monster13liar.xyz/): “Click through a day”, Control Center, and the simulated desktop notch. The 660 px film layout is separate from the 500 px interactive demo.
- [REA](https://github.com/morluto/rea) v7.0.0: its `analyze-javascript-application` command ran on public `center.js` and `gs.js` to ground observations about the browser demo. These scripts are not included or executed by this app. Nothing about native behaviour was inferred from the web demo alone.

## License

The original source and artwork in this repo are available under the [MIT License](LICENSE). No payment, subscription or account is required to build or use the local features. Electron and other third-party dependencies retain their own licenses.

## Website preview

Open [website/site/index.html](website/site/index.html) locally after cloning. It is the separate light, interactive web preview. It is not part of the Windows package or a deployed website. See [website/README.md](website/README.md) for the design notes and tests.

## Public launch candidate

See [release gates](docs/PUBLIC-LAUNCH.md), [contributing](CONTRIBUTING.md) and [security reporting](SECURITY.md). There is no signed public Mac installer yet.
