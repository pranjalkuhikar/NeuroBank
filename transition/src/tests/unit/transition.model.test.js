import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Transition from "../../models/transition.model.js";

const accountId = () => new mongoose.Types.ObjectId();

test("accepts a valid transfer with source and destination accounts", () => {
  const transition = new Transition({
    fromAccount: accountId(),
    toAccount: accountId(),
    amount: 250,
    idempotencyKey: "transfer-test-001",
  });

  assert.equal(transition.validateSync(), undefined);
  assert.equal(transition.type, "transfer");
  assert.equal(transition.status, "pending");
});

test("accepts system funding without a source account", () => {
  const transition = new Transition({
    type: "funding",
    toAccount: accountId(),
    amount: 10000,
    idempotencyKey: "funding-test-001",
  });

  assert.equal(transition.validateSync(), undefined);
  assert.equal(transition.fromAccount, undefined);
});

test("rejects zero and negative amounts", () => {
  for (const amount of [0, -1]) {
    const transition = new Transition({
      fromAccount: accountId(),
      toAccount: accountId(),
      amount,
      idempotencyKey: `invalid-amount-${amount}`,
    });

    assert.equal(
      transition.validateSync()?.errors.amount?.message,
      "Amount must be greater than 0",
    );
  }
});

test("rejects a missing destination account", () => {
  const transition = new Transition({
    amount: 100,
    idempotencyKey: "missing-target-001",
  });

  assert.ok(transition.validateSync()?.errors.toAccount);
});

test("rejects a missing idempotency key", () => {
  const transition = new Transition({
    toAccount: accountId(),
    amount: 100,
  });

  assert.ok(transition.validateSync()?.errors.idempotencyKey);
});

test("rejects unsupported transition types and statuses", () => {
  const transition = new Transition({
    type: "withdrawal",
    status: "processing",
    toAccount: accountId(),
    amount: 100,
    idempotencyKey: "invalid-enum-001",
  });

  const validationError = transition.validateSync();
  assert.ok(validationError?.errors.type);
  assert.ok(validationError?.errors.status);
});
