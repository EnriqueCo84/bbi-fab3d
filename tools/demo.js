// ---------- DEMO: home screen of tiles - what each person sees and can do ----------
const DROLES = {sup: {tiles: ["3d", "bl", "pl", "ws", "wh", "gp", "po"], write: true}, bl: {tiles: ["bl"], write: true}, view: {tiles: ["3d"], write: false}};
let DROLE = (() => { try { return localStorage.getItem("bbi-demo-role") || "sup"; } catch (e) { return "sup"; } })();
const DT = {en: {app: "BBI Fabrication", as: "See as", r: {sup: "Supervisor", bl: "Beamline operator", view: "View only"}, soon: "Coming soon",
    t: {"3d": ["3D tracking", "The whole shed, step by step"], bl: ["Beamline", "Sections to cut"], pl: ["Plasma", "Plates and C-sections"], ws: ["Workshop", "Welding"], wh: ["Warehouse", "Receive and store"], gp: ["Galv / Paint", "Orders and returns"], po: ["Purchasing", "Steel to order"]}, tocut: "to cut", onsite: "on site"},
  es: {app: "BBI Fabricación", as: "Ver como", r: {sup: "Supervisor", bl: "Operario beamline", view: "Solo ver"}, soon: "Próximamente",
    t: {"3d": ["Seguimiento 3D", "Todo el galpón, paso a paso"], bl: ["Beamline", "Perfiles a cortar"], pl: ["Plasma", "Chapas y C"], ws: ["Workshop", "Soldadura"], wh: ["Warehouse", "Recibir y guardar"], gp: ["Galv / Pintura", "Órdenes y vuelta"], po: ["Compras", "Acero a pedir"]}, tocut: "por cortar", onsite: "en obra"}};
const DICON = {"3d": '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>', bl: '<rect x="2" y="9" width="20" height="6" rx="1"/><path d="M8 5v14M16 9v6"/>',
  pl: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M14 14l5 5"/>', ws: '<path d="M4 20l7-7M14 4l6 6-4 4-6-6z"/>', wh: '<path d="M3 21V9l9-6 9 6v12"/><path d="M7 21v-8h10v8"/>',
  gp: '<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/>', po: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l3 12h11l2-8H6"/>'};
function homeOpen() {
  if (BL) closeBeam(); const d = DT[L] || DT.en, R = DROLES[DROLE] || DROLES.sup; canWrite = R.write;
  const tocut = M ? blParts().reduce((a, p) => a + Math.max(0, p.need - p.cut), 0) : 0, site = M ? LN.reduce((a, l) => a + Math.min(l.q, cntOf(l)[7] || 0), 0) : 0;
  const tiles = ["3d", "bl", "pl", "ws", "wh", "gp", "po"].filter((k) => R.tiles.includes(k)).map((k) => { const soon = !["3d", "bl"].includes(k);
    return `<button class="hmt${soon ? " soon" : ""}" data-ht="${k}"${soon ? " disabled" : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${DICON[k]}</svg><b>${esc(d.t[k][0])}</b><span>${esc(d.t[k][1])}</span>${soon ? `<em>${esc(d.soon)}</em>` : k === "bl" ? `<em>${tocut} ${esc(d.tocut)}</em>` : `<em>${site} ${esc(d.onsite)}</em>`}</button>`; }).join("");
  const h = $("#hm"); h.hidden = false;
  h.innerHTML = `<div class="dmb">DEMO</div><div class="hmh"><img src="logo.png" alt="Blackbird Industries"><b>${esc(d.app)}</b><div class="who">${esc(me())}<br>${esc(d.as)} <select id="hmr">${Object.keys(DROLES).map((r) => `<option value="${r}"${r === DROLE ? " selected" : ""}>${esc(d.r[r])}</option>`).join("")}</select></div></div><div class="hmg">${tiles}</div>`; }
$("#hm").addEventListener("click", (e) => { const b = e.target.closest("[data-ht]"); if (!b || b.disabled) return; $("#hm").hidden = true; if (b.dataset.ht === "bl") openBeam(); else render(); });
$("#hm").addEventListener("change", (e) => { if (e.target.id !== "hmr") return; DROLE = e.target.value; try { localStorage.setItem("bbi-demo-role", DROLE); } catch (x) {} homeOpen(); });
$("#hmb").onclick = () => homeOpen();
