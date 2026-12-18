function blRender(keep3d) {                                  // DEMO beamline: a simple list first; tap a part for its page (cut, 3D)
  const t = T[L], ps = blParts(), q = (BL.q || "").trim().toLowerCase(), job = JOB.job, w = canWrite;
  const es = L === "es", tx = {all: es ? "Todos los trabajos" : "All jobs", back: es ? "← Lista" : "← List", d3: es ? "3D y simulador" : "3D and simulator", plan: es ? "Plano" : "Drawing", soonp: es ? "pronto" : "soon"};
  const m = $("#blm"), P = BL.sel ? ps.find((p) => p.pm === BL.sel) : null;
  const secSel = M.sections.length > 1 ? `<select id="blsec" class="blsecs"><option value="">${esc(t.allsec)}</option>${M.sections.map((s) => `<option${s === BLSEC ? " selected" : ""}>${esc(s)}</option>`).join("")}</select>` : "";
  const bar = !PORTAL ? "" : BLALL ? `<div class="jt"><button class="jtb" data-jback="1">← ${esc(dtx().back)}</button><b>${esc(t.bltitle)} · ${esc(dtx().byst)}</b></div>` : tabsHtml("bl");
  if (!P) {
    const show = ps.filter((p) => (BL.all || p.cut < p.need) && (!q || p.pm.toLowerCase().includes(q) || p.pf.toLowerCase().includes(q) || [...p.asm.keys()].some((a) => a.toLowerCase().includes(q))));
    const left = ps.reduce((a, p) => a + Math.max(0, p.need - p.cut), 0); let h = "", last = null;
    for (const p of show) { if (p.pf !== last) { const g = show.filter((x) => x.pf === p.pf); h += `<div class="blg">${esc(p.pf)}<small>${g.reduce((a, x) => a + Math.max(0, x.need - x.cut), 0)} ${esc(t.bltocut)}</small></div>`; last = p.pf; }
      const ok = p.cut >= p.need;
      h += `<div class="blr${ok ? " done" : ""}" data-blp="${esc(p.pm)}"><span class="mk">${esc(p.pm)}</span><span class="jb">${esc(job)}</span><span class="ln">${(p.len / 1000).toFixed(3)} m</span>${p.warn.length ? `<i class="blw" title="${esc(p.warn.map((x) => t["blw_" + x]).join(" · "))}">!</i>` : ""}
        <span class="ct">${ok ? "✓" : `${p.cut} ${esc(t.blof)} ${p.need}`}<small>${esc(t.blcutd)}</small></span>${!ok && w ? `<button class="go" data-blq="${esc(p.pm)}">✓ ${esc(t.blcut1)}</button>` : ""}<u style="width:${p.need ? 100 * p.cut / p.need : 0}%"></u></div>`; }
    if (!h) h = `<div class="blempty">${esc(BL.all ? t.blnone : t.blalldone)}</div>`;
    m.innerHTML = bar + (BLALL ? `<div class="blj">${JOBS.map((j) => `<button class="${j.job === job ? "on" : ""}">${esc(j.job)}${j.job === job ? " · " + left : ""}</button>`).join("")}</div>` : "") + `
      <div class="blf">${secSel}<input id="blq" placeholder="${esc(t.blfind)}" value="${esc(BL.q)}"><div class="bltog"><button data-blall="0" class="${BL.all ? "" : "on"}">${esc(t.bltodo)}</button><button data-blall="1" class="${BL.all ? "on" : ""}">${esc(t.mall)}</button></div></div>
      <div class="bll">${h}</div>`;
    const qi = $("#blq"); if (BL.focusQ) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); BL.focusQ = false; }
    if (BL.R) { BL.R.dispose(); BL.R = null; BL.ctr = null; BL.built = null; } return; }
  if (BL.pv) {                                                 // NC preview: the part as the NC file makes it, to turn round and compare with the drawing (simulator paused)
    const nc = P.nc, FN = t.blface, nd = {}; if (nc) for (let i = 0; i < nc.ho.length; i += 4) nd[nc.ho[i + 3]] = (nd[nc.ho[i + 3]] || 0) + 1;
    const a = dwgOf(P.pm) ? P.pm : [...P.asm.keys()].find((k) => dwgOf(k)), bad = P.warn.filter((x) => x !== "nonc");
    let tb = "";
    if (nc && BL.raw) { const R = NCRAW && NCRAW[P.pm];
      tb = `<div class="bl-dat bl-raw"><div class="bl-dh">${R ? esc(R.f) : (NCRAW ? (es ? "No está el archivo" : "File not found") : (es ? "Cargando…" : "Loading…"))}${R ? ` <a data-ncdl="${esc(P.pm)}" href="#">⤓ ${es ? "Descargar" : "Download"}</a>` : ""}</div>${R ? `<pre>${esc(R.t)}</pre>` : ""}</div>`;
      if (!NCRAW) ncRawLoad().then(() => { if (BL && BL.raw) blRender(); }).catch(() => { NCRAW = {}; if (BL && BL.raw) blRender(); }); }
    else if (nc && BL.dat) { const r = []; for (let i = 0; i < nc.ho.length; i += 4) r.push(nc.ho.slice(i, i + 4)); r.sort((x, y) => x[1] - y[1]);
      tb = `<div class="bl-dat"><div class="bl-dh">${esc(nc.prof)} · ${Math.round(nc.d[0])} mm · ${es ? "cant." : "qty"} ${nc.q}${nc.gr ? " · " + esc(nc.gr) : ""}</div>
        <table><tr><th>${es ? "Cara" : "Face"}</th><th>X</th><th>Y</th><th>Ø</th></tr>${r.map(([f, x, y, d]) => `<tr><td>${esc(FN[f] || f)}</td><td>${Math.round(x * 10) / 10}</td><td>${Math.round(y * 10) / 10}</td><td>${d}</td></tr>`).join("") || `<tr><td colspan="4">${esc(t.blnoholes)}</td></tr>`}</table>
        ${nc.mk.length ? `<div class="bl-dh">${nc.mk.length} ${esc(t.blmarks)}</div>` : ""}</div>`; }
    m.innerHTML = bar + `<div class="bld"><div class="blhd bl-pvh"><div class="blmk">${esc(P.pm)}</div>
      <div class="bldt"><b>${esc(P.pf)}</b> · ${esc(P.gr)} · <b>${Math.round(P.len)} mm</b><br><span>${es ? "Archivo NC" : "NC file"}: ${nc ? `${esc(nc.prof)} · ${Math.round(nc.d[0])} mm · ${es ? "cant." : "qty"} ${nc.q}` : "—"}</span></div>
      ${nc ? `<span class="tag"><i style="background:#222"></i>${nc.ho.length ? Object.entries(nd).map(([d, k]) => `${k} × Ø${d}`).join(" · ") : esc(t.blnoholes)}</span>${nc.mk.length ? `<span class="tag"><i style="background:#8A3FD1"></i>${nc.mk.length} ${esc(t.blmarks)}</span>` : ""}` : ""}
      <span class="tag ${bad.length ? "bad" : "good"}">${bad.length ? "⚠ " + bad.map((x) => esc(t["blw_" + x].replace("{nc}", x === "qty" ? nc.q : x === "len" ? nc.d[0] : nc.prof).replace("{m}", x === "qty" ? P.tot : x === "len" ? P.len : P.pf))).join(" · ") : "✓ " + esc(t.blok)}</span><button class="blback bl-x" data-bla="back">✕ ${es ? "Cerrar" : "Close"}</button></div>
      <div class="bldb">${a ? `<button data-dwgm="${esc(a)}">📄 ${esc(tx.plan)}${P.main ? "" : " " + esc(a)}</button>` : `<button disabled>📄 ${esc(tx.plan)}</button>`}${nc ? `<button data-bla="dat" class="${BL.dat ? "on" : ""}">☰ ${es ? "Datos del NC" : "NC data"}</button>` : ""}${nc ? `<button data-bla="raw" class="${BL.raw ? "on" : ""}">🗎 ${es ? "Archivo NC" : "NC file"}</button>` : ""}</div>
      ${nc ? `<div class="bl-pv"><div class="blv" id="blv"></div>${tb}</div>` : `<div class="blempty">${esc(t.blw_nonc)}</div>`}</div>`;
    if (nc) { blScene(P); if (BL.G) { BL.G.userData.saw.visible = false; blPos(BL.G.userData.L, false); requestAnimationFrame(() => BL && BL.ctr && blFrame(true)); } }
    else if (BL.R) { BL.R.dispose(); BL.R = null; BL.ctr = null; BL.built = null; }
    return; }
  const left = P.need - P.cut, n = Math.max(1, Math.min(left || 1, BL.n || 1)), nc = P.nc, nd = {};
  if (nc) for (let i = 0; i < nc.ho.length; i += 4) nd[nc.ho[i + 3]] = (nd[nc.ho[i + 3]] || 0) + 1;
  const where = [...P.asm.entries()].map(([a, k]) => `${esc(a)}${P.main ? "" : " ×" + k}`).join(", ");
  m.innerHTML = bar + `<div class="bld"><div class="blhd"><button class="blback" data-bla="back">${esc(tx.back)}</button><div class="blmk">${esc(P.pm)}</div><div class="bldt"><b>${esc(P.pf)}</b> · ${esc(P.gr)} · <b>${Math.round(P.len)} mm</b> · <span class="jb">${esc(job)}</span><br><span>${esc(P.main ? t.blinto : t.blfitin)} ${where}</span></div>
      ${nc ? `<span class="tag"><i style="background:#D9354A"></i>${nc.ho.length ? Object.entries(nd).map(([d, k]) => `${k} × Ø${d}`).join(" · ") : esc(t.blnoholes)}</span><span class="tag"><i style="background:#8A3FD1"></i>${nc.mk.length} ${esc(t.blmarks)}</span>` : ""}
      <span class="tag ${P.warn.length ? "bad" : "good"}">${P.warn.length ? "⚠ " + P.warn.map((x) => esc(t["blw_" + x].replace("{nc}", x === "qty" ? nc.q : x === "len" ? nc.d[0] : nc ? nc.prof : "").replace("{m}", x === "qty" ? P.tot : x === "len" ? P.len : P.pf))).join(" · ") : "✓ " + esc(t.blok)}</span></div>
    <div class="blcut"><div class="blcn"><b>${P.cut}</b> ${esc(t.blof)} ${P.need}<small>${esc(t.blcutd)}</small></div>
      ${!w ? "" : left ? `${left > 1 ? `<button class="sq" data-bla="m">−</button><b class="bln">${n}</b><button class="sq" data-bla="p">+</button>` : ""}<button class="go big" data-bla="cut">✓ ${esc((n > 1 ? t.blcutn : t.blcut1).replace("{n}", n))}</button>` : `<span class="bldone">✓ ${esc(t.blalld)}</span>`}
      ${w && P.cut ? `<button class="ghost" data-bla="un" title="${esc(t.blun)}">↶</button>` : ""}</div>
    <div class="bldb">${(() => { const a = [...P.asm.keys()].find((k) => dwgOf(k)); return a ? `<button data-dwgm="${esc(a)}">📄 ${esc(tx.plan)}${P.main ? "" : " " + esc(a)}</button>` : `<button disabled title="${esc(tx.soonp)}">📄 ${esc(tx.plan)}</button>`; })()}${nc ? `<button data-bla="sim" class="${BL.sim ? "on" : ""}">🧊 ${esc(tx.d3)}</button>` : ""}</div>
    ${nc && BL.sim ? `<div class="blv" id="blv"><div class="blhud" id="blhud"></div><div class="blvb"><button data-blv="all" class="${BL.follow ? "" : "on"}">⤢ ${esc(t.blwhole)}</button><button data-blv="fol" class="${BL.follow ? "on" : ""}">◎ ${esc(t.blfollow)}</button></div></div>
      <div class="blctl"><button class="go" data-bla="play">${BL.play ? "❚❚" : "▶"} ${esc(t.blsim)}</button><input type="range" id="blsl" min="0" max="1000" value="${Math.round(1000 * (BL.pos || 0) / nc.d[0])}"><b id="blpos">${Math.round(BL.pos || 0)} mm</b></div>` : ""}</div>`;
  if (BL.sim) blScene(P); else if (BL.R) { BL.R.dispose(); BL.R = null; BL.ctr = null; BL.built = null; } }
$("#blm").addEventListener("click", (e) => { if (!BL) return;                   // DEMO: quick "cut one" from the list, back to the list, 3D on/off
  const q = e.target.closest("[data-blq]"), b = e.target.closest('[data-bla="back"],[data-bla="sim"],[data-bla="dat"],[data-bla="raw"]'), dw = e.target.closest("[data-dwgm]");
  if (dw) { e.stopPropagation(); openDwg(dw.dataset.dwgm, "d"); return; }
  const dl = e.target.closest("[data-ncdl]"); if (dl) { e.preventDefault(); e.stopPropagation(); const R = NCRAW && NCRAW[dl.dataset.ncdl]; if (!R) return;
    const u = URL.createObjectURL(new Blob([R.t], {type: "text/plain"})), a = document.createElement("a"); a.href = u; a.download = R.f; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); return; }
  if (q) { e.stopPropagation(); const P = blParts().find((p) => p.pm === q.dataset.blq); if (P && canWrite) blCut(P, 1); blRender(); return; }
  if (b) { e.stopPropagation(); if (b.dataset.bla === "back") { if (BLMODE) { closeBeam(); render(); return; } BL.sel = null; BL.sim = false; BL.play = false; } else if (b.dataset.bla === "dat") { BL.dat = !BL.dat; BL.raw = false; } else if (b.dataset.bla === "raw") { BL.raw = !BL.raw; BL.dat = false; } else BL.sim = !BL.sim; blRender(); } }, true);
