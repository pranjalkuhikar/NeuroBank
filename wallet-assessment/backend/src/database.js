import Database from "better-sqlite3";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const defaultPath = path.resolve(here, "../data/wallet.sqlite");
export function createDatabase(file = defaultPath) {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS wallet (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      balance_cents INTEGER NOT NULL DEFAULT 0 CHECK (balance_cents >= 0)
    );
    INSERT OR IGNORE INTO wallet (id, balance_cents) VALUES (1, 0);
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK (type IN ('credit', 'debit')),
      amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
      balance_after_cents INTEGER NOT NULL CHECK (balance_after_cents >= 0),
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  return db;
}
