// ---------- DEMO: jobs first. A front page of jobs; inside a job, one tab per sector. What each person sees depends on who they are ----------
const TABS = ["ov", "po", "pl", "bl", "ws", "gp", "wh"];
const DROLES = {sup: {tabs: TABS, write: true}, bl: {tabs: ["bl"], write: true}, view: {tabs: ["ov", "ws"], write: false}};
let DROLE = (() => { try { return localStorage.getItem("bbi-demo-role") || "sup"; } catch (e) { return "sup"; } })();
const DT = {en: {app: "BBI Fabrication", as: "See as", r: {sup: "Supervisor", bl: "Beamline operator", view: "View only"}, soon: "Coming soon", jobs: "Jobs", open: "Open", back: "Jobs",
    t: {ov: "Overview", po: "Purchasing", bl: "Beamline", pl: "Plasma", ws: "Workshop", gp: "Galv / Paint", wh: "Warehouse"}, inf: "In fabrication", cols: ["No.", "Job", "Progress", "To cut", "On site", "Status"], c: {po: "Not ordered", bl: "To cut (beamline)", ws: "Fabricated", gp: "At galv / paint", site: "On site"}, tocut: "to cut", onsite: "on site", byst: "By sector, all jobs", nomodel: "No model loaded yet", soonp: "This sector is coming next. Same pattern as the beamline: its own list of what to do, one button to mark it done."},
  es: {app: "BBI Fabricación", as: "Ver como", r: {sup: "Supervisor", bl: "Operario beamline", view: "Solo ver"}, soon: "Próximamente", jobs: "Trabajos", open: "Entrar", back: "Trabajos",
    t: {ov: "Resumen", po: "Compras", bl: "Beamline", pl: "Plasma", ws: "Workshop", gp: "Galv / Pintura", wh: "Warehouse"}, inf: "En fabricación", cols: ["N.º", "Trabajo", "Avance", "Por cortar", "En obra", "Estado"], c: {po: "Sin pedir", bl: "Por cortar (beamline)", ws: "Fabricadas", gp: "En galv / pintura", site: "En obra"}, tocut: "por cortar", onsite: "en obra", byst: "Por sector, todos los trabajos", nomodel: "Todavía sin modelo", soonp: "Este sector viene después. Mismo molde que el beamline: su lista de lo que hay que hacer y un botón para marcarlo hecho."}};
let OPENJ = (() => { try { return JSON.parse(localStorage.getItem("bbi-demo-tabs") || "[]"); } catch (e) { return []; } })(), JSUB = {};   // jobs open as tabs (as in BBI Tools), and the sector tab last used in each
const saveTabs = () => { try { localStorage.setItem("bbi-demo-tabs", JSON.stringify(OPENJ)); } catch (e) {} };
function dtbHtml(cur) { const d = dtx(), ti = (c) => (JOBS.find((j) => j.job === c) || {}).title || "";
  return `<nav class="dtb"><button data-dt="home" class="${cur === "home" ? "on" : ""}">⌂ ${esc(d.jobs)}</button>${drole().tabs.includes("bl") ? `<button data-dt="blq" class="${cur === "blq" ? "on" : ""}">▤ ${L === "es" ? "Beamline · cola" : "Beamline · queue"}</button>` : ""}${OPENJ.map((c) => `<button data-dt="${esc(c)}" class="${cur === c ? "on" : ""}">${esc(c)} · ${esc(ti(c))}<span data-dx="${esc(c)}" title="Close">×</span></button>`).join("")}</nav>`; }
const LIVE = ["ov", "bl", "ws"], PREV = {}; let NAV = {view: "portal", tab: null}, PENDJ = null;
const dtx = () => DT[L] || DT.en, drole = () => DROLES[DROLE] || DROLES.sup;
function jobStats() { const tot = LN.reduce((a, l) => a + l.q, 0), site = LN.reduce((a, l) => a + Math.min(l.q, cntOf(l)[7] || 0), 0), tocut = blParts().reduce((a, p) => a + Math.max(0, p.need - p.cut), 0); return {tot, site, tocut}; }
function tabsHtml(act) {                                        // the job header (as in BBI Tools): picture, name, then one tab per sector
  const d = dtx(), tabs = TABS.filter((k) => drole().tabs.includes(k));
  return dtbHtml(JOB.job) + `<div class="jhd">${PREV[JOB.job] ? `<img class="jpi" src="${PREV[JOB.job]}" alt="">` : ""}<div><span class="mut">${esc(d.inf)}</span><h1>${esc(JOB.job)} · ${esc(JOB.title || "")}</h1></div></div>
    <div class="jtabs2">${tabs.map((k) => `<button data-jt="${k}" class="${k === act ? "on" : ""}${LIVE.includes(k) ? "" : " soon"}">${esc(d.t[k])}</button>`).join("")}</div>`; }
function homeOpen() {                                           // the front page: every job as a card
  if (DROLE === "bl") { blqOpen(); return; }                    // the beamline operator's front page is his queue
  if (BL) closeBeam(); BLMODE = false; document.body.classList.remove("blmode"); NAV = {view: "portal", tab: null}; $("#jtabs").hidden = true; canWrite = drole().write;
  const d = dtx();
  if (M && !PREV[JOB.job]) { try { PREV[JOB.job] = snap("*", false); } catch (e) {} }
  const rows = JOBS.map((j) => { const here = M && j.job === JOB.job, st = here ? jobStats() : null, pc = st && st.tot ? Math.round(100 * st.site / st.tot) : 0;
    return `<div class="jrow2" data-jo="${esc(j.job)}"><span class="num">${esc(j.job)}</span><span class="code">${PREV[j.job] ? `<img class="jth" src="${PREV[j.job]}" alt="">` : ""}${esc(j.title || "")}</span>
      <span>${st ? `<span class="jcp"><i style="width:${pc}%"></i></span> ${pc}%` : "–"}</span><span>${st ? st.tocut : "–"}</span><span>${st ? st.site + " / " + st.tot : "–"}</span><span class="pill2">${esc(d.inf)}</span></div>`; }).join("");
  const h = $("#hm"); h.hidden = false;
  h.innerHTML = `<div class="dmb">DEMO</div>${dtbHtml("home")}<div class="hmh"><img src="logo.png" alt="Blackbird Industries"><b>${esc(d.app)}</b><div class="who">${esc(me())}<br>${esc(d.as)} <select id="hmr">${Object.keys(DROLES).map((r) => `<option value="${r}"${r === DROLE ? " selected" : ""}>${esc(d.r[r])}</option>`).join("")}</select></div></div>
    <div class="hmw"><div class="hms"><h1>${esc(d.jobs)}</h1>${drole().tabs.includes("bl") ? `<button class="jtb" data-dt="blq">▤ ${L === "es" ? "Cola de la beamline" : "Beamline queue"} →</button>` : ""}</div>
    <div class="jtbl"><div class="jrow2 jth2">${d.cols.map((c) => `<span>${esc(c)}</span>`).join("")}</div><div class="jgh">▾ ${esc(d.inf)} <small>(${JOBS.length})</small></div><div class="jgb">${rows}</div></div></div>`; }
function ovHtml() {                                             // the job's overview: one card per sector, tap to go there
  const d = dtx(), c = (i) => LN.reduce((a, l) => a + Math.min(l.q, cntOf(l)[i] || 0), 0), tot = LN.reduce((a, l) => a + l.q, 0), s = jobStats();
  const cards = [["po", d.c.po, tot - c(1)], ["bl", d.c.bl, s.tocut], ["ws", d.c.ws, c(5) + " / " + tot], ["gp", d.c.gp, c(6) - c(7)], ["ws", d.c.site, c(7) + " / " + tot]];
  return `<div class="ovg">${cards.map(([k, t, v]) => `<button class="ovc${drole().tabs.includes(k) && LIVE.includes(k) ? "" : " off"}" data-jt="${k}"><span>${esc(t)}</span><b>${v}</b></button>`).join("")}</div>`; }
function jobOpen(tab) {                                         // inside a job: the tab picked (or the first one this person may use)
  const tabs = drole().tabs; tab = tabs.includes(tab) ? tab : tabs.includes(JSUB[JOB.job]) ? JSUB[JOB.job] : tabs[0]; NAV = {view: "job", tab}; JSUB[JOB.job] = tab;
  if (!OPENJ.includes(JOB.job)) { OPENJ.push(JOB.job); saveTabs(); }
  if (BL) closeBeam(); BLMODE = tab === "bl"; document.body.classList.toggle("blmode", BLMODE);
  if (tab === "ws" || tab === "bl") { $("#hm").hidden = true; const s = $("#jtabs"); s.innerHTML = tabsHtml(tab); s.hidden = false; render(); return; }
  $("#jtabs").hidden = true;
  const h = $("#hm"); h.hidden = false; h.innerHTML = `<div class="dmb">DEMO</div>${tabsHtml(tab)}` + (tab === "ov" ? ovHtml() : `<div class="jsoon"><b>${esc(dtx().t[tab])}</b><p>${esc(dtx().soonp)}</p></div>`); }
let BLALL = false;                                             // the beamline opened "by sector": every job together
document.addEventListener("click", (e) => { const b = e.target.closest("[data-dx],[data-dt],[data-jt],[data-jback],[data-jo],[data-byst]"); if (!b) return; e.stopPropagation();
  if (b.dataset.dx) { OPENJ = OPENJ.filter((c) => c !== b.dataset.dx); saveTabs(); if (NAV.view === "job" && JOB && JOB.job === b.dataset.dx) homeOpen(); else { const n = document.querySelector(".dtb [data-dt='" + CSS.escape(b.dataset.dx) + "']"); if (n) n.remove(); } return; }
  if (b.dataset.dt) { if (b.dataset.dt === "blq") blqOpen(); else if (b.dataset.dt === "home") homeOpen(); else if (M && JOB.job === b.dataset.dt) jobOpen(); else { PENDJ = b.dataset.dt; location.hash = "j" + b.dataset.dt; } return; }
  if (b.dataset.jback) { homeOpen(); return; }
  if (b.dataset.jt) { jobOpen(b.dataset.jt); return; }
  if (b.dataset.byst) { jobOpen("bl"); return; }
  if (b.dataset.jo) { if (M && b.dataset.jo === JOB.job) jobOpen(); else { PENDJ = b.dataset.jo; location.hash = "j" + b.dataset.jo; } } }, true);
$("#hm").addEventListener("change", (e) => { if (e.target.id !== "hmr") return; DROLE = e.target.value; try { localStorage.setItem("bbi-demo-role", DROLE); } catch (x) {} homeOpen(); });
$("#hmb").onclick = () => homeOpen();
const PORTAL = false;                                          // the jobs page, sector tabs and beamline queue: kept, switched off for now (one job, as before)
if (!PORTAL) document.body.classList.add("noportal");
document.addEventListener("click", (e) => { if (PORTAL) return; const t = e.target.closest("#tabs button"); if (!t) return;   // Beamline: one more tab beside Assemblies / Plates / Steel
  if (t.dataset.blt) { e.stopPropagation(); if (BLMODE) return; if (BL) closeBeam(); BLMODE = true; document.body.classList.add("blmode"); sel = null; render(); blTabs(); return; }
  if (BLMODE) { BLMODE = false; document.body.classList.remove("blmode"); blSelClear(); if (t.dataset.m === MODE) { e.stopPropagation(); render(); } setTimeout(blTabs, 0); } }, true);
function blTabs() { document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", BLMODE ? !!b.dataset.blt : b.dataset.m === MODE)); }
function demoReady() { if (!PORTAL) { NAV = {view: "job", tab: "ws"}; canWrite = drole().write; $("#hm").hidden = true; $("#jtabs").hidden = true; return; }
 if (PENDJ && JOB && PENDJ === JOB.job) { PENDJ = null; jobOpen(); } else if (DROLE === "bl") blqOpen(); else homeOpen(); }

// ---------- DEMO: the beamline's own screen - a queue of jobs to cut, in the order the supervisor sets ----------
const BLQC = (() => { try { return JSON.parse(localStorage.getItem("bbi-demo-blcnt") || "{}"); } catch (e) { return {}; } })();   // last pieces to cut / cut seen per job
function blqSeen() { if (!M || !JOB) return; const ps = blParts(), left = ps.reduce((a, p) => a + Math.max(0, p.need - p.cut), 0), cut = ps.reduce((a, p) => a + Math.min(p.need, p.cut), 0);
  BLQC[JOB.job] = {left, cut}; try { localStorage.setItem("bbi-demo-blcnt", JSON.stringify(BLQC)); } catch (e) {} }
const blq = () => (Array.isArray(st["@blq"]) ? st["@blq"] : []);
function blqSave(list, msg) { put([["@blq", list]], msg); blqOpen(); }
function blqOpen(add) {
  if (BL) closeBeam(); BLMODE = false; document.body.classList.remove("blmode"); NAV = {view: "blq", tab: null}; $("#jtabs").hidden = true; canWrite = drole().write; blqSeen();
  const es = L === "es", sup = DROLE === "sup", q = blq();
  const tx = es ? {h: "Beamline · cola de corte", sub: "En el orden en que se cortan. Tocá un trabajo para entrar.", cols: ["", "Trabajo", "Por cortar", "Material", "Estado", ""], wait: "Esperando material", ok: "Llegó", ready: "Listo para cortar", cutting: "Cortando", done: "Terminado", nom: "Sin modelo cargado", add: "+ Agregar trabajo", none: "No hay trabajos en la cola.", pick: "Elegí un trabajo", other: "Otro (número y nombre)", go: "Agregar", rm: "Sacar de la cola", mat: "Tocá para cambiar"}
    : {h: "Beamline · cutting queue", sub: "In the order they are cut. Tap a job to go in.", cols: ["", "Job", "To cut", "Material", "Status", ""], wait: "Waiting for material", ok: "Arrived", ready: "Ready to cut", cutting: "Cutting", done: "Done", nom: "No model loaded", add: "+ Add job", none: "No jobs in the queue.", pick: "Pick a job", other: "Other (number and name)", go: "Add", rm: "Take out of the queue", mat: "Tap to change"};
  const rows = q.map((it, i) => { const known = JOBS.some((j) => j.job === it.job), c = BLQC[it.job];
    const stt = c && c.left === 0 && c.cut > 0 ? ["done", tx.done] : c && c.cut > 0 ? ["cutting", tx.cutting] : it.mat ? ["ready", tx.ready] : ["wait", tx.wait];
    return `<div class="jrow2 bq-row${i === 0 && stt[0] !== "done" ? " first" : ""}" data-bqo="${esc(it.job)}"><span class="num">${i + 1}</span><span class="code"><b>${esc(it.job)}</b> · ${esc(it.title || "")}${known ? "" : `<small class="bq-nom">${esc(tx.nom)}</small>`}</span>
      <span class="bq-n">${c ? c.left : "–"}</span><span>${sup ? `<button class="bq-mat ${it.mat ? "ok" : "wait"}" data-bqm="${i}" title="${esc(tx.mat)}">${it.mat ? "✓ " + esc(tx.ok) : "… " + esc(tx.wait)}</button>` : `<span class="bq-mat ${it.mat ? "ok" : "wait"}">${it.mat ? "✓ " + esc(tx.ok) : "… " + esc(tx.wait)}</span>`}</span>
      <span class="pill2 bq-${stt[0]}">${esc(stt[1])}</span><span class="bq-act">${sup ? `<button data-bqu="${i}" ${i ? "" : "disabled"} title="↑">↑</button><button data-bqd="${i}" ${i < q.length - 1 ? "" : "disabled"} title="↓">↓</button><button data-bqx="${i}" title="${esc(tx.rm)}">✕</button>` : ""}</span></div>`; }).join("");
  const free = JOBS.filter((j) => !q.some((x) => x.job === j.job));
  const addRow = sup ? (add ? `<div class="bq-add"><select id="bqsel"><option value="">${esc(tx.pick)}</option>${free.map((j) => `<option value="${esc(j.job)}">${esc(j.job)} · ${esc(j.title || "")}</option>`).join("")}<option value="*">${esc(tx.other)}</option></select>
      <input id="bqnum" placeholder="1435" hidden><input id="bqname" placeholder="DAVIS-JOSHUA C-SHED" hidden><button class="jtb" data-bqgo="1">${esc(tx.go)}</button><button class="jtb" data-bqadd="0">✕</button></div>` : `<button class="jtb" data-bqadd="1">${esc(tx.add)}</button>`) : "";
  const h = $("#hm"); h.hidden = false;
  h.innerHTML = `<div class="dmb">DEMO</div>${dtbHtml("blq")}<div class="hmw"><div class="hms"><h1>${esc(tx.h)}</h1>${addRow}</div><p class="mut">${esc(tx.sub)}</p>
    <div class="jtbl"><div class="jrow2 jth2 bq-row">${tx.cols.map((c) => `<span>${esc(c)}</span>`).join("")}</div>${rows || `<div class="blempty">${esc(tx.none)}</div>`}</div></div>`; }
document.addEventListener("click", (e) => { if (NAV.view !== "blq") return;
  const b = e.target.closest("[data-bqo],[data-bqm],[data-bqu],[data-bqd],[data-bqx],[data-bqadd],[data-bqgo]"); if (!b) return;
  const q = blq().map((x) => ({...x})), es = L === "es";
  if (b.dataset.bqadd) { e.stopPropagation(); blqOpen(b.dataset.bqadd === "1"); return; }
  if (b.dataset.bqgo) { e.stopPropagation(); const v = ($("#bqsel") || {}).value; let it = null;
    if (v === "*") { const n = ($("#bqnum").value || "").trim(), t = ($("#bqname").value || "").trim(); if (n) it = {job: n, title: t}; }
    else if (v) { const j = JOBS.find((x) => x.job === v); it = {job: v, title: (j && j.title) || ""}; }
    if (!it || q.some((x) => x.job === it.job)) return; q.push({...it, mat: false}); blqSave(q, `${it.job}: ${es ? "a la cola de la beamline" : "into the beamline queue"}`); return; }
  if (b.dataset.bqm) { e.stopPropagation(); const i = +b.dataset.bqm; q[i].mat = !q[i].mat; blqSave(q, `${q[i].job}: ${q[i].mat ? (es ? "llegó el material" : "material arrived") : (es ? "esperando material" : "waiting for material")}`); return; }
  if (b.dataset.bqu || b.dataset.bqd) { e.stopPropagation(); const i = +(b.dataset.bqu || b.dataset.bqd), j = b.dataset.bqu ? i - 1 : i + 1; if (j < 0 || j >= q.length) return; [q[i], q[j]] = [q[j], q[i]]; blqSave(q, es ? "Orden de la cola" : "Queue order"); return; }
  if (b.dataset.bqx) { e.stopPropagation(); const i = +b.dataset.bqx, it = q[i]; if (!confirmOnce("bqx" + i)) return; q.splice(i, 1); blqSave(q, `${it.job}: ${es ? "fuera de la cola" : "out of the queue"}`); return; }
  if (b.dataset.bqo) { e.stopPropagation(); const j = b.dataset.bqo;
    if (!JOBS.some((x) => x.job === j)) { alertBar(es ? "Este trabajo todavía no tiene modelo ni NC cargados en la app." : "This job has no model or NC loaded in the app yet."); return; }
    if (M && JOB.job === j) jobOpen("bl"); else { JSUB[j] = "bl"; PENDJ = j; location.hash = "j" + j; } } }, true);
$("#hm").addEventListener("change", (e) => { if (e.target.id !== "bqsel") return; const o = e.target.value === "*"; $("#bqnum").hidden = !o; $("#bqname").hidden = !o; });
let BQSURE = null; function confirmOnce(k) { if (BQSURE === k) { BQSURE = null; return true; } BQSURE = k; const b = document.querySelector(`[data-bqx="${k.slice(3)}"]`); if (b) { b.textContent = L === "es" ? "¿Sacar?" : "Remove?"; b.classList.add("sure"); } setTimeout(() => { if (BQSURE === k) { BQSURE = null; if (NAV.view === "blq") blqOpen(); } }, 4000); return false; }
function alertBar(m) { let d = $("#bqmsg"); if (!d) { d = document.createElement("div"); d.id = "bqmsg"; document.body.appendChild(d); } d.textContent = m; d.hidden = false; clearTimeout(d._t); d._t = setTimeout(() => (d.hidden = true), 3500); }
