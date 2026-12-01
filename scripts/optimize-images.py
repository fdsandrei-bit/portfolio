#!/usr/bin/env python3
"""
Convert source images to web-ready WebP.

  python3 scripts/optimize-images.py path/to/new-image.png [...]

For each input it writes public/assets/<name>.webp (max 2200 px wide,
quality 82, alpha kept only when the image actually uses it). With
--thumb it also writes public/assets/thumbs/<name>.webp (800 px), used by
the small device mockups on Home and Work.

Requires Pillow (pip install pillow).
"""
import argparse
import os
import sys

from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
MAX_W, THUMB_W, QUALITY = 2200, 800, 82


def save(im: Image.Image, width: int, path: str) -> int:
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(path, 'WEBP', quality=QUALITY, method=6)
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
        name = os.path.splitext(os.path.basename(src))[0] + '.webp'
        size = save(im, MAX_W, os.path.join(OUT, name))
        msg = f'{src}: {os.path.getsize(src) // 1024} KB -> {name} {size // 1024} KB'
        if args.thumb:
            msg += f', thumb {save(im, THUMB_W, os.path.join(OUT, "thumbs", name)) // 1024} KB'
        print(msg)


if __name__ == '__main__':
    sys.exit(main())
