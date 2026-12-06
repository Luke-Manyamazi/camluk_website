"""
Builds the Academy's downloadable resources from src/data/courses.js.

    npm run resources        (from the academy folder)

Writes into public/resources/<course-id>/:
    lessons/<lesson-id>.pdf      notes for each lesson
    <course-id>-workbook.pdf     every lesson + module review questions
    extra files listed in EXTRAS below (cheat sheets, practice files)
and writes src/data/resources.generated.json, which the site reads.

Requires: Python 3.9+, reportlab, python-docx, openpyxl
    pip install reportlab python-docx openpyxl
"""
import json
import re
import subprocess
import zipfile
from datetime import date
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (KeepTogether, ListFlowable, ListItem, PageBreak, Paragraph,
                                Preformatted, SimpleDocTemplate, Spacer, Table, TableStyle)

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "resources"
MANIFEST = ROOT / "src" / "data" / "resources.generated.json"

ORANGE = colors.HexColor("#ff6600")
NAVY = colors.HexColor("#0f1929")
GREY = colors.HexColor("#4b5563")
LIGHT = colors.HexColor("#f3f4f6")

# ── Fonts (DejaVu covers •, —, accented letters) ─────────────────────────────
FONT_DIR = Path("/usr/share/fonts/truetype/dejavu")
for name, file in [("Body", "DejaVuSans.ttf"), ("Body-Bold", "DejaVuSans-Bold.ttf"), ("Mono", "DejaVuSansMono.ttf")]:
    pdfmetrics.registerFont(TTFont(name, str(FONT_DIR / file)))
pdfmetrics.registerFontFamily("Body", normal="Body", bold="Body-Bold", italic="Body", boldItalic="Body-Bold")

S = {
    "title": ParagraphStyle("title", fontName="Body-Bold", fontSize=24, leading=29, textColor=NAVY, spaceAfter=6),
    "kicker": ParagraphStyle("kicker", fontName="Body-Bold", fontSize=9, leading=12, textColor=ORANGE, spaceAfter=4),
    "h1": ParagraphStyle("h1", fontName="Body-Bold", fontSize=17, leading=22, textColor=NAVY, spaceBefore=4, spaceAfter=8),
    "h2": ParagraphStyle("h2", fontName="Body-Bold", fontSize=12.5, leading=17, textColor=NAVY, spaceBefore=10, spaceAfter=4),
    "body": ParagraphStyle("body", fontName="Body", fontSize=10.5, leading=16, textColor=colors.HexColor("#1f2937"), spaceAfter=6),
    "small": ParagraphStyle("small", fontName="Body", fontSize=9, leading=13, textColor=GREY),
    "code": ParagraphStyle("code", fontName="Mono", fontSize=8.8, leading=12.5, textColor=NAVY),
    "center": ParagraphStyle("center", fontName="Body", fontSize=10.5, leading=16, alignment=TA_CENTER, textColor=GREY),
}

# ── Lesson-notes parser (mirrors src/components/LessonContent.jsx) ───────────
CODE_RULES = [
    r"^\s{2,}\S", r"^<[!/a-zA-Z]", r"^[.#]?[a-zA-Z][\w\s.#:>,\-\[\]=\"']*\{\s*$", r"^\}\)?\s*;?$",
    r"^[*.#]?[a-zA-Z*][\w\s.#:>,\-\[\]=\"'()]*\{[^}]*\}\s*$", r"^[a-z-]+:\s[^.]*;$", r"^@media\b",
    r"^(const|let|var|function|if|for|while|return|//)\b", r"^[\w.]+\s*(=|\+=|\(\)).*;\s*(//.*)?$",
    r"^[\w.]+\.\w+\(.*(\)\s*;|\{)\s*(//.*)?$",
]


def is_code(line):
    if not line.strip():
        return False
    return any(re.search(r, line if i == 0 else line.strip()) for i, r in enumerate(CODE_RULES))


def parse(text):
    blocks = []
    for para in re.split(r"\n\s*\n", text):
        for raw in para.split("\n"):
            line, t = raw.rstrip(), raw.strip()
            if not t:
                continue
            if re.fullmatch(r"\*\*[^*]+\*\*", t):
                kind, val = "h", t[2:-2]
            elif re.match(r"^[•\-–]\s+", t):
                kind, val = "ul", re.sub(r"^[•\-–]\s+", "", t)
            elif re.match(r"^\d+[.)]\s+", t):
                kind, val = "ol", re.sub(r"^\d+[.)]\s+", "", t)
            elif is_code(line):
                kind, val = "code", line
            else:
                kind, val = "p", t
            if blocks and blocks[-1][0] == kind and kind in ("ul", "ol", "code"):
                blocks[-1][1].append(val)
            else:
                blocks.append((kind, [val]))
        blocks.append(("break", []))
    return blocks


def inline(text):
    text = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    text = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", text)
    return re.sub(r"(&lt;[^&\s][^&]*?&gt;)", r'<font name="Mono" color="#cc4d00">\1</font>', text)


def lesson_flowables(content):
    out = []
    for kind, items in parse(content):
        if kind == "h":
            out.append(Paragraph(inline(items[0]), S["h2"]))
        elif kind == "p":
            out.append(Paragraph(inline(items[0]), S["body"]))
        elif kind in ("ul", "ol"):
            out.append(ListFlowable(
                [ListItem(Paragraph(inline(i), S["body"]), leftIndent=14) for i in items],
                bulletType="bullet" if kind == "ul" else "1",
                start="•" if kind == "ul" else 1,
                bulletColor=ORANGE, bulletFontName="Body-Bold", bulletFontSize=9.5, leftIndent=14,
            ))
        elif kind == "code":
            t = Table([[Preformatted("\n".join(items), S["code"])]], colWidths=[170 * mm])
            t.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), LIGHT), ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1d5db")),
                ("LEFTPADDING", (0, 0), (-1, -1), 8), ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 6), ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]))
            out += [Spacer(1, 2), t, Spacer(1, 6)]
    return out


# ── Page furniture ───────────────────────────────────────────────────────────
def page_decor(label):
    def draw(canvas, doc):
        w, h = A4
        canvas.saveState()
        canvas.setFillColor(ORANGE)
        canvas.rect(0, h - 6, w, 6, stroke=0, fill=1)
        canvas.setFont("Body-Bold", 8.5)
        canvas.setFillColor(NAVY)
        canvas.drawString(20 * mm, h - 14 * mm, "Camluk Academy")
        canvas.setFont("Body", 8.5)
        canvas.setFillColor(GREY)
        canvas.drawRightString(w - 20 * mm, h - 14 * mm, label)
        canvas.drawString(20 * mm, 12 * mm, "academy.camluk.co.za  ·  info@camluk.co.zw")
        canvas.drawRightString(w - 20 * mm, 12 * mm, f"Page {doc.page}")
        canvas.restoreState()
    return draw


def build_pdf(path, story, label, title):
    path.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(str(path), pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm,
                            topMargin=22 * mm, bottomMargin=20 * mm, title=title, author="Camluk Academy")
    decor = page_decor(label)
    doc.build(story, onFirstPage=decor, onLaterPages=decor)


def note_box(text):
    t = Table([[Paragraph(text, S["small"])]], colWidths=[170 * mm])
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#fff4ec")),
                           ("LINEBEFORE", (0, 0), (0, -1), 3, ORANGE),
                           ("LEFTPADDING", (0, 0), (-1, -1), 10), ("TOPPADDING", (0, 0), (-1, -1), 7),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 7)]))
    return t


# ── Lesson notes & workbook ──────────────────────────────────────────────────
def lesson_pdf(course, module, lesson, path):
    story = [
        Paragraph(f"{course['title'].upper()}  ·  {module['title'].upper()}", S["kicker"]),
        Paragraph(inline(lesson["title"]), S["title"]),
        Paragraph(f"Lesson notes · {lesson['duration']} read" if lesson.get('duration') else "Lesson notes", S["small"]),
        Spacer(1, 10),
        *lesson_flowables(lesson["content"]),
        Spacer(1, 12),
        note_box("Keep these notes for revision. Log in to the Academy to mark the lesson complete, take the module quiz and earn your certificate."),
    ]
    build_pdf(path, story, course["title"], lesson["title"])


def workbook_pdf(course, path):
    lessons = sum(len(m["lessons"]) for m in course["modules"])
    story = [
        Spacer(1, 40 * mm),
        Paragraph("COURSE WORKBOOK", S["kicker"]),
        Paragraph(inline(course["title"]), ParagraphStyle("cover", parent=S["title"], fontSize=32, leading=38)),
        Spacer(1, 6),
        Paragraph(inline(course["description"]), S["body"]),
        Spacer(1, 10),
        Paragraph(f"{course['level']} · {course['duration']} · {len(course['modules'])} modules · {lessons} lessons", S["small"]),
        Spacer(1, 24),
        Paragraph("<b>How to use this workbook</b>", S["h2"]),
        Paragraph("Read each lesson, then try the review questions at the end of every module without looking back. "
                  "Take the module quiz in the Academy to check your answers and record your progress, "
                  "and revisit any lesson you found difficult.", S["body"]),
        Spacer(1, 10),
        Paragraph("<b>Contents</b>", S["h2"]),
    ]
    for i, m in enumerate(course["modules"], 1):
        story.append(Paragraph(f"<b>Module {i}: {inline(m['title'])}</b>", S["body"]))
        for lsn in m["lessons"]:
            story.append(Paragraph(f"&nbsp;&nbsp;&nbsp;&nbsp;{inline(lsn['title'])}", S["small"]))
    for i, m in enumerate(course["modules"], 1):
        story += [PageBreak(), Paragraph(f"MODULE {i}", S["kicker"]), Paragraph(inline(m["title"]), S["title"]), Spacer(1, 4)]
        for j, lsn in enumerate(m["lessons"], 1):
            story += [Paragraph(f"{i}.{j}  {inline(lsn['title'])}", S["h1"]), *lesson_flowables(lsn["content"]), Spacer(1, 8)]
        qs = (m.get("quiz") or {}).get("questions") or []
        if qs:
            story += [PageBreak(), Paragraph(f"MODULE {i} · REVIEW", S["kicker"]), Paragraph("Test yourself", S["h1"]),
                      Paragraph("Choose your answers here first, then take the Module quiz in the Academy to check them and record your progress.", S["body"]), Spacer(1, 4)]
            for k, q in enumerate(qs, 1):
                opts = [Paragraph(f"{'ABCD'[n]}.&nbsp;&nbsp;{inline(o)}", S["body"]) for n, o in enumerate(q["options"])]
                story.append(KeepTogether([Paragraph(f"<b>{k}. {inline(q['q'])}</b>", S["body"]),
                                           *[Table([[o]], colWidths=[160 * mm], style=[("LEFTPADDING", (0, 0), (-1, -1), 14)]) for o in opts],
                                           Spacer(1, 6)]))
    build_pdf(path, story, course["title"], f"{course['title']} — Workbook")


# ── Course-specific extras ───────────────────────────────────────────────────
def sheet_pdf(path, kicker, title, intro, sections, label):
    """sections: list of (heading, [(left, right)] or [str])."""
    story = [Paragraph(kicker, S["kicker"]), Paragraph(title, S["title"]), Paragraph(intro, S["body"]), Spacer(1, 6)]
    for heading, rows in sections:
        story.append(Paragraph(heading, S["h2"]))
        if rows and isinstance(rows[0], tuple):
            t = Table([[Paragraph(f"<b>{inline(a)}</b>", S["body"]), Paragraph(inline(b), S["body"])] for a, b in rows],
                      colWidths=[52 * mm, 118 * mm])
            t.setStyle(TableStyle([("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.white, LIGHT]), ("VALIGN", (0, 0), (-1, -1), "TOP"),
                                   ("TOPPADDING", (0, 0), (-1, -1), 3), ("BOTTOMPADDING", (0, 0), (-1, -1), 1)]))
            story.append(t)
        else:
            story.append(Table([[Paragraph("☐", ParagraphStyle("box", parent=S["body"], fontSize=13)), Paragraph(inline(r), S["body"])] for r in rows],
                               colWidths=[9 * mm, 161 * mm], style=[("VALIGN", (0, 0), (-1, -1), "TOP")]))
    build_pdf(path, story, label, title)


def extras_intro_computers(d):
    label = "Introduction to Computers"
    sheet_pdf(d / "computer-basics-cheat-sheet.pdf", "CHEAT SHEET", "Computer Basics", "The essentials from this course on one page — keep it next to your computer.", [
        ("The four core operations", [("Input", "Receiving data — keyboard, mouse, microphone, scanner"), ("Processing", "The CPU follows instructions and works on the data"),
                                      ("Storage", "Saving data — RAM (temporary), HDD/SSD (permanent)"), ("Output", "Showing results — monitor, printer, speakers")]),
        ("Storage units", [("Bit", "A single 0 or 1"), ("Byte", "8 bits — about one character of text"), ("Kilobyte (KB)", "1,024 bytes"),
                           ("Megabyte (MB)", "1,024 KB — a photo is a few MB"), ("Gigabyte (GB)", "1,024 MB — RAM and phone storage"), ("Terabyte (TB)", "1,024 GB — large hard drives")]),
        ("Everyday Windows shortcuts", [("Ctrl + C / Ctrl + V", "Copy / paste"), ("Ctrl + X", "Cut"), ("Ctrl + Z / Ctrl + Y", "Undo / redo"), ("Ctrl + S", "Save"),
                                        ("Alt + Tab", "Switch between open programs"), ("Windows + E", "Open File Explorer"), ("Windows + L", "Lock the computer"),
                                        ("Ctrl + Shift + Esc", "Open Task Manager")]),
        ("Staying safe", ["Use a strong, unique password for each account", "Keep Windows and your antivirus updated", "Never open attachments or links you were not expecting",
                          "Back up important files to an external drive or the cloud"]),
    ], label)
    sheet_pdf(d / "practice-worksheet.pdf", "PRACTICE WORKSHEET", "Know Your Computer", "Complete these activities on your own computer. Tick each box when done.", [
        ("Activity 1 — Identify the parts", ["Find the power button, USB ports and headphone jack on your computer", "List three input devices and three output devices you use",
                                            "Open Settings → System → About and write down your processor (CPU) and installed RAM"]),
        ("Activity 2 — Files and folders", ["Create a folder on the Desktop called 'Academy Practice'", "Inside it, create a text file named 'my-notes.txt' and type today's date",
                                            "Copy the file, rename the copy, then move it to Documents", "Delete the copy and restore it from the Recycle Bin"]),
        ("Activity 3 — Storage check", ["Open File Explorer → This PC and note how much free space your main drive has", "Convert that number to MB (multiply GB by 1,024)"]),
        ("Activity 4 — Safety", ["Check that Windows Security shows a green tick", "Run Windows Update and note the date of the last update"]),
    ], label)
    return [
        ("Computer Basics cheat sheet", "Operations, storage units, shortcuts and safety tips on one page.", "computer-basics-cheat-sheet.pdf"),
        ("Practice worksheet", "Hands-on activities to do on your own computer.", "practice-worksheet.pdf"),
    ]


def extras_ms_office(d):
    import docx
    from docx.shared import Pt
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill

    label = "Microsoft Office Basics"
    sheet_pdf(d / "office-shortcuts-cheat-sheet.pdf", "CHEAT SHEET", "Microsoft Office Shortcuts", "Shortcuts that work in Word, Excel and PowerPoint, plus a few for each program.", [
        ("Everywhere", [("Ctrl + N / O / S", "New / open / save"), ("Ctrl + P", "Print"), ("Ctrl + B / I / U", "Bold / italic / underline"),
                        ("Ctrl + Z / Y", "Undo / redo"), ("Ctrl + F", "Find"), ("F7", "Spelling & grammar check")]),
        ("Word", [("Ctrl + E / L / R", "Centre / left / right align"), ("Ctrl + Enter", "Page break"), ("Ctrl + ] / [", "Bigger / smaller font")]),
        ("Excel", [("=SUM(A1:A10)", "Add up a range"), ("=AVERAGE(B2:B9)", "Average of a range"), ("=MAX() / =MIN()", "Highest / lowest value"),
                   ("Ctrl + Arrow", "Jump to the edge of your data"), ("F4", "Lock a cell reference ($A$1)"), ("Alt + =", "AutoSum")]),
        ("PowerPoint", [("Ctrl + M", "New slide"), ("F5", "Start from the first slide"), ("Shift + F5", "Start from the current slide"), ("B / W", "Black / white screen during a show")]),
    ], label)

    doc = docx.Document()
    doc.styles["Normal"].font.name = "Calibri"
    doc.styles["Normal"].font.size = Pt(11)
    for line in [
        "PRACTICE TASK: Format this letter using what you learned in the Word module. 1) Make the company name bold and 16pt. "
        "2) Right-align the date. 3) Turn the three services into a bulleted list. 4) Insert a 3×3 table of prices. 5) Save it as a PDF.",
        "", "Camluk Technologies", "info@camluk.co.zw", "", date.today().strftime("%d %B %Y"), "", "Dear Customer,", "",
        "Thank you for your interest in our services. We would like to tell you about three services that can help your business.",
        "IT support for your office computers", "Professional website design", "Training for your staff in Microsoft Office", "",
        "Please contact us to book a free consultation. We look forward to working with you.", "", "Kind regards,", "", "The Camluk Team",
    ]:
        doc.add_paragraph(line)
    doc.save(d / "word-practice-letter.docx")

    wb = Workbook()
    ws = wb.active
    ws.title = "Sales"
    ws.append(["Practice: fill in the Total column with a formula, add a TOTAL row with =SUM, find the best month with =MAX, then insert a column chart."])
    ws.append([])
    ws.append(["Month", "Laptops", "Printers", "Accessories", "Total"])
    for row in [["January", 12, 5, 40], ["February", 9, 7, 35], ["March", 15, 4, 52], ["April", 11, 6, 47], ["May", 18, 9, 60], ["June", 14, 8, 55]]:
        ws.append(row + [None])
    for c in ws[3]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = PatternFill("solid", fgColor="0F1929")
    ws.column_dimensions["A"].width = 14
    for col in "BCDE":
        ws.column_dimensions[col].width = 13
    wb.save(d / "excel-practice-sales.xlsx")
    return [
        ("Office shortcuts cheat sheet", "The most useful shortcuts for Word, Excel and PowerPoint.", "office-shortcuts-cheat-sheet.pdf"),
        ("Word practice letter", "An unformatted letter to practise formatting, lists and tables.", "word-practice-letter.docx"),
        ("Excel practice workbook", "Monthly sales data to practise SUM, AVERAGE, MAX and charts.", "excel-practice-sales.xlsx"),
    ]


def extras_pc_repairs(d):
    label = "PC Repairs Basics"
    sheet_pdf(d / "workshop-safety-checklist.pdf", "CHECKLIST", "Workshop Safety", "Go through this list before you open any computer.", [
        ("Before you start", ["Shut the computer down and unplug the power cable", "Hold the power button for 5 seconds to drain remaining charge",
                              "Work on a clean, dry, non-carpeted surface", "Wear an anti-static wrist strap clipped to bare metal on the case",
                              "Keep screws in a labelled tray or magnetic mat", "Take photos of cables before disconnecting anything"]),
        ("Never", ["Open a power supply unit — it holds a dangerous charge", "Touch the gold contacts on RAM or expansion cards", "Force a component that does not slide in easily",
                   "Use a household vacuum cleaner inside a PC"]),
    ], label)
    sheet_pdf(d / "troubleshooting-checklist.pdf", "CHECKLIST", "PC Troubleshooting", "Work from the simplest cause to the most complex. Record what you tried.", [
        ("No power", ["Is the wall socket working? Test with another device", "Is the PSU switch on the back set to ON?", "Reseat the 24-pin and CPU power cables",
                      "Try a known-good power supply"]),
        ("Powers on, no display", ["Is the monitor on and set to the right input?", "Plug the cable into the graphics card, not the motherboard (if a card is fitted)",
                                   "Reseat the RAM — try one stick at a time", "Listen for beep codes and look them up for your motherboard"]),
        ("Slow or freezing", ["Check Task Manager for programs using high CPU, memory or disk", "Check free storage space (keep at least 15% free)",
                              "Run a malware scan", "Check drive health (SMART status)", "Clean dust from fans and heatsinks"]),
        ("Will not boot into Windows", ["Check the boot order in BIOS/UEFI", "Remove USB drives and try again", "Run Startup Repair from Windows recovery",
                                        "Test the drive in another computer"]),
        ("Job record", [("Customer / device", "________________________________"), ("Fault reported", "________________________________"),
                        ("Tests done", "________________________________"), ("Fix applied", "________________________________")]),
    ], label)
    return [
        ("Workshop safety checklist", "ESD and safety steps to follow before opening a PC.", "workshop-safety-checklist.pdf"),
        ("Troubleshooting checklist", "Step-by-step checks for common faults, with a job record.", "troubleshooting-checklist.pdf"),
    ]


def extras_webdev(d):
    label = "Introduction to Web Development"
    sheet_pdf(d / "html-css-js-cheat-sheet.pdf", "CHEAT SHEET", "HTML, CSS & JavaScript", "The building blocks you use most often.", [
        ("HTML", [("<h1> … <h6>", "Headings, most to least important"), ("<p>", "Paragraph"), ('<a href="…">', "Link"), ('<img src="…" alt="…">', "Image (always add alt text)"),
                  ("<ul> / <ol> / <li>", "Bulleted / numbered list and its items"), ("<div> / <section>", "Group content"), ('<form> <input> <button>', "Forms and user input")]),
        ("CSS", [("selector { property: value; }", "The shape of every CSS rule"), (".card / #main", "Class / ID selectors"), ("margin / padding", "Space outside / inside an element"),
                 ("display: flex;", "Lay children out in a row or column"), ("@media (min-width: 768px)", "Styles for wider screens"), ("box-sizing: border-box;", "Include padding in width")]),
        ("JavaScript", [("const / let", "Declare a value that never / can change"), ("function name() { }", "Reusable block of code"), ('document.querySelector("#id")', "Find an element"),
                        ('el.addEventListener("click", fn)', "Run code when something happens"), ("console.log(value)", "Print to the browser console (F12)")]),
    ], label)
    files = {
        "starter-website/index.html": """<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My First Website</title>
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <!-- TASK 1: change the heading to your name -->
    <header>
      <h1>Your Name</h1>
      <p>Aspiring web developer · Camluk Academy</p>
    </header>

    <main>
      <!-- TASK 2: write three sentences about yourself -->
      <section>
        <h2>About me</h2>
        <p>Write about yourself here.</p>
      </section>

      <!-- TASK 3: add three skills as list items -->
      <section>
        <h2>Skills</h2>
        <ul class="skills">
          <li>HTML</li>
        </ul>
      </section>

      <button id="greet">Say hello</button>
    </main>

    <script src="script.js"></script>
  </body>
</html>
""",
        "starter-website/style.css": """/* TASK 4: change --brand to your favourite colour */
:root { --brand: #ff6600; }

* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  line-height: 1.6;
  color: #1f2937;
}

header {
  background: var(--brand);
  color: white;
  padding: 48px 24px;
  text-align: center;
}

main { max-width: 720px; margin: 0 auto; padding: 24px; }

/* TASK 5: use flexbox to show the skills side by side */
.skills { padding: 0; list-style: none; }

button {
  background: var(--brand);
  color: white;
  border: 0;
  padding: 12px 20px;
  border-radius: 8px;
  cursor: pointer;
}

/* TASK 6: add a media query that makes the header text bigger on wide screens */
""",
        "starter-website/script.js": """// TASK 7: change the message, then make the button change colour when clicked
const button = document.querySelector("#greet");

button.addEventListener("click", () => {
  alert("Hello from Camluk Academy!");
});
""",
        "starter-website/README.txt": """Camluk Academy — Starter Website

1. Unzip this folder.
2. Open the folder in Visual Studio Code.
3. Right-click index.html and choose "Open with Live Server" (or double-click it to open in your browser).
4. Work through TASK 1 to TASK 7 in the comments of index.html, style.css and script.js.
""",
    }
    with zipfile.ZipFile(d / "starter-website.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for name, text in files.items():
            z.writestr(name, text)
    return [
        ("HTML, CSS & JS cheat sheet", "Tags, selectors and JavaScript basics on one page.", "html-css-js-cheat-sheet.pdf"),
        ("Starter website project", "A ready-made website with seven tasks to complete as you learn.", "starter-website.zip"),
    ]


EXTRAS = {
    "intro-to-computers": extras_intro_computers,
    "ms-office-basics": extras_ms_office,
    "pc-repairs-basics": extras_pc_repairs,
    "intro-to-webdev": extras_webdev,
}


def human_size(n):
    return f"{n / 1024:.0f} KB" if n < 1024 * 1024 else f"{n / 1024 / 1024:.1f} MB"


def main():
    courses = json.loads(subprocess.check_output(["node", "scripts/export-courses.mjs"], cwd=ROOT))
    manifest = {}
    for c in courses:
        d = OUT / c["id"]
        (d / "lessons").mkdir(parents=True, exist_ok=True)
        lessons = {}
        for m in c["modules"]:
            for lsn in m["lessons"]:
                p = d / "lessons" / f"{lsn['id']}.pdf"
                lesson_pdf(c, m, lsn, p)
                lessons[lsn["id"]] = {"href": f"/resources/{c['id']}/lessons/{p.name}", "size": human_size(p.stat().st_size)}
        wb = d / f"{c['id']}-workbook.pdf"
        workbook_pdf(c, wb)
        files = [("Course workbook", "Every lesson in one PDF, with review questions for each module.", wb.name)]
        files += EXTRAS.get(c["id"], lambda _d: [])(d)
        manifest[c["id"]] = {
            "lessons": lessons,
            "course": [{"title": t, "description": desc, "href": f"/resources/{c['id']}/{f}",
                        "type": f.rsplit(".", 1)[-1].upper(), "size": human_size((d / f).stat().st_size)} for t, desc, f in files],
        }
        print(f"{c['id']}: {len(lessons)} lesson PDFs, {len(files)} course files")
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"wrote {MANIFEST.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
