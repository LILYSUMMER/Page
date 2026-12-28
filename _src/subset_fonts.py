"""Refresh the Korean web fonts after rebuilding the bilingual HTML. See README."""
from pathlib import Path
from sys import argv

from fontTools import subset


# The Latin faces supply Western punctuation. Include the Korean edition's
# Hangul, Hanja, book-title brackets, horizontal bar and other local symbols.
chars = {char for page in Path("ko").glob("*.html")
         for char in page.read_text(encoding="utf-8")
         if char == "―" or char >= "\u2460"}
for style in ("Sans", "Serif"):
    source = Path(argv[1]) / f"Noto{style}KR[wght].ttf"
    target = Path("assets/fonts") / f"noto-{style.lower()}-kr.woff2"
    subset.main([str(source), f"--output-file={target}", "--flavor=woff2",
                 "--text=" + "".join(sorted(chars)), "--no-ignore-missing-unicodes"])
