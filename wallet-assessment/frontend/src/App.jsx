import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  History,
  IndianRupee,
  RefreshCw,
  Wallet,
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
const money = (cents) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    (cents || 0) / 100,
  );

export default function App() {
  const [accountId, setAccountId] = useState("A");
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const refresh = useCallback(async () => {
    const query = `?accountId=${encodeURIComponent(accountId)}`;
    const [walletResponse, historyResponse] = await Promise.all([
      fetch(`${API}/wallet${query}`),
      fetch(`${API}/transactions${query}`),
    ]);
    if (!walletResponse.ok || !historyResponse.ok) {
      throw new Error("Could not load wallet data");
    }

    const walletData = await walletResponse.json();
    const historyData = await historyResponse.json();
    setBalance(walletData.balanceCents);
    setTransactions(historyData.transactions);
  }, [accountId]);

  useEffect(() => {
    refresh().catch((error) => setMessage({ type: "error", text: error.message }));
  }, [refresh]);

  async function submit(type) {
    const rupees = Number(amount);
    if (!Number.isFinite(rupees) || rupees <= 0 || !Number.isInteger(rupees * 100)) {
      setMessage({
        type: "error",
        text: "Enter a valid amount with up to 2 decimal places.",
      });
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`${API}/${type}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId,
          amountCents: Math.round(rupees * 100),
          note,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Transaction failed");

      setAmount("");
      setNote("");
      setMessage({
        type: "success",
        text: type === "credit" ? "Money added successfully." : "Payment completed successfully.",
      });
      await refresh();
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand">
          <span className="brand-icon">
            <Wallet size={20} />
          </span>
          neuro<span>bank</span>
        </a>
        <span className="secure">● Wallet demo</span>
      </header>

      <section className="intro">
        <div>
          <p className="eyebrow">PERSONAL FINANCE</p>
          <h1>
            Your wallet, <em>your control.</em>
          </h1>
          <p className="subheading">Add money, make payments, and track every move.</p>
        </div>
        <button
          className="refresh"
          onClick={() => refresh().catch((error) => setMessage({ type: "error", text: error.message }))}
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </section>

      <section className="balance-card">
        <div className="balance-top">
          <span>
            <Wallet size={17} /> Available balance
          </span>
          <div className="account-picker">
            <label htmlFor="account">Account</label>
            <select
              id="account"
              value={accountId}
              onChange={(event) => {
                setAccountId(event.target.value);
                setMessage(null);
              }}
            >
              <option value="A">A</option>
              <option value="B">B</option>
            </select>
          </div>
        </div>
        <div className="balance-value">{money(balance)}</div>
        <div className="balance-foot">
          <span>INR · Indian Rupee</span>
          <span>Account {accountId} balance</span>
        </div>
      </section>

      <section className="content-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">WALLET ACTIONS</p>
              <h2>Move your money</h2>
            </div>
            <span className="heading-icon">
              <IndianRupee />
            </span>
          </div>
          <label htmlFor="amount">Amount (₹)</label>
          <div className="amount-input">
            <span>₹</span>
            <input
              id="amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
          <label htmlFor="note">
            Note <small>(optional)</small>
          </label>
          <input
            id="note"
            className="note-input"
            maxLength="120"
            placeholder="What is this for?"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <div className="action-buttons">
            <button className="credit-btn" disabled={busy} onClick={() => submit("credit")}>
              <ArrowDownLeft size={18} /> Add money
            </button>
            <button className="debit-btn" disabled={busy} onClick={() => submit("debit")}>
              <ArrowUpRight size={18} /> Pay money
            </button>
          </div>
          {message && (
            <div className={`notice ${message.type}`}>
              {message.type === "success" ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
              {message.text}
            </div>
          )}
          <p className="hint">Payments are declined if your balance is too low.</p>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ACCOUNT {accountId} ACTIVITY</p>
              <h2>Recent transactions</h2>
            </div>
            <span className="heading-icon">
              <History />
            </span>
          </div>
          {!transactions.length ? (
            <div className="empty">
              <History size={25} />
              <strong>No transactions yet</strong>
              <p>This account&apos;s activity will show up here.</p>
            </div>
          ) : (
            <div className="transaction-list">
              {transactions.map((transaction) => (
                <div className="transaction" key={transaction.id}>
                  <span className={`tx-icon ${transaction.type}`}>
                    {transaction.type === "credit" ? <ArrowDownLeft /> : <ArrowUpRight />}
                  </span>
                  <div className="tx-info">
                    <strong>
                      {transaction.note ||
                        (transaction.type === "credit" ? "Money added" : "Payment")}
                    </strong>
                    <small>
                      {new Date(transaction.createdAt.replace(" ", "T") + "Z").toLocaleString(
                        "en-IN",
                        { dateStyle: "medium", timeStyle: "short" },
                      )}
                    </small>
                  </div>
                  <div className="tx-amount">
                    <strong className={transaction.type}>
                      {transaction.type === "credit" ? "+" : "−"}
                      {money(transaction.amountCents)}
                    </strong>
                    <small>Balance {money(transaction.balanceAfterCents)}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="history-footer">Showing {transactions.length} transaction(s)</div>
        </div>
      </section>

      <footer>
        © {new Date().getFullYear()} NeuroBank
        <span>Built for a simple, secure wallet experience.</span>
      </footer>
    </main>
  );
}
