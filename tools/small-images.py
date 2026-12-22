"""Make the 800 px WebP copy of every photo in assets/img.

Phones, grid tiles and the blurred index background load these small copies
(name-sm.webp next to name.jpg or name.webp); big screens get the original.
Run after adding photos:  python3 tools/small-images.py   (needs: pip install pillow)
"""
from pathlib import Path
from PIL import Image, ImageOps

SKIP = {"affe", "showreel-poster", "raiden-poster"}  # never shown small
IMG = Path(__file__).resolve().parent.parent / "assets" / "img"

photos = [p for p in IMG.iterdir() if p.suffix in (".jpg", ".webp") and not p.stem.endswith("-sm")]
for photo in sorted(photos):
    out = photo.with_name(photo.stem + "-sm.webp")
    if photo.stem in SKIP or photo.stem.startswith("raiden-still-") or (out.exists() and out.stat().st_mtime >= photo.stat().st_mtime):
        continue
    im = ImageOps.exif_transpose(Image.open(photo)).convert("RGB")
    im.thumbnail((800, 800), Image.LANCZOS)
    im.save(out, "WEBP", quality=76, method=6)
    print("made", out.name)
