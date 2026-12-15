import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateLedgerBalance,
  parsePositiveAmount,
} from "../../utils/transferRules.js";

test("parsePositiveAmount accepts positive finite numbers and numeric strings", () => {
  assert.equal(parsePositiveAmount(125.5), 125.5);
  assert.equal(parsePositiveAmount("250"), 250);
});

test("parsePositiveAmount rejects zero, negative, empty, and non-finite values", () => {
  for (const value of [0, -1, "", "abc", NaN, Infinity, null, undefined]) {
    assert.equal(parsePositiveAmount(value), null);
  }
});

test("calculateLedgerBalance adds credits and subtracts debits", () => {
  const entries = [
    { type: "credit", amount: 1000 },
    { type: "debit", amount: 250 },
    { type: "credit", amount: 75.5 },
  ];
  assert.equal(calculateLedgerBalance(entries), 825.5);
});

test("calculateLedgerBalance returns zero for an empty ledger", () => {
  assert.equal(calculateLedgerBalance([]), 0);
});
