import { createElement } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CircleDollarSign,
  CreditCard,
  Loader2,
  Plus,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useProfileQuery } from "../services/auth.api";
import { useCreateAccountMutation, useGetAccountQuery } from "../services/account.api";
import BrandLogo from "../components/BrandLogo";

const money = (amount, currency = "INR") =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: /^[A-Z]{3}$/.test(currency) ? currency : "INR",
    minimumFractionDigits: 2,
  });

const Accounts = () => {
  const navigate = useNavigate();
  const { data: profile } = useProfileQuery();
  const { data, isLoading, error, refetch } = useGetAccountQuery();
  const [createAccount, { isLoading: isCreating, error: createError }] = useCreateAccountMutation();

  if (isLoading) {
    return <main className="app-content flex flex-1 items-center justify-center"><Loader2 className="h-9 w-9 animate-spin text-blue-600 dark:text-blue-400" /></main>;
  }

  if (!data?.account) {
    const notFound = error?.status === 404 || (!error && !data?.account);
    return (
      <main className="app-content flex flex-1 items-center justify-center">
        <section className="app-card w-full max-w-xl p-8 text-center sm:p-12">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-900/15 dark:bg-blue-500"><Wallet className="h-8 w-8" /></div>
          <h1 className="mb-2 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">{notFound ? "Open your NeuroBank account" : "Your account isn't available"}</h1>
          <p className="mx-auto mb-6 max-w-md text-sm leading-6 text-gray-500 dark:text-gray-400">
            {notFound ? "Create your account to start managing your money and making transfers." : "We couldn't load your account details. Please try again in a moment."}
          </p>
          {createError && <p role="alert" className="mb-4 text-sm text-red-600">We couldn't create your account. Please try again.</p>}
          {notFound ? (
            <button type="button" onClick={() => createAccount({})} disabled={isCreating} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-400">
              <Plus className="h-4 w-4" /> {isCreating ? "Creating account..." : "Create account"}
            </button>
          ) : (
            <button type="button" onClick={() => refetch()} className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white dark:bg-blue-500">Retry</button>
          )}
        </section>
      </main>
    );
  }

  const account = data.account;
  const accountIsActive =
    String(account.status || "Active").toLowerCase() === "active";
  const firstName = profile?.user?.fullName?.firstName || "";
  const lastName = profile?.user?.fullName?.lastName || "";
  const accountTitle =
    account.accountType === "saving" ? "Savings account" : "Everyday account";
  const accountNumber = String(account.accountNumber || "");
  const formattedAccountNumber = accountNumber.replace(/(.{4})/g, "$1 ").trim();

  return (
    <main className="app-content flex-1">
      <div className="mx-auto max-w-[1240px]">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-3">
            <div>
              <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">Your banking at a glance</p>
              <h1 className="text-3xl font-extrabold tracking-[-0.05em] text-gray-950 dark:text-white sm:text-[38px]">My account</h1>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Account information and available balance.</p>
            </div>
          </div>
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-[11px] font-bold ${
            accountIsActive
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
              : "bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-300"
          }`}><span className={`h-1.5 w-1.5 rounded-full ${
            accountIsActive ? "bg-emerald-500" : "bg-gray-500 dark:bg-gray-300"
          }`} /> {account.status || "Active"}</span>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.4fr_.8fr]">
          <div>
            <section className="relative min-h-[310px] overflow-hidden rounded-[28px] border border-blue-200/10 bg-gradient-to-br from-[#1b2b44] via-[#111d2d] to-[#091321] p-6 text-white shadow-[0_24px_60px_rgba(9,19,33,.28)] sm:p-8">
              <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/[0.08]" />
              <div className="pointer-events-none absolute -right-2 -top-16 h-56 w-56 rounded-full border border-white/[0.06]" />
              <div className="pointer-events-none absolute -right-10 top-4 h-40 w-40 rounded-full bg-blue-500/10 blur-3xl" />
              <div className="relative flex min-h-[258px] flex-col justify-between">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <BrandLogo inverse compact />
                    <p className="mt-3 text-xs font-medium text-white/55">{accountTitle}</p>
                  </div>
                  <span className={`rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                    accountIsActive
                      ? "border-emerald-300/25 bg-emerald-400/10 text-emerald-100"
                      : "border-white/15 bg-white/[0.06] text-white/75"
                  }`}>
                    {account.status || "Active"}
                  </span>
                </div>
                <div className="py-7">
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">Available balance</p>
                  <p className="text-3xl font-extrabold tracking-[-0.05em] sm:text-[40px]">{money(account.balance, account.currency)}</p>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-4 border-t border-white/10 pt-4">
                  <div>
                    <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.14em] text-white/45">Account holder</p>
                    <p className="text-xs font-semibold tracking-wide">{firstName} {lastName}</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.14em] text-white/45">Account number</p>
                    <p className="font-mono text-sm font-bold tracking-[0.12em]">{formattedAccountNumber || "—"}</p>
                  </div>
                </div>
              </div>
            </section>

            <section className="app-card mt-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white">Ready to move money?</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Review and confirm a transfer in a few steps.</p>
              </div>
              <button type="button" onClick={() => navigate("/transfer")} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400"><ArrowRight className="h-4 w-4" /> Send money</button>
            </section>
          </div>

          <div className="space-y-5">
            <section className="app-card p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white dark:bg-blue-500"><ShieldCheck className="h-[18px] w-[18px]" /></span>
                <div><h2 className="text-sm font-extrabold text-gray-900 dark:text-white">Account status</h2><p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">Your current account standing</p></div>
              </div>
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-white/[0.06] dark:bg-white/[0.04]">
                <div className={`flex items-center gap-2 text-sm font-bold ${accountIsActive ? "text-emerald-700 dark:text-emerald-300" : "text-gray-800 dark:text-gray-200"}`}><Check className="h-4 w-4" /> {account.status || "Active"}</div>
                <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-gray-400">{accountIsActive ? "Your account is active for everyday banking." : "Some account services may be unavailable while this status is in place."}</p>
              </div>
            </section>
            <section className="app-card p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">Account details</h2>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Your account information at a glance</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Account type", value: account.accountType || "Personal", icon: CreditCard },
                  { label: "Currency", value: account.currency || "INR", icon: CircleDollarSign },
                ].map(({ label, value, icon }) => (
                  <div key={label} className="min-w-0 rounded-2xl border border-gray-100 bg-gray-50 p-3 dark:border-white/[0.06] dark:bg-white/[0.04]">
                    <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white dark:bg-blue-500">
                      {createElement(icon, { className: "h-4 w-4" })}
                    </span>
                    <p className="text-[9px] font-extrabold uppercase tracking-widest text-gray-400">{label}</p>
                    <p className="mt-1 truncate text-sm font-bold capitalize text-gray-900 dark:text-white">{value}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Accounts;
