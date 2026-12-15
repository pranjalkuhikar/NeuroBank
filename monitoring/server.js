import http from "node:http";
import net from "node:net";
import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.MONITOR_PORT || 5190);
const HISTORY_LIMIT = 300;
const events = [];
const clients = new Set();
const services = [
  { id: "web", name: "Web Client", host: "127.0.0.1", port: 5173, kind: "app" },
  { id: "auth", name: "Auth Service", host: "127.0.0.1", port: 3001, kind: "service" },
  { id: "account", name: "Account Service", host: "127.0.0.1", port: 3003, kind: "service" },
  { id: "transition", name: "Transition Service", host: "127.0.0.1", port: 3004, kind: "service" },
  { id: "notification", name: "Notification Service", host: "127.0.0.1", port: 3005, kind: "service" },
];

function send(res, status, data, headers = {}) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", ...headers });
  res.end(JSON.stringify(data));
}

function broadcast(event) {
  events.push(event);
  if (events.length > HISTORY_LIMIT) events.shift();
  const payload = `data: ${JSON.stringify(event)}\\n\\n`;
  for (const client of clients) client.write(payload);
}

function probe(service) {
  return new Promise((resolve) => {
    const started = Date.now();
    const socket = net.createConnection({ host: service.host, port: service.port });
    const finish = (online) => {
      socket.destroy();
      resolve({ ...service, status: online ? "online" : "offline", latencyMs: online ? Date.now() - started : null, checkedAt: new Date().toISOString() });
    };
    socket.setTimeout(900);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

async function serveStatic(res, file, type) {
  try {
    const body = await readFile(path.join(__dirname, "public", file));
    res.writeHead(200, { "content-type": type, "cache-control": "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404); res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, { status: "ok", service: "neurobank-monitoring", timestamp: new Date().toISOString() });
  }

  if (req.method === "GET" && url.pathname === "/api/services") {
    const results = await Promise.all(services.map(probe));
    return send(res, 200, { services: results, checkedAt: new Date().toISOString() });
  }

  if (req.method === "GET" && url.pathname === "/api/test-suites") {
    const testDirectory = path.resolve(__dirname, "..", "transition", "test");
    const testFiles = await readdir(testDirectory).catch(() => []);
    const suites = [];

    for (const file of testFiles.filter((name) => name.endsWith(".test.js"))) {
      const source = await readFile(path.join(testDirectory, file), "utf8").catch(() => "");
      const testCases = (source.match(/\\btest\\s*\\(/g) || []).length;
      if (testCases === 0) continue;
      suites.push({
        id: file,
        name: file.replace(/\\.test\\.js$/, "").replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase()),
        description: file === "transferRules.test.js"
          ? "Validates positive amount parsing and ledger balance calculations."
          : "Automated checks for transition service rules and data validation.",
        testCases,
        command: "cd transition && npm test",
        status: "automated",
      });
    }

    return send(res, 200, {
      latestRun: null,
      suites,
      planned: [
        { name: "API integration tests", description: "Exercise registration, login, account creation, funding and transfer endpoints against an isolated test database." },
        { name: "Insufficient funds & balance safety", description: "Verify rejected transfers do not create debit or credit ledger entries and balances never become negative." },
        { name: "Idempotency tests", description: "Verify retries do not process the same funding or transfer request twice." },
        { name: "End-to-end user journeys", description: "Test a complete customer journey through the web application." },
        { name: "Security tests", description: "Check protected routes, role permissions, invalid tokens and account ownership." },
      ],
    });
  }

  if (req.method === "GET" && url.pathname === "/api/events") {
    return send(res, 200, { events });
  }

  if (req.method === "POST" && url.pathname === "/api/events") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    if (raw.length > 16_384) return send(res, 413, { error: "Event payload too large" });
    let body;
    try { body = JSON.parse(raw || "{}"); } catch { return send(res, 400, { error: "Invalid JSON" }); }
    const allowed = new Set(["auth", "account", "transition", "notification", "web"]);
    if (!allowed.has(body.service) || typeof body.event !== "string") {
      return send(res, 400, { error: "A valid service and event are required" });
    }
    const event = {
      id: randomUUID(),
      requestId: String(body.requestId || randomUUID()).slice(0, 80),
      service: body.service,
      event: body.event.slice(0, 100),
      method: String(body.method || "").slice(0, 10),
      path: String(body.path || "").slice(0, 180),
      statusCode: Number.isFinite(body.statusCode) ? body.statusCode : null,
      durationMs: Number.isFinite(body.durationMs) ? body.durationMs : null,
      detail: String(body.detail || "").slice(0, 240),
      timestamp: new Date().toISOString(),
    };
    broadcast(event);
    return send(res, 202, { accepted: true, id: event.id });
  }

  if (req.method === "GET" && url.pathname === "/api/stream") {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive", "access-control-allow-origin": "*" });
    res.write(`data: ${JSON.stringify({ event: "stream.connected", timestamp: new Date().toISOString() })}\\n\\n`);
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }

  if (req.method === "GET" && url.pathname === "/") return serveStatic(res, "index.html", "text/html; charset=utf-8");
  if (req.method === "GET" && url.pathname === "/styles.css") return serveStatic(res, "styles.css", "text/css; charset=utf-8");
  if (req.method === "GET" && url.pathname === "/app.js") return serveStatic(res, "app.js", "text/javascript; charset=utf-8");
  send(res, 404, { error: "Not found" });
});

server.listen(PORT, "127.0.0.1", () => console.log(`NeuroBank Monitoring Dashboard running at http://localhost:${PORT}`));
