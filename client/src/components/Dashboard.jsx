import { Link } from "react-router-dom";
import { createElement } from "react";
import {
  ArrowLeftRight,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  CreditCard,
  Plus,
  Send,
  ShieldCheck,
  UserRound,
  Wallet,
} from "lucide-react";
import { useProfileQuery } from "../services/auth.api";
import {
  useCreateAccountMutation,
  useGetAccountQuery,
} from "../services/account.api";
import { useGetHistoryQuery } from "../services/transition.api";
import NotificationBell from "./NotificationBell";

const money = (amount, currency = "INR") =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: /^[A-Z]{3}$/.test(currency || "") ? currency : "INR",
    maximumFractionDigits: 2,
  });

const Dashboard = () => {
  const { data: profile } = useProfileQuery();
  const { data: accountData, isLoading: isAccountLoading } = useGetAccountQuery();
  const account = accountData?.account;
  const accountId = account?._id;
  const accountIsActive =
    String(account?.status || "Active").toLowerCase() === "active";
  const {
    data: historyData,
    isLoading: isHistoryLoading,
  } = useGetHistoryQuery(accountId, { skip: !accountId });
  const [createAccount, { isLoading: isCreating }] = useCreateAccountMutation();
  const transactions = historyData?.transitions || [];
  const firstName = profile?.user?.fullName?.firstName || "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const isIncoming = (tx) =>
    String(tx.toAccount?._id || tx.toAccount) === String(accountId);
  const isOutgoing = (tx) =>
    String(tx.fromAccount?._id || tx.fromAccount) === String(accountId);
  const completed = transactions.filter((tx) => tx.status === "completed");
  const income = completed
    .filter(isIncoming)
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const spending = completed
    .filter(isOutgoing)
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const recent = transactions.slice(0, 5);
  const chartTransactions = [...transactions]
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(-12);
  const chartPoints = chartTransactions.length
    ? chartTransactions.map((tx, index) => {
        const x = chartTransactions.length === 1
          ? 50
          : (index / (chartTransactions.length - 1)) * 100;
        const max = Math.max(...chartTransactions.map((item) => Number(item.amount || 0)), 1);
        const y = 36 - (Number(tx.amount || 0) / max) * 29;
        return `${x},${y}`;
      }).join(" ")
    : "";

  if (isAccountLoading || (accountId && isHistoryLoading)) {
    return (
      <main className="app-content flex flex-1 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-gray-900 dark:border-gray-700 dark:border-t-white" />
      </main>
    );
  }

  if (!account) {
    return (
      <main className="app-content flex flex-1 items-center justify-center">
        <section className="app-card w-full max-w-xl p-8 text-center sm:p-12">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-white">
            <Wallet className="h-8 w-8" />
          </div>
          <p className="mb-2 text-sm font-bold uppercase tracking-[0.16em] text-gray-500 dark:text-gray-400">Your banking, made simpler</p>
          <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">Welcome to NeuroBank, {firstName}</h1>
          <p className="mx-auto mb-7 max-w-md text-sm leading-6 text-gray-500 dark:text-gray-400">Create your first account to see your balance, make transfers, and keep track of your activity in one place.</p>
          <button type="button" onClick={() => createAccount({})} disabled={isCreating} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-400">
            <Plus className="h-4 w-4" /> {isCreating ? "Creating account..." : "Create account"}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="app-content flex-1">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div className="flex items-center gap-3">
            <div>
              <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">
                {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
              </p>
              <h1 className="text-2xl font-extrabold tracking-[-0.05em] text-gray-950 dark:text-white sm:text-[32px]">{greeting}, {firstName}</h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Here is your account at a glance.</p>
            </div>
          </div>
          <NotificationBell
            transactions={transactions}
            accountId={accountId}
            userId={profile?.user?._id}
            currency={account.currency}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <section className="app-card relative overflow-hidden bg-gradient-to-br from-[#1b2b44] via-[#111d2d] to-[#091321] p-5 text-white sm:p-7 xl:col-span-4">
            <div className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-blue-400/15 blur-3xl" />
            <div className="relative">
              <div className="mb-7 flex items-center justify-between">
                <div>
                  <p className="mb-1.5 text-[13px] font-semibold text-white/60">Total balance</p>
                  <p className="text-[32px] font-extrabold tracking-[-0.05em] text-white sm:text-[36px]">{money(account.balance, account.currency)}</p>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm shadow-blue-900/20 dark:bg-blue-500">
                  <Banknote className="h-5 w-5" />
                </span>
              </div>
              <div className="mb-6 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs text-white/85">
                <ShieldCheck className="h-4 w-4 text-blue-200" />
                <span className="truncate">Account ending in {String(account.accountNumber || "").slice(-4)}</span>
                <span className={`ml-auto shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${
                  accountIsActive
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                    : "bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-200"
                }`}>{account.status || "Active"}</span>
              </div>
              <Link to="/accounts" className="inline-flex items-center gap-2 text-sm font-bold text-blue-200 hover:text-white">
                Account details <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>

          <section className="app-card p-5 sm:p-6 xl:col-span-5">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-bold text-gray-900 dark:text-white">Cash flow</h2>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Your recent account activity</p>
              </div>
              <Link to="/history" className="rounded-full border border-gray-200 px-3 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-100 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/10">Recent</Link>
            </div>
            <div className="mb-3 flex flex-wrap gap-x-6 gap-y-2">
              <div><p className="mb-1 text-[11px] text-gray-500 dark:text-gray-400">Money in</p><p className="text-[19px] font-extrabold tracking-tight text-emerald-700 dark:text-emerald-300">{money(income, account.currency)}</p></div>
              <div><p className="mb-1 text-[11px] text-gray-500 dark:text-gray-400">Money out</p><p className="text-[19px] font-extrabold tracking-tight text-gray-700 dark:text-gray-300">{money(spending, account.currency)}</p></div>
            </div>
            <div className="relative h-[112px] w-full">
              <svg viewBox="0 0 100 42" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible text-blue-600 dark:text-blue-400">
                {[12, 24, 36].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="currentColor" strokeOpacity=".16" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />)}
                {chartPoints && (
                  <>
                    <defs>
                      <linearGradient id="cashflow-fill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="currentColor" stopOpacity=".16" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d={`M ${chartPoints} L 100,42 L 0,42 Z`} fill="url(#cashflow-fill)" />
                    <polyline points={chartPoints} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
                  </>
                )}
              </svg>
              {!chartPoints && <p className="absolute inset-0 flex items-center justify-center text-xs text-gray-400">Activity will appear here</p>}
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-gray-400"><span>Recent</span><span>Now</span></div>
          </section>

          <section className="app-card p-5 sm:p-6 xl:col-span-3">
            <div className="mb-5 flex items-center justify-between">
              <div><h2 className="text-[15px] font-bold text-gray-900 dark:text-white">Quick actions</h2><p className="mt-1 text-xs text-gray-500 dark:text-gray-400">What would you like to do?</p></div>
              <span className="text-xs font-medium text-gray-400">↗</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Send money", icon: Send, to: "/transfer" },
                { label: "My accounts", icon: CreditCard, to: "/accounts" },
                { label: "Transactions", icon: ArrowLeftRight, to: "/history" },
                { label: "Profile", icon: UserRound, to: "/profile" },
              ].map(({ label, icon, to }) => (
                <Link key={to} to={to} className="group flex min-h-[92px] flex-col justify-between rounded-2xl border border-gray-200 bg-gray-50 p-3 transition hover:-translate-y-0.5 hover:border-blue-200 hover:bg-white hover:shadow-sm dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-blue-400/30 dark:hover:bg-white/[0.07]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white dark:bg-blue-500">{createElement(icon, { className: "h-[17px] w-[17px]" })}</span>
                  <span className="flex items-center justify-between text-[11px] font-bold text-gray-700 dark:text-gray-200">{label}<ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" /></span>
                </Link>
              ))}
            </div>
          </section>

          <section className="app-card overflow-hidden xl:col-span-8">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-white/10 sm:px-6">
              <div><h2 className="text-[15px] font-bold text-gray-900 dark:text-white">Recent transactions</h2><p className="mt-1 text-xs text-gray-500 dark:text-gray-400">A look at your latest activity</p></div>
              <Link to="/history" className="text-xs font-bold text-gray-700 hover:text-black dark:text-gray-300 dark:hover:text-white">View all <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></Link>
            </div>
            {recent.length ? (
              <div className="divide-y divide-gray-100 dark:divide-white/10">
                {recent.map((tx) => {
                  const incoming = isIncoming(tx);
                  const accountLabel = incoming ? tx.fromAccount : tx.toAccount;
                  return (
                    <div key={tx._id} className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        incoming
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                          : "bg-blue-50 text-blue-700 dark:bg-blue-400/10 dark:text-blue-200"
                      }`}>
                        {incoming ? <ArrowDownLeft className="h-[18px] w-[18px]" /> : <ArrowUpRight className="h-[18px] w-[18px]" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-bold text-gray-900 dark:text-white">{incoming ? "Money received" : "Money sent"}</span>
                        <span className="block truncate text-[11px] text-gray-500 dark:text-gray-400">{accountLabel?.accountNumber ? `Account ending ${String(accountLabel.accountNumber).slice(-4)}` : "Bank transfer"} · {new Date(tx.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                      </span>
                      <span className={`shrink-0 text-right text-[13px] font-extrabold ${incoming ? "text-emerald-700 dark:text-emerald-300" : "text-gray-900 dark:text-white"}`}>{incoming ? "+" : "−"}{money(tx.amount, account.currency)}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="px-6 py-12 text-center">
                <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-200"><ArrowLeftRight className="h-5 w-5" /></span>
                <p className="text-sm font-bold text-gray-800 dark:text-white">No transactions yet</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Your recent activity will appear here.</p>
              </div>
            )}
          </section>

          <section className="app-card flex flex-col justify-between bg-gradient-to-br from-blue-50 to-white p-5 dark:from-[#14233a] dark:to-[#111d2d] sm:p-6 xl:col-span-4">
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white dark:bg-blue-500"><ShieldCheck className="h-5 w-5" /></div>
              <h2 className="text-[15px] font-bold text-gray-900 dark:text-white">Your account, at a glance</h2>
              <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-gray-400">Review your account status and recent activity from one place.</p>
            </div>
            <div className="mt-5 flex items-center justify-between rounded-xl bg-white px-3 py-2.5 dark:bg-white/5">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Account status</span>
              <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${
                accountIsActive
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-gray-700 dark:text-gray-300"
              }`}><span className={`h-1.5 w-1.5 rounded-full ${
                accountIsActive ? "bg-emerald-500" : "bg-gray-600 dark:bg-gray-300"
              }`} /> {account.status || "Active"}</span>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
};

export default Dashboard;
