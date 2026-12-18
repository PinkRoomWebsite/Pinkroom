"""Make the 800 px WebP copy of every photo in assets/img.

Phones, grid tiles and the blurred index background load these small copies
(name-sm.webp next to name.jpg); big screens still get the JPEG.
Run after adding photos:  python3 tools/small-images.py   (needs: pip install pillow)
"""
from pathlib import Path
from PIL import Image, ImageOps

SKIP = {"affe", "showreel-poster", "raiden-poster"}  # never shown small
IMG = Path(__file__).resolve().parent.parent / "assets" / "img"

for jpg in sorted(IMG.glob("*.jpg")):
    out = jpg.with_name(jpg.stem + "-sm.webp")
    if jpg.stem in SKIP or (out.exists() and out.stat().st_mtime >= jpg.stat().st_mtime):
        continue
    im = ImageOps.exif_transpose(Image.open(jpg)).convert("RGB")
    im.thumbnail((800, 800), Image.LANCZOS)
    im.save(out, "WEBP", quality=76, method=6)
    print("made", out.name)
