"""Regenerate the public preview and PDF font from the versioned originals.

Build-time tools only: Python with pypdf, Pillow, fonttools, brotli; Poppler pdftoppm.
Run from anywhere. The runtime API does not execute Python or process uploaded PDFs.
"""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

from fontTools.ttLib import TTFont
from PIL import Image
from pypdf import PdfReader

root = Path(__file__).resolve().parent.parent
source = root / "apps/api/assets/lsa45.pdf"
digest = hashlib.sha256(source.read_bytes()).hexdigest()
contract = (root / "packages/contracts/src/public-lsa45.ts").read_text(encoding="utf-8")
assert digest in contract, "Update the template version/hash deliberately before regenerating"
reader = PdfReader(source)
assert len(reader.pages) == 2
target = root / "apps/www/public/documents/lsa45"
target.mkdir(parents=True, exist_ok=True)
shutil.copyfile(source, target / "original.pdf")
with tempfile.TemporaryDirectory() as folder:
    prefix = Path(folder) / "page"
    subprocess.run(["pdftoppm", "-scale-to", "1800", "-png", str(source), str(prefix)], check=True)
    for page in (1, 2):
        Image.open(f"{prefix}-{page}.png").save(target / f"page-{page}.webp", quality=88, method=6)
text = [" ".join(page.extract_text().split()) for page in reader.pages]
(root / "apps/www/src/content/fr/lsa45-document.json").write_text(
    json.dumps(text, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
font = TTFont(root / "packages/ui/src/fonts/lausanne/TWKLausanne_400.woff2", recalcTimestamp=False)
font.flavor = None
font.save(root / "apps/api/assets/lsa45-font.ttf")
print(f"LSA45: {digest}; two public pages and the full TrueType font generated")
