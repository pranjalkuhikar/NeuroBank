import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("monitoring SSE endpoint writes actual double-newline frame terminators", () => {
  const source = readFileSync(path.join(__dirname, "server.js"), "utf8");
  assert.equal(source.includes('`data: ${JSON.stringify(event)}\\n\\n`'), true);
  assert.equal(source.includes('`data: ${JSON.stringify(event)}\\\\n\\\\n`'), false);
});
