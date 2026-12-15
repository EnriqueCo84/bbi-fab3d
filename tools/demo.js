// ---------- DEMO: jobs first. A front page of jobs; inside a job, one tab per sector. What each person sees depends on who they are ----------
const TABS = ["ov", "po", "pl", "bl", "ws", "gp", "wh"];
const DROLES = {sup: {tabs: TABS, write: true}, bl: {tabs: ["bl"], write: true}, view: {tabs: ["ov", "ws"], write: false}};
let DROLE = (() => { try { return localStorage.getItem("bbi-demo-role") || "sup"; } catch (e) { return "sup"; } })();
const DT = {en: {app: "BBI Fabrication", as: "See as", r: {sup: "Supervisor", bl: "Beamline operator", view: "View only"}, soon: "Coming soon", jobs: "Jobs", open: "Open", back: "Jobs",
    t: {ov: "Overview", po: "Purchasing", bl: "Beamline", pl: "Plasma", ws: "Workshop", gp: "Galv / Paint", wh: "Warehouse"}, inf: "In fabrication", cols: ["No.", "Job", "Progress", "To cut", "On site", "Status"], c: {po: "Not ordered", bl: "To cut (beamline)", ws: "Fabricated", gp: "At galv / paint", site: "On site"}, tocut: "to cut", onsite: "on site", byst: "By sector, all jobs", nomodel: "No model loaded yet", soonp: "This sector is coming next. Same pattern as the beamline: its own list of what to do, one button to mark it done."},
  es: {app: "BBI Fabricación", as: "Ver como", r: {sup: "Supervisor", bl: "Operario beamline", view: "Solo ver"}, soon: "Próximamente", jobs: "Trabajos", open: "Entrar", back: "Trabajos",
    t: {ov: "Resumen", po: "Compras", bl: "Beamline", pl: "Plasma", ws: "Workshop", gp: "Galv / Pintura", wh: "Warehouse"}, inf: "En fabricación", cols: ["N.º", "Trabajo", "Avance", "Por cortar", "En obra", "Estado"], c: {po: "Sin pedir", bl: "Por cortar (beamline)", ws: "Fabricadas", gp: "En galv / pintura", site: "En obra"}, tocut: "por cortar", onsite: "en obra", byst: "Por sector, todos los trabajos", nomodel: "Todavía sin modelo", soonp: "Este sector viene después. Mismo molde que el beamline: su lista de lo que hay que hacer y un botón para marcarlo hecho."}};
const LIVE = ["ov", "bl", "ws"], PREV = {}; let NAV = {view: "portal", tab: null}, PENDJ = null;
const dtx = () => DT[L] || DT.en, drole = () => DROLES[DROLE] || DROLES.sup;
function jobStats() { const tot = LN.reduce((a, l) => a + l.q, 0), site = LN.reduce((a, l) => a + Math.min(l.q, cntOf(l)[7] || 0), 0), tocut = blParts().reduce((a, p) => a + Math.max(0, p.need - p.cut), 0); return {tot, site, tocut}; }
function tabsHtml(act) {                                        // the job header (as in BBI Tools): picture, name, then one tab per sector
  const d = dtx(), tabs = TABS.filter((k) => drole().tabs.includes(k));
  return `<div class="jhd"><button class="jtb" data-jback="1">← ${esc(d.back)}</button>${PREV[JOB.job] ? `<img class="jpi" src="${PREV[JOB.job]}" alt="">` : ""}<div><span class="mut">${esc(d.inf)}</span><h1>${esc(JOB.job)} · ${esc(JOB.title || "")}</h1></div></div>
    <div class="jtabs2">${tabs.map((k) => `<button data-jt="${k}" class="${k === act ? "on" : ""}${LIVE.includes(k) ? "" : " soon"}">${esc(d.t[k])}</button>`).join("")}</div>`; }
function homeOpen() {                                           // the front page: every job as a card
  if (BL) closeBeam(); BLMODE = false; document.body.classList.remove("blmode"); NAV = {view: "portal", tab: null}; $("#jtabs").hidden = true; canWrite = drole().write;
  const d = dtx();
  if (M && !PREV[JOB.job]) { try { PREV[JOB.job] = snap("*", false); } catch (e) {} }
  const rows = JOBS.map((j) => { const here = M && j.job === JOB.job, st = here ? jobStats() : null, pc = st && st.tot ? Math.round(100 * st.site / st.tot) : 0;
    return `<div class="jrow2" data-jo="${esc(j.job)}"><span class="num">${esc(j.job)}</span><span class="code">${PREV[j.job] ? `<img class="jth" src="${PREV[j.job]}" alt="">` : ""}${esc(j.title || "")}</span>
      <span>${st ? `<span class="jcp"><i style="width:${pc}%"></i></span> ${pc}%` : "–"}</span><span>${st ? st.tocut : "–"}</span><span>${st ? st.site + " / " + st.tot : "–"}</span><span class="pill2">${esc(d.inf)}</span></div>`; }).join("");
  const h = $("#hm"); h.hidden = false;
  h.innerHTML = `<div class="dmb">DEMO</div><div class="hmh"><img src="logo.png" alt="Blackbird Industries"><b>${esc(d.app)}</b><div class="who">${esc(me())}<br>${esc(d.as)} <select id="hmr">${Object.keys(DROLES).map((r) => `<option value="${r}"${r === DROLE ? " selected" : ""}>${esc(d.r[r])}</option>`).join("")}</select></div></div>
    <div class="hmw"><div class="hms"><h1>${esc(d.jobs)}</h1>${drole().tabs.includes("bl") ? `<button class="jtb" data-byst="bl">${esc(d.byst)} →</button>` : ""}</div>
    <div class="jtbl"><div class="jrow2 jth2">${d.cols.map((c) => `<span>${esc(c)}</span>`).join("")}</div><div class="jgh">▾ ${esc(d.inf)} <small>(${JOBS.length})</small></div><div class="jgb">${rows}</div></div></div>`; }
function ovHtml() {                                             // the job's overview: one card per sector, tap to go there
  const d = dtx(), c = (i) => LN.reduce((a, l) => a + Math.min(l.q, cntOf(l)[i] || 0), 0), tot = LN.reduce((a, l) => a + l.q, 0), s = jobStats();
  const cards = [["po", d.c.po, tot - c(1)], ["bl", d.c.bl, s.tocut], ["ws", d.c.ws, c(5) + " / " + tot], ["gp", d.c.gp, c(6) - c(7)], ["ws", d.c.site, c(7) + " / " + tot]];
  return `<div class="ovg">${cards.map(([k, t, v]) => `<button class="ovc${drole().tabs.includes(k) && LIVE.includes(k) ? "" : " off"}" data-jt="${k}"><span>${esc(t)}</span><b>${v}</b></button>`).join("")}</div>`; }
function jobOpen(tab) {                                         // inside a job: the tab picked (or the first one this person may use)
  const tabs = drole().tabs; tab = tabs.includes(tab) ? tab : tabs[0]; NAV = {view: "job", tab};
  if (BL) closeBeam(); BLMODE = tab === "bl"; document.body.classList.toggle("blmode", BLMODE);
  if (tab === "ws" || tab === "bl") { $("#hm").hidden = true; const s = $("#jtabs"); s.innerHTML = tabsHtml(tab); s.hidden = false; render(); return; }
  $("#jtabs").hidden = true;
  const h = $("#hm"); h.hidden = false; h.innerHTML = `<div class="dmb">DEMO</div>${tabsHtml(tab)}` + (tab === "ov" ? ovHtml() : `<div class="jsoon"><b>${esc(dtx().t[tab])}</b><p>${esc(dtx().soonp)}</p></div>`); }
let BLALL = false;                                             // the beamline opened "by sector": every job together
document.addEventListener("click", (e) => { const b = e.target.closest("[data-jt],[data-jback],[data-jo],[data-byst]"); if (!b) return; e.stopPropagation();
  if (b.dataset.jback) { homeOpen(); return; }
  if (b.dataset.jt) { jobOpen(b.dataset.jt); return; }
  if (b.dataset.byst) { jobOpen("bl"); return; }
  if (b.dataset.jo) { if (M && b.dataset.jo === JOB.job) jobOpen(); else { PENDJ = b.dataset.jo; location.hash = "j" + b.dataset.jo; } } }, true);
$("#hm").addEventListener("change", (e) => { if (e.target.id !== "hmr") return; DROLE = e.target.value; try { localStorage.setItem("bbi-demo-role", DROLE); } catch (x) {} homeOpen(); });
$("#hmb").onclick = () => homeOpen();
function demoReady() { if (PENDJ && JOB && PENDJ === JOB.job) { PENDJ = null; jobOpen(); } else homeOpen(); }
