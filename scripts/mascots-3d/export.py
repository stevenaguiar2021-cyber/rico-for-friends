"""Turns the 1024px renders in scripts/mascots-3d/out into the app's 384px WebP frames in public/mascots."""
import sys
from pathlib import Path
from PIL import Image

IDS = {"rico": "cursor", "glo": "glo", "kami": "kami", "bolt": "bolt", "spike": "spike", "lux": "lux"}
src = Path(sys.argv[1] if len(sys.argv) > 1 else "scripts/mascots-3d/out")
dst = Path("public/mascots")
dst.mkdir(parents=True, exist_ok=True)
for name, app_id in IDS.items():
    for frame in ("open", "closed", "happy"):
        Image.open(src / f"{name}-{frame}.png").convert("RGBA").resize((384, 384), Image.LANCZOS).save(dst / f"{app_id}-{frame}.webp", "WEBP", quality=88, method=6)
