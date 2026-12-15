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
});

test("rejects a password shorter than the schema minimum", () => {
  const user = new User({
    fullName: { firstName: "Ada", lastName: "Lovelace" },
    email: "ada@example.com",
    password: "short",
  });

  assert.ok(user.validateSync()?.errors.password);
});
