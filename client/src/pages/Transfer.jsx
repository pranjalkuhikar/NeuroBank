import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  AlertCircle,
  History,
  ShieldCheck,
  User,
} from "lucide-react";
import { useProfileQuery } from "../services/auth.api";
import { useGetAccountQuery } from "../services/account.api";
import {
  useCreateTransitionMutation,
  useGetHistoryQuery,
} from "../services/transition.api";
import { useDispatch } from "react-redux";
import { accountApi } from "../services/account.api";
import CelebrationBurst from "../components/CelebrationBurst";
import TransactionPinModal from "../components/TransactionPinModal";

const Transfer = () => {
  const [step, setStep] = useState(1);
  const [errorMsg, setErrorMsg] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [formData, setFormData] = useState({
    recipientName: "",
    accountNumber: "",
    bankName: "",
    amount: "",
    note: "",
  });

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { data: profileData } = useProfileQuery();
  const hasPin = Boolean(profileData?.user?.hasPin);
  const { data: accountData, isLoading: isAccountLoading } =
    useGetAccountQuery();
  const accountId = accountData?.account?._id;

  const { data: historyData } = useGetHistoryQuery(accountId, {
    skip: !accountId,
  });

  const [
    createTransition,
    { isLoading: isTransitioning, data: transitionResponse },
  ] = useCreateTransitionMutation();

  const handleNext = () => {
    setErrorMsg("");
    const parsedAmount = Number(formData.amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg("Enter a valid positive transfer amount.");
      return;
    }
    if (Math.abs(parsedAmount * 100 - Math.round(parsedAmount * 100)) > 1e-8) {
      setErrorMsg("Amount can have at most 2 decimal places.");
      return;
    }
    if (
      accountData?.account?.accountNumber &&
      String(formData.accountNumber).trim() === String(accountData.account.accountNumber).trim()
    ) {
      setErrorMsg("You cannot transfer money to the same source account.");
      return;
    }
    setIdempotencyKey(crypto.randomUUID());
    setPin("");
    setStep(2);
    if (profileData?.user && !hasPin) {
      setShowPinSetup(true);
    }
  };
  const handleBack = () => {
    setErrorMsg("");
    setPin("");
    setStep(1);
  };

  const handleConfirmTransfer = async () => {
    if (!hasPin) {
      setShowPinSetup(true);
      return;
    }

    if (!/^\d{4}$/.test(pin)) {
      setErrorMsg("Enter your 4-digit transaction PIN to authorize this transfer.");
      return;
    }

    if (accountData?.account?.balance < Number(formData.amount)) {
      setErrorMsg("Insufficient balance for this transfer.");
      return;
    }

    setErrorMsg("");
    if (!accountId) {
      setErrorMsg("Your account details are not loaded. Please refresh.");
      return;
    }

    try {
      const requestKey = idempotencyKey || crypto.randomUUID();
      if (!idempotencyKey) setIdempotencyKey(requestKey);

      const result = await createTransition({
        fromAccount: accountId,
        toAccount: formData.accountNumber.trim(),
        amount: Number(formData.amount),
        note: formData.note.trim(),
        pin,
        idempotencyKey: requestKey,
      }).unwrap();

      if (result) {
        // Invalidate account cache to refetch balance in real-time
        dispatch(accountApi.util.invalidateTags(["Account"]));
        setPin("");
        setStep(3);
      }
    } catch (err) {
      if (err?.data?.code === "PIN_NOT_SET") {
        setShowPinSetup(true);
      }
      setErrorMsg(
        err?.data?.message || "Something went wrong. Please try again.",
      );
    }
  };

  // Derive recent payees from history (accounts we sent money TO)
  const recentPayees =
    historyData?.transitions
      ?.filter(
        (t) =>
          String(t.fromAccount?._id || t.fromAccount) === String(accountId),
      )
      ?.reduce((acc, current) => {
        const exists = acc.find(
          (p) => p.accountNumber === current.toAccount?.accountNumber,
        );
        if (!exists && current.toAccount) {
          acc.push({
            id: current._id,
            accountNumber: current.toAccount.accountNumber,
            label: `Account ...${current.toAccount.accountNumber.slice(-4)}`,
          });
        }
        return acc;
      }, [])
      ?.slice(0, 5) || [];

  const renderStepIcon = (stepNum) => {
    if (step > stepNum)
      return <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />;
    return (
      <div
        className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-[10px] font-bold
        ${step === stepNum ? "border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-400/10 dark:text-blue-300" : "border-gray-300 text-gray-400 dark:border-white/15"}`}
      >
        {stepNum}
      </div>
    );
  };

  if (isAccountLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#f3f6fc] dark:bg-[#091321]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400" />
      </div>
    );
  }

  const account = accountData?.account;
  const accountIsActive =
    String(account?.status || "Active").toLowerCase() === "active";

  return (
    <main className="app-content flex-1">
      <div className="mx-auto max-w-[1180px]">
        <header className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300">
              Move money
            </p>
            <h1 className="text-3xl font-extrabold tracking-[-0.05em] text-gray-950 dark:text-white sm:text-4xl">
              Transfer money
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-6 text-gray-500 dark:text-gray-400">
              Add a recipient, choose an amount, then review everything before sending.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-blue-100 bg-white p-2.5 shadow-sm dark:border-white/10 dark:bg-[#111d2d]">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center gap-2 px-1 sm:px-2">
                {renderStepIcon(s)}
                <span className={`text-xs font-bold ${step >= s ? "text-gray-900 dark:text-white" : "text-gray-400"}`}>
                  {s === 1 ? "Details" : s === 2 ? "Review" : "Done"}
                </span>
                {s < 3 && <ArrowRight className="h-3 w-3 text-gray-300 dark:text-gray-600" />}
              </div>
            ))}
          </div>
        </header>

        {step === 1 && recentPayees.length > 0 && (
          <section className="app-card mb-5 p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <History className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                Recent recipients
              </h2>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {recentPayees.map((payee) => (
                <button
                  key={payee.id}
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      recipientName: "",
                      accountNumber: payee.accountNumber,
                    })
                  }
                  className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    formData.accountNumber === payee.accountNumber
                      ? "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-400/40 dark:bg-blue-400/10 dark:text-blue-200"
                      : "border-gray-200 bg-white text-gray-600 hover:border-blue-200 dark:border-white/10 dark:bg-[#111d2d] dark:text-gray-300"
                  }`}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white dark:bg-blue-500">
                    <User className="h-3.5 w-3.5" />
                  </span>
                  {payee.label}
                </button>
              ))}
            </div>
          </section>
        )}

          {/* Transfer Logic */}
          {step === 1 && (
              <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {errorMsg && (
                  <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-300">
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <p className="font-bold">{errorMsg}</p>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Source Account Card */}
                <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#1b2b44] via-[#142746] to-[#091321] p-6 text-white shadow-xl shadow-blue-950/15 sm:p-7">
                  <div className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full border border-blue-200/15" />
                  <div className="pointer-events-none absolute -right-4 -top-8 h-36 w-36 rounded-full bg-blue-400/10 blur-2xl" />

                  <div className="relative flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-100/70">
                        Source account
                      </p>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {account?.accountType === "saving" ? "Savings" : "Everyday"} account
                      </p>
                    </div>
                    <span className={`rounded-full border px-3 py-1 text-[9px] font-bold uppercase tracking-wider ${
                      accountIsActive
                        ? "border-emerald-300/25 bg-emerald-400/10 text-emerald-100"
                        : "border-white/15 bg-white/10 text-white/85"
                    }`}>
                      {account?.status || "Active"}
                    </span>
                  </div>

                  <div className="relative mb-7 mt-8">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">
                      Account ending in
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold tracking-[0.16em] text-white">
                      {account?.accountNumber
                        ? `**** ${account.accountNumber.slice(-4)}`
                        : "Loading..."}
                    </p>
                  </div>

                  <div className="relative border-t border-white/15 pt-4">
                    <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.16em] text-white/50">
                      Available balance
                    </p>
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-3xl font-extrabold tracking-tight text-white">
                        {account?.currency === "INR" ? "₹" : "$"}
                        {account?.balance?.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                        {account?.currency}
                      </span>
                    </div>
                  </div>
                </section>

                {/* Recipient Input */}
                <div className="app-card p-5 sm:p-6">
                  <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white dark:bg-blue-500">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">Recipient details</h2>
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">Who are you sending money to?</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="group">
                      <label className="mb-2 block px-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">
                        Recipient name
                      </label>
                      <input
                        type="text"
                        placeholder="Full name"
                        aria-label="Recipient name"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-sm font-semibold text-gray-900 transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-blue-400 dark:focus:bg-[#111d2d] dark:focus:ring-blue-400/10"
                        value={formData.recipientName}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            recipientName: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="group">
                      <label className="mb-2 block px-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">
                        Account number
                      </label>
                      <div className="relative">
                        <Building2 className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-300" />
                        <input
                          type="text"
                          placeholder="Enter account number"
                          aria-label="Recipient account number"
                          className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pl-11 pr-4 font-mono text-sm font-semibold text-gray-900 transition placeholder:font-sans placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-blue-400 dark:focus:bg-[#111d2d] dark:focus:ring-blue-400/10"
                          value={formData.accountNumber}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              accountNumber: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Amount Selection */}
              <div className="app-card relative overflow-hidden p-5 sm:p-7">
                <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-blue-500/[0.06] blur-3xl dark:bg-blue-400/[0.08]"></div>

                <div className="relative grid grid-cols-1 items-end gap-7 lg:grid-cols-5">
                  <div className="space-y-5 lg:col-span-3">
                    <div>
                      <h3 className="mb-4 text-sm font-extrabold text-gray-900 dark:text-white">
                        Transfer Amount
                      </h3>
                      <div className="relative group">
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 text-4xl font-black text-blue-200 transition-colors group-focus-within:text-blue-500 dark:text-blue-300/30 dark:group-focus-within:text-blue-300">
                          {account?.currency === "INR" ? "₹" : "$"}
                        </span>
                        <input
                          type="number"
                          placeholder="0.00"
                          min="0.01"
                          step="0.01"
                          aria-label="Transfer amount"
                          className="w-full border-b-2 border-gray-200 bg-transparent py-4 pl-11 text-5xl font-extrabold tracking-tight text-gray-950 outline-none transition placeholder:text-gray-200 focus:border-blue-500 dark:border-white/10 dark:text-white dark:placeholder:text-white/10 dark:focus:border-blue-400 sm:text-6xl"
                          value={formData.amount}
                          onChange={(e) =>
                            setFormData({ ...formData, amount: e.target.value })
                          }
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[100, 500, 1000, 5000].map((val) => (
                        <button
                          type="button"
                          key={val}
                          onClick={() =>
                            setFormData({ ...formData, amount: val.toString() })
                          }
                          className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-800 transition hover:border-blue-300 hover:bg-blue-600 hover:text-white dark:border-blue-300/10 dark:bg-blue-400/[0.08] dark:text-blue-200 dark:hover:bg-blue-500 dark:hover:text-white"
                        >
                          +{val}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-2 w-full">
                    <label className="mb-2 block px-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">
                      Note / Reference
                    </label>
                    <textarea
                      rows="3"
                      placeholder="What's this for?"
                      aria-label="Transfer note"
                      className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-sm font-medium text-gray-900 transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-blue-400 dark:focus:bg-[#111d2d] dark:focus:ring-blue-400/10"
                      value={formData.note}
                      onChange={(e) =>
                        setFormData({ ...formData, note: e.target.value })
                      }
                    ></textarea>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  disabled={!formData.amount || !formData.accountNumber}
                  onClick={handleNext}
                  className="group relative flex items-center gap-3 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-blue-700 active:translate-y-0 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Review Transaction
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="mx-auto max-w-xl animate-in fade-in zoom-in-95 duration-500">
              <div className="relative group">
                <div className="absolute -inset-1 rounded-[28px] bg-gradient-to-r from-blue-500/15 via-indigo-500/10 to-blue-300/15 blur-xl"></div>
                <div className="relative overflow-hidden rounded-[26px] border border-gray-200 bg-white shadow-xl shadow-blue-950/[0.06] dark:border-white/10 dark:bg-[#111d2d] dark:shadow-black/20">
                  <div className="border-b border-gray-100 bg-gradient-to-r from-blue-50 to-white px-5 py-5 dark:border-white/10 dark:from-[#172944] dark:to-[#111d2d] sm:px-7">
                    <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white dark:bg-blue-500">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <h3 className="text-center text-lg font-extrabold text-gray-950 dark:text-white">
                      Review Transaction
                    </h3>
                    <p className="mt-1 text-center text-xs text-gray-500 dark:text-gray-400">
                      Please verify the details before sending
                    </p>
                  </div>

                  <div className="space-y-6 p-5 sm:p-7">
                    {errorMsg && (
                      <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-300">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <p className="font-bold">{errorMsg}</p>
                      </div>
                    )}

                    <div className="rounded-2xl bg-gradient-to-br from-[#1b2b44] via-[#142746] to-[#091321] px-4 py-6 text-center text-white">
                      <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-100/70">
                        You are sending
                      </p>
                      <h2 className="break-all text-4xl font-extrabold tracking-tight sm:text-5xl">
                        {account?.currency === "INR" ? "₹" : "$"}{Number(formData.amount).toLocaleString("en-IN")}
                      </h2>
                      <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-white/50">{account?.currency || "INR"}</p>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-500 dark:text-gray-400">
                          Recipient
                        </span>
                        <span className="text-sm font-bold text-gray-900 dark:text-white">
                          {formData.recipientName || "Recipient"}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-500 dark:text-gray-400">
                          Account Number
                        </span>
                        <span className="break-all text-sm font-bold text-gray-900 dark:text-white font-mono">
                          {formData.accountNumber}
                        </span>
                      </div>
                      {formData.note && (
                        <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
                          <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-500 dark:text-gray-400">
                            Reference
                          </span>
                          <span className="max-w-[65%] break-words text-right text-sm font-medium text-gray-700 dark:text-gray-300">
                            {formData.note}
                          </span>
                        </div>
                      )}
                    </div>

                    {!hasPin ? (
                      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 dark:border-amber-400/25 dark:bg-amber-400/10">
                        <div className="flex items-start gap-3">
                          <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" />
                          <div className="flex-1">
                            <p className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
                              4-digit Transaction PIN required
                            </p>
                            <p className="mt-1 text-xs leading-5 text-amber-800/80 dark:text-amber-200/80">
                              Set your 4-digit PIN before completing your first transfer.
                            </p>
                            <button
                              type="button"
                              onClick={() => setShowPinSetup(true)}
                              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-amber-700 dark:bg-amber-500"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              Set 4-digit PIN
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 dark:border-blue-400/20 dark:bg-blue-400/[0.06]">
                        <div className="mb-2 flex items-center justify-between">
                          <label
                            htmlFor="transfer-pin-input"
                            className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-blue-800 dark:text-blue-200"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Enter 4-digit Transaction PIN
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowPin((visible) => !visible)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline dark:text-blue-300"
                          >
                            {showPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {showPin ? "Hide" : "Show"}
                          </button>
                        </div>
                        <input
                          id="transfer-pin-input"
                          type={showPin ? "text" : "password"}
                          inputMode="numeric"
                          maxLength={4}
                          autoComplete="off"
                          placeholder="••••"
                          value={pin}
                          onChange={(e) => {
                            setErrorMsg("");
                            setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                          }}
                          className="w-full rounded-xl border border-blue-200 bg-white px-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.6em] text-gray-950 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 dark:border-white/10 dark:bg-[#0b1728] dark:text-white dark:focus:border-blue-400"
                        />
                      </div>
                    )}

                    <div className="flex gap-3 pt-1">
                      <button
                        onClick={handleBack}
                        disabled={isTransitioning}
                        className="flex-1 rounded-xl border border-gray-200 px-4 py-3.5 text-sm font-bold text-gray-700 transition hover:bg-gray-50 dark:border-white/10 dark:text-gray-200 dark:hover:bg-white/[0.05]"
                      >
                        Back
                      </button>
                      <button
                        onClick={handleConfirmTransfer}
                        disabled={isTransitioning}
                        className="flex-[2] relative flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-blue-700 active:translate-y-0 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:opacity-50"
                      >
                        {isTransitioning ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <>
                            Confirm transfer
                            <CheckCircle2 className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="mx-auto max-w-xl animate-in zoom-in-95 fade-in duration-500">
              <div className="relative overflow-hidden rounded-[28px] border border-blue-100 bg-gradient-to-br from-white via-blue-50 to-slate-100 px-5 py-8 text-center shadow-[0_16px_44px_rgba(27,54,94,0.07)] dark:border-blue-300/10 dark:from-[#172944] dark:via-[#111d2d] dark:to-[#0b1422] dark:shadow-none sm:px-8 sm:py-10">
                <CelebrationBurst label="Congratulations!" />

                <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-[22px] bg-blue-600 text-white shadow-lg shadow-blue-900/20 dark:bg-blue-500">
                  <CheckCircle2 className="h-8 w-8" />
                </div>

              <h2 className="relative mb-2 text-3xl font-extrabold tracking-tight text-gray-950 dark:text-white sm:text-4xl">
                Transfer Complete
              </h2>
              <p className="relative mx-auto mb-7 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-300">
                Your transfer of <strong className="text-gray-950 dark:text-white">{account?.currency === "INR" ? "₹" : "$"}{Number(formData.amount).toLocaleString("en-IN")}</strong> to <strong className="text-gray-950 dark:text-white">{formData.recipientName || "your recipient"}</strong> is complete.
              </p>

              <div className="relative mb-6 space-y-2 rounded-2xl border border-gray-200 bg-white/80 p-4 text-left dark:border-white/10 dark:bg-white/[0.04]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-500 dark:text-gray-400">Transaction reference</span>
                  <span className="max-w-[55%] truncate font-mono text-xs font-bold text-gray-800 dark:text-gray-200">
                    #{transitionResponse?.transition?._id}
                  </span>
                </div>
                {formData.note && (
                  <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-2 dark:border-white/10">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-500 dark:text-gray-400">Note</span>
                    <span className="max-w-[55%] truncate text-xs font-semibold text-gray-700 dark:text-gray-300">
                      {formData.note}
                    </span>
                  </div>
                )}
              </div>

              <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setPin("");
                    setIdempotencyKey("");
                    setFormData({
                      recipientName: "",
                      accountNumber: "",
                      bankName: "",
                      amount: "",
                      note: "",
                    });
                  }}
                  className="rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-900/15 transition hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400"
                >
                  New Transfer
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/history")}
                  className="rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm font-extrabold text-gray-700 transition hover:bg-gray-50 dark:border-white/10 dark:bg-white/[0.05] dark:text-gray-200 dark:hover:bg-white/10"
                >
                  View Activity
                </button>
              </div>
              </div>
            </div>
          )}
      </div>
      <TransactionPinModal
        isOpen={showPinSetup}
        mode="setup"
        allowDismiss={false}
        onSuccess={() => {
          setShowPinSetup(false);
          setErrorMsg("");
        }}
      />
    </main>
  );
};

export default Transfer;
