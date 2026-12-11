"""Plasma package per section for a Solid / fabrication job (BBI Fabrication 3D jobs).

From the job model (m1227.json: plates with their quantity per section) and the BIM 360 download
(003-Plates-&-components with the Tekla plate DXFs "p89 - PLATE.dxf"), for every section:
  - every plate cleaned for the plasma with BBI Tools' DXF cleaner, named "<thk>mm - <mark>_CUT.dxf"
    ("AL" after the thickness for aluminium), the mark written on layer MARK (not on aluminium, <= 3 mm or >= 25 mm,
    nor when it does not fit)
  - one spreadsheet: a sheet per section (thickness, grade, mark, qty, size, folds, DXF) + a totals sheet
The cleaned DXF is made once per plate and copied to each section that needs it.

    python plasma_package.py <model.json> <bim360 download> <out folder> <BBI Tools app/tools folder>
"""
import collections, glob, io, contextlib, json, os, re, shutil, sys

MARK_H = 8.0          # text height of the mark (mm)


def dxf_index(root):
    """'p89' -> path of 'p89 - PLATE.dxf' (exact case; the mark without its '/')."""
    out = {}
    for f in glob.glob(os.path.join(root, "**", "*.dxf"), recursive=True):
        if not re.search(r"(^|[\\/])003-Plates", os.path.relpath(f, root)): continue
        k = re.split(r"\s+-\s+", os.path.basename(f)[:-4])[0].strip()
        out.setdefault(k, f)
    return out


def add_mark(path, mark):
    """The mark in the middle of the plate (the point furthest from every edge and hole), if it fits."""
    import ezdxf
    from shapely.geometry import LineString, Polygon
    from shapely.ops import polygonize, unary_union, polylabel
    doc = ezdxf.readfile(path); msp = doc.modelspace(); segs = []
    for e in msp:
        try:
            pts = [(v.x, v.y) for v in ezdxf.path.make_path(e).flattening(0.3)]
        except Exception:
            continue
        if len(pts) > 1: segs.append(LineString(pts))
    polys = sorted(polygonize(unary_union(segs)), key=lambda p: -p.area)
    if not polys: return False
    outer = polys[0]
    holes = [p for p in polys[1:] if outer.contains(p.representative_point())]
    plate = Polygon(outer.exterior.coords, [h.exterior.coords for h in holes]).buffer(0)
    if plate.is_empty: return False
    if plate.geom_type == "MultiPolygon": plate = max(plate.geoms, key=lambda g: g.area)
    c = polylabel(plate, tolerance=0.5)
    w = len(mark) * MARK_H * 0.75
    if plate.exterior.distance(c) < MARK_H * 0.8 or not plate.contains(c.buffer(MARK_H * 0.6)): return False
    if plate.boundary.distance(c) < max(MARK_H * 0.8, w / 2 * 0.6): return False
    if "MARK" not in doc.layers: doc.layers.add("MARK", color=3)
    t = msp.add_text(mark, height=MARK_H, dxfattribs={"layer": "MARK"})
    t.set_placement((c.x, c.y), align=ezdxf.enums.TextEntityAlignment.MIDDLE_CENTER)
    doc.saveas(path)
    return True


def build(model_path, root, out, tools):
    sys.path.insert(0, os.path.join(tools, "dxf_plasma"))
    import clean_dxf_plasma as C
    model = json.load(open(model_path, encoding="utf-8"))
    idx = dxf_index(root)
    work = os.path.join(out, "_cut"); os.makedirs(work, exist_ok=True); os.makedirs(os.path.join(work, "review"), exist_ok=True)
    made, rows = {}, collections.defaultdict(list)
    for p in model.get("plates", []):
        k = p["mark"].replace("/", "")
        al = str(p.get("grade", "")).upper().startswith("ALUM")
        thk = p["thk"]
        name = f"{thk:g}mm{' AL' if al else ''} - {k}_CUT.dxf"
        status = ""
        if k not in idx:
            status = "no DXF in the download"
        else:
            try:
                with contextlib.redirect_stdout(io.StringIO()):
                    r = C.process(idx[k], work, os.path.join(work, "review"))
                src = os.path.join(work, r["output"])
                dst = os.path.join(work, name)
                if os.path.abspath(src) != os.path.abspath(dst): shutil.move(src, dst)
                marked = False
                if not al and 3 < thk < 25:
                    try: marked = add_mark(dst, p["mark"])
                    except Exception: marked = False
                if "CHECK" in (r.get("status") or ""):            # the cleaner is not sure of the shape: kept apart
                    os.makedirs(os.path.join(out, "CHECK"), exist_ok=True); shutil.copy(dst, os.path.join(out, "CHECK", name))
                    status = "CHECK - " + re.sub(r"\s*-\s*CHECK", "", r["status"].split(";")[0])[:90] + " (in the CHECK folder)"
                else:
                    made[p["mark"]] = dst
                    status = "OK" + ("" if marked or al or thk <= 3 or thk >= 25 else " - mark did not fit")
            except Exception as e:
                status = "CHECK - " + str(e)[:80]
        per = dict(p.get("per") or {})
        if p.get("nosec"): per["No section"] = p["nosec"]
        for sec, q in per.items():
            if not q: continue
            rows[sec].append(dict(thk=thk, al=al, grade=p.get("grade", ""), mark=p["mark"], qty=q, size=p.get("size", ""),
                                  folds="yes" if p.get("folded") else "", comp=re.sub(r"^#\d+\s*", "", p.get("comp", "")),
                                  dxf=name if p["mark"] in made else "", status=status))
            if p["mark"] in made:
                d = os.path.join(out, sec); os.makedirs(d, exist_ok=True)
                shutil.copy(made[p["mark"]], os.path.join(d, name))
    return model, rows, made


def write_xlsx(rows, path, job, title):
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Border, Side, Alignment
    G, CH, LG = "19D42F", "5C5C5B", "EAF7E3"
    thin = Side(style="thin", color=G)
    wb = Workbook(); wb.remove(wb.active)
    hdr = ["Thickness", "Grade", "Mark", "Qty", "Size", "Folds", "Part of", "DXF", "Status"]
    num = lambda s: [int(x) if x.isdigit() else x.lower() for x in re.split(r"(\d+)", s)]
    tot = collections.defaultdict(lambda: collections.Counter())
    for sec in sorted(rows, key=lambda s: (s == "No section", s)):
        ws = wb.create_sheet(sec[:31])
        ws["A1"] = f"{job} {title} - {sec} - plates for the plasma"; ws["A1"].font = Font(name="Calibri", bold=True, size=14, color=CH)
        ws.append([])
        ws.append(hdr)
        for c in ws[3]:
            c.font = Font(name="Calibri", bold=True, color=CH); c.fill = PatternFill("solid", fgColor=LG); c.border = Border(bottom=thin, top=thin)
        for r in sorted(rows[sec], key=lambda r: (r["al"], r["thk"], r["grade"], num(r["mark"]))):
            t = f"{r['thk']:g} mm" + (" AL" if r["al"] else "")
            ws.append([t, r["grade"], r["mark"], r["qty"], r["size"], r["folds"], r["comp"], r["dxf"], r["status"]])
            tot[sec][t] += r["qty"]
        for row in ws.iter_rows(min_row=4):
            for c in row: c.font = Font(name="Calibri", color=CH)
        for col, w in zip("ABCDEFGHI", (11, 8, 10, 6, 14, 7, 28, 26, 26)): ws.column_dimensions[col].width = w
        ws.freeze_panes = "A4"; ws.sheet_properties.tabColor = G
    ws = wb.create_sheet("Totals", 0)
    ws["A1"] = f"{job} {title} - plates per section (pieces)"; ws["A1"].font = Font(name="Calibri", bold=True, size=14, color=CH)
    secs = sorted(tot, key=lambda s: (s == "No section", s))
    ths = sorted({t for s in tot for t in tot[s]}, key=lambda t: ("AL" in t, float(t.split()[0])))
    ws.append([]); ws.append(["Thickness"] + secs + ["Total"])
    for c in ws[3]:
        c.font = Font(name="Calibri", bold=True, color=CH); c.fill = PatternFill("solid", fgColor=LG); c.border = Border(bottom=thin, top=thin)
    for t in ths:
        ws.append([t] + [tot[s][t] or None for s in secs] + [sum(tot[s][t] for s in secs)])
    ws.append(["Total"] + [sum(tot[s].values()) for s in secs] + [sum(sum(tot[s].values()) for s in secs)])
    for c in ws[ws.max_row]: c.font = Font(name="Calibri", bold=True, color=CH); c.border = Border(top=thin)
    ws.column_dimensions["A"].width = 12
    for i in range(len(secs) + 1): ws.column_dimensions[chr(66 + i)].width = 12
    ws.sheet_properties.tabColor = G
    wb.save(path)


if __name__ == "__main__":
    mp, root, out, tools = sys.argv[1:5]
    model, rows, made = build(mp, root, out, tools)
    x = os.path.join(out, f"{model.get('job', '')} - plates per section.xlsx")
    write_xlsx(rows, x, model.get("job", ""), model.get("title", ""))
    bad = [r for s in rows.values() for r in s if not r["status"].startswith("OK")]
    print(len(made), "of", len(model.get("plates", [])), "plates cleaned;", {s: sum(r["qty"] for r in v) for s, v in rows.items()},
          "pieces;", len({r["mark"] for r in bad}), "to check:", sorted({(r["mark"], r["status"]) for r in bad})[:20])
