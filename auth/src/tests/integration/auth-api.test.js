import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, mock, test } from "node:test";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = process.env.JWT_SECRET || "neurobank-test-secret";
process.env.JWT_EXPIRE = process.env.JWT_EXPIRE || "1h";
process.env.RABBITMQ_URL = "";
process.env.UPSTASH_REDIS_REST_URL = "http://mock-redis.local";
process.env.UPSTASH_REDIS_REST_TOKEN = "mock-token";

const realFetch = globalThis.fetch;

const { default: app } = await import("../../app.js");
const { default: config } = await import("../../configs/config.js");
const { default: User } = await import("../../models/auth.model.js");

let server;
let baseUrl;
let authToken;

const mockRedisFetch = () => {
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
    return realFetch(url, options);
  });
};

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  authToken = jwt.sign(
    { id: "507f1f77bcf86cd799439011", email: "ada@example.com", systemUser: false },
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

test("registration validation rejects invalid input before database access", async () => {
  const response = await realFetch(`${baseUrl}/api/auth/register`, {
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

test("register strips sensitive password, systemUser, and transactionPin fields", async () => {
  mock.method(User, "findOne", async () => null);
  mock.method(User, "create", async (data) => ({
    toObject: () => ({
      _id: "507f1f77bcf86cd799439011",
      fullName: data.fullName,
      email: data.email,
      password: "$2b$10$hashedpassword",
      role: "user",
      isVerifyEmail: false,
      systemUser: false,
      hasPin: false,
      transactionPin: undefined,
    }),
    email: data.email,
    fullName: data.fullName,
  }));

  const response = await realFetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      fullName: { firstName: "Ada", lastName: "Lovelace" },
      email: "ada@example.com",
      password: "correct-horse",
    }),
  });

  const payload = await response.json();
  assert.equal(response.status, 201);
  assert.equal(payload.user.email, "ada@example.com");
  assert.equal(payload.user.hasPin, false);
  assert.equal("password" in payload.user, false);
  assert.equal("systemUser" in payload.user, false);
  assert.equal("transactionPin" in payload.user, false);
});

test("protected profile route rejects requests without credentials", async () => {
  const response = await realFetch(`${baseUrl}/api/auth/profile`);

  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, "No token provided");
});

test("transaction PIN endpoints reject unauthenticated requests", async () => {
  const setupRes = await realFetch(`${baseUrl}/api/auth/pin`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ pin: "1234" }),
  });
  assert.equal(setupRes.status, 401);

  const verifyRes = await realFetch(`${baseUrl}/api/auth/pin/verify`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ pin: "1234" }),
  });
  assert.equal(verifyRes.status, 401);
});

test("POST /api/auth/pin sets a 4-digit PIN and allows non-unique PINs like 1234", async () => {
  mockRedisFetch();
  const userDoc = new User({
    _id: "507f1f77bcf86cd799439011",
    fullName: { firstName: "Ada", lastName: "Lovelace" },
    email: "ada@example.com",
    password: "hashed-password",
    hasPin: false,
  });
  userDoc.save = async function () {
    this.hasPin = true;
    return this;
  };
  mock.method(User, "findById", () => ({
    select: async () => userDoc,
  }));

  const badRes = await realFetch(`${baseUrl}/api/auth/pin`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ pin: "12a4" }),
  });
  assert.equal(badRes.status, 400);

  const okRes = await realFetch(`${baseUrl}/api/auth/pin`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ pin: "1234" }),
  });
  const okPayload = await okRes.json();
  assert.equal(okRes.status, 200);
  assert.equal(okPayload.hasPin, true);
  assert.equal(okPayload.user.hasPin, true);
  assert.equal("transactionPin" in okPayload.user, false);
});

test("POST /api/auth/pin/verify enforces PIN_NOT_SET, INVALID_PIN, and valid PIN", async () => {
  mockRedisFetch();

  // 1. User without PIN set
  mock.method(User, "findById", () => ({
    select: async () => ({ hasPin: false, transactionPin: undefined }),
  }));
  const notSetRes = await realFetch(`${baseUrl}/api/auth/pin/verify`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ pin: "1234" }),
  });
  const notSetPayload = await notSetRes.json();
  assert.equal(notSetRes.status, 403);
  assert.equal(notSetPayload.code, "PIN_NOT_SET");

  // 2. User with PIN set
  mock.restoreAll();
  mockRedisFetch();
  mock.method(User, "findById", () => ({
    select: async () => ({
      hasPin: true,
      transactionPin: "hashed",
      matchPin: async (candidate) => candidate === "1234",
    }),
  }));

  const wrongRes = await realFetch(`${baseUrl}/api/auth/pin/verify`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ pin: "9999" }),
  });
  assert.equal(wrongRes.status, 401);
  assert.equal((await wrongRes.json()).code, "INVALID_PIN");

  const validRes = await realFetch(`${baseUrl}/api/auth/pin/verify`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ pin: "1234" }),
  });
  assert.equal(validRes.status, 200);
  assert.equal((await validRes.json()).valid, true);
});
