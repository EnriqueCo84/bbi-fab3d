"""Build demo/index.html from tools/base.html (the app as it was before the demo work, v102): the same app, plus a home screen of tiles (what each person sees),
the beamline as a simple list, and its own rows in the list ("demo-<job>__..."), so the real app and its data
are never touched. Run again after changing tools/base.html or the demo files:  python tools/make_demo.py
  python tools/make_demo.py --live v103  ->  index.html, the real app: the same features, its real rows, no demo banner
  (change tools/base.html, never index.html by hand: index.html is made from it)"""
import pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
LIVE = "--live" in sys.argv
s = (root / "tools" / "base.html").read_text(encoding="utf-8")


def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:80])
    s = s.replace(a, b)


def drep(a, b, n=1):                                           # only in the demo
    if not LIVE: rep(a, b, n)


if LIVE:
    V = sys.argv[sys.argv.index("--live") + 1]
    rep('const VER = "v102";', 'const VER = "' + V + '";'); rep('<p style="font-size:12px;margin-top:18px">v102</p>', '<p style="font-size:12px;margin-top:18px">' + V + '</p>')


drep('<head>\n', '<head>\n<base href="../">\n')
rep('if (!BLRE.test(pf) && !ncOf(pm)) return; if (/^[CZ]\\d/i.test(pf)) return;', 'if (!BLRE.test(pf) && !ncOf(pm)) return; if (/^(CC|[CZ])\\d/i.test(pf)) return;   // C and Z: cut in the plasma sector')
drep('${secTag ? `<span>${esc(l.sec)}</span>` : ""}</div>', '${secTag ? `<span>${esc(l.sec)}</span>` : ""}${asmInList(l)}</div>')   # Assemblies: its steel is in the Steel to order list
drep('<title>BBI Fabrication 3D</title>', '<title>BBI Fabrication · DEMO</title>')
# its own rows: reads the real ones as a starting point, writes only its own
drep('const title = k[0] === "@" ? "_all__" + k.slice(1) : JOB.job + "__" + k;',
    'const title = k[0] === "@" ? "demo_all__" + k.slice(1) : "demo-" + JOB.job + "__" + k;   // DEMO: its own rows')
drep('''      if (ti.startsWith("_all__")) { idx[ti] = it.id; try { o["@" + ti.slice(6)] = JSON.parse(it.fields.Data || "null"); } catch (e) {} continue; }
      if (!ti.startsWith(job + "__")) continue;
      idx[ti] = it.id; try { o[ti.slice(job.length + 2)] = JSON.parse(it.fields.Data || "null"); } catch (e) {} }''',
    '''      if (ti.startsWith("demo_all__")) { idx[ti] = it.id; try { od["@" + ti.slice(10)] = JSON.parse(it.fields.Data || "null"); } catch (e) {} continue; }
      if (ti.startsWith("_all__")) { try { o["@" + ti.slice(6)] = JSON.parse(it.fields.Data || "null"); } catch (e) {} continue; }
      if (ti.startsWith("demo-" + job + "__")) { idx[ti] = it.id; try { od[ti.slice(job.length + 7)] = JSON.parse(it.fields.Data || "null"); } catch (e) {} continue; }
      if (!ti.startsWith(job + "__")) continue;
      try { o[ti.slice(job.length + 2)] = JSON.parse(it.fields.Data || "null"); } catch (e) {} }''')
drep("  const job = JOB.job, o = {}, idx = {};", "  const job = JOB.job, o = {}, od = {}, idx = {};")
drep("  if (JOB.job !== job) return;\n  for (const [k, v] of Object.entries(o))", "  if (JOB.job !== job) return; Object.assign(o, od);   // DEMO: what was loaded here wins over the real state\n  for (const [k, v] of Object.entries(o))")
drep('const demoKey = () => "bbi-fab-demo-" + JOB.job;', 'const demoKey = () => "bbi-fab-demo2-" + JOB.job;')

drep('EA: [7.5, 9, 12], UEA: [7.5, 9, 12], RHS:', 'EA: [7.5, 9, 12], UEA: [7.5, 9, 12], UA: [7.5, 9, 12], L: [7.5, 9, 12], RHS:')   # DEMO: unequal angles (UA) and L angles are bought like EA
# home screen + demo banner + a home button in the header
rep('<header>\n  <img src="logo.png" alt="Blackbird Industries">',
    ('' if LIVE else '<div class="dmb">DEMO · '+__import__("datetime").datetime.now(__import__("zoneinfo").ZoneInfo("Australia/Adelaide")).strftime("versión %d/%m %H:%M")+' · what you load here does not change the real app</div>\n')+'<header>\n  <button class="ib hmb" id="hmb" title="Home">⌂</button><img src="logo.png" alt="Blackbird Industries">')
rep('</header>\n', '</header>\n<div class="jtabs" id="jtabs" hidden></div>\n')
rep('<button data-m="mat"></button></div>', '<button data-m="mat"></button><button data-blt="1">Beamline</button></div>')   # DEMO: the beamline as one more tab of the same screen
rep('<div class="blm" id="blm" hidden></div>', '<div class="blm" id="blm" hidden></div><div class="hm" id="hm" hidden></div>')
css = open(root / "tools" / "demo.css", encoding="utf-8").read()
rep("</style>\n", css + "</style>\n")
js = open(root / "tools" / "demo.js", encoding="utf-8").read() + open(root / "tools" / "demo_blmode.js", encoding="utf-8").read() + open(root / "tools" / "demo_cnc.js", encoding="utf-8").read()
rep("async function refresh() {", js + "async function refresh() {")
# open the home screen once the job is loaded (instead of ?bl); closing the beamline goes home
rep('  if (/[?&]bl\\b/.test(location.search)) { openBeam();', '  demoReady(); if (false) { openBeam();')
rep('''    if (a === "x") { closeBeam(); return; }''', '''    if (a === "x") { closeBeam(); homeOpen(); return; }''')
# the beamline as a simple list (replaces the list + 3D layout)
a = s.index("function blRender(keep3d) {"); b = s.index("// ---- the 3D of the NC")
s = s[:a] + open(root / "tools" / "demo_bl.js", encoding="utf-8").read() + s[b:]
# the beamline tab: the same screen, its own list and its own colours
rep("  PLBY = new Map(); for (const p of PLA) if (!p.moved) for (const a of Object.keys(p.asm || {})) { const k = p.sec + \"|\" + a; if (!PLBY.has(k)) PLBY.set(k, []); PLBY.get(k).push(p); }\n",
    "  PLBY = new Map(); for (const p of PLA) if (!p.moved) for (const a of Object.keys(p.asm || {})) { const k = p.sec + \"|\" + a; if (!PLBY.has(k)) PLBY.set(k, []); PLBY.get(k).push(p); }\n  matTop();\n  if (BLMODE) { blList(); paint(); return; }\n  if (MODE === \"mat\" && MATF.st) { matStList(); paint(); return; }\n  if (MODE === \"mat\" && MATSTEP === 1) { matPartsList(); paint(); return; }\n  if (MODE === \"mat\") { matOpt(); paint(); return; }   // DEMO: stage 2, optimise and order   // DEMO: steel tab, what is ordered   // DEMO: beamline tab\n")
rep("  for (const l of LN) { if (BLSEC && l.sec !== BLSEC) continue; const kit = l.m.kit || [];", "  for (const l of LN) { if (BLSEC && l.sec !== BLSEC) continue; if (blSkip(l)) continue; const kit = l.m.kit || [];")   # DEMO: no handrails on the beamline
rep("function blCut(P, n) {", "function blCut(P, n) { if (BLMODE && blCutDemo(P, n)) return;")   # DEMO: keep which piece was cut
rep('if (ref === l.mark || BARRE.test(pf) || !PLRE.test(pf) || have.has(l.sec + "|" + ref)) continue;', 'if ((ref === l.mark && !PLRE.test(pf)) || BARRE.test(pf) || !PLRE.test(pf) || have.has(l.sec + "|" + ref)) continue;   /* DEMO: a plate that is the main part (checker plate, steps, stringers) is a plate too */')
rep('folded: false, fin: false, asm: {}, id: "P__" + lid(l.sec, ref), kit: true}', 'folded: ref === l.mark && /step|stair/i.test(l.m.group || ""), fin: false, asm: {}, id: "P__" + lid(l.sec, ref), kit: true}')
rep('data-to="p" title="${esc(t.mvP)}" aria-label="${esc(t.mvP)}">${PLATE_I}</button>` : "");', 'data-to="p" title="${esc(t.mvP)}" aria-label="${esc(t.mvP)}">${PLATE_I}</button>${buyBtn(gk)}` : "");')   # DEMO: bought / standard
rep("  if (!M) return; const t = T[L];\n  PLA = PL.concat(", "  if (!M) return; const t = T[L]; buyApply();\n  PLA = PL.concat(")
rep("  PLBY = new Map(); for (const p of PLA) if (!p.moved)", "  PLBUY = PLA.filter((p) => !plBought(p) && plBuySelf(p)); PLA = PLA.filter((p) => !plBought(p) && !plBuySelf(p));   // DEMO: plates of bought pieces, and plates bought themselves, are not cut here\n  PLBY = new Map(); for (const p of PLA) if (!p.moved)")
rep('function gOpen(gk, gp) { if (gp) GA[gk] = !!(Q.trim() || HL || filter !== "all" || (sel && gp.some((x) => x.id === sel || (x.mem && x.mem.some((m) => m.id === sel)))));',
    'function gOpen(gk, gp) { if (gp) GA[gk] = !!(Q.trim() || (HL && !sel) || filter !== "all" || (sel && gp.some((x) => x.id === sel || plVid(x) === sel || (x.mem && x.mem.some((m) => m.id === sel)))));')   # DEMO: a piece picked opens only its group
rep("  const d = dwgOf(mark); if (!d) return;\n  pdfView(mark, null, d.p);", "  const d = dwgPick(dwgOf(mark), want); if (!d) return;   // DEMO: one drawing - the assembly one in Assemblies, the part one in Plates\n  pdfView(mark, null, d.p);")
rep('if (Math.abs(p.nc.d[0] - p.len) > 1.5) w.push("len");', 'if (Math.abs(ncLen(p.nc) - p.len) > 1.5) w.push("len");')   # DEMO: angled ends - the NC header length is longer than the piece
rep("  last = before; render(); if (BL) blRender(); if (msg) toast(msg, changes.length > 1);", "  last = before; render(); if (BL) blRender(); if (msg) toast(msg, changes.length > 1); fxPut(changes);")   # DEMO: what changed flashes
rep("function matData() {\n  const by = new Map(), nm = new Set(); MATSEL = new Set(); let np = 0;\n", "function matData() {\n  const by = new Map(), nm = new Set(); MATSEL = new Set(); let np = 0;\n  { const PM = matPartsMap(); for (const [k, n] of MATP) { const e = PM.get(k); if (!e || n <= 0) continue; nm.add(e.pm); np += n; const kk = e.pf + \"|\" + e.gr; if (!by.has(kk)) by.set(kk, {pf: e.pf, gr: e.gr, pcs: [], mk: {}, mq: {}}); const r = by.get(kk);   /* DEMO: steel by piece */\n    for (let i = 0; i < n; i++) r.pcs.push(e.len); (r.mk[e.len] = r.mk[e.len] || new Set()).add(e.pm); r.mq[e.pm] = (r.mq[e.pm] || 0) + n; } }\n  if (false)\n")
rep("    const ch = []; for (const l of LN) if (MATSEL.has(l.id) && l.q - cntOf(l)[1] > 0) { const r = cntRec(l, 1, l.q, now); if (po) r.po = po; ch.push([l.id, r]); }", "    const ch = matOrderParts(po, now);   // DEMO: piece by piece")
rep("function paint() {\n  if (!MAT) return;\n", "function paint() {\n  if (!MAT) return;\n  if (!BLMODE && (SOV.size || BOV.size)) blSelClear(); BLAV = null; FITC = null; legend3d(); camWrap();   // DEMO\n")
rep("  if (!canWrite) { note(T[L].ro); return; }\n  const before = changes.map(", "  if (!canWrite) { note(T[L].ro); return; }\n  if (BLMODE) changes = blMatAfter(changes);   // DEMO: a cut means the steel was here (stock if never ordered)\n  const before = changes.map(")
rep("      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);\n      const hit = ray.intersectObjects(objs.filter", "      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);\n      if (BLMODE) { blTap(ray, e); return; }\n      if (MODE === \"pl\") { plTap(ray); return; }   // DEMO: plates tab\n      if (MODE === \"mat\") { matTap(ray); return; }   // DEMO: steel tab, one bar   // DEMO: beamline tab\n      const hit = ray.intersectObjects(objs.filter")
rep("    me.visible = true;\n    const l = me.userData, s = stage(l)", "    me.visible = true;\n    if (BLMODE) { blPaint1(me, icOff); continue; }   // DEMO: beamline tab\n    if (MODE === \"pl\") { plPaint1(me, icOff); continue; }   // DEMO: plates tab\n    if (MODE === \"mat\") { matPaint1(me, icOff); continue; }   // DEMO: steel tab, ordered or not always shown\n    const l = me.userData, s = stage(l)")
rep('${E.folded ? `<span class="tag">${esc(t.folds)}</span>` : ""}</div>', '${E.folded ? `<span class="tag">${esc(t.folds)}</span>` : ""}${caseDup(E.mark)}</div>')   # marks that only differ in capitals
if LIVE: rep('NAV = {view: "job", tab: "ws"}; canWrite = drole().write;', 'NAV = {view: "job", tab: "ws"};')   # the real app: who can write is the app's own, not the demo roles

# a piece found by search (p/86): drawing + go-to buttons, the piece in purple inside solid assemblies, the section picked stays visible
rep("      FOUND = `<b>${esc(ref)}</b>${kr ? ` · ${esc(kr[1])}` : \"\"} · ${esc(t.goesin)} ${Object.entries(per).map(([a, q]) => `${esc(a)} ×${q}`).join(\", \")}`;",
    "      FOUND = `<b>${esc(ref)}</b>${kr ? ` · ${esc(kr[1])}` : \"\"} · ${esc(t.goesin)} ${Object.entries(per).map(([a, q]) => `${esc(a)} ×${q}`).join(\", \")}${foundBtns(ref)}`;")
rep("      render(); const ids_ = [...HL]; if (ids_.length === 1) flyTo(ids_[0]); else flyToMany(ids_); return; } }",
    "      render(); const ids_ = hlInSec(); if (ids_.length === 1) flyTo(ids_[0]); else flyToMany(ids_); return; } }")
rep("    if (pr) overlay(me, \"p:\" + HLP, l.m.pp[HLP], MAT.hit);", "    if (pr && (!SEC || inSec(l))) overlay(me, \"p:\" + HLP, l.m.pp[HLP], MAT.hit);")
rep("    me.material = pr ? MAT.ghost : bo ? MAT.s0 : HL && !hl ? MAT.far :", "    me.material = pr ? (SEC && !inSec(l) ? MAT.far : MAT.s0) : bo ? MAT.s0 : HL && !hl ? (SEC && inSec(l) ? MAT.ghost : MAT.far) :")
rep("  render(); if (sel) flyTo(sel); else fitAll(); };\n$(\"#pfl\")",
    "  if (HL) for (const x of LN) if (HL.has(x.id)) GSHUT.delete(x.m.group);   // a search on: its groups stay open\n  render(); const hs = HL ? hlInSec() : []; if (sel) flyTo(sel); else if (hs.length) flyToMany(hs); else fitAll(); };\n$(\"#pfl\")")
rep("const psteps = (p) => [1, 2, 3, 4].filter(", "const psteps = (p) => { const o = (st[\"X__prt\"] || {})[p.mark]; return Array.isArray(o) && o.length ? o : psteps0(p); };   // a plate's own steps, picked by hand\nconst psteps0 = (p) => [1, 2, 3, 4].filter(")
rep("${dwgBtn(E.mark)}</div>\n      <div class=\"dots\">${psteps(E)", "${plBuyBtn(E)}${plRtBtn(E)}${dwgBtn(E.mark)}</div>\n      <div class=\"dots\">${psteps(E)")
rep('<div class="dt">${esc(E.size)} · ${esc(String(E.comp || "").replace(/^#\\d+\\s*/, ""))}${rec ?', '<div class="dt">${esc(E.size)} · ${esc(String(E.comp || "").replace(/^#\\d+\\s*/, ""))}${plNeed(E)}${rec ?')   # needed now, and for which assemblies
rep('  $("#rows").innerHTML = h || `<div class="empty">${esc(t.none)}</div>`;\n  const qi = $("#pqn");', '  h = cncBar() + h; h += plBuyList();   // the plasma programs bar on top; the plates bought at the end\n  $("#rows").innerHTML = h || `<div class="empty">${esc(t.none)}</div>`;\n  const qi = $("#pqn");')
rep(': ""}<div class="dt">${dinf(l.mark)[0] ?', ': ""}${lineNotes(l)}<div class="dt">${dinf(l.mark)[0] ?')   # notes and steep cuts of its beamline pieces

# camera: Section 1 in front on opening, smooth moves, section labels in the 3D
rep("  const look = (box, k) => { const c = box.getCenter(new THREE.Vector3()), r = Math.max(2, box.getSize(new THREE.Vector3()).length() * k);\n    cam.position.set(c.x - r * 1.2, c.y - r * 1.35, c.z + r * 0.85);",
    "  const look = (box, k) => { const c = box.getCenter(new THREE.Vector3()), r = Math.max(2, box.getSize(new THREE.Vector3()).length() * k), dv = viewSide(objs);\n    cam.position.set(c.x + r * dv[0], c.y + r * dv[1], c.z + r * 0.85);")
rep("    const loop = () => { ctr.update(); if (scene) R.render(scene, cam); requestAnimationFrame(loop); }; loop();",
    "    const loop = () => { camStep(); ctr.update(); if (scene) R.render(scene, cam); secLabels(); requestAnimationFrame(loop); }; loop();")
out = root / ("index.html" if LIVE else "demo/index.html"); out.parent.mkdir(exist_ok=True); out.write_text(s, encoding="utf-8")
print(out.relative_to(root), len(s) // 1024, "KB")
