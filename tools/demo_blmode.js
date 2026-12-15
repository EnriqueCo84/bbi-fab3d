// ---------- DEMO: the beamline tab = the same screen as the 3D, showing only cutting: the job's 3D painted by cut / to cut, and the list of sections to cut ----------
let BLMODE = false; const BLS = {sel: null, one: null, q: "", all: false, scroll: false}, SOV = new Map(); let BLMAP = new Map(), BLMAT = null;
function blMat() { if (!BLMAT && THREE) BLMAT = {todo: new THREE.MeshLambertMaterial({color: 0x8F948D}), part: new THREE.MeshLambertMaterial({color: 0x9CC7F5}), cut: new THREE.MeshLambertMaterial({color: 0x2F7FE0})}; return BLMAT; }
function blPaint1(me, icOff) {                                 // one mark in the 3D: only its beamline steel, grey = to cut, blue = cut; the rest of the shed see-through
  const l = me.userData, info = BLMAP.get(l.id), Bm = blMat(), br = l.m.br || []; icOff(me);
  if (!info || !inSec(l) || !Bm) { overlay(me, null); me.material = MAT.far; return; }
  const c = Math.min(l.q, cntOf(l)[3] || 0), mt = c >= l.q ? Bm.cut : c ? Bm.part : Bm.todo, key = c >= l.q ? "blc" : c ? "blp" : "blt";
  if (br.length) { overlay(me, key, br, mt); me.material = MAT.ghost; } else { overlay(me, null); me.material = mt; }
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
function blSelClear() { for (const o of SOV.values()) { o.parent && o.parent.remove(o); o.geometry.dispose(); } SOV.clear(); }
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
function blList() {                                           // the list on the right: by section profile, with drawing, 3D, NC and "cut"
  const t = T[L], es = L === "es"; BLSEC = SEC; const ps = blParts(), q = BLS.q.trim().toLowerCase();
  const PMS = new Set(ps.map((p) => p.pm)); BLMAP = new Map();
  for (const l of LN) { const k = (l.m.kit || []).map((x) => x[0]).filter((pm) => PMS.has(pm)); if (k.length) BLMAP.set(l.id, {pms: new Set(k)}); }
  const show = ps.filter((p) => (BLS.all || p.cut < p.need || p.pm === BLS.sel) && (!q || p.pm.toLowerCase().includes(q) || p.pf.toLowerCase().includes(q) || [...p.asm.keys()].some((a) => a.toLowerCase().includes(q))));
  const left = ps.reduce((a, p) => a + Math.max(0, p.need - p.cut), 0), done = ps.reduce((a, p) => a + Math.min(p.need, p.cut), 0);
  let h = `<div class="bm-top"><input id="bmq" placeholder="${esc(t.blfind)}" value="${esc(BLS.q)}"><div class="bltog"><button data-bmall="0" class="${BLS.all ? "" : "on"}">${esc(t.bltodo)} · ${left}</button><button data-bmall="1" class="${BLS.all ? "on" : ""}">${esc(t.mall)}</button></div></div>
    <div class="bm-sum"><span class="bm-k"><i style="background:#8F948D"></i>${es ? "Por cortar" : "To cut"} <b>${left}</b></span><span class="bm-k"><i style="background:#2F7FE0"></i>${es ? "Cortadas" : "Cut"} <b>${done}</b></span></div>`;
  let last = null;
  for (const p of show) {
    if (p.pf !== last) { const g = show.filter((x) => x.pf === p.pf); h += `<div class="bm-pf">${esc(p.pf)}<small>${g.reduce((a, x) => a + Math.max(0, x.need - x.cut), 0)} ${esc(t.bltocut)}</small></div>`; last = p.pf; }
    const ok = p.cut >= p.need, a = [...p.asm.keys()].find((k) => dwgOf(k)), on = p.pm === BLS.sel;
    h += `<div class="bm-r${on ? " on" : ""}${ok ? " ok" : ""}" data-bmp="${esc(p.pm)}"><b>${esc(p.pm)}</b><span class="bm-l">${(p.len / 1000).toFixed(3)} m${p.main ? "" : `<br><small>${esc(t.blfit)}</small>`}</span><span class="bm-w">${p.warn.length ? `<i class="blw" title="${esc(p.warn.map((x) => t["blw_" + x]).join(" · "))}">!</i>` : ""}</span>
      <span class="bm-bx"><span class="t" title="${es ? "Por cortar" : "To cut"}">${Math.max(0, p.need - p.cut)}</span><span class="c" title="${es ? "Cortadas" : "Cut"}">${p.cut}</span></span>
      <span class="bm-ic">${a ? `<button data-bmd="${esc(a)}" title="${esc(t.dwg)}">${DOC}</button>` : `<button disabled title="${esc(t.dwg)}">${DOC}</button>`}<button data-bmf="${esc(p.pm)}" title="3D">◎</button>${p.nc ? `<button data-bmn="${esc(p.pm)}" title="NC">NC</button>` : `<button disabled title="NC">NC</button>`}</span>
      ${!ok && canWrite ? `<button class="bm-ok" data-bmc="${esc(p.pm)}" title="${esc(t.blcut1)}">✓</button>` : `<span class="bm-done">${ok ? "✓" : ""}</span>`}</div>`; }
  if (!show.length) h += `<div class="blempty">${esc(BLS.all ? t.blnone : t.blalldone)}</div>`;
  $("#rows").innerHTML = h;
  if (BLS.scroll) { BLS.scroll = false; const r = $("#rows .bm-r.on"); let sc = r && r.parentElement;   // only the list moves, never the page
    while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    if (r && sc && sc !== document.body) { const d = r.getBoundingClientRect().top - sc.getBoundingClientRect().top - (sc.clientHeight - r.offsetHeight) / 2; sc.scrollBy({top: d, behavior: "smooth"}); } }
  const qi = $("#bmq"); if (BLS.focusQ) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); BLS.focusQ = false; } }
$("#rows").addEventListener("click", (e) => { if (!BLMODE) return; const b = e.target.closest("[data-bmall],[data-bmd],[data-bmf],[data-bmn],[data-bmc],[data-bmp]"); if (!b) return; e.stopPropagation();
  const P = (pm) => blParts().find((p) => p.pm === pm);
  if (b.dataset.bmall) { BLS.all = b.dataset.bmall === "1"; render(); return; }
  if (b.dataset.bmd) { openDwg(b.dataset.bmd); return; }
  if (b.dataset.bmf) { const pm = b.dataset.bmf, ids = LN.filter((l) => inSec(l) && (BLMAP.get(l.id) || {pms: new Set()}).pms.has(pm)).map((l) => l.id); BLS.sel = pm; BLS.one = null; sel = null; render(); if (ids.length === 1) flyTo(ids[0]); else if (ids.length) flyToMany(ids); return; }
  if (b.dataset.bmn) { BL = {sel: b.dataset.bmn, all: false, q: "", n: 1, follow: false, pos: 0, play: false, sim: true}; BLSEC = SEC; const m = $("#blm"); m.hidden = false; document.body.classList.add("bling"); blRender(); return; }
  if (b.dataset.bmc) { const p = P(b.dataset.bmc); if (p && canWrite) blCut(p, 1); return; }
  if (b.dataset.bmp) { BLS.sel = BLS.sel === b.dataset.bmp && !BLS.one ? null : b.dataset.bmp; BLS.one = null; sel = null; render(); } }, true);
$("#rows").addEventListener("input", (e) => { if (BLMODE && e.target.id === "bmq") { BLS.q = e.target.value; BLS.focusQ = true; render(); } });
