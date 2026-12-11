"""Galvanising / painting per section from Tekla's "Assembly List" per section (and the grating lists).

    python galv_paint.py <folder with the Assembly List PDFs> <out.xlsx> [job title]

Sheets: Summary (per section and finish: pieces, kg, m2) - Galvanising and Painting (every mark, ready to fill the
PO, the date it went and the date it came back) - Grating (grating and tread lists, per section).
Weight and area in Tekla's lists are per piece: totals here are qty x each (they match the list's own total).
Finish words as Tekla writes them: GALVANIZED, PAINTED; anything else (ZAM, WA253MPG...) is listed in the summary
only (bought pre-finished, not sent out).
"""
import collections, glob, os, re, subprocess, sys

ROW = re.compile(r"\s*(\S+/\S+)\s+(\d+)\s+(\S+)\s+([\d.]+)\s+([\d.]+)\s+(\S.*?)\s*$")
GROW = re.compile(r"\s*(\S+/\S+)\s+(\d+)\s+(\S+)\s+([\d.]+)\s+([\d.]+)\s*$")
TROW = re.compile(r"\s*(\S+/\S+)\s+(\S+)\s+(\d+)\s+(\S+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$")


def text(pdf):
    return subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True).stdout


def section(name):
    m = re.search(r"Section[\s_-]*(\w+)", name, re.I)
    return f"Section {m.group(1)}" if m else os.path.splitext(name)[0]


def read(folder):
    asm, grat = [], []
    for f in sorted(glob.glob(os.path.join(folder, "**", "*.pdf"), recursive=True)):
        n, t, sec = os.path.basename(f), text(f), section(os.path.basename(f))
        if re.search(r"grating|tread", n, re.I):
            kind = "Tread" if re.search(r"tread", n, re.I) else "Grating"
            for l in t.splitlines():
                r = TROW.match(l) if kind == "Tread" else GROW.match(l)
                if not r: continue
                if kind == "Tread": grat.append(dict(sec=sec, kind=kind, mark=r[1], qty=int(r[3]), prof=r[2], m2=float(r[6]), kg=float(r[7])))
                else: grat.append(dict(sec=sec, kind=kind, mark=r[1], qty=int(r[2]), prof=r[3], m2=float(r[4]), kg=float(r[5])))
        else:
            for l in t.splitlines():
                r = ROW.match(l)
                if r: asm.append(dict(sec=sec, mark=r[1], qty=int(r[2]), prof=r[3], m2=float(r[4]), kg=float(r[5]), fin=r[6].strip().upper()))
    return asm, grat


def write(asm, grat, path, title=""):
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Border, Side
    G, CH, LG = "19D42F", "5C5C5B", "EAF7E3"
    thin = Side(style="thin", color=G)
    num = lambda s: [int(x) if x.isdigit() else x.lower() for x in re.split(r"(\d+)", s)]
    secs = sorted({a["sec"] for a in asm} | {g["sec"] for g in grat})
    wb = Workbook(); ws = wb.active; ws.title = "Summary"

    def head(ws, row):
        for c in ws[row]:
            c.font = Font(name="Calibri", bold=True, color=CH); c.fill = PatternFill("solid", fgColor=LG); c.border = Border(top=thin, bottom=thin)

    def title_(ws, t):
        ws["A1"] = t; ws["A1"].font = Font(name="Calibri", bold=True, size=14, color=CH); ws.append([])

    def body(ws, start):
        for row in ws.iter_rows(min_row=start):
            for c in row:
                if c.font is None or not c.font.bold: c.font = Font(name="Calibri", color=CH)

    title_(ws, f"{title} - galvanising and painting per section (from Tekla's Assembly Lists)")
    fins = sorted({a["fin"] for a in asm}, key=lambda f: (f not in ("GALVANIZED", "PAINTED"), f))
    ws.append(["Section", "Finish", "Marks", "Pieces", "Weight (kg)", "Area (m2)", "Goes to"])
    head(ws, 3)
    to = {"GALVANIZED": "Galvaniser (Korvest) - then straight to site", "PAINTED": "Painter (Able Blasting)"}
    for s in secs:
        for f in fins:
            rs = [a for a in asm if a["sec"] == s and a["fin"] == f]
            if rs: ws.append([s, f, len(rs), sum(a["qty"] for a in rs), round(sum(a["kg"] * a["qty"] for a in rs), 1), round(sum(a["m2"] * a["qty"] for a in rs), 1), to.get(f, "Bought finished - not sent out")])
    ws.append([])
    for f in fins:
        rs = [a for a in asm if a["fin"] == f]
        ws.append(["All sections", f, len(rs), sum(a["qty"] for a in rs), round(sum(a["kg"] * a["qty"] for a in rs), 1), round(sum(a["m2"] * a["qty"] for a in rs), 1), to.get(f, "Bought finished - not sent out")])
        for c in ws[ws.max_row]: c.font = Font(name="Calibri", bold=True, color=CH)
    body(ws, 4)
    for col, w in zip("ABCDEFG", (14, 14, 8, 8, 12, 10, 40)): ws.column_dimensions[col].width = w

    for f, nm in (("GALVANIZED", "Galvanising"), ("PAINTED", "Painting")):
        rs = sorted((a for a in asm if a["fin"] == f), key=lambda a: (a["sec"], num(a["mark"])))
        if not rs: continue
        w2 = wb.create_sheet(nm); title_(w2, f"{title} - {nm.lower()}: every mark per section")
        w2.append(["Section", "Mark", "Qty", "Profile", "Each (kg)", "Total (kg)", "Total (m2)", "PO", "Sent (date)", "Back / at site (date)"])
        head(w2, 3)
        for a in rs: w2.append([a["sec"], a["mark"], a["qty"], a["prof"], a["kg"], round(a["kg"] * a["qty"], 1), round(a["m2"] * a["qty"], 2), None, None, None])
        body(w2, 4)
        for col, w in zip("ABCDEFGHIJ", (12, 12, 6, 18, 10, 11, 10, 10, 12, 18)): w2.column_dimensions[col].width = w
        w2.freeze_panes = "A4"

    if grat:
        w3 = wb.create_sheet("Grating"); title_(w3, f"{title} - grating and treads per section (see the shop drawing for the grating type)")
        w3.append(["Section", "Type", "Mark", "Qty", "Profile", "Each (kg)", "Total (kg)", "Total (m2)"]); head(w3, 3)
        for g in sorted(grat, key=lambda g: (g["sec"], g["kind"], num(g["mark"]))): w3.append([g["sec"], g["kind"], g["mark"], g["qty"], g["prof"], g["kg"], round(g["kg"] * g["qty"], 1), round(g["m2"] * g["qty"], 2)])
        body(w3, 4)
        for col, w in zip("ABCDEFG", (12, 9, 10, 6, 16, 12, 10)): w3.column_dimensions[col].width = w
    for s in wb.worksheets: s.sheet_properties.tabColor = G
    wb.save(path)


if __name__ == "__main__":
    asm, grat = read(sys.argv[1])
    write(asm, grat, sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "")
    c = collections.Counter(); k = collections.Counter()
    for a in asm: c[a["fin"]] += a["qty"]; k[a["fin"]] += a["kg"] * a["qty"]
    print(len(asm), "marks;", {f: (c[f], round(k[f])) for f in c}, "| grating rows", len(grat))
