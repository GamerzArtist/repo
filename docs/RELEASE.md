# Windows build and verification

The independent EnochEvilClone package is unsigned and intended for internal testing. This process does not create a public release, publish a package, deploy anything, or require signing secrets.

## GitHub Actions

1. Ensure Actions are enabled and the workflow is present on the default branch.
2. **CI** runs the Node tests and both local, credential-free Chromium tests on pull requests and pushes, with read-only repository access.
3. Open **Actions → Windows package → Run workflow** on the reviewed commit. Leave **installer** off for the portable x64 ZIP, or turn it on to add the per-user NSIS installer.
4. Download the `enoch-evil-clone-windows-x64` artifact from the completed run. It expires after seven days. Extract the outer artifact, then extract the application ZIP into its own folder; run `EnochEvilClone.exe` without moving the executable away from its runtime files. Compare the ZIP's SHA‑256 using `Get-FileHash -Algorithm SHA256 <zip path>` and `SHA256SUMS.txt`.

Packaging uses pinned Electron and electron-builder with a locked dependency tree. The workflow ignores npm lifecycle scripts and obtains the correct Electron runtime during packaging. Before uploading, it checks ZIP integrity, x64 PE format, essential runtime files, and the ASAR entry point and exact source payload. It verifies the optional installer is a PE file and writes hashes for both artifacts. A second step extracts the verified portable ZIP into a fresh directory and launches the executable from that directory. It checks collapse/reopen, action cancellation, reminder delivery and snooze, and storage across process restarts. Check the Windows job for an actual launch result before calling a build Windows-tested. It does not test installer install/uninstall or real monitor/compositor behaviour. The current npm audit has no high or critical findings. It still flags a moderate advisory in the build-only glob dependency; keep checkout paths free of literal braces and package reviewed source only. The shipped ASAR has no npm runtime dependencies.

## Local equivalent

Requires Node 24, npm, and Python 3.11+ in PowerShell. Windows x64 is the supported packaging target; a Linux runner can also cross-build the portable ZIP.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
$env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'
npm run pack:win
python .github/workflows/verify-windows-artifact.py
```

For the optional installer, use a clean `dist/`, run `npm run pack:win:installer`, then set `$env:BUILD_INSTALLER = 'true'` before verification. For local Electron development, use a normal `npm ci` so Electron's local runtime is installed, then run `npm start`.

## Before distributing to anyone else

On a Windows test account, verify first launch from the extracted ZIP, notch expand/collapse, Windows scaling and multi-monitor placement, data surviving restart, prompt cancellation without opening a browser, and exit from the app. For NSIS also verify install and uninstall. The unsigned preview may produce a SmartScreen warning; do not ask users to disable their protections. Signing and any wider release are separate decisions.

## Native smoke test

Use Playwright 1.65.2 as a development-only dependency (or pass its installed `playwright/test` path as `PLAYWRIGHT_MODULE`). Run `node qa/native-smoke.cjs` against the local Electron install. Set `ELECTRON_EXE` and `NOTCH_PACKAGED=1` to test a packaged executable. The test uses a disposable profile and cancels the external action.

On Linux without a display server, `ELECTRON_HEADLESS=1` starts the actual Electron process using Chromium’s 1440×900 [virtual screen](https://chromium.googlesource.com/chromium/src/+/main/components/headless/screen_info/README.md). Use `NOTCH_APP_PATH` to load the ZIP’s extracted `resources/app.asar` with the matching Linux Electron version. That verifies the shipped app code and preload, but not the Windows executable, native compositor, or always-on-top.
