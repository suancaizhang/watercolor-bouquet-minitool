"""Read the shipped ZIP back, verify its inventory and optionally stage an offline browser test."""
from hashlib import sha256
from json import loads
from pathlib import Path, PurePosixPath
from sys import argv
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
summary = loads((root / 'release/packaging-summary.json').read_text(encoding='utf-8-sig'))
package = root / 'release/watercolor-bouquet-minitool.zip'
dist = root / 'dist'


def require(ok, message):
    if not ok:
        raise ValueError(message)


require(package.stat().st_size == summary['bytes'] <= 10 * 1024**2, 'Unexpected ZIP size')
require(sha256(package.read_bytes()).hexdigest() == summary['sha256'], 'ZIP digest mismatch')
expected = {
    f.relative_to(dist).as_posix(): f
    for f in dist.rglob('*') if f.is_file() and not f.name.endswith('.LICENSE.txt')
}
with ZipFile(package) as archive:
    names = archive.namelist()
    require('index.html' in names and len(set(names)) == len(names) == summary['files'], 'Invalid ZIP root or duplicate file')
    require(set(names) == set(expected), 'The shipped files differ from dist')
    require(sum(i.file_size for i in archive.infolist()) == summary['uncompressedBytes'], 'Unexpected uncompressed size')
    require(archive.testzip() is None, 'CRC error')
    for name in names:
        p = PurePosixPath(name)
        require(not p.is_absolute() and '..' not in p.parts and '\\' not in name and ':' not in name, 'Invalid path')
        require(archive.read(name) == expected[name].read_bytes(), f'Different contents for {name}')
    print(f"PASS: {len(names)} files match dist byte-for-byte, CRC and SHA-256 verified.")
    if len(argv) > 1:
        tmp = (root / '.tmp').resolve()
        dest = (root / argv[1]).resolve()
        require(tmp in dest.parents and root in tmp.parents, 'Use a new folder inside this workspace under .tmp')
        dest.mkdir(parents=True, exist_ok=False)
        for name in names:
            file = dest / name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(archive.read(name))
        print(f'Extracted {dest}')
