"""Make transparent stickers from doodles on a white background.

  python3 cutout.py <folder_or_png> [--thresh 40]

Flood-fills the white background from the image edges only, so white parts INSIDE the doodle
(eyes, paper, windows) stay white. Writes name_cut.png next to each name.png (never overwrites the original).
Needs Pillow: pip install pillow
"""
import argparse
import glob
import os

from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument("path")
ap.add_argument("--thresh", type=int, default=40)
a = ap.parse_args()

files = [a.path] if a.path.lower().endswith(".png") or a.path.lower().endswith(".jpg") else sorted(
    glob.glob(os.path.join(a.path, "*.png")) + glob.glob(os.path.join(a.path, "*.jpg")))
for f in files:
    if f.endswith("_cut.png"):
        continue
    im = Image.open(f).convert("RGBA")
    w, h = im.size
    mark = (255, 0, 255, 0)
    seeds = [(x, 0) for x in range(0, w, 16)] + [(x, h - 1) for x in range(0, w, 16)] + \
            [(0, y) for y in range(0, h, 16)] + [(w - 1, y) for y in range(0, h, 16)]
    for s in seeds:
        r, g, b, al = im.getpixel(s)
        if al and min(r, g, b) > 255 - a.thresh:
            ImageDraw.floodfill(im, s, mark, thresh=a.thresh)
    px = im.load()
    for y in range(h):
        for x in range(w):
            if px[x, y] == mark:
                px[x, y] = (255, 255, 255, 0)
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    out = os.path.splitext(f)[0] + "_cut.png"
    im.save(out)
    print("wrote", out, im.size)
