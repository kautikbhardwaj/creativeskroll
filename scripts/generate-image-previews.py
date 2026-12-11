"""Optional offline maintenance tool; requires Pillow. Keeps original artwork untouched."""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageOps

root = Path("public/assets")
dest = root / "previews"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--targeted", action="store_true", help="Regenerate only portrait and audited homepage thumbnails")
opts = parser.parse_args()
path = Path("src/data/image-previews.json")
mapping = json.loads(path.read_text()) if opts.targeted and path.exists() else {}
portrait = root / "sanchita.webp"
targeted = {portrait, *sorted((root / "tedx").glob("*.jpg")), root / "logos/50_shades_of_noodles_sticker.jpg"}
sources = sorted(targeted if opts.targeted else set(root.rglob("*.jpg")) | {portrait})
total_original = total_preview = 0
for source in sources:
    if dest in source.parents:
        continue
    relative = source.relative_to(root)
    original = ImageOps.exif_transpose(Image.open(source)).convert("RGB")
    src = "/assets/" + relative.as_posix()
    original_width = original.width
    total_original += source.stat().st_size
    variants = []
    widths = ((400, 768) if source == portrait else
              (160, 200, 320, 768) if relative.parts[0] == "tedx" else
              (320, 480, 768) if source.name == "50_shades_of_noodles_sticker.jpg" else
              (320, 768))
    for width in widths:
        if width >= original_width:
            continue
        # Limit both dimensions; width descriptors must equal output width.
        preview = original.copy()
        preview.thumbnail((width, round(width * 1.65)), Image.Resampling.LANCZOS)
        if any(item[0] == preview.width for item in variants):
            continue
        out = dest / relative.parent / f"{relative.stem}-{width}.webp"
        out.parent.mkdir(parents=True, exist_ok=True)
        preview.save(out, "WEBP", quality=82, method=6)
        if out.stat().st_size >= source.stat().st_size:
            out.unlink()
            continue
        total_preview += out.stat().st_size
        variants.append([preview.width, "/assets/previews/" + out.relative_to(dest).as_posix()])
    if variants:
        variants.append([original_width, src])
        mapping[src] = sorted(variants)
path.write_text(json.dumps(mapping, ensure_ascii=False, separators=(",", ":")) + "\n")
print(f"Generated responsive previews for {len(mapping)} images; originals {total_original:,} bytes, additional previews {total_preview:,} bytes")
