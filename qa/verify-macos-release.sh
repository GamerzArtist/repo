#!/usr/bin/env bash
# Read-only release gate; run on macOS against the exact DMG users download.
set -euo pipefail
if [[ "$(uname -s)" != Darwin || $# != 1 || ! -f "$1" ]]; then
  echo "Usage on macOS: npm run verify:mac:release -- path/to/signed.dmg" >&2
  exit 2
fi
dmg="$(cd "$(dirname "$1")" && pwd -P)/$(basename "$1")"
mountpoint="$(mktemp -d)"
mounted=0
cleanup() {
  if [[ $mounted == 1 ]]; then hdiutil detach "$mountpoint" -quiet || true; fi
  rmdir "$mountpoint" || true
}
trap cleanup EXIT
hdiutil verify "$dmg"
xcrun stapler validate "$dmg"
hdiutil attach "$dmg" -readonly -nobrowse -mountpoint "$mountpoint"
mounted=1
app="$mountpoint/EnochEvilClone.app"
test -x "$app/Contents/MacOS/EnochEvilClone"
codesign --verify --deep --strict "$app"
codesign -dv --verbose=4 "$app" 2>&1 | grep '^Authority=Developer ID Application:'
spctl --assess --type execute --verbose=2 "$app"
shasum -a 256 "$dmg"
