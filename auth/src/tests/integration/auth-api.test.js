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

test("registration validation rejects invalid input before database access", async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      fullName: { firstName: "Ada", lastName: "Lovelace" },
      email: "not-an-email",
      password: "short",
    }),
  });

  const payload = await response.json();
  assert.equal(response.status, 400);
  assert.equal(payload.message, "Validation failed");
  assert.deepEqual(
    payload.errors.map((error) => error.field),
    ["email", "password"],
  );
});

test("protected profile route rejects requests without credentials", async () => {
  const response = await fetch(`${baseUrl}/api/auth/profile`);

  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, "No token provided");
});
