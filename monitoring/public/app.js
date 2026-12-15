const API = "";
const $ = (id) => document.getElementById(id);
const events = [];
const serviceIcons = { web: "▣", auth: "◉", account: "▤", transition: "⇄", notification: "✉" };
const serviceNames = { web: "Web Client", auth: "Auth Service", account: "Account Service", transition: "Transition Service", notification: "Notification Service" };
let source;
let services = [];

function time(value) {
  return value ? new Date(value).toLocaleTimeString([], { hour12: false }) : "—";
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function renderServices(items) {
  services = Array.isArray(items) ? items : [];
  const online = services.filter((item) => item.status === "online").length;
  $("onlineCount").textContent = `${online}/${services.length}`;
  $("serviceCount").textContent = online === services.length ? "All monitored ports reachable" : `${services.length - online} service(s) need attention`;
  $("checkedAt").textContent = `Updated ${new Date().toLocaleTimeString()}`;
  $("services").innerHTML = services.map((item) => `
    <article class="service-card">
      <div class="service-top"><span class="service-icon">${serviceIcons[item.id] || "•"}</span><span class="status ${item.status === "online" ? "online" : "offline"}">${escapeHtml(item.status.toUpperCase())}</span></div>
      <h3>${escapeHtml(item.name)}</h3>
      <div class="service-meta">PORT ${escapeHtml(item.port)}<span class="service-latency">${item.latencyMs == null ? "—" : escapeHtml(item.latencyMs + " ms")}</span></div>
    </article>`).join("") || '<div class="loading-state">No services are configured.</div>';
}
async function refreshServices() {
  try {
    const response = await fetch(API + "/api/services");
    if (!response.ok) throw new Error("Health request failed");
    const data = await response.json();
    renderServices(data.services);
  } catch { $("checkedAt").textContent = "Health check unavailable"; }
}
function addEvent(event) {
  if (!event?.service || !event?.event) return;
  if (event.id && events.some((item) => item.id === event.id)) return;
  events.unshift(event);
  if (events.length > 300) events.pop();
  renderEvents();
}
function isStarted(event) { return event.event === "request.started"; }
function isFailed(event) { return !isStarted(event) && Number(event.statusCode) >= 400; }
function eventDetail(event) {
  return [event.method, event.path, event.detail, event.durationMs == null ? "" : event.durationMs + " ms", event.requestId ? "ID " + String(event.requestId).slice(0, 12) : ""].filter(Boolean).join(" · ");
}
function filteredEvents() {
  const query = ($("eventSearch")?.value || "").trim().toLowerCase();
  const service = $("serviceFilter")?.value || "all";
  const status = $("statusFilter")?.value || "all";
  return events.filter((event) => {
    if (service !== "all" && event.service !== service) return false;
    if (status === "success" && (isStarted(event) || isFailed(event))) return false;
    if (status === "failed" && !isFailed(event)) return false;
    if (status === "started" && !isStarted(event)) return false;
    return !query || [event.service, serviceNames[event.service], event.event, event.method, event.path, event.detail, event.requestId, event.statusCode].join(" ").toLowerCase().includes(query);
  });
}
function eventMarkup(event) {
  const started = isStarted(event);
  const failed = isFailed(event);
  const kind = started ? "started" : failed ? "error" : "success";
  const label = started ? "STARTED" : event.statusCode ? String(event.statusCode) : "EVENT";
  return `<article class="event"><time class="event-time">${escapeHtml(time(event.timestamp))}</time><span class="event-marker ${kind}"></span><div><div class="event-title">${escapeHtml(serviceNames[event.service] || event.service)} <span style="color:#71849d;font-weight:500">/ ${escapeHtml(event.event)}</span></div><div class="event-detail">${escapeHtml(eventDetail(event))}</div></div><span class="event-badge ${kind}">${escapeHtml(label)}</span></article>`;
}
function renderEvents() {
  const completed = events.filter((event) => event.event === "request.completed");
  const failed = completed.filter((event) => Number(event.statusCode) >= 400).length;
  const rate = completed.length ? Math.round(((completed.length - failed) / completed.length) * 100) : null;
  $("requestCount").textContent = completed.length.toLocaleString();
  $("failedCount").textContent = failed.toLocaleString();
  $("failureRate").textContent = completed.length ? `${Math.round((failed / completed.length) * 100)}% failure rate` : "No completed requests captured yet";
  $("successRate").textContent = rate == null ? "—" : rate + "%";
  $("lastActivity").textContent = events.length ? time(events[0].timestamp) : "—";
  const visible = filteredEvents();
  $("visibleCount").textContent = visible.length.toLocaleString();
  $("events").innerHTML = visible.length ? visible.map(eventMarkup).join("") : '<div class="loading-state">No events match these filters.</div>';
  $("recentActivity").innerHTML = events.length ? events.slice(0, 4).map((event) => `<div class="recent-item"><span class="recent-dot ${isFailed(event) ? "error" : ""}"></span><div><div class="recent-title">${escapeHtml(serviceNames[event.service] || event.service)} · ${escapeHtml(event.event)}</div><div class="recent-detail">${escapeHtml(eventDetail(event))}</div></div><time class="recent-time">${escapeHtml(time(event.timestamp))}</time></div>`).join("") : '<div class="loading-state">No events have been received yet.</div>';
}
async function loadHistory() {
  try {
    const response = await fetch(API + "/api/events");
    if (!response.ok) throw new Error("History request failed");
    const data = await response.json();
    (data.events || []).forEach((event) => { if (!event.id || !events.some((item) => item.id === event.id)) events.push(event); });
    events.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    if (events.length > 300) events.length = 300;
    renderEvents();
  } catch { $("events").innerHTML = '<div class="loading-state">Could not load event history. Check that the monitoring server is running.</div>'; }
}
function connectStream() {
  if (source) source.close();
  source = new EventSource(API + "/api/stream");
  source.onopen = () => {
    $("streamStatus").textContent = "CONNECTED";
    $("streamStatus").classList.remove("down");
    $("streamSummary").textContent = "Connected";
  };
  source.onmessage = (message) => {
    try { const event = JSON.parse(message.data); if (event.service) addEvent(event); } catch {}
  };
  source.onerror = () => {
    $("streamStatus").textContent = "RECONNECTING";
    $("streamStatus").classList.add("down");
    $("streamSummary").textContent = "Reconnecting";
  };
}
async function loadTestInventory() {
  try {
    const response = await fetch(API + "/api/test-suites");
    if (!response.ok) throw new Error("Test inventory unavailable");
    const data = await response.json();
    const suites = data.suites || [];
    const planned = data.planned || [];
    $("automatedCount").textContent = suites.reduce((total, suite) => total + suite.testCases, 0);
    $("suiteCount").textContent = suites.length;
    $("plannedCount").textContent = planned.length;
    $("latestRun").textContent = data.latestRun || "Not reported";
    $("testSuites").innerHTML = suites.map((suite) => `<article class="suite-row"><span class="suite-icon">✓</span><div><div class="suite-name">${escapeHtml(suite.name)}</div><div class="suite-description">${escapeHtml(suite.description)}</div></div><div class="suite-meta"><div class="suite-count">${escapeHtml(suite.testCases)} TEST CASES</div><div class="suite-status">AUTOMATED</div></div></article>`).join("") || '<div class="loading-state">No automated suites have been registered.</div>';
    $("plannedTests").innerHTML = planned.map((item) => `<article class="planned-card"><b>${escapeHtml(item.name)}</b><p>${escapeHtml(item.description)}</p><span>PLANNED · NOT AUTOMATED</span></article>`).join("");
  } catch {
    $("testSuites").innerHTML = '<div class="loading-state">Could not load test inventory.</div>';
  }
}
function updateNavigation() {
  const hash = location.hash || "#overview";
  const page = hash === "#timeline" ? "ACTIVITY STREAM" : hash === "#tests" ? "TESTING CENTER" : "OVERVIEW";
  $("pageName").textContent = page;
  document.querySelectorAll(".nav-link").forEach((link) => link.classList.toggle("active", link.getAttribute("href") === hash));
  document.querySelectorAll(".page-section").forEach((section) => section.classList.toggle("current", "#" + section.id === hash));
}
$("clearBtn").addEventListener("click", () => { events.length = 0; renderEvents(); });
$("refreshBtn").addEventListener("click", refreshServices);
["eventSearch", "serviceFilter", "statusFilter"].forEach((id) => $(id).addEventListener("input", renderEvents));
$("copyTestCommand").addEventListener("click", async () => {
  const command = "cd transition && npm test";
  try { await navigator.clipboard.writeText(command); $("copyFeedback").textContent = "Command copied. Paste it into your terminal."; }
  catch { $("copyFeedback").textContent = "Copy is unavailable. Select the command above and copy it."; }
});
function tick() { $("clock").textContent = new Date().toLocaleTimeString([], { hour12: false }); }
tick(); setInterval(tick, 1000);
window.addEventListener("hashchange", updateNavigation);
updateNavigation();
loadHistory().then(connectStream);
loadTestInventory();
refreshServices(); setInterval(refreshServices, 5000);
