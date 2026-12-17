// ---------- Plasma programs (.CNC, ProNest / Hypertherm): drop the programs you cut, the plates of the job are marked Cut ----------
// Read what was cut: every "(Seq n - <name>)" is one piece, except common-cut blocks (pairs, grids) - those are counted by
// their cells. The nest GUID stops a program being counted twice. Pieces not in the model (dealer brackets) are listed apart.
function cncParse(txt) {
  const out = {guid: "", pieces: new Map(), mat: ""};
  const g = /\$NESTGUID=\{([^}]+)\}/.exec(txt); if (g) out.guid = g[1];
  const mt = /Load Material:\s*([^)]*)\)/.exec(txt); if (mt) out.mat = mt[1].trim();
  let x = 0, y = 0, rel = true, on = false, comp = false, cur = null;
  const segs = [];                                             // per piece: axis-aligned cut lines with no kerf compensation (common cut)
  const done = () => { if (!cur) return; const n = Math.max(1, gridCells(cur.segs)); out.pieces.set(cur.name, (out.pieces.get(cur.name) || 0) + n); cur = null; };
  for (const raw of txt.split(/\r?\n/)) {
    const ln = raw.trim(); if (!ln) continue;
    const sq = /^\(Seq\s+\d+\s*-\s*(.+?)\)\s*$/i.exec(ln);
    if (sq) { done(); const nm = sq[1].replace(/^\d+(\.\d+)?\s*mm\s*-\s*/i, "").replace(/_CUT$/i, "").trim(); cur = /^crop$/i.test(nm) ? null : {name: nm, segs: []}; continue; }
    if (ln.startsWith("(")) continue;
    if (/\bG90\b/.test(ln)) rel = false; if (/\bG91\b/.test(ln)) rel = true;
    if (/\bG41\b|\bG42\b/.test(ln)) comp = true; if (/\bG40\b/.test(ln)) comp = false;
    if (/\bM07\b/.test(ln)) on = true; if (/\bM08\b/.test(ln)) { on = false; comp = false; }
    const gm = /^G0?([0-3])(?!\d)/.exec(ln); if (!gm) continue;
    const vx = /X(-?[\d.]+)/.exec(ln), vy = /Y(-?[\d.]+)/.exec(ln);
    const nx = vx ? (rel ? x + +vx[1] : +vx[1]) : x, ny = vy ? (rel ? y + +vy[1] : +vy[1]) : y;
    if (gm[1] === "1" && on && cur && !comp) { if (Math.abs(nx - x) < 0.01 && Math.abs(ny - y) > 0.5) cur.segs.push(["v", x, Math.min(y, ny), Math.max(y, ny)]);
      else if (Math.abs(ny - y) < 0.01 && Math.abs(nx - x) > 0.5) cur.segs.push(["h", y, Math.min(x, nx), Math.max(x, nx)]); }
    x = nx; y = ny;
  }
  done(); return out;
}
function gridCells(segs) {                                     // cells closed on all four sides by straight cuts (common-cut pairs / grids)
  if (!segs.length) return 0;
  const lines = (k) => { const m = new Map(); for (const s of segs) if (s[0] === k) { const c = Math.round(s[1] * 2) / 2; let key = [...m.keys()].find((q) => Math.abs(q - c) < 0.6); if (key == null) { key = c; m.set(key, []); } m.get(key).push([s[2], s[3]]); } return m; };
  const V = lines("v"), H = lines("h"), xs = [...V.keys()].sort((a, b) => a - b), ys = [...H.keys()].sort((a, b) => a - b);
  const covers = (spans, a, b) => { const ss = spans.slice().sort((p, q) => p[0] - q[0]); let at = a; for (const [s0, s1] of ss) { if (s0 > at + 1.5) break; at = Math.max(at, s1); if (at >= b - 1.5) return true; } return at >= b - 1.5; };
  let n = 0;
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const x0 = xs[i], x1 = xs[i + 1], y0 = ys[j], y1 = ys[j + 1]; if (x1 - x0 < 8 || y1 - y0 < 8) continue;
    if (covers(V.get(x0), y0, y1) && covers(V.get(x1), y0, y1) && covers(H.get(y0), x0, x1) && covers(H.get(y1), x0, x1)) n++; }
  return n;
}
const cncKey = (m) => String(m || "").replace(/[\s\/]/g, "");   // p/87 (model) = p87 (program); upper and lower case stay different (SP/2 ≠ sp/2)
function cncMatch(name) {                                      // the plates of this job a program name is: current section first
  const k = cncKey(name); let ps = PLA.filter((p) => cncKey(p.mark) === k);
  if (!ps.length) { const lo = PLA.filter((p) => cncKey(p.mark).toLowerCase() === k.toLowerCase()); if (new Set(lo.map((p) => p.mark)).size === 1) ps = lo; }
  const so = (s) => (s === SEC ? -1 : Math.max(0, M.sections.indexOf(s)));
  return ps.sort((a, b) => so(a.sec) - so(b.sec));
}
let CNC = null;                                                // {files:[{name,guid,mat,pieces}], rows:[...]} waiting for Confirm
function cncLoaded() { return (st["X__cnc"] && typeof st["X__cnc"] === "object") ? st["X__cnc"] : {}; }
async function cncRead(files) {
  const es = L === "es", seen = cncLoaded(), fs = [];
  for (const f of files) { if (!/\.(cnc|nc|txt)$/i.test(f.name)) continue; try { const p = cncParse(await f.text()); p.name = f.name; p.again = !!(p.guid && seen[p.guid]); fs.push(p); } catch (e) {} }
  if (!fs.length) { toast(es ? "No hay programas .CNC en lo que soltaste" : "No .CNC programs in what you dropped"); return; }
  const tot = new Map(); for (const f of fs) if (!f.again) for (const [n, q] of f.pieces) tot.set(n, (tot.get(n) || 0) + q);
  const rows = [...tot.entries()].map(([name, n]) => { const ps = cncMatch(name), need = ps.reduce((a, p) => a + p.q, 0), cut = ps.reduce((a, p) => a + pcnt(p)[1], 0);
    return {name, n, ps, need, cut, mark: ps[0] ? ps[0].mark : "", over: ps.length ? Math.max(0, cut + n - need) : 0}; })
    .sort((a, b) => (!!b.ps.length - !!a.ps.length) || a.name.localeCompare(b.name, undefined, {numeric: true}));
  CNC = {files: fs, rows}; cncModal();
}
function cncModal() {
  let m = $("#cncm"); if (!m) { m = document.createElement("div"); m.id = "cncm"; m.className = "kitm"; document.body.appendChild(m); }
  if (!CNC) { m.hidden = true; m.innerHTML = ""; return; }
  const es = L === "es", job = CNC.rows.filter((r) => r.ps.length), oth = CNC.rows.filter((r) => !r.ps.length), add = job.reduce((a, r) => a + Math.min(r.n, Math.max(0, r.need - r.cut)), 0);
  const fl = CNC.files.map((f) => `<div class="cnf${f.again ? " again" : ""}">${esc(f.name)}${f.mat ? ` <small>${esc(f.mat)}</small>` : ""}${f.again ? ` <b>${esc(es ? "ya cargado - no se cuenta de nuevo" : "already loaded - not counted again")}</b>` : ""}</div>`).join("");
  const tr = (r) => `<tr class="${r.ps.length ? (r.over ? "ov" : "ok") : "no"}"><td><b>${esc(r.mark || r.name)}</b>${r.mark && cncKey(r.mark) !== r.name ? ` <small>(${esc(r.name)})</small>` : ""}</td><td>×${r.n}</td>
    <td>${r.ps.length ? `${r.cut} → <b>${Math.min(r.need, r.cut + r.n)}</b> / ${r.need}${r.over ? ` <span class="cnov">+${r.over} ${esc(es ? "de más" : "over")}</span>` : ""}` : esc(es ? "no es de este trabajo" : "not in this job")}</td></tr>`;
  m.hidden = false;
  m.innerHTML = `<div class="kbox kq cncb"><button class="kx" data-cx="1" aria-label="Close">×</button><div class="kh">⚡ ${esc(es ? "Programas de plasma cortados" : "Plasma programs cut")} · ${esc(JOB.job)}</div>
    ${fl}
    ${job.length ? `<table class="cnt"><tr><th>${esc(es ? "Pieza" : "Piece")}</th><th>${esc(es ? "Cortadas" : "Cut")}</th><th>${esc(es ? "Cortadas en el trabajo" : "Cut in the job")}</th></tr>${job.map(tr).join("")}</table>` : `<div class="nl">${esc(es ? "Ninguna pieza de este trabajo en estos programas." : "No piece of this job in these programs.")}</div>`}
    ${oth.length ? `<div class="nl">${esc(es ? "No son de este trabajo (no se tocan):" : "Not in this job (left as they are):")} ${oth.map((r) => `${esc(r.name)} ×${r.n}`).join(" · ")}</div>` : ""}
    <div class="nbtn"><button data-cx="1">${esc(es ? "Cancelar" : "Cancel")}</button>${add && canWrite ? `<button data-cok="1" class="go">${esc(es ? `Marcar ${add} cortadas` : `Mark ${add} cut`)}</button>` : ""}</div></div>`;
  m.onclick = (e) => { const b = e.target.closest("[data-cx],[data-cok]"); if (!b && e.target !== m) return;
    if (!b || b.dataset.cx) { CNC = null; cncModal(); return; }
    cncSave(); };
}
function cncSave() {
  const es = L === "es", now = new Date().toISOString(), ch = [], seen = {...cncLoaded()}; let n = 0;
  for (const r of CNC.rows) { if (!r.ps.length) continue; let rem = r.n;
    for (const p of r.ps) { if (rem <= 0) break; const c = pcnt(p)[1], k = Math.min(p.q, c + rem); if (k > c) { ch.push([p.id, pset(p, 1, k)]); n += k - c; rem -= k - c; } } }
  for (const f of CNC.files) if (f.guid && !f.again) seen[f.guid] = {f: f.name, at: now, by: me(), n: [...f.pieces.values()].reduce((a, q) => a + q, 0)};
  ch.push(["X__cnc", seen]);
  CNC = null; cncModal();
  put(ch, es ? `⚡ ${n} placas marcadas cortadas (plasma)` : `⚡ ${n} plates marked cut (plasma)`);
}
function cncBar() {                                            // the plates list: one bar to load the programs (button or drop)
  if (!canWrite) return ""; const es = L === "es";
  return `<div class="cncbar" id="cncbar"><button data-cncp="1">⚡ ${esc(es ? "Cargar programas de plasma (.CNC)" : "Load plasma programs (.CNC)")}</button><span>${esc(es ? "o soltalos acá" : "or drop them here")}</span><input type="file" id="cncf" accept=".cnc,.CNC,.nc" multiple hidden></div>`;
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-cncp]"); if (!b) return; e.stopPropagation(); const f = $("#cncf"); if (f) { f.value = ""; f.onchange = () => cncRead([...f.files]); f.click(); } }, true);
document.addEventListener("dragover", (e) => { if (MODE !== "pl" || !canWrite || !M) return; if ([...(e.dataTransfer.items || [])].some((i) => i.kind === "file")) { e.preventDefault(); document.body.classList.add("cncdrag"); } });
document.addEventListener("dragleave", (e) => { if (!e.relatedTarget) document.body.classList.remove("cncdrag"); });
document.addEventListener("drop", (e) => { document.body.classList.remove("cncdrag"); if (MODE !== "pl" || !canWrite || !M) return; const fs = [...(e.dataTransfer.files || [])]; if (!fs.some((f) => /\.(cnc|nc)$/i.test(f.name))) return; e.preventDefault(); cncRead(fs); });
