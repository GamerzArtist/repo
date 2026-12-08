"""Fail the build on a corrupt or incomplete Windows package."""
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import struct
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path.cwd()
DIST = Path(os.environ.get("NOTCH_DIST", ROOT / "dist"))
PACKAGE = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
STEM = f"EnochEvilClone-{PACKAGE['version']}-win-x64"
ZIP = DIST / f"{STEM}.zip"
SETUP = DIST / f"{STEM}-setup.exe"
SUMS = DIST / "SHA256SUMS.txt"
INSTALLER = os.environ.get("BUILD_INSTALLER", "false").lower() == "true"


def pe_machine(stream):
    dos = stream.read(64)
    if len(dos) != 64 or dos[:2] != b"MZ":
        raise ValueError("missing Windows DOS header")
    stream.seek(struct.unpack_from("<I", dos, 60)[0])
    pe = stream.read(6)
    if len(pe) != 6 or pe[:4] != b"PE\0\0":
        raise ValueError("missing PE header")
    return struct.unpack_from("<H", pe, 4)[0]


SUMS.unlink(missing_ok=True)
with ZipFile(ZIP) as archive, TemporaryDirectory() as temp:
    bad = archive.testzip()
    if bad is not None:
        raise ValueError(f"archive integrity failure: {bad}")
    names = [PurePosixPath(name) for name in archive.namelist()]
    if any(name.is_absolute() or ".." in name.parts for name in names):
        raise ValueError("unexpected absolute or traversing archive member")
    exes = [name for name in names if name.name == f"{PACKAGE['productName']}.exe"]
    if len(exes) != 1:
        raise ValueError(f"expected one application executable, found {exes}")
    with archive.open(str(exes[0])) as executable:
        if pe_machine(executable) != 0x8664:
            raise ValueError("application executable is not AMD64")
    asar_name = exes[0].parent / "resources" / "app.asar"
    for runtime in ("ffmpeg.dll", "icudtl.dat", "resources.pak", "locales/en-US.pak"):
        if exes[0].parent / runtime not in names:
            raise ValueError(f"missing Electron runtime file: {runtime}")
    bundle = Path(temp) / "app.asar"
    bundle.write_bytes(archive.read(str(asar_name)))
    subprocess.run(
        ["node", "-e", """
const fs = require('node:fs');
const assert = require('node:assert/strict');
const asar = require('@electron/asar');
const archive = process.argv[1];
const own = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const metadata = JSON.parse(asar.extractFile(archive, 'package.json'));
assert.equal(metadata.main, own.main);
assert.equal(metadata.version, own.version);
const expected = ['desktop.cjs', 'preload.cjs', 'index.html', 'style.css',
  'desktop.css', 'app.js', 'core.js', 'assets/companion.svg', 'LICENSE'];
const entries = asar.listPackage(archive).map(name => name.replaceAll('\\\\', '/'));
for (const entry of entries) {
  assert.ok(entry === '/package.json' || entry === '/assets' ||
    expected.some(name => entry === '/' + name), 'unexpected bundle member ' + entry);
}
for (const name of expected) {
  assert.ok(asar.extractFile(archive, name).equals(fs.readFileSync(name)), 'missing or stale ' + name);
}
""", str(bundle)],
        check=True,
    )

outputs = [ZIP]
if INSTALLER:
    with SETUP.open("rb") as installer:
        # NSIS may use an x86 bootstrap to unpack an AMD64 application.
        if pe_machine(installer) not in (0x014C, 0x8664):
            raise ValueError("unsupported installer executable format")
    outputs.append(SETUP)
elif SETUP.exists():
    raise ValueError("unexpected stale installer exists; clean dist before building")

sums = []
for output in outputs:
    with output.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    sums.append(f"{digest}  {output.name}")
SUMS.write_text("\n".join(sums) + "\n", encoding="ascii")
print("Verified package and wrote " + str(SUMS))
