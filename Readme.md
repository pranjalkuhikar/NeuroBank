# MERN Microservices Banking System

## Overview

This project is a **Banking System built with the MERN stack using a Microservices Architecture**.
The goal of this project is to simulate how **real fintech or banking platforms work internally**.

This system allows users to:

- Create an account
- Manage bank accounts
- Transfer money
- View transaction history
- Receive notifications

The project is designed to demonstrate **backend architecture used in real companies**, including:

- Microservices
- API Gateway
- Secure authentication
- Transaction safety
- Containerized services using Docker
- Caching and locking using Redis

This project is mainly built for **learning system design and backend architecture**.

---

# Project Screenshots

### Authentication & Onboarding

| Login Page | Registration Page |
| :--- | :--- |
| ![Login Page](./client/public/login.png) | ![Registration Page](./client/public/register.png) |

### Core Dashboard & Accounts

| Dashboard Overview | Accounts Summary |
| :--- | :--- |
| ![Dashboard](./client/public/dashboard.png) | ![Accounts](./client/public/accounts.png) |

### Banking Operations

| Transfer Money | Transaction History |
| :--- | :--- |
| ![Transfer](./client/public/transfer.png) | ![History](./client/public/history.png) |

### User Profile

| Profile Settings |
| :--- |
| ![Profile](./client/public/profile.png) |

---

# Tech Stack

### Frontend

- React
- Axios
- Tailwind / CSS
- JWT authentication

### Backend

- Node.js
- Express.js
- MongoDB
- Microservices architecture

### Infrastructure

- Docker
- Redis
- API Gateway

---

# System Architecture

The system is divided into **independent microservices**.
Each service handles a specific responsibility.

Client applications communicate through an **API Gateway**, which routes requests to the correct service.

Architecture flow:

Client (React App)

↓

API Gateway

↓

Auth Service
User Service
Account Service
Transaction Service
Notification Service

↓

Database / Redis / Queue

---

# Microservices

## 1. API Gateway

The API Gateway is the **entry point of the system**.

Responsibilities:

- Request routing
- Authentication validation
- Rate limiting
- Logging
- Service communication

All frontend requests go through this gateway.

Example routes:

/auth/_
/users/_
/accounts/_
/transactions/_

---

# 2. Authentication Service

Handles user authentication and security.

Features:

- User registration
- Login
- Password hashing
- JWT token generation
- Token validation

Responsibilities:

- Protect APIs
- Manage user identity

Database fields:

User

- id
- name
- email
- password
- createdAt

---

# 3. User Service

Manages user profile information.

Features:

- View profile
- Update user details
- Fetch user information

Example API:

GET /users/me
PUT /users/update

---

# 4. Account Service

Handles bank account management.

Features:

- Create bank account
- Generate account number
- Check balance
- Account status

Account schema:

Account

- id
- userId
- accountNumber
- balance
- status
- createdAt

Each user can have **one or multiple bank accounts**.

---

# 5. Transaction Service

Handles all financial operations.

Features:

- Deposit money
- Withdraw money
- Transfer money
- Transaction history

Transaction schema:

Transaction

- id
- fromAccount
- toAccount
- amount
- type
- status
- createdAt

Transaction types:

deposit
withdraw
transfer

---

# Transaction Safety

Banking systems must prevent **race conditions and double transactions**.

To ensure safety, the system uses:

- Database transactions
- Redis locks
- Atomic updates

Example problem:

Two requests try to withdraw money at the same time.

Solution:

- Lock the account
- Process the transaction
- Release the lock

This ensures **consistent account balances**.

---

# 6. Notification Service

Handles system notifications.

Features:

- Email alerts
- Transaction notifications
- System messages

Example:

When a transaction is completed:

Transaction Service
→ sends event
→ Notification Service
→ sends email / message

---

# Redis Usage

Redis is used for:

- Distributed locking
- Caching user sessions
- Rate limiting
- Temporary data storage

Example:

account:123 → locked

This prevents multiple transactions running at the same time.

---

# Docker Setup

Each microservice runs inside its own **Docker container**.

Benefits:

- Easy deployment
- Service isolation
- Scalability
- Consistent environment

Example containers:

auth-service
user-service
account-service
transaction-service
notification-service
redis
mongodb

---

# Project Structure

root

gateway
auth-service
user-service
account-service
transaction-service
notification-service
frontend
docker-compose.yml

Each microservice contains:

controllers
routes
models
services
utils

---

# Future Improvements

This project can be extended with more advanced features:

- Fraud detection
- Payment gateway integration
- Event-driven architecture
- Message queues
- Distributed logging
- Monitoring dashboards
- Multi-currency accounts
- Two-factor authentication

---

# Learning Goals

This project helps understand:

- Microservices architecture
- Backend system design
- Secure transaction handling
- Scalable backend systems
- Real-world fintech backend design

---

# Conclusion

This banking system demonstrates how **modern backend systems are structured in production environments**.

By combining:

- MERN stack
- Microservices
- Redis
- Docker

the system becomes scalable, secure, and closer to real-world financial platforms.

This project is built primarily for **learning advanced backend development and system design concepts**.

---

<a id="known-limitations"></a>

## ⚠️ Known limitations

The honest scope of a self-built banking simulation — and what I'd fix next.

- **Automated coverage is still evolving.** CI runs the unit, HTTP integration,
  frontend component, and web browser smoke suites. Database-backed multi-service
  journeys, native-device E2E, and transfer concurrency remain follow-up work.
- **A transfer is three writes, not one transaction.** The transaction document is
  created, then the debit and credit ledger entries are written as separate documents.
  If the process dies between them, a record stays in `pending` — statuses are modelled
  (`pending` / `completed` / `failed`) but nothing sweeps them yet.
- **Idempotency is correct under retry, noisy under race.** `transition.model.js` has a
  unique index on `idempotencyKey`, and the controller pre-checks for an existing key
  and replays its status. Two concurrent requests with the same new key get a
  duplicate-key error instead of the original response — retryable, but not
  transparent.
- **The clients expect a local API.** Web and mobile each point at a local base URL,
  and there is no hosted demo, so this repo has to be run to be judged.
- **Two clients, one flow, no shared package.** `client/src/pages/Transfer.jsx` and
  `mobile/app/(tabs)/transfer.tsx` are separate implementations of the same transfer
  logic.

## Automated testing

From the repository root:

```bash
npm test
```

This runs unit tests for auth, account, and transition; HTTP integration tests for
all backend services; web authentication integration tests; and mobile component
tests. Test files are grouped beneath `src/tests` in each relevant package.

Run focused suites as needed:

```bash
npm run test:backend:unit
npm run test:backend:integration
npm run test:frontend:unit
npm run test:frontend:integration
```

Run the web browser smoke test separately (install Chromium once first):

```bash
npm --prefix client exec -- playwright install chromium
npm run test:e2e
```

Service integration tests start the Express apps on ephemeral local ports and use
invalid or unauthenticated requests, so they do not need MongoDB, Redis, RabbitMQ, or
email credentials. The browser test exercises web authentication-page navigation
without submitting real credentials. Mobile components are covered by Jest; native
device-level E2E is not configured because it requires a built app and emulator.

## SQLite wallet assessment

A separate assessment-ready wallet app is available in [`wallet-assessment/`](./wallet-assessment/README.md). It uses React, Express and SQLite, supports credit/debit/balance/history, and includes backend tests. The legacy MongoDB auth, account and transition services are disabled by default; set `ENABLE_MONGO_SERVICES=true` in their environment to start them. The assessment wallet itself does not use MongoDB.
