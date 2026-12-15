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

test("account listing rejects unauthenticated requests", async () => {
  const response = await fetch(`${baseUrl}/api/account/getAccounts`);

  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, "No token provided");
});

test("account creation rejects unauthenticated requests before persistence", async () => {
  const response = await fetch(`${baseUrl}/api/account/createAccount`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ accountType: "saving" }),
  });

  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, "No token provided");
});
