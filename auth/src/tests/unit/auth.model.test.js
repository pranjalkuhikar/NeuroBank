import test from "node:test";
import assert from "node:assert/strict";
import User from "../../models/auth.model.js";

test("applies user defaults and normalizes email", () => {
  const user = new User({
    fullName: { firstName: "Ada", lastName: "Lovelace" },
    email: "  ADA@example.com ",
    password: "correct-horse",
  });

  assert.equal(user.validateSync(), undefined);
  assert.equal(user.email, "ada@example.com");
  assert.equal(user.role, "user");
  assert.equal(user.isVerifyEmail, false);
  assert.equal(user.hasPin, false);
});

test("allows multiple users to share the same 4-digit transaction PIN", () => {
  const firstUser = new User({
    fullName: { firstName: "Ada", lastName: "Lovelace" },
    email: "ada@example.com",
    password: "correct-horse",
    transactionPin: "1234",
    hasPin: true,
  });
  const secondUser = new User({
    fullName: { firstName: "Grace", lastName: "Hopper" },
    email: "grace@example.com",
    password: "correct-horse",
    transactionPin: "1234",
    hasPin: true,
  });

  assert.equal(firstUser.validateSync(), undefined);
  assert.equal(secondUser.validateSync(), undefined);
  assert.equal(firstUser.hasPin, true);
  assert.equal(secondUser.hasPin, true);
});

test("rejects a password shorter than the schema minimum", () => {
  const user = new User({
    fullName: { firstName: "Ada", lastName: "Lovelace" },
    email: "ada@example.com",
    password: "short",
  });

  assert.ok(user.validateSync()?.errors.password);
});
