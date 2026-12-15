import http from "node:http";
import net from "node:net";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.MONITOR_PORT || 5190);
const HISTORY_LIMIT = 300;
const events = [];
const testRuns = [];
const TEST_HISTORY_LIMIT = 50;
const testHistoryFile = path.join(__dirname, "data", "test-runs.json");
let activeTestRunId = null;
const clients = new Set();
const services = [
  { id: "web", name: "Web Client", host: "127.0.0.1", fallbackHosts: ["::1"], port: 5173, kind: "app" },
  { id: "mobile", name: "Mobile App", host: "127.0.0.1", fallbackHosts: ["::1"], port: 8081, kind: "app" },
  { id: "auth", name: "Auth Service", host: "127.0.0.1", fallbackHosts: ["::1"], port: 3001, kind: "service" },
  { id: "account", name: "Account Service", host: "127.0.0.1", fallbackHosts: ["::1"], port: 3003, kind: "service" },
  { id: "transition", name: "Transition Service", host: "127.0.0.1", fallbackHosts: ["::1"], port: 3004, kind: "service" },
  { id: "notification", name: "Notification Service", host: "127.0.0.1", fallbackHosts: ["::1"], port: 3005, kind: "service" },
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
    const hosts = [service.host, ...(service.fallbackHosts || [])];
    const sockets = [];
    let remaining = hosts.length;
    let settled = false;
    const finish = (online) => {
      if (settled) return;
      if (!online && --remaining > 0) return;
      settled = true;
      sockets.forEach((socket) => socket.destroy());
      resolve({
        ...service,
        status: online ? "online" : "offline",
        latencyMs: online ? Date.now() - started : null,
        checkedAt: new Date().toISOString(),
      });
    };

    for (const host of hosts) {
      const socket = net.createConnection({ host, port: service.port });
      sockets.push(socket);
      socket.setTimeout(900);
      socket.once("connect", () => finish(true));
      socket.once("timeout", () => finish(false));
      socket.once("error", () => finish(false));
    }
  });
}

async function persistTestRuns() {
  await mkdir(path.dirname(testHistoryFile), { recursive: true });
  await writeFile(testHistoryFile, JSON.stringify(testRuns.slice(0, TEST_HISTORY_LIMIT), null, 2));
}

async function loadTestRuns() {
  try {
    const saved = JSON.parse(await readFile(testHistoryFile, "utf8"));
    if (Array.isArray(saved)) {
      testRuns.push(...saved.slice(0, TEST_HISTORY_LIMIT));
      for (const run of testRuns) {
        if (run.status === "running") { run.status = "interrupted"; run.completedAt = new Date().toISOString(); }
      }
    }
  } catch {
    // A missing history file is expected on the first start.
  }
}

async function getTestSuites() {
  const repositoryDirectory = path.resolve(__dirname, "..");
  const services = ["auth", "account", "transition", "notification"];
  const categories = ["unit", "integration"];
  const descriptions = {
    "auth:unit:parse.test.js": "Checks supported JWT expiry units and invalid-value defaults.",
    "auth:unit:auth.model.test.js": "Checks user schema normalization, defaults, and password constraints.",
    "account:unit:account.model.test.js": "Checks account schema defaults and balance/state constraints.",
    "transition:unit:transferRules.test.js": "Validates positive amount parsing and ledger balance calculations.",
    "transition:unit:transition.model.test.js": "Checks transition schema requirements, types, and statuses.",
    "auth:integration:auth-api.test.js": "Exercises registration validation and protected profile access over HTTP.",
    "account:integration:account-api.test.js": "Exercises protected account endpoints over HTTP.",
    "transition:integration:transition-api.test.js": "Exercises protected transfer and system-funding endpoints over HTTP.",
    "notification:integration:notification-api.test.js": "Exercises the notification service endpoint over HTTP.",
  };
  const suites = [];
  for (const service of services) {
    for (const category of categories) {
      const testDirectory = path.join(repositoryDirectory, service, "src", "tests", category);
      const testFiles = await readdir(testDirectory).catch(() => []);
      for (const file of testFiles.filter((name) => name.endsWith(".test.js"))) {
        const source = await readFile(path.join(testDirectory, file), "utf8").catch(() => "");
        const testCases = (source.match(/\btest\s*\(/g) || []).length;
        if (!testCases) continue;
        const id = `${service}:${category}:${file}`;
        const displayName = file.replace(/\.test\.js$/, "").replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());
        suites.push({
          id,
          name: `${service} · ${category} · ${displayName}`,
          description: descriptions[id] || `${category === "unit" ? "Unit" : "HTTP integration"} checks for the ${service} service.`,
          testCases,
          status: "automated",
        });
      }
    }
  }
  return suites;
}

function suiteFilePath(suiteId) {
  const [service, category, file] = suiteId.split(":");
  return path.join(service, "src", "tests", category, file);
}

function startTestRun(suiteId, suites, res) {
  if (activeTestRunId) return send(res, 409, { error: "A test run is already in progress", activeRunId: activeTestRunId });
  const run = {
    id: randomUUID(),
    suiteId,
    status: "running",
    startedAt: new Date().toISOString(),
    completedAt: null,
    durationMs: null,
    totalTests: 0,
    passed: 0,
    failed: 0,
    exitCode: null,
    output: "",
    tests: [],
  };
  activeTestRunId = run.id;
  testRuns.unshift(run);
  testRuns.splice(TEST_HISTORY_LIMIT);
  persistTestRuns().catch((error) => console.error("Could not save test history:", error));

  const repositoryDirectory = path.resolve(__dirname, "..");
  const suitePaths = suiteId === "all"
    ? suites.map((suite) => suiteFilePath(suite.id))
    : [suiteFilePath(suiteId)];
  const args = ["--test", ...suitePaths, "--test-reporter=tap"];
  const child = spawn(process.execPath, args, {
    cwd: repositoryDirectory,
    windowsHide: true,
  });

  child.stdout.on("data", (chunk) => { run.output = (run.output + chunk.toString()).slice(-20000); });
  child.stderr.on("data", (chunk) => { run.output = (run.output + chunk.toString()).slice(-20000); });
  child.on("error", (error) => {
    run.status = "failed";
    run.output = (run.output + `\\nRunner error: ${error.message}`).slice(-20000);
    finishTestRun(run, null);
  });
  child.on("close", (code) => finishTestRun(run, code));
  return send(res, 202, { run: { ...run } });
}

function parseTapResults(output) {
  const lines = String(output || "").split(/\r?\n/);
  const nested = lines.some((line) => /^\s{2,}(?:not ok|ok)\s+\d+\s+-/.test(line));
  const results = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (nested ? !/^\s{2,}(?:not ok|ok)\s+\d+\s+-/.test(line) : !/^(?:not ok|ok)\s+\d+\s+-/.test(line)) continue;
    const match = line.trim().match(/^(not ok|ok)\s+\d+\s+-\s+(.+?)(?:\s+#\s+(.*))?$/);
    if (!match) continue;
    const status = match[1] === "ok" ? "passed" : "failed";
    let details = "";
    if (status === "failed") {
      const diagnostic = [];
      for (let next = index + 1; next < lines.length; next += 1) {
        const value = lines[next].trim();
        if (/^(?:not ok|ok)\s+\d+\s+-/.test(value) || /^1\.\.\d+$/.test(value)) break;
        if (value === "..." && diagnostic.length) break;
        diagnostic.push(lines[next]);
      }
      details = diagnostic.join("\n").trim().slice(0, 5000);
    }
    results.push({ status, name: match[2], directive: match[3] || null, details });
  }
  return results;
}

function finishTestRun(run, code) {
  if (run.status !== "failed") run.status = code === 0 ? "passed" : "failed";
  run.exitCode = code;
  run.completedAt = new Date().toISOString();
  run.durationMs = Date.now() - new Date(run.startedAt).getTime();
  const output = run.output;
  run.tests = parseTapResults(output);
  const total = output.match(/# tests (\d+)/);
  const passed = output.match(/# pass (\d+)/);
  const failed = output.match(/# fail (\d+)/);
  run.totalTests = total ? Number(total[1]) : 0;
  run.passed = passed ? Number(passed[1]) : 0;
  run.failed = failed ? Number(failed[1]) : (code === 0 ? 0 : Math.max(1, run.totalTests - run.passed));
  if (activeTestRunId === run.id) activeTestRunId = null;
  persistTestRuns().catch((error) => console.error("Could not save test history:", error));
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
    const suites = await getTestSuites();
    return send(res, 200, {
      latestRun: testRuns[0]?.status || null,
      suites,
      planned: [
        { name: "Database-backed API workflows", description: "Exercise registration, account creation, funding and transfers against an isolated test database." },
        { name: "Insufficient funds & balance safety", description: "Verify rejected transfers do not create debit or credit ledger entries and balances never become negative." },
        { name: "Idempotency tests", description: "Verify retries do not process the same funding or transfer request twice." },
        { name: "End-to-end banking journey", description: "Test a complete customer journey through account creation, funding and transfer." },
        { name: "Native mobile E2E", description: "Exercise the native app on a built Android or iOS target." },
        { name: "Security tests", description: "Check protected routes, role permissions, invalid tokens and account ownership." },
        { name: "Performance and concurrency tests", description: "Measure response times and verify concurrent transfers cannot overspend an account." },
      ],
    });
  }

  if (req.method === "GET" && url.pathname === "/api/test-runs") {
    return send(res, 200, { runs: testRuns });
  }

  if (req.method === "GET" && url.pathname.startsWith("/api/test-runs/")) {
    const runId = url.pathname.slice("/api/test-runs/".length);
    const run = testRuns.find((item) => item.id === runId);
    return run ? send(res, 200, { run }) : send(res, 404, { error: "Test run not found" });
  }

  if (req.method === "POST" && url.pathname === "/api/test-runs") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    if (raw.length > 1024) return send(res, 413, { error: "Request body too large" });
    let body;
    try { body = JSON.parse(raw || "{}"); } catch { return send(res, 400, { error: "Invalid JSON" }); }
    const suites = await getTestSuites();
    const allowedSuite = body.suiteId === "all" || suites.some((suite) => suite.id === body.suiteId);
    if (!allowedSuite) return send(res, 400, { error: "Choose a valid test suite" });
    return startTestRun(body.suiteId, suites, res);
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

loadTestRuns().finally(() => server.listen(PORT, "127.0.0.1", () => console.log(`NeuroBank Monitoring Dashboard running at http://localhost:${PORT}`)));
