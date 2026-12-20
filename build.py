from pathlib import Path
import shutil

root = Path(__file__).resolve().parent
out = root / "dist"
out.mkdir(exist_ok=True)
for filename in ("index.html", "estilo.css", "movimento.js", "capturas.js", "Curriculo Eric_Yuji_Nakamura.pdf"):
    shutil.copy2(root / filename, out / filename)
for directory in ("assets", "dobra"):
    shutil.copytree(root / directory, out / directory, dirs_exist_ok=True)
