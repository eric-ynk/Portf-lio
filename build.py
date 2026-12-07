from pathlib import Path
import shutil

root = Path(__file__).resolve().parent
out = root / "dist"
out.mkdir(exist_ok=True)
for filename in ("index.html", "estilo.css"):
    shutil.copy2(root / filename, out / filename)
shutil.copytree(root / "assets", out / "assets", dirs_exist_ok=True)
