#!/usr/bin/env python3
"""Self-host the Firebase Storage pictures used in the source as small WebP files.

The pages link many Firebase originals (PNG/JPEG up to 10 MB, GIFs up to 4 MB) while the app is at
most 448 px wide. This script finds every Firebase image URL in src/, downloads it once, scales it
down to MAX_WIDTH (2x the app width; never up), encodes WebP (animated GIFs become animated WebP),
writes static/img/<folder>/<name>.<hash>.webp and replaces the URL in the source with that path.
The hash is part of the name because the host caches .webp files for a year (static/.htaccess).

Width and height of every file go to src/lib/data/image-sizes.json; imgAttrs() reads them so the
<img> tags reserve their space before the picture arrives (no layout jumps, correct menu offsets).

Re-run it after adding pictures by Firebase URL. Needs vips, magick and gif2webp (Homebrew:
`brew install vips imagemagick webp`).
Usage: python3 -I scripts/optimize-images.py
(python.org Python without CA certificates: prefix SSL_CERT_FILE=/etc/ssl/cert.pem)
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, 'static', 'img')
SIZES = os.path.join(SRC, 'lib', 'data', 'image-sizes.json')
MAX_WIDTH = 900
QUALITY = 80
# Animated pictures (step-by-step GIFs) are big; 60 keeps the drawings clean at a third less weight.
ANIMATED_QUALITY = 60

URL = re.compile(
    r"https://firebasestorage\.googleapis\.com/v0/b/master-lu-indonesia\.appspot\.com/o/"
    r"(images%2F[^?'\"`\s)]+?\.(?:png|jpe?g|gif|webp))(\?alt=media(?:&(?:amp;)?token=[\w-]+)?)?(?=['\"`\s)])",
    re.I,
)


def local_name(obj: str, data: bytes) -> str:
    """images%2Fxfz%2FMasukkan%20ke%20amplop.gif -> xfz/masukkan-ke-amplop.<hash>.webp"""
    path = urllib.parse.unquote(obj).removeprefix('images/')
    folder, _, file = path.rpartition('/')
    stem = os.path.splitext(file)[0]
    slug = re.sub(r'[^a-z0-9]+', '-', stem.lower()).strip('-') or 'image'
    folder = '/'.join(re.sub(r'[^a-z0-9]+', '-', p.lower()).strip('-') for p in folder.split('/') if p)
    digest = hashlib.sha1(data).hexdigest()[:8]
    return (folder + '/' if folder else '') + f'{slug}.{digest}.webp'


def run(*cmd):
    subprocess.run(cmd, check=True, capture_output=True)


def convert(src: str, dst: str):
    if src.lower().endswith('.gif') or open(src, 'rb').read(3) == b'GIF':
        with tempfile.TemporaryDirectory() as tmp:
            small = os.path.join(tmp, 'small.gif')
            run('magick', src, '-coalesce', '-resize', f'{MAX_WIDTH}x>', '-layers', 'Optimize', small)
            run('gif2webp', '-lossy', '-q', str(ANIMATED_QUALITY), '-m', '6', '-mt', small, '-o', dst)
    else:
        run('vips', 'thumbnail', src, f'{dst}[Q={QUALITY},strip,effort=6]', str(MAX_WIDTH), '--size', 'down', '--height', '100000')


def size_of(path: str):
    out = subprocess.run(['magick', 'identify', '-format', '%w %h\n', path], check=True, capture_output=True, text=True).stdout
    w, h = out.split('\n')[0].split()
    return int(w), int(h)


def process(obj: str):
    url = f'https://firebasestorage.googleapis.com/v0/b/master-lu-indonesia.appspot.com/o/{obj}?alt=media'
    with urllib.request.urlopen(url, timeout=120) as r:
        data = r.read()
    name = local_name(obj, data)
    dst = os.path.join(OUT, name)
    if not os.path.exists(dst):
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with tempfile.NamedTemporaryFile(suffix=os.path.splitext(urllib.parse.unquote(obj))[1]) as f:
            f.write(data)
            f.flush()
            convert(f.name, dst)
    return obj, '/img/' + name, len(data), os.path.getsize(dst), size_of(dst)


def main():
    files = []
    for base, _, names in os.walk(SRC):
        files += [os.path.join(base, n) for n in names if n.endswith(('.svelte', '.ts', '.json')) and not n.startswith('image-sizes')]
    texts = {f: open(f, encoding='utf-8').read() for f in files}
    objs = sorted({m.group(1) for t in texts.values() for m in URL.finditer(t)})
    print(f'{len(objs)} pictures')
    with ThreadPoolExecutor(8) as pool:
        results = list(pool.map(process, objs))
    mapping = {obj: path for obj, path, *_ in results}
    sizes = json.load(open(SIZES)) if os.path.exists(SIZES) else {}
    before = after = 0
    for obj, path, b, a, (w, h) in results:
        sizes[path] = [w, h]
        before, after = before + b, after + a
    for f, t in texts.items():
        new = URL.sub(lambda m: mapping[m.group(1)], t)
        if new != t:
            open(f, 'w', encoding='utf-8').write(new)
            print('updated', os.path.relpath(f, ROOT))
    json.dump(dict(sorted(sizes.items())), open(SIZES, 'w'), indent='\t')
    open(SIZES, 'a').write('\n')
    print(f'{before / 1048576:.1f} MB -> {after / 1048576:.1f} MB')


if __name__ == '__main__':
    sys.exit(main())
