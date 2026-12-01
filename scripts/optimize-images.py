#!/usr/bin/env python3
"""
Convert source images to web-ready AVIF.

  python3 scripts/optimize-images.py path/to/new-image.png [...]

For each input it writes public/assets/<name>.avif: full resolution up to
2880 px wide (retina for a 1440 px layout), quality 90, 4:4:4 chroma so
small and coloured UI text stays sharp, alpha kept only when used. With
--thumb it also writes public/assets/thumbs/<name>.avif (1200 px), used by
the small device mockups on Home and Work.

Always convert from the original PNG/JPG, never from an already
compressed file.

Requires Pillow (pip install pillow).
"""
import argparse
import os
import sys

from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
MAX_W, THUMB_W, QUALITY = 2880, 1200, 90


def save(im: Image.Image, width: int, path: str) -> int:
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(path, 'AVIF', quality=QUALITY, subsampling='4:4:4', speed=4)
    return os.path.getsize(path)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('files', nargs='+')
    ap.add_argument('--thumb', action='store_true', help='also write an 800px thumbnail')
    args = ap.parse_args()
    os.makedirs(os.path.join(OUT, 'thumbs'), exist_ok=True)
    for src in args.files:
        im = Image.open(src)
        im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA') else im.convert('RGB')
        if im.mode == 'RGBA' and im.getchannel('A').getextrema()[0] == 255:
            im = im.convert('RGB')
        name = os.path.splitext(os.path.basename(src))[0] + '.avif'
        size = save(im, MAX_W, os.path.join(OUT, name))
        msg = f'{src}: {os.path.getsize(src) // 1024} KB -> {name} {size // 1024} KB'
        if args.thumb:
            msg += f', thumb {save(im, THUMB_W, os.path.join(OUT, "thumbs", name)) // 1024} KB'
        print(msg)


if __name__ == '__main__':
    sys.exit(main())
