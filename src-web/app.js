import {
  DRIVETRAINS, TIRE_SETS, DRIVING_STYLES, MAINTENANCE_CATEGORIES, TRIP_PURPOSES,
  ALERT_SEVERITY, ACCENT_THEMES, VEHICLE_TEMPLATES, FUEL_GRADES_BY_DRIVETRAIN, CHECKLIST_TEMPLATES,
  uid, isoDate, formatDe, formatEur, formatDateDe, drivetrainInfo,
  computeSegments, computeVehicleStats, evaluateRadar,
  simulateTrip, compareEvVsIce, simulateEcoSavings, simulateCommute,
  parseReceiptText, buildFuelCsv, buildPlainTextSummary,
  exportPlainJson, importPlainJson, encryptBackup, decryptBackup, isEncryptedBackup, hashPin,
} from "./domain.js";
import { loadState, saveState, createDemoData, resetState } from "./store.js";

const Cap = window.Capacitor?.Plugins || {};
const TankNative = Cap.TankNative;

let state = loadState();
let tab = "cockpit";
let maintSubTab = "radar"; // radar | log | trips | checklists
let simTab = "trip"; // trip | ev | eco | commute
let fuelQuery = "";
let locked = Boolean(state.settings.pinHash);
let nativeFeatures = { documents: false, biometry: "" };

function persist() {
  saveState(state);
}

function toast(msg) {
  const root = document.getElementById("toast-root");
  root.innerHTML = `<div class="toast">${esc(msg)}</div>`;
  clearTimeout(window.__tpToast);
  window.__tpToast = setTimeout(() => { root.innerHTML = ""; }, 2600);
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function applyTheme() {
  const t = ACCENT_THEMES.find((a) => a.id === state.settings.accentTheme) || ACCENT_THEMES[0];
  document.documentElement.style.setProperty("--accent", t.primary);
  document.documentElement.style.setProperty("--accent-2", t.secondary);
}

function activeVehicle() {
  if (!state.vehicles.length) return null;
  const found = state.vehicles.find((v) => v.id === state.settings.activeVehicleId);
  if (found) return found;
  state.settings.activeVehicleId = state.vehicles[0].id;
  persist();
  return state.vehicles[0];
}

function vehicleFuel(vId) {
  return state.fuelEntries.filter((e) => e.vehicleId === vId);
}
function vehicleMaint(vId) {
  return state.maintenance.filter((m) => m.vehicleId === vId);
}
function vehicleTrips(vId) {
  return state.trips.filter((t) => t.vehicleId === vId);
}
function vehicleChecks(vId) {
  return state.checklistItems.filter((c) => c.vehicleId === vId);
}

function openModal(html, bindFn) {
  const root = document.getElementById("modal-root");
  root.innerHTML = `<div class="modal-backdrop" id="modal-bg"><div class="modal-sheet">${html}</div></div>`;
  document.getElementById("modal-bg").addEventListener("click", (e) => {
    if (e.target.id === "modal-bg") closeModal();
  });
  if (bindFn) bindFn(root);
}

function closeModal() {
  document.getElementById("modal-root").innerHTML = "";
}

async function shareTextFile(filename, content, title) {
  try {
    if (Cap.Filesystem && Cap.Share) {
      const b64 = btoa(unescape(encodeURIComponent(content)));
      const res = await Cap.Filesystem.writeFile({ path: filename, data: b64, directory: "CACHE" });
      await Cap.Share.share({ title, url: res.uri });
      return;
    }
  } catch {}
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  toast(`${filename} erstellt`);
}

async function scheduleLocalReminders() {
  if (!Cap.LocalNotifications || !state.settings.remindersEnabled) return;
  try {
    const perm = await Cap.LocalNotifications.requestPermissions();
    if (perm.display !== "granted") return;
    const notifications = [];
    let nid = 100;
    for (const v of state.vehicles) {
      const alerts = evaluateRadar(v, vehicleMaint(v.id), v.currentOdometerKm);
      for (const a of alerts) {
        if (a.severity === ALERT_SEVERITY.OVERDUE || a.severity === ALERT_SEVERITY.DUE_SOON) {
          notifications.push({
            id: nid++,
            title: `TankPilot · ${v.name}`,
            body: `${a.title}: ${a.subtitle}`,
            schedule: { at: new Date(Date.now() + 86400000) },
          });
        }
      }
    }
    if (notifications.length) await Cap.LocalNotifications.schedule({ notifications: notifications.slice(0, 12) });
  } catch {}
}

// =========================================================================
// Onboarding & Lock Screen
// =========================================================================

function renderLock() {
  document.getElementById("app").innerHTML = `
    <div class="lock-screen">
      <div style="font-size:48px;margin-bottom:10px">⛽</div>
      <h1 style="margin:0 0 6px">TankPilot gesperrt</h1>
      <p class="topbar-sub" style="margin:0 0 18px">Gib deine PIN ein oder entsperre per Biometrie.</p>
      <div style="width:100%;max-width:260px">
        <div class="field"><input id="pin-in" type="password" inputmode="numeric" placeholder="PIN eingeben" style="text-align:center;font-size:20px;letter-spacing:6px" /></div>
        <button class="btn btn-primary btn-block" id="pin-go">Entsperren</button>
        ${state.settings.biometricsEnabled && nativeFeatures.biometry ? `<button class="btn btn-block" id="bio-go" style="margin-top:10px">Mit ${esc(nativeFeatures.biometry)} entsperren</button>` : ""}
      </div>
    </div>
  `;
  document.getElementById("pin-go").onclick = () => {
    const val = document.getElementById("pin-in").value.trim();
    if (hashPin(val) === state.settings.pinHash) { locked = false; render(); }
    else toast("Falsche PIN");
  };
  const bio = document.getElementById("bio-go");
  if (bio) bio.onclick = async () => {
    try {
      const r = await TankNative.authenticate({ reason: "TankPilot entsperren" });
      if (r?.ok) { locked = false; render(); }
    } catch { toast("Biometrie abgebrochen"); }
  };
}

function renderOnboarding() {
  document.getElementById("app").innerHTML = `
    <div class="onboarding">
      <div class="card hero-card" style="text-align:center;padding:24px 18px">
        <div style="font-size:52px;margin-bottom:8px">⛽⚡</div>
        <h1 style="margin:0 0 8px;font-size:26px">Willkommen bei TankPilot</h1>
        <p style="color:var(--muted);font-size:14px;line-height:1.5;margin:0 0 16px">
          Dein 100 % offline Tankbuch, Verbrauchs- & Kosten-Cockpit für Verbrenner, Hybrid, E-Auto & Motorrad.
        </p>
        <div style="text-align:left;font-size:13px;color:#CBD5E1;display:grid;gap:8px;margin-bottom:18px">
          <div>✔ Präzise Voll-zu-Voll- & Teiltank-Verbrauchsberechnung</div>
          <div>✔ Offline-Belegscanner (OCR) für Tank- & Ladebelege</div>
          <div>✔ Wartungs- & HU/TÜV-Radar, Fahrtenbuch & Checklisten</div>
          <div>✔ 4 Simulatoren (Reise, EV vs. Verbrenner, Eco, Pendler)</div>
          <div>✔ AES-256-GCM Tresor-Backup — keine Cloud, kein Tracking</div>
        </div>
        <button class="btn btn-primary btn-block" id="ob-new">Eigenes Fahrzeug anlegen</button>
        <button class="btn btn-block" id="ob-demo" style="margin-top:10px">Mit Demo-Garage starten (Golf 8 + Model 3)</button>
      </div>
    </div>
  `;
  document.getElementById("ob-demo").onclick = () => {
    state = createDemoData();
    persist();
    render();
    toast("Demo-Garage geladen");
  };
  document.getElementById("ob-new").onclick = () => {
    state.settings.onboardingDone = true;
    persist();
    render();
    openVehicleModal();
  };
}

// =========================================================================
// Main Tabs
// =========================================================================

function renderVehicleStrip(v) {
  return `
    <div class="chip-row">
      ${state.vehicles.map((item) => `
        <button class="chip ${v && item.id === v.id ? "active" : ""}" data-vid="${esc(item.id)}">
          ${drivetrainInfo(item.drivetrain).isElectric ? "⚡" : "⛽"} ${esc(item.name)}
        </button>
      `).join("")}
      <button class="chip" id="add-veh-chip">+ Fahrzeug</button>
    </div>
  `;
}

function renderCockpit(v) {
  if (!v) {
    return `<div class="card hero-card" style="text-align:center">
      <h3>Noch kein Fahrzeug angelegt</h3>
      <p class="topbar-sub">Lege dein erstes Fahrzeug an oder nutze eine der 5 deutschen Vorlagen.</p>
      <button class="btn btn-primary" id="empty-add-v">Fahrzeug hinzufügen</button>
    </div>`;
  }
  const dt = drivetrainInfo(v.drivetrain);
  const entries = vehicleFuel(v.id);
  const maint = vehicleMaint(v.id);
  const stats = computeVehicleStats(v, entries, maint);
  const alerts = evaluateRadar(v, maint, stats.latestOdometerKm);
  const urgentAlerts = alerts.filter((a) => a.severity !== ALERT_SEVERITY.OK);

  return `
    ${renderVehicleStrip(v)}
    <div class="card hero-card">
      <div class="row">
        <div>
          <div class="topbar-sub">${esc(v.brand || "")} ${esc(v.model || "")} · ${esc(v.licensePlate || "Ohne Kennzeichen")}</div>
          <div style="font-size:18px;font-weight:800;margin-top:2px">${esc(v.name)}</div>
        </div>
        <span class="badge badge-info">${esc(dt.label)}</span>
      </div>
      <div style="margin-top:14px;display:flex;align-items:baseline;gap:8px">
        <div class="hero-val">${stats.avgConsumption != null ? formatDe(stats.avgConsumption, 2) : "–"}</div>
        <div style="color:var(--muted);font-weight:700">${esc(dt.per100Unit)}</div>
        ${stats.efficiencyScore != null ? `<span class="badge ${stats.efficiencyScore >= 80 ? "badge-good" : "badge-warn"}" style="margin-left:auto">Eco-Score ${stats.efficiencyScore}/100</span>` : ""}
      </div>
      <div class="kpi-grid">
        <div class="kpi-box"><div class="kpi-label">Kosten / 100 km</div><div class="kpi-val">${stats.fuelCostPer100Km != null ? formatEur(stats.fuelCostPer100Km) : "–"}</div></div>
        <div class="kpi-box"><div class="kpi-label">Reichweite (Tank)</div><div class="kpi-val">${stats.estimatedRangeKm != null ? `${stats.estimatedRangeKm} km` : "–"}</div></div>
        <div class="kpi-box"><div class="kpi-label">Kilometerstand</div><div class="kpi-val">${stats.latestOdometerKm.toLocaleString("de-DE")} km</div></div>
        <div class="kpi-box"><div class="kpi-label">Gesamtkosten</div><div class="kpi-val">${formatEur(stats.totalCostEur)}</div></div>
      </div>
      <div class="row" style="margin-top:14px">
        <button class="btn btn-primary" style="flex:1" id="cta-refuel">+ Tanken / Laden</button>
        <button class="btn" id="cta-scan">📷 Beleg-OCR</button>
      </div>
    </div>

    <div class="section-title">Wartungs- & HU-Radar (${urgentAlerts.length} Hinweise)</div>
    <div class="card">
      ${alerts.length ? alerts.slice(0, 4).map((a) => `
        <div class="list-item">
          <div>
            <div style="font-weight:700">${esc(a.title)}</div>
            <div class="topbar-sub">${esc(a.subtitle)}</div>
          </div>
          <span class="badge ${a.severity === "OVERDUE" ? "badge-bad" : a.severity === "DUE_SOON" ? "badge-warn" : "badge-good"}">
            ${a.severity === "OVERDUE" ? "Überfällig" : a.severity === "DUE_SOON" ? "Bald" : "OK"}
          </span>
        </div>
      `).join("") : `<div class="topbar-sub">Alles im grünen Bereich. Hinterlege HU-Datum oder Wartungen für Erinnerungen.</div>`}
    </div>

    <div class="section-title">CO₂- & Preis-Kurzbilanz</div>
    <div class="card">
      <div class="kpi-grid" style="margin-top:0">
        <div class="kpi-box"><div class="kpi-label">Ø Preis</div><div class="kpi-val">${stats.avgPricePerUnit != null ? `${formatDe(stats.avgPricePerUnit, 3)} ${dt.priceUnit}` : "–"}</div></div>
        <div class="kpi-box"><div class="kpi-label">CO₂ gesamt</div><div class="kpi-val">${Math.round(stats.totalCo2Kg)} kg</div></div>
        <div class="kpi-box"><div class="kpi-label">Bester Verbrauch</div><div class="kpi-val">${stats.bestConsumption != null ? `${formatDe(stats.bestConsumption, 2)} ${dt.per100Unit}` : "–"}</div></div>
        <div class="kpi-box"><div class="kpi-label">Einträge</div><div class="kpi-val">${stats.entryCount}</div></div>
      </div>
    </div>
  `;
}

function renderFuelBook(v) {
  if (!v) return renderCockpit(null);
  const dt = drivetrainInfo(v.drivetrain);
  const segs = computeSegments(vehicleFuel(v.id)).reverse();
  const q = fuelQuery.trim().toLowerCase();
  const filtered = q
    ? segs.filter(({ entry: e }) => [e.station, e.fuelGrade, e.note, e.dateIso].join(" ").toLowerCase().includes(q))
    : segs;

  return `
    ${renderVehicleStrip(v)}
    <div class="row" style="margin-bottom:10px">
      <input id="fuel-search" value="${esc(fuelQuery)}" placeholder="Tankstelle, Sorte, Notiz suchen…" style="flex:1;padding:10px 12px;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text)" />
      <button class="btn btn-primary btn-sm" id="add-fuel-btn">+ Neu</button>
      <button class="btn btn-sm" id="scan-fuel-btn">📷 OCR</button>
    </div>
    <div class="card">
      ${filtered.length ? filtered.map(({ entry: e, consumptionPer100, costPer100Km, distanceKm }) => `
        <div class="list-item">
          <div style="flex:1">
            <div class="row">
              <strong>${formatDateDe(e.dateIso)} · ${esc(e.station || "Tankstopp")}</strong>
              <strong>${formatEur(e.totalCostEur)}</strong>
            </div>
            <div class="topbar-sub" style="margin-top:3px">
              ${e.odometerKm.toLocaleString("de-DE")} km · ${formatDe(e.quantity, 2)} ${dt.unit} à ${formatDe(e.pricePerUnitEur, 3)} ${dt.priceUnit} · ${esc(e.fuelGrade || dt.label)}
            </div>
            <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:6px">
              ${consumptionPer100 != null ? `<span class="badge badge-info">${formatDe(consumptionPer100, 2)} ${dt.per100Unit}</span>` : `<span class="badge badge-warn">${e.isFullTank ? "Basis-Volltank" : "Teiltank"}</span>`}
              ${costPer100Km != null ? `<span class="badge badge-good">${formatEur(costPer100Km)} / 100 km</span>` : ""}
              ${distanceKm != null ? `<span class="badge badge-info">+${distanceKm} km</span>` : ""}
              ${e.isMissedPrevious ? `<span class="badge badge-bad">Lücke markiert</span>` : ""}
            </div>
            ${e.note ? `<div class="topbar-sub" style="margin-top:4px">📝 ${esc(e.note)}</div>` : ""}
            <div style="margin-top:8px;display:flex;gap:8px">
              <button class="btn btn-sm" data-edit-fuel="${esc(e.id)}">Bearbeiten</button>
              <button class="btn btn-sm btn-danger" data-del-fuel="${esc(e.id)}">Löschen</button>
            </div>
          </div>
        </div>
      `).join("") : `<div class="topbar-sub">Keine Tank- oder Ladevorgänge gefunden.</div>`}
    </div>
  `;
}

function renderMaintenance(v) {
  if (!v) return renderCockpit(null);
  const maint = vehicleMaint(v.id);
  const stats = computeVehicleStats(v, vehicleFuel(v.id), maint);
  const alerts = evaluateRadar(v, maint, stats.latestOdometerKm);
  const trips = vehicleTrips(v.id);
  const checks = vehicleChecks(v.id);

  let body = "";
  if (maintSubTab === "radar") {
    body = `
      <div class="card">
        <div class="row" style="margin-bottom:8px">
          <strong>Aktiver Radar (${alerts.length})</strong>
          <button class="btn btn-primary btn-sm" id="add-maint-btn">+ Wartung</button>
        </div>
        ${alerts.length ? alerts.map((a) => `
          <div class="list-item">
            <div><div style="font-weight:700">${esc(a.title)}</div><div class="topbar-sub">${esc(a.subtitle)}</div></div>
            <span class="badge ${a.severity === "OVERDUE" ? "badge-bad" : a.severity === "DUE_SOON" ? "badge-warn" : "badge-good"}">${a.severity === "OVERDUE" ? "Überfällig" : a.severity === "DUE_SOON" ? "Bald" : "OK"}</span>
          </div>
        `).join("") : `<div class="topbar-sub">Keine offenen Wartungs- oder HU-Warnungen.</div>`}
      </div>
    `;
  } else if (maintSubTab === "log") {
    body = `
      <div class="card">
        <div class="row" style="margin-bottom:8px">
          <strong>Wartung & Fixkosten (${formatEur(stats.totalMaintenanceCostEur)})</strong>
          <button class="btn btn-primary btn-sm" id="add-maint-btn">+ Eintrag</button>
        </div>
        ${maint.length ? [...maint].sort((a, b) => b.dateIso.localeCompare(a.dateIso)).map((m) => `
          <div class="list-item">
            <div style="flex:1">
              <div class="row"><strong>${esc(m.title)}</strong><strong>${formatEur(m.costEur)}</strong></div>
              <div class="topbar-sub">${formatDateDe(m.dateIso)} · ${esc(MAINTENANCE_CATEGORIES[m.category]?.label || m.category)} · ${m.odometerKm ? `${m.odometerKm.toLocaleString("de-DE")} km` : ""}</div>
              ${m.nextDueDateIso || m.nextDueOdometerKm ? `<div class="topbar-sub">Nächste Fälligkeit: ${m.nextDueDateIso ? formatDateDe(m.nextDueDateIso) : ""} ${m.nextDueOdometerKm ? `· ${m.nextDueOdometerKm.toLocaleString("de-DE")} km` : ""}</div>` : ""}
              <div style="margin-top:6px"><button class="btn btn-sm btn-danger" data-del-maint="${esc(m.id)}">Löschen</button></div>
            </div>
          </div>
        `).join("") : `<div class="topbar-sub">Noch keine Wartungen oder Fixkosten erfasst.</div>`}
      </div>
    `;
  } else if (maintSubTab === "trips") {
    const totalTripKm = trips.reduce((a, t) => a + (t.distanceKm || 0), 0);
    body = `
      <div class="card">
        <div class="row" style="margin-bottom:8px">
          <strong>Fahrtenbuch (${totalTripKm} km)</strong>
          <button class="btn btn-primary btn-sm" id="add-trip-btn">+ Fahrt</button>
        </div>
        ${trips.length ? [...trips].sort((a, b) => b.dateIso.localeCompare(a.dateIso)).map((t) => `
          <div class="list-item">
            <div style="flex:1">
              <div class="row"><strong>${esc(t.startPlace || "Start")} → ${esc(t.endPlace || "Ziel")}</strong><strong>${t.distanceKm} km</strong></div>
              <div class="topbar-sub">${formatDateDe(t.dateIso)} · ${esc(TRIP_PURPOSES[t.purpose]?.label || t.purpose)} ${t.note ? `· ${esc(t.note)}` : ""}</div>
              <div style="margin-top:6px"><button class="btn btn-sm btn-danger" data-del-trip="${esc(t.id)}">Löschen</button></div>
            </div>
          </div>
        `).join("") : `<div class="topbar-sub">Noch keine Fahrten im Fahrtenbuch.</div>`}
      </div>
    `;
  } else {
    body = `
      <div class="card">
        <div class="row" style="margin-bottom:10px"><strong>Vorlage laden</strong></div>
        <div class="chip-row">
          ${CHECKLIST_TEMPLATES.map((tpl) => `<button class="chip" data-tpl-check="${esc(tpl.id)}">+ ${esc(tpl.title)}</button>`).join("")}
        </div>
        ${checks.length ? checks.map((c) => `
          <div class="switch-row">
            <label style="display:flex;align-items:center;gap:10px;cursor:pointer;flex:1">
              <input type="checkbox" data-toggle-check="${esc(c.id)}" ${c.done ? "checked" : ""} />
              <span style="${c.done ? "text-decoration:line-through;color:var(--muted)" : ""}"><strong>[${esc(c.groupTitle)}]</strong> ${esc(c.text)}</span>
            </label>
            <button class="btn btn-sm btn-danger" data-del-check="${esc(c.id)}">✕</button>
          </div>
        `).join("") : `<div class="topbar-sub">Wähle oben eine Checklisten-Vorlage (Winter, Urlaub oder HU/TÜV).</div>`}
      </div>
    `;
  }

  return `
    ${renderVehicleStrip(v)}
    <div class="chip-row">
      <button class="chip ${maintSubTab === "radar" ? "active" : ""}" data-msub="radar">Radar</button>
      <button class="chip ${maintSubTab === "log" ? "active" : ""}" data-msub="log">Wartung</button>
      <button class="chip ${maintSubTab === "trips" ? "active" : ""}" data-msub="trips">Fahrtenbuch</button>
      <button class="chip ${maintSubTab === "checklists" ? "active" : ""}" data-msub="checklists">Checklisten</button>
    </div>
    ${body}
  `;
}

function renderMonthlyChartSvg(monthlyStats) {
  if (!monthlyStats.length) return `<div class="topbar-sub">Noch keine Monatsdaten für ein Diagramm.</div>`;
  const maxVal = Math.max(1, ...monthlyStats.map((m) => m.totalEur));
  const w = 340;
  const h = 140;
  const barW = Math.max(14, Math.floor((w - 20) / monthlyStats.length) - 8);
  const bars = monthlyStats.map((m, i) => {
    const x = 14 + i * (barW + 8);
    const fuelH = Math.round((m.fuelCostEur / maxVal) * 95);
    const maintH = Math.round((m.maintenanceCostEur / maxVal) * 95);
    const yFuel = 112 - fuelH;
    const yMaint = yFuel - maintH;
    return `
      <rect x="${x}" y="${yFuel}" width="${barW}" height="${fuelH}" rx="4" fill="#38BDF8" />
      ${maintH > 0 ? `<rect x="${x}" y="${yMaint}" width="${barW}" height="${maintH}" rx="4" fill="#F59E0B" />` : ""}
      <text x="${x + barW / 2}" y="128" fill="#94A3B8" font-size="9" text-anchor="middle">${esc(m.monthLabel.slice(5))}</text>
    `;
  }).join("");
  return `
    <svg class="bar-chart" viewBox="0 0 ${w} ${h}">
      ${bars}
    </svg>
    <div class="topbar-sub" style="display:flex;gap:14px">
      <span><span style="color:#38BDF8">■</span> Kraftstoff / Strom</span>
      <span><span style="color:#F59E0B">■</span> Wartung / Fixkosten</span>
    </div>
  `;
}

function renderAnalysis(v) {
  if (!v) return renderCockpit(null);
  const dt = drivetrainInfo(v.drivetrain);
  const stats = computeVehicleStats(v, vehicleFuel(v.id), vehicleMaint(v.id));
  const defCons = stats.avgConsumption ? Number(stats.avgConsumption.toFixed(2)) : (v.targetConsumption || 6.5);
  const defPrice = stats.avgPricePerUnit ? Number(stats.avgPricePerUnit.toFixed(3)) : (dt.isElectric ? 0.38 : 1.78);

  return `
    ${renderVehicleStrip(v)}
    <div class="card">
      <div style="font-weight:800;margin-bottom:8px">Monatskosten-Verlauf</div>
      ${renderMonthlyChartSvg(stats.monthlyStats)}
    </div>

    <div class="card">
      <div style="font-weight:800;margin-bottom:8px">Reifen- & Fahrstil-Vergleich</div>
      <div class="kpi-grid" style="margin-top:0">
        ${Object.entries(stats.byTireAvg).map(([k, val]) => `
          <div class="kpi-box"><div class="kpi-label">${esc(TIRE_SETS[k]?.label || k)}</div><div class="kpi-val">${formatDe(val, 2)} ${dt.per100Unit}</div></div>
        `).join("") || `<div class="topbar-sub">Noch keine Reifen-Segmente</div>`}
        ${Object.entries(stats.byStyleAvg).map(([k, val]) => `
          <div class="kpi-box"><div class="kpi-label">Fahrstil: ${esc(DRIVING_STYLES[k]?.label || k)}</div><div class="kpi-val">${formatDe(val, 2)} ${dt.per100Unit}</div></div>
        `).join("")}
      </div>
    </div>

    <div class="section-title">Interaktive Simulatoren</div>
    <div class="chip-row">
      <button class="chip ${simTab === "trip" ? "active" : ""}" data-sim="trip">Reisekosten</button>
      <button class="chip ${simTab === "ev" ? "active" : ""}" data-sim="ev">E-Auto vs. Verbrenner</button>
      <button class="chip ${simTab === "eco" ? "active" : ""}" data-sim="eco">Eco-Sparrechner</button>
      <button class="chip ${simTab === "commute" ? "active" : ""}" data-sim="commute">Pendlerpauschale</button>
    </div>
    <div class="card" id="sim-card" data-def-cons="${defCons}" data-def-price="${defPrice}" data-dt="${esc(v.drivetrain)}">
      ${renderSimulatorBody(defCons, defPrice, v.drivetrain)}
    </div>
  `;
}

function renderSimulatorBody(defCons, defPrice, dtId) {
  if (simTab === "trip") {
    const r = simulateTrip({ distanceKm: 450, consumptionPer100: defCons, pricePerUnit: defPrice, drivetrain: dtId, passengers: 2, tollsEur: 0 });
    return `
      <div class="field-grid">
        <div class="field"><label>Strecke (km)</label><input id="s-dist" type="number" value="450" /></div>
        <div class="field"><label>Verbrauch (/100 km)</label><input id="s-cons" type="number" step="0.1" value="${defCons}" /></div>
        <div class="field"><label>Preis (€/Einheit)</label><input id="s-price" type="number" step="0.01" value="${defPrice}" /></div>
        <div class="field"><label>Mitfahrer / Maut (€)</label><div style="display:flex;gap:6px"><input id="s-pax" type="number" value="2" /><input id="s-toll" type="number" value="0" /></div></div>
      </div>
      <div id="sim-out" class="kpi-grid">
        <div class="kpi-box"><div class="kpi-label">Gesamtkosten</div><div class="kpi-val">${formatEur(r.totalCostEur)}</div></div>
        <div class="kpi-box"><div class="kpi-label">Pro Person</div><div class="kpi-val">${formatEur(r.costPerPersonEur)}</div></div>
        <div class="kpi-box"><div class="kpi-label">Bedarf</div><div class="kpi-val">${formatDe(r.energyNeeded, 1)} ${drivetrainInfo(dtId).unit}</div></div>
        <div class="kpi-box"><div class="kpi-label">CO₂</div><div class="kpi-val">${Math.round(r.co2Kg)} kg</div></div>
      </div>
    `;
  }
  if (simTab === "ev") {
    const r = compareEvVsIce({ annualKm: 15000, iceConsumptionL100: 6.5, fuelPriceEur: 1.78, evConsumptionKwh100: 16.0, electricityPriceEur: 0.35 });
    return `
      <div class="field-grid">
        <div class="field"><label>Jahres-km</label><input id="e-km" type="number" value="15000" /></div>
        <div class="field"><label>Verbrenner (L/100)</label><input id="e-ice" type="number" step="0.1" value="6.5" /></div>
        <div class="field"><label>Spritpreis (€/L)</label><input id="e-fp" type="number" step="0.01" value="1.78" /></div>
        <div class="field"><label>E-Auto (kWh/100)</label><input id="e-ev" type="number" step="0.1" value="16.0" /></div>
        <div class="field"><label>Strompreis (€/kWh)</label><input id="e-ep" type="number" step="0.01" value="0.35" /></div>
      </div>
      <div id="sim-out" class="kpi-grid">
        <div class="kpi-box"><div class="kpi-label">Ersparnis / Jahr</div><div class="kpi-val" style="color:var(--good)">${formatEur(r.annualSavingsEur)}</div></div>
        <div class="kpi-box"><div class="kpi-label">5 Jahre Ersparnis</div><div class="kpi-val">${formatEur(r.fiveYearSavingsEur)}</div></div>
        <div class="kpi-box"><div class="kpi-label">Verbrenner / Jahr</div><div class="kpi-val">${formatEur(r.iceAnnualCostEur)}</div></div>
        <div class="kpi-box"><div class="kpi-label">CO₂-Ersparnis / Jahr</div><div class="kpi-val">${Math.round(r.co2SavingsKgPerYear)} kg</div></div>
      </div>
    `;
  }
  if (simTab === "eco") {
    const r = simulateEcoSavings({ annualKm: 12000, currentConsumption: defCons, targetReductionPercent: 10, pricePerUnit: defPrice, drivetrain: dtId });
    return `
      <div class="field-grid">
        <div class="field"><label>Jahres-km</label><input id="ec-km" type="number" value="12000" /></div>
        <div class="field"><label>Aktuell (/100 km)</label><input id="ec-cur" type="number" step="0.1" value="${defCons}" /></div>
        <div class="field"><label>Reduktion (%)</label><input id="ec-pct" type="number" value="10" /></div>
        <div class="field"><label>Preis (€/Einheit)</label><input id="ec-pr" type="number" step="0.01" value="${defPrice}" /></div>
      </div>
      <div id="sim-out" class="kpi-grid">
        <div class="kpi-box"><div class="kpi-label">Ziel-Verbrauch</div><div class="kpi-val">${formatDe(r.improvedConsumption, 2)}</div></div>
        <div class="kpi-box"><div class="kpi-label">Ersparnis / Jahr</div><div class="kpi-val" style="color:var(--good)">${formatEur(r.savedEurPerYear)}</div></div>
        <div class="kpi-box"><div class="kpi-label">CO₂ gespart</div><div class="kpi-val">${Math.round(r.savedCo2KgPerYear)} kg</div></div>
      </div>
    `;
  }
  const r = simulateCommute({ oneWayKm: 28, workDaysPerYear: 220, consumptionPer100: defCons, pricePerUnit: defPrice });
  return `
    <div class="field-grid">
      <div class="field"><label>Einfache Strecke (km)</label><input id="cm-km" type="number" value="28" /></div>
      <div class="field"><label>Arbeitstage / Jahr</label><input id="cm-days" type="number" value="220" /></div>
      <div class="field"><label>Verbrauch (/100 km)</label><input id="cm-cons" type="number" step="0.1" value="${defCons}" /></div>
      <div class="field"><label>Preis (€/Einheit)</label><input id="cm-pr" type="number" step="0.01" value="${defPrice}" /></div>
    </div>
    <div id="sim-out" class="kpi-grid">
      <div class="kpi-box"><div class="kpi-label">Pendler-km / Jahr</div><div class="kpi-val">${r.annualCommuteKm.toLocaleString("de-DE")} km</div></div>
      <div class="kpi-box"><div class="kpi-label">Spritkosten / Jahr</div><div class="kpi-val">${formatEur(r.annualFuelCostEur)}</div></div>
      <div class="kpi-box"><div class="kpi-label">Pendlerpauschale (DE)</div><div class="kpi-val" style="color:var(--good)">${formatEur(r.pendlerPauschaleEur)}</div></div>
    </div>
  `;
}

function renderMore(v) {
  return `
    <div class="section-title">Garage (${state.vehicles.length} Fahrzeuge)</div>
    <div class="card">
      ${state.vehicles.map((item) => `
        <div class="list-item">
          <div>
            <strong>${esc(item.name)}</strong>
            <div class="topbar-sub">${esc(drivetrainInfo(item.drivetrain).label)} · ${esc(item.licensePlate || "–")} · HU: ${item.huDueDateIso ? formatDateDe(item.huDueDateIso) : "–"}</div>
          </div>
          <div style="display:flex;gap:6px">
            <button class="btn btn-sm" data-edit-veh="${esc(item.id)}">✎</button>
            <button class="btn btn-sm btn-danger" data-del-veh="${esc(item.id)}">✕</button>
          </div>
        </div>
      `).join("")}
      <button class="btn btn-primary btn-block" id="more-add-veh" style="margin-top:10px">+ Neues Fahrzeug anlegen</button>
    </div>

    <div class="section-title">Export & Verschlüsselter Tresor</div>
    <div class="card">
      <div style="display:grid;gap:8px">
        ${v ? `
          <button class="btn" id="exp-csv">📄 Tankbuch als CSV exportieren (${esc(v.name)})</button>
          <button class="btn" id="exp-txt">📝 Fahrzeugbericht (Text) teilen</button>
        ` : ""}
        <button class="btn" id="exp-json">💾 Backup als Klartext-JSON speichern</button>
        <button class="btn btn-primary" id="exp-vault">🔐 Verschlüsseltes AES-256-GCM Tresor-Backup</button>
        <button class="btn" id="imp-backup">📥 Backup / Tresor wiederherstellen</button>
      </div>
    </div>

    <div class="section-title">Sicherheit, Design & Erinnerungen</div>
    <div class="card">
      <div class="switch-row">
        <div><strong>App-PIN Schutz</strong><div class="topbar-sub">${state.settings.pinHash ? "Aktiv" : "Deaktiviert"}</div></div>
        <button class="btn btn-sm" id="set-pin-btn">${state.settings.pinHash ? "Ändern / Aus" : "Einrichten"}</button>
      </div>
      ${nativeFeatures.biometry ? `
      <div class="switch-row">
        <div><strong>${esc(nativeFeatures.biometry)}</strong><div class="topbar-sub">Schnell entsperren</div></div>
        <input type="checkbox" id="tog-bio" ${state.settings.biometricsEnabled ? "checked" : ""} />
      </div>` : ""}
      <div class="switch-row">
        <div><strong>Sichtschutz im App-Umschalter</strong><div class="topbar-sub">Verdeckt Werte beim Wechsel</div></div>
        <input type="checkbox" id="tog-priv" ${state.settings.privacyScreen ? "checked" : ""} />
      </div>
      <div class="switch-row">
        <div><strong>Lokale HU- & Wartungserinnerungen</strong><div class="topbar-sub">100 % offline über iOS-Mitteilungen</div></div>
        <input type="checkbox" id="tog-rem" ${state.settings.remindersEnabled ? "checked" : ""} />
      </div>
      <div style="margin-top:12px">
        <div class="topbar-sub" style="margin-bottom:8px">Farbakzent</div>
        <div class="chip-row">
          ${ACCENT_THEMES.map((a) => `<button class="chip ${state.settings.accentTheme === a.id ? "active" : ""}" data-accent="${a.id}">${esc(a.name)}</button>`).join("")}
        </div>
      </div>
    </div>

    <div class="card">
      <div style="font-weight:800;margin-bottom:6px">100 % Offline & Datenschutz</div>
      <p class="topbar-sub" style="margin:0 0 10px;line-height:1.5">
        TankPilot speichert alle Fahrzeuge, Tankbelege, Fahrten und Wartungen ausschließlich lokal auf deinem iPhone. Keine Cloud, keine Tracker, keine Werbung.
      </p>
      <div class="row">
        <button class="btn btn-sm" id="load-demo-btn">Demo-Daten laden</button>
        <button class="btn btn-sm btn-danger" id="wipe-all-btn">Alle Daten löschen</button>
      </div>
      <div class="topbar-sub" style="margin-top:12px">TankPilot iOS v1.0 · © 2026 Andrej Uvalic. Alle Rechte vorbehalten.</div>
    </div>
  `;
}

// =========================================================================
// Modals (Vehicle, Fuel + OCR, Maintenance, Trip, Vault, PIN)
// =========================================================================

function openVehicleModal(existing = null) {
  const v = existing || {
    id: uid(), name: "", brand: "", model: "", licensePlate: "", drivetrain: "PETROL",
    tankCapacity: 50, targetConsumption: 6.0, currentOdometerKm: 0, currentTireSet: "SUMMER",
    huDueDateIso: "", defaultFuelGrade: "Super E10",
  };
  openModal(`
    <h3 style="margin:0 0 12px">${existing ? "Fahrzeug bearbeiten" : "Neues Fahrzeug"}</h3>
    ${!existing ? `
      <div class="chip-row">
        ${VEHICLE_TEMPLATES.map((t, i) => `<button type="button" class="chip" data-vtpl="${i}">${esc(t.label)}</button>`).join("")}
      </div>` : ""}
    <div class="field"><label>Name</label><input id="vf-name" value="${esc(v.name)}" placeholder="z. B. Mein Golf 8" /></div>
    <div class="field-grid">
      <div class="field"><label>Marke</label><input id="vf-brand" value="${esc(v.brand)}" /></div>
      <div class="field"><label>Modell</label><input id="vf-model" value="${esc(v.model)}" /></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Antrieb</label>
        <select id="vf-dt">
          ${Object.values(DRIVETRAINS).map((d) => `<option value="${d.id}" ${v.drivetrain === d.id ? "selected" : ""}>${esc(d.label)}</option>`).join("")}
        </select>
      </div>
      <div class="field"><label>Kennzeichen</label><input id="vf-plate" value="${esc(v.licensePlate)}" /></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Tank / Akku (L oder kWh)</label><input id="vf-tank" type="number" step="0.5" value="${v.tankCapacity}" /></div>
      <div class="field"><label>Zielverbrauch (/100 km)</label><input id="vf-target" type="number" step="0.1" value="${v.targetConsumption}" /></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Aktueller km-Stand</label><input id="vf-odo" type="number" value="${v.currentOdometerKm}" /></div>
      <div class="field"><label>HU / TÜV fällig</label><input id="vf-hu" type="date" value="${esc(v.huDueDateIso || "")}" /></div>
    </div>
    <div class="field"><label>Aktuelle Reifen</label>
      <select id="vf-tire">
        ${Object.values(TIRE_SETS).map((t) => `<option value="${t.id}" ${v.currentTireSet === t.id ? "selected" : ""}>${esc(t.label)}</option>`).join("")}
      </select>
    </div>
    <div class="row" style="margin-top:12px">
      <button class="btn" id="m-cancel">Abbrechen</button>
      <button class="btn btn-primary" id="m-save">Speichern</button>
    </div>
  `, (root) => {
    root.querySelectorAll("[data-vtpl]").forEach((btn) => {
      btn.onclick = () => {
        const tpl = VEHICLE_TEMPLATES[Number(btn.dataset.vtpl)];
        root.querySelector("#vf-name").value = tpl.label.split(" (")[0];
        root.querySelector("#vf-brand").value = tpl.brand;
        root.querySelector("#vf-model").value = tpl.model;
        root.querySelector("#vf-dt").value = tpl.drivetrain;
        root.querySelector("#vf-plate").value = tpl.licensePlate;
        root.querySelector("#vf-tank").value = tpl.tankCapacity;
        root.querySelector("#vf-target").value = tpl.targetConsumption;
      };
    });
    root.querySelector("#m-cancel").onclick = closeModal;
    root.querySelector("#m-save").onclick = () => {
      const name = root.querySelector("#vf-name").value.trim();
      if (!name) return toast("Bitte Fahrzeugname eingeben");
      const updated = {
        ...v,
        name,
        brand: root.querySelector("#vf-brand").value.trim(),
        model: root.querySelector("#vf-model").value.trim(),
        drivetrain: root.querySelector("#vf-dt").value,
        licensePlate: root.querySelector("#vf-plate").value.trim(),
        tankCapacity: Number(root.querySelector("#vf-tank").value) || 50,
        targetConsumption: Number(root.querySelector("#vf-target").value) || 6.0,
        currentOdometerKm: Number(root.querySelector("#vf-odo").value) || 0,
        huDueDateIso: root.querySelector("#vf-hu").value || null,
        currentTireSet: root.querySelector("#vf-tire").value,
      };
      if (existing) state.vehicles = state.vehicles.map((x) => (x.id === v.id ? updated : x));
      else state.vehicles.push(updated);
      state.settings.activeVehicleId = updated.id;
      persist();
      scheduleLocalReminders();
      closeModal();
      render();
      toast(existing ? "Fahrzeug aktualisiert" : "Fahrzeug angelegt");
    };
  });
}

async function runReceiptOcrFlow(v) {
  let rawText = "";
  try {
    if (TankNative && nativeFeatures.documents) {
      const scan = await TankNative.scanDocument();
      if (scan?.pages?.[0]) {
        const ocr = await TankNative.recognize({ data: scan.pages[0] });
        rawText = ocr?.text || "";
      }
    }
  } catch {}

  if (!rawText) {
    openModal(`
      <h3 style="margin:0 0 8px">Beleg-OCR (Offline-Parser)</h3>
      <p class="topbar-sub" style="margin:0 0 10px">Füge erkannten Quittungstext ein oder wähle ein Belegfoto.</p>
      <div class="field"><textarea id="ocr-txt" rows="6" placeholder="z. B. ARAL\n14.07.2026\nSuper E10\n42,35 L x 1,789 EUR/L\nSumme: 75,76 EUR"></textarea></div>
      <div class="row">
        <button class="btn" id="ocr-cancel">Abbrechen</button>
        <button class="btn btn-primary" id="ocr-parse">Daten extrahieren</button>
      </div>
    `, (root) => {
      root.querySelector("#ocr-cancel").onclick = closeModal;
      root.querySelector("#ocr-parse").onclick = () => {
        const parsed = parseReceiptText(root.querySelector("#ocr-txt").value);
        closeModal();
        openFuelModal(v, null, parsed);
      };
    });
    return;
  }
  const parsed = parseReceiptText(rawText);
  toast("Beleg lokal per Vision OCR erkannt");
  openFuelModal(v, null, parsed);
}

function openFuelModal(v, existing = null, prefill = null) {
  const dt = drivetrainInfo(v.drivetrain);
  const grades = FUEL_GRADES_BY_DRIVETRAIN[v.drivetrain] || ["Super E10"];
  const e = existing || {
    id: uid(),
    vehicleId: v.id,
    dateIso: prefill?.dateIso || isoDate(),
    odometerKm: v.currentOdometerKm || 0,
    quantity: prefill?.quantity ?? "",
    pricePerUnitEur: prefill?.pricePerUnitEur ?? "",
    totalCostEur: prefill?.totalCostEur ?? "",
    isFullTank: true,
    isMissedPrevious: false,
    fuelGrade: prefill?.fuelGrade || v.defaultFuelGrade || grades[0],
    station: prefill?.station || "",
    tireSet: v.currentTireSet || "SUMMER",
    drivingStyle: "NORMAL",
    note: "",
    createdAt: Date.now(),
  };

  openModal(`
    <h3 style="margin:0 0 12px">${existing ? "Tankvorgang bearbeiten" : "Neuer Tank-/Ladevorgang"}</h3>
    <div class="field-grid">
      <div class="field"><label>Datum</label><input id="ff-date" type="date" value="${esc(e.dateIso)}" /></div>
      <div class="field"><label>Kilometerstand</label><input id="ff-odo" type="number" value="${e.odometerKm}" /></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Menge (${dt.unit})</label><input id="ff-qty" type="number" step="0.01" value="${e.quantity}" /></div>
      <div class="field"><label>Preis (${dt.priceUnit})</label><input id="ff-price" type="number" step="0.001" value="${e.pricePerUnitEur}" /></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Gesamtbetrag (€)</label><input id="ff-total" type="number" step="0.01" value="${e.totalCostEur}" /></div>
      <div class="field"><label>Kraftstoff / Tarif</label><input id="ff-grade" value="${esc(e.fuelGrade)}" list="grade-list" /><datalist id="grade-list">${grades.map((g) => `<option value="${esc(g)}">`).join("")}</datalist></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Tankstelle / Anbieter</label><input id="ff-station" value="${esc(e.station)}" placeholder="z. B. ARAL, JET, EnBW" /></div>
      <div class="field"><label>Fahrstil</label>
        <select id="ff-style">${Object.values(DRIVING_STYLES).map((s) => `<option value="${s.id}" ${e.drivingStyle === s.id ? "selected" : ""}>${esc(s.label)}</option>`).join("")}</select>
      </div>
    </div>
    <div class="switch-row"><span>Volltank (für Verbrauchsberechnung)</span><input id="ff-full" type="checkbox" ${e.isFullTank ? "checked" : ""} /></div>
    <div class="switch-row"><span>Vorheriger Tankstopp vergessen (Segment neu starten)</span><input id="ff-miss" type="checkbox" ${e.isMissedPrevious ? "checked" : ""} /></div>
    <div class="field" style="margin-top:8px"><label>Notiz</label><input id="ff-note" value="${esc(e.note)}" /></div>
    <div class="row" style="margin-top:12px">
      <button class="btn" id="m-cancel">Abbrechen</button>
      <button class="btn btn-primary" id="m-save">Speichern</button>
    </div>
  `, (root) => {
    const qtyEl = root.querySelector("#ff-qty");
    const prEl = root.querySelector("#ff-price");
    const totEl = root.querySelector("#ff-total");
    const syncTotal = () => {
      const q = Number(qtyEl.value), p = Number(prEl.value);
      if (q > 0 && p > 0) totEl.value = (q * p).toFixed(2);
    };
    qtyEl.oninput = syncTotal;
    prEl.oninput = syncTotal;
    root.querySelector("#m-cancel").onclick = closeModal;
    root.querySelector("#m-save").onclick = () => {
      const odo = Number(root.querySelector("#ff-odo").value);
      const qty = Number(qtyEl.value);
      const price = Number(prEl.value);
      const total = Number(totEl.value) || (qty * price);
      if (!(odo > 0 && qty > 0)) return toast("Bitte Kilometerstand und Menge angeben");
      const entryObj = {
        ...e,
        dateIso: root.querySelector("#ff-date").value || isoDate(),
        odometerKm: odo,
        quantity: qty,
        pricePerUnitEur: price || (total / qty),
        totalCostEur: total,
        isFullTank: root.querySelector("#ff-full").checked,
        isMissedPrevious: root.querySelector("#ff-miss").checked,
        fuelGrade: root.querySelector("#ff-grade").value.trim(),
        station: root.querySelector("#ff-station").value.trim(),
        drivingStyle: root.querySelector("#ff-style").value,
        note: root.querySelector("#ff-note").value.trim(),
      };
      if (existing) state.fuelEntries = state.fuelEntries.map((x) => (x.id === e.id ? entryObj : x));
      else state.fuelEntries.push(entryObj);
      if (odo > (v.currentOdometerKm || 0)) v.currentOdometerKm = odo;
      persist();
      closeModal();
      render();
      toast("Tankvorgang gespeichert");
    };
  });
}

function openMaintModal(v) {
  openModal(`
    <h3 style="margin:0 0 12px">Wartung / Fixkosten hinzufügen</h3>
    <div class="field"><label>Titel</label><input id="mf-title" placeholder="z. B. Ölwechsel 5W-30" /></div>
    <div class="field-grid">
      <div class="field"><label>Kategorie</label>
        <select id="mf-cat">${Object.values(MAINTENANCE_CATEGORIES).map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join("")}</select>
      </div>
      <div class="field"><label>Datum</label><input id="mf-date" type="date" value="${isoDate()}" /></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Kosten (€)</label><input id="mf-cost" type="number" step="0.01" value="0" /></div>
      <div class="field"><label>km-Stand</label><input id="mf-odo" type="number" value="${v.currentOdometerKm || 0}" /></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Nächste Fälligkeit (Datum)</label><input id="mf-ndate" type="date" /></div>
      <div class="field"><label>Nächste Fälligkeit (km)</label><input id="mf-nodo" type="number" placeholder="z. B. 60000" /></div>
    </div>
    <div class="row" style="margin-top:12px">
      <button class="btn" id="m-cancel">Abbrechen</button>
      <button class="btn btn-primary" id="m-save">Speichern</button>
    </div>
  `, (root) => {
    root.querySelector("#m-cancel").onclick = closeModal;
    root.querySelector("#m-save").onclick = () => {
      const title = root.querySelector("#mf-title").value.trim();
      if (!title) return toast("Bitte Titel angeben");
      state.maintenance.push({
        id: uid(),
        vehicleId: v.id,
        dateIso: root.querySelector("#mf-date").value || isoDate(),
        category: root.querySelector("#mf-cat").value,
        title,
        costEur: Number(root.querySelector("#mf-cost").value) || 0,
        odometerKm: Number(root.querySelector("#mf-odo").value) || 0,
        nextDueDateIso: root.querySelector("#mf-ndate").value || null,
        nextDueOdometerKm: Number(root.querySelector("#mf-nodo").value) || null,
      });
      persist();
      scheduleLocalReminders();
      closeModal();
      render();
      toast("Wartung gespeichert");
    };
  });
}

function openTripModal(v) {
  openModal(`
    <h3 style="margin:0 0 12px">Fahrt im Fahrtenbuch erfassen</h3>
    <div class="field-grid">
      <div class="field"><label>Datum</label><input id="tf-date" type="date" value="${isoDate()}" /></div>
      <div class="field"><label>Zweck</label><select id="tf-purp">${Object.values(TRIP_PURPOSES).map((p) => `<option value="${p.id}">${esc(p.label)}</option>`).join("")}</select></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Startort</label><input id="tf-start" placeholder="Zuhause" /></div>
      <div class="field"><label>Zielort</label><input id="tf-end" placeholder="Büro" /></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Distanz (km)</label><input id="tf-km" type="number" value="25" /></div>
      <div class="field"><label>Notiz</label><input id="tf-note" /></div>
    </div>
    <div class="row" style="margin-top:12px">
      <button class="btn" id="m-cancel">Abbrechen</button>
      <button class="btn btn-primary" id="m-save">Speichern</button>
    </div>
  `, (root) => {
    root.querySelector("#m-cancel").onclick = closeModal;
    root.querySelector("#m-save").onclick = () => {
      const km = Number(root.querySelector("#tf-km").value);
      if (!(km > 0)) return toast("Bitte Distanz > 0 eingeben");
      state.trips.push({
        id: uid(),
        vehicleId: v.id,
        dateIso: root.querySelector("#tf-date").value || isoDate(),
        purpose: root.querySelector("#tf-purp").value,
        startPlace: root.querySelector("#tf-start").value.trim(),
        endPlace: root.querySelector("#tf-end").value.trim(),
        distanceKm: km,
        note: root.querySelector("#tf-note").value.trim(),
      });
      persist();
      closeModal();
      render();
      toast("Fahrt gespeichert");
    };
  });
}

function openVaultExportModal() {
  openModal(`
    <h3 style="margin:0 0 8px">Verschlüsseltes Tresor-Backup</h3>
    <p class="topbar-sub" style="margin:0 0 12px">AES-256-GCM + PBKDF2-SHA256 (120.000 Runden), 100 % kompatibel zu TankPilot Android (TANKPILOT_VAULT_V1).</p>
    <div class="field"><label>Passwort (mind. 6 Zeichen)</label><input id="vp-pw" type="password" /></div>
    <div class="row">
      <button class="btn" id="m-cancel">Abbrechen</button>
      <button class="btn btn-primary" id="m-go">Verschlüsseln & Teilen</button>
    </div>
  `, (root) => {
    root.querySelector("#m-cancel").onclick = closeModal;
    root.querySelector("#m-go").onclick = async () => {
      const pw = root.querySelector("#vp-pw").value;
      try {
        const enc = await encryptBackup(state, pw);
        closeModal();
        await shareTextFile(`TankPilot-Tresor-${isoDate()}.tpvault`, enc, "TankPilot Tresor-Backup");
      } catch (err) { toast(err.message); }
    };
  });
}

function openImportModal() {
  openModal(`
    <h3 style="margin:0 0 8px">Backup / Tresor wiederherstellen</h3>
    <div class="field"><label>Backup-Datei (.json / .tpvault) wählen</label><input id="imp-file" type="file" accept=".json,.tpvault,.txt" /></div>
    <div class="field"><label>Passwort (nur bei verschlüsseltem Tresor)</label><input id="imp-pw" type="password" /></div>
    <div class="row">
      <button class="btn" id="m-cancel">Abbrechen</button>
      <button class="btn btn-primary" id="m-go">Importieren</button>
    </div>
  `, (root) => {
    root.querySelector("#m-cancel").onclick = closeModal;
    root.querySelector("#m-go").onclick = async () => {
      const file = root.querySelector("#imp-file").files?.[0];
      if (!file) return toast("Bitte Backup-Datei wählen");
      const text = await file.text();
      try {
        const data = isEncryptedBackup(text)
          ? await decryptBackup(text, root.querySelector("#imp-pw").value)
          : importPlainJson(text);
        state.vehicles = data.vehicles || [];
        state.fuelEntries = data.fuelEntries || [];
        state.maintenance = data.maintenance || [];
        state.trips = data.trips || [];
        state.checklistItems = data.checklistItems || [];
        state.settings.activeVehicleId = state.vehicles[0]?.id || null;
        persist();
        closeModal();
        render();
        toast("Backup erfolgreich wiederhergestellt");
      } catch { toast("Import fehlgeschlagen (Format oder Passwort prüfen)"); }
    };
  });
}

function openPinModal() {
  openModal(`
    <h3 style="margin:0 0 8px">App-PIN konfigurieren</h3>
    <div class="field"><label>Neue PIN (leer lassen zum Deaktivieren)</label><input id="pin-new" type="password" inputmode="numeric" placeholder="4–8 Ziffern" /></div>
    <div class="row">
      <button class="btn" id="m-cancel">Abbrechen</button>
      <button class="btn btn-primary" id="m-save">Speichern</button>
    </div>
  `, (root) => {
    root.querySelector("#m-cancel").onclick = closeModal;
    root.querySelector("#m-save").onclick = () => {
      const val = root.querySelector("#pin-new").value.trim();
      state.settings.pinHash = val ? hashPin(val) : null;
      persist();
      closeModal();
      render();
      toast(val ? "PIN aktiviert" : "PIN deaktiviert");
    };
  });
}

// =========================================================================
// Event Binding & Render Loop
// =========================================================================

function bindEvents(v) {
  document.querySelectorAll("[data-tab]").forEach((b) => {
    b.onclick = () => { tab = b.dataset.tab; render(); };
  });
  document.querySelectorAll("[data-vid]").forEach((b) => {
    b.onclick = () => { state.settings.activeVehicleId = b.dataset.vid; persist(); render(); };
  });
  const addVChip = document.getElementById("add-veh-chip");
  if (addVChip) addVChip.onclick = () => openVehicleModal();
  const emptyAdd = document.getElementById("empty-add-v");
  if (emptyAdd) emptyAdd.onclick = () => openVehicleModal();

  const ctaRef = document.getElementById("cta-refuel");
  if (ctaRef && v) ctaRef.onclick = () => openFuelModal(v);
  const ctaScan = document.getElementById("cta-scan");
  if (ctaScan && v) ctaScan.onclick = () => runReceiptOcrFlow(v);

  const fs = document.getElementById("fuel-search");
  if (fs) fs.oninput = (e) => { fuelQuery = e.target.value; render(); };
  const addFuel = document.getElementById("add-fuel-btn");
  if (addFuel && v) addFuel.onclick = () => openFuelModal(v);
  const scanFuel = document.getElementById("scan-fuel-btn");
  if (scanFuel && v) scanFuel.onclick = () => runReceiptOcrFlow(v);

  document.querySelectorAll("[data-edit-fuel]").forEach((b) => {
    b.onclick = () => {
      const found = state.fuelEntries.find((x) => x.id === b.dataset.editFuel);
      if (found && v) openFuelModal(v, found);
    };
  });
  document.querySelectorAll("[data-del-fuel]").forEach((b) => {
    b.onclick = () => {
      state.fuelEntries = state.fuelEntries.filter((x) => x.id !== b.dataset.delFuel);
      persist(); render(); toast("Eintrag gelöscht");
    };
  });

  document.querySelectorAll("[data-msub]").forEach((b) => {
    b.onclick = () => { maintSubTab = b.dataset.msub; render(); };
  });
  const addM = document.getElementById("add-maint-btn");
  if (addM && v) addM.onclick = () => openMaintModal(v);
  document.querySelectorAll("[data-del-maint]").forEach((b) => {
    b.onclick = () => { state.maintenance = state.maintenance.filter((x) => x.id !== b.dataset.delMaint); persist(); render(); };
  });
  const addT = document.getElementById("add-trip-btn");
  if (addT && v) addT.onclick = () => openTripModal(v);
  document.querySelectorAll("[data-del-trip]").forEach((b) => {
    b.onclick = () => { state.trips = state.trips.filter((x) => x.id !== b.dataset.delTrip); persist(); render(); };
  });
  document.querySelectorAll("[data-tpl-check]").forEach((b) => {
    b.onclick = () => {
      const tpl = CHECKLIST_TEMPLATES.find((t) => t.id === b.dataset.tplCheck);
      if (!tpl || !v) return;
      for (const text of tpl.items) {
        state.checklistItems.push({ id: uid(), vehicleId: v.id, groupTitle: tpl.title, text, done: false });
      }
      persist(); render(); toast(`${tpl.title} hinzugefügt`);
    };
  });
  document.querySelectorAll("[data-toggle-check]").forEach((el) => {
    el.onchange = () => {
      const item = state.checklistItems.find((c) => c.id === el.dataset.toggleCheck);
      if (item) { item.done = el.checked; persist(); render(); }
    };
  });
  document.querySelectorAll("[data-del-check]").forEach((b) => {
    b.onclick = () => { state.checklistItems = state.checklistItems.filter((c) => c.id !== b.dataset.delCheck); persist(); render(); };
  });

  document.querySelectorAll("[data-sim]").forEach((b) => {
    b.onclick = () => { simTab = b.dataset.sim; render(); };
  });
  const simCard = document.getElementById("sim-card");
  if (simCard) {
    simCard.addEventListener("input", () => {
      const dtId = simCard.dataset.dt;
      const out = document.getElementById("sim-out");
      if (!out) return;
      if (simTab === "trip") {
        const r = simulateTrip({
          distanceKm: Number(document.getElementById("s-dist").value),
          consumptionPer100: Number(document.getElementById("s-cons").value),
          pricePerUnit: Number(document.getElementById("s-price").value),
          drivetrain: dtId,
          passengers: Number(document.getElementById("s-pax").value),
          tollsEur: Number(document.getElementById("s-toll").value),
        });
        out.innerHTML = `
          <div class="kpi-box"><div class="kpi-label">Gesamtkosten</div><div class="kpi-val">${formatEur(r.totalCostEur)}</div></div>
          <div class="kpi-box"><div class="kpi-label">Pro Person</div><div class="kpi-val">${formatEur(r.costPerPersonEur)}</div></div>
          <div class="kpi-box"><div class="kpi-label">Bedarf</div><div class="kpi-val">${formatDe(r.energyNeeded, 1)} ${drivetrainInfo(dtId).unit}</div></div>
          <div class="kpi-box"><div class="kpi-label">CO₂</div><div class="kpi-val">${Math.round(r.co2Kg)} kg</div></div>`;
      } else if (simTab === "ev") {
        const r = compareEvVsIce({
          annualKm: Number(document.getElementById("e-km").value),
          iceConsumptionL100: Number(document.getElementById("e-ice").value),
          fuelPriceEur: Number(document.getElementById("e-fp").value),
          evConsumptionKwh100: Number(document.getElementById("e-ev").value),
          electricityPriceEur: Number(document.getElementById("e-ep").value),
        });
        out.innerHTML = `
          <div class="kpi-box"><div class="kpi-label">Ersparnis / Jahr</div><div class="kpi-val" style="color:var(--good)">${formatEur(r.annualSavingsEur)}</div></div>
          <div class="kpi-box"><div class="kpi-label">5 Jahre Ersparnis</div><div class="kpi-val">${formatEur(r.fiveYearSavingsEur)}</div></div>
          <div class="kpi-box"><div class="kpi-label">Verbrenner / Jahr</div><div class="kpi-val">${formatEur(r.iceAnnualCostEur)}</div></div>
          <div class="kpi-box"><div class="kpi-label">CO₂-Ersparnis / Jahr</div><div class="kpi-val">${Math.round(r.co2SavingsKgPerYear)} kg</div></div>`;
      } else if (simTab === "eco") {
        const r = simulateEcoSavings({
          annualKm: Number(document.getElementById("ec-km").value),
          currentConsumption: Number(document.getElementById("ec-cur").value),
          targetReductionPercent: Number(document.getElementById("ec-pct").value),
          pricePerUnit: Number(document.getElementById("ec-pr").value),
          drivetrain: dtId,
        });
        out.innerHTML = `
          <div class="kpi-box"><div class="kpi-label">Ziel-Verbrauch</div><div class="kpi-val">${formatDe(r.improvedConsumption, 2)}</div></div>
          <div class="kpi-box"><div class="kpi-label">Ersparnis / Jahr</div><div class="kpi-val" style="color:var(--good)">${formatEur(r.savedEurPerYear)}</div></div>
          <div class="kpi-box"><div class="kpi-label">CO₂ gespart</div><div class="kpi-val">${Math.round(r.savedCo2KgPerYear)} kg</div></div>`;
      } else {
        const r = simulateCommute({
          oneWayKm: Number(document.getElementById("cm-km").value),
          workDaysPerYear: Number(document.getElementById("cm-days").value),
          consumptionPer100: Number(document.getElementById("cm-cons").value),
          pricePerUnit: Number(document.getElementById("cm-pr").value),
        });
        out.innerHTML = `
          <div class="kpi-box"><div class="kpi-label">Pendler-km / Jahr</div><div class="kpi-val">${r.annualCommuteKm.toLocaleString("de-DE")} km</div></div>
          <div class="kpi-box"><div class="kpi-label">Spritkosten / Jahr</div><div class="kpi-val">${formatEur(r.annualFuelCostEur)}</div></div>
          <div class="kpi-box"><div class="kpi-label">Pendlerpauschale (DE)</div><div class="kpi-val" style="color:var(--good)">${formatEur(r.pendlerPauschaleEur)}</div></div>`;
      }
    });
  }

  document.querySelectorAll("[data-edit-veh]").forEach((b) => {
    b.onclick = () => {
      const found = state.vehicles.find((x) => x.id === b.dataset.editVeh);
      if (found) openVehicleModal(found);
    };
  });
  document.querySelectorAll("[data-del-veh]").forEach((b) => {
    b.onclick = () => {
      const id = b.dataset.delVeh;
      state.vehicles = state.vehicles.filter((x) => x.id !== id);
      state.fuelEntries = state.fuelEntries.filter((x) => x.vehicleId !== id);
      state.maintenance = state.maintenance.filter((x) => x.vehicleId !== id);
      state.trips = state.trips.filter((x) => x.vehicleId !== id);
      state.checklistItems = state.checklistItems.filter((x) => x.vehicleId !== id);
      persist(); render(); toast("Fahrzeug gelöscht");
    };
  });
  const moreAddV = document.getElementById("more-add-veh");
  if (moreAddV) moreAddV.onclick = () => openVehicleModal();

  const expCsv = document.getElementById("exp-csv");
  if (expCsv && v) expCsv.onclick = () => shareTextFile(`TankPilot-${v.name}-${isoDate()}.csv`, buildFuelCsv(v, vehicleFuel(v.id)), "TankPilot CSV-Export");
  const expTxt = document.getElementById("exp-txt");
  if (expTxt && v) expTxt.onclick = () => {
    const stats = computeVehicleStats(v, vehicleFuel(v.id), vehicleMaint(v.id));
    shareTextFile(`TankPilot-Bericht-${v.name}.txt`, buildPlainTextSummary(v, stats), "TankPilot Fahrzeugbericht");
  };
  const expJson = document.getElementById("exp-json");
  if (expJson) expJson.onclick = () => shareTextFile(`TankPilot-Backup-${isoDate()}.json`, exportPlainJson(state), "TankPilot Backup");
  const expVault = document.getElementById("exp-vault");
  if (expVault) expVault.onclick = () => openVaultExportModal();
  const impBtn = document.getElementById("imp-backup");
  if (impBtn) impBtn.onclick = () => openImportModal();

  const pinBtn = document.getElementById("set-pin-btn");
  if (pinBtn) pinBtn.onclick = () => openPinModal();
  const togBio = document.getElementById("tog-bio");
  if (togBio) togBio.onchange = () => { state.settings.biometricsEnabled = togBio.checked; persist(); };
  const togPriv = document.getElementById("tog-priv");
  if (togPriv) togPriv.onchange = () => {
    state.settings.privacyScreen = togPriv.checked;
    persist();
    TankNative?.setPrivacy?.({ on: togPriv.checked }).catch(() => {});
  };
  const togRem = document.getElementById("tog-rem");
  if (togRem) togRem.onchange = () => { state.settings.remindersEnabled = togRem.checked; persist(); scheduleLocalReminders(); };
  document.querySelectorAll("[data-accent]").forEach((b) => {
    b.onclick = () => { state.settings.accentTheme = b.dataset.accent; persist(); applyTheme(); render(); };
  });
  const demoBtn = document.getElementById("load-demo-btn");
  if (demoBtn) demoBtn.onclick = () => { state = createDemoData(); persist(); render(); toast("Demo-Garage geladen"); };
  const wipeBtn = document.getElementById("wipe-all-btn");
  if (wipeBtn) wipeBtn.onclick = () => { resetState(); state = loadState(); render(); toast("Alle Daten gelöscht"); };
}

function render() {
  applyTheme();
  if (locked && state.settings.pinHash) return renderLock();
  if (!state.settings.onboardingDone && !state.vehicles.length) return renderOnboarding();

  const v = activeVehicle();
  const titles = { cockpit: "TankPilot Cockpit", fuel: "Tankbuch", maint: "Wartung & Fahrten", analysis: "Analyse & Rechner", more: "Mehr & Tresor" };
  let content = "";
  if (tab === "cockpit") content = renderCockpit(v);
  else if (tab === "fuel") content = renderFuelBook(v);
  else if (tab === "maint") content = renderMaintenance(v);
  else if (tab === "analysis") content = renderAnalysis(v);
  else content = renderMore(v);

  document.getElementById("app").innerHTML = `
    <div class="topbar">
      <div>
        <h1>${titles[tab]}</h1>
        <div class="topbar-sub">100 % offline · ${v ? esc(v.name) : "Garage"}</div>
      </div>
      ${v ? `<button class="btn btn-primary btn-sm" id="top-quick-add">+ Tanken</button>` : ""}
    </div>
    <div class="content">${content}</div>
    <nav class="tabbar">
      <button class="tab-btn ${tab === "cockpit" ? "active" : ""}" data-tab="cockpit"><span class="tab-icon">🧭</span>Cockpit</button>
      <button class="tab-btn ${tab === "fuel" ? "active" : ""}" data-tab="fuel"><span class="tab-icon">⛽</span>Tankbuch</button>
      <button class="tab-btn ${tab === "maint" ? "active" : ""}" data-tab="maint"><span class="tab-icon">🔧</span>Wartung</button>
      <button class="tab-btn ${tab === "analysis" ? "active" : ""}" data-tab="analysis"><span class="tab-icon">📊</span>Analyse</button>
      <button class="tab-btn ${tab === "more" ? "active" : ""}" data-tab="more"><span class="tab-icon">⚙️</span>Mehr</button>
    </nav>
  `;
  const qa = document.getElementById("top-quick-add");
  if (qa && v) qa.onclick = () => openFuelModal(v);
  bindEvents(v);
}

(async function init() {
  try {
    if (TankNative?.features) nativeFeatures = await TankNative.features();
    if (state.settings.privacyScreen) TankNative?.setPrivacy?.({ on: true }).catch(() => {});
  } catch {}
  render();
})();
