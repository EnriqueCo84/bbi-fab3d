"""Drawings for BBI Fabrication 3D - one page (or a few) per mark, so tapping a piece opens its drawing.

Reads the Tekla drawing PDFs downloaded from BIM 360 (002-Assemblies -> assembly marks, 003-Plates-&-components ->
plate marks), finds the mark of each page (the job model's marks that appear most on the page; a page that shows
several marks equally goes to all of them) and writes a few PDF "books" (under ~6 MB each, so they upload and open
quickly) plus an index: mark -> book file + page numbers. The index goes into the job model (m1227.json) as "dwg".

    python drawings.py <model.json> <bim360 download folder> <out folder> [book prefix, default d<job>]
"""
import collections, glob, json, os, re, sys
import pymupdf

TOK = re.compile(r"[A-Za-z0-9-]+/[A-Za-z0-9]+")
LIMIT = 6_000_000


def title_no(pg):
    """The drawing's own number, read from the title block: the mark right of "DRAWING No." / "ASSEMBLY No." (None if cut, e.g. 2N-CP***)."""
    W = pg.get_text("words")
    for w in W:
        if w[4] not in ("DRAWING", "ASSEMBLY"): continue
        nx = [v for v in W if v[4] == "No." and 0 <= v[0] - w[2] < 6 and abs(v[1] - w[1]) < 3]
        if not nx: continue
        e = nx[0]; y = (e[1] + e[3]) / 2
        c = [v for v in W if TOK.fullmatch(v[4]) and 0 <= v[0] - e[2] < 250 and abs((v[1] + v[3]) / 2 - y) < 14]
        if c: return min(c, key=lambda v: v[0])[4]
    return None


KIND = {}                                                                                 # (file, page) -> "a" assembly drawing / "d" part drawing


def sheet_kind(pg):
    W = [w[4] for w in pg.get_text("words")]
    return "a" if any(W[i] == "ASSEMBLY" and W[i + 1] == "No." for i in range(len(W) - 1)) else "d"


def pages_by_mark(model, root):
    asm = set(model["marks"]); pl = {p["mark"] for p in model.get("plates", [])}
    parts = {k[0] for m in model["marks"].values() for k in m.get("kit", [])}      # fittings too (ab/8 in SP/1): their own drawing
    out = collections.defaultdict(list)
    fs = sorted(glob.glob(os.path.join(root, "**", "*.pdf"), recursive=True))
    rel = lambda f: os.path.relpath(f, root).replace("\\", "/")
    fs.sort(key=lambda f: 0 if re.search(r"(^|/)002-Assemblies/", rel(f)) else 1)      # assemblies first: an assembly with no assembly drawing
    for f in fs:                                                                          # (a clip plate) can then take its single-part drawing
        kind = asm if re.search(r"(^|/)002-Assemblies/", rel(f)) else (pl | (asm - set(out))) if re.search(r"(^|/)003-Plates", rel(f)) else None
        if kind is None: continue
        d = pymupdf.open(f)
        for i, pg in enumerate(d):
            tn = title_no(pg)                                                             # the title block says whose drawing it is: that wins
            if tn and tn in (asm | pl | parts):                                           # (a part drawing lists its assemblies in "In Assembly")
                k = sheet_kind(pg); KIND[(f, i)] = k
                if any(KIND.get(x) == k and x[0] != f for x in out[tn]): continue          # the same sheet again from another folder: once
                if (f, i) not in out[tn]: out[tn].append((f, i))
                continue
            c = collections.Counter(t for t in TOK.findall(pg.get_text()) if t in kind)
            if not c: continue
            top = c.most_common(1)[0][1]
            for mk, n in c.items():
                if n == top: out[mk].append((f, i))
    return out


def build(model_path, root, out_dir, prefix=None):
    model = json.load(open(model_path, encoding="utf-8"))
    prefix = prefix or "d" + str(model.get("job", ""))
    pm = pages_by_mark(model, root)
    os.makedirs(out_dir, exist_ok=True)
    order = [m for m in model["marks"] if m in pm] + [p["mark"] for p in model.get("plates", []) if p["mark"] in pm and p["mark"] not in model["marks"]]
    order += [m for m in pm if m not in order]                                            # part drawings of fittings
    books, index, cur, n, src = [], {}, None, 0, {}

    def close():
        nonlocal cur
        if cur is not None and len(cur):
            fn = f"{prefix}-{len(books) + 1}.pdf"
            cur.save(os.path.join(out_dir, fn), garbage=4, deflate=True)
            books.append(fn)
        cur = None

    for mk in order:
        if cur is None: cur = pymupdf.open(); size = 0
        first = len(cur)
        for f, i in pm[mk]:
            if f not in src: src[f] = pymupdf.open(f)
            cur.insert_pdf(src[f], from_page=i, to_page=i)
        size = len(cur.tobytes(garbage=1)) if len(cur) % 20 == 0 else size
        index[mk] = {"b": len(books), "p": list(range(first + 1, len(cur) + 1)), "k": [KIND.get(x) or sheet_kind(src[x[0]][x[1]]) for x in pm[mk]]}   # k: which sheet is the assembly / the part drawing
        if size > LIMIT: close()
    close()
    for mk in index: index[mk]["b"] = books[index[mk]["b"]]
    model["dwg"] = index
    return model, books


if __name__ == "__main__":
    mp, root, out = sys.argv[1:4]
    model, books = build(mp, root, out, sys.argv[4] if len(sys.argv) > 4 else None)
    json.dump(model, open(os.path.join(out, os.path.basename(mp)), "w"), separators=(",", ":"))
    asm = sum(1 for m in model["marks"] if m in model["dwg"]); pl = sum(1 for p in model.get("plates", []) if p["mark"] in model["dwg"])
    print(f"{asm}/{len(model['marks'])} assembly marks and {pl}/{len(model.get('plates', []))} plates with a drawing; books:",
          ", ".join(f"{b} {os.path.getsize(os.path.join(out, b)) // 1024} KB" for b in books))
