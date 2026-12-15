import { createElement, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CalendarDays,
  Clock3,
  RefreshCw,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useGetAccountQuery } from "../services/account.api";
import { useGetHistoryQuery } from "../services/transition.api";

const formatMoney = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

const formatDate = (dateString) =>
  new Date(dateString).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const formatTime = (dateString) =>
  new Date(dateString).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });

const History = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const { data: accountData, isLoading: isAccountLoading } = useGetAccountQuery();
  const account = accountData?.account;
  const accountId = account?._id;
  const {
    data: historyData,
    isLoading: isHistoryLoading,
    isFetching,
    refetch,
  } = useGetHistoryQuery(accountId, { skip: !accountId });
  const transactions = historyData?.transitions || [];
  const normalizedQuery = searchTerm.trim().toLowerCase();

  const visibleTransactions = transactions.filter((tx) => {
    if (!normalizedQuery) return true;
    const isDebit =
      String(tx.fromAccount?._id || tx.fromAccount) === String(accountId);
    const otherAccount = isDebit ? tx.toAccount : tx.fromAccount;
    return [
      tx._id,
      tx.status,
      tx.amount,
      tx.note,
      isDebit ? "money sent outbound debit" : "money received inbound credit",
      otherAccount?.accountNumber,
      formatDate(tx.createdAt),
    ].some((value) => String(value || "").toLowerCase().includes(normalizedQuery));
  });

  const completedTransactions = transactions.filter(
    (tx) => tx.status === "completed",
  );
  const moneyIn = completedTransactions
    .filter(
      (tx) =>
        String(tx.toAccount?._id || tx.toAccount) === String(accountId),
    )
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const moneyOut = completedTransactions
    .filter(
      (tx) =>
        String(tx.fromAccount?._id || tx.fromAccount) === String(accountId),
    )
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

  if (isAccountLoading || isHistoryLoading) {
    return (
      <main className="app-content flex flex-1 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600 dark:border-blue-300/10 dark:border-t-blue-400" />
      </main>
    );
  }

  return (
    <main className="app-content flex-1">
      <div className="mx-auto max-w-[1400px]">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">
              Account activity
            </p>
            <h1 className="text-3xl font-extrabold tracking-[-0.05em] text-gray-950 dark:text-white sm:text-[38px]">
              Transactions
            </h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Review money moving in and out of your account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-bold text-gray-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800 disabled:opacity-60 dark:border-white/10 dark:bg-[#111d2d] dark:text-gray-200 dark:hover:border-blue-400/30 dark:hover:bg-blue-400/10 dark:hover:text-blue-200"
          >
            <RefreshCw className={`h-4 w-4 text-blue-600 dark:text-blue-300 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </header>

        <section className="mb-5 grid gap-3 sm:grid-cols-3">
          {[
            {
              label: "Transactions",
              value: String(transactions.length),
              detail: "Recent account activity",
              icon: Wallet,
              accent: "bg-blue-600 dark:bg-blue-500",
            },
            {
              label: "Money received",
              value: formatMoney(moneyIn),
              detail: "Completed incoming transfers",
              icon: ArrowDownLeft,
              accent: "bg-emerald-600 dark:bg-emerald-500",
            },
            {
              label: "Money sent",
              value: formatMoney(moneyOut),
              detail: "Completed outgoing transfers",
              icon: ArrowUpRight,
              accent: "bg-indigo-600 dark:bg-indigo-500",
            },
          ].map(({ label, value, detail, icon, accent }) => (
            <section key={label} className="app-card flex items-center gap-4 p-4 sm:p-5">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-md shadow-blue-900/10 ${accent}`}>
                {createElement(icon, { className: "h-5 w-5" })}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {label}
                </span>
                <span className="mt-1 block truncate text-xl font-extrabold tracking-tight text-gray-950 dark:text-white">
                  {value}
                </span>
                <span className="mt-0.5 block truncate text-[10px] text-gray-400 dark:text-gray-500">
                  {detail}
                </span>
              </span>
            </section>
          ))}
        </section>

        <section className="app-card overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-gray-100 p-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="text-base font-extrabold text-gray-950 dark:text-white">
                Recent activity
              </h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {visibleTransactions.length} of {transactions.length} transactions
              </p>
            </div>
            <label className="relative block w-full sm:max-w-[320px]">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                placeholder="Search amount, account or status"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                aria-label="Search transactions"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:focus:border-blue-400 dark:focus:bg-[#111d2d]"
              />
            </label>
          </div>

          {visibleTransactions.length ? (
            <div className="divide-y divide-gray-100 dark:divide-white/[0.06]">
              {visibleTransactions.map((tx) => {
                const isDebit =
                  String(tx.fromAccount?._id || tx.fromAccount) === String(accountId);
                const otherAccount = isDebit ? tx.toAccount : tx.fromAccount;
                const Icon = isDebit ? ArrowUpRight : ArrowDownLeft;
                const status = String(tx.status || "unknown").toLowerCase();
                const statusStyle =
                  status === "completed"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                    : status === "pending"
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
                      : "bg-red-50 text-red-700 dark:bg-red-400/10 dark:text-red-300";
                return (
                  <article
                    key={tx._id}
                    className="flex flex-wrap items-center gap-3 px-4 py-4 transition hover:bg-blue-50/40 dark:hover:bg-white/[0.025] sm:flex-nowrap sm:gap-4 sm:px-5"
                  >
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                      isDebit
                        ? "bg-blue-50 text-blue-700 dark:bg-blue-400/10 dark:text-blue-200"
                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                    }`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-extrabold text-gray-900 dark:text-white">
                        {isDebit ? "Money sent" : "Money received"}
                      </span>
                      <span className="mt-1 block truncate text-[11px] text-gray-500 dark:text-gray-400">
                        {isDebit ? "To" : "From"}{" "}
                        {otherAccount?.accountNumber
                          ? `account ending ${String(otherAccount.accountNumber).slice(-4)}`
                          : "NeuroBank account"}
                        {tx.note ? ` · ${tx.note}` : ""}
                      </span>
                      <span className="mt-1 block truncate font-mono text-[10px] font-semibold text-gray-400 dark:text-gray-500">
                        ID: #{tx._id}
                      </span>
                    </span>
                    <span className="order-3 flex w-full items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400 sm:order-none sm:w-auto sm:flex-col sm:items-start sm:gap-1">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 text-gray-400" />
                        {formatDate(tx.createdAt)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 sm:ml-5">
                        <Clock3 className="h-3.5 w-3.5 text-gray-400" />
                        {formatTime(tx.createdAt)}
                      </span>
                    </span>
                    <span className="ml-auto text-right sm:ml-0 sm:min-w-[130px]">
                      <span className="block whitespace-nowrap text-sm font-extrabold text-gray-950 dark:text-white">
                        {isDebit ? "−" : "+"}
                        {formatMoney(tx.amount)}
                      </span>
                      <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.12em] ${statusStyle}`}>
                        {status}
                      </span>
                    </span>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="px-6 py-16 text-center">
              <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-400/10 dark:text-blue-300">
                <Search className="h-6 w-6" />
              </span>
              <h3 className="text-sm font-extrabold text-gray-900 dark:text-white">
                {searchTerm ? "No matching transactions" : "No transactions yet"}
              </h3>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-gray-500 dark:text-gray-400">
                {searchTerm
                  ? "Try another account number, amount, or status."
                  : "When you send or receive money, your activity will appear here."}
              </p>
            </div>
          )}
        </section>

        <div className="mt-5 flex items-center justify-center gap-2 pb-2 text-[11px] font-medium text-gray-400 dark:text-gray-500">
          <ShieldCheck className="h-4 w-4 text-blue-500 dark:text-blue-300" />
          Your account activity is shown securely
          {account?.accountNumber && (
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <Building2 className="ml-2 h-3.5 w-3.5" />
              Account ending {String(account.accountNumber).slice(-4)}
            </span>
          )}
        </div>
      </div>
    </main>
  );
};

export default History;
