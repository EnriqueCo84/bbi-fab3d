// ---------- DEMO: the beamline tab = the same screen as the 3D, showing only cutting: the job's 3D painted by cut / to cut, and the list of sections to cut ----------
let BLMODE = false; const BLS = {sel: null, one: null, q: "", st: "t", open: new Set(), scroll: false}, SOV = new Map(); let BLMAP = new Map(), BLMAT = null;
function blMat() { if (!BLMAT && THREE) BLMAT = {todo: new THREE.MeshLambertMaterial({color: 0x8F948D}), part: new THREE.MeshLambertMaterial({color: 0x9CC7F5}), cut: new THREE.MeshLambertMaterial({color: 0x2F7FE0})}; return BLMAT; }
function blPaint1(me, icOff) {                                 // one mark in the 3D: only its beamline steel, grey = to cut, blue = cut; the rest of the shed see-through
  const l = me.userData, info = BLMAP.get(l.id), Bm = blMat(), br = l.m.br || []; icOff(me);
  if (!info || !inSec(l) || !Bm) { overlay(me, null); me.material = MAT.far; return; }
  const c = Math.min(l.q, cntOf(l)[3] || 0), mt = c >= l.q ? Bm.cut : c ? Bm.part : Bm.todo, key = c >= l.q ? "blc" : c ? "blp" : "blt";
  const part = c > 0 && c < l.q && info.main;                 // some cut: paint the very pieces cut, not the first ones
  if (part && br.length) { overlay(me, null); blInstOv(me, br, new Set(blCutArr(l, c))); me.material = MAT.ghost; }
  else if (part) { overlay(me, null); blInstOv(me, null); const S = new Set(blCutArr(l, c)), C = new THREE.Color(); for (let j = 0; j < me.count; j++) me.setColorAt(j, C.setHex(S.has(j) ? 0x2F7FE0 : 0x8F948D)); me.instanceColor.needsUpdate = true; me.userData._ic = true; me.material = Bm.inst || (Bm.inst = new THREE.MeshLambertMaterial({color: 0xffffff})); }
  else if (br.length) { blInstOv(me, null); overlay(me, key, br, mt); me.material = MAT.ghost; } else { blInstOv(me, null); overlay(me, null); me.material = mt; }
  const pp = (l.m.pp || {})[BLS.sel], one = BLS.one && BLS.one.id === l.id ? BLS.one.ii : null;
  blSelOv(me, BLS.sel && info.pms.has(BLS.sel) && (!BLS.one || one != null) ? (pp || br) : null, one); }
function blSelOv(me, r, ii) {                                  // the picked part lit in purple: every copy, or only the one tapped
  const key = r ? r.join(",") + "|" + ii : null, o = SOV.get(me);
  if (o && o.userData.k === key && o.parent === scene) return;
  if (o) { o.parent && o.parent.remove(o); o.geometry.dispose(); SOV.delete(me); }
  if (!key || !scene) return;
  const ix = me.geometry.index.array, out = []; for (let i = 0; i < r.length; i += 2) for (let k = r[i]; k < r[i] + r[i + 1]; k++) out.push(ix[k]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", me.geometry.getAttribute("position")); g.setAttribute("normal", me.geometry.getAttribute("normal")); g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1));
  if (!BLMAT.sel) { BLMAT.sel = MAT.hit.clone(); BLMAT.sel.polygonOffset = true; BLMAT.sel.polygonOffsetFactor = -3; }
  const im = new THREE.InstancedMesh(g, BLMAT.sel, ii == null ? me.count : 1), mx = new THREE.Matrix4();
  if (ii == null) im.instanceMatrix.copy(me.instanceMatrix); else { me.getMatrixAt(ii, mx); im.setMatrixAt(0, mx); }
  im.computeBoundingSphere(); im.userData = {k: key}; im.renderOrder = 4; scene.add(im); SOV.set(me, im); }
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
function blSelClear() { for (const M_ of [SOV, BOV]) { for (const o of M_.values()) { o.parent && o.parent.remove(o); o.geometry.dispose(); } M_.clear(); } }
function blTap(ray) {                                          // a tap in the 3D: the beamline part under the finger, only that copy; tap it again or tap empty space = none
  const ok = objs.filter((o) => BLMAP.has(o.userData.id) && inSec(o.userData));
  for (const h of ray.intersectObjects(ok, false)) {
    const l = h.object.userData, info = BLMAP.get(l.id), f = h.faceIndex * 3, pp = l.m.pp || {};
    let pm = null; for (const [k, r] of Object.entries(pp)) { for (let i = 0; i < r.length; i += 2) if (f >= r[i] && f < r[i] + r[i + 1]) { pm = k; break; } if (pm) break; }
    if (!pm && !Object.keys(pp).length) pm = [...info.pms][0];
    if (!pm || !info.pms.has(pm)) continue;                   // a plate or a C-section of the mark: look behind it
    const ii = h.instanceId ?? null;
    if (BLS.sel === pm && BLS.one && BLS.one.id === l.id && BLS.one.ii === ii) { BLS.sel = null; BLS.one = null; render(); return; }
    BLS.sel = pm; BLS.one = {id: l.id, ii}; BLS.scroll = true;
    if (BLS.q && !pm.toLowerCase().includes(BLS.q.trim().toLowerCase())) BLS.q = "";
    render(); return; }
  if (BLS.sel) { BLS.sel = null; BLS.one = null; render(); } }
function blList() {                                           // like the 3D screen: progress, step boxes that filter, find, sections, one closed group per profile
  const t = T[L], es = L === "es"; BLSEC = SEC; const ps = blParts(), q = BLS.q.trim().toLowerCase();
  const PMS = new Set(ps.map((p) => p.pm)); BLMAP = new Map();
  for (const l of LN) { const k = (l.m.kit || []).map((x) => x[0]).filter((pm) => PMS.has(pm)); if (k.length) BLMAP.set(l.id, {pms: new Set(k), main: PMS.has(l.mark) || PMS.has(((l.m.kit || [])[0] || [])[0])}); }
  const left = ps.reduce((a, p) => a + Math.max(0, p.need - p.cut), 0), done = ps.reduce((a, p) => a + Math.min(p.need, p.cut), 0), tot = left + done;
  const fit = (p) => !BLS.st || (BLS.st === "t" ? p.cut < p.need : p.cut > 0);
  const show = ps.filter((p) => (fit(p) || p.pm === BLS.sel) && (!q || p.pm.toLowerCase().includes(q) || p.pf.toLowerCase().includes(q) || [...p.asm.keys()].some((a) => a.toLowerCase().includes(q))));
  const selP = ps.find((p) => p.pm === BLS.sel); if (selP && BLS.scroll) BLS.open.add(selP.pf);
  const chip = (k, c, lb, n) => `<button class="lg${BLS.st === k ? " on" : BLS.st ? " off" : ""}" data-bmst="${k}"><i style="background:${c}"></i>${lb}<b>${n}</b></button>`;
  const secs = M.sections.length > 1 ? `<select id="bmsec">${[["", t.allsec], ...M.sections.map((x) => [x, x])].map(([v, lb]) => `<option value="${esc(v)}"${v === SEC ? " selected" : ""}>${esc(lb)}</option>`).join("")}</select>` : "";
  let h = `<div class="bm-head"><div class="bm-prog"><i style="width:${tot ? (100 * done / tot).toFixed(1) : 0}%"></i></div>
    <div class="steps bm-st">${chip("t", "#8F948D", es ? "Por cortar" : "To cut", left)}${chip("c", "#2F7FE0", es ? "Cortadas" : "Cut", done)}</div>
    <div class="bm-top"><input id="bmq" type="search" placeholder="${esc(t.blfind)}" value="${esc(BLS.q)}">${secs}</div></div>`;
  const pfs = [...new Set(show.map((p) => p.pf))], many = q || pfs.length === 1;
  for (const pf of pfs) {
    const g = show.filter((x) => x.pf === pf), all = ps.filter((x) => x.pf === pf), op = many || BLS.open.has(pf);
    const gc = all.reduce((a, x) => a + Math.min(x.need, x.cut), 0), gn = all.reduce((a, x) => a + x.need, 0);
    h += `<h2 class="gh bm-gh${op ? " op" : ""}" data-bmg="${esc(pf)}"><svg class="gchev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M9 6l6 6-6 6"/></svg><span>${esc(pf)} · ${gc}/${gn}</span></h2>`;
    if (!op) continue;
    for (const p of g) {
      const ok = p.cut >= p.need, a = [...p.asm.keys()].find((k) => dwgOf(k)), on = p.pm === BLS.sel;
      h += `<div class="bm-r${on ? " on" : ""}${ok ? " ok" : ""}" data-bmp="${esc(p.pm)}"><b>${esc(p.pm)}</b><span class="bm-l">${(p.len / 1000).toFixed(3)} m${p.main ? "" : `<br><small>${esc(t.blfit)}</small>`}</span><span class="bm-w">${p.warn.filter((x) => x !== "nonc").length ? `<i class="blw" title="${esc(p.warn.filter((x) => x !== "nonc").map((x) => t["blw_" + x]).join(" · "))}">!</i>` : ""}</span>
      <span class="bm-bx"><span class="t" title="${es ? "Por cortar" : "To cut"}">${Math.max(0, p.need - p.cut)}</span><span class="c" title="${es ? "Cortadas" : "Cut"}">${p.cut}</span></span>
      <span class="bm-ic">${a ? `<button data-bmd="${esc(a)}" title="${esc(t.dwg)}">${DOC}</button>` : `<button disabled title="${esc(t.dwg)}">${DOC}</button>`}<button data-bmf="${esc(p.pm)}" title="3D">◎</button>${p.nc ? `<button data-bmn="${esc(p.pm)}" title="NC">NC</button>` : `<button disabled title="NC">NC</button>`}</span>
      ${!ok && canWrite ? `<button class="bm-ok" data-bmc="${esc(p.pm)}" title="${esc(t.blcut1)}">✓</button>` : `<span class="bm-done">${ok ? "✓" : ""}</span>`}</div>`; } }
  if (!show.length) h += `<div class="blempty">${esc(BLS.st === "t" ? t.blalldone : t.blnone)}</div>`;
  $("#rows").innerHTML = h;
  if (BLS.scroll) { BLS.scroll = false; const r = $("#rows .bm-r.on"); let sc = r && r.parentElement;   // only the list moves, never the page
    while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    if (r && sc && sc !== document.body) { const d = r.getBoundingClientRect().top - sc.getBoundingClientRect().top - (sc.clientHeight - r.offsetHeight) / 2; sc.scrollBy({top: d, behavior: "smooth"}); } }
  const qi = $("#bmq"); if (BLS.focusQ) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); BLS.focusQ = false; } }
function blSkip(l) { return /hand ?rail|top rail/i.test(l.m.group || "") || /^HR\//i.test(l.mark); }   // handrails: bought and made in the workshop, not cut on the beamline
$("#rows").addEventListener("click", (e) => { if (!BLMODE) return; const b = e.target.closest("[data-bmst],[data-bmg],[data-bmd],[data-bmf],[data-bmn],[data-bmc],[data-bmp]"); if (!b) return; e.stopPropagation();
  const P = (pm) => blParts().find((p) => p.pm === pm);
  if (b.dataset.bmst) { BLS.st = BLS.st === b.dataset.bmst ? null : b.dataset.bmst; render(); return; }
  if (b.dataset.bmg) { const g = b.dataset.bmg; BLS.open.has(g) ? BLS.open.delete(g) : BLS.open.add(g); render(); return; }
  if (b.dataset.bmd) { openDwg(b.dataset.bmd); return; }
  if (b.dataset.bmf) { const pm = b.dataset.bmf, ids = LN.filter((l) => inSec(l) && (BLMAP.get(l.id) || {pms: new Set()}).pms.has(pm)).map((l) => l.id); BLS.sel = pm; BLS.one = null; sel = null; render(); if (ids.length === 1) flyTo(ids[0]); else if (ids.length) flyToMany(ids); return; }
  if (b.dataset.bmn) { BL = {sel: b.dataset.bmn, all: false, q: "", n: 1, follow: false, pos: 0, play: false, sim: true, pv: true, dat: false}; BLSEC = SEC; const m = $("#blm"); m.hidden = false; document.body.classList.add("bling"); blRender(); return; }
  if (b.dataset.bmc) { const p = P(b.dataset.bmc); if (p && canWrite) blCut(p, 1); return; }
  if (b.dataset.bmp) { BLS.sel = BLS.sel === b.dataset.bmp && !BLS.one ? null : b.dataset.bmp; BLS.one = null; sel = null; render(); } }, true);
$("#rows").addEventListener("change", (e) => { if (BLMODE && e.target.id === "bmsec") { const x = $("#sec"); x.value = e.target.value; x.dispatchEvent(new Event("change")); } });
$("#rows").addEventListener("input", (e) => { if (BLMODE && e.target.id === "bmq") { BLS.q = e.target.value; BLS.focusQ = true; render(); } });
