# SQLite Wallet Assessment

A separate React + Express wallet app. The original MongoDB microservices remain intact and are disabled by default using `ENABLE_MONGO_SERVICES=false`.

## Run API
```bash
cd wallet-assessment/backend
npm install
npm test
npm start
```

## Run frontend
```bash
cd wallet-assessment/frontend
npm install
npm run dev
```

Open http://localhost:5174. API: http://localhost:4000. Amounts are entered in rupees and stored as integer paise. SQLite commits the balance update and transaction-history insert together. Debit rejects invalid amounts and overdrafts.

The wallet has separate accounts `A` and `B`. Select an account in the web app; API balance/history requests use `?accountId=A` or `?accountId=B`, and credit/debit requests include `accountId` in the JSON body.

Run the assessment sequence against an isolated in-memory database (no running API needed):
```bash
cd wallet-assessment/backend
node run-assessment.js
```
The script sends every request sequentially, including the repeated `T2` debit, and prints each account's final balance and complete transaction history. The expected balances are Account A: ₹599.20 and Account B: ₹0.00.

Set `ENABLE_MONGO_SERVICES=true` in the legacy services' environment only when you want to run the original MongoDB application. The assessment wallet does not connect to MongoDB.
