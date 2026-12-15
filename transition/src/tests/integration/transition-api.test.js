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

test("transition creation rejects unauthenticated requests", async () => {
  const response = await fetch(`${baseUrl}/api/transition/createTransition`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ amount: 100 }),
  });

  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, "No token provided");
});

test("initial funding rejects requests without system-user credentials", async () => {
  const response = await fetch(
    `${baseUrl}/api/transition/system/generateInitialFunds`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ amount: 10000 }),
    },
  );

  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, "No token provided");
});
