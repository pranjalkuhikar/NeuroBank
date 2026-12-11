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

Set `ENABLE_MONGO_SERVICES=true` in the legacy services' environment only when you want to run the original MongoDB application. The assessment wallet does not connect to MongoDB.
