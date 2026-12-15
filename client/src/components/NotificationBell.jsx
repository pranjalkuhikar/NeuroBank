import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CheckCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const loadReadIds = (storageKey) => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return new Set(Array.isArray(saved) ? saved.map(String) : []);
  } catch (error) {
    console.error("Unable to load notification read state:", error);
    return new Set();
  }
};

const NotificationBell = ({ transactions = [], accountId, userId, currency }) => {
  const storageKey = `neurobank-read-notifications:${userId || accountId || "user"}`;

  return (
    <NotificationBellContent
      key={storageKey}
      storageKey={storageKey}
      transactions={transactions}
      accountId={accountId}
      currency={currency}
    />
  );
};

const NotificationBellContent = ({
  transactions,
  accountId,
  currency,
  storageKey,
}) => {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const [readIds, setReadIds] = useState(() => loadReadIds(storageKey));
  const [isOpen, setIsOpen] = useState(false);

  const items = useMemo(
    () =>
      transactions.slice(0, 12).map((transaction) => {
        const incoming =
          String(transaction.toAccount?._id || transaction.toAccount) ===
          String(accountId);
        const validCurrency = /^[A-Z]{3}$/.test(currency || "")
          ? currency
          : "INR";

        return {
          id: String(transaction._id),
          title: incoming ? "Money received" : "Money sent",
          amount: Number(transaction.amount || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: validCurrency,
            maximumFractionDigits: 2,
          }),
          date: transaction.createdAt,
          incoming,
        };
      }),
    [accountId, currency, transactions],
  );
  const unreadCount = items.filter((item) => !readIds.has(item.id)).length;

  useEffect(() => {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(Array.from(readIds).slice(-100)),
      );
    } catch (error) {
      console.error("Unable to save notification read state:", error);
    }
  }, [readIds, storageKey]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const markRead = (id) => {
    setReadIds((current) => new Set(current).add(id));
  };

  const markAllRead = () => {
    setReadIds((current) => new Set([...current, ...items.map((item) => item.id)]));
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
        aria-expanded={isOpen}
        aria-controls="notification-popover"
        onClick={() => setIsOpen((open) => !open)}
        className="app-icon-button relative overflow-visible"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 z-10 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold tabular-nums leading-none text-white ring-2 ring-white shadow-sm dark:ring-[#111d2d]">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          id="notification-popover"
          aria-label="Notifications"
          className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#111d2d]"
        >
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-white/10">
            <div>
              <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                Notifications
              </h2>
              <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                {unreadCount ? `${unreadCount} unread` : "You're all caught up"}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-400/10"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>

          {items.length ? (
            <div className="max-h-[360px] overflow-y-auto">
              {items.map((item) => {
                const unread = !readIds.has(item.id);
                const DirectionIcon = item.incoming ? ArrowDownLeft : ArrowUpRight;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      markRead(item.id);
                      setIsOpen(false);
                      navigate("/history");
                    }}
                    className={`flex w-full items-start gap-3 border-b border-gray-100 px-4 py-3 text-left transition last:border-0 dark:border-white/5 ${
                      unread
                        ? "bg-blue-50/80 hover:bg-blue-50 dark:bg-blue-400/[0.06] dark:hover:bg-blue-400/10"
                        : "hover:bg-gray-50 dark:hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300">
                      <DirectionIcon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-xs font-bold text-gray-900 dark:text-white">
                        {item.title}
                        {unread && <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />}
                      </span>
                      <span className="mt-1 block text-xs text-gray-600 dark:text-gray-300">
                        {item.amount}
                      </span>
                      <span className="mt-1 block text-[10px] text-gray-400">
                        {new Date(item.date).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                    </span>
                    <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-gray-400" />
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="px-4 py-8 text-center text-xs text-gray-500 dark:text-gray-400">
              New account activity will appear here.
            </p>
          )}
        </section>
      )}
    </div>
  );
};

export default NotificationBell;
