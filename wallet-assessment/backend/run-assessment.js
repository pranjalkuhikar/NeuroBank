import assert from "node:assert/strict";
import { createApp } from "./src/app.js";
import { createDatabase } from "./src/database.js";

const requests = [
  ["T1", "A", "credit", "1000.00"],
  ["T2", "A", "debit", "250.50"],
  ["T3", "B", "credit", "500.10"],
  ["T4", "A", "debit", "800.00"],
  ["T5", "B", "debit", "0.20"],
  ["T2", "A", "debit", "250.50"],
  ["T6", "A", "credit", "100.20"],
  ["T7", "B", "debit", "499.90"],
  ["T8", "A", "debit", "849.71"],
];

function toPaise(amount) {
  const [rupees, paise = ""] = amount.split(".");
  return Number(rupees) * 100 + Number(paise.padEnd(2, "0"));
}

const db = createDatabase(":memory:");
const server = createApp({ db }).listen(0, "127.0.0.1");

try {
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  const { port } = server.address();
  const api = `http://127.0.0.1:${port}/api`;

  for (const [requestId, accountId, type, amount] of requests) {
    const response = await fetch(`${api}/${type}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        accountId,
        amountCents: toPaise(amount),
        note: requestId,
      }),
    });

    if (response.ok) {
      const { balanceCents } = await response.json();
      console.log(
        `${requestId} ${accountId} ${type} ₹${amount}: accepted (balance ₹${(balanceCents / 100).toFixed(2)})`,
      );
    } else {
      const { message } = await response.json();
      if (response.status !== 400 || message !== "Insufficient balance") {
        throw new Error(`${requestId} failed unexpectedly: ${message}`);
      }
      console.log(`${requestId} ${accountId} ${type} ₹${amount}: rejected (${message})`);
    }
  }

  for (const accountId of ["A", "B"]) {
    const [walletResponse, historyResponse] = await Promise.all([
      fetch(`${api}/wallet?accountId=${accountId}`),
      fetch(`${api}/transactions?accountId=${accountId}`),
    ]);
    if (!walletResponse.ok || !historyResponse.ok) {
      throw new Error(`Could not load final data for account ${accountId}`);
    }

    const { balanceCents } = await walletResponse.json();
    const { transactions } = await historyResponse.json();
    console.log(`\nAccount ${accountId} final balance: ₹${(balanceCents / 100).toFixed(2)}`);
    console.log(`Account ${accountId} complete transaction history:`);
    console.log(JSON.stringify(transactions, null, 2));
  }

  assert.equal(db.prepare("SELECT balance_cents FROM accounts WHERE id = 'A'").get().balance_cents, 59920);
  assert.equal(db.prepare("SELECT balance_cents FROM accounts WHERE id = 'B'").get().balance_cents, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM transactions WHERE account_id = 'A'").get().count, 4);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM transactions WHERE account_id = 'B'").get().count, 3);
} finally {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  db.close();
}
