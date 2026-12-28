"""Page-preserving local document ingestion and classroom PDF exports."""

import hashlib
import io
import json
import re
from xml.sax.saxutils import escape

from pypdf import PdfReader
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import (
    KeepTogether,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
)

MAX_BYTES = 10 * 1024 * 1024
SAMPLE = [
    (
        "Collecting rain",
        [
            "The fictional Luma Island school uses a copper funnel to collect rain on its roof. A mesh screen keeps leaves away from the narrow drain.",
            "Rainwater flows into a covered tank behind the library. The cover reduces water loss by keeping the surface in the shade.",
            "The garden team reads a blue scale to measure the depth of water in the tank. The team records the reading before breakfast each morning.",
            "A floating cork raises a red flag when the tank is full. The flag tells the caretaker to open a second storage tank.",
        ],
    ),
    (
        "Comparing garden beds",
        [
            "The students put a layer of dry straw over the soil in the eastern bed. They leave the western bed uncovered for comparison.",
            "The two beds receive equal amounts of water. This lets the class study the effect of the straw cover on soil moisture.",
            "After three afternoons the eastern bed holds more moisture. The straw shades the ground and slows evaporation.",
            "The garden club uses a wooden probe to check the soil below the surface. Dark marks on the probe show where the soil is still damp.",
        ],
    ),
    (
        "Keeping a field record",
        [
            "The island team marks windy days with a triangle in the field notebook. A circle represents a calm day.",
            "Each Friday the class draws a line graph of water levels. A falling line shows that the stored water supply is shrinking.",
            "An orange marker indicates that only one quarter of the stored water remains. The team then postpones watering the lawn.",
            "The students send their monthly summary to the school council. The council uses the summary to plan repairs to the collection system.",
        ],
    ),
]


def pdf(title, blocks):
    out = io.BytesIO()
    doc = SimpleDocTemplate(
        out,
        pagesize=A4,
        topMargin=74,
        bottomMargin=62,
        leftMargin=54,
        rightMargin=54,
        title=title,
        author="TrustMesh",
        invariant=1,
    )

    def frame(c, d):
        c.setFillColor(colors.HexColor("#3449c6"))
        c.setFont("Helvetica-Bold", 10)
        c.drawString(54, 800, "TrustMesh    /    " + title[:60])
        c.drawRightString(540, 800, str(d.page))
        c.setStrokeColor(colors.HexColor("#ccd6ed"))
        c.line(54, 786, 540, 786)

    def para(t, size, ink, bold=False):
        return Paragraph(
            escape(str(t)),
            ParagraphStyle(
                "T",
                fontName="Helvetica-Bold" if bold else "Helvetica",
                fontSize=size,
                leading=size * 1.42,
                textColor=colors.HexColor(ink),
                spaceAfter=9,
            ),
        )

    story = []
    for head, lines in blocks:
        if head is None:
            story.append(PageBreak())
            continue
        story.append(
            KeepTogether(
                [para(head, 15, "#172552", True)]
                + [para(l, 11.5, "#314263") for l in lines]
                + [Spacer(1, 14)]
            )
        )
    doc.build(story, onFirstPage=frame, onLaterPages=frame)
    return out.getvalue()


from functools import lru_cache


@lru_cache(maxsize=1)
def sample():
    blocks = []
    for index, (title, paragraphs) in enumerate(SAMPLE):
        if index:
            blocks.append((None, []))
        blocks.append(
            (
                "Luma Island  /  " + title,
                ["Field journal   |   Grade 8   |   Fictional classroom study"],
            )
        )
        for i, paragraph in enumerate(paragraphs):
            blocks.append((f"Observation {index * 4 + i + 1}", [paragraph]))
    return pdf("Luma Island field journal", blocks)


def extract(data):
    if len(data) > MAX_BYTES or not data.startswith(b"%PDF-"):
        raise ValueError("Choose a PDF of 10 MB or less.")
    try:
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted or len(reader.pages) > 80:
            raise ValueError()
        pages = []
        for page in reader.pages:
            text = page.extract_text() or ""
            pages.append(" ".join(text.split()))
            if sum(map(len, pages)) > 400000:
                raise ValueError()
    except Exception as exc:
        raise ValueError(
            "Use an unlocked text PDF up to 80 pages and 400,000 characters."
        ) from exc
    if not any(len(p) > 45 for p in pages):
        raise ValueError("No readable text found. Scanned pages require OCR first.")
    return pages


def add_document(store, data, title):
    pages = extract(data)
    ident = hashlib.sha256(data).hexdigest()
    title = " ".join(title.split())[:90] or "Untitled chapter"
    with store.tx() as db:
        if (
            getattr(store, "is_demo", False)
            and db.execute(
                "SELECT count(*) FROM documents WHERE id != ?", (ident,)
            ).fetchone()[0]
            >= 3
        ):
            raise ValueError("This demo holds up to three chapters.")
        db.execute(
            "INSERT OR IGNORE INTO documents VALUES(?,?,?)",
            (ident, title, json.dumps(pages)),
        )
    return ident


def passages(pages, focus):
    """Return verbatim spans of normalized page text, ranked by teacher keywords."""
    terms = {w for w in re.findall(r"\w+", focus.lower()) if len(w) > 2}
    seen = set()
    rows = []
    for page, text in enumerate(pages, 1):
        text = re.sub(
            r"(?:TrustMesh|RECEIPTS) / Luma Island field journal \d+ Luma Island .*?Observation \d+ ",
            "",
            text,
        )
        for line in re.split(r"(?<=[.!?])\s+|Observation \d+ ", text):
            line = line.strip()
            if not 50 <= len(line) <= 600 or len(line.split()) < 9 or line in seen:
                continue
            seen.add(line)
            words = set(re.findall(r"\w+", line.lower()))
            rows.append({"page": page, "quote": line, "weight": len(words & terms)})
    if not rows:
        raise ValueError(
            "No complete passages found. Use a chapter with full sentences."
        )
    return sorted(rows, key=lambda r: -r["weight"])


def export(run, kind):
    blocks = []
    for i, row in enumerate(run["result"], 1):
        lines = [f"{chr(65 + j)}. {choice}" for j, choice in enumerate(row["choices"])]
        if not lines:
            lines = ["Answer   ______________________________________________"]
        if kind != "student":
            lines = [
                f"Answer   /   {row['key']}",
                row["explanation"],
                f"Source   /   page {row['page']}",
            ]
        if kind == "evidence":
            lines.extend(
                [
                    row["quote"],
                    f"Blind answer   /   {row['blind']}",
                    f"Writer   /   {row['writer']}     Verifier   /   {row['verifier']}     Attempts   /   {row['attempts']}",
                ]
            )
        blocks.append((f"{i}. {row['text']}", [row["difficulty"]] + lines))
    if kind != "student":
        blocks.append(("Revision guide", run["options"]["tips"]))
    return pdf(
        f"Quiz {run['id']}   /   {kind.title()}   /   {run['options']['theme']}", blocks
    )
