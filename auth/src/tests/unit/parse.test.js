import test from "node:test";
import assert from "node:assert/strict";
import { parseExpToMs, parseExpToSec } from "../../utils/parse.js";

test("parses supported JWT expiry units into seconds and milliseconds", () => {
  for (const [value, seconds] of [
    ["3d", 259200],
    ["2h", 7200],
    ["15m", 900],
    ["30s", 30],
    ["45", 45],
  ]) {
    assert.equal(parseExpToSec(value), seconds);
    assert.equal(parseExpToMs(value), seconds * 1000);
  }
});

test("uses a one-hour default for invalid expiry values", () => {
  assert.equal(parseExpToSec("1.5h"), 3600);
  assert.equal(parseExpToMs(undefined), 3600000);
});
