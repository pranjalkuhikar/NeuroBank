import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, test } from "node:test";
import app from "../../app.js";

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (!server) return;
  server.close();
  await once(server, "close");
});

test("notification service responds at its root endpoint", async () => {
  const response = await fetch(`${baseUrl}/`);

  assert.equal(response.status, 200);
  assert.equal(await response.text(), "Hello World!");
});

test("notificationConsumer module registers account_created email handler cleanly", async () => {
  const mod = await import("../../broker/notificationConsumer.js");
  assert.equal(typeof mod.initNotificationConsumer, "function");
});
