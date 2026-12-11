import express from "express";
import cors from "cors";
import { createDatabase } from "./database.js";
import { createWalletService } from "./wallet.js";

export function createApp({ db = createDatabase() } = {}) {
  const app = express();
  const wallet = createWalletService(db);

  app.use(
    cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5174" }),
    express.json({ limit: "10kb" }),
  );
  app.get("/api/health", (_, res) => res.json({ status: "ok" }));

  app.get("/api/wallet", (req, res) =>
    res.json({
      accountId: req.query.accountId,
      balanceCents: wallet.getBalance(req.query.accountId),
      currency: "INR",
    }),
  );
  app.get("/api/transactions", (req, res) =>
    res.json({ transactions: wallet.getTransactions(req.query.accountId) }),
  );

  for (const type of ["credit", "debit"]) {
    app.post(`/api/${type}`, (req, res, next) => {
      try {
        const transaction = wallet[type](
          req.body?.accountId,
          req.body?.amountCents,
          req.body?.note,
        );
        res.status(201).json({
          transaction,
          accountId: transaction.accountId,
          balanceCents: wallet.getBalance(transaction.accountId),
        });
      } catch (error) {
        next(error);
      }
    });
  }

  app.use((error, _, res, __) =>
    res
      .status(error.status || 500)
      .json({ message: error.status ? error.message : "Internal server error" }),
  );

  return app;
}
