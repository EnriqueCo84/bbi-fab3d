// ---------- DEMO: the beamline tab = the same screen as the 3D, showing only cutting: the job's 3D painted by cut / to cut, and the list of sections to cut ----------
let BLMODE = false; const BLS = {sel: null, q: "", all: false}; let BLMAP = new Map(), BLMAT = null;
function blMat() { if (!BLMAT && THREE) BLMAT = {todo: new THREE.MeshLambertMaterial({color: 0x8F948D}), part: new THREE.MeshLambertMaterial({color: 0x9CC7F5}), cut: new THREE.MeshLambertMaterial({color: 0x2F7FE0})}; return BLMAT; }
function blPaint1(me, icOff) {                                 // one mark in the 3D: only its beamline steel, grey = to cut, blue = cut; the rest of the shed see-through
  const l = me.userData, info = BLMAP.get(l.id), Bm = blMat(), br = l.m.br || []; icOff(me);
  if (!info || !inSec(l) || !Bm) { overlay(me, null); me.material = MAT.far; return; }
  const c = Math.min(l.q, cntOf(l)[3] || 0), on = BLS.sel === info.pm, mt = on ? MAT.hit : c >= l.q ? Bm.cut : c ? Bm.part : Bm.todo, key = on ? "bls" : c >= l.q ? "blc" : c ? "blp" : "blt";
  if (br.length) { overlay(me, key, br, mt); me.material = MAT.ghost; } else { overlay(me, null); me.material = mt; } }
function blList() {                                           // the list on the right: by section profile, with drawing, 3D, NC and "cut"
  const t = T[L], es = L === "es"; BLSEC = SEC; const ps = blParts(), q = BLS.q.trim().toLowerCase();
  BLMAP = new Map(); for (const p of ps) if (p.main) for (const l of p.lines) BLMAP.set(l.id, {pm: p.pm});
  if (sel && BLMAP.has(sel)) BLS.sel = BLMAP.get(sel).pm;   // a piece tapped in the 3D picks its row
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
      <span class="bm-ic">${a ? `<button data-bmd="${esc(a)}" title="${esc(t.dwg)}">${DOC}</button>` : `<button disabled title="${esc(t.dwg)}">${DOC}</button>`}${p.main ? `<button data-bmf="${esc(p.pm)}" title="3D">◎</button>` : `<button class="ph" disabled></button>`}${p.nc ? `<button data-bmn="${esc(p.pm)}" title="NC">NC</button>` : `<button disabled title="NC">NC</button>`}</span>
      ${!ok && canWrite ? `<button class="bm-ok" data-bmc="${esc(p.pm)}" title="${esc(t.blcut1)}">✓</button>` : `<span class="bm-done">${ok ? "✓" : ""}</span>`}</div>`; }
  if (!show.length) h += `<div class="blempty">${esc(BLS.all ? t.blnone : t.blalldone)}</div>`;
  $("#rows").innerHTML = h;
  const qi = $("#bmq"); if (BLS.focusQ) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); BLS.focusQ = false; } }
$("#rows").addEventListener("click", (e) => { if (!BLMODE) return; const b = e.target.closest("[data-bmall],[data-bmd],[data-bmf],[data-bmn],[data-bmc],[data-bmp]"); if (!b) return; e.stopPropagation();
  const P = (pm) => blParts().find((p) => p.pm === pm);
  if (b.dataset.bmall) { BLS.all = b.dataset.bmall === "1"; render(); return; }
  if (b.dataset.bmd) { openDwg(b.dataset.bmd); return; }
  if (b.dataset.bmf) { const p = P(b.dataset.bmf); BLS.sel = b.dataset.bmf; sel = null; if (p && p.lines[0]) flyTo(p.lines[0].id); render(); return; }
  if (b.dataset.bmn) { BL = {sel: b.dataset.bmn, all: false, q: "", n: 1, follow: false, pos: 0, play: false, sim: true}; BLSEC = SEC; const m = $("#blm"); m.hidden = false; document.body.classList.add("bling"); blRender(); return; }
  if (b.dataset.bmc) { const p = P(b.dataset.bmc); if (p && canWrite) blCut(p, 1); return; }
  if (b.dataset.bmp) { BLS.sel = BLS.sel === b.dataset.bmp ? null : b.dataset.bmp; sel = null; render(); } }, true);
$("#rows").addEventListener("input", (e) => { if (BLMODE && e.target.id === "bmq") { BLS.q = e.target.value; BLS.focusQ = true; render(); } });
