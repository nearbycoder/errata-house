"""Print the three interleaves from the same illustrations and type as the game.

Requires Python 3.11+, ReportLab, FontTools with Brotli and ImageMagick.
Regenerate with python tools/bookmarks.py from the repository root.
"""
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

from fontTools.ttLib import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as Face
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
FONTS = {
    "Fell": "im-fell-english-400-normal",
    "Italic": "im-fell-english-400-italic",
    "Body": "alegreya-400-normal",
    "Bold": "alegreya-700-normal",
    "Hand": "caveat-600-normal",
}
CARDS = [
    ("stacks", "I", "The Library", "#122733", "One wet boot.", "Size four.",
     ["“I distinctly", "remember", "deleting you.”"]),
    ("tide", "II", "High Water", "#113431", "One boat.", "Made of paper.",
     ["“The river never", "flooded. See the", "second edition.”"]),
    ("press", "III", "The Press", "#301b28", "One key.", "Inside the boot!",
     ["“You can’t", "possibly keep", "both versions.”"]),
]
PAPER, INK, RED, GOLD = "#ffebc9", "#112833", "#9e2b16", "#f7c880"


def print_sheet(tmp):
    for key, file in FONTS.items():
        # Preserve the foundry's original timestamp across rebuilds.
        font = TTFont(SITE / "fonts" / (file + ".woff2"), recalcTimestamp=False)
        font.flavor = None
        font.save(tmp / (key + ".ttf"))
        pdfmetrics.registerFont(Face(key, str(tmp / (key + ".ttf"))))

    c = canvas.Canvas(str(SITE / "media" / "bookmarks.pdf"), pagesize=letter,
                      invariant=True, pageCompression=1)
    c.setTitle("The three missing bookmarks | Errata House")
    c.setAuthor("nearbycoder")
    c.setSubject("A gift from the Vale Press for readers of Errata House")

    def center(x, y, family, size, text, colour=INK):
        c.setFillColor(HexColor(colour))
        c.setFont(family, size)
        c.drawCentredString(x, y, text)

    def rule(start, end, y, colour, weight=0.65):
        c.setStrokeColor(HexColor(colour))
        c.setLineWidth(weight)
        c.line(start, y, end, y)

    def star(x, y, radius, colour):
        c.saveState()
        c.translate(x, y)
        for _ in range(3):
            rule(-radius, radius, 0, colour, 1)
            c.rotate(60)
        c.restoreState()

    def frame(x, y, w, h, colour, line_width=0.6):
        c.setStrokeColor(HexColor(colour))
        c.setLineWidth(line_width)
        c.rect(x, y, w, h, fill=0, stroke=1)

    def fill(x, y, w, h, colour):
        c.setFillColor(HexColor(colour))
        c.rect(x, y, w, h, fill=1, stroke=0)

    center(306, 740, "Bold", 10, "T H E   V A L E   P R E S S", RED)
    rule(173, 233, 744, RED)
    rule(379, 439, 744, RED)
    center(306, 703, "Fell", 31, "The three missing bookmarks")
    center(306, 680, "Body", 13, "Recovered from the margins of Errata House.")
    w, h = 156, 518
    for index, (picture, numeral, title, dark, first, second, quote) in enumerate(CARDS):
        jpeg = tmp / (picture + ".jpg")
        run(["magick", str(SITE / "media" / (picture + "-tall.webp")),
             "-strip", "-quality", "94", str(jpeg)], check=True)
        c.saveState()
        c.translate(48 + 180 * index, 128)
        # Imposition marks sit beyond the trimmed area.
        for x, direction in [(0, -1), (w, 1)]:
            for y, vertical in [(0, -1), (h, 1)]:
                rule(x + direction * 3, x + direction * 9, y, INK, 0.45)
                c.line(x, y + vertical * 3, x, y + vertical * 9)
        fill(0, 0, w, h, dark)
        # Let ReportLab name each resource from its pixels. A path would
        # embed a different resource name for every temporary directory.
        c.drawImage(ImageReader(str(jpeg)), 0, h - 277, w, 277)
        frame(5, 5, w - 10, h - 10, GOLD)
        frame(7, 7, w - 14, h - 14, GOLD, 0.25)
        center(78, 402, "Italic", 15, numeral, GOLD)
        rule(43, 64, 406, GOLD)
        rule(92, 113, 406, GOLD)
        center(78, 377, "Fell", 22, title, PAPER)
        star(78, 360, 4, GOLD)
        fill(9, 39, w - 18, 200, PAPER)
        frame(12, 42, w - 24, 194, dark, 0.55)
        center(78, 218, "Bold", 9.5, "T H E   E D I T O R", RED)
        for j, line in enumerate(quote):
            center(78, 193 - 20 * j, "Italic", 17, line)
        rule(29, 68, 135, RED, 0.5)
        rule(88, 127, 135, RED, 0.5)
        star(78, 135, 4.6, RED)
        center(78, 116, "Bold", 9, "A   C O R R E C T I O N", RED)
        c.saveState()
        c.translate(77, 88)
        c.rotate(4)
        center(0, 0, "Hand", 17.5, first)
        center(0, -20, "Hand", 17.5, second)
        c.restoreState()
        center(78, 17, "Fell", 12, "ERRATA HOUSE", GOLD)
        c.restoreState()

    center(306, 93, "Bold", 12, "Print on heavy paper at actual size. Cut between the crop marks.", RED)
    center(306, 71, "Body", 11, "The Editor asks that you return these immediately. We suggest you keep them.")
    center(306, 42, "Fell", 12, "nearbycoder.github.io/errata-house/")
    c.showPage()
    c.save()


if __name__ == "__main__":
    with TemporaryDirectory() as directory:
        print_sheet(Path(directory))
