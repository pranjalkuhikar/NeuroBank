import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, mock, test } from "node:test";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

process.env.JWT_SECRET = process.env.JWT_SECRET || "neurobank-test-secret";
process.env.RABBITMQ_URL = "";
process.env.UPSTASH_REDIS_REST_URL = "http://mock-redis.local";
process.env.UPSTASH_REDIS_REST_TOKEN = "mock-token";

const realFetch = globalThis.fetch;

const { default: app } = await import("../../app.js");
const { default: config } = await import("../../configs/config.js");
const { default: Account } = await import("../../models/account.model.js");
const { default: Transition } = await import("../../models/transition.model.js");
const { default: Ledger } = await import("../../models/ledger.model.js");

let server;
let baseUrl;
let authToken;

const userId = "507f1f77bcf86cd799439011";
const otherUserId = "507f1f77bcf86cd799439099";

const mockNetworkCalls = ({ pinValid = true } = {}) => {
  mock.method(globalThis, "fetch", async (url, options) => {
    const target = String(url);
    if (target.startsWith("http://mock-redis.local")) {
      const body = target.includes("/pipeline")
        ? [{ result: null }]
        : { result: null };
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    if (target.includes("/api/auth/pin/verify")) {
      if (pinValid) {
        return new Response(JSON.stringify({ valid: true }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ code: "INVALID_PIN", message: "Incorrect 4-digit PIN" }),
        { status: 401 },
      );
    }
    return realFetch(url, options);
  });
};

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  authToken = jwt.sign(
    { id: userId, email: "ada@example.com", systemUser: false },
    config.JWT_SECRET || process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );
});

after(async () => {
  mock.restoreAll();
  if (!server) return;
  server.close();
  await once(server, "close");
});

beforeEach(() => {
  mock.restoreAll();
});

test("transition creation rejects unauthenticated requests", async () => {
  const response = await realFetch(`${baseUrl}/api/transition/createTransition`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ amount: 100 }),
  });

  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, "No token provided");
});

test("initial funding rejects requests without system-user credentials", async () => {
  const response = await realFetch(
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

test("history endpoint rejects unauthenticated requests", async () => {
  const response = await realFetch(`${baseUrl}/api/transition/history/987612345678`);

  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, "No token provided");
});

test("history endpoint rejects reading another user's account (IDOR protection)", async () => {
  mockNetworkCalls();
  mock.method(Account, "findOne", () => ({
    session: async () => ({
      _id: "507f1f77bcf86cd799439022",
      owner: otherUserId,
      accountNumber: "987612345678",
    }),
  }));

  const response = await realFetch(`${baseUrl}/api/transition/history/987612345678`, {
    headers: { authorization: `Bearer ${authToken}` },
  });

  assert.equal(response.status, 403);
  assert.equal(
    (await response.json()).message,
    "You are not allowed to view transactions for this account",
  );
});

test("history endpoint returns paginated transitions for the account owner", async () => {
  mockNetworkCalls();
  const ownedAccountId = "507f1f77bcf86cd799439033";
  mock.method(Account, "findOne", () => ({
    session: async () => ({
      _id: ownedAccountId,
      owner: userId,
      accountNumber: "987611112222",
    }),
  }));
  mock.method(Transition, "find", () => ({
    sort: () => ({
      skip: () => ({
        limit: () => ({
          populate: async () => [
            { _id: "t1", amount: 250, note: "Coffee", status: "completed" },
          ],
        }),
      }),
    }),
  }));
  mock.method(Transition, "countDocuments", async () => 1);

  const response = await realFetch(
    `${baseUrl}/api/transition/history/987611112222?page=1&limit=20`,
    {
      headers: { authorization: `Bearer ${authToken}` },
    },
  );
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.transitions.length, 1);
  assert.equal(payload.transitions[0].note, "Coffee");
  assert.deepEqual(payload.pagination, {
    page: 1,
    limit: 20,
    total: 1,
    hasMore: false,
  });
});

test("createTransition requires a 4-digit PIN and rejects >2 decimal amounts", async () => {
  mockNetworkCalls();

  const badDecimals = await realFetch(`${baseUrl}/api/transition/createTransition`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      fromAccount: "acc1",
      toAccount: "987699998888",
      amount: 10.123,
      idempotencyKey: "idem-key-12345678",
      pin: "1234",
    }),
  });
  assert.equal(badDecimals.status, 400);

  const missingPin = await realFetch(`${baseUrl}/api/transition/createTransition`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      fromAccount: "acc1",
      toAccount: "987699998888",
      amount: 100,
      idempotencyKey: "idem-key-12345678",
    }),
  });
  const missingPinPayload = await missingPin.json();
  assert.equal(missingPin.status, 400);
  assert.equal(missingPinPayload.code, "PIN_REQUIRED");
});

test("createTransition rejects self-transfer when mixing ObjectId and accountNumber", async () => {
  mockNetworkCalls({ pinValid: true });
  const sameId = new mongoose.Types.ObjectId("507f1f77bcf86cd799439044");

  mock.method(Account, "findById", () => ({
    session: async () => ({
      _id: sameId,
      owner: userId,
      accountNumber: "987600001111",
      status: "active",
    }),
  }));
  mock.method(Account, "findOne", () => ({
    session: async () => ({
      _id: sameId,
      owner: userId,
      accountNumber: "987600001111",
      status: "active",
    }),
  }));
  mock.method(Transition, "findOne", async () => null);
  mock.method(mongoose, "startSession", async () => ({
    withTransaction: async (fn) => fn(),
    endSession: async () => {},
  }));

  const response = await realFetch(`${baseUrl}/api/transition/createTransition`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      fromAccount: String(sameId),
      toAccount: "987600001111",
      amount: 100,
      idempotencyKey: "idem-self-transfer-1234",
      pin: "1234",
    }),
  });
  const payload = await response.json();
  assert.equal(response.status, 400);
  assert.equal(payload.message, "Source and destination accounts cannot be the same");
});

test("createTransition completes transfer with valid PIN, $group ledger balance, and persisted note", async () => {
  mockNetworkCalls({ pinValid: true });
  const srcId = new mongoose.Types.ObjectId("507f1f77bcf86cd799439055");
  const dstId = new mongoose.Types.ObjectId("507f1f77bcf86cd799439066");

  mock.method(Account, "findById", (id) => ({
    session: async () =>
      String(id) === String(srcId)
        ? {
            _id: srcId,
            owner: userId,
            accountNumber: "987600001111",
            status: "active",
          }
        : null,
  }));
  mock.method(Account, "findOne", (query) => ({
    session: async () =>
      query?.accountNumber === "987600002222"
        ? {
            _id: dstId,
            owner: otherUserId,
            accountNumber: "987600002222",
            status: "active",
          }
        : null,
  }));
  mock.method(Account, "updateOne", async () => ({ modifiedCount: 1 }));
  mock.method(Ledger, "aggregate", () => ({
    session: async () => [{ _id: "credit", total: 1000 }],
  }));
  mock.method(Ledger, "create", async (docs) => docs);
  mock.method(Transition, "findOne", async () => null);
  mock.method(Transition.prototype, "save", async function () {
    return this;
  });
  mock.method(mongoose, "startSession", async () => ({
    withTransaction: async (fn) => fn(),
    endSession: async () => {},
  }));

  const response = await realFetch(`${baseUrl}/api/transition/createTransition`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      fromAccount: String(srcId),
      toAccount: "987600002222",
      amount: 250.5,
      note: "Rent share",
      idempotencyKey: "idem-valid-transfer-1234",
      pin: "1234",
    }),
  });
  const payload = await response.json();
  assert.equal(response.status, 201);
  assert.equal(payload.transition.status, "completed");
  assert.equal(payload.transition.amount, 250.5);
  assert.equal(payload.transition.note, "Rent share");
});
