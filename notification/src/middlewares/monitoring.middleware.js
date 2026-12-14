import { randomUUID } from "node:crypto";

const SERVICE = "notification";
const MONITOR_URL = process.env.MONITOR_URL || "http://localhost:5190";

function publish(event) {
  fetch(`${MONITOR_URL}/api/events`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(event),
    signal: AbortSignal.timeout(1200),
  }).catch(() => {
    // Monitoring must never interrupt the banking request.
  });
}

export function monitoringMiddleware(req, res, next) {
  if (req.path === "/health" || req.path.startsWith("/monitoring")) return next();

  const requestId = req.get("x-request-id") || randomUUID();
  req.requestId = requestId;
  res.setHeader("x-request-id", requestId);
  const startedAt = Date.now();
  const path = req.originalUrl.split("?")[0];

  publish({ service: SERVICE, event: "request.started", requestId, method: req.method, path });

  res.on("finish", () => {
    publish({
      service: SERVICE,
      event: "request.completed",
      requestId,
      method: req.method,
      path,
      statusCode: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });

  next();
}
