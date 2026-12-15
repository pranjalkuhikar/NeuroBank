import { createElement, useState } from "react";
import { CalendarDays, Check, CircleHelp, KeyRound, LockKeyhole, Mail, Moon, Sun, UserRound } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useProfileQuery } from "../services/auth.api";
import TransactionPinModal from "../components/TransactionPinModal";

const ProfilePage = () => {
  const { theme, setTheme } = useTheme();
  const { data } = useProfileQuery();
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const user = data?.user;
  const hasPin = Boolean(user?.hasPin);
  const firstName = user?.fullName?.firstName || "User";
  const lastName = user?.fullName?.lastName || "";
  const initials = `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase();
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      })
    : "—";

  const details = [
    { label: "Full name", value: `${firstName} ${lastName}`, icon: UserRound },
    { label: "Email address", value: user?.email || "—", icon: Mail },
  ];

  return (
    <main className="app-content flex-1">
      <div className="mx-auto max-w-[1080px]">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">
              Your account
            </p>
            <h1 className="text-3xl font-extrabold tracking-[-0.05em] text-gray-950 dark:text-white sm:text-[38px]">
              Profile & settings
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500 dark:text-gray-400">
              Your personal details and the way NeuroBank looks on this device.
            </p>
          </div>
          <span className="hidden items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-800 sm:inline-flex dark:border-blue-300/15 dark:bg-blue-400/10 dark:text-blue-200">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500 dark:bg-blue-300" />
            Personal space
          </span>
        </header>

        <section className="relative mb-6 overflow-hidden rounded-[26px] border border-blue-100/80 bg-gradient-to-br from-white via-blue-50/80 to-slate-100 shadow-[0_16px_44px_rgba(27,54,94,0.07)] dark:border-blue-300/10 dark:from-[#172944] dark:via-[#111d2d] dark:to-[#0b1422] dark:shadow-none">
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border border-blue-500/10 dark:border-blue-200/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-5 -top-24 h-64 w-64 rounded-full border border-blue-500/10 dark:border-blue-200/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl dark:bg-blue-500/10" />

          <div className="relative p-5 sm:p-7">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/75 px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-blue-800 backdrop-blur dark:border-blue-300/15 dark:bg-white/[0.05] dark:text-blue-200">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white dark:bg-blue-500">
                  <UserRound className="h-3 w-3" />
                </span>
                NeuroBank member
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-gray-200/80 bg-white/75 px-3.5 py-2 text-xs font-semibold text-gray-600 backdrop-blur dark:border-white/10 dark:bg-white/[0.05] dark:text-gray-300">
                <CalendarDays className="h-3.5 w-3.5 text-blue-600 dark:text-blue-300" />
                Member since {memberSince}
              </span>
            </div>

            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-[28px] bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 text-2xl font-black tracking-tight text-white shadow-xl shadow-blue-900/20 ring-4 ring-white/80 dark:ring-white/10">
                {initials}
                <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-xl border-[3px] border-white bg-[#14243a] text-blue-200 dark:border-[#111d2d]">
                  <UserRound className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-gray-500 dark:text-gray-400">
                  Banking profile
                </p>
                <h2 className="truncate text-[27px] font-extrabold tracking-[-0.045em] text-gray-950 dark:text-white sm:text-[32px]">
                  {firstName} {lastName}
                </h2>
                <p className="mt-1 truncate text-sm text-gray-600 dark:text-gray-300">
                  {user?.email || "Email not available"}
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
          <section className="app-card p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-900/15 dark:bg-blue-500">
                <UserRound className="h-[18px] w-[18px]" />
              </span>
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-gray-950 dark:text-white">
                  Personal information
                </h2>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  Details linked to your profile
                </p>
              </div>
            </div>
            <div className="space-y-3">
              {details.map(({ label, value, icon }) => (
                <div
                  key={label}
                  className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-gray-100 bg-gradient-to-r from-gray-50 to-white p-3.5 dark:border-white/[0.06] dark:from-white/[0.04] dark:to-white/[0.02]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-700 dark:border-blue-300/10 dark:bg-blue-400/10 dark:text-blue-200">
                    {createElement(icon, { className: "h-4 w-4" })}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-extrabold uppercase tracking-[0.13em] text-gray-400 dark:text-gray-500">
                      {label}
                    </span>
                    <span className="mt-1 block break-all text-sm font-semibold text-gray-800 dark:text-gray-200">
                      {value}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="app-card p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-900/15 dark:bg-blue-500">
                <Sun className="h-[18px] w-[18px]" />
              </span>
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-gray-950 dark:text-white">
                  Appearance
                </h2>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  Make your banking space feel right
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3" role="group" aria-label="Display theme">
              {[
                {
                  mode: "light",
                  label: "Light",
                  description: "Bright and clear",
                  icon: Sun,
                },
                {
                  mode: "dark",
                  label: "Dark",
                  description: "Easy on the eyes",
                  icon: Moon,
                },
              ].map(({ mode, label, description, icon }) => {
                const selected = theme === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTheme(mode)}
                    aria-pressed={selected}
                    className={`group rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                      selected
                        ? "border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/10 dark:border-blue-400/70 dark:bg-blue-400/[0.08] dark:ring-blue-400/10"
                        : "border-gray-200 bg-white hover:border-blue-200 hover:shadow-sm dark:border-white/10 dark:bg-transparent dark:hover:border-blue-400/30"
                    }`}
                  >
                    <span
                      className={`mb-3 flex h-[74px] items-center gap-2 overflow-hidden rounded-xl border p-2.5 ${
                        mode === "light"
                          ? "border-gray-200 bg-[#f3f6fc]"
                          : "border-[#26364d] bg-[#091321]"
                      }`}
                    >
                      <span className={`flex h-full w-[29px] shrink-0 items-center justify-center rounded-lg ${mode === "light" ? "bg-white" : "bg-[#111d2d]"}`}>
                        {createElement(icon, {
                          className: `h-4 w-4 ${mode === "light" ? "text-blue-600" : "text-blue-300"}`,
                        })}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span className={`h-2 w-3/4 rounded-full ${mode === "light" ? "bg-[#d5deec]" : "bg-white/20"}`} />
                        <span className={`h-2 w-full rounded-full ${mode === "light" ? "bg-white" : "bg-[#172a46]"}`} />
                        <span className={`h-2 w-2/3 rounded-full ${mode === "light" ? "bg-white" : "bg-[#172a46]"}`} />
                      </span>
                    </span>
                    <span className="flex items-center justify-between gap-2">
                      <span>
                        <span className="block text-sm font-bold text-gray-900 dark:text-white">
                          {label}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-gray-500 dark:text-gray-400">
                          {description}
                        </span>
                      </span>
                      {selected && (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white dark:bg-blue-500">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-xs leading-5 text-gray-500 dark:text-gray-400">
              Your theme preference is saved on this device.
            </p>
          </section>

          <section className="app-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-900/15 dark:bg-blue-500">
                  <KeyRound className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-gray-950 dark:text-white">
                    Transaction PIN
                  </h2>
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                    {hasPin
                      ? "Your personal 4-digit PIN is active for all money transfers."
                      : "Set a 4-digit PIN to authorize transfers."}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    hasPin
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                      : "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
                  }`}
                >
                  {hasPin ? "PIN active" : "Not set"}
                </span>
                <button
                  type="button"
                  onClick={() => setPinModalOpen(true)}
                  className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400"
                >
                  {hasPin ? "Change PIN" : "Set 4-digit PIN"}
                </button>
              </div>
            </div>
          </section>

          <section className="relative flex items-start gap-4 overflow-hidden rounded-[22px] border border-blue-100 bg-gradient-to-r from-blue-50/80 via-white to-white p-5 sm:p-6 lg:col-span-2 dark:border-blue-300/10 dark:from-[#14233a] dark:via-[#111d2d] dark:to-[#111d2d]">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#14243a] text-blue-200 dark:bg-blue-400/10 dark:text-blue-200">
              <LockKeyhole className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="mb-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300">
                Privacy reminder
              </p>
              <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">
                Your sign-in details stay private
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-gray-600 dark:text-gray-400">
                Your password is never displayed in your profile. Keep your
                sign-in details private.
              </p>
            </div>
            <CircleHelp className="ml-auto mt-1 hidden h-4 w-4 shrink-0 text-blue-500 sm:block dark:text-blue-300" />
          </section>
        </div>
      </div>
      <TransactionPinModal
        isOpen={pinModalOpen}
        mode={hasPin ? "change" : "setup"}
        allowDismiss
        onDismiss={() => setPinModalOpen(false)}
        onSuccess={() => setPinModalOpen(false)}
      />
    </main>
  );
};

export default ProfilePage;
