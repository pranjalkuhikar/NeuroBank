import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createDatabase } from "../src/database.js";
import { createWalletService } from "../src/wallet.js";

function setup(t) {
  const db = createDatabase(":memory:");
  t.after(() => db.close());
  return createWalletService(db);
}

test("starts both accounts at zero", (t) => {
  const wallet = setup(t);
  assert.equal(wallet.getBalance("A"), 0);
  assert.equal(wallet.getBalance("B"), 0);
});

test("credits and records history", (t) => {
  const wallet = setup(t);
  wallet.credit("A", 25000, "Salary");
  assert.equal(wallet.getBalance("A"), 25000);
  assert.equal(wallet.getTransactions("A").length, 1);
});

test("debits safely", (t) => {
  const wallet = setup(t);
  wallet.credit("A", 10000);
  wallet.debit("A", 3500);
  assert.equal(wallet.getBalance("A"), 6500);
});

test("rejects invalid amounts", (t) => {
  const wallet = setup(t);
  for (const amount of [0, -1, 1.5, "abc", null]) {
    assert.throws(() => wallet.credit("A", amount), /positive whole number/);
  }
});

test("isolates balances and transaction histories by account", (t) => {
  const wallet = setup(t);
  wallet.credit("A", 10000, "Account A");
  wallet.credit("B", 2500, "Account B");

  assert.equal(wallet.getBalance("A"), 10000);
  assert.equal(wallet.getBalance("B"), 2500);
  assert.deepEqual(wallet.getTransactions("A").map((tx) => tx.note), ["Account A"]);
  assert.deepEqual(wallet.getTransactions("B").map((tx) => tx.note), ["Account B"]);
});

test("prevents overdrafts without changing balance or history", (t) => {
  const wallet = setup(t);
  wallet.credit("A", 1000);
  assert.throws(() => wallet.debit("A", 1001), /Insufficient balance/);
  assert.equal(wallet.getBalance("A"), 1000);
  assert.equal(wallet.getTransactions("A").length, 1);
  assert.equal(wallet.getBalance("B"), 0);
  assert.equal(wallet.getTransactions("B").length, 0);
});

test("rejects invalid account ids", (t) => {
  const wallet = setup(t);
  assert.throws(() => wallet.getBalance("C"), /accountId must be A or B/);
  assert.throws(() => wallet.getTransactions(undefined), /accountId must be A or B/);
});

test("enforces database balance and foreign-key constraints", (t) => {
  const db = createDatabase(":memory:");
  t.after(() => db.close());

  assert.throws(
    () => db.prepare("UPDATE accounts SET balance_cents = -1 WHERE id = 'A'").run(),
    /CHECK constraint failed/,
  );
  assert.throws(
    () =>
      db
        .prepare(
          "INSERT INTO transactions (account_id, type, amount_cents, balance_after_cents) VALUES ('C', 'credit', 1, 0)",
        )
        .run(),
    /FOREIGN KEY constraint failed/,
  );
});

test("migrates the previous single-wallet balance and history to account A", () => {
  const directory = mkdtempSync(path.join(os.tmpdir(), "wallet-assessment-"));
  const file = path.join(directory, "legacy.sqlite");
  const legacyDb = new Database(file);
  legacyDb.exec(`
    CREATE TABLE wallet (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      balance_cents INTEGER NOT NULL DEFAULT 0 CHECK (balance_cents >= 0)
    );
    INSERT INTO wallet (id, balance_cents) VALUES (1, 6500);
    CREATE TABLE transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK (type IN ('credit', 'debit')),
      amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
      balance_after_cents INTEGER NOT NULL CHECK (balance_after_cents >= 0),
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    INSERT INTO transactions (type, amount_cents, balance_after_cents, note)
    VALUES ('credit', 6500, 6500, 'Legacy deposit');
  `);
  legacyDb.close();

  try {
    const db = createDatabase(file);
    try {
      const wallet = createWalletService(db);
      assert.equal(wallet.getBalance("A"), 6500);
      assert.equal(wallet.getBalance("B"), 0);
      assert.equal(wallet.getTransactions("A")[0].note, "Legacy deposit");
      assert.equal(wallet.getTransactions("A")[0].accountId, "A");
      assert.deepEqual(db.pragma("foreign_key_check"), []);
    } finally {
      db.close();
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
