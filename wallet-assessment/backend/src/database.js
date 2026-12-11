import Database from "better-sqlite3";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const defaultPath = path.resolve(here, "../data/wallet.sqlite");

function tableExists(db, name) {
  return Boolean(
    db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name),
  );
}

function hasColumn(db, table, column) {
  return db.prepare(`PRAGMA table_info(${table})`).all().some((row) => row.name === column);
}

function createTransactionsTable(db, name = "transactions") {
  db.exec(`
    CREATE TABLE ${name} (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id TEXT NOT NULL REFERENCES accounts(id),
      type TEXT NOT NULL CHECK (type IN ('credit', 'debit')),
      amount_cents INTEGER NOT NULL CHECK (typeof(amount_cents) = 'integer' AND amount_cents > 0),
      balance_after_cents INTEGER NOT NULL
        CHECK (typeof(balance_after_cents) = 'integer' AND balance_after_cents >= 0),
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

export function createDatabase(file = defaultPath) {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });

  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  const hadAccounts = tableExists(db, "accounts");
  const hadWallet = tableExists(db, "wallet");
  const hadTransactions = tableExists(db, "transactions");
  const needsTransactionMigration =
    hadTransactions && !hasColumn(db, "transactions", "account_id");

  if (needsTransactionMigration) db.pragma("foreign_keys = OFF");
  try {
    db.transaction(() => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS accounts (
          id TEXT PRIMARY KEY CHECK (id IN ('A', 'B')),
          balance_cents INTEGER NOT NULL DEFAULT 0
            CHECK (typeof(balance_cents) = 'integer' AND balance_cents >= 0)
        );
        INSERT OR IGNORE INTO accounts (id, balance_cents) VALUES ('A', 0), ('B', 0);
      `);

      if (hadWallet && !hadAccounts) {
        db.exec(`
          UPDATE accounts
          SET balance_cents = (SELECT balance_cents FROM wallet WHERE id = 1)
          WHERE id = 'A';
        `);
      }

      if (needsTransactionMigration) {
        db.exec("ALTER TABLE transactions RENAME TO transactions_legacy");
        createTransactionsTable(db);
        db.exec(`
          INSERT INTO transactions
            (id, account_id, type, amount_cents, balance_after_cents, note, created_at)
          SELECT id, 'A', type, amount_cents, balance_after_cents, note, created_at
          FROM transactions_legacy;
          DROP TABLE transactions_legacy;
        `);
      } else if (!hadTransactions) {
        createTransactionsTable(db);
      }

      if (hadWallet && !hadAccounts) db.exec("DROP TABLE wallet");
    })();
  } finally {
    if (needsTransactionMigration) db.pragma("foreign_keys = ON");
  }

  return db;
}
