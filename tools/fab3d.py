"""Fabrication 3D for BBI Tools - the pieces the workshop makes, from a Tekla IFC (+ optionally Tekla's
"Assembly List" per section/area as text from the PDFs).

What is tracked:
  - with section lists: every mark in the lists, per section, with the list's quantity
  - without: every welded assembly (steel, 2+ parts besides bolts, not a hold-down set), one section
Geometry is stored ONCE per mark (in the main part's own axes, metres) and each instance carries the 4x4 matrix
of its main part, so a job with thousands of pieces stays small. Each mark also gets a "sig": what the piece is
(each part's name, profile, weight and box in the main part's axes) - to see later if a new model changed it.
"""
import base64, collections, glob, hashlib, json, os, re, sys
import numpy as np, ifcopenshell, ifcopenshell.geom, ifcopenshell.util.placement as UP

def psets(e):
    d = {}
    for r in e.IsDefinedBy or []:
        if r.is_a("IfcRelDefinesByProperties") and r.RelatingPropertyDefinition.is_a("IfcPropertySet"):
            for p in r.RelatingPropertyDefinition.HasProperties:
                if getattr(p, "NominalValue", None) is not None: d[p.Name] = p.NominalValue.wrappedValue
    return d

def material(e):
    for r in e.HasAssociations or []:
        if r.is_a("IfcRelAssociatesMaterial"): return str(getattr(r.RelatingMaterial, "Name", "") or "")
    return ""

def read_lists(folder):
    """Tekla Assembly List PDFs (or their .txt) per section -> {section: {mark: qty}}, in file order."""
    out = {}
    for fn in sorted(glob.glob(os.path.join(folder, "*.pdf")) + glob.glob(os.path.join(folder, "*.txt"))):
        if fn.endswith(".pdf"):
            txt = fn[:-4] + ".txt"
            if not os.path.exists(txt): os.system(f'pdftotext -layout "{fn}" "{txt}"')
            if txt in glob.glob(os.path.join(folder, "*.txt")) and fn[:-4] + ".txt" != txt: continue
            fn = txt
        m = re.search(r"Section[\s_-]*(\w+)", os.path.basename(fn), re.I)
        if not m and "bracing" in open(fn, errors="replace").read(3000).lower():   # Tekla bracing list: the whole job
            q = out.setdefault("*", {})
            for l in open(fn, errors="replace"):
                r = re.match(r"\s*(\S+/\d+)\s+.+?\s+(\d+)\s+\S+\s+\d+\s+[\d.]+\s+[\d.]+\s*$", l)
                if r: q[r[1]] = q.get(r[1], 0) + int(r[2])
            continue
        sec = f"Section {m.group(1)}" if m else os.path.splitext(os.path.basename(fn))[0]
        if sec in out: continue
        q = {}
        for l in open(fn, errors="replace"):
            r = re.match(r"\s*(\S+/\S+)\s+(\d+)\s+\S+\s+[\d.]+\s+[\d.]+", l)
            if r: q[r[1]] = q.get(r[1], 0) + int(r[2])
        out[sec] = q
    return out

BAR = re.compile(r"^(UB|UC|PFC|EA|UEA|RHS|SHS|CHS|TFB|WB|WC|C|Z)\d", re.I)   # sections bought in lengths (C/Z made to length); plates and flat bar are cut here

def nice(name):
    n = str(name or "").replace("_", " ").strip().lower()
    return n[:1].upper() + n[1:] if n else "Other"

def build(path, job="", title="", lists=None):
    f = ifcopenshell.open(path)
    S = ifcopenshell.geom.settings(); S.set(S.USE_WORLD_COORDS, True)
    def mesh(e):
        try: sh = ifcopenshell.geom.create_shape(S, e)
        except Exception: return None
        v = np.array(sh.geometry.verts, dtype=np.float64).reshape(-1, 3); fc = np.array(sh.geometry.faces, dtype=np.int64).reshape(-1, 3)
        return (v, fc) if len(fc) else None
    # every assembly: its mark, parts, main part and where it is
    asm = []
    for a in f.by_type("IfcElementAssembly"):
        parts = [p for r in a.IsDecomposedBy or [] for p in r.RelatedObjects if not p.is_a("IfcMechanicalFastener")]
        if not parts: continue
        d = psets(a)
        main = next((p for p in parts if str(p.Name) == str(a.Name)), parts[0])
        Mm = UP.get_local_placement(main.ObjectPlacement)           # mm
        c = np.mean([UP.get_local_placement(p.ObjectPlacement)[:3, 3] for p in parts], 0)
        raw = str(d.get("ASSEMBLY_POS") or "")
        asm.append(dict(e=a, guid=a.GlobalId, mark=raw.replace("(?)", "").strip(), old=raw.endswith("(?)"), name=str(a.Name or ""), parts=parts,
                        main=main, M=Mm, c=c, kg=round(float(d.get("Assembly/Cast unit weight") or 0), 1),
                        L=round(float(d.get("LENGTH") or 0)), pos=str(d.get("Assembly/Cast unit position code") or d.get("ASSEMBLY_POSITION_CODE") or ""), steel=material(main).upper().startswith("STEEL"), alu="ALUMIN" in material(main).upper()))   # the main part decides: a steel stair with aluminium steps is steel
    lists = dict(lists or {}); extra = lists.pop("*", {}); secm = set()         # whole-job lists (bracing): each piece goes to its nearest section
    if lists:
        secm = {m for q in lists.values() for m in q}
        for x in asm:                                                # steel in the model but in no list (stairs, handrails, gates...): kept too, each piece in its nearest section
            if (x["steel"] or (x["alu"] and len(x["parts"]) >= 2)) and x["mark"] and "ANCHOR" not in x["name"].upper() and x["mark"] not in secm: extra[x["mark"]] = extra.get(x["mark"], 0) + 1   # aluminium stairs too
        want = secm | set(extra)
        track = [x for x in asm if x["mark"] in want]
    else:
        track = [x for x in asm if x["steel"] and "ANCHOR" not in x["name"].upper() and len(x["parts"]) >= 2]
        lists = {"": collections.Counter(x["mark"] for x in track)}
    # one mesh per mark, in the main part's axes
    marks, by, lcs = {}, collections.defaultdict(list), {}
    for x in track: by[x["mark"]].append(x)
    for mk, xs in by.items():
        x = xs[0]; inv = np.linalg.inv(x["M"])
        V, F, o, sig, pp, nf, bar, br, kit = [], [], 0, [], collections.defaultdict(list), 0, [], [], collections.Counter()
        for p in x["parts"]:
            m = mesh(p)
            if not m: continue
            ps = psets(p); prf = str(p.Description or p.ObjectType or "")
            if BAR.match(prf):                                       # a part cut from a bought steel length (UB, PFC, EA...): what gets ordered
                bar.append([prf, round(float(ps.get("Length") or 0)), material(p).split("/")[-1]]); br += [nf * 3, len(m[1]) * 3]
            ref = str(ps.get("Reference") or "").replace("(?)", "").strip()
            kit[(ref, prf, round(float(ps.get("Length") or 0)), material(p).split("/")[-1])] += 1   # what it takes to make one           # the part's own mark (p/242): to light up one plate
            if ref: pp[ref] += [nf * 3, len(m[1]) * 3]
            nf += len(m[1])
            v = (np.c_[m[0] * 1000, np.ones(len(m[0]))] @ inv.T)[:, :3]          # world mm -> main part axes mm
            V.append(v / 1000); F.append(m[1] + o); o += len(v)
            sig.append((str(p.Name), str(p.Description or p.ObjectType or ""), round(float(psets(p).get("Weight") or 0), 1),
                        tuple(int(round(t / 5)) for t in np.r_[v.min(0), v.max(0)])))
        if not V: continue
        V = np.vstack(V).astype(np.float32); F = np.vstack(F).astype(np.uint32)
        lcs[mk] = (V.min(0) + V.max(0)) * 500.0                                         # middle of the piece, main part axes mm
        main = x["main"]
        marks[mk] = dict(name=x["name"], group=nice(x["name"]), prof=str(main.Description or main.ObjectType or ""),
                         kg=x["kg"], L=x["L"], n=len(x["parts"]),
                         sig=hashlib.sha1(json.dumps(sorted(sig)).encode()).hexdigest()[:12],
                         v=base64.b64encode(V.tobytes()).decode(), f=base64.b64encode(F.tobytes()).decode(),
                         pp=dict(pp), bar=bar, br=br,
                         kit=sorted([[*k, n] for k, n in kit.items()], key=lambda r: (not BAR.match(r[1]), [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", r[0])])))                                # part mark -> [index start, index count, ...]
    track = [x for x in track if x["mark"] in marks]
    for x in track: x["c"] = (x["M"] @ np.r_[lcs[x["mark"]], 1.0])[:3]              # where the piece really is (its middle, not the end it is placed from)
    # which section each piece is in: the area of the marks that are only in one section, then each mark's
    # instances shared out to match the list's quantities (the nearest ones first)
    secs = list(lists)
    only = collections.defaultdict(list)
    for x in track:
        s = [s for s in secs if x["mark"] in lists[s]]
        if len(s) == 1: only[s[0]].append(x["c"])
    pts = {s: np.array(only[s])[:, :2] for s in secs if only[s]}   # distance to the nearest piece that is only in that section (a box was thrown out by one stray piece)
    def dist(c, s):                                                  # mean distance to the 30 nearest: one stray piece does not pull a section
        if s not in pts: return 1e12
        d = np.sort(np.linalg.norm(pts[s] - np.asarray(c)[:2], axis=1)); return float(d[:30].mean())
    gtok = lambda x: [t for t in re.split(r"[/\s-]+", x.get("pos", "")) if t]                     # grid lines in Tekla's position code (13/G-H)
    gcnt = collections.defaultdict(collections.Counter)
    for x in track:
        sx = [q for q in secs if x["mark"] in lists[q]]
        if len(sx) == 1:
            for t in gtok(x): gcnt[t][sx[0]] += 1
    def cost(x, s):                                                  # far, or on grid lines that belong to another section
        ts = [t for t in gtok(x) if sum(gcnt[t].values()) >= 5]
        g = np.mean([gcnt[t][s] / sum(gcnt[t].values()) for t in ts]) if ts else 0.5
        return dist(x["c"], s) + 3000 * (1 - g)
    lines, moved = collections.OrderedDict(), [0]
    for mk, xs in by.items():
        if mk in extra and mk not in secm and mk in marks:
            for x in xs:
                s = min(secs, key=lambda q: dist(x["c"], q)); lists[s][mk] = lists[s].get(mk, 0) + 1; lines.setdefault((s, mk), []).append(x)
    for mk, xs in by.items():
        if mk not in marks or (mk in extra and mk not in secm): continue
        need = {s: lists[s].get(mk, 0) for s in secs if lists[s].get(mk)}
        from scipy.optimize import linear_sum_assignment             # each list quantity filled with the pieces that fit it best, all together (not one by one)
        cols = [s for s in need for _ in range(need[s])]; took = set()
        if cols:
            dd = {(i, s): cost(x, s) for i, x in enumerate(xs) for s in need}
            r_, c_ = linear_sum_assignment(np.array([[dd[(i, s)] for s in cols] for i in range(len(xs))]))
            # 2nd pass: next to a piece of the same mark turned the same way (same roof slope, same wall) that went to that section.
            # Ridge purlins half a metre apart on each side of the ridge go with their own side.
            a1 = [None] * len(xs)
            for i, j in zip(r_, c_): a1[i] = cols[j]
            P = np.array([x["c"][:2] for x in xs]); og = [tuple(np.round(x["M"][:3, :3], 1).ravel()) for x in xs]
            D = np.linalg.norm(P[:, None] - P[None], axis=2); D[np.array([[a != b for b in og] for a in og])] = np.inf; D[D < 200] = np.inf   # itself and its twin at the same spot
            base = dict(dd)
            for _ in range(2):
                for s in need:
                    msk = np.array([a == s for a in a1])
                    nn = np.minimum(np.sort(D[:, msk], axis=1)[:, :3], 5000.0).mean(1) if msk.any() else np.full(len(xs), 5000.0)   # its 3 nearest of that section
                    for i in range(len(xs)): dd[(i, s)] = base[(i, s)] + float(nn[i])
                r_, c_ = linear_sum_assignment(np.array([[dd[(i, s)] for s in cols] for i in range(len(xs))]))
                for i, j in zip(r_, c_): a1[i] = cols[j]
            for i, j in sorted(zip(r_, c_)):
                s = cols[j]; took.add(i); lines.setdefault((s, mk), []).append(xs[i])
                if s != min(need, key=lambda q: dd[(i, q)]): moved[0] += 1
        for i, x in enumerate(xs):                                   # more in the model than in the lists
            if i not in took: lines.setdefault((min(secs, key=lambda s: dist(x["c"], s)), mk), []).append(x)
    allc = np.array([x["M"][:3, 3] for x in track]); lo = allc.min(0) - 2000
    out_lines = []
    for (s, mk), xs in lines.items():
        out_lines.append(dict(sec=s, mark=mk, qty=lists[s].get(mk, 0), guids=[x["guid"] for x in xs],
                              inst=[[round(float(t), 4) for t in np.r_[(x["M"][:3, :3]).T.ravel(), (x["M"][:3, 3] - lo) / 1000]] for x in xs]))
    have = {(l["sec"], l["mark"]): len(l["guids"]) for l in out_lines}
    missing = [dict(sec=s, mark=m, qty=q, model=have.get((s, m), 0)) for s in secs for m, q in lists[s].items() if have.get((s, m), 0) < q]
    grp_kg = collections.Counter()
    for l in out_lines: grp_kg[marks[l["mark"]]["group"]] += marks[l["mark"]]["kg"] * len(l["guids"])
    srt = lambda m: [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", m)]
    order = [g for g, _ in grp_kg.most_common()]
    out_lines.sort(key=lambda l: (secs.index(l["sec"]), order.index(marks[l["mark"]]["group"]), srt(l["mark"])))
    tracked = {x["guid"] for x in track}
    other = collections.Counter(nice(x["name"]) for x in asm if x["steel"] and x["guid"] not in tracked)
    hdr = open(path, errors='replace').read(4000); md = re.search(r"FILE_NAME\('[^']*','([^']+)'", hdr)
    return dict(job=job, title=title, modelDate=md.group(1) if md else '', sections=secs, marks=marks, lines=out_lines, missing=missing,
                renumber=sorted({x["mark"] for x in track if x["old"]}, key=lambda m: [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", m)]),
                other=[[k, v] for k, v in sorted(other.items())] if len(secs) > 1 else [], moved=moved[0] if len(secs) > 1 else 0,
                model=os.path.basename(path))

if __name__ == "__main__":
    ifc, out, job, title = sys.argv[1:5]
    m = build(ifc, job, title, read_lists(sys.argv[5]) if len(sys.argv) > 5 else None)
    json.dump(m, open(out, "w"), separators=(",", ":"))
    print(len(m["marks"]), "marks", len(m["lines"]), "lines", sum(len(l["guids"]) for l in m["lines"]), "pieces",
          "missing", m["missing"][:30], "renumber", m["renumber"], "moved", m["moved"], "other", m["other"], os.path.getsize(out) // 1024, "KB")
