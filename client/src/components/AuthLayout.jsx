import { LockKeyhole } from "lucide-react";
import BrandLogo from "./BrandLogo";

const AuthLayout = ({ title, subtitle, children }) => (
  <div className="min-h-screen bg-[#f3f6fc] text-[#172338] transition-colors dark:bg-[#091321] dark:text-white lg:grid lg:grid-cols-[1.05fr_.95fr]">
    <aside className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1b2b44] via-[#111d2d] to-[#091321] px-12 py-10 text-white lg:flex xl:px-16">
      <div className="pointer-events-none absolute -right-36 -top-32 h-[440px] w-[440px] rounded-full border border-blue-200/15" />
      <div className="pointer-events-none absolute -right-16 -top-12 h-[280px] w-[280px] rounded-full border border-blue-200/10" />
      <BrandLogo inverse />
      <div className="relative max-w-xl">
        <p className="mb-5 text-xs font-semibold uppercase tracking-[0.24em] text-white/50">
          Private banking, made clear
        </p>
        <h1 className="text-5xl font-semibold leading-[1.08] tracking-[-0.055em] xl:text-6xl">
          Your money.
          <br />
          Your next move.
        </h1>
        <p className="mt-6 max-w-md text-base leading-7 text-white/60">
          A thoughtful, secure place to manage your everyday banking.
        </p>
      </div>
      <div className="flex items-center gap-2 text-sm text-white/50">
        <LockKeyhole className="h-4 w-4" />
        <span>Protected access. Private by design.</span>
      </div>
    </aside>

    <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
      <div className="w-full max-w-[440px]">
        <div className="mb-9 lg:hidden">
          <BrandLogo />
        </div>
        <section className="rounded-[28px] border border-[#e1e8f2] bg-white p-6 shadow-[0_24px_70px_rgba(0,0,0,0.06)] dark:border-[#25344a] dark:bg-[#111d2d] sm:p-9">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#737373] dark:text-[#a3a3a3]">
            NeuroBank account
          </p>
          <h2 className="text-3xl font-semibold tracking-[-0.045em] text-[#111111] dark:text-white">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#737373] dark:text-[#a3a3a3]">
            {subtitle}
          </p>
          <div className="mt-8">{children}</div>
        </section>
        <p className="mt-6 text-center text-xs text-[#8a8a8a] dark:text-[#777777]">
          Secure access to your NeuroBank account
        </p>
      </div>
    </main>
  </div>
);

export default AuthLayout;
