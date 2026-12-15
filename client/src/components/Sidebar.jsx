import { useState } from "react";
import { createElement } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useProfileQuery, useLogoutMutation, authApi } from "../services/auth.api";
import { accountApi } from "../services/account.api";
import { transitionApi } from "../services/transition.api";
import { useDispatch } from "react-redux";
import {
  LayoutDashboard,
  CreditCard,
  ArrowLeftRight,
  History,
  UserRound,
  LogOut,
  ChevronDown,
} from "lucide-react";
import BrandLogo from "./BrandLogo";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
  { icon: CreditCard, label: "Accounts", path: "/accounts" },
  { icon: ArrowLeftRight, label: "Transfer", path: "/transfer" },
  { icon: History, label: "Transactions", path: "/history" },
];

const Sidebar = () => {
  const [logout, { isLoading }] = useLogoutMutation();
  const { data: profile } = useProfileQuery();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const firstName = profile?.user?.fullName?.firstName || "there";
  const initials = `${profile?.user?.fullName?.firstName?.[0] || ""}${profile?.user?.fullName?.lastName?.[0] || ""}` || "U";

  const handleLogout = async () => {
    try {
      await logout().unwrap();
      dispatch(authApi.util.resetApiState());
      dispatch(accountApi.util.resetApiState());
      dispatch(transitionApi.util.resetApiState());
      navigate("/login");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#091321]/90">
      <div className="mx-auto flex min-h-[76px] max-w-[1500px] items-center gap-5 px-4 sm:px-6 lg:px-8">
        <Link to="/dashboard" className="flex shrink-0 items-center gap-2.5">
          <BrandLogo compact />
        </Link>

        <nav className="hidden flex-1 items-center justify-center gap-1 lg:flex" aria-label="Main navigation">
          {menuItems.map(({ icon, label, path }) => {
            const active = location.pathname === path;
            return (
              <Link
                key={path}
                to={path}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold transition-colors ${
                  active
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-900/15 dark:bg-blue-500 dark:text-white"
                    : "text-gray-500 hover:bg-gray-100 hover:text-black dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white"
                }`}
              >
                {createElement(icon, { className: "h-4 w-4" })}
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2.5">
          <span className="hidden text-right sm:block">
            <span className="block text-[11px] leading-4 text-gray-500 dark:text-gray-400">Good to see you</span>
            <span className="block text-[13px] font-bold leading-5 text-gray-900 dark:text-white">{firstName}</span>
          </span>
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((open) => !open)}
              aria-expanded={profileMenuOpen}
              aria-label="Open profile menu"
              className={`flex items-center gap-2 rounded-full border bg-white p-1 pr-2.5 shadow-sm transition hover:border-blue-300 dark:bg-[#111d2d] ${
                location.pathname === "/profile"
                  ? "border-blue-300 dark:border-blue-400/40"
                  : "border-gray-200 dark:border-white/10"
              }`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 text-[12px] font-extrabold text-white shadow-sm shadow-blue-900/20 ring-2 ring-blue-100 dark:ring-blue-400/20">{initials}</span>
              <ChevronDown className="hidden h-3.5 w-3.5 text-gray-500 sm:block dark:text-gray-400" />
            </button>
            {profileMenuOpen && (
              <div className="absolute right-0 top-12 z-50 w-[min(288px,calc(100vw-2rem))] rounded-[20px] border border-gray-200 bg-white p-2.5 shadow-2xl shadow-gray-900/10 dark:border-white/10 dark:bg-[#111d2d] dark:shadow-black/30">
                <div className="mb-1.5 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-blue-50 to-slate-50 p-3 dark:from-blue-400/10 dark:to-white/[0.03]">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 text-sm font-extrabold text-white shadow-md shadow-blue-900/20">
                    {initials}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-extrabold text-gray-900 dark:text-white">
                      {profile?.user?.fullName?.firstName || "Your profile"}{" "}
                      {profile?.user?.fullName?.lastName || ""}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-gray-500 dark:text-gray-400">
                      {profile?.user?.email || "NeuroBank member"}
                    </span>
                  </span>
                </div>
                <Link
                  to="/profile"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-bold text-gray-700 transition hover:bg-blue-50 hover:text-blue-800 dark:text-gray-200 dark:hover:bg-blue-400/10 dark:hover:text-blue-200"
                >
                  <span className="flex items-center gap-2.5">
                    <UserRound className="h-4 w-4" /> Profile & settings
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 -rotate-90 text-gray-400" />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoading}
                  className="flex w-full items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-left text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-300 dark:hover:bg-red-400/15"
                >
                  <LogOut className="h-4 w-4" /> {isLoading ? "Signing out..." : "Sign out"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto border-t border-gray-200 px-4 py-2 lg:hidden dark:border-white/10 scrollbar-hide" aria-label="Main navigation">
        {menuItems.map(({ icon, label, path }) => {
          const active = location.pathname === path;
          return (
            <Link
              key={path}
              to={path}
              className={`flex min-w-max items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold ${
                active ? "bg-blue-600 text-white dark:bg-blue-500" : "text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/10"
              }`}
            >
              {createElement(icon, { className: "h-4 w-4" })} {label}
            </Link>
          );
        })}
        <Link to="/profile" className={`flex min-w-max items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold ${location.pathname === "/profile" ? "bg-blue-600 text-white dark:bg-blue-500" : "text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/10"}`}>
          <UserRound className="h-4 w-4" /> Profile
        </Link>
      </nav>
    </header>
  );
};

export default Sidebar;
