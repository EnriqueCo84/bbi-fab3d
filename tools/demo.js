// ---------- DEMO: jobs first. A front page of jobs; inside a job, one tab per sector. What each person sees depends on who they are ----------
const DROLES = {sup: {tabs: ["res", "po", "bl", "pl", "ws", "gp", "wh"], write: true}, bl: {tabs: ["bl"], write: true}, view: {tabs: ["res"], write: false}};
let DROLE = (() => { try { return localStorage.getItem("bbi-demo-role") || "sup"; } catch (e) { return "sup"; } })();
const DT = {en: {app: "BBI Fabrication", as: "See as", r: {sup: "Supervisor", bl: "Beamline operator", view: "View only"}, soon: "Coming soon", jobs: "Jobs", open: "Open", back: "Jobs",
    t: {res: "Overview 3D", po: "Purchasing", bl: "Beamline", pl: "Plasma", ws: "Workshop", gp: "Galv / Paint", wh: "Warehouse"}, tocut: "to cut", onsite: "on site", byst: "By sector, all jobs", nomodel: "No model loaded yet", soonp: "This sector is coming next. Same pattern as the beamline: its own list of what to do, one button to mark it done."},
  es: {app: "BBI Fabricación", as: "Ver como", r: {sup: "Supervisor", bl: "Operario beamline", view: "Solo ver"}, soon: "Próximamente", jobs: "Trabajos", open: "Entrar", back: "Trabajos",
    t: {res: "Resumen 3D", po: "Compras", bl: "Beamline", pl: "Plasma", ws: "Workshop", gp: "Galv / Pintura", wh: "Warehouse"}, tocut: "por cortar", onsite: "en obra", byst: "Por sector, todos los trabajos", nomodel: "Todavía sin modelo", soonp: "Este sector viene después. Mismo molde que el beamline: su lista de lo que hay que hacer y un botón para marcarlo hecho."}};
const LIVE = ["res", "bl"], PREV = {}; let NAV = {view: "portal", tab: null}, PENDJ = null;
const dtx = () => DT[L] || DT.en, drole = () => DROLES[DROLE] || DROLES.sup;
function jobStats() { const tot = LN.reduce((a, l) => a + l.q, 0), site = LN.reduce((a, l) => a + Math.min(l.q, cntOf(l)[7] || 0), 0), tocut = blParts().reduce((a, p) => a + Math.max(0, p.need - p.cut), 0); return {tot, site, tocut}; }
function tabsHtml(act) {                                        // the strip on top of every screen inside a job
  const d = dtx(), tabs = ["res", "po", "bl", "pl", "ws", "gp", "wh"].filter((k) => drole().tabs.includes(k));
  return `<div class="jt"><button class="jtb" data-jback="1">← ${esc(d.back)}</button><b>${esc(JOB.job)} · ${esc(JOB.title || "")}</b><div class="jtt">${tabs.map((k) => `<button data-jt="${k}" class="${k === act ? "on" : ""}${LIVE.includes(k) ? "" : " soon"}">${esc(d.t[k])}</button>`).join("")}</div></div>`; }
function homeOpen() {                                           // the front page: every job as a card
  if (BL) closeBeam(); NAV = {view: "portal", tab: null}; $("#jtabs").hidden = true; canWrite = drole().write;
  const d = dtx();
  if (M && !PREV[JOB.job]) { try { PREV[JOB.job] = snap("*", false); } catch (e) {} }
  const cards = JOBS.map((j) => { const here = M && j.job === JOB.job, s = here ? jobStats() : null, pc = s && s.tot ? Math.round(100 * s.site / s.tot) : 0;
    return `<button class="jc" data-jo="${esc(j.job)}"><div class="jci">${PREV[j.job] ? `<img src="${PREV[j.job]}" alt="">` : `<span>${esc(here ? "" : d.open)}</span>`}</div>
      <div class="jcb"><b>${esc(j.job)}</b><span>${esc(j.title || "")}</span>${s ? `<div class="jcp"><i style="width:${pc}%"></i></div><small>${pc}% ${esc(d.onsite)} · ${s.tocut} ${esc(d.tocut)} (beamline)</small>` : ""}</div></button>`; }).join("");
  const h = $("#hm"); h.hidden = false;
  h.innerHTML = `<div class="dmb">DEMO</div><div class="hmh"><img src="logo.png" alt="Blackbird Industries"><b>${esc(d.app)}</b><div class="who">${esc(me())}<br>${esc(d.as)} <select id="hmr">${Object.keys(DROLES).map((r) => `<option value="${r}"${r === DROLE ? " selected" : ""}>${esc(d.r[r])}</option>`).join("")}</select></div></div>
    <div class="hmw"><div class="hms"><h2>${esc(d.jobs)}</h2>${drole().tabs.includes("bl") ? `<button class="jtb" data-byst="bl">${esc(d.byst)} →</button>` : ""}</div><div class="jcg">${cards}</div></div>`; }
function jobOpen(tab) {                                         // inside a job: the tab picked (or the first one this person may use)
  const tabs = drole().tabs; tab = tabs.includes(tab) ? tab : tabs[0]; NAV = {view: "job", tab};
  if (tab !== "bl" && BL) closeBeam();
  if (tab === "res") { $("#hm").hidden = true; const s = $("#jtabs"); s.innerHTML = tabsHtml("res"); s.hidden = false; render(); return; }
  $("#jtabs").hidden = true;
  if (tab === "bl") { $("#hm").hidden = true; BLALL = false; openBeam(); return; }
  const h = $("#hm"); h.hidden = false; h.innerHTML = `<div class="dmb">DEMO</div>${tabsHtml(tab)}<div class="jsoon"><b>${esc(dtx().t[tab])}</b><p>${esc(dtx().soonp)}</p></div>`; }
let BLALL = false;                                             // the beamline opened "by sector": every job together
document.addEventListener("click", (e) => { const b = e.target.closest("[data-jt],[data-jback],[data-jo],[data-byst]"); if (!b) return; e.stopPropagation();
  if (b.dataset.jback) { homeOpen(); return; }
  if (b.dataset.jt) { jobOpen(b.dataset.jt); return; }
  if (b.dataset.byst) { $("#hm").hidden = true; BLALL = true; openBeam(); return; }
  if (b.dataset.jo) { if (M && b.dataset.jo === JOB.job) jobOpen(); else { PENDJ = b.dataset.jo; location.hash = "j" + b.dataset.jo; } } }, true);
$("#hm").addEventListener("change", (e) => { if (e.target.id !== "hmr") return; DROLE = e.target.value; try { localStorage.setItem("bbi-demo-role", DROLE); } catch (x) {} homeOpen(); });
$("#hmb").onclick = () => homeOpen();
function demoReady() { if (PENDJ && JOB && PENDJ === JOB.job) { PENDJ = null; jobOpen(); } else homeOpen(); }
