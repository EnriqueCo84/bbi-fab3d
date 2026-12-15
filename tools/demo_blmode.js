// ---------- DEMO: the beamline tab = the same screen as the 3D, showing only cutting: the job's 3D painted by cut / to cut, and the list of sections to cut ----------
let BLMODE = false; const BLS = {sel: null, one: null, q: "", st: "t", open: new Set(), scroll: false, ty: null, multi: false, ms: new Map(), spm: null}, SOV = new Map(); let BLMAIN = new Set(), BLPMF = new Map();
function blFam(pf) { const m = String(pf).toUpperCase().match(/^[A-Z]+/); return m ? m[0] : String(pf); }   // UB, UC, PFC, EA, SHS, RHS, CHS...
let BLMAP = new Map(), BLMAT = null;
function blMat() { if (!BLMAT && THREE) BLMAT = {todo: new THREE.MeshLambertMaterial({color: 0x8F948D}), part: new THREE.MeshLambertMaterial({color: 0x9CC7F5}), cut: new THREE.MeshLambertMaterial({color: 0x2F7FE0})}; return BLMAT; }
function blPaint1(me, icOff) {                                 // one mark in the 3D: only its beamline steel, grey = to cut, blue = cut; the rest of the shed see-through
  const l = me.userData, info = BLMAP.get(l.id), Bm = blMat(), br = l.m.br || []; icOff(me);
  if (!info || !inSec(l) || !Bm || (BLS.ty && ![...info.pms].some((pm) => BLPMF.get(pm) === BLS.ty))) { overlay(me, null); blInstOv(me, null); blSelOv(me, null); me.material = MAT.far; return; }
  const c = Math.min(l.q, cntOf(l)[3] || 0), mt = c >= l.q ? Bm.cut : c ? Bm.part : Bm.todo, key = c >= l.q ? "blc" : c ? "blp" : "blt";
  const part = c > 0 && c < l.q && info.main;                 // some cut: paint the very pieces cut, not the first ones
  if (part && br.length) { overlay(me, null); blInstOv(me, br, new Set(blCutArr(l, c))); me.material = MAT.ghost; }
  else if (part) { overlay(me, null); blInstOv(me, null); const S = new Set(blCutArr(l, c)), C = new THREE.Color(); for (let j = 0; j < me.count; j++) me.setColorAt(j, C.setHex(S.has(j) ? 0x2F7FE0 : 0x8F948D)); me.instanceColor.needsUpdate = true; me.userData._ic = true; me.material = Bm.inst || (Bm.inst = new THREE.MeshLambertMaterial({color: 0xffffff})); }
  else if (br.length) { blInstOv(me, null); overlay(me, key, br, mt); me.material = MAT.ghost; } else { blInstOv(me, null); overlay(me, null); me.material = mt; }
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
function blInstOv(me, r, S) {                                  // the beamline steel of a mark, each copy grey (to cut) or blue (cut)
  const key = r ? r.join(",") + "|" + [...S].sort((a, b) => a - b).join(",") : null, o = BOV.get(me);
  if (o && o.userData.k === key && o.parent === scene) return;
  if (o) { o.parent && o.parent.remove(o); o.geometry.dispose(); BOV.delete(me); }
  if (!key || !scene) return;
  const ix = me.geometry.index.array, out = []; for (let i = 0; i < r.length; i += 2) for (let k = r[i]; k < r[i] + r[i + 1]; k++) out.push(ix[k]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", me.geometry.getAttribute("position")); g.setAttribute("normal", me.geometry.getAttribute("normal")); g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1));
  const Bm = blMat(); Bm.inst = Bm.inst || new THREE.MeshLambertMaterial({color: 0xffffff});
  const im = new THREE.InstancedMesh(g, Bm.inst, me.count), C = new THREE.Color(); im.instanceMatrix.copy(me.instanceMatrix);
  for (let j = 0; j < me.count; j++) im.setColorAt(j, C.setHex(S.has(j) ? 0x2F7FE0 : 0x8F948D));
  im.computeBoundingSphere(); im.userData = {k: key}; im.renderOrder = 2; scene.add(im); BOV.set(me, im); }
function blCutArr(l, c) {                                      // which copies of the row are cut (kept with the count; if missing, the first ones)
  const a = [], seen = new Set(); for (const i of ((st[l.id] || {}).bi || [])) if (i >= 0 && i < l.q && !seen.has(i)) { seen.add(i); a.push(i); }
  a.length = Math.min(a.length, c); for (let i = 0; a.length < c && i < l.q; i++) if (!a.includes(i)) a.push(i); return a; }
function blCutDemo(P, n) {                                     // "cut" that also keeps which piece: the one tapped in the 3D if there is one
  if (!P.main) return false; const now = new Date().toISOString(), t = T[L], ch = []; let left = n;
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
  if (!BLS.multi && BLS.sel) { BLS.sel = null; BLS.one = null; render(); } }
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
  const left = ps.reduce((a, p) => a + Math.max(0, p.need - p.cut), 0), done = ps.reduce((a, p) => a + Math.min(p.need, p.cut), 0), tot = left + done;
  BLPMF = new Map(); const GORD = [];                           // like the Workshop list: one group per kind of element (Column, Rafter...); the material (UB, PFC...) on top
  for (const l of LN) { const g = l.m.group || "—"; if (!GORD.includes(g)) GORD.push(g); }
  for (const p of ps) { let best = null, bn = -1; for (const [a, n] of p.asm) if (n > bn) { bn = n; best = (M.marks[a] || {}).group || "—"; } p.grp = best; p.fam = blFam(p.pf); BLPMF.set(p.pm, p.fam); }
  const TY = new Map(); for (const p of ps) TY.set(p.fam, (TY.get(p.fam) || 0) + Math.max(0, p.need - p.cut));
  if (BLS.ty && !TY.has(BLS.ty)) BLS.ty = null;
  const fit = (p) => (!BLS.ty || p.fam === BLS.ty) && (!BLS.st || (BLS.st === "t" ? p.cut < p.need : p.cut > 0));
  const fxOn = (p) => BLS.fx && Date.now() - BLS.fx.t < 3000 && BLS.fx.pms.has(p.pm);
  const show = ps.filter((p) => (fit(p) || fxOn(p) || p.pm === BLS.sel || (BLS.multi && blMsN(p.pm))) && (!q || p.pm.toLowerCase().includes(q) || p.pf.toLowerCase().includes(q) || [...p.asm.keys()].some((a) => a.toLowerCase().includes(q))));
  BLMAIN = new Set(ps.filter((p) => p.main).map((p) => p.pm));
  const selP = ps.find((p) => p.pm === (BLS.multi ? BLS.spm : BLS.sel)); if (selP && BLS.scroll) BLS.open.add(selP.grp);
  const chip = (k, c, lb, n) => `<button class="lg${BLS.st === k ? " on" : BLS.st ? " off" : ""}" data-bmst="${k}"><i style="background:${c}"></i>${lb}<b>${n}</b></button>`;
  const secs = M.sections.length > 1 ? `<select id="bmsec">${[["", t.allsec], ...M.sections.map((x) => [x, x])].map(([v, lb]) => `<option value="${esc(v)}"${v === SEC ? " selected" : ""}>${esc(lb)}</option>`).join("")}</select>` : "";
  let top = $("#bmtop"); if (!top) { top = document.createElement("div"); top.id = "bmtop"; $("#steps").after(top); }   // like the 3D screen: progress and step boxes on top, across
  top.innerHTML = `<div class="bm-prog"><i style="width:${tot ? (100 * done / tot).toFixed(1) : 0}%"></i></div><div class="steps bm-st">${chip("t", "#8F948D", es ? "Por cortar" : "To cut", left)}${chip("c", "#2F7FE0", es ? "Cortadas" : "Cut", done)}<span class="bm-sep"></span>${[...TY].sort((a, b) => a[0].localeCompare(b[0])).map(([g, n]) => `<button class="lg bm-ty${BLS.ty === g ? " on" : BLS.ty ? " off" : ""}" data-bmty="${esc(g)}">${esc(g)}<b>${n}</b></button>`).join("")}</div>`;
  let h = `<div class="bm-head"><div class="bm-top"><input id="bmq" type="search" placeholder="${esc(t.blfind)}" value="${esc(BLS.q)}">${secs}</div></div>`;
  const rowH = (p) => {
      const ok = p.cut >= p.need, a = dwgOf(p.pm) ? p.pm : [...p.asm.keys()].find((k) => dwgOf(k)), nsel = BLS.multi ? blMsN(p.pm) : 0, on = BLS.multi ? nsel > 0 : p.pm === BLS.sel;
    const fx = fxOn(p) ? BLS.fx.k : "", fresh = fx && Date.now() - BLS.fx.t < 900;
    return `<div class="bm-r${on ? " on" : ""}${ok ? " ok" : ""}${fresh ? " fx-" + fx : ""}${fx && Date.now() - BLS.fx.t > 2300 ? " leaving" : ""}" data-bmp="${esc(p.pm)}"><b>${esc(p.pm)}${nsel ? `<sup class="bm-ns">${nsel}</sup>` : ""}</b><span class="bm-l"><span class="bm-pfn">${esc(p.pf)}</span> · ${Math.round(p.len)} mm<br><small>${esc(blWhere(p))}</small></span><span class="bm-w">${p.warn.filter((x) => x !== "nonc").length ? `<i class="blw" title="${esc(p.warn.filter((x) => x !== "nonc").map((x) => t["blw_" + x]).join(" · "))}">!</i>` : ""}</span>
      <span class="bm-bx"><span class="t${fresh && fx === "un" ? " bmpop" : ""}" title="${es ? "Por cortar" : "To cut"}">${Math.max(0, p.need - p.cut)}</span><span class="c${fresh && fx === "cut" ? " bmpop" : ""}" title="${es ? "Cortadas" : "Cut"}">${p.cut}</span></span>
      <span class="bm-ic">${a ? `<button data-bmd="${esc(a)}" title="${esc(t.dwg)}">${DOC}</button>` : `<button disabled title="${esc(t.dwg)}">${DOC}</button>`}${p.nc ? `<button data-bmn="${esc(p.pm)}" title="NC">NC</button>` : `<button disabled title="NC">NC</button>`}${p.cut && canWrite ? `<button class="bm-un" data-bmu="${esc(p.pm)}" title="${es ? "Deshacer un corte" : "Undo one cut"}">↶</button>` : `<button class="ph" disabled></button>`}</span>
      ${!ok && canWrite ? `<button class="bm-ok${on && !BLS.multi ? "" : " off"}" data-bmc="${esc(p.pm)}" title="${esc(on && !BLS.multi ? t.blcut1 : (es ? "Primero elegí la pieza" : "Pick the piece first"))}">✓</button>` : `<span class="bm-done">${ok ? (fx === "cut" ? `✓ <small>${es ? "Cortada" : "Cut"}</small>` : "✓") : ""}</span>`}</div>`; };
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
  if (!show.length) h += `<div class="blempty">${esc(BLS.st === "t" ? t.blalldone : t.blnone)}</div>`;
  if (BLS.multi) { const n = [...BLS.ms.values()].reduce((x, v) => x + (v.fit != null ? v.fit : 1), 0);
    h += `<div class="bm-mbar"><span>${n ? `<b>${n}</b> ${es ? "seleccionadas" : "selected"}` : (es ? "Ctrl + clic en el 3D o en la lista para sumar piezas" : "Ctrl + click in the 3D or the list to add pieces")}</span>${n ? `<button class="bm-mx${BLS.sure ? " sure" : ""}" data-bmx="1">${BLS.sure ? (es ? `¿Seguro? Tocá otra vez para cortar ${n}` : `Sure? Tap again to cut ${n}`) : `✓ ${es ? "Cortar" : "Cut"} ${n}`}</button>` : ""}<button class="bm-mz" data-bmm="1">✕</button></div>`; }
  $("#rows").innerHTML = h;
  if (BLS.scroll) { BLS.scroll = false; const r = BLS.multi && BLS.spm ? $(`#rows .bm-r[data-bmp="${CSS.escape(BLS.spm)}"]`) : $("#rows .bm-r.on"); let sc = r && r.parentElement;   // only the list moves, never the page
    while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    if (r && sc && sc !== document.body) { const d = r.getBoundingClientRect().top - sc.getBoundingClientRect().top - (sc.clientHeight - r.offsetHeight) / 2; sc.scrollBy({top: d, behavior: "smooth"}); } }
  if (typeof blTabs === "function") blTabs();
  const qi = $("#bmq"); if (BLS.focusQ) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); BLS.focusQ = false; } }
function blSkip(l) { return isBought(l) || /hand ?rail|top rail/i.test(l.m.group || "") || /^HR\//i.test(l.mark); }   // handrails: bought and made in the workshop, not cut on the beamline
$("#rows").addEventListener("click", (e) => { if (!BLMODE) return; const b = e.target.closest("[data-bmm],[data-bmx],[data-bmz],[data-bmst],[data-bmg],[data-bmu],[data-bmd],[data-bmf],[data-bmn],[data-bmc],[data-bmp]"); if (!b) return; e.stopPropagation();
  const P = (pm) => blParts().find((p) => p.pm === pm), P_ = P;
  if (b.dataset.bmm) { BLS.multi = !BLS.multi; BLS.ms.clear(); BLS.sel = null; BLS.one = null; render(); return; }
  if (b.dataset.bmx) { const n = [...BLS.ms.values()].reduce((x, v) => x + (v.fit != null ? v.fit : 1), 0);
    if (n > 5 && !BLS.sure) { BLS.sure = true; clearTimeout(BLS.sureT); BLS.sureT = setTimeout(() => { BLS.sure = false; render(); }, 4000); render(); return; }   // many at once: tap twice
    BLS.sure = false; fxSet([...new Set([...BLS.ms.values()].map((v) => v.pm))], "cut", null, [...BLS.ms.values()]); blCutMany(); return; }
  if (b.dataset.bmu) { const P = P_(b.dataset.bmu); if (P && canWrite) { fxSet([P.pm], "un", BLS.sel === P.pm ? BLS.one : null); blUncut(P); } return; }
  if (b.dataset.bmz) { BLS.ms.clear(); render(); return; }
  if (b.dataset.bmst) { BLS.st = BLS.st === b.dataset.bmst ? null : b.dataset.bmst; render(); return; }
  if (b.dataset.bmg) { const g = b.dataset.bmg; BLS.open.has(g) ? BLS.open.delete(g) : BLS.open.add(g); render(); return; }
  if (b.dataset.bmd) { openDwg(b.dataset.bmd); return; }
  if (b.dataset.bmf) { blFly(b.dataset.bmf); return; }
  if (b.dataset.bmn) { BL = {sel: b.dataset.bmn, all: false, q: "", n: 1, follow: false, pos: 0, play: false, sim: true, pv: true, dat: false}; BLSEC = SEC; const m = $("#blm"); m.hidden = false; document.body.classList.add("bling"); blRender(); return; }
  if (b.dataset.bmc) { const pm = b.dataset.bmc, p = P(pm); if (!p || !canWrite) return;
    if (BLS.multi || BLS.sel !== pm) { blFly(pm); return; }       // the tick only works on the piece picked: a first tap picks it
    const one = BLS.one; fxSet([pm], "cut", one); blCut(p, 1); return; }
  if (b.dataset.bmp && (e.ctrlKey || e.metaKey || e.shiftKey)) { const P = P_(b.dataset.bmp);   // Ctrl / Shift + click: the row's pieces into the selection
    if (P) { if (!BLS.multi) { BLS.multi = true; BLS.ms.clear(); if (BLS.sel && BLS.sel !== P.pm) { const S = P_(BLS.sel); if (BLS.one) blMsAdd(BLS.one.id, BLS.one.ii, BLS.sel); else if (S) blMsRow(S); } BLS.sel = null; BLS.one = null; } blMsRow(P); } render(); return; }
  if (b.dataset.bmp && BLS.multi) { BLS.multi = false; BLS.ms.clear(); }
  if (b.dataset.bmp) blFly(b.dataset.bmp); }, true);   // like the 3D screen: a row picked = lit and the view goes to it
document.addEventListener("click", (e) => { const b = BLMODE && e.target.closest("#bmtop [data-bmst],#bmtop [data-bmty]"); if (!b) return;
  if (b.dataset.bmty) BLS.ty = BLS.ty === b.dataset.bmty ? null : b.dataset.bmty; else BLS.st = BLS.st === b.dataset.bmst ? null : b.dataset.bmst; render(); });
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
  for (const p of PLBY.get(l.sec + "|" + l.mark) || []) { const r = pp[p.mark]; if (!r) continue; const c = HL && HLP === p.mark ? 0xA43BD6 : plCol(p, mcut); if (!by.has(c)) by.set(c, []); by.get(c).push(...r); }
  plOv(me, [...by].map(([c, r]) => [c, r])); }
function plLegend() { const on = MODE === "pl" && !BLMODE && !!M; let d = $("#pllg");
  if (!on) { if (d) d.hidden = true; if (POV.size) plClear(); return; }
  if (!d) { d = document.createElement("div"); d.id = "pllg"; $("#v3").appendChild(d); }
  const es = L === "es", it = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
  d.innerHTML = it("#5C5C5B", es ? "Por cortar" : "To cut") + it("#E67E22", es ? "Hace falta (el perfil ya está cortado)" : "Needed (its steel is cut)") + it("#2F6FD6", es ? "Cortada" : "Cut") + it("#13A89E", es ? "Plegada" : "Folded") + it("#9CC7F5", es ? "Perfil cortado" : "Steel cut"); d.hidden = false; }
function plTap(ray) {                                          // Plates tab: tap a plate = that plate everywhere it goes; tap the steel = that assembly and its plates; empty = all
  const hit = ray.intersectObjects(objs.filter((o) => inSec(o.userData)), false)[0];
  if (!hit) { if (HL) { HL = null; HLP = null; FOUND = ""; sel = null; render(); } return; }
  const l = hit.object.userData, f = hit.faceIndex * 3, pp = l.m.pp || {}, ps = PLBY.get(l.sec + "|" + l.mark) || [];
  let pm = null; for (const [k, r] of Object.entries(pp)) { for (let i = 0; i < r.length; i += 2) if (f >= r[i] && f < r[i] + r[i + 1]) { pm = k; break; } if (pm) break; }
  const p = looseOf(l) || ps.find((x) => x.mark === pm);
  if (p) { if (HL && (HLP === p.mark || (p.line && HL.has(p.line.id) && HL.size === 1))) { HL = null; HLP = null; FOUND = ""; sel = null; render(); return; }
    const a = flyTo, b = flyToMany; flyTo = () => {}; flyToMany = () => {}; sel = !SEC && M.sections.length > 1 ? plVid(p) : p.id; try { showPlate(p); } finally { flyTo = a; flyToMany = b; }   // the view stays where it is
    listTo(".row.sel"); return; }
  if (HL && HL.size === 1 && HL.has(l.id) && !HLP) { HL = null; FOUND = ""; render(); return; }
  HL = new Set([l.id]); HLP = null; FOUND = `<b>${esc(l.mark)}</b> · ${ps.length} ${L === "es" ? "placas" : "plates"}`; render(); }
let NCRAW = null;                                              // the NC files as they came out of Tekla, loaded the first time one is opened
async function ncRawLoad() { if (NCRAW) return NCRAW; const n = `nc${JOB.job}.json`;
  NCRAW = DEMO ? await (await fetch(n)).json() : await (await G(fileUrl(n), {}, true)).json(); return NCRAW; }
// ---------- DEMO: Steel to order - the 3D always shows what is ordered and what is not, whatever type is picked ----------
function matPaint1(me, icOff) {
  const l = me.userData, br = l.m.br || [], P = plMats(); icOff(me);
  if (!inSec(l) || isPl(l) || !br.length) { overlay(me, null); me.material = inSec(l) ? P.st : MAT.far; return; }
  const c = cntOf(l), q = l.q, on = MATSEL.has(l.id) || MATL.has(l.id);
  if ((MATF.st && !matIs(l, MATF.st)) || (MATF.ty && !(l.m.bar || []).some((b) => blFam(b[0]) === MATF.ty))) { overlay(me, null); me.material = P.st; return; }
  const k = on ? 9 : c[1] < q ? 0 : c[3] >= q ? 3 : c[2] >= q ? 2 : 1;     // picked, not ordered, ordered, arrived, cut
  const mt = k === 9 ? MAT.hit : k === 0 ? (P.m0 || (P.m0 = new THREE.MeshLambertMaterial({color: 0x5C5C5B}))) : MAT.s[k];
  overlay(me, "m" + k, br, mt); me.material = P.st; }
function legend3d() {                                          // the colour key in the 3D: Plates and Steel to order
  const md = BLMODE || !M ? null : MODE === "pl" ? "pl" : MODE === "mat" ? "mat" : null; let d = $("#pllg");
  if (md !== "pl" && POV.size) plClear();
  if (!md) { if (d) d.hidden = true; return; }
  if (!d) { d = document.createElement("div"); d.id = "pllg"; $("#v3").appendChild(d); }
  const es = L === "es", it = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
  d.innerHTML = md === "pl" ? it("#5C5C5B", es ? "Por cortar" : "To cut") + it("#E67E22", es ? "Hace falta (el perfil ya está cortado)" : "Needed (its steel is cut)") + it("#2F6FD6", es ? "Cortada" : "Cut") + it("#13A89E", es ? "Plegada" : "Folded") + it("#9CC7F5", es ? "Perfil cortado" : "Steel cut")
    : it("#5C5C5B", es ? "Sin pedir" : "Not ordered") + it(COL[1], es ? "Pedido" : "Ordered") + it(COL[2], es ? "Llegó" : "Arrived") + it(COL[3], es ? "Cortado" : "Cut") + it("#A43BD6", es ? "Elegido para pedir" : "Picked to order");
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
  const g = b.dataset.buyg, o = buyv(), v = {marks: o.marks.slice(), groups: o.groups.slice()}, on = v.groups.includes(g), es = L === "es";
  v.groups = on ? v.groups.filter((x) => x !== g) : [...v.groups, g];
  put([[BUYK, v]], `${g}: ${on ? (es ? "se fabrica" : "made here") : (es ? "comprado / estándar" : "bought / standard")}`); }, true);
function plVid(p) { return "V__" + ((p.moved ? "M" : "P") + "|" + p.mark).replace(/[^A-Za-z0-9_|-]/g, "_"); }   // the row of a plate when all sections are shown together
function listTo(q) { requestAnimationFrame(() => { const r = $("#rows " + q); let sc = r && r.parentElement;   // bring a row into view: only the list moves, never the page
  while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
  if (r && sc && sc !== document.body) { const d = r.getBoundingClientRect().top - sc.getBoundingClientRect().top - (sc.clientHeight - r.offsetHeight) / 2; sc.scrollBy({top: d, behavior: "smooth"}); } }); }
function dwgPick(d) {                                          // a mark with an assembly drawing and a part drawing (same name): show the one for this tab
  if (!d || !d.k || d.k.length !== d.p.length) return d; const want = MODE === "pl" && !BLMODE ? "d" : "a", p = d.p.filter((_, i) => d.k[i] === want);
  return p.length ? {...d, p} : d; }
function ncLen(nc) { let m = 0;                                // the piece's real length from the NC outlines (the header length includes angled ends)
  for (const v of Object.values(nc.ak || {})) for (const a of v || []) for (let i = 0; i < a.length; i += 2) m = Math.max(m, a[i]);
  return m || nc.d[0]; }
function blWhere(p) {                                          // capitals = the assembly (and its main piece), small letters = a piece that goes into assemblies
  const es = L === "es", a = [...p.asm.keys()];
  if (p.main) return (es ? "principal de " : "main of ") + a.join(", ");
  return (es ? "va en " : "goes in ") + a.slice(0, 3).join(", ") + (a.length > 3 ? ` +${a.length - 3}` : ""); }
// ---------- DEMO: feedback - every change shows: the row flashes, the number pops, the piece blinks in the 3D; the row stays 3 s before it goes ----------
function fxSet(pms, k, one, many) {
  BLS.fx = {pms: new Set(pms), k, t: Date.now()}; clearTimeout(BLS.fxT1); clearTimeout(BLS.fxT2);
  BLS.fxT1 = setTimeout(() => { document.querySelectorAll("#rows .bm-r").forEach((r) => { if (BLS.fx && BLS.fx.pms.has(r.dataset.bmp)) r.classList.add("leaving"); }); }, 2300);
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
    if (r) { r.classList.remove("fx"); void r.offsetWidth; r.classList.add("fx"); } } }); }
// ---------- DEMO: Steel to order - its own boxes on top (not ordered / ordered / arrived / cut + the materials) and the list of what is ordered ----------
const MATF = {st: null, ty: null};
const matLines = () => LN.filter((l) => inSec(l) && !isPl(l) && (l.m.bar || []).length);
function matNum(l) { const c = cntOf(l), q = l.q; return {no: Math.max(0, q - c[1]), ord: Math.max(0, Math.min(q, c[1]) - c[2]), arr: Math.max(0, Math.min(q, c[2]) - c[3]), cut: Math.min(q, c[3])}; }
function matIs(l, k) { return matNum(l)[k] > 0; }
function matTop() { const on = MODE === "mat" && !BLMODE && !!M; document.body.classList.toggle("matmode", on);
  let top = $("#mttop"); if (!on) { if (top) top.hidden = true; return; }
  if (!top) { top = document.createElement("div"); top.id = "mttop"; $("#steps").after(top); }
  const es = L === "es", ls = matLines(), sum = {no: 0, ord: 0, arr: 0, cut: 0}, ty = new Map();
  for (const l of ls) { const n = matNum(l); for (const k in sum) sum[k] += n[k]; for (const f of new Set(l.m.bar.map((b) => blFam(b[0])))) ty.set(f, (ty.get(f) || 0) + n.no); }
  const tot = sum.no + sum.ord + sum.arr + sum.cut, pc = (k) => tot ? (100 * sum[k] / tot).toFixed(1) : 0;
  const chip = (k, c, lb) => `<button class="lg${MATF.st === k ? " on" : MATF.st ? " off" : ""}" data-mtst="${k}"><i style="background:${c}"></i>${lb}<b>${sum[k]}</b></button>`;
  top.innerHTML = `<div class="bm-prog mt-prog"><i style="width:${pc("cut")}%;background:${COL[3]}"></i><i style="width:${pc("arr")}%;background:${COL[2]}"></i><i style="width:${pc("ord")}%;background:${COL[1]}"></i></div>
    <div class="steps bm-st">${chip("no", "#5C5C5B", es ? "Sin pedir" : "Not ordered")}${chip("ord", COL[1], es ? "Pedido" : "Ordered")}${chip("arr", COL[2], es ? "Llegó" : "Arrived")}${chip("cut", COL[3], es ? "Cortado" : "Cut")}<span class="bm-sep"></span>
    ${[...ty].sort((a, b) => a[0].localeCompare(b[0])).map(([g, n]) => `<button class="lg bm-ty${MATF.ty === g ? " on" : MATF.ty ? " off" : ""}" data-mtty="${esc(g)}">${esc(g)}<b>${n}</b></button>`).join("")}</div>`;
  top.hidden = false; }
function matStList() {                                         // what is ordered / arrived / cut: by type, with the order number and when
  const es = L === "es", k = MATF.st, ls = matLines().filter((l) => matIs(l, k) && (!MATF.ty || l.m.bar.some((b) => blFam(b[0]) === MATF.ty)));
  const gs = [...new Set(ls.map((l) => l.m.group))];
  let h = `<div class="mt-h">${esc(es ? {ord: "Pedido, todavía no llegó", arr: "Llegó, falta cortar", cut: "Cortado"}[k] : {ord: "Ordered, not arrived yet", arr: "Arrived, not cut yet", cut: "Cut"}[k])} · <b>${ls.reduce((a, l) => a + matNum(l)[k], 0)}</b></div>`;
  for (const g of gs) { h += `<div class="mslist"><div class="mlh"><b>${esc(g)}</b></div>`;
    for (const l of ls.filter((x) => x.m.group === g)) { const r = st[l.id] || {}, n = matNum(l)[k], b = l.m.bar.find((x) => x[0] === l.m.prof) || l.m.bar[0];
      const lg = (r.log || []).filter((x) => x.s >= 1).slice(-1)[0];
      h += `<div class="mrow mt-r" data-mtk="${esc(l.id)}"><b>${esc(l.mark)}</b>${l.q > 1 ? `<em>×${n}${n < l.q ? "/" + l.q : ""}</em>` : ""}<span>${esc(M.sections.length > 1 && !SEC ? l.sec + " · " : "")}${esc(b[0])} · ${mlen(b[1])} m${l.m.bar.length > 1 ? ` +${l.m.bar.length - 1}` : ""}</span>
        <span class="mt-po">${r.po ? `${es ? "Orden" : "PO"} <b>${esc(r.po)}</b>` : ""}${(r.at || (lg && lg.at)) ? ` · ${esc(when(r.at || lg.at))}` : ""}</span></div>`; }
    h += `</div>`; }
  if (!ls.length) h += `<div class="blempty">${es ? "Nada en este estado" : "Nothing at this step"}</div>`;
  $("#rows").innerHTML = h; }
document.addEventListener("click", (e) => { const b = MODE === "mat" && !BLMODE && e.target.closest("#mttop [data-mtst],#mttop [data-mtty],#rows [data-mtk]"); if (!b) return;
  if (b.dataset.mtk) { const a = flyTo; sel = b.dataset.mtk; render(); a(b.dataset.mtk); return; }
  if (b.dataset.mtst) MATF.st = MATF.st === b.dataset.mtst ? null : b.dataset.mtst; else MATF.ty = MATF.ty === b.dataset.mtty ? null : b.dataset.mtty; render(); });
