import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateLedgerBalance,
  isValidPinFormat,
  parsePositiveAmount,
  roundCurrency,
  verifyUserTransactionPin,
} from "../../utils/transferRules.js";

test("parsePositiveAmount accepts positive finite numbers up to 2 decimals", () => {
  assert.equal(parsePositiveAmount(125.5), 125.5);
  assert.equal(parsePositiveAmount("250"), 250);
  assert.equal(parsePositiveAmount(0.1 + 0.2), 0.3);
});

test("parsePositiveAmount rejects zero, negative, empty, non-finite, and >2 decimal values", () => {
  for (const value of [0, -1, "", "abc", NaN, Infinity, null, undefined, 10.123]) {
    assert.equal(parsePositiveAmount(value), null);
  }
});

test("roundCurrency normalizes IEEE-754 float sums cleanly", () => {
  assert.equal(roundCurrency(0.1 + 0.2), 0.3);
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

test("isValidPinFormat validates exact 4-digit PINs", () => {
  assert.equal(isValidPinFormat("1234"), true);
  assert.equal(isValidPinFormat("0000"), true);
  assert.equal(isValidPinFormat("123"), false);
  assert.equal(isValidPinFormat("12345"), false);
  assert.equal(isValidPinFormat("12ab"), false);
  assert.equal(isValidPinFormat(""), false);
});

test("verifyUserTransactionPin handles missing PIN, auth service responses, and outages", async () => {
  const invalid = await verifyUserTransactionPin({ pin: "12", token: "tok" });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.status, 400);

  const notSet = await verifyUserTransactionPin({
    pin: "1234",
    token: "tok",
    fetchImpl: async () =>
      new Response(JSON.stringify({ code: "PIN_NOT_SET", message: "Set PIN first" }), {
        status: 403,
      }),
  });
  assert.equal(notSet.ok, false);
  assert.equal(notSet.status, 403);
  assert.equal(notSet.code, "PIN_NOT_SET");

  const valid = await verifyUserTransactionPin({
    pin: "1234",
    token: "tok",
    fetchImpl: async () =>
      new Response(JSON.stringify({ valid: true }), { status: 200 }),
  });
  assert.equal(valid.ok, true);

  const unavailable = await verifyUserTransactionPin({
    pin: "1234",
    token: "tok",
    fetchImpl: async () => {
      throw new Error("ECONNREFUSED");
    },
  });
  assert.equal(unavailable.ok, false);
  assert.equal(unavailable.status, 503);
});
