import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Account from "../../models/account.model.js";

const validAccount = (overrides = {}) =>
  new Account({
    owner: new mongoose.Types.ObjectId(),
    ownerName: { firstName: "Ada", lastName: "Lovelace" },
    accountNumber: "987612345678",
    ...overrides,
  });

test("applies defaults to a valid account", () => {
  const account = validAccount();

  assert.equal(account.validateSync(), undefined);
  assert.equal(account.accountType, "saving");
  assert.equal(account.balance, 0);
  assert.equal(account.currency, "INR");
  assert.equal(account.status, "active");
});

test("rejects negative balances and unsupported account states", () => {
  const account = validAccount({
    accountType: "investment",
    balance: -1,
    status: "pending",
  });

  const validationError = account.validateSync();
  assert.ok(validationError?.errors.accountType);
  assert.ok(validationError?.errors.balance);
  assert.ok(validationError?.errors.status);
});
