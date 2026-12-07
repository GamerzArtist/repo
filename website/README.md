# EnochEvilClone public website standard
**Version 0.8 • live state direction • Design and implementation proposal • 7 December 2026**

Open `site/index.html` for the working preview. No build step, packages, service account, or network request is needed for the demo. External links leave the page only when clicked. This folder does not change the Electron app or publish the website.

## 1. The product rule

**The island is an activity surface. The bar is navigation. The page is documentation.** On arrival, a visitor should know what the app does, be able to try one action, and find the source without looking inside the demo. Expanding the island adds context and a next action; it never reveals navigation the visitor needs to use the website.

**Keep:** the original companion illustration and dark notch silhouette. **Change:** a separate, in-flow demonstration surface with its own narrower and wider states. **Prove:** start a real demo timer, collapse/reopen without resetting it, then try a reminder and snooze or dismiss it. Keep the rest of the page stable where space permits.

## 2. Source study and design decisions

| Reference | What to learn | What to build here |
|---|---|---|
| [Apple Live Activities](https://developer.apple.com/design/human-interface-guidelines/live-activities) and [iPhone user guide](https://support.apple.com/en-ie/guide/iphone/iph28f50d10d/ios) | A compact state conveys what is happening; expansion adds detail and actions. The Voice Memo example pairs a clear indicator with an elapsed-time readout. Apple also defines minimal presentation for constrained or competing activities. | One indicator and one useful value. Use a visible disclosure button, not a required long press. Under space pressure, wrap useful text rather than hiding its meaning. No decorative “live” indicators in idle. |
| [Apple Mac Dynamic Island](https://www.apple.com/newsroom/2026/10/apple-unveils-groundbreaking-macbook-pro-with-proled-xdr-display/) and [macOS menu bar HIG](https://developer.apple.com/design/human-interface-guidelines/the-menu-bar) | In Apple's MacBook Pro AirDrop image, the top-centre island shows one file, a sender and two actions; the menu-bar items remain visible beside it. Those are different jobs. | Top bar stays a horizontal navigation landmark with recognizable links, and the island sits in the demo artboard. No fake traffic lights, OS clock, Spotlight, global overlay, or claim that the website runs at the OS layer. |
| [Apple toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars), [tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars), [Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass) | Destinations should stay predictable; tools act on the current surface; material supports hierarchy. | Demo/About/Source stay in the header; Start timer, Pause, Snooze and Dismiss stay near the demo. Use an opaque island; atmosphere belongs behind it, not behind every label. No native tab-widget ARIA for regular site links. |
| [Linear’s design refresh](https://linear.app/now/behind-the-latest-design-refresh) | The source’s tab bar before/after shrinks secondary labels and gives the current item a clean silhouette. Separation relies on spacing or surface before heavier borders. | One lower-contrast rule for secondary chrome. Keep active text, controls and the focus ring high-contrast. Keep the browser page in quiet neutral tones; the dark island owns the activity. |

These are transferable principles, not replicated Apple assets or Apple motion values. The preview uses the original project companion, an original generated refraction wallpaper, and simple CSS surfaces. Apple’s public illustrations are measurement references, not runtime assets. The preview uses the native system font where the browser supplies it; it does not bundle Apple’s font. Reference snapshots do not establish Apple’s animating curves or native compositor. Any future platform-specific asset goes through a separate rights check.

## 3. Visual system and component rules

| Item | Website standard |
|---|---|
| Composition | Desktop: centered product title, one centered demo, then reading-width practical details. 980px max canvas, 24px edge minimum; narrow layout uses a stacked header and the full-width demo with an 8px outer gutter. At small widths or increased text size, allow a taller stage instead of clipping. |
| Color | Scene page `#080a0e`, main text `#f6f7fa`, muted `#afb9c9`, island `#000`. The previous light treatment is the comparison baseline, not this page’s palette. Sampled Mac AirDrop fills `#002b58` and `#525252`; iOS ActivityKit accent `#64d2ff` on `#1a3948`. Mac action text and focus rings use higher contrast for web access. Reserve accent for meaningful state, action or focus. Do not use color alone. Main text sits on solid material; decoration never determines legibility. |
| Shape and scale | Mac AirDrop reference: about 234px across in the public 980px crop; expanded demo uses 234px with a 29px estimated radius. iOS ActivityKit 2× sample: 444×74 image pixels compact, ≈740×320 expanded; demo caps width at 222/370 CSS px, uses a 37px visual compact capsule in a ≥44px hit area, and uses a 42px estimated expanded radius. Narrow bounds cap the rendered width. Keep the center anchored. The site frame uses 12px; action capsules only where their role is clear. These are web CSS pixels, not iOS points or native Mac sizes. |
| Type | Short visible labels, system family for dependable rendering. Mac reference pass: 21px visual content rail, 13px semibold panel title and 12px detail. iOS pass: 20px rail, 17px title and 13px detail. Title and actions share the same left edge. Large product type, normal reading line height, tabular numerals for time. Keep the long product name intact by default but allow natural break opportunities at high zoom. |
| Navigation | Site destinations use links; actions use buttons. At small widths move nav below the brand, not behind an icon-only menu. Avoid hiding content in a persistent fixed/sticky layer. |
| Visual QA | Overlay compact and expanded screenshots at matched width. Centerline must not drift; the summary remains easy to locate. Check wrapping, focus visibility and stage spacing with long labels, high zoom and reduced motion. No green editorial palette, canned gradient behind text, gratuitous cards or decorative UI noise. |

## 4. UX and interaction contract

| State | Visible summary | What expansion adds | How it ends |
|---|---|---|---|
| Idle | Ready | Start a 25-second demo timer | Tap/click, Enter or Space to start. No autoplay. |
| Running | Focus timer + time | Pause / Reset | Collapse does not stop or reset the timer. |
| Paused | Timer paused + frozen time | Resume / Reset | Resume from the retained value; Reset returns to idle. |
| Due reminder | Reminder + text in expanded view | One specific next action: Snooze 5 sec or Dismiss | A snoozed reminder becomes available again without replacing focused controls. The demo time interval is intentionally shorter than the app. |
| Complete | Timer complete | Start again / Reset | Announce completion once, no looping animation. |
| JS unavailable | Plain-language note | Working source and build links | No dead controls. |

Persistent navigation is outside the demo; the expanded view is inline disclosure, not a dialog. Escape collapses only when interacting inside it. Closing from a panel control restores focus to the trigger. An explicit Show/Start action moves focus to the trigger so the next Tab reaches the controls; an asynchronous event does not. The browser preview simulates reminders and has no microphone, OS integration or account requests.

## 5. Motion specification

| Beat | Proposed token | Acceptance |
|---|---|---|
| Activate and reverse | 280ms width/radius, easing `cubic-bezier(.22,1,.36,1)` | Starts on input, keeps center, can reverse without stale state; no spring overshoot or forced delay before clicking again. |
| Actions enter | 160ms opacity + 4px travel, 35ms delay | Text stays legible at rest; controls are immediately real and keyboard reachable. |
| Chevron | 180ms rotation | Mirrors expanded state but never the only state indication. |
| Timer update | No animation | Fixed-width glyphs, no digit hopping or background pulses. |
| Snooze/complete | State and polite status; no forced focus / scroll | No interruption of a current action; never announce every second. |
| Reduced motion | 0ms for reveal, rotation and shape transitions | Same information and functions remain available. No sound, haptic or autoplay. |

Leave decorative effects static, constrain width animation to the demo, and prefer composited properties for content. If profiling on lower-end phones shows dropped frames, remove width animation before changing the hierarchy. Do not copy native transition durations from screenshots.

## 6. AX / web accessibility release gate

Target [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/), not a certification claim. Preview policies:

- **Perceivable:** normal text at least 4.5:1, large text at least 3:1, focused/essential non-text cues at least 3:1. Provide explicit names for links/buttons; illustration and linework are decorative. Test 200% text scaling and reflow at 320 CSS px. Keep nav readable with forced colors; optional background is removed there.
- **Operable:** 44×44 CSS px project target where practical for standalone controls; at least the applicable WCAG 2.2 24×24 minimum or a documented exception. Scan actual hit boxes rather than icon pixels. Use visible keyboard focus, unhidden by sticky chrome. No hover, drag, long press or color as the only path.
- **Accessible state:** native buttons and links, `aria-expanded` and `aria-controls` for disclosure, hidden panel removed from navigation, non-live timer plus a separate polite live region for meaningful events. When an explicit action opens the panel, focus leads to it; async updates never move focus.
- **Manual before public launch:** Safari/iOS VoiceOver and Windows NVDA/Firefox or Chrome; keyboard from first link through reload; VoiceOver touch exploration of timer and control names; rapid tap reversal in real animation; forced colors / increased contrast; text spacing and zoom; mobile touch-target audit; Web Vitals and low-end Android profile. Check readable content on slow/no JS and attribution/license on all reused assets. Do not label unrun checks “passed.”

## 7. Run the checks

`qa.py` exercises actual interactions in Chromium. Requires Python Playwright and a compatible Chromium; use `CHROMIUM_PATH` if it is not Playwright’s installed browser. Run `python qa.py` from this folder. It records desktop/mobile screenshots separately. No screen-reader hardware, native macOS/iOS controls, or public deployment is included in this pass.


## 8. Library implementation

The platform switch uses the actual [Arc UI Segmented Control](https://uiarc.dev/components/segmented-control) and its original Motion tokens. The original TSX and CSS module are vendored without changes under `ui-source/arc`; their exact content hashes are recorded in `ui-source/upstream-sha256.json`. This wrapper supplies website color and spacing variables, mounts the control outside the demo surface, and maps its values to the existing renderer. Switching platform does not remount or reset the island. Auto follows the viewport; macOS and iOS let you compare either presentation without changing devices. Only the switch adds a dependency: the preview is prebundled and opens offline with no installs or network fetches. See `site/vendor/licenses` for included notices.

Rebuild from `ui-source` with `npm ci` and `npm run build`. The runtime bundle is already in `site/vendor`.


## 9. Refract motion pass

The active island is still the tested Apple-reference layout. The scene around it now hosts one original cold-blue glass wallpaper (locally bundled), retains labels and affordances, and moves only the background when activity changes. The timer has a decorative progress line tied to the actual countdown. Pause freezes it; expiry reaches full; reset clears it. Normal motion settles after input; no idle loop. Reduced motion stops wallpaper movement and makes the progress change immediate. The page still works without loading external artwork or code.


## 10. Launch-page direction

[MacBook Pro’s product page](https://www.apple.com/macbook-pro/proled-xdr-display/) puts the product name, one action, and a large product visual before supporting details. [Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/) places translucent material on the navigation/controls layer, not on content that needs to be easy to read. Applied here: a sticky translucent product bar with an opaque fallback, centered title and one blue demo action, a wide real demo on a near-black stage, and a quiet light section for source/build details. No Apple wordmark, device imagery, fonts, or copy are bundled. The Apple native reference measurements are still scoped to the simulated island rather than the marketing page. The Jump to demo link lands on a labelled region below the sticky bar; keyboard focus and reduced motion are tested, manual assistive-tech review remains open.


## 11. Light direction (current)

This supersedes the dark Launch and Refract page treatments in sections 9–10. The current page is white. The working black notch is the only large visual element. The main action is Start timer, with Show reminder as a text-style alternative. There is no wallpaper, simulated menubar, or enclosing demo card. The real Arc UI switch remains in the closed-by-default Compare macOS and iOS disclosure. Measured shape and inset values, reduced motion support, the demo mechanics, and keyboard behaviour remain unchanged.


## 12. Concurrent activities (current)

Web focus and reminder are separate activities now. While one is selected, the other appears in a distinct small control. A returning reminder never replaces the button currently being used. The timer keeps its actual deadline across switches; elapsed progress is tied to time, not to animation. The existing Arc UI platform selector remains built from its original registry source.

The landing footer takes its restrained layout cue from the public screenshot of [MotionSites’ macOS widget](https://motionsites.ai/?prompt=macos-widget): product context grouped together, links separate, no competing action. The reference screenshot was inspected. The full prompt was not available after the account’s free quota and isn’t included or claimed as the source of this page. This version deliberately does not reintroduce wallpaper or simulated OS chrome.
