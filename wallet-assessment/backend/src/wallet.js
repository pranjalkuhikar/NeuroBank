function invalidAccountError() {
  const error = new Error("accountId must be A or B");
  error.status = 400;
  return error;
}

function validateAccountId(accountId) {
  if (accountId !== "A" && accountId !== "B") throw invalidAccountError();
}

export function createWalletService(db) {
  const balance = db.prepare("SELECT balance_cents AS balanceCents FROM accounts WHERE id = ?");
  const history = db.prepare(`
    SELECT id, account_id AS accountId, type, amount_cents AS amountCents,
      balance_after_cents AS balanceAfterCents, note, created_at AS createdAt
    FROM transactions
    WHERE account_id = ?
    ORDER BY id DESC
  `);

  const apply = db.transaction(({ accountId, type, amountCents, note }) => {
    const current = balance.get(accountId).balanceCents;
    if (type === "debit" && current < amountCents) {
      const error = new Error("Insufficient balance");
      error.status = 400;
      throw error;
    }
    if (type === "credit" && amountCents > Number.MAX_SAFE_INTEGER - current) {
      const error = new Error("Amount is too large");
      error.status = 400;
      throw error;
    }

    const next = type === "credit" ? current + amountCents : current - amountCents;
    db.prepare("UPDATE accounts SET balance_cents = ? WHERE id = ?").run(next, accountId);
    const result = db.prepare(`
      INSERT INTO transactions (account_id, type, amount_cents, balance_after_cents, note)
      VALUES (?, ?, ?, ?, ?)
    `).run(accountId, type, amountCents, next, note);

    return {
      id: Number(result.lastInsertRowid),
      accountId,
      type,
      amountCents,
      balanceAfterCents: next,
      note,
    };
  });

  function getBalance(accountId) {
    validateAccountId(accountId);
    return balance.get(accountId).balanceCents;
  }

  function getTransactions(accountId) {
    validateAccountId(accountId);
    return history.all(accountId);
  }

  function transact(type, accountId, rawAmount, note = "") {
    validateAccountId(accountId);
    const amountCents = Number(rawAmount);
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
      const error = new Error("Amount must be a positive whole number of paise");
      error.status = 400;
      throw error;
    }
    return apply({
      accountId,
      type,
      amountCents,
      note: typeof note === "string" ? note.trim().slice(0, 120) : "",
    });
  }

  return {
    getBalance,
    getTransactions,
    credit: (accountId, amountCents, note) =>
      transact("credit", accountId, amountCents, note),
    debit: (accountId, amountCents, note) =>
      transact("debit", accountId, amountCents, note),
  };
}
