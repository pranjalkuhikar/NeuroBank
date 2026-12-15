const API = "";
const $ = (id) => document.getElementById(id);
const events = [];
const serviceIcons = { web: "▣", mobile: "▯", auth: "◉", account: "▤", transition: "⇄", notification: "✉" };
const serviceNames = { web: "Web Client", mobile: "Mobile App", auth: "Auth Service", account: "Account Service", transition: "Transition Service", notification: "Notification Service" };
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
    $("latestRun").textContent = data.latestRun || "Not run yet";
    $("testSuites").innerHTML = suites.map((suite) => `
      <article class="suite-row">
        <span class="suite-icon">✓</span>
        <div><div class="suite-name">${escapeHtml(suite.name)}</div><div class="suite-description">${escapeHtml(suite.description)}</div></div>
        <div class="suite-meta"><div class="suite-count">${escapeHtml(suite.testCases)} TEST CASES</div><button class="suite-run-button" data-suite-id="${escapeHtml(suite.id)}">Run suite →</button></div>
      </article>`).join("") || '<div class="loading-state">No automated suites have been registered.</div>';
    $("plannedTests").innerHTML = planned.map((item) => `<article class="planned-card"><b>${escapeHtml(item.name)}</b><p>${escapeHtml(item.description)}</p><span>PLANNED · NOT AUTOMATED</span></article>`).join("");
  } catch {
    $("testSuites").innerHTML = '<div class="loading-state">Could not load test inventory.</div>';
  }
}
let selectedReport = null;
function renderReport(run) {
  selectedReport = run;
  const tests = Array.isArray(run.tests) ? run.tests : [];
  const passed = tests.filter((item) => item.status === "passed").length;
  const failed = tests.filter((item) => item.status === "failed").length;
  $("reportTotal").textContent = tests.length || run.totalTests || 0;
  $("reportPassed").textContent = tests.length ? passed : (run.passed || 0);
  $("reportFailed").textContent = tests.length ? failed : (run.failed || 0);
  $("reportDuration").textContent = run.durationMs == null ? "—" : (run.durationMs / 1000).toFixed(2) + "s";
  $("reportRunLabel").textContent = run.suiteId === "all" ? "All test suites" : run.suiteId;
  $("reportTitle").textContent = run.suiteId === "all" ? "All test suites" : run.suiteId;
  $("reportSubtitle").textContent = `${String(run.status || "unknown").toUpperCase()} · Started ${new Date(run.startedAt).toLocaleString()}`;
  renderReportCases();
  $("reportOutput").textContent = run.output || "No runner output was recorded.";
}
function renderReportCases() {
  if (!selectedReport) return;
  const tests = Array.isArray(selectedReport.tests) ? selectedReport.tests : [];
  const filter = $("reportFilter").value;
  const visible = tests.filter((item) => filter === "all" || item.status === filter);
  $("reportCases").innerHTML = visible.length ? visible.map((item, index) => `
    <article class="report-case ${escapeHtml(item.status)}"><span class="report-case-status">${item.status === "passed" ? "✓" : "✕"}</span>
    <div class="report-case-main"><b>${escapeHtml(item.name)}</b><small>CASE ${index + 1}</small>${item.directive ? `<p>${escapeHtml(item.directive)}</p>` : ""}${item.details ? `<details class="report-case-details"><summary>Failure details</summary><pre>${escapeHtml(item.details)}</pre></details>` : ""}</div>
    <span class="report-case-badge ${escapeHtml(item.status)}">${escapeHtml(item.status.toUpperCase())}</span></article>`).join("") : '<div class="loading-state">No individual test-case records are available for this run. Check the full runner output below.</div>';
}
function renderTestRun(run) {
  const status = run.status || "unknown";
  $("testRunStatus").textContent = status.toUpperCase();
  $("testRunStatus").classList.toggle("down", status === "failed" || status === "interrupted");
  $("testRunStatus").classList.toggle("neutral", status === "running");
  $("testRunSummary").textContent = status === "running"
    ? "Tests are running. This panel will update automatically."
    : `${status.toUpperCase()} · ${run.passed || 0} passed · ${run.failed || 0} failed · ${run.durationMs == null ? "—" : (run.durationMs / 1000).toFixed(2) + "s"}`;
  $("testRunOutput").textContent = run.output || (status === "running" ? "Waiting for test output…" : "No output was recorded.");
  renderReport(run);
}
async function loadTestHistory() {
  try {
    const response = await fetch(API + "/api/test-runs");
    if (!response.ok) throw new Error("History unavailable");
    const data = await response.json();
    const runs = data.runs || [];
    $("testHistory").innerHTML = runs.length ? runs.map((run) => `
      <button class="history-row" data-run-id="${escapeHtml(run.id)}">
        <span class="history-state ${escapeHtml(run.status)}"></span>
        <span class="history-main"><b>${escapeHtml(run.suiteId === "all" ? "All test suites" : run.suiteId)}</b><small>${escapeHtml(new Date(run.startedAt).toLocaleString())}</small></span>
        <span class="history-result">${escapeHtml(run.status)}<small>${run.passed || 0} passed · ${run.failed || 0} failed</small></span>
        <span class="history-duration">${run.durationMs == null ? "—" : (run.durationMs / 1000).toFixed(2) + "s"}</span>
      </button>`).join("") : '<div class="loading-state">No test runs yet. Start your first run above.</div>';
    if (runs[0]) $("latestRun").textContent = runs[0].status;
  } catch {
    $("testHistory").innerHTML = '<div class="loading-state">Could not load test history.</div>';
  }
}
async function viewTestRun(runId) {
  const response = await fetch(API + "/api/test-runs/" + encodeURIComponent(runId));
  if (!response.ok) return;
  const data = await response.json();
  renderTestRun(data.run);
  location.hash = "#reports";
}
async function runTests(suiteId = "all") {
  $("runAllTests").disabled = true;
  $("runAllTests").textContent = "Running…";
  $("testRunStatus").textContent = "STARTING";
  try {
    const response = await fetch(API + "/api/test-runs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ suiteId }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not start tests");
    renderTestRun(data.run);
    await loadTestHistory();
    pollTestRun(data.run.id);
  } catch (error) {
    $("testRunSummary").textContent = error.message;
    $("testRunStatus").textContent = "ERROR";
    $("testRunStatus").classList.add("down");
    $("runAllTests").disabled = false;
    $("runAllTests").textContent = "▶ Run all tests";
  }
}
async function pollTestRun(runId) {
  try {
    const response = await fetch(API + "/api/test-runs/" + encodeURIComponent(runId));
    if (!response.ok) throw new Error("Could not read test result");
    const data = await response.json();
    renderTestRun(data.run);
    await loadTestHistory();
    if (data.run.status === "running") {
      window.setTimeout(() => pollTestRun(runId), 1200);
    } else {
      $("runAllTests").disabled = false;
      $("runAllTests").textContent = "▶ Run all tests";
      await loadTestInventory();
    }
  } catch (error) {
    $("testRunSummary").textContent = error.message;
    $("runAllTests").disabled = false;
    $("runAllTests").textContent = "▶ Run all tests";
  }
}
function updateNavigation() {
  const hash = location.hash || "#overview";
  const page = hash === "#timeline" ? "ACTIVITY STREAM" : hash === "#tests" ? "TESTING CENTER" : hash === "#reports" ? "TEST REPORTS" : "OVERVIEW";
  $("pageName").textContent = page;
  document.querySelectorAll(".nav-link").forEach((link) => link.classList.toggle("active", link.getAttribute("href") === hash));
  document.querySelectorAll(".page-section").forEach((section) => section.classList.toggle("current", "#" + section.id === hash));
}
$("clearBtn").addEventListener("click", () => { events.length = 0; renderEvents(); });
$("refreshBtn").addEventListener("click", refreshServices);
["eventSearch", "serviceFilter", "statusFilter"].forEach((id) => $(id).addEventListener("input", renderEvents));

$("runAllTests").addEventListener("click", () => runTests("all"));
$("testSuites").addEventListener("click", (event) => {
  const button = event.target.closest("[data-suite-id]");
  if (button) runTests(button.dataset.suiteId);
});
$("testHistory").addEventListener("click", (event) => {
  const button = event.target.closest("[data-run-id]");
  if (button) viewTestRun(button.dataset.runId);
});
$("refreshTestHistory").addEventListener("click", loadTestHistory);
$("refreshReports").addEventListener("click", async () => { await loadTestHistory(); if (selectedReport?.id) await viewTestRun(selectedReport.id); });
$("reportFilter").addEventListener("change", renderReportCases);

function tick() { $("clock").textContent = new Date().toLocaleTimeString([], { hour12: false }); }
tick(); setInterval(tick, 1000);
window.addEventListener("hashchange", updateNavigation);
updateNavigation();
loadHistory().then(connectStream);
loadTestInventory();
refreshServices(); setInterval(refreshServices, 5000);
