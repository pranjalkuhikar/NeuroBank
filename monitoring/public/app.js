const API = "";
const $ = (id) => document.getElementById(id);
const events = [];
const serviceIcons = { web: "▣", auth: "◉", account: "▤", transition: "⇄", notification: "✉" };
const serviceNames = { web: "Web Client", auth: "Auth Service", account: "Account Service", transition: "Transition Service", notification: "Notification Service" };
let source;

function time(value) {
  return new Date(value).toLocaleTimeString([], { hour12: false });
}
function renderServices(items) {
  const online = items.filter((item) => item.status === "online").length;
  $("onlineCount").textContent = `${online}/${items.length}`;
  $("serviceCount").textContent = online === items.length ? "All monitored ports reachable" : `${items.length - online} service(s) not reachable`;
  $("checkedAt").textContent = `Last checked ${new Date().toLocaleTimeString()}`;
  $("services").innerHTML = items.map((item) => `
    <article class="service-card">
      <div class="service-top"><span class="service-icon">${serviceIcons[item.id] || "•"}</span><span class="status ${item.status}">${item.status.toUpperCase()}</span></div>
      <h3>${item.name}</h3>
      <div class="service-meta">:${item.port}<span class="service-latency">${item.latencyMs == null ? "—" : item.latencyMs + " ms"}</span></div>
    </article>`).join("");
}
async function refreshServices() {
  try {
    const response = await fetch(API + "/api/services");
    const data = await response.json();
    renderServices(data.services);
  } catch { $("checkedAt").textContent = "Health check unavailable"; }
}
function addEvent(event) {
  if (!event.service || !event.event) return;
  events.unshift(event);
  if (events.length > 150) events.pop();
  renderEvents();
}
function renderEvents() {
  $("requestCount").textContent = events.filter((e) => e.event === "request.completed").length;
  $("failedCount").textContent = events.filter((e) => e.event === "request.completed" && e.statusCode >= 400).length;
  $("lastActivity").textContent = events.length ? time(events[0].timestamp) : "—";
  $("events").innerHTML = events.length ? events.map((event) => {
    const failed = event.statusCode >= 400;
    const started = event.event === "request.started";
    const marker = started ? "" : failed ? "error" : "success";
    const label = started ? "STARTED" : event.statusCode ? String(event.statusCode) : "EVENT";
    const detail = [event.method, event.path, event.detail, event.durationMs == null ? "" : event.durationMs + " ms", event.requestId ? "ID " + event.requestId.slice(0, 8) : ""].filter(Boolean).join(" · ");
    return `<div class="event"><time class="event-time">${time(event.timestamp)}</time><span class="event-marker ${marker}"></span><div><div class="event-title">${serviceNames[event.service] || event.service} <span style="color:#7d8ea6;font-weight:400">/ ${event.event}</span></div><div class="event-detail">${escapeHtml(detail)}</div></div><span class="event-badge">${label}</span></div>`;
  }).join("") : '<div class="empty">Waiting for service activity… Make a request in NeuroBank to see it here.</div>';
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
async function loadHistory() {
  try {
    const response = await fetch(API + "/api/events");
    const data = await response.json();
    [...data.events].reverse().forEach(addEvent);
  } catch {}
}
function connectStream() {
  if (source) source.close();
  source = new EventSource(API + "/api/stream");
  source.onopen = () => { $("streamStatus").textContent = "CONNECTED"; $("streamStatus").classList.remove("down"); };
  source.onmessage = (message) => {
    try { const event = JSON.parse(message.data); if (event.service) addEvent(event); } catch {}
  };
  source.onerror = () => { $("streamStatus").textContent = "RECONNECTING"; $("streamStatus").classList.add("down"); };
}
$("clearBtn").addEventListener("click", async () => {
  events.length = 0;
  renderEvents();
});
function tick() { $("clock").textContent = new Date().toLocaleTimeString([], { hour12: false }); }
tick(); setInterval(tick, 1000);
loadHistory().then(connectStream);
refreshServices(); setInterval(refreshServices, 5000);
