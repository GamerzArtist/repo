# Enoch: public experience and our implementation

Reference: [Enoch by @monster13liar](https://enoch.monster13liar.xyz/). Independent original implementation; no original copy, artwork, code, downloads, or payment flows were imported.

| Visible reference flow | Our implementation / boundary |
| --- | --- |
| Desktop hero and expanding notch, feature story, interactive day | Own light landing; live timer, reminder, and sample day inside the same notch. |
| Morning brief, goals and reminders | Local brief, tasks, counters and reminder actions. Compact deadline cue stays closed, shows only the due time, and routes to the brief in one action. |
| Companion picker, naming and live rotation | Desktop character/name picker. Reference's 20 characters and 3D viewer are not included. |
| Agent, GitHub and app handoffs | Not implemented. No claims of real integrations. |
| Voice, local integrations and control-center walkthroughs | Existing restricted local actions only. No wake-word listener, shell execution, generic computer control or API bridge added. |
| Platform comparison, privacy, onboarding, install, pricing and FAQ | Public demo has macOS/iOS visual comparison (not a native iOS build), source and Windows build instructions. No checkout, activation or account. |

## Deadline behavior

Tasks with a date due within 30 minutes (including overdue) are eligible; sample, completed and undated tasks are excluded. The earliest deadline is shown only when focus and unread reminders have priority. The cue remains silent, does not expand the notch, shows no task title in compact form, and can be turned off in Settings. No external service is involved. The website's sample clock is simulated and does not read or write desktop data.
