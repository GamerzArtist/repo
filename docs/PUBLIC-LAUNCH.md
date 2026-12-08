# EnochEvilClone · public launch gates

This is a release candidate for an independent, local-first notch assistant. It is not Apple software, an iOS app, or the original Enoch. Credit the [original Enoch](https://enoch.monster13liar.xyz/) and [@monster13liar](https://x.com/monster13liar). Use original artwork and native platform controls; do not redistribute Apple or Enoch logos, product artwork, wallpapers, or fonts.

## First supported release

Start with tested Apple Silicon Macs. Publish the oldest macOS version actually tested; do not label Intel, Windows, iOS, or other platforms supported by inference. Keep the no-install web demo as a separate way to try the interaction. Windows remains a separate release gate, even if its packaging script passes.

## Install path

1. On the site, “Download for Mac” appears only when it points directly to the verified versioned DMG. Keep “Try live” beside it. Include supported OS and processor, version and checksum before starting the download.
2. Open the notarized DMG, drag the app into Applications, eject, launch it, and start a focus session. No account, terminal command, permission prompts, or changes to Gatekeeper.
3. After the download, give the user a short install guide, a URL fallback, a support link and a clear way to quit. State how to remove local data separately from deleting the app.

## Evidence required

- **Native Mac:** Run the candidate through the [macOS preflight](../.github/workflows/macos.yml). On real supported Macs, test first launch from a browser download, Quarantine/Gatekeeper, quit and relaunch, sleep/wake during a timer, reminder timing and snooze, menu bar/notch placement, fullscreen/Spaces and switching monitors. Verify keyboard-only operation and macOS VoiceOver; smoke tests are not equivalent to these checks.
- **Signing:** Use an owner-controlled Developer ID Application certificate on a trusted Mac runner, not a personal credential shared in chat. Use hardened runtime, notarize the distribution using Apple's notary service, staple the final DMG and verify its exact hash. Run `npm run verify:mac:release -- <final.dmg>`. See [Apple notarization guidance](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution/) and [electron-builder macOS targets](https://www.electron.build/v26/docs/mac/).
- **Web:** Verify the download CTA leads to the exact artifact, obvious distinction between browser demo and native app, all community/privacy/license pages, keyboard and reduced-motion paths, high contrast, and real desktop/mobile layouts. Test Safari and Chromium. Do not imply iOS availability from a phone-size demo.
- **Open source:** Keep the MIT license and supplied third-party notices with source and distributions. Validate credits, supported platform claims, reporting routes and documentation links before publication. Review the product name for possible confusion with the original before announcing. See [Apple’s usage guidelines](https://www.apple.com/legal/intellectual-property/guidelinesfor3rdparties.html).
- **Ship:** Publish the verified artifact and checksum to a versioned GitHub Release, check the public URL from a signed-out browser, and only then update the site’s download target. If any gate fails, keep the CTA on Try live; do not serve an unsigned binary as the default download.

## Not in the first verified release

Original Enoch’s private integrations, system-wide automation, microphone access, voice wake word, cloud sync, and iOS system integration. These need their own product and security decisions and must not be implied by website copy.
