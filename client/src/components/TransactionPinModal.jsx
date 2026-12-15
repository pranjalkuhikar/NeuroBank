import { useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck, X } from "lucide-react";
import { useSetPinMutation } from "../services/auth.api";

const sanitizePin = (value) => String(value || "").replace(/\D/g, "").slice(0, 4);

const TransactionPinModal = ({
  isOpen,
  mode = "setup",
  allowDismiss = false,
  onDismiss,
  onSuccess,
}) => {
  const [currentPin, setCurrentPin] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPins, setShowPins] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [setTransactionPin, { isLoading }] = useSetPinMutation();

  if (!isOpen) return null;

  const isChange = mode === "change";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (isChange && !/^\d{4}$/.test(currentPin)) {
      setErrorMsg("Enter your current 4-digit PIN.");
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setErrorMsg("Enter a 4-digit numeric PIN (e.g. 1234).");
      return;
    }
    if (pin !== confirmPin) {
      setErrorMsg("PIN and confirmation do not match.");
      return;
    }

    try {
      await setTransactionPin(
        isChange ? { currentPin, pin } : { pin },
      ).unwrap();
      setCurrentPin("");
      setPin("");
      setConfirmPin("");
      onSuccess?.();
    } catch (err) {
      setErrorMsg(
        err?.data?.errors?.[0]?.msg ||
          err?.data?.message ||
          "Could not save your 4-digit PIN. Please try again.",
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-[26px] border border-blue-100 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#111d2d] sm:p-7">
        {allowDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close PIN setup"
            className="absolute right-4 top-4 rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-900/20 dark:bg-blue-500">
            <KeyRound className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">
              Transfer security
            </p>
            <h2
              id="pin-modal-title"
              className="text-xl font-extrabold tracking-tight text-gray-950 dark:text-white"
            >
              {isChange ? "Change 4-digit PIN" : "Create your 4-digit PIN"}
            </h2>
          </div>
        </div>

        <p className="mb-5 text-xs leading-5 text-gray-500 dark:text-gray-400">
          {isChange
            ? "Update the personal 4-digit PIN used to authorize money transfers."
            : "Set a personal 4-digit PIN before making any transfer. Other users may have the same PIN (like 1234), and it is stored securely for your account."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isChange && (
            <div>
              <label
                htmlFor="current-pin-input"
                className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400"
              >
                Current 4-digit PIN
              </label>
              <input
                id="current-pin-input"
                type={showPins ? "text" : "password"}
                inputMode="numeric"
                maxLength={4}
                autoComplete="off"
                placeholder="••••"
                value={currentPin}
                onChange={(e) => setCurrentPin(sanitizePin(e.target.value))}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.5em] text-gray-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:border-blue-400 dark:focus:bg-[#0b1728]"
              />
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="new-pin-input"
                className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400"
              >
                {isChange ? "New 4-digit PIN" : "4-digit PIN"}
              </label>
              <button
                type="button"
                onClick={() => setShowPins((visible) => !visible)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline dark:text-blue-300"
              >
                {showPins ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showPins ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id="new-pin-input"
              type={showPins ? "text" : "password"}
              inputMode="numeric"
              maxLength={4}
              autoComplete="off"
              placeholder="••••"
              value={pin}
              onChange={(e) => setPin(sanitizePin(e.target.value))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.5em] text-gray-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:border-blue-400 dark:focus:bg-[#0b1728]"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-pin-input"
              className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400"
            >
              Confirm 4-digit PIN
            </label>
            <input
              id="confirm-pin-input"
              type={showPins ? "text" : "password"}
              inputMode="numeric"
              maxLength={4}
              autoComplete="off"
              placeholder="••••"
              value={confirmPin}
              onChange={(e) => setConfirmPin(sanitizePin(e.target.value))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.5em] text-gray-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:border-blue-400 dark:focus:bg-[#0b1728]"
            />
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-300"
            >
              {errorMsg}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-2">
            {allowDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                disabled={isLoading}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-xs font-bold text-gray-600 transition hover:bg-gray-50 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/[0.05]"
              >
                Later
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading || pin.length !== 4 || confirmPin.length !== 4}
              className="flex-[2] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-900/15 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-400"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  {isChange ? "Update PIN" : "Save 4-digit PIN"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TransactionPinModal;
