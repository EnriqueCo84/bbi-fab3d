// ---------- DEMO: the beamline tab = the same screen as the 3D, showing only cutting: the job's 3D painted by cut / to cut, and the list of sections to cut ----------
const SAW = '<svg class="saw" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><circle cx="6" cy="8" r="3.6"/><circle cx="18" cy="8" r="3.6"/><path d="M6 4.4h12M6 11.6l1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5"/><rect x="2.5" y="17" width="19" height="3.6" rx=".6"/></svg>';   // band saw: two wheels, the band with teeth, the bar under it
let BLMODE = false; const BLS = {qty: {}, sureN: 0, stick: new Set(), stickK: "", sel: null, one: null, q: "", st: "t", open: new Set(), scroll: false, ty: null, multi: false, ms: new Map(), spm: null}, SOV = new Map(); let BLMAIN = new Set(), BLPMF = new Map(), BLCUT = new Map();
function blFam(pf) { const m = String(pf).toUpperCase().match(/^[A-Z]+/); return m ? m[0] : String(pf); }   // UB, UC, PFC, EA, SHS, RHS, CHS...
let BLMAP = new Map(), BLMAT = null;
function blMat() { if (!BLMAT && THREE) BLMAT = {todo: new THREE.MeshLambertMaterial({color: 0x8F948D}), part: new THREE.MeshLambertMaterial({color: 0x9CC7F5}), cut: new THREE.MeshLambertMaterial({color: 0x2F7FE0}), av: new THREE.MeshLambertMaterial({color: 0x13A89E})}; return BLMAT; }
function blPaint1(me, icOff) {                                 // one mark in the 3D: only its beamline steel, grey = to cut, blue = cut; the rest of the shed see-through
  const l = me.userData, info = BLMAP.get(l.id), Bm = blMat(), br = l.m.br || []; icOff(me);
  const stOk = !BLS.st || [...info ? info.pms : []].some((pm) => { const c = BLCUT.get(pm); return c && blStOk(c); });
  if (info && inSec(l) && Bm && !stOk && BLS.st && BLS.st[0] === "t" && !(BLS.ty && ![...info.pms].some((pm) => BLPMF.get(pm) === BLS.ty))
      && [...info.pms].every((pm) => { const c = BLCUT.get(pm); return !c || c.cut >= c.need; })) {   // all of it cut: faint blue while To cut is on
    blInstOv(me, null); blSelOv(me, null); if (br.length) { overlay(me, "blG", br, blGhost()); me.material = MAT.far; } else { overlay(me, null); me.material = blGhost(); } return; }
  if (!info || !inSec(l) || !Bm || !stOk || (BLS.ty && ![...info.pms].some((pm) => BLPMF.get(pm) === BLS.ty))) { overlay(me, null); blInstOv(me, null); blSelOv(me, null); me.material = MAT.far; return; }
  // the main piece: each copy cut (blue) / to cut with its steel here (teal) / to cut, no steel yet (grey); the pieces welded on it: their own state.
  // The To cut filter hides only what is cut - never the rest of the assembly
  const c = Math.min(l.q, cntOf(l)[3] || 0), n = me.count, PP = l.m.pp || {}, hc = !!BLS.st && BLS.st[0] === "t", AV = 0x13A89E, TD = 0x8F948D, CU = 0x2F7FE0;
  const mainPm = info.main ? ((l.m.kit || [])[0] || [])[0] : null, mf = mainPm && PP[mainPm], mo = (k) => (k === "G" ? blGhost() : k === CU ? Bm.cut : k === AV ? Bm.av : Bm.todo);   // G: cut, shown faint while To cut is on
  const fitPms = [...info.pms].filter((pm) => pm !== mainPm && PP[pm]);
  let fc; { let left = false, avl = false, any = false; for (const pm of fitPms) { const x = BLCUT.get(pm); if (!x) continue; any = true; if (x.need - x.cut > 0) { left = true; if (x.av > 0) avl = true; } }
    fc = !any ? undefined : left ? (avl ? (BLS.st === "tn" ? null : AV) : (BLS.st === "ta" ? null : TD)) : hc ? "G" : CU; }
  const onlyCut = BLS.st === "c";                              // Cut filter: only what is cut, in blue
  if (onlyCut) fc = fitPms.some((pm) => (BLCUT.get(pm) || {}).cut > 0) ? CU : null;
  const fitG = [];                                               // each piece welded on it: per copy cut / to cut, like the main piece
  for (const pm of fitPms) { const x = BLCUT.get(pm); if (!x) continue; const S = fitCut(pm).get(l.id) || new Set(), avl = x.av > 0;
    const cols = []; for (let j = 0; j < n; j++) cols.push(S.has(j) ? (hc ? "G" : CU) : onlyCut ? null : avl ? (BLS.st === "tn" ? null : AV) : (BLS.st === "ta" ? null : TD));
    if (cols.some((v) => v != null)) fitG.push({r: PP[pm], cols}); }
  if (mf) { const S = new Set(blCutArr(l, c)); let av = blAvail().get(l.id) || 0; const cols = [];
    for (let j = 0; j < n; j++) { let k; if (S.has(j)) k = hc ? "G" : CU; else if (onlyCut) k = null; else if (av > 0) { av--; k = BLS.st === "tn" ? null : AV; } else k = BLS.st === "ta" ? null : TD; cols.push(k); }
    overlay(me, null); blInstOv(me, mf, cols, fitG); me.material = MAT.ghost; }
  else if (fitG.length) { overlay(me, null); blInstOv(me, fitG[0].r, fitG[0].cols, fitG.slice(1)); me.material = MAT.ghost; }
  else { blInstOv(me, null); overlay(me, null); me.material = fc != null ? mo(fc) : MAT.far; }
  const pp = (l.m.pp || {})[BLS.sel], one = BLS.one && BLS.one.id === l.id ? BLS.one.ii : null;
  let spec = null;
  if (BLS.multi) { const by = new Map();
    for (const v of BLS.ms.values()) { if (!info.pms.has(v.pm)) continue; if (v.fit != null) { by.set(v.pm, null); continue; } if (v.id !== l.id || by.get(v.pm) === null) continue; if (!by.has(v.pm)) by.set(v.pm, []); by.get(v.pm).push(v.ii); }
    spec = [...by].map(([pm, ii]) => ({r: (l.m.pp || {})[pm] || br, ii})); }
  else if (BLS.sel && info.pms.has(BLS.sel) && (!BLS.one || one != null)) spec = [{r: pp || br, ii: one == null ? null : [one]}];
  blSelOv(me, spec && spec.length ? spec : null); }
function blSelOv(me, spec) {                                   // the picked parts lit in purple: [{r: faces, ii: copies or null = every copy}]
  const key = spec ? JSON.stringify(spec) : null, o = SOV.get(me);
  if (o && o.k === key && o.m.every((x) => x.parent === scene)) return;
  if (o) { for (const x of o.m) { x.parent && x.parent.remove(x); x.geometry.dispose(); } SOV.delete(me); }
  if (!key || !scene) return;
  if (!BLMAT.sel) { BLMAT.sel = MAT.hit.clone(); BLMAT.sel.polygonOffset = true; BLMAT.sel.polygonOffsetFactor = -3; }
  const ms = [], ix = me.geometry.index.array, mx = new THREE.Matrix4();
  for (const {r, ii} of spec) { const out = []; for (let i = 0; i < r.length; i += 2) for (let k = r[i]; k < r[i] + r[i + 1]; k++) out.push(ix[k]);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", me.geometry.getAttribute("position")); g.setAttribute("normal", me.geometry.getAttribute("normal")); g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1));
    const im = new THREE.InstancedMesh(g, BLMAT.sel, ii == null ? me.count : ii.length);
    if (ii == null) im.instanceMatrix.copy(me.instanceMatrix); else ii.forEach((j, n) => { me.getMatrixAt(j, mx); im.setMatrixAt(n, mx); });
    im.computeBoundingSphere(); im.renderOrder = 4; scene.add(im); ms.push(im); }
  SOV.set(me, {k: key, m: ms}); }
const BOV = new Map();
function blInstOv(me, r, cols, more) {                         // the beamline steel of a mark, each copy in its own colour (null = not drawn, "G" = faint); r: faces or null = the whole piece; more: other pieces [{r, cols}]
  const gs0 = cols ? [{r, cols}, ...(more || [])] : null, key = gs0 ? gs0.map((x) => (x.r ? x.r.join(",") : "all") + "|" + x.cols.join(",")).join(";") : null, o = BOV.get(me);
  if (o && o.userData.k === key && o.parent === scene) return;
  if (o) { o.parent && o.parent.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); BOV.delete(me); }
  if (!key || !scene) return;
  const Bm = blMat(); Bm.inst = Bm.inst || new THREE.MeshLambertMaterial({color: 0xffffff}); const C = new THREE.Color(), mx = new THREE.Matrix4(), ix = me.geometry.index.array;
  const one = (r, cols) => { let out = []; if (r) { for (let i = 0; i < r.length; i += 2) for (let k = r[i]; k < r[i] + r[i + 1]; k++) out.push(ix[k]); } else out = ix;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", me.geometry.getAttribute("position")); g.setAttribute("normal", me.geometry.getAttribute("normal")); g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1));
    const js = cols.map((c, j) => (c == null || c === "G" ? -1 : j)).filter((j) => j >= 0), gs = cols.map((c, j) => (c === "G" ? j : -1)).filter((j) => j >= 0), im = new THREE.InstancedMesh(g, Bm.inst, Math.max(1, js.length));
    js.forEach((j, n) => { me.getMatrixAt(j, mx); im.setMatrixAt(n, mx); im.setColorAt(n, C.setHex(cols[j])); }); if (!js.length) im.count = 0;
    if (gs.length) { const ig = new THREE.InstancedMesh(g, blGhost(), gs.length); gs.forEach((j, n) => { me.getMatrixAt(j, mx); ig.setMatrixAt(n, mx); }); ig.computeBoundingSphere(); ig.renderOrder = 3; im.add(ig); }   // cut copies: faint blue
    im.computeBoundingSphere(); im.renderOrder = 2; return im; };
  const root = one(gs0[0].r, gs0[0].cols); for (const x of gs0.slice(1)) root.add(one(x.r, x.cols));
  root.userData = {k: key}; scene.add(root); BOV.set(me, root); }
let BLGH = null;
function blGhost() { return BLGH || (BLGH = new THREE.MeshLambertMaterial({color: 0x7FB2E5, transparent: true, opacity: 0.22, depthWrite: false})); }
let BLAV = null;
function blAvail() {                                            // the steel here and not cut yet: line id -> copies that can be cut now; "f|sec|piece" -> pieces (fittings)
  if (BLAV) return BLAV; BLAV = new Map();
  for (const e of matPartsMap().values()) { let r = matNumP(e).arr; BLAV.set("f|" + e.k, r);
    for (const {l, n, main} of e.lines) { if (!main || r <= 0) continue; const u = l.q - Math.min(l.q, cntOf(l)[3] || 0), g = Math.min(u, Math.floor(r / (n || 1)));
      if (g > 0) { BLAV.set(l.id, (BLAV.get(l.id) || 0) + g); r -= g * (n || 1); } } }
  return BLAV; }
function blStNext(k) { return k === "t" ? (BLS.st && BLS.st[0] === "t" ? null : "t") : BLS.st === k ? (k[0] === "t" ? "t" : null) : k; }   // To cut on/off; steel here / no steel yet: only that one, again = both
function blStOk(c) { const left = c.need - c.cut; return BLS.st === "c" ? c.cut > 0 : BLS.st === "ta" ? c.av > 0 : BLS.st === "tn" ? left - c.av > 0 : left > 0; }
function blCutArr(l, c) {                                      // which copies of the row are cut (kept with the count; if missing, the first ones)
  const a = [], seen = new Set(); for (const i of ((st[l.id] || {}).bi || [])) if (i >= 0 && i < l.q && !seen.has(i)) { seen.add(i); a.push(i); }
  a.length = Math.min(a.length, c); for (let i = 0; a.length < c && i < l.q; i++) if (!a.includes(i)) a.push(i); return a; }
function blCutDemo(P, n) {                                     // "cut" that also keeps which piece: the one tapped in the 3D if there is one
  if (!P.main) { blCutFit(P, n); return true; }
  const now = new Date().toISOString(), t = T[L], ch = []; let left = n;
  if (n > 0 && BLS.one) { const l = P.lines.find((x) => x.id === BLS.one.id);
    if (l) { const c3 = Math.min(l.q, cntOf(l)[3] || 0), a = blCutArr(l, c3);
      if (c3 < l.q && !a.includes(BLS.one.ii)) { a.push(BLS.one.ii); const r = cntRec(l, 3, c3 + 1, now); r.bi = a; put([[l.id, r]], `${P.pm}: ${P.cut + 1}/${P.need} ${t.blcutd}`); }
      return true; } }
  const ls = n > 0 ? P.lines : [...P.lines].reverse();
  for (const l of ls) { if (!left) break; const c3 = Math.min(l.q, cntOf(l)[3] || 0), a = blCutArr(l, c3);
    const k = n > 0 ? Math.min(l.q - c3, left) : Math.min(c3, -left); if (k <= 0) continue;
    const nc = n > 0 ? c3 + k : c3 - k;
    let na = a.slice(); if (n > 0) { for (let i = 0; na.length < nc && i < l.q; i++) if (!na.includes(i)) na.push(i); left -= k; } else { na = na.slice(0, nc); left += k; }
    const r = cntRec(l, 3, nc, now); r.bi = na; ch.push([l.id, r]); }
  if (ch.length) put(ch, `${P.pm}: ${P.cut + n}/${P.need} ${t.blcutd}`); return true; }
function blSelClear() { for (const o of SOV.values()) for (const x of o.m) { x.parent && x.parent.remove(x); x.geometry.dispose(); } SOV.clear();
  for (const o of BOV.values()) { o.parent && o.parent.remove(o); o.geometry.dispose(); } BOV.clear(); }
function blTap(ray, e) {                                          // a tap in the 3D: the beamline part under the finger, only that copy; tap it again or tap empty space = none
  const ok = objs.filter((o) => BLMAP.has(o.userData.id) && inSec(o.userData));
  for (const h of ray.intersectObjects(ok, false)) {
    const l = h.object.userData, info = BLMAP.get(l.id), f = h.faceIndex * 3, pp = l.m.pp || {};
    let pm = null; for (const [k, r] of Object.entries(pp)) { for (let i = 0; i < r.length; i += 2) if (f >= r[i] && f < r[i] + r[i + 1]) { pm = k; break; } if (pm) break; }
    if (!pm && !Object.keys(pp).length) pm = [...info.pms][0];
    if (!pm || !info.pms.has(pm)) continue;                   // a plate or a C-section of the mark: look behind it
    const ii = h.instanceId ?? null;
    const key = e && (e.ctrlKey || e.metaKey || e.shiftKey);
    if (BLS.multi && !key) { BLS.multi = false; BLS.ms.clear(); BLS.sel = null; BLS.one = null; }   // a plain tap: back to one piece
    if (key) {   // several: each tap adds or takes out one piece
      if (!BLS.multi) { BLS.multi = true; BLS.ms.clear(); if (BLS.one) blMsAdd(BLS.one.id, BLS.one.ii, BLS.sel); BLS.sel = null; BLS.one = null; }
      const k = l.id + "|" + ii + "|" + pm; if (BLS.ms.has(k)) BLS.ms.delete(k); else blMsAdd(l.id, ii, pm);
      BLS.spm = pm; BLS.scroll = true; render(); return; }
    if (BLS.sel === pm && BLS.one && BLS.one.id === l.id && BLS.one.ii === ii) { BLS.sel = null; BLS.one = null; render(); return; }
    BLS.sel = pm; BLS.one = {id: l.id, ii}; BLS.scroll = true;
    if (BLS.q && !pm.toLowerCase().includes(BLS.q.trim().toLowerCase())) BLS.q = "";
    render(); return; }
  if (BLS.multi && BLS.ms.size) { BLS.ms.clear(); BLS.multi = false; render(); return; }
  if (BLS.sel) { BLS.sel = null; BLS.one = null; render(); } }
function blUncut(P) {                                          // undo one cut: the piece picked in the 3D if it is cut, else the last one marked
  if (P.main && BLS.one && BLS.sel === P.pm) { const l = P.lines.find((x) => x.id === BLS.one.id);
    if (l) { const c3 = Math.min(l.q, cntOf(l)[3] || 0), a = blCutArr(l, c3);
      if (a.includes(BLS.one.ii)) { const r = cntRec(l, 3, c3 - 1, new Date().toISOString()); r.bi = a.filter((i) => i !== BLS.one.ii); put([[l.id, r]], `${P.pm}: ${P.cut - 1}/${P.need} ${T[L].blcutd}`); return; } } }
  blCut(P, -1); }
function blFly(pm) {                                          // pick a part from the list and fly to it (all its copies in the section shown)
  const ids = LN.filter((l) => inSec(l) && (BLMAP.get(l.id) || {pms: new Set()}).pms.has(pm)).map((l) => l.id);
  BLS.sel = pm; BLS.one = null; sel = null; render(); if (ids.length === 1) flyTo(ids[0]); else if (ids.length) flyToMany(ids); }
function blMsAdd(id, ii, pm) {                                 // one piece into the selection (not if that copy is already cut)
  const l = LN.find((x) => x.id === id); if (!l || ii == null) return;
  if (BLMAIN.has(pm) && blCutArr(l, Math.min(l.q, cntOf(l)[3] || 0)).includes(ii)) return;
  BLS.ms.set(id + "|" + ii + "|" + pm, {pm, id, ii}); }
function blMsN(pm) { let n = 0; for (const v of BLS.ms.values()) if (v.pm === pm) n += v.fit != null ? v.fit : 1; return n; }
function blMsRow(P) {                                          // a row tapped with "several" on: all its pieces still to cut in or out
  if (blMsN(P.pm)) { for (const [k, v] of BLS.ms) if (v.pm === P.pm) BLS.ms.delete(k); return; }
  if (!P.main) { const n = P.need - P.cut; if (n > 0) BLS.ms.set("F|" + P.pm, {pm: P.pm, fit: n}); return; }
  for (const l of P.lines) { if (!inSec(l)) continue; const a = blCutArr(l, Math.min(l.q, cntOf(l)[3] || 0)); for (let i = 0; i < l.q; i++) if (!a.includes(i)) BLS.ms.set(l.id + "|" + i + "|" + P.pm, {pm: P.pm, id: l.id, ii: i}); } }
function blCutMany() {                                         // cut every selected piece at once
  if (!canWrite || !BLS.ms.size) return; const now = new Date().toISOString(), t = T[L], byL = new Map(), fit = new Map(); let N = 0;
  for (const v of BLS.ms.values()) { if (v.fit != null) { fit.set(v.pm, (fit.get(v.pm) || 0) + v.fit); continue; }
    if (BLMAIN.has(v.pm)) { if (!byL.has(v.id)) byL.set(v.id, []); byL.get(v.id).push(v.ii); } else fit.set(v.pm, (fit.get(v.pm) || 0) + 1); }
  const ch = [];
  for (const [id, iis] of byL) { const l = LN.find((x) => x.id === id); if (!l) continue; const c3 = Math.min(l.q, cntOf(l)[3] || 0), a = blCutArr(l, c3);
    for (const i of iis) if (!a.includes(i) && a.length < l.q) a.push(i); if (a.length === c3) continue; N += a.length - c3; const r = cntRec(l, 3, a.length, now); r.bi = a; ch.push([l.id, r]); }
  const ps = blParts(); for (const [pm, n] of fit) { const P = ps.find((p) => p.pm === pm); if (!P) continue; const c = Math.max(0, Math.min(P.need, P.cut + n)); N += c - P.cut; if (c !== P.cut) ch.push(["N__" + pm, {cut: c, by: me(), at: now}]); }
  BLS.ms.clear(); if (ch.length) put(ch, `${N} ${t.blcutd}`); else render(); }
function blList() {                                           // like the 3D screen: progress, step boxes that filter, find, sections, one closed group per profile
  const t = T[L], es = L === "es"; BLSEC = SEC; const ps = blParts(), q = BLS.q.trim().toLowerCase();
  const PMS = new Set(ps.map((p) => p.pm)); BLMAP = new Map();
  for (const l of LN) { const k = (l.m.kit || []).map((x) => x[0]).filter((pm) => PMS.has(pm)); if (k.length) BLMAP.set(l.id, {pms: new Set(k), main: PMS.has(l.mark) || PMS.has(((l.m.kit || [])[0] || [])[0])}); }
  const AVP = new Map(); for (const e of matLines()) AVP.set(e.pm, (AVP.get(e.pm) || 0) + matNumP(e).arr);   // steel here, not cut yet
  for (const p of ps) p.av = Math.min(Math.max(0, p.need - p.cut), AVP.get(p.pm) || 0);
  const left = ps.reduce((a, p) => a + Math.max(0, p.need - p.cut), 0), done = ps.reduce((a, p) => a + Math.min(p.need, p.cut), 0), tot = left + done, lav = ps.reduce((a, p) => a + p.av, 0); BLS.nav = [lav, left - lav];
  BLPMF = new Map(); const GORD = [];                           // like the Workshop list: one group per kind of element (Column, Rafter...); the material (UB, PFC...) on top
  for (const l of LN) { const g = l.m.group || "—"; if (!GORD.includes(g)) GORD.push(g); }
  for (const p of ps) { let best = null, bn = -1; for (const [a, n] of p.asm) if (n > bn) { bn = n; best = (M.marks[a] || {}).group || "—"; } p.grp = best; p.fam = blFam(p.pf); BLPMF.set(p.pm, p.fam); }
  const TY = new Map(); for (const p of ps) TY.set(p.fam, (TY.get(p.fam) || 0) + Math.max(0, p.need - p.cut));
  if (BLS.ty && !TY.has(BLS.ty)) BLS.ty = null;
  const fit = (p) => (!BLS.ty || p.fam === BLS.ty) && (!BLS.st || blStOk(p));
  const sk = `${BLS.st}|${BLS.ty}|${SEC}|${BLS.q}`; if (sk !== BLS.stickK) { BLS.stick.clear(); BLS.stickK = sk; }   // cut in this sitting: stays listed until the filter changes
  const fxOn = (p) => BLS.fx && Date.now() - BLS.fx.t < 3000 && BLS.fx.pms.has(p.pm);
  const show = ps.filter((p) => (fit(p) || fxOn(p) || BLS.stick.has(p.pm) || p.pm === BLS.sel || (BLS.multi && blMsN(p.pm))) && (!q || p.pm.toLowerCase().includes(q) || p.pf.toLowerCase().includes(q) || [...p.asm.keys()].some((a) => a.toLowerCase().includes(q))));
  BLMAIN = new Set(ps.filter((p) => p.main).map((p) => p.pm)); BLCUT = new Map(ps.map((p) => [p.pm, {cut: p.cut, need: p.need, av: p.av}]));
  const selP = ps.find((p) => p.pm === (BLS.multi ? BLS.spm : BLS.sel)); if (selP && BLS.scroll) BLS.open.add(selP.grp);
  const chip = (k, c, lb, n) => `<button class="lg${BLS.st === k ? " on" : BLS.st ? " off" : ""}" data-bmst="${k}"><i style="background:${c}"></i>${lb}<b>${n}</b></button>`;
  const secs = M.sections.length > 1 ? `<select id="bmsec">${[["", t.allsec], ...M.sections.map((x) => [x, x])].map(([v, lb]) => `<option value="${esc(v)}"${v === SEC ? " selected" : ""}>${esc(lb)}</option>`).join("")}</select>` : "";
  let top = $("#bmtop"); if (!top) { top = document.createElement("div"); top.id = "bmtop"; $("#steps").after(top); }   // like the 3D screen: progress and step boxes on top, across
  top.innerHTML = `<div class="bm-prog"><i style="width:${tot ? (100 * done / tot).toFixed(1) : 0}%"></i></div><div class="steps bm-st"><button class="lg${BLS.st && BLS.st[0] === "t" ? " on" : BLS.st ? " off" : ""}" data-bmst="t"><i style="background:#8F948D"></i>${es ? "Por cortar" : "To cut"}<b>${left}</b></button>${chip("c", "#2F7FE0", es ? "Cortadas" : "Cut", done)}<span class="bm-sep"></span>${[...TY].sort((a, b) => a[0].localeCompare(b[0])).map(([g, n]) => `<button class="lg bm-ty${BLS.ty === g ? " on" : BLS.ty ? " off" : ""}" data-bmty="${esc(g)}">${esc(g)}<b>${n}</b></button>`).join("")}</div>`;
  let h = `<div class="bm-head"><div class="bm-top"><input id="bmq" type="search" placeholder="${esc(t.blfind)}" value="${esc(BLS.q)}">${secs}</div></div>`;
  const rowH = (p) => {                                         // mark + total | piece, where it goes | drawing, NC | to cut, cut | how many + Cut | undo
    const ok = p.cut >= p.need, left = Math.max(0, p.need - p.cut), a = dwgOf(p.pm) ? p.pm : [...p.asm.keys()].find((k) => dwgOf(k)), nsel = BLS.multi ? blMsN(p.pm) : 0, on = BLS.multi ? nsel > 0 : p.pm === BLS.sel;
    const fx = fxOn(p) ? BLS.fx.k : "", fresh = fx && Date.now() - BLS.fx.t < 1100, live = on && !BLS.multi && canWrite, bad = p.warn.filter((x) => x !== "nonc");
    const qv = Math.max(1, Math.min(left || 1, BLS.qty[p.pm] || 1)), sure = BLS.sureAll === p.pm;
    const act = ok ? `<span class="bm-lista">✓ ${es ? "Lista" : "Done"}</span>`
      : !canWrite ? "" : live ? `${left > 1 ? `<input class="bm-q" type="number" min="1" max="${left}" value="${qv}" data-bmq="${esc(p.pm)}" aria-label="${es ? "Cuántas" : "How many"}"><button class="bm-mx" data-bmmax="${esc(p.pm)}">${es ? "Máx" : "Max"}</button>` : ""}<button class="bm-cut${sure ? " sure" : ""}" data-bmc="${esc(p.pm)}">${SAW}<span>${sure ? (es ? `¿${BLS.sureN}? Otra vez` : `${BLS.sureN}? Again`) : (es ? "Cortar" : "Cut") + (qv > 1 ? " " + qv : "")}</span></button>`
      : `<button class="bm-cut off" data-bmc="${esc(p.pm)}" title="${es ? "Primero elegí la pieza" : "Pick the piece first"}">${SAW}<span>${es ? "Cortar" : "Cut"}</span></button>`;
    return `<div class="bm-r${on ? " on" : ""}${ok ? " ok" : ""}${fresh ? " fx-" + fx : ""}" data-bmp="${esc(p.pm)}">
      <span class="bm-mk"><b>${esc(p.pm)}${nsel ? `<sup class="bm-ns">${nsel}</sup>` : ""}</b>${caseDup(p.pm)}</span>
      <span class="bm-l"><span class="bm-pfn">${esc(p.pf)}</span> · ${Math.round(p.len)} mm${bad.length ? ` <i class="blw" title="${esc(bad.map((x) => t["blw_" + x]).join(" · "))}">!</i>` : ""}${angTag(p.pm)}<br><small>${pmNote(p.pm) ? `<b class="bm-nt">🗒 ${esc(pmNote(p.pm).t)}</b> · ` : ""}${esc(blWhere(p))}</small></span>
      <span class="bm-ic">${a ? `<button data-bmd="${esc(a)}" title="${esc(t.dwg)}">${DOC}</button>` : `<button disabled title="${esc(t.dwg)}">${DOC}</button>`}${p.nc ? `<button data-bmn="${esc(p.pm)}" title="NC">NC</button>` : `<button disabled title="NC">NC</button>`}${noteBtn(p.pm)}</span>
      <span class="bm-bx"><span class="n"><small>Total</small>${p.need}</span><span class="t${fresh && fx === "un" ? " bmpop" : ""}${left && p.av >= left ? " av" : left && p.av ? " avp" : ""}" style="--avp:${left ? (100 * p.av / left).toFixed(0) : 0}%" title="${left ? `${p.av} ${es ? "con material" : "with steel here"} · ${left - p.av} ${es ? "sin material" : "no steel yet"}` : ""}"><small>${es ? "Faltan" : "To cut"}</small>${left}</span><span class="c${fresh && fx === "cut" ? " bmpop" : ""}"><small>${es ? "Cortadas" : "Cut"}</small>${p.cut}</span>${fresh && BLS.fx.n ? `<i class="bm-plus ${fx}">${fx === "cut" ? "+" : "−"}${BLS.fx.n}</i>` : ""}</span>
      <span class="bm-act">${act}</span>
      <span class="bm-u">${p.cut && canWrite ? `<button class="bm-un" data-bmu="${esc(p.pm)}" title="${es ? "Deshacer un corte" : "Undo one cut"}">↶</button>` : ""}</span></div>`; };
  const SEL = BLS.multi ? show.filter((p) => blMsN(p.pm)) : [];   // several picked: all together on top, easy to see
  if (SEL.length) { h += `<h2 class="gh bm-gh op bm-selg"><span>${es ? "Seleccionadas" : "Selected"} · ${SEL.reduce((a, p) => a + blMsN(p.pm), 0)}</span></h2>`; for (const p of SEL) h += rowH(p); }
  const rest = SEL.length ? show.filter((p) => !SEL.includes(p)) : show;
  const pfs = GORD.filter((g) => rest.some((p) => p.grp === g)), many = q || pfs.length === 1;
  for (const pf of pfs) {
    const g = rest.filter((x) => x.grp === pf), all = ps.filter((x) => x.grp === pf), op = many || BLS.open.has(pf);
    const gc = all.reduce((a, x) => a + Math.min(x.need, x.cut), 0), gn = all.reduce((a, x) => a + x.need, 0);
    h += `<h2 class="gh bm-gh${op ? " op" : ""}" data-bmg="${esc(pf)}"><svg class="gchev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M9 6l6 6-6 6"/></svg><span>${esc(pf)} · ${gc}/${gn}</span></h2>`;
    if (!op) continue;
    for (const p of g) h += rowH(p); }
  if (!show.length) h += `<div class="blempty">${esc(BLS.st && BLS.st[0] === "t" ? t.blalldone : t.blnone)}</div>`;
  if (BLS.multi) { const n = [...BLS.ms.values()].reduce((x, v) => x + (v.fit != null ? v.fit : 1), 0);
    h += `<div class="bm-mbar"><span>${n ? `<b>${n}</b> ${es ? "seleccionadas" : "selected"}` : (es ? "Ctrl + clic en el 3D o en la lista para sumar piezas" : "Ctrl + click in the 3D or the list to add pieces")}</span>${n ? `<button class="bm-mx${BLS.sure ? " sure" : ""}" data-bmx="1">${BLS.sure ? (es ? `¿Seguro? Tocá otra vez para cortar ${n}` : `Sure? Tap again to cut ${n}`) : `${SAW}<span>${es ? "Cortar" : "Cut"} ${n}</span>`}</button>` : ""}<button class="bm-mz" data-bmm="1">✕</button></div>`; }
  $("#rows").innerHTML = h;
  if (BLS.scroll) { BLS.scroll = false; const r = BLS.multi && BLS.spm ? $(`#rows .bm-r[data-bmp="${CSS.escape(BLS.spm)}"]`) : $("#rows .bm-r.on"); let sc = r && r.parentElement;   // only the list moves, never the page
    while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    if (r && sc && sc !== document.body) { const d = r.getBoundingClientRect().top - sc.getBoundingClientRect().top - (sc.clientHeight - r.offsetHeight) / 2; sc.scrollBy({top: d, behavior: "smooth"}); } }
  if (typeof blTabs === "function") blTabs();
  { const fl = $(".flt"); if (fl) document.documentElement.style.setProperty("--flth", fl.offsetHeight + "px"); }
  const qi = $("#bmq"); if (BLS.focusQ) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); BLS.focusQ = false; } }
function blSkip(l) { return isBought(l) || /hand ?rail|top rail/i.test(l.m.group || "") || /^HR\//i.test(l.mark); }   // handrails: bought and made in the workshop, not cut on the beamline
$("#rows").addEventListener("click", (e) => { if (!BLMODE) return; if (e.target.closest(".bm-q")) { e.stopPropagation(); return; } const b = e.target.closest("[data-bmca],[data-bmm],[data-bmx],[data-bmz],[data-bmst],[data-bmg],[data-bmu],[data-bmd],[data-bmf],[data-bmn],[data-bmmax],[data-bmc],[data-bmp]"); if (!b) return; e.stopPropagation();
  const P = (pm) => blParts().find((p) => p.pm === pm), P_ = P;
  if (b.dataset.bmm) { BLS.multi = !BLS.multi; BLS.ms.clear(); BLS.sel = null; BLS.one = null; render(); return; }
  if (b.dataset.bmx) { const n = [...BLS.ms.values()].reduce((x, v) => x + (v.fit != null ? v.fit : 1), 0);
    if (n > 5 && !BLS.sure) { BLS.sure = true; clearTimeout(BLS.sureT); BLS.sureT = setTimeout(() => { BLS.sure = false; render(); }, 4000); render(); return; }   // many at once: tap twice
    BLS.sure = false; fxSet([...new Set([...BLS.ms.values()].map((v) => v.pm))], "cut", null, [...BLS.ms.values()]); blCutMany(); return; }
  if (b.dataset.bmu) { const P = P_(b.dataset.bmu); if (P && canWrite) { fxSet([P.pm], "un", BLS.sel === P.pm ? BLS.one : null); blUncut(P); } return; }
  if (b.dataset.bmz) { BLS.ms.clear(); render(); return; }
  if (b.dataset.bmst) { BLS.st = blStNext(b.dataset.bmst); render(); return; }
  if (b.dataset.bmg) { const g = b.dataset.bmg; BLS.open.has(g) ? BLS.open.delete(g) : BLS.open.add(g); render(); return; }
  if (b.dataset.bmd) { openDwg(b.dataset.bmd, "d"); return; }
  if (b.dataset.bmf) { blFly(b.dataset.bmf); return; }
  if (b.dataset.bmn) { BL = {sel: b.dataset.bmn, all: false, q: "", n: 1, follow: false, pos: 0, play: false, sim: true, pv: true, dat: false}; BLSEC = SEC; const m = $("#blm"); m.hidden = false; document.body.classList.add("bling"); blRender(); return; }
  if (b.dataset.bmca) { const pm = b.dataset.bmca, p = P(pm); if (!p || !canWrite) return; const n = p.need - p.cut;
    if (n > 5 && BLS.sureAll !== pm) { BLS.sureAll = pm; clearTimeout(BLS.sureAllT); BLS.sureAllT = setTimeout(() => { BLS.sureAll = null; render(); }, 4000); render(); return; }
    BLS.sureAll = null; const one = BLS.one; BLS.one = null; fxSet([pm], "cut", null, null, n); try { blCut(p, n); } finally { BLS.one = one; } return; }
  if (b.dataset.bmmax) { const p = P(b.dataset.bmmax); if (p) { BLS.qty[p.pm] = p.need - p.cut; render(); const i = document.querySelector(`.bm-q[data-bmq="${CSS.escape(p.pm)}"]`); if (i) { i.classList.remove("bmpop"); void i.offsetWidth; i.classList.add("bmpop"); } } return; }
  if (b.dataset.bmc) { const pm = b.dataset.bmc, p = P(pm); if (!p || !canWrite) return;
    if (BLS.multi || BLS.sel !== pm) { blFly(pm); return; }       // Cut only works on the piece picked: a first tap picks it
    const left = p.need - p.cut, i = document.querySelector(`.bm-q[data-bmq="${CSS.escape(pm)}"]`), n = Math.max(1, Math.min(left, parseInt(i ? i.value : "1", 10) || 1));
    if (n > 5 && BLS.sureAll !== pm) { BLS.sureAll = pm; BLS.sureN = n; BLS.qty[pm] = n; clearTimeout(BLS.sureAllT); BLS.sureAllT = setTimeout(() => { BLS.sureAll = null; render(); }, 4000); render(); return; }   // many at once: tap twice
    BLS.sureAll = null; BLS.qty[pm] = 1; const one = n === 1 ? BLS.one : null, keep = BLS.one; if (n > 1) BLS.one = null;
    fxSet([pm], "cut", one, null, n); try { blCut(p, n); } finally { BLS.one = keep; } return; }
  if (b.dataset.bmp && (e.ctrlKey || e.metaKey || e.shiftKey)) { const P = P_(b.dataset.bmp);   // Ctrl / Shift + click: the row's pieces into the selection
    if (P) { if (!BLS.multi) { BLS.multi = true; BLS.ms.clear(); if (BLS.sel && BLS.sel !== P.pm) { const S = P_(BLS.sel); if (BLS.one) blMsAdd(BLS.one.id, BLS.one.ii, BLS.sel); else if (S) blMsRow(S); } BLS.sel = null; BLS.one = null; } blMsRow(P); } render(); return; }
  if (b.dataset.bmp && BLS.multi) { BLS.multi = false; BLS.ms.clear(); }
  if (b.dataset.bmp) blFly(b.dataset.bmp); }, true);   // like the 3D screen: a row picked = lit and the view goes to it
document.addEventListener("click", (e) => { const b = BLMODE && e.target.closest("#bmtop [data-bmst],#bmtop [data-bmty],#pllg [data-bmst]"); if (!b) return;
  if (b.dataset.bmty) BLS.ty = BLS.ty === b.dataset.bmty ? null : b.dataset.bmty; else BLS.st = blStNext(b.dataset.bmst); render(); });
$("#rows").addEventListener("input", (e) => { if (BLMODE && e.target.classList.contains("bm-q")) { const pm = e.target.dataset.bmq, n = parseInt(e.target.value, 10) || 1; BLS.qty[pm] = n;
  const sp = document.querySelector(`.bm-cut[data-bmc="${CSS.escape(pm)}"]:not(.sure) span`); if (sp) sp.textContent = (L === "es" ? "Cortar" : "Cut") + (n > 1 ? " " + n : ""); } });
$("#rows").addEventListener("keydown", (e) => { if (BLMODE && e.key === "Enter" && e.target.classList.contains("bm-q")) { const b = document.querySelector(`.bm-cut[data-bmc="${CSS.escape(e.target.dataset.bmq)}"]`); if (b) b.click(); } });
$("#rows").addEventListener("change", (e) => { if (BLMODE && e.target.id === "bmsec") { const x = $("#sec"); x.value = e.target.value; x.dispatchEvent(new Event("change")); } });
$("#rows").addEventListener("input", (e) => { if (BLMODE && e.target.id === "bmq") { BLS.q = e.target.value; BLS.focusQ = true; render(); } });

// ---------- DEMO: Plates tab - the structure stays (light grey, light blue once cut on the beamline) and the plates on top by their step ----------
const POV = new Map(), PLPK = {hl: undefined, on: false}; let PLM = null;
function plMats() { if (!PLM) { const lam = (c, x = {}) => new THREE.MeshLambertMaterial({color: c, ...x});
  PLM = {st: lam(0xC9CCC6, {transparent: true, opacity: 0.35, depthWrite: false}), stc: lam(0x9CC7F5, {transparent: true, opacity: 0.55, depthWrite: false}),
    todo: 0x5C5C5B, need: 0xE67E22, part: 0x8FB4EE, cut: 0x2F6FD6, fold: 0x13A89E}; } return PLM; }
function plOv(me, spec) {                                     // the plates of a mark, one mesh per colour: [[colour, faces], ...]
  const key = spec && spec.length ? JSON.stringify(spec) : null, o = POV.get(me);
  if (o && o.k === key && o.m.every((x) => x.parent === scene)) return;
  if (o) { for (const x of o.m) { x.parent && x.parent.remove(x); x.geometry.dispose(); x.material.dispose(); } POV.delete(me); }
  if (!key || !scene) return;
  const ix = me.geometry.index.array, ms = [];
  for (const [c, r] of spec) { const out = []; for (let i = 0; i < r.length; i += 2) for (let k = r[i]; k < r[i] + r[i + 1]; k++) out.push(ix[k]);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", me.geometry.getAttribute("position")); g.setAttribute("normal", me.geometry.getAttribute("normal")); g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1));
    const mt = new THREE.MeshLambertMaterial({color: c, polygonOffset: true, polygonOffsetFactor: -2}), im = new THREE.InstancedMesh(g, mt, me.count);
    im.instanceMatrix.copy(me.instanceMatrix); im.computeBoundingSphere(); im.renderOrder = 3; scene.add(im); ms.push(im); }
  POV.set(me, {k: key, m: ms}); }
function plClear() { for (const o of POV.values()) for (const x of o.m) { x.parent && x.parent.remove(x); x.geometry.dispose(); x.material.dispose(); } POV.clear(); }
function plCol(p, mcut) { const c = pcnt(p), q = p.q || 1, P = plMats();     // a plate's colour: folded, cut, partly cut, needed now (its steel is cut), to cut
  if (p.folded && c[2] >= q) return P.fold; if (c[1] >= q) return P.cut; if (c[1] > 0) return P.part; return mcut ? P.need : P.todo; }
function plPaint1(me, icOff) {
  const l = me.userData, P = plMats(); icOff(me); overlay(me, null);
  if (HL !== PLPK.hl) { PLPK.hl = HL; PLPK.on = !!HL && (!!HLP || [...HL].every((id) => { const x = LN.find((y) => y.id === id); return x && (looseOf(x) || isPl(x)); })); }   // a plate picked: everything stays, only it goes purple
  if (!inSec(l) || (HL && !HL.has(l.id) && !PLPK.on)) { plOv(me, null); me.material = MAT.far; return; }
  const mcut = Math.min(l.q, cntOf(l)[3] || 0) > 0, lo = looseOf(l);
  me.material = mcut ? P.stc : P.st;
  if (lo) { plOv(me, null); const mt = plCol(lo, false); me.material = HL && HL.has(l.id) ? MAT.hit : (P["m" + mt] || (P["m" + mt] = new THREE.MeshLambertMaterial({color: mt}))); return; }   // a plate on its own: the whole piece
  const pp = l.m.pp || {}, by = new Map();
  for (const p of PLBY.get(l.sec + "|" + l.mark) || []) { const r = pp[p.mark]; if (!r) continue; const c = HL && HLP === p.mark && HL.has(l.id) ? 0xA43BD6 : plCol(p, mcut); if (!by.has(c)) by.set(c, []); by.get(c).push(...r); }
  for (const p of PLBUY) { if (p.sec !== l.sec || !(p.asm || {})[l.mark]) continue; const r = pp[p.mark]; if (!r) continue; const c = 0xD9C27A; if (!by.has(c)) by.set(c, []); by.get(c).push(...r); }   // bought plates: sand
  plOv(me, [...by].map(([c, r]) => [c, r])); }
function plLegend() { const on = MODE === "pl" && !BLMODE && !!M; let d = $("#pllg");
  if (!on) { if (d) d.hidden = true; if (POV.size) plClear(); return; }
  if (!d) { d = document.createElement("div"); d.id = "pllg"; $("#v3").appendChild(d); }
  const es = L === "es", it = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
  d.innerHTML = it("#5C5C5B", es ? "Por cortar" : "To cut") + it("#E67E22", es ? "Hace falta (el perfil ya está cortado)" : "Needed (its steel is cut)") + it("#2F6FD6", es ? "Cortada" : "Cut") + it("#13A89E", es ? "Plegada" : "Folded") + it("#9CC7F5", es ? "Perfil cortado" : "Steel cut") + it("#D9C27A", es ? "Comprada" : "Bought"); d.hidden = false; }
function plTap(ray) {                                          // Plates tab: tap a plate = that plate everywhere it goes; tap the steel = that assembly and its plates; empty = all
  const hit = ray.intersectObjects(objs.filter((o) => inSec(o.userData)), false)[0];
  if (!hit) { if (HL) { HL = null; HLP = null; FOUND = ""; sel = null; render(); } return; }
  const l = hit.object.userData, f = hit.faceIndex * 3, pp = l.m.pp || {}, ps = PLBY.get(l.sec + "|" + l.mark) || [];
  let pm = null; for (const [k, r] of Object.entries(pp)) { for (let i = 0; i < r.length; i += 2) if (f >= r[i] && f < r[i] + r[i + 1]) { pm = k; break; } if (pm) break; }
  const p = looseOf(l) || ps.find((x) => x.mark === pm);
  if (p) { const lone = looseOf(l); if (HL && HL.size === 1 && HL.has(l.id) && (HLP === p.mark || (lone && p.line))) { HL = null; HLP = null; FOUND = ""; sel = null; render(); return; }
    const a = flyTo, b = flyToMany; flyTo = () => {}; flyToMany = () => {}; sel = !SEC && M.sections.length > 1 ? plVid(p) : p.id; try { showPlate(p); } finally { flyTo = a; flyToMany = b; }   // the view stays where it is
    if (!lone && HLP === p.mark) { HL = new Set([l.id]); FOUND += ` · <b>${esc(L === "es" ? "elegida en" : "picked in")} ${esc(l.mark)}</b>`; render(); }   // tapped in the 3D: only the ones of that assembly
    listTo(".row.sel"); return; }
  if (HL && HL.size === 1 && HL.has(l.id) && !HLP) { HL = null; FOUND = ""; render(); return; }
  HL = new Set([l.id]); HLP = null; FOUND = `<b>${esc(l.mark)}</b> · ${ps.length} ${L === "es" ? "placas" : "plates"}`; render(); }
let NCRAW = null;                                              // the NC files as they came out of Tekla, loaded the first time one is opened
async function ncRawLoad() { if (NCRAW) return NCRAW; const n = `nc${JOB.job}.json`;
  NCRAW = DEMO ? await (await fetch(n)).json() : await (await G(fileUrl(n), {}, true)).json(); return NCRAW; }
// ---------- DEMO: Steel to order - the 3D always shows what is ordered and what is not, whatever type is picked ----------
function matPaint1(me, icOff) {                                 // Steel to order: every bought bar in the colour of its own state; picked = purple
  const l = me.userData, P = plMats(); icOff(me); overlay(me, null);
  if (!inSec(l) || isPl(l) || isBought(l)) { plOv(me, null); me.material = inSec(l) ? P.st : MAT.far; return; }
  const PM = matPartsMap(), pp = l.m.pp || {}, by = new Map(); me.material = P.st;
  for (const [pm, pf] of (l.m.kit || []).map((x) => [x[0], x[1]])) { if (PLRE.test(pf)) continue; const e = PM.get(mpk(l.sec, pm, pf)); if (!e) continue;
    if (MATF.ty && blFam(e.pf) !== MATF.ty) continue; const n = matNumP(e); if (MATF.st && MATF.st !== "chk" && !n[MATF.st]) continue;
    const pick = MATP.has(e.k) && (MATPA.has(l.id) || !e.lines.some((x) => MATPA.has(x.l.id)));   // a piece an assembly put in: purple only on that assembly
    const c = pick ? 0xA43BD6 : MATSTEP === 2 && !MATF.st ? null : MATF.st ? (n.no ? 0x5C5C5B : n.ord ? 0xE0529C : n.arr ? 0x13A89E : 0x7FB2E5) : n.no ? 0x5C5C5B : 0x9CC7F5, r = pp[pm] || (l.m.kit[0][0] === pm ? l.m.br : null);
    if (c == null) continue;
    if (!r || !r.length) continue; if (!by.has(c)) by.set(c, []); by.get(c).push(...r); }
  plOv(me, [...by].map(([c, r]) => [c, r])); }
function legend3d() {                                          // the colour key in the 3D: Plates and Steel to order
  const md = !M ? null : BLMODE ? (BLS.st && BLS.st[0] === "t" ? "bl" : null) : MODE === "pl" ? "pl" : MODE === "mat" ? "mat" : null; let d = $("#pllg");
  if (md !== "pl" && POV.size) plClear();
  if (!md) { if (d) d.hidden = true; return; }
  if (!d) { d = document.createElement("div"); d.id = "pllg"; $("#v3").appendChild(d); }
  const es = L === "es", it = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
  const bt = (k, c, tx, n) => `<button class="${BLS.st === k ? "on" : BLS.st !== "t" ? "off" : ""}" data-bmst="${k}"><i style="background:${c}"></i>${tx}<b>${n}</b></button>`;
  d.classList.toggle("bl", md === "bl");
  d.innerHTML = md === "bl" ? bt("ta", "#13A89E", es ? "Con material" : "Steel here", (BLS.nav || [0, 0])[0]) + bt("tn", "#8F948D", es ? "Sin material" : "No steel yet", (BLS.nav || [0, 0])[1])
    : md === "pl" ? it("#5C5C5B", es ? "Por cortar" : "To cut") + it("#E67E22", es ? "Hace falta (el perfil ya está cortado)" : "Needed (its steel is cut)") + it("#2F6FD6", es ? "Cortada" : "Cut") + it("#13A89E", es ? "Plegada" : "Folded") + it("#9CC7F5", es ? "Perfil cortado" : "Steel cut") + it("#D9C27A", es ? "Comprada" : "Bought")
    : MATF.st ? it("#5C5C5B", es ? "Sin pedir" : "Not ordered") + it(COL[1], es ? "Pedido" : "Ordered") + it(COL[2], es ? "Llegó" : "Arrived") + it(COL[3], es ? "Cortado" : "Cut") + it("#A43BD6", es ? "Elegido para pedir" : "Picked to order")
    : MATSTEP === 2 ? it("#A43BD6", es ? "Lo que estás pidiendo" : "What you are ordering")
    : it("#5C5C5B", es ? "Falta pedir" : "To order") + it("#9CC7F5", es ? "Ya pedido o en el taller" : "Ordered or at the workshop") + it("#A43BD6", es ? "En la lista" : "In the list");
  d.hidden = false; }
// ---------- DEMO: bought / standard - a type (or a mark) that comes bought: not cut here, not ordered as steel, still followed to site ----------
const BUYK = "X__buy";
const buyv = () => st[BUYK] || {marks: [], groups: []};
function isBought(l) { const v = buyv(); return v.groups.includes(l.m.group) || v.marks.includes(l.mark); }
function buyApply() {                                          // bought: no steel to order, no beamline parts (kept aside, back when unmarked)
  for (const l of LN) { const m = l.m, b = isBought(l);
    if (b && !m._buy) { m._buy = {bar: m.bar, br: m.br}; m.bar = []; m.br = []; }
    else if (!b && m._buy && !LN.some((x) => x.m === m && isBought(x))) { m.bar = m._buy.bar; m.br = m._buy.br; delete m._buy; } } }
function plBought(p) { const a = Object.keys(p.asm || {}); return a.length > 0 && a.every((k) => { const m = M.marks[k]; const v = buyv(); return v.marks.includes(k) || (m && v.groups.includes(m.group)); }); }
function buyBtn(g) { const on = buyv().groups.includes(g), es = L === "es";
  return `<button class="gmv bm-buy${on ? " on" : ""}" data-buyg="${esc(g)}" title="${esc(on ? (es ? "Comprado / estándar · tocar para volver a fabricarlo" : "Bought / standard · tap to make it again") : (es ? "Marcar como comprado / estándar" : "Mark as bought / standard"))}">🛒</button>`; }
document.addEventListener("click", (e) => { const b = e.target.closest("[data-buyg]"); if (!b || !canWrite) return; e.stopPropagation(); e.preventDefault();
  const g = b.dataset.buyg, o = buyv(), v = {...o, marks: o.marks.slice(), groups: o.groups.slice()}, on = v.groups.includes(g), es = L === "es";
  v.groups = on ? v.groups.filter((x) => x !== g) : [...v.groups, g];
  put([[BUYK, v]], `${g}: ${on ? (es ? "se fabrica" : "made here") : (es ? "comprado / estándar" : "bought / standard")}`); }, true);
function plVid(p) { return "V__" + ((p.moved ? "M" : "P") + "|" + p.mark).replace(/[^A-Za-z0-9_|-]/g, "_"); }   // the row of a plate when all sections are shown together
function listTo(q) { requestAnimationFrame(() => { const r = $("#rows " + q); let sc = r && r.parentElement;   // bring a row into view: only the list moves, never the page
  while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
  if (r && sc && sc !== document.body) { const d = r.getBoundingClientRect().top - sc.getBoundingClientRect().top - (sc.clientHeight - r.offsetHeight) / 2; sc.scrollBy({top: d, behavior: "smooth"}); } }); }
function dwgPick(d, w) {                                       // a mark with an assembly drawing and a part drawing (same name): show the one for this tab
  if (!d || !d.k || d.k.length !== d.p.length) return d; const want = w || (BLMODE || MODE === "pl" ? "d" : "a"), p = d.p.filter((_, i) => d.k[i] === want);   // beamline / plates: the part's own sheet
  return p.length ? {...d, p} : d; }
function ncLen(nc) { let m = 0;                                // the piece's real length from the NC outlines (the header length includes angled ends)
  for (const v of Object.values(nc.ak || {})) for (const a of v || []) for (let i = 0; i < a.length; i += 2) m = Math.max(m, a[i]);
  return m || nc.d[0]; }
function blWhere(p) {                                          // capitals = the assembly (and its main piece), small letters = a piece that goes into assemblies
  const es = L === "es", a = [...p.asm.keys()];
  if (p.main) return (es ? "principal de " : "main of ") + a.join(", ");
  return (es ? "va en " : "goes in ") + a.slice(0, 3).join(", ") + (a.length > 3 ? ` +${a.length - 3}` : ""); }
// ---------- DEMO: feedback - every change shows: the row flashes, the number pops, the piece blinks in the 3D; the row stays 3 s before it goes ----------
function fxSet(pms, k, one, many, n) {
  BLS.fx = {pms: new Set(pms), k, t: Date.now(), n: n || (many ? many.length : 1)}; clearTimeout(BLS.fxT1); clearTimeout(BLS.fxT2);
  if (k === "cut") for (const pm of pms) BLS.stick.add(pm);
  BLS.fxT2 = setTimeout(() => { BLS.fx = null; if (BLMODE) render(); }, 3000);
  blFlash3d(pms, k, one, many); }
function blFlash3d(pms, k, one, many) {                         // the pieces changed blink a few times in the 3D (blue = cut, grey = undone)
  if (!scene || !THREE) return; const set = new Set(pms), ms = [], mx = new THREE.Matrix4(), mt = new THREE.MeshBasicMaterial({color: k === "un" ? 0x8F948D : 0x2F7FE0, transparent: true, opacity: 0, depthTest: false});
  const only = new Map(); for (const v of many || []) if (v.id != null) { if (!only.has(v.id)) only.set(v.id, []); only.get(v.id).push(v.ii); }
  if (one) only.set(one.id, [one.ii]);
  for (const o of objs) { const l = o.userData, info = BLMAP.get(l.id); if (!info || !inSec(l)) continue;
    for (const pm of info.pms) { if (!set.has(pm)) continue; const r = (l.m.pp || {})[pm] || l.m.br; if (!r || !r.length) continue;
      const iis = only.size ? only.get(l.id) : null; if (only.size && !iis) continue;
      const ix = o.geometry.index.array, out = []; for (let i = 0; i < r.length; i += 2) for (let q = r[i]; q < r[i] + r[i + 1]; q++) out.push(ix[q]);
      const g = new THREE.BufferGeometry(); g.setAttribute("position", o.geometry.getAttribute("position")); g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1));
      const im = new THREE.InstancedMesh(g, mt, iis ? iis.length : o.count); if (iis) iis.forEach((j, n) => { o.getMatrixAt(j, mx); im.setMatrixAt(n, mx); }); else im.instanceMatrix.copy(o.instanceMatrix);
      im.renderOrder = 9; scene.add(im); ms.push(im); } }
  if (!ms.length) return; const t0 = performance.now();
  const step = (tm) => { const u = (tm - t0) / 1300; if (u >= 1) { for (const m of ms) { m.parent && m.parent.remove(m); m.geometry.dispose(); } mt.dispose(); return; }
    mt.opacity = 0.9 * Math.max(0, Math.sin(u * Math.PI * 3)); requestAnimationFrame(step); }; requestAnimationFrame(step); }
function fxPut(changes) {                                       // Assemblies / Plates: the row changed flashes once it is drawn again
  const ks = changes.map((c) => c[0]); requestAnimationFrame(() => { for (const k of ks) {
    let r = document.querySelector(`#rows .row[data-k="${CSS.escape(k)}"], #rows .row[data-p="${CSS.escape(k)}"]`);
    if (!r && k.startsWith("P__")) { const p = PLA.find((x) => x.id === k); if (p) r = document.querySelector(`#rows .row[data-p="${CSS.escape(plVid(p))}"]`); }
    if (r) { r.classList.remove("fx"); void r.offsetWidth; r.classList.add("fx"); } } }); fx3dKeys(ks); }
// ---------- DEMO: Steel to order - its own boxes on top (not ordered / ordered / arrived / cut + the materials) and the list of what is ordered ----------
const MATF = {st: null, ty: null};
// ---------- DEMO: steel ordered piece by piece (per section): the same bars the beamline cuts ----------
const MATP = new Map();                                        // picked to order: "sec|piece" -> how many
let MPC = {key: null, map: null}, MPCOLL = new Set();
const mpk = (sec, pm, pf) => sec + "|" + pm + (MPCOLL.has(sec + "|" + pm) ? "·" + pf : "");   // one mark modelled with two profiles (df/19): one line each
function buyLen(pm, pf, len) { const nc = ncOf(pm);           // the bar to buy: the NC length when it is longer (angled ends: stair stringers 2234 -> 2344)
  return nc && nc.prof === pf && nc.d && nc.d[0] > len + 1 ? Math.round(nc.d[0]) : len; }
function matPartsMap() {                                       // every bought bar of the job, per section: what it is, how many, which assemblies
  const key = LN.length + "|" + JSON.stringify(buyv()); if (MPC.key === key && MPC.map) return MPC.map;
  const m = new Map(), pfs = new Map(); MPCOLL = new Set();
  for (const l of LN) for (const [pm, pf] of (l.m.kit || [])) { if (PLRE.test(pf)) continue; const k = l.sec + "|" + pm; if (!pfs.has(k)) pfs.set(k, pf); else if (pfs.get(k) !== pf) MPCOLL.add(k); }
  for (const l of LN) { if (isPl(l) || isBought(l)) continue;
    (l.m.kit || []).forEach(([pm, pf, len, gr, n], i) => { if (PLRE.test(pf)) return; const k = mpk(l.sec, pm, pf); let e = m.get(k);
      if (!e) m.set(k, (e = {k, sec: l.sec, pm, pf, len: buyLen(pm, pf, len), mlen: len, gr, need: 0, lines: [], grp: l.m.group, pk: k.slice(l.sec.length + 1)}));
      e.need += n * l.q; e.lines.push({l, n, main: i === 0}); }); }
  MPC = {key, map: m}; return m; }
const oKey = (e) => "O__" + lid(e.sec, e.pk || e.pm);
function matNumP(e) {                                          // to order / ordered / arrived / cut, in pieces
  const r = st[oKey(e)] || {}; let lo = 0, la = 0, lc = 0;
  for (const {l, n, main} of e.lines) { const c = cntOf(l); lo += Math.min(l.q, c[1]) * n; la += Math.min(l.q, c[2]) * n; if (main) lc += Math.min(l.q, c[3]) * n; }
  if (!e.lines.some((x) => x.main)) { let N = ((st["N__" + e.pm] || {}).cut) || 0;   // a piece counted for the whole job: shared out section by section
    for (const x of matPartsMap().values()) { if (x === e) break; if (x.pm === e.pm) N -= x.need; } lc = Math.max(0, Math.min(e.need, N)); }
  const cut = Math.min(e.need, lc), o = Math.min(e.need, Math.max(r.o || 0, lo, cut)), a = Math.min(o, Math.max(r.a || 0, la, cut));
  return {no: e.need - o, ord: o - a, arr: a - cut, cut, o, a}; }
const matLines = () => [...matPartsMap().values()].filter((e) => !SEC || e.sec === SEC);
function matSync(e2o, now, step) {                             // assemblies follow their bars: all bars ordered (arrived) -> the assembly is too
  const ch = [], seen = new Set(), PM = matPartsMap();
  for (const e of e2o.keys()) for (const {l} of e.lines) { if (seen.has(l.id)) continue; seen.add(l.id); let f = 1;
    for (const [pm, pf] of (l.m.kit || []).map((x) => [x[0], x[1]])) { if (PLRE.test(pf)) continue; const x = PM.get(mpk(l.sec, pm, pf)); if (!x) continue;
      const v = e2o.has(x) ? e2o.get(x) : (step === 1 ? matNumP(x).o : matNumP(x).a); f = Math.min(f, v / x.need); }
    const k = Math.floor(f * l.q + 1e-9), c = cntOf(l)[step]; if (k > c) ch.push([l.id, cntRec(l, step, k, now)]); }
  return ch; }
function matOrderParts(po, now) {                              // "mark as ordered": each bar picked, then the assemblies that are now complete; pieces cut from stock bars = here, from stock
  const ch = [], e2o = new Map(), e2a = new Map(), PM = matPartsMap(), left = stkPieces();
  for (const [k, n] of MATP) { const e = PM.get(k); if (!e) continue; const r = st[oKey(e)] || {}, cur = matNumP(e), o = Math.min(e.need, cur.o + n), d = o - cur.o;
    const lk = e.pf + "|" + e.len, sk = Math.min(d, left.get(lk) || 0); if (sk) left.set(lk, left.get(lk) - sk);
    const pos = {...(r.pos || {})}; if (po && d - sk > 0) pos[po] = (pos[po] || 0) + (d - sk);
    ch.push([oKey(e), {...r, sec: e.sec, mark: e.pm, o, a: cur.a + sk, ...(sk ? {stock: (r.stock || 0) + sk} : {}), pos, at: now, by: me(), log: [...(r.log || []), {o: d - sk, po, ...(sk ? {stock: sk} : {}), at: now, by: me()}].slice(-20)}]);
    e2o.set(e, o); if (sk) e2a.set(e, cur.a + sk); }
  const c1 = matSync(e2o, now, 1); ch.push(...c1);
  if (e2a.size) { const keep = ch.map(([k]) => [k, st[k]]); for (const [k, v] of ch) st[k] = v; try { for (const c of matSync(e2a, now, 2)) ch.push(c); } finally { for (const [k, v] of keep) { if (v) st[k] = v; else delete st[k]; } } }
  MATP.clear(); MATL.clear(); MATSTK = {}; MATPA.clear(); return ch; }
let MATSTK = {};                                               // bars the workshop already has, per material and length: {pf: {mm: n}}
function stkPieces() {                                         // the pieces that come out of the stock bars: "pf|len" -> how many
  const m = new Map(); for (const r of matData().out) { const s = MATSTK[r.pf]; if (!s || !r.n) continue; const used = {};
    for (const b of r.n.bars) { if ((used[b.L] || 0) >= (s[b.L] || 0)) continue; used[b.L] = (used[b.L] || 0) + 1; for (const c of b.cut) m.set(r.pf + "|" + c, (m.get(r.pf + "|" + c) || 0) + 1); } }
  return m; }
function buyOf(r) {                                            // the bars to buy of a material: all its bars less the ones in stock -> [[mm, n buy, n stock]]
  const bc = {}; r.n.bars.forEach((x) => (bc[x.L] = (bc[x.L] || 0) + 1)); const s = MATSTK[r.pf] || {};
  return Object.entries(bc).sort((a, b) => b[0] - a[0]).map(([L, n]) => { const k = Math.min(n, s[L] || 0); return [+L, n - k, k]; }); }
const buyTxt = (r) => buyOf(r).filter((x) => x[1]).map(([L, n]) => `${n} × ${mlen(L)} m`).join(" + ");
function matStock(now) {                                       // "from stock": the pieces picked are not bought - they count as here, marked stock
  const ch = [], e2o = new Map(), PM = matPartsMap();
  for (const [k, n] of MATP) { const e = PM.get(k); if (!e) continue; const r = st[oKey(e)] || {}, cur = matNumP(e), o = Math.min(e.need, cur.o + n), d = o - cur.o; if (d <= 0) continue;
    ch.push([oKey(e), {...r, sec: e.sec, mark: e.pm, o, a: cur.a + d, stock: (r.stock || 0) + d, at: now, by: me(), log: [...(r.log || []), {stock: d, at: now, by: me()}].slice(-20)}]); e2o.set(e, o); }
  const e2a = new Map([...e2o].map(([e, o]) => [e, (st[oKey(e)] || {}).a || 0]));
  const c1 = matSync(e2o, now, 1); for (const [e, o] of e2o) { const r = ch.find((c) => c[0] === oKey(e)); if (r) e2a.set(e, r[1].a); }
  ch.push(...c1, ...matSync(e2a, now, 2)); MATP.clear(); MATL.clear(); return ch; }
function ncTag(e) { if (!e.mlen || Math.abs(e.len - e.mlen) < 2) return "";
  const es = L === "es"; return ` <i class="mt-nc" title="${esc(es ? `El modelo dice ${Math.round(e.mlen)} mm; el NC pide ${Math.round(e.len)} mm (cortes inclinados). Se compra por el NC.` : `The model says ${Math.round(e.mlen)} mm; the NC needs ${Math.round(e.len)} mm (angled ends). Bought by the NC.`)}">NC</i>`; }
function mlCheck() {                                           // the steel list against Tekla's Material List reports: pieces per profile
  const ml = M && M.ml; if (!ml || !ml.p) return null; const app = new Map();
  for (const e of matPartsMap().values()) { const a = app.get(e.pf) || {q: 0, m: 0}; a.q += e.need; a.m += e.need * e.len; app.set(e.pf, a); }
  const bad = [], ok = []; for (const pf of new Set([...Object.keys(ml.p), ...app.keys()])) { const [q, mm] = ml.p[pf] || [0, 0], a = app.get(pf) || {q: 0, m: 0};
    if (/^(CC|GR|SP|DB)/i.test(pf) && !a.q && !q) continue;
    const bought = !a.q && q && LN.some((l) => isBought(l) && (l.m._buy || {}).bar && l.m.kit.some((x) => x[1] === pf));
    (q === a.q || bought ? ok : bad).push({pf, q, mm, aq: a.q, am: a.m, bought, g: (ml.g || {})[pf] || ""}); }
  return {bad: bad.sort((a, b) => a.pf.localeCompare(b.pf, undefined, {numeric: true})), ok, src: ml.src, dates: ml.dates}; }
function mlChip() { const c = mlCheck(); if (!c) return ""; const es = L === "es", n = c.bad.length;
  return `<span class="bm-sep"></span><button class="lg mt-ml${n ? " warn" : " good"}${MATF.st === "chk" ? " on" : ""}" data-mtst="chk" title="${esc(c.src)}">${n ? "⚠" : "✓"} Material List${n ? `<b>${n}</b>` : ""}</button>`; }
function mlList() { const es = L === "es", c = mlCheck(); if (!c) return;
  let h = `<div class="mt-h">${es ? "Chequeo contra la Material List de Tekla" : "Check against Tekla's Material List"} · <b>${c.ok.length}</b> ${es ? "perfiles coinciden" : "profiles match"}${c.bad.length ? ` · <b class="mt-wn">${c.bad.length}</b> ${es ? "no" : "don't"}` : ""}<small>${esc(c.src)} · ${esc(c.dates)}</small></div>`;
  h += c.bad.map((x) => `<div class="mrow mt-r mt-mlr"${x.aq ? ` data-mlk="${esc(x.pf)}"` : ""}><b>${esc(x.pf)}</b><span>${x.aq ? `${es ? "Acá" : "Here"} <b>${x.aq}</b> · Material List <b>${x.q}</b>` : `${es ? "Solo en la Material List" : "Only in the Material List"}: <b>${x.q}</b> ${es ? "piezas" : "pieces"} · ${(x.mm / 1000).toFixed(1)} m`}</span><span class="mt-po">${esc(x.g)}</span><em class="mt-wn">${x.aq ? (es ? "revisar" : "check") : (es ? "comprar aparte" : "buy separately")}</em></div>`).join("");
  h += `<div class="mt-h2">${es ? "Coinciden" : "Match"}</div>` + c.ok.map((x) => `<div class="mrow mt-r"><b>${esc(x.pf)}</b><span>${x.bought ? (es ? "comprado / estándar" : "bought / standard") : `${x.q} ${es ? "piezas" : "pieces"}`}</span><span class="mt-po"></span><em class="mt-ok">✓</em></div>`).join("");
  $("#rows").innerHTML = h; }
function matArrive(es, now) {                                  // "arrived": the bars of that order, then the assemblies
  const ch = [], e2a = new Map();
  for (const e of es) { const r = st[oKey(e)] || {}, cur = matNumP(e); if (cur.a >= cur.o) continue;
    ch.push([oKey(e), {...r, sec: e.sec, mark: e.pm, o: cur.o, a: cur.o, at: now, by: me(), log: [...(r.log || []), {a: cur.o - cur.a, at: now, by: me()}].slice(-20)}]); e2a.set(e, cur.o); }
  ch.push(...matSync(e2a, now, 2)); return ch; }
function matTop() { const on = MODE === "mat" && !BLMODE && !!M; document.body.classList.toggle("matmode", on);
  if (on) { blTabs(); $("#q").hidden = $("#flt").hidden = true; $("#pfl").hidden = true; const fl = $(".flt"); if (fl) document.documentElement.style.setProperty("--flth", fl.offsetHeight + "px"); }   // the steel list is drawn before the app's own tab marks
  let top = $("#mttop"); if (!on) { if (top) top.hidden = true; return; }
  if (!top) { top = document.createElement("div"); top.id = "mttop"; $("#steps").after(top); }
  const es = L === "es", ls = matLines(), sum = {no: 0, ord: 0, arr: 0, cut: 0}, ty = new Map();
  for (const e of ls) { const n = matNumP(e); for (const k in sum) sum[k] += n[k]; const f = blFam(e.pf); ty.set(f, (ty.get(f) || 0) + n.no); }
  const tot = sum.no + sum.ord + sum.arr + sum.cut, pc = (k) => tot ? (100 * sum[k] / tot).toFixed(1) : 0;
  const chip = (k, c, lb) => `<button class="lg${MATF.st === k ? " on" : MATF.st ? " off" : ""}" data-mtst="${k}"><i style="background:${c}"></i>${lb}<b>${sum[k]}</b></button>`;
  top.innerHTML = `<div class="bm-prog mt-prog"><i style="width:${pc("cut")}%;background:${COL[3]}"></i><i style="width:${pc("arr")}%;background:${COL[2]}"></i><i style="width:${pc("ord")}%;background:${COL[1]}"></i></div>
    <div class="steps bm-st">${chip("no", "#5C5C5B", es ? "Sin pedir" : "Not ordered")}${chip("ord", COL[1], es ? "Pedido" : "Ordered")}${chip("arr", COL[2], es ? "Llegó" : "Arrived")}${chip("cut", COL[3], es ? "Cortado" : "Cut")}<span class="bm-sep"></span>
    ${[...ty].sort((a, b) => a[0].localeCompare(b[0])).map(([g, n]) => `<button class="lg bm-ty${MATF.ty === g ? " on" : MATF.ty ? " off" : ""}" data-mtty="${esc(g)}">${esc(g)}<b>${n}</b></button>`).join("")}${mlChip()}</div>`;
  top.hidden = false; }
const MATOP = new Set(); let MQ = "";
function matRowsByGrp(es, row) { const gs = [...new Set(es.map((e) => e.grp))]; let h = "";
  for (const g of gs) { const xs = es.filter((e) => e.grp === g), op = MATOP.has(g) || !!MQ.trim() || (MATP.size && xs.some((e) => MATP.has(e.k)));
    h += `<h2 class="gh bm-gh${op ? " op" : ""}" data-mtg="${esc(g)}"><svg class="gchev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M9 6l6 6-6 6"/></svg><span>${esc(g)} · ${xs.length}</span>${MATF.st ? "" : `<button class="mt-all" data-mtall="${esc(g)}">${L === "es" ? "Todo" : "All"}</button><button class="mt-all" data-mtnone="${esc(g)}">${L === "es" ? "Nada" : "None"}</button>`}</h2>`;
    if (op) h += xs.map(row).join(""); }
  return h; }
const stkOf = (e) => (st[oKey(e)] || {}).stock || 0;            // pieces of a line that came from the workshop's stock
const gkey = (e) => MATF.by === "pf" ? e.pf : e.grp;               // the list grouped by kind of element (Columns, Beams...) or by material (UB310*40...)
function matStages(es, n) { return `<div class="mstp mt-stg"><button class="${MATSTEP === 1 ? "on" : "ok"}" data-mstep="1">1 · ${es ? "Armar la lista" : "Make the list"}${n ? ` <b>${n}</b>` : ""}</button><button class="${MATSTEP === 2 ? "on" : ""}"${n ? "" : " disabled"} data-mstep="2">2 · ${es ? "Optimizar y pedir" : "Optimise and order"}</button></div>`; }
function matGroups(q) {                                      // the list's groups: [name, [{e, q: pieces of that line in this group}]] - by type, by material or by assembly
  const ls = matLines().filter((e) => !MATF.ty || blFam(e.pf) === MATF.ty), G = new Map(), add = (g, e, n) => { if (!G.has(g)) G.set(g, new Map()); const m = G.get(g); m.set(e, (m.get(e) || 0) + n); };
  const hit = (e, g) => !q || g.toLowerCase().includes(q) || e.pm.toLowerCase().includes(q) || e.pf.toLowerCase().includes(q) || e.grp.toLowerCase().includes(q);
  if (MATF.by === "asm") { for (const e of ls) for (const {l, n} of e.lines) if (hit(e, l.mark)) add(l.mark, e, n * l.q); }
  else for (const e of ls) { const g = gkey(e); if (hit(e, g) || e.lines.some((x) => x.l.mark.toLowerCase().includes(q))) add(g, e, e.need); }
  return [...G].map(([g, m]) => [g, [...m].map(([e, n]) => ({e, q: n}))]).sort((a, b) => a[0].localeCompare(b[0], undefined, {numeric: true})); }
const MATPA = new Set();                                       // assemblies (line ids) whose material was put in the list as a whole
function asmToggle(ls, per) {                                   // an assembly tapped: its bars into the list; tapped again: out. Whether it is in is kept per assembly (MATPA), so pieces shared with another assembly never take it out. per = one assembly (3D) or all of them
  const PM = matPartsMap(), it = []; for (const ln of ls) for (const [p2, pf2, , , n2] of ln.m.kit || []) { if (PLRE.test(pf2)) continue; const x = PM.get(mpk(ln.sec, p2, pf2)); if (x) it.push([x, n2 * (per ? 1 : ln.q)]); }
  if (!it.length) return null; const inAll = ls.every((ln) => MATPA.has(ln.id)); let k = 0;
  const keep = new Map(); if (inAll) for (const ln of LN) if (MATPA.has(ln.id) && !ls.includes(ln)) for (const [p2, pf2, , , n2] of ln.m.kit || []) { const x = PM.get(mpk(ln.sec, p2, pf2)); if (x) keep.set(x.k, (keep.get(x.k) || 0) + n2); }   // what the other assemblies in the list still need
  for (const [x, n] of it) { const nn = matNumP(x).no, cur = MATP.get(x.k) || 0, v = inAll ? Math.max(cur - n, Math.min(nn, cur, keep.get(x.k) || 0)) : Math.min(nn, cur + n); if (v > 0) MATP.set(x.k, v); else MATP.delete(x.k); k += v - cur; }
  const pend = it.some(([x]) => matNumP(x).no > 0); if (inAll || pend) for (const ln of ls) inAll ? MATPA.delete(ln.id) : MATPA.add(ln.id);
  return {k, out: inAll, was: !inAll && pend && !k}; }
function asmInList(l) {                                         // Assemblies: a chip when this assembly's steel is in the Steel to order list
  if (!MATP.size) return ""; const ls = l.mem || [l], es = L === "es", a = ls.filter((x) => MATPA.has(x.id));
  if (a.length) return `<b class="mt-inl" title="${es ? "Su acero está en la lista de Steel to order" : "Its steel is in the Steel to order list"}">${es ? "En la lista de acero" : "In the steel list"}${ls.length > 1 ? ` · ${a.map((x) => esc(x.sec.replace(/^Section\s*/i, "S"))).join(", ")}` : ""}</b>`;
  const PM = matPartsMap(); let n = 0; for (const x of ls) for (const [p2, pf2] of x.m.kit || []) { const e = PM.get(mpk(x.sec, p2, pf2)); if (e && MATP.has(e.k) && !e.lines.some((y) => MATPA.has(y.l.id))) n++; }   // a piece another assembly put in does not count here
  return n ? `<b class="mt-inl part" title="${es ? "Algunas de sus piezas están en la lista de Steel to order" : "Some of its pieces are in the Steel to order list"}">${n} ${es ? (n > 1 ? "piezas en la lista" : "pieza en la lista") : (n > 1 ? "pieces in the list" : "piece in the list")}</b>` : ""; }
function grpPend(xs) { let no = 0, pk = 0; for (const {e, q} of xs) { const n = Math.min(q, matNumP(e).no); no += n; pk += Math.min(n, MATP.get(e.k) || 0); } return {no, pk}; }
function grpToggle(g) {                                         // the box of a group: all of it into the list (and open it), or all of it out
  const xs = (matGroups("").find((x) => x[0] === g) || [, []])[1], {no, pk} = grpPend(xs), out = pk >= no;
  for (const {e, q} of xs) { const nn = matNumP(e).no, cur = MATP.get(e.k) || 0, v = out ? cur - Math.min(q, nn) : Math.min(nn, MATF.by === "asm" ? cur + q : nn);
    if (v > 0) MATP.set(e.k, v); else MATP.delete(e.k); }
  if (!out) MATOP.add(g); }
function matPartsList() {                                      // stage 1: make the list - a table by kind of element, by assembly or by material; ticks never move a row; the 3D adds too
  const es = L === "es", q = MQ.trim().toLowerCase(), groups = matGroups(q);
  const nsel = [...MATP.values()].reduce((a, n) => a + n, 0); let msel = 0; for (const [k, n] of MATP) { const e = matPartsMap().get(k); if (e) msel += n * e.len; }
  const cb = (st) => `<span class="mt-cb ${st}">${st === "all" ? "✓" : st === "part" ? "–" : ""}</span>`, m1 = (x) => (x / 1000).toFixed(1);
  const by = (k, tx) => `<button data-mtby="${k}" class="${(MATF.by || "grp") === k ? "on" : ""}">${tx}</button>`;
  let h = matStages(es, nsel) + `<div class="mt-title"><h2>${es ? "Qué hay que pedir" : "What needs ordering"}</h2><span>${es ? "Armá la lista: tildá un grupo entero, abrilo para elegir piezas o tocá en el 3D" : "Make the list: tick a whole group, open it to pick pieces, or tap in the 3D"}</span></div>
    <div class="mt-bar"><div class="mtog">${by("grp", es ? "Por tipo" : "By type")}${by("asm", es ? "Por ensamble" : "By assembly")}${by("pf", es ? "Por material" : "By material")}</div>
    <input id="mtq" type="search" placeholder="${esc(T[L].blfind)}" value="${esc(MQ)}"><div class="mtog"><button data-mtshow="0" class="${!MATF.all && !MATF.only ? "on" : ""}">${es ? "Sin pedir" : "To order"}</button><button data-mtshow="1" class="${MATF.all ? "on" : ""}">${es ? "Todo" : "All"}</button><button data-mtshow="L" class="mt-onl${MATF.only ? " on" : ""}">${es ? "Solo la lista" : "Only the list"}${nsel ? ` <b>${nsel}</b>` : ""}</button></div></div>
    <table class="mt-tab"><thead><tr><th class="c"></th><th>${MATF.by === "pf" ? "Material" : MATF.by === "asm" ? (es ? "Ensamble" : "Assembly") : (es ? "Tipo de elemento" : "Kind of element")}</th><th class="n">${es ? "Piezas" : "Pieces"}</th><th class="n">${es ? "Metros" : "Metres"}</th><th class="n">${es ? "Sin pedir" : "To order"}</th><th class="n">${es ? "Pedido" : "Ordered"}</th><th class="n">${es ? "Llegó" : "Arrived"}</th><th class="n">${es ? "De stock" : "From stock"}</th><th class="n">${es ? "En la lista" : "In the list"}</th></tr></thead><tbody>`;
  const pill = (v, c) => v ? `<span class="mt-pl ${c}">${v}</span>` : `<span class="mt-0">–</span>`;
  let shown = 0;
  for (const [g, xs] of groups) {
    let need = 0, mm = 0, ord = 0, arr = 0, sk = 0;
    for (const {e, q: n0} of xs) { const n = matNumP(e), f = n0 / e.need, s0 = Math.min(stkOf(e), n.arr + n.cut); need += n0; mm += n0 * e.len; ord += Math.round(n.ord * f); arr += Math.round((n.arr + n.cut - s0) * f); sk += Math.round(s0 * f); }
    const {no, pk} = grpPend(xs); if ((!no && !MATF.all) || (MATF.only && !pk)) continue; shown++;
    const op = MATOP.has(g) || !!q || pk > 0, st = !pk ? "none" : pk >= no ? "all" : "part", g0 = xs[0].e, isA = MATF.by === "asm";
    h += `<tr class="mt-g${pk ? " on" : ""}${op ? " op" : ""}" data-mtg="${esc(g)}"><td class="c">${no && canWrite ? `<button class="mt-cbb" data-mtgc="${esc(g)}" aria-label="${esc(g)}">${cb(st)}</button>` : pk ? cb(st) : ""}</td>
      <td><div class="mt-pc"><svg class="gchev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M9 6l6 6-6 6"/></svg>${MATF.by === "pf" ? profSvg(g, 26) : ""}${isA && dwgOf(g) ? `<button class="dwg mt-dw" data-mtdw="${esc(g)}" data-w="a" aria-label="${es ? "Plano" : "Drawing"}">${DOC}</button>` : ""}<b>${esc(g)}</b><small>${isA ? esc(g0.lines.find((x) => x.l.mark === g)?.l.m.group || "") + " · " : ""}${xs.length} ${es ? "piezas distintas" : "different pieces"}</small></div></td><td class="n">${need}</td><td class="n">${m1(mm)}</td><td class="n">${pill(no, "no")}</td><td class="n">${pill(ord, "ord")}</td><td class="n">${pill(arr, "arr")}</td><td class="n">${pill(sk, "stk")}</td><td class="n">${pk ? `<b class="mt-in">${pk}</b>` : ""}</td></tr>`;
    if (op) for (const {e, q: n0} of xs) { const n = matNumP(e), nn = Math.min(n0, n.no); if ((!nn && !MATF.all) || (MATF.only && !MATP.has(e.k))) continue; const on = MATP.has(e.k), qn = MATP.get(e.k) || 0, f = n0 / e.need, s0 = Math.min(stkOf(e), n.arr + n.cut);
      h += `<tr class="mt-p${on ? " on" : ""}"${n.no ? ` data-mtp="${esc(e.k)}"` : ""}><td class="c">${n.no && canWrite ? cb(on ? (qn >= n.no ? "all" : "part") : "none") : ""}</td>
        <td><div class="mt-pc">${dwgOf(e.pm) ? `<button class="dwg mt-dw" data-mtdw="${esc(e.pm)}" aria-label="${es ? "Plano" : "Drawing"}">${DOC}</button>` : `<span class="mt-dw0"></span>`}<b>${esc(e.pm)}</b><span class="mt-d">${esc(MATF.by === "pf" ? e.grp : e.pf)} · ${Math.round(e.len)} mm${ncTag(e)}${M.sections.length > 1 && !SEC ? " · " + esc(e.sec) : ""}</span></div></td>
        <td class="n">${n0}</td><td class="n">${m1(n0 * e.len)}</td><td class="n">${pill(nn, "no")}</td><td class="n">${pill(Math.round(n.ord * f), "ord")}</td><td class="n">${pill(Math.round((n.arr + n.cut - s0) * f), "arr")}</td><td class="n">${pill(Math.round(s0 * f), "stk")}</td>
        <td class="n">${on ? `<input class="bm-q" type="number" min="1" max="${n.no}" value="${qn}" data-mtq="${esc(e.k)}" aria-label="${esc(e.pm)}">` : ""}</td></tr>`; } }
  h += `</tbody></table>`;
  if (!shown) h += `<div class="blempty">${MATF.only ? (es ? "La lista está vacía" : "The list is empty") : (es ? "Todo pedido" : "All ordered")}</div>`;
  $("#rows").innerHTML = h + `<div class="mact mt-foot"><span>${nsel ? `${es ? "En la lista" : "In the list"}: <b>${nsel}</b> ${es ? "piezas" : "pieces"} · ${MATP.size} ${es ? "marcas" : "marks"} · ${m1(msel)} m` : (es ? "La lista está vacía" : "The list is empty")}</span>${nsel ? `<button data-mtclr="1">${es ? "Vaciar" : "Clear"}</button>` : ""}<button class="go" data-mstep="2"${nsel ? "" : " disabled"}>${es ? "Optimizar" : "Optimise"} →</button></div>`;
  matFoot();
  const qi = $("#mtq"); if (MATF.focusQ) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); MATF.focusQ = false; } }
const FAMN = {UB: ["Viga I", "I beam"], UC: ["Columna H", "H column"], PFC: ["Canal U", "Channel"], EA: ["Ángulo igual", "Equal angle"], L: ["Ángulo", "Angle"], UA: ["Ángulo desigual", "Unequal angle"], UEA: ["Ángulo desigual", "Unequal angle"],
  RHS: ["Tubo rectangular", "Rectangular tube"], SHS: ["Tubo cuadrado", "Square tube"], CHS: ["Caño redondo", "Round tube"], ROD: ["Barra redonda", "Round bar"], D: ["Barra redonda", "Round bar"], C: ["Perfil C", "C section"], Z: ["Perfil Z", "Z section"], FL: ["Planchuela", "Flat bar"]};
function profSvg(pf, sz) {                                       // the real shape of a section, drawn small: I, H, U, angle, tube, round, C, Z
  const f = famOf(pf), d = (pf.match(/[\d.]+/g) || []).map(Number), s = sz || 40, c = "#3A3A3A", fl = "#BFEFC5";
  let b = ""; const R = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  if (f === "UB" || f === "UC") { const w = f === "UC" ? 34 : 22; b = `<path d="M${20 - w / 2} 4h${w}v4h-${w / 2 - 2}v24h${w / 2 - 2}v4h-${w}v-4h${w / 2 - 2}v-24h-${w / 2 - 2}z"/>`; }
  else if (f === "PFC") b = `<path d="M10 4h20v4h-16v24h16v4h-20z"/>`;
  else if (f === "EA" || f === "L") b = `<path d="M8 4h4v28h24v4h-28z"/>`;
  else if (f === "UA" || f === "UEA") b = `<path d="M10 4h4v28h16v4h-20z"/>`;
  else if (f === "RHS") b = `<path fill-rule="evenodd" d="M4 10h32v20h-32zM7 13v14h26v-14z"/>`;
  else if (f === "SHS") b = `<path fill-rule="evenodd" d="M6 6h28v28h-28zM9 9v22h22v-22z"/>`;
  else if (f === "CHS") b = `<path fill-rule="evenodd" d="M20 4a16 16 0 1 0 .01 0zM20 8a12 12 0 1 1-.01 0z"/>`;
  else if (f === "ROD" || f === "D" || f === "CABLE") b = `<circle cx="20" cy="20" r="11"/>`;
  else if (f === "C") b = `<path d="M30 9v-5h-18v32h18v-5h-3v2h-12v-26h12v2z"/>`;
  else if (f === "Z") b = `<path d="M8 9v-5h14v28h10v-5h3v8h-16v-28h-8v2z"/>`;
  else b = R(6, 14, 28, 12);
  return `<svg class="mt-prof" width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true"><g fill="${fl}" stroke="${c}" stroke-width="1.4" stroke-linejoin="round">${b}</g></svg>`; }
function profName(pf) { const n = FAMN[famOf(pf)], es = L === "es"; return n ? n[es ? 0 : 1] : ""; }
function matOpt() {                                            // stage 2: the list joined by material - bars to buy, lengths, order
  const t = T[L], es = L === "es", {out, np} = matData(); if (!np) { MATSTEP = 1; matPartsList(); return; }
  let h = matStages(es, np) + `<div class="mt-title"><h2>${es ? "Cómo se compra" : "How it is bought"}</h2><span>${es ? "Lo de la lista, junto por material. Abrí un material para ver sus barras, los largos y el stock" : "The list joined by material. Open a material to see its bars, lengths and stock"}</span></div>
    <table class="mt-tab mt-opt"><thead><tr><th>${es ? "Material" : "Material"}</th><th class="n">${es ? "Piezas" : "Pieces"}</th><th class="n">${es ? "Metros" : "Metres"}</th><th class="n">${es ? "Barras necesarias" : "Bars needed"}</th><th class="n">${es ? "De stock" : "From stock"}</th><th class="n">${es ? "A comprar" : "To buy"}</th><th class="n">${es ? "Desperdicio" : "Offcut"}</th></tr></thead><tbody>`;
  let bars = 0, bm = 0, sb = 0;
  for (const r of out) { const op = MATOPEN.has(r.pf), w = r.n && r.n.bm ? Math.round(100 * (r.n.bm - r.tot) / r.n.bm) : null; if (r.n) for (const [L, n, k] of buyOf(r)) { bars += n; bm += n * L; sb += k; }
    h += `<tr class="mt-g${op ? " op" : ""}" data-mo="${esc(r.pf)}"><td><div class="mt-pc"><svg class="gchev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M9 6l6 6-6 6"/></svg>${profSvg(r.pf, 28)}<b>${esc(r.pf)}</b><small>${esc(r.gr)}</small></div></td><td class="n">${r.pcs.length}</td><td class="n">${(r.tot / 1000).toFixed(1)}</td>
      ${r.n ? (() => { const bo = buyOf(r), tx = (f) => bo.filter((x) => x[f]).map((x) => `${x[f]} × ${mlen(x[0])} m`).join("<br>");
        return `<td class="n">${bo.map(([L, n, k]) => `${n + k} × ${mlen(L)} m`).join("<br>")}</td><td class="n">${bo.some((x) => x[2]) ? `<span class="mt-pl stk">${tx(2)}</span>` : `<span class="mt-0">–</span>`}</td><td class="n"><b class="mt-buy">${tx(1) || (es ? "nada" : "nothing")}</b>${r.n.long.length ? `<br><span class="mt-wn">${r.n.long.length} ${es ? "no entran: pedido especial" : "too long: special order"}</span>` : ""}</td>`; })()
        : `<td class="n" colspan="3">${esc(t.mlen)}</td>`}<td class="n">${w == null ? "" : `<span class="mt-w${w > 15 ? " hi" : w > 8 ? " md" : ""}">${w}%</span>`}</td></tr>`;
    if (op) { const tip = !r.best ? "" : r.isBest ? `<div class="mtipb ok">✓ ${esc(t.misbest)}</div>` : `<button class="mtipb" data-mbest="${esc(r.pf)}">★ ${esc(t.mbestis)} <b>${matBuy({n: r.best.n}).join(" + ")}</b> · ${r.best.w}% <span>${esc(t.muse)}</span></button>`;
      h += `<tr class="mdet"><td colspan="7"><div class="mt-ph">${profSvg(r.pf, 84)}<div><div class="mt-phn">${esc(r.pf.replace(/\*/g, " × "))}</div><div class="mt-phd">${esc(profName(r.pf))} · ${esc(r.gr)} · ${r.pcs.length} ${es ? "piezas" : "pieces"} · ${(r.tot / 1000).toFixed(1)} m</div></div></div>${tip}<div class="msub">${esc(t.mhave)}</div><div class="mstk">${stockList(r.pf).map((m) => `<button data-stk="${esc(r.pf)}" data-m="${m}" class="${r.on.includes(m) ? "on" : ""}">${mlen(m * 1000)} m</button>`).join("")}<button data-stkadd="${esc(r.pf)}" title="${esc(t.madd)}">+</button></div>${r.n ? `<div class="msub">${es ? "¿Hay barras en el taller? Poné cuántas: se descuentan de la compra y sus piezas quedan como \"de stock\"" : "Bars already at the workshop? Enter how many: they come off the order and their pieces are marked \"from stock\""}</div>
        <table class="mt-skt"><thead><tr><th>${es ? "Largo" : "Length"}</th><th>${es ? "Necesarias" : "Needed"}</th><th>${es ? "En el taller" : "At the workshop"}</th><th>${es ? "A comprar" : "To buy"}</th></tr></thead><tbody>${buyOf(r).map(([L, n, k]) => `<tr><td><b>${mlen(L)} m</b></td><td>${n + k}</td><td><input type="number" min="0" max="${n + k}" value="${k}" data-mtsk="${esc(r.pf)}|${L}" aria-label="${mlen(L)} m ${es ? "en el taller" : "at the workshop"}"></td><td><b class="mt-buy">${n}</b></td></tr>`).join("")}</tbody></table>` + matBars(r, t) : ""}</td></tr>`; } }
  h += `</tbody></table>`; const tot = `<span class="mt-totf">${es ? "Total de la orden" : "Order total"}: <b>${bars}</b> ${es ? "barras a comprar" : "bars to buy"} · <b>${(bm / 1000).toFixed(0)}</b> m${sb ? ` · ${sb} ${es ? "de stock" : "from stock"}` : ""}</span>`;
  const foot = `<button data-mstep="1">← ${es ? "Lista" : "List"}</button>${tot}<button data-mtpdf="1" title="${es ? "Para mandar a cotizar o comparar" : "To send for a quote or compare"}">⤓ PDF</button><button data-mcsv="1">⤓ Excel</button>${canWrite ? `<button class="go" data-mtnew="1">${es ? "Generar orden" : "Create order"} →</button>` : ""}`;
  $("#rows").innerHTML = h + `<div class="mact mt-foot">${foot}</div>`; matFoot(); }
function matStList() {                                         // what is ordered / arrived / cut; ordered by order number
  if (MATF.st === "chk") { mlList(); return; }
  const es = L === "es", k = MATF.st, ls = matLines().filter((e) => matNumP(e)[k] > 0 && (!MATF.ty || blFam(e.pf) === MATF.ty));
  let h = `<div class="mt-h">${esc(es ? {no: "Sin pedir", ord: "Pedido, todavía no llegó", arr: "Llegó, falta cortar", cut: "Cortado"}[k] : {no: "Not ordered", ord: "Ordered, not arrived yet", arr: "Arrived, not cut yet", cut: "Cut"}[k])} · <b>${ls.reduce((a, e) => a + matNumP(e)[k], 0)}</b></div>`;
  if (k === "ord") { const byPo = new Map(); for (const e of ls) { const po = matPo(e) || (es ? "sin número" : "no number"); if (!byPo.has(po)) byPo.set(po, []); byPo.get(po).push(e); }
    for (const [po, xs] of byPo) h += `<div class="mslist"><div class="mlh"><b>${es ? "Orden" : "PO"} ${esc(po)}</b>&nbsp;· ${xs.reduce((a, e) => a + matNumP(e).ord, 0)} ${es ? "piezas" : "pieces"}${canWrite ? `<button class="mt-arr" data-mtarr="${esc(po)}">✓ ${es ? "Llegó todo" : "All arrived"}</button>` : ""}</div>` + xs.map((e) => matStRow(e, k)).join("") + `</div>`; }
  else h += matRowsByGrp(ls, (e) => matStRow(e, k));
  if (!ls.length) h += `<div class="blempty">${es ? "Nada en este estado" : "Nothing at this step"}</div>`;
  $("#rows").innerHTML = h; }
function blMatAfter(changes) {                                 // a cut on the beamline: its steel was here. Not ordered -> "from stock"; assemblies whose steel is all here -> Material arrived
  const ids = new Set(changes.map(([k]) => k)), LID = new Set(LN.map((l) => l.id));
  if (![...ids].some((k) => k.startsWith("N__") || LID.has(k))) return changes;
  const PM = matPartsMap(), b4 = new Map(); for (const e of PM.values()) b4.set(e, matNumP(e));
  const keep = changes.map(([k]) => [k, st[k]]); for (const [k, v] of changes) { if (v) st[k] = v; else delete st[k]; }
  const now = new Date().toISOString(), ex = [], e2a = new Map();
  try {
    for (const e of PM.values()) { const a = b4.get(e), z = matNumP(e), d = z.cut - a.cut; if (d <= 0) continue;
      e2a.set(e, z.a); const sk = Math.max(0, d - a.arr - a.ord);           // cut first from what arrived, then from what was ordered, the rest from stock
      if (sk > 0) { const r = st[oKey(e)] || {}; ex.push([oKey(e), {...r, sec: e.sec, mark: e.pm, o: z.o, a: z.a, stock: (r.stock || 0) + sk, at: now, by: me(), log: [...(r.log || []), {stock: sk, at: now, by: me()}].slice(-20)}]); } }
    if (e2a.size) for (const c of matSync(e2a, now, 2)) if (!ids.has(c[0])) ex.push(c);
  } finally { for (const [k, v] of keep) { if (v) st[k] = v; else delete st[k]; } }
  return ex.length ? [...changes, ...ex] : changes; }
function matPo(e) { const r = st[oKey(e)] || {}, p = Object.keys(r.pos || {}); if (p.length) return p[p.length - 1]; for (const {l} of e.lines) { const x = st[l.id]; if (x && x.po) return x.po; } return ""; }
function matStRow(e, k) { const es = L === "es", r = st[oKey(e)] || {}, n = matNumP(e)[k];
  return `<div class="mrow mt-r" data-mtk="${esc(e.k)}"><b>${esc(e.pm)}</b><em>×${n}</em><span>${esc(M.sections.length > 1 && !SEC ? e.sec + " · " : "")}${esc(e.pf)} · ${Math.round(e.len)} mm${ncTag(e)}</span><span class="mt-po">${r.stock ? `<i class="mt-stk">${es ? "stock" : "from stock"} ${r.stock}</i> ` : ""}${r.at ? esc(when(r.at)) : ""}</span>${k === "ord" && canWrite ? `<button class="mt-arr1" data-mtarr1="${esc(e.k)}" title="${es ? "Llegó" : "Arrived"}">✓ ${es ? "Llegó" : "Arrived"}</button>` : ""}</div>`; }
document.addEventListener("click", (e) => { if (MODE !== "mat" || BLMODE) return;
  if (e.target.closest("#rows .bm-q")) { e.stopPropagation(); return; }
  const b = e.target.closest("#mttop [data-mtst],#mttop [data-mtty],#rows [data-mtclr],#rows [data-mtk],#rows [data-mtp],#rows [data-mtg],#rows [data-mtall],#rows [data-mtnone],#rows [data-mtarr],#rows [data-mtarr1],#rows [data-mtstk],#rows [data-mlk],#rows [data-mtgc],#rows [data-mtby],#rows [data-mtshow],#rows [data-mtdw],#rows [data-mtpdf],#rows [data-mtnew]"); if (!b) return; e.stopPropagation();
  const PM = matPartsMap(), now = new Date().toISOString(), es = L === "es";
  if (b.dataset.mtall || b.dataset.mtnone) { const g = b.dataset.mtall || b.dataset.mtnone; for (const x of matLines()) if (x.grp === g && (!MATF.ty || blFam(x.pf) === MATF.ty)) { const n = matNumP(x).no; if (b.dataset.mtall && n > 0) MATP.set(x.k, n); else MATP.delete(x.k); } MATOP.add(g); render(); return; }
  if (b.dataset.mtclr) { MATP.clear(); MATPA.clear(); render(); return; }
  if (b.dataset.mtdw) { openDwg(b.dataset.mtdw, b.dataset.w || "d"); return; }
  if (b.dataset.mtpdf) { matPdf(); return; }
  if (b.dataset.mtnew) { ordDlg(); return; }
  if (b.dataset.mtby) { MATF.by = b.dataset.mtby; MATOP.clear(); render(); return; }
  if (b.dataset.mtshow) { MATF.all = b.dataset.mtshow === "1"; MATF.only = b.dataset.mtshow === "L"; render(); return; }
  if (b.dataset.mtgc) { grpToggle(b.dataset.mtgc); render(); return; }
  if (b.dataset.mtstk) { if (!canWrite || !MATP.size) return; if (MATF.sure !== "stk") { MATF.sure = "stk"; render(); setTimeout(() => { if (MATF.sure === "stk") { MATF.sure = null; render(); } }, 4000); return; }
    MATF.sure = null; const n = [...MATP.values()].reduce((a, x) => a + x, 0), ch = matStock(now); if (ch.length) put(ch, `${n} ${es ? "piezas: de stock" : "pieces: from stock"}`); return; }
  if (b.dataset.mlk) { MATF.ty = null; MQ = b.dataset.mlk; MATF.st = null; MATOP.clear(); render(); return; }
  if (b.dataset.mtg) { const g = b.dataset.mtg; MATOP.has(g) ? MATOP.delete(g) : MATOP.add(g); render(); return; }
  if (b.dataset.mtp) { const x = PM.get(b.dataset.mtp); if (!x) return; if (MATP.has(x.k)) MATP.delete(x.k); else MATP.set(x.k, matNumP(x).no); render(); matFx(x.k); return; }
  if (b.dataset.mtarr1) { const x = PM.get(b.dataset.mtarr1); if (x && canWrite) { const ch = matArrive([x], now); if (ch.length) put(ch, `${x.pm}: ${es ? "llegó" : "arrived"}`); } return; }
  if (b.dataset.mtarr) { const po = b.dataset.mtarr, none = /sin número|no number/.test(po), xs = matLines().filter((x) => matNumP(x).ord > 0 && (none ? !matPo(x) : matPo(x) === po));
    if (!canWrite || !xs.length) return;
    if (MATF.sure !== po) { MATF.sure = po; b.textContent = es ? "¿Seguro? Tocá otra vez" : "Sure? Tap again"; b.classList.add("sure"); setTimeout(() => { if (MATF.sure === po) { MATF.sure = null; render(); } }, 4000); return; }
    MATF.sure = null; const ch = matArrive(xs, now); if (ch.length) put(ch, `${es ? "Orden" : "PO"} ${po}: ${es ? "llegó" : "arrived"}`); return; }
  if (b.dataset.mtk) { const x = PM.get(b.dataset.mtk); if (x) { const ids = x.lines.map((y) => y.l.id); if (ids.length === 1) flyTo(ids[0]); else flyToMany(ids); } return; }
  if (b.dataset.mtst) MATF.st = MATF.st === b.dataset.mtst ? null : b.dataset.mtst; else MATF.ty = MATF.ty === b.dataset.mtty ? null : b.dataset.mtty; render(); }, true);
$("#rows").addEventListener("input", (e) => { if (MODE === "mat" && !BLMODE && e.target.id === "mtq") { MQ = e.target.value; MATF.focusQ = true; render(); } });
$("#rows").addEventListener("change", (e) => { const sk = MODE === "mat" && !BLMODE && e.target.dataset.mtsk; if (sk) { const i = sk.lastIndexOf("|"), pf = sk.slice(0, i), L = sk.slice(i + 1);
    MATSTK[pf] = {...(MATSTK[pf] || {}), [L]: Math.max(0, Math.min(+e.target.max, parseInt(e.target.value, 10) || 0))}; render(); return; } });
$("#rows").addEventListener("change", (e) => { const k = MODE === "mat" && !BLMODE && e.target.dataset.mtq; if (!k) return; const x = matPartsMap().get(k); if (!x) return;
  const n = Math.max(0, Math.min(matNumP(x).no, parseInt(e.target.value, 10) || 0)); if (n) MATP.set(k, n); else MATP.delete(k); render(); });
function matFx(k) { requestAnimationFrame(() => { const r = document.querySelector(`#rows [data-mtp="${CSS.escape(k)}"]`); if (r) { r.classList.remove("fx-cut"); void r.offsetWidth; r.classList.add("fx-cut"); } }); }
function matTap(ray) {                                         // a tap in the 3D picks that bar (in that section), not the whole assembly
  const hit = ray.intersectObjects(objs.filter((o) => inSec(o.userData) && !isPl(o.userData)), false)[0];
  if (!hit) return;                                             // a tap on empty space changes nothing (the list stays)
  const l = hit.object.userData, f = hit.faceIndex * 3, pp = l.m.pp || {}, PM = matPartsMap();
  let pm = null; for (const [k, r] of Object.entries(pp)) { for (let i = 0; i < r.length; i += 2) if (f >= r[i] && f < r[i] + r[i + 1]) { pm = k; break; } if (pm) break; }
  if (MATF.by === "asm") { const r = asmToggle([l], true), es = L === "es"; MATF.st = null; MATOP.add(l.mark); MATSTEP = 1; render();
    if (r && r.out) toast(`${l.mark}: ${es ? "sacado de la lista" : "taken out of the list"}`); else if (r && r.was) toast(`${l.mark}: ${es ? "sus piezas ya estaban en la lista" : "its pieces were already in the list"}`); else if (!r || !r.k) toast(`${l.mark}: ${es ? "ya está todo pedido" : "all ordered"}`); listTo(`[data-mtg="${CSS.escape(l.mark)}"]`); return; }
  if (!pm) pm = (l.m.kit || [[l.mark]])[0][0]; const x = PM.get(mpk(l.sec, pm, ((l.m.kit || []).find((y) => y[0] === pm) || [])[1])); if (!x) return;
  const n = matNumP(x).no; if (n <= 0) { toast(`${x.pm}: ${L === "es" ? "ya está pedida" : "already ordered"}`); return; }
  const viaA = x.lines.some((y) => MATPA.has(y.l.id)), cur = MATP.get(x.k) || 0;
  if (cur && viaA && !MATPA.has(l.id)) { if (cur >= n) { toast(`${x.pm}: ${L === "es" ? "ya está en la lista (va con " : "already in the list (with "}${x.lines.filter((y) => MATPA.has(y.l.id)).map((y) => y.l.mark).join(", ")})`); return; } MATP.set(x.k, cur + 1); }   // one more of a piece an assembly put in
  else if (cur && viaA) { toast(`${x.pm}: ${L === "es" ? "va con el ensamble " : "goes with assembly "}${l.mark} · ${L === "es" ? "pasá a \"Por ensamble\" para sacarlo" : "use \"By assembly\" to take it out"}`); return; }
  MATF.st = null; if (cur && !viaA) MATP.delete(x.k); else if (!cur) MATP.set(x.k, 1); MATOP.add(gkey(x)); MATSTEP = 1; render(); matFx(x.k); listTo(`[data-mtp="${CSS.escape(x.k)}"]`); }   // the piece tapped: one; the row: all that are left
function blink3d(items, color) {                               // a few pieces blink in the 3D: [{o: mesh, r: faces or null, ii: copies or null}]
  if (!scene || !THREE || !items.length) return; const mt = new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0, depthTest: false}), ms = [], mx = new THREE.Matrix4();
  for (const {o, r, ii} of items) { const ix = o.geometry.index.array, out = []; if (r) for (let i = 0; i < r.length; i += 2) for (let q = r[i]; q < r[i] + r[i + 1]; q++) out.push(ix[q]);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", o.geometry.getAttribute("position")); g.setIndex(r ? new THREE.BufferAttribute(new Uint32Array(out), 1) : o.geometry.index);
    const im = new THREE.InstancedMesh(g, mt, ii ? ii.length : o.count); if (ii) ii.forEach((j, n) => { o.getMatrixAt(j, mx); im.setMatrixAt(n, mx); }); else im.instanceMatrix.copy(o.instanceMatrix);
    im.renderOrder = 9; scene.add(im); ms.push(im); }
  const t0 = performance.now(), step = (tm) => { const u = (tm - t0) / 1300; if (u >= 1) { for (const m of ms) { m.parent && m.parent.remove(m); m.geometry.dispose(); } mt.dispose(); return; }
    mt.opacity = 0.85 * Math.max(0, Math.sin(u * Math.PI * 3)); requestAnimationFrame(step); }; requestAnimationFrame(step); }
function fx3dKeys(ks) {                                        // what a change touched, lit for a moment: assemblies, plates, bars
  if (BLMODE) return; const items = [], byId = new Map(objs.map((o) => [o.userData.id, o])), PM = MODE === "mat" ? matPartsMap() : null;
  for (const k of ks) { const o = byId.get(k); if (o) { items.push({o, r: MODE === "mat" ? o.userData.m.br : null}); continue; }
    if (k.startsWith("P__")) { const p = PLA.find((x) => x.id === k); if (!p) continue; if (p.line) { const lo = byId.get(p.line.id); if (lo) items.push({o: lo}); continue; }
      for (const a of Object.keys(p.asm || {})) { const lo = byId.get(LN.find((x) => x.sec === p.sec && x.mark === a)?.id); const r = lo && (lo.userData.m.pp || {})[p.mark]; if (lo && r) items.push({o: lo, r}); } }
    if (k.startsWith("O__") && PM) { const e = [...PM.values()].find((x) => oKey(x) === k); if (!e) continue; for (const {l} of e.lines) { const lo = byId.get(l.id), r = lo && ((l.m.pp || {})[e.pm] || l.m.br); if (lo && r) items.push({o: lo, r}); } } }
  blink3d(items.slice(0, 400), 0x19D42F); }
function matFoot() { const f = $("#rows .mt-foot"), r = $("#rows"); if (!f || !r) return;   // the order bar always at the bottom of the window, under the list
  const b = r.getBoundingClientRect(); f.style.left = b.left + "px"; f.style.width = b.width + "px"; }
addEventListener("resize", () => { if (MODE === "mat") matFoot(); });

let DUPC = {m: null, map: null};
function caseDup(mark) {                                       // two marks that only differ in capitals (SP/2 and sp/2) are different pieces: say so on the row
  if (!M) return ""; if (DUPC.m !== M) { const by = new Map(), add = (x) => { if (!x) return; const k = String(x).toLowerCase(); if (!by.has(k)) by.set(k, new Set()); by.get(k).add(String(x)); };
    for (const [k, v] of Object.entries(M.marks || {})) { add(k); for (const it of v.kit || []) add(it[0]); } for (const k of Object.keys(M.parts || {})) add(k);
    DUPC = {m: M, map: by}; }
  const o = [...(DUPC.map.get(String(mark).toLowerCase()) || [])].filter((x) => x !== mark); if (!o.length) return "";
  const es = L === "es"; return `<span class="cdup" title="${esc(es ? `${mark} y ${o.join(", ")} son piezas distintas (otros agujeros) - no las mezcles` : `${mark} and ${o.join(", ")} are different pieces (other holes) - don't mix them up`)}">⚠ ${es ? "no es" : "not"} ${esc(o.join(", "))}</span>`; }

function hlInSec() { return HL ? [...HL].filter((id) => { const x = LN.find((y) => y.id === id); return x && (!SEC || x.sec === SEC); }) : []; }   // what a search lit, in the section picked
function foundBtns(mark) { const es = L === "es";                // on the "found" line: the part drawing, and go to it in the 3D
  return `<span class="fbt">${dwgOf(mark) ? `<button data-fdwg="${esc(mark)}" title="${es ? "Plano" : "Drawing"}">${DOC}</button>` : ""}<button data-ffly="1" title="${es ? "Ver en el 3D" : "Show in the 3D"}">◎</button></span>`; }
document.addEventListener("click", (e) => { const b = e.target.closest(".found [data-fdwg],.found [data-ffly]"); if (!b) return; e.stopPropagation();
  if (b.dataset.fdwg) { const d = dwgOf(b.dataset.fdwg); if (!d) return; const p = d.k && d.k.length === d.p.length ? d.p.filter((_, i) => d.k[i] === "d") : [];
    dwgPages(b.dataset.fdwg, d, p.length ? p : d.p); return; }
  const hs = hlInSec(); if (hs.length === 1) flyTo(hs[0]); else if (hs.length) flyToMany(hs); }, true);

// ---------- a plate's own steps (this job): Cut / Folded / Galv-paint / Done, picked by hand ----------
const PRTK = "X__prt"; let PRTE = null;
function plRouteModal() { const m = $("#kitm"), t = T[L], es = L === "es";
  if (!PRTE) { if (m.dataset.prt) { m.hidden = true; m.innerHTML = ""; m.dataset.prt = ""; } return; }
  m.hidden = false; m.dataset.prt = "1"; m.dataset.key = "";
  m.innerHTML = `<div class="kbox kq"><button class="kx" data-px="1" aria-label="Close">×</button><div class="kh">${esc(PRTE.mk)}</div><div class="nl">${esc(es ? "Los pasos de esta placa (solo en este trabajo)" : "The steps of this plate (this job only)")}</div>
    <div class="rtl">${[1, 2, 3, 4].map((i) => `<button data-ps="${i}" class="${PRTE.steps.has(i) ? "on" : ""}" style="--w:${PCOL[i]}"><i></i>${esc(t.PS[i])}</button>`).join("")}</div>
    <div class="nbtn"><button data-pd="1">${esc(es ? "Volver a lo de siempre" : "Back to usual")}</button><button data-pok="1" class="go">${esc(t.rsave)}</button></div></div>`;
  m.onclick = (e) => { const b = e.target.closest("[data-ps],[data-px],[data-pd],[data-pok]");
    if (e.target === m || (b && b.dataset.px)) { PRTE = null; plRouteModal(); return; } if (!b) return;
    if (b.dataset.ps) { const i = +b.dataset.ps; if (i !== 4) PRTE.steps.has(i) ? PRTE.steps.delete(i) : PRTE.steps.add(i); plRouteModal(); return; }   // Done always stays
    const v = {...(st[PRTK] || {})}, mk = PRTE.mk; if (b.dataset.pd) delete v[mk]; else v[mk] = [...PRTE.steps].sort((a, c) => a - c);
    PRTE = null; plRouteModal(); put([[PRTK, v]], `${mk}: ${t.rsaved}`); }; }
function plRtBtn(E) { if (!canWrite) return ""; const own = Array.isArray((st[PRTK] || {})[E.mark]), es = L === "es";
  return `<button class="dwg prt${own ? " own" : ""}" data-prt="${esc(E.mark)}" title="${esc(es ? "Pasos de esta placa" : "Steps of this plate")}">${RTI}</button>`; }
document.addEventListener("click", (e) => { const b = e.target.closest("#rows [data-prt]"); if (!b) return; e.stopPropagation();
  const E = PLA.find((p) => p.mark === b.dataset.prt); if (!E) return; PRTE = {mk: E.mark, steps: new Set(psteps(E))}; plRouteModal(); }, true);

function plNeed(E) {                                            // a plate: how many are needed now (the steel of their assembly is cut) and for which assemblies
  const ps = E.virt ? E.parts : [E]; let need = 0, cut = 0; const at = new Set();
  for (const p of ps) { cut += pcnt(p)[1] || 0;
    for (const l of LN) { if (l.sec !== p.sec || !(l.m.pp || {})[p.mark]) continue; const c3 = Math.min(l.q, cntOf(l)[3] || 0); if (!c3) continue;
      const n = ((l.m.kit || []).find((r) => r[0] === p.mark) || [])[4] || 1; need += n * c3; at.add(l.mark); } }
  const k = need - cut; if (k <= 0) return ""; const es = L === "es";
  return ` · <span class="pneed">${es ? "hacen falta ya" : "needed now"}: ${k} (${esc([...at].join(", "))})</span>`; }

// ---------- a plate that comes bought (e.g. stair treads): out of the plasma list, still shown where it goes ----------
let PLBUY = [], PLBO = false;
const plBuySelf = (p) => (buyv().plates || []).includes(p.mark);
function plBuyBtn(E) { if (!canWrite) return ""; const es = L === "es", on = plBuySelf(E);
  return `<button class="dwg plbuy${on ? " on" : ""}" data-plbuy="${esc(E.mark)}" title="${esc(on ? (es ? "Comprada · tocar para cortarla acá" : "Bought · tap to cut it here") : (es ? "Marcar como comprada" : "Mark as bought"))}">🛒</button>`; }
function plBuyList() { if (!PLBUY.length) return ""; const es = L === "es", by = new Map();
  for (const p of PLBUY) { const e = by.get(p.mark) || {mark: p.mark, size: p.size, comp: p.comp, q: 0}; e.q += p.q || 0; by.set(p.mark, e); }
  let h = `<h2 class="gh plbuyh${PLBO ? " op" : ""}" data-plbo="1"><span>🛒 ${es ? "Compradas" : "Bought"} · ${by.size}</span></h2>`;
  if (PLBO) for (const e of by.values()) h += `<div class="row plbr"><div class="top"><div class="info"><div class="mk">${esc(e.mark)}${e.q > 1 ? `<em>×${e.q}</em>` : ""}</div><div class="dt">${esc(e.size)} · ${esc(String(e.comp || "").replace(/^#\d+\s*/, ""))}</div></div>${plBuyBtn(e)}</div></div>`;
  return h; }
document.addEventListener("click", (e) => { const b = e.target.closest("#rows [data-plbuy],#rows [data-plbo]"); if (!b) return; e.stopPropagation(); e.preventDefault();
  if (b.dataset.plbo) { PLBO = !PLBO; render(); return; } if (!canWrite) return;
  const mk = b.dataset.plbuy, o = buyv(), pl = (o.plates || []).slice(), on = pl.includes(mk), es = L === "es";
  put([[BUYK, {...o, plates: on ? pl.filter((x) => x !== mk) : [...pl, mk]}]], `${mk}: ${on ? (es ? "se corta acá" : "cut here") : (es ? "comprada" : "bought")}`); }, true);

async function dwgPages(mark, d, pages) {                       // a drawing, only these sheets (loads the book like openDwg)
  pdfView(mark, null, pages);
  try { if (!BOOKS[d.b]) BOOKS[d.b] = await (await G(fileUrl(d.b), {}, true)).arrayBuffer(); if (PV && PV.mark === mark) pdfView(mark, BOOKS[d.b], pages); }
  catch (e) { pdfClose(); toast(T[L].nodwg); } }

// ---------- the saw cuts up to 45 deg: pieces with a steeper end are cut straight and finished in the workshop ----------
function pmAng(pm) { const a = (ncOf(pm) || {}).ang; return a ? Math.max(...a.map(Math.abs)) : 0; }
function angTag(pm) { const a = pmAng(pm); if (a <= 45) return ""; const es = L === "es";
  return ` <span class="angt" title="${esc(es ? `Corte a ${Math.round(a)}° (la sierra llega a 45°)` : `${Math.round(a)}° cut (the saw goes to 45°)`)}">⚠ ${Math.round(a)}°</span>`; }
// ---------- a note on a beamline piece (e.g. "cut straight, 53 deg still to do"): shown on its row and on its assemblies ----------
const NOTEK = "X__note"; let NOTEE = null;
const pmNote = (pm) => (st[NOTEK] || {})[pm] || null;
function noteBtn(pm) { const n = pmNote(pm), es = L === "es";
  return `<button class="bm-nb${n ? " on" : ""}" data-bmnote="${esc(pm)}" title="${esc(n ? n.t : (es ? "Agregar una nota" : "Add a note"))}">🗒</button>`; }
function noteModal() { const m = $("#kitm"), es = L === "es";
  if (!NOTEE) { if (m.dataset.note) { m.hidden = true; m.innerHTML = ""; m.dataset.note = ""; } return; }
  const n = pmNote(NOTEE); m.hidden = false; m.dataset.note = "1"; m.dataset.key = "";
  m.innerHTML = `<div class="kbox kq"><button class="kx" data-nx="1" aria-label="Close">×</button><div class="kh">🗒 ${esc(NOTEE)}</div>
    ${n ? `<div class="nl">${esc(n.by || "")} · ${esc(when(n.at))}</div>` : ""}
    <textarea id="notet" rows="3" maxlength="200" placeholder="${esc(es ? "Ej: cortada recta, falta el corte a 53°" : "E.g. cut straight, 53° cut still to do")}">${esc(n ? n.t : "")}</textarea>
    <div class="ntag" id="ntag2"></div><div class="nl">${esc(es ? "Con @nombre avisás a alguien. La nota va también a la campana de los conjuntos donde va la pieza." : "Type @name to tag someone. The note also goes to the bell of the assemblies the piece goes in.")}</div>
    <div class="nbtn">${n ? `<button data-ndel="1">${esc(es ? "Borrar" : "Delete")}</button>` : ""}<button data-nok="1" class="go">${esc(es ? "Guardar" : "Save")}</button></div></div>`;
  setTimeout(() => { const ta = $("#notet"); if (!ta) return; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    ta.oninput = () => { const mt = /@([^\s@]*)$/.exec(ta.value.slice(0, ta.selectionStart)), box = $("#ntag2"); if (!box) return;   // @: who to tag
      box.innerHTML = mt ? people().filter((p) => p.toLowerCase().includes(mt[1].toLowerCase())).slice(0, 8).map((p) => `<button data-ntg="${esc(p)}">@${esc(p)}</button>`).join("") : ""; }; }, 30);
  m.onclick = (e) => { const g = e.target.closest("[data-ntg]");
    if (g) { const ta = $("#notet"); ta.value = ta.value.replace(/@[^\s@]*$/, "@" + g.dataset.ntg + " "); $("#ntag2").innerHTML = ""; ta.focus(); return; }
    const b = e.target.closest("[data-nx],[data-ndel],[data-nok]");
    if (e.target === m || (b && b.dataset.nx)) { NOTEE = null; noteModal(); return; } if (!b || !canWrite) return;
    const pm = NOTEE, v = {...(st[NOTEK] || {})}, txt = ($("#notet").value || "").trim();
    const now = new Date().toISOString(), ch = [[NOTEK, v]];
    if (b.dataset.ndel || !txt) delete v[pm]; else { v[pm] = {t: txt, by: me(), at: now};
      const tg = tagsOf(txt);                                    // the note goes to the bell of each assembly with this piece (the workshop sees it)
      for (const l of LN) { if (!(l.m.kit || []).some((it) => it[0] === pm)) continue; const k = NK(l), o = st[k], base = {sec: l.sec, mark: l.mark};
        if (ch.some((c) => c[0] === k)) continue; ch.push([k, {...(o || base), ...base, log: [...logOf(o), {k: "msg", by: me(), at: now, txt: `🗒 ${pm}: ${txt}`, tags: tg}]}]); } }
    NOTEE = null; noteModal(); put(ch, `${pm}: ${b.dataset.ndel || !txt ? (es ? "nota borrada" : "note deleted") : (es ? "nota guardada" : "note saved")}`); }; }
document.addEventListener("click", (e) => { const b = e.target.closest("#rows [data-bmnote]"); if (!b) return; e.stopPropagation(); e.preventDefault();
  if (!canWrite) { const n = pmNote(b.dataset.bmnote); if (n) toast(n.t); return; } NOTEE = b.dataset.bmnote; noteModal(); }, true);
function lineNotes(l) {                                         // Assemblies: the notes and steep cuts of the beamline pieces of this assembly
  const es = L === "es", out = [];
  for (const it of l.m.kit || []) { const pm = it[0], n = pmNote(pm), a = pmAng(pm);
    if (a > 45) out.push(`<span class="angt" title="${esc(es ? `${pm}: corte a ${Math.round(a)}° (la sierra llega a 45°)` : `${pm}: ${Math.round(a)}° cut (the saw goes to 45°)`)}">⚠ ${esc(pm)} ${Math.round(a)}°</span>`);
    if (n) out.push(`<span class="nnote">🗒 ${esc(pm)}: ${esc(n.t)}</span>`); }
  return out.length ? `<div class="lnotes">${[...new Set(out)].join("")}</div>` : ""; }

// ---------- the pieces welded on an assembly (fittings): which copy is cut, like the main piece ----------
let FITC = null;
function fitCopies(pm) { const o = []; for (const l of LN) { const it = (l.m.kit || []).find((r) => r[0] === pm); if (!it) continue; for (let j = 0; j < l.q; j++) o.push({id: l.id, j, n: it[4] || 1}); } return o; }
function fitCut(pm) {                                           // line id -> Set of the copies whose piece(s) are cut: the ones picked first, then in order
  FITC = FITC || new Map(); if (FITC.has(pm)) return FITC.get(pm);
  const r = st["N__" + pm] || {}, cps = fitCopies(pm), by = new Map(cps.map((c) => [c.id + "#" + c.j, c])), seen = new Set(), ord = [];
  for (const k of r.bi || []) if (by.has(k) && !seen.has(k)) { seen.add(k); ord.push(by.get(k)); }
  for (const c of cps) { const k = c.id + "#" + c.j; if (!seen.has(k)) ord.push(c); }
  let left = r.cut || 0; const out = new Map();
  for (const c of ord) { if (left < c.n) break; left -= c.n; if (!out.has(c.id)) out.set(c.id, new Set()); out.get(c.id).add(c.j); }
  FITC.set(pm, out); return out; }
function blCutFit(P, n) { const now = new Date().toISOString(), t = T[L], k = "N__" + P.pm, o = st[k] || {}; let bi = (o.bi || []).slice(), c;
  if (n > 0 && BLS.one && BLS.sel === P.pm) { const l = LN.find((x) => x.id === BLS.one.id), it = l && (l.m.kit || []).find((r) => r[0] === P.pm);
    if (l && it) { const key = l.id + "#" + BLS.one.ii; if ((fitCut(P.pm).get(l.id) || new Set()).has(BLS.one.ii)) return;   // that one is already cut
      bi = bi.filter((x) => x !== key); bi.push(key); c = Math.min(P.need, P.cut + (it[4] || 1)); } }
  if (c == null) c = Math.max(0, Math.min(P.need, P.cut + n));
  if (n < 0) { let s = 0; const cps = new Map(fitCopies(P.pm).map((x) => [x.id + "#" + x.j, x.n])); bi = bi.filter((x) => { s += cps.get(x) || 1; return s <= c; }); }
  put([[k, {...o, cut: c, bi, by: me(), at: now}]], `${P.pm}: ${c}/${P.need} ${t.blcutd}`); }

// ---------- the view: Section 1 in front when it opens; the camera glides to where it goes; section names in the 3D ----------
let VSIDE = null;
function viewSide(list) {                                       // from which corner the shed is seen: the one Section 1 is on (Section 1 in front, the rest behind)
  if (VSIDE && VSIDE.m === M) return VSIDE.d; let d = [-1.2, -1.35];
  try { const s1 = (M.sections || [])[0], P = (im) => im.userData.inst || [];
    if (s1 && M.sections.length > 1) { let ax = 0, ay = 0, an = 0, sx = 0, sy = 0, sn = 0;
      for (const im of list) for (const t of P(im)) { ax += t[9]; ay += t[10]; an++; if (im.userData.sec === s1) { sx += t[9]; sy += t[10]; sn++; } }
      if (an && sn) { const vx = sx / sn - ax / an, vy = sy / sn - ay / an;
        const cs = [[-1.2, -1.35], [1.2, -1.35], [-1.2, 1.35], [1.2, 1.35]]; d = cs.reduce((b, c) => (c[0] * vx + c[1] * vy > b[0] * vx + b[1] * vy ? c : b), cs[0]); } } }
  catch (e) {}
  VSIDE = {m: M, d}; return d; }
let CAMA = null;                                                // a camera move in progress {p0, t0, p1, t1, s}
function camAnim(p0, t0, p1, t1) { if (!cam || !ctr) return; CAMA = {p0, t0, p1, t1, s: performance.now()}; cam.position.copy(p0); ctr.target.copy(t0); }
function camStep() { if (!CAMA) return; const k = Math.min(1, (performance.now() - CAMA.s) / 850), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const t = CAMA.t0.clone().lerp(CAMA.t1, e), o0 = CAMA.p0.clone().sub(CAMA.t0), o1 = CAMA.p1.clone().sub(CAMA.t1), l = o0.length() + (o1.length() - o0.length()) * e;
  const q = new THREE.Quaternion().setFromUnitVectors(o0.clone().normalize(), o1.clone().normalize()), qe = new THREE.Quaternion().slerp(q, e);   // turns round the shed, not through it
  ctr.target.copy(t); cam.position.copy(t.clone().add(o0.normalize().applyQuaternion(qe).multiplyScalar(l)));
  if (k >= 1) { cam.position.copy(CAMA.p1); ctr.target.copy(CAMA.t1); CAMA = null; } }
function camWrap() {                                            // fitAll / flyTo / flyToMany glide instead of jumping (the first view of a job does not)
  if (!cam || !ctr || fitAll._g) return; const g = (f) => { const w = (...a) => { const p0 = cam.position.clone(), t0 = ctr.target.clone(), n0 = CAMN;
      CAMA = null; f(...a); const p1 = cam.position.clone(), t1 = ctr.target.clone(); if (!n0 || p0.distanceTo(p1) < 0.01) return; camAnim(p0, t0, p1, t1); }; w._g = true; return w; };
  fitAll = g(fitAll); flyTo = g(flyTo); flyToMany = g(flyToMany);
  if (ctr.addEventListener) ctr.addEventListener("start", () => { CAMA = null; }); }
let CAMN = false; setTimeout(function cn() { if (cam && M) CAMN = true; else setTimeout(cn, 1500); }, 4000);   // after the first view: moves glide
let SLAB = {m: null, c: []};
function secLabels() {                                          // a small name tag at floor level in the middle of each section
  let box = document.getElementById("seclab"); const secs = (M && M.sections) || [];
  if (!M || !cam || secs.length < 2 || BLMODE && false) { if (box) box.hidden = true; return; }
  if (!box) { box = document.createElement("div"); box.id = "seclab"; $("#v3").appendChild(box); }
  if (SLAB.m !== M || SLAB.n !== objs.length) { const acc = new Map(); let zmin = Infinity;
    for (const im of objs) { const s = im.userData.sec; if (!s) continue; const a = acc.get(s) || [0, 0, 0]; for (const t of im.userData.inst || []) { a[0] += t[9]; a[1] += t[10]; a[2]++; zmin = Math.min(zmin, t[11]); } acc.set(s, a); }
    SLAB = {m: M, n: objs.length, c: secs.filter((s) => acc.get(s) && acc.get(s)[2]).map((s) => { const a = acc.get(s); return {s, v: new THREE.Vector3(a[0] / a[2], a[1] / a[2], isFinite(zmin) ? zmin : 0)}; })};
    box.innerHTML = SLAB.c.map((x) => `<span data-sl="${esc(x.s)}">${esc(x.s)}</span>`).join(""); }
  box.hidden = false; const r = $("#cv").getBoundingClientRect(), w = r.width, h = r.height;
  SLAB.c.forEach((x, i) => { const el = box.children[i]; if (!el) return; const p = x.v.clone().project(cam);
    const on = SEC === x.s, vis = p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1;
    el.style.display = vis ? "" : "none"; if (!vis) return;
    el.style.transform = `translate(${((p.x + 1) / 2 * w).toFixed(1)}px, ${((1 - p.y) / 2 * h).toFixed(1)}px) translate(-50%, -50%)`;
    el.classList.toggle("on", on); el.classList.toggle("dim", !!SEC && !on); }); }

// ---------- DEMO: the order - lines to buy, a PDF to ask for prices, the order created in Monday (Purchase Orders, Pending Review) ----------
function ordLines() { const {out} = matData(), ls = [];
  for (const r of out) { if (!r.n) { ls.push({pf: r.pf, gr: r.gr, L: null, n: r.pcs.length, note: "cut to length"}); continue; }
    for (const [L, n] of buyOf(r)) if (n) ls.push({pf: r.pf, gr: r.gr, L, n}); for (const x of r.n.long) ls.push({pf: r.pf, gr: r.gr, L: x, n: 1, note: "special length"}); }
  return ls; }
const ordJob = () => `${JOB.title || ""}-${JOB.job}`.replace(/^-/, "");
const ordName = () => `Steel${SEC ? " " + SEC.replace(/^Section\s*/i, "S") : ""} - ${ordJob()}`;
function matPdf(sup) {                                          // a request for quotation to print or save as PDF: Blackbird header, one line per material and length, blank price columns
  const ls = ordLines(), d = new Date().toLocaleDateString("en-AU"), base = new URL(".", document.baseURI).href, w = open("", "_blank"); if (!w) { toast("Allow pop-ups to make the PDF"); return; }
  const rows = ls.map((x, i) => `<tr><td>${i + 1}</td><td><b>${esc(x.pf.replace(/\*/g, "×"))}</b></td><td>${esc(x.gr || "")}</td><td class="n">${x.L ? (x.L / 1000).toFixed(1) + " m" : esc(x.note)}</td><td class="n"><b>${x.n}</b></td><td class="n">${x.L ? ((x.L * x.n) / 1000).toFixed(1) : ""}</td><td></td><td></td></tr>`).join("");
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>RFQ - ${esc(ordName())}</title><style>@page{size:A4;margin:14mm}body{font:12px 'Open Sans',Arial,sans-serif;color:#3A3A3A}h1{font:700 20px Montserrat,Arial,sans-serif;margin:0 0 2px}
    .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #19D42F;padding-bottom:8px;margin-bottom:12px}.top img{height:46px}.k{color:#777;font-size:11px}
    table{width:100%;border-collapse:collapse;margin-top:10px}th{background:#EAF7E3;text-align:left;font:700 11px Montserrat,Arial,sans-serif;padding:6px;border-bottom:2px solid #19D42F}td{padding:6px;border-bottom:1px solid #ddd}.n{text-align:right}
    .box{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px;margin:6px 0}.f{margin-top:18px;font-size:11px;color:#777}</style></head><body>
    <div class="top"><div><h1>Request for quotation</h1><div class="k">Structural steel · please quote price and lead time</div></div><img src="${base}logo.png" alt="Blackbird Industries"></div>
    <div class="box"><div><span class="k">Job</span><br><b>${esc(ordName())}</b></div><div><span class="k">Date</span><br>${d}</div><div><span class="k">Supplier</span><br>${esc(sup || "")}&nbsp;</div><div><span class="k">Deliver to</span><br>Blackbird Industries · 42 Saleyards Rd, Millicent SA 5280</div>
    <div><span class="k">Requested by</span><br>${esc(me() || "")} · workshop@blackbirdindustries.com.au</div><div></div></div>
    <table><thead><tr><th>#</th><th>Section</th><th>Grade</th><th class="n">Length</th><th class="n">Qty (bars)</th><th class="n">Total m</th><th>Unit price</th><th>Lead time</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="f">Bissen Pty Ltd t/a Blackbird Industries · PO Box 722 Millicent SA 5280 · (08) 8733 4661</div><script>onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`);
  w.document.close(); }
async function ordXlsx() { if (!window.XLSX) await new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "vendor/xlsx.mini.min.js"; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
  const a = [[ordName()], [new Date().toLocaleDateString("en-AU")], [], ["Section", "Grade", "Length (m)", "Qty (bars)", "Total (m)", "Note"]];
  for (const x of ordLines()) a.push([x.pf, x.gr, x.L ? x.L / 1000 : "", x.n, x.L ? +(x.L * x.n / 1000).toFixed(1) : "", x.note || ""]);
  const wb = XLSX.utils.book_new(), s1 = XLSX.utils.aoa_to_sheet(a); s1["!cols"] = [{wch: 18}, {wch: 10}, {wch: 11}, {wch: 10}, {wch: 10}, {wch: 16}]; XLSX.utils.book_append_sheet(wb, s1, "Order");
  return new Blob([XLSX.write(wb, {type: "array", bookType: "xlsx"})], {type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}); }
const MTOK = "bbi-monday-token", B_PO = 4747714627, B_ADMIN = 1390641474, B_SUP = 6831978607;
async function mon(query, variables) { const tok = localStorage.getItem(MTOK); if (!tok) throw new Error("no token");
  const r = await fetch("https://api.monday.com/v2", {method: "POST", headers: {Authorization: tok, "Content-Type": "application/json", "API-Version": "2025-04"}, body: JSON.stringify({query, variables})});
  const j = await r.json(); if (j.errors || j.error_message) throw new Error(JSON.stringify(j.errors || j.error_message).slice(0, 200)); return j.data; }
let SUPS = null;
async function supList() { if (SUPS) return SUPS; const d = await mon(`query { boards(ids: ${B_SUP}) { items_page(limit: 500) { items { id name } } } }`); SUPS = d.boards[0].items_page.items; return SUPS; }
function ordDlg() { const es = L === "es", has = !!localStorage.getItem(MTOK), ls = ordLines(); let dg = $("#mtdlg");
  if (!dg) { dg = document.createElement("div"); dg.id = "mtdlg"; document.body.appendChild(dg); }
  dg.innerHTML = `<div class="mtd-box" role="dialog" aria-modal="true" aria-label="${es ? "Generar orden" : "Create order"}"><h2>${es ? "Generar orden" : "Create order"}</h2>
    <div class="mtd-sum">${ls.length} ${es ? "líneas" : "lines"} · ${ls.reduce((a, x) => a + x.n, 0)} ${es ? "barras" : "bars"}</div>
    <div class="mtog mtd-mode"><button data-mtdm="new" class="on">${es ? "Crear la orden en Monday" : "Create the order in Monday"}</button><button data-mtdm="old">${es ? "Ya se pidió: solo registrar" : "Already ordered: just record it"}</button></div>
    <div class="mtd-old" hidden><label>${es ? "Número de PO (si lo tenés)" : "PO number (if you have it)"}<input id="mtd-po"></label><label class="mtd-ck"><input id="mtd-ar" type="checkbox"> ${es ? "Ya llegó al taller" : "Already at the workshop"}</label>
    <div class="mtd-st">${es ? "No se crea nada en Monday: las piezas quedan como pedidas con ese número (o como llegadas)." : "Nothing is created in Monday: the pieces are marked ordered with that number (or arrived)."}</div>
    <div class="mtd-act"><button data-mtd="x">${es ? "Cancelar" : "Cancel"}</button><button class="go" data-mtd="rec">${es ? "Registrar" : "Record"}</button></div></div><div class="mtd-new">
    <label>${es ? "Nombre en Monday" : "Name in Monday"}<input id="mtd-n" value="${esc(ordName())}"></label>
    <label>${es ? "Proveedor" : "Supplier"}<input id="mtd-s" list="mtd-sl" placeholder="${es ? "Escribí para buscar" : "Type to search"}"><datalist id="mtd-sl"></datalist></label>
    <label>${es ? "Entrega estimada" : "Estimated delivery"}<input id="mtd-d" type="date"></label>
    <label>${es ? "Nota para el proveedor" : "Note to the supplier"}<textarea id="mtd-t" rows="2"></textarea></label>
    ${has ? "" : `<label>${es ? "Tu código de Monday (una sola vez, queda en este navegador)" : "Your Monday token (once, kept in this browser)"}<input id="mtd-k" type="password" placeholder="Monday › ${es ? "foto de perfil › Developers › My access tokens" : "profile picture › Developers › My access tokens"}"></label>`}
    <div class="mtd-msg" id="mtd-m"></div>
    <div class="mtd-act"><button data-mtd="x">${es ? "Cancelar" : "Cancel"}</button><button class="go" data-mtd="ok">${es ? "Crear en Monday" : "Create in Monday"}</button></div>
    <div class="mtd-st">${es ? "Queda en Purchase Orders como Pending Review, con el trabajo, el proveedor y el Excel de la orden adjunto. Las piezas pasan a Pedido con el número de PO." : "It goes into Purchase Orders as Pending Review, with the job, the supplier and the order's Excel attached. The pieces become Ordered with the PO number."}</div></div></div>`;
  dg.hidden = false; $("#mtd-n").focus();
  if (has) supList().then((xs) => { $("#mtd-sl").innerHTML = xs.map((x) => `<option value="${esc(x.name)}">`).join(""); }).catch(() => {}); }
document.addEventListener("click", async (e) => { const md = e.target.closest("#mtdlg [data-mtdm]"); if (md) { const o = md.dataset.mtdm === "old";
    for (const x of document.querySelectorAll("#mtdlg [data-mtdm]")) x.classList.toggle("on", x === md); $("#mtdlg .mtd-old").hidden = !o; $("#mtdlg .mtd-new").hidden = o; return; }
  const b = e.target.closest("#mtdlg [data-mtd]"); if (!b) { if (e.target.id === "mtdlg") $("#mtdlg").hidden = true; return; }
  const es = L === "es", dg = $("#mtdlg"), msg = (t) => ($("#mtd-m").textContent = t);
  if (b.dataset.mtd === "x") { dg.hidden = true; return; }
  if (b.dataset.mtd === "rec") { const po = $("#mtd-po").value.trim(), ar = $("#mtd-ar").checked, now = new Date().toISOString(), PM = matPartsMap(), es2 = [...MATP.keys()].map((k) => PM.get(k)).filter(Boolean);
    const ch = matOrderParts(po, now); if (ar) { const keep = ch.map(([k]) => [k, st[k]]); for (const [k, v] of ch) st[k] = v;
      try { for (const c of matArrive(es2, now)) { const i = ch.findIndex((x) => x[0] === c[0]); if (i >= 0) ch[i] = c; else ch.push(c); } } finally { for (const [k, v] of keep) { if (v) st[k] = v; else delete st[k]; } } }
    dg.hidden = true; MATSTEP = 1; if (ch.length) put(ch, `${es ? "Registrado" : "Recorded"}${po ? " · PO " + po : ""} · ${ar ? (es ? "llegó" : "arrived") : (es ? "pedido" : "ordered")}`); return; }
  const k = $("#mtd-k"); if (k) { if (!k.value.trim()) { msg(es ? "Pegá tu código de Monday" : "Paste your Monday token"); return; } localStorage.setItem(MTOK, k.value.trim()); }
  const name = $("#mtd-n").value.trim(); if (!name) { msg(es ? "Poné un nombre" : "Enter a name"); return; }
  b.disabled = true; msg(es ? "Creando en Monday…" : "Creating in Monday…");
  try {
    const who = (await mon("query { me { id } }")).me.id;
    const ad = (await mon(`query ($v: [String]) { items_page_by_column_values(board_id: ${B_ADMIN}, limit: 5, columns: [{column_id: "name", column_values: $v}]) { items { id name } } }`, {v: [JOB.title ? `${JOB.title}-${JOB.job}` : JOB.job]}).catch(() => null));
    let admin = ad && ad.items_page_by_column_values.items[0]; if (!admin) { const q = await mon(`query { boards(ids: ${B_ADMIN}) { items_page(limit: 20, query_params: {rules: [{column_id: "name", compare_value: ["${JOB.job}"], operator: contains_text}]}) { items { id name } } } }`); admin = q.boards[0].items_page.items.find((x) => x.name.includes(JOB.job)); }
    const sn = $("#mtd-s").value.trim(), sup = sn ? (await supList().catch(() => [])).find((x) => x.name.toLowerCase() === sn.toLowerCase()) : null;
    const cv = {po_status: {label: "Pending Review"}, responsible: {personsAndTeams: [{id: +who, kind: "person"}]}};
    if (admin) cv.connect_boards = {item_ids: [+admin.id]}; if (sup) cv.suppliers_board = {item_ids: [+sup.id]};
    if ($("#mtd-d").value) cv.date_1 = {date: $("#mtd-d").value}; const nt = $("#mtd-t").value.trim() + (sn && !sup ? `\nSupplier: ${sn}` : ""); if (nt.trim()) cv.note = {text: nt.trim()};
    const id = (await mon(`mutation ($n: String!, $c: JSON) { create_item(board_id: ${B_PO}, group_id: "group_mkrz7sfk", item_name: $n, column_values: $c) { id } }`, {n: name, c: JSON.stringify(cv)})).create_item.id;
    msg(es ? "Adjuntando el Excel…" : "Attaching the Excel…");
    try { const fd = new FormData(); fd.append("query", `mutation ($file: File!) { add_file_to_column(item_id: ${id}, column_id: "files", file: $file) { id } }`); fd.append("variables[file]", await ordXlsx(), name.replace(/[\\/:*?"<>|]/g, "") + ".xlsx");
      await fetch("https://api.monday.com/v2/file", {method: "POST", headers: {Authorization: localStorage.getItem(MTOK), "API-Version": "2025-04"}, body: fd}); } catch (er) {}
    let po = ""; for (let i = 0; i < 6 && !po; i++) { await new Promise((ok) => setTimeout(ok, 1500)); po = ((await mon(`query { items(ids: [${id}]) { column_values(ids: ["ponumber"]) { text } } }`)).items[0].column_values[0].text || "").trim(); }
    const now = new Date().toISOString(), ch = matOrderParts(po || name, now); dg.hidden = true; MATSTEP = 1;
    if (ch.length) put(ch, `${name}${po ? " · PO " + po : ""} · ${es ? "creada en Monday (Pending Review)" : "created in Monday (Pending Review)"}`);
  } catch (er) { b.disabled = false; if (/no token|Not Authenticated|401/i.test(String(er))) localStorage.removeItem(MTOK);
    msg((es ? "Monday no respondió: " : "Monday did not answer: ") + String(er.message || er).slice(0, 160)); }
});

// ---------- DEMO: Assemblies - "Steel to order" / "Steel ordered" on an assembly puts its material in the steel list (no direct marking any more) ----------
document.addEventListener("click", (e) => { if (MODE !== "asm" || BLMODE || !canWrite) return; const b = e.target.closest('#rows [data-a="pip"]'); if (!b || +b.dataset.i > 1) return;
  const row = b.closest("[data-k]"), id = row && row.dataset.k, v0 = id && (LN.find((x) => x.id === id) || (typeof VMAP !== "undefined" && VMAP.get(id))); if (!v0) return;
  const all = v0.mem || [v0], one = all.length > 1 && all.find((x) => x.id === sel);   // a row that joins several sections: if one of them is selected in the 3D, only that one
  const ls = one ? [one] : all, l = ls[0], nm = one ? `${l.mark} · ${l.sec}` : l.mark, es = L === "es", r = asmToggle(ls, false); if (!r) return; e.stopPropagation(); e.preventDefault();
  if (r.was) { toast(`${nm}: ${es ? "sus piezas ya estaban en la lista" : "its pieces were already in the list"}`); render(); return; }
  if (r.out) { toast(`${nm}: ${-r.k} ${es ? "piezas sacadas de la lista de acero" : "pieces taken out of the steel list"}`); render(); return; }
  const k = r.k; if (!k) { toast(`${nm}: ${es ? "su material ya está pedido" : "its steel is already ordered"}`); return; }
  MATF.st = null; MATOP.add(l.mark); MATSTEP = 1; render();
  toast(`${nm}: ${k} ${es ? "piezas a la lista de acero" : "pieces to the steel list"} · ${es ? "en total" : "in total"} ${[...MATP.values()].reduce((a, n) => a + n, 0)} · ${es ? "tocá de nuevo para sacarlas" : "tap again to take them out"}`); }, true);
