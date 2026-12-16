"""Add the end-cut angles of each beamline piece to a job model (m<job>.json -> nc[pm].ang = [web start, web end, flange start, flange end]),
read from the raw NC files (nc<job>.json, DSTV ST block). The app warns when one is over the saw's 45 deg.
  python tools/nc_angles.py m1227.json nc1227.json"""
import json, sys

def angles(text):
    L = text.split("\n"); i = L.index("ST")
    h = [y.strip() for y in L[i + 1:] if not y.startswith("**")][:20]
    try: return [float(z) for z in h[16:20]]
    except (ValueError, IndexError): return None

if __name__ == "__main__":
    mp, rp = sys.argv[1:3]
    m, raw = json.load(open(mp, encoding="utf-8")), json.load(open(rp, encoding="utf-8"))
    n = 0
    for pm, v in raw.items():
        a = angles(v.get("t", ""))
        if a is None or pm not in m.get("nc", {}): continue
        m["nc"][pm]["ang"] = a; n += 1
    open(mp, "w", encoding="utf-8").write(json.dumps(m, separators=(",", ":")))
    print(n, "pieces;", [pm for pm in m["nc"] if max(map(abs, m["nc"][pm].get("ang") or [0])) > 45])
