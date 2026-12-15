import React from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TextInput,
} from "react-native";
import { useGetHistoryQuery } from "../../services/transition.api.js";
import { useGetAccountQuery } from "../../services/account.api.js";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react-native";
import { useThemePreferences } from "../../context/ThemePreferences";

const formatMoney = (amount: number) =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

const formatDate = (dateString: string) =>
  new Date(dateString).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const formatTime = (dateString: string) =>
  new Date(dateString).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });

const History = () => {
  const { colorScheme } = useThemePreferences();
  const isDark = colorScheme === "dark";
  const {
    data: accountData,
    isLoading: isAccountLoading,
    refetch: refetchAccount,
  } = useGetAccountQuery({});
  const account = accountData?.account;
  const accountId = account?._id;
  const {
    data: historyData,
    isLoading: isHistoryLoading,
    isFetching,
    refetch: refetchHistory,
  } = useGetHistoryQuery(accountId, { skip: !accountId });
  const [refreshing, setRefreshing] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const transactions = historyData?.transitions || [];
  const query = searchTerm.trim().toLowerCase();
  const completed = transactions.filter((tx: any) => tx.status === "completed");
  const moneyIn = completed
    .filter(
      (tx: any) =>
        String(tx.toAccount?._id || tx.toAccount) === String(accountId),
    )
    .reduce((sum: number, tx: any) => sum + Number(tx.amount || 0), 0);
  const moneyOut = completed
    .filter(
      (tx: any) =>
        String(tx.fromAccount?._id || tx.fromAccount) === String(accountId),
    )
    .reduce((sum: number, tx: any) => sum + Number(tx.amount || 0), 0);
  const visibleTransactions = transactions.filter((tx: any) => {
    if (!query) return true;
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
    ].some((value) => String(value || "").toLowerCase().includes(query));
  });

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetchAccount(),
        accountId ? refetchHistory() : Promise.resolve(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [accountId, refetchAccount, refetchHistory]);

  if (isAccountLoading || isHistoryLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#f3f6fc] dark:bg-[#091321]">
        <View className="h-10 w-10 items-center justify-center rounded-full border-4 border-blue-100 dark:border-blue-300/10">
          <View className="h-5 w-5 rounded-full bg-blue-600 dark:bg-blue-400" />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-[#f3f6fc] dark:bg-[#091321]"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 52, paddingBottom: 36 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing || isFetching}
          onRefresh={onRefresh}
          tintColor={isDark ? "#93c5fd" : "#2563eb"}
        />
      }
    >
      <View className="mb-5">
        <Text className="mb-1 text-[10px] font-black uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">
          Account activity
        </Text>
        <Text className="text-3xl font-black tracking-tight text-gray-950 dark:text-white">
          Transactions
        </Text>
        <Text className="mt-2 text-sm leading-5 text-gray-500 dark:text-gray-400">
          Review money moving in and out of your account.
        </Text>
      </View>

      <View className="mb-4 gap-3">
        {[
          {
            label: "Transactions",
            value: String(transactions.length),
            detail: "Recent account activity",
            icon: Wallet,
            bg: "bg-blue-600 dark:bg-blue-500",
          },
          {
            label: "Money received",
            value: formatMoney(moneyIn),
            detail: "Completed incoming transfers",
            icon: ArrowDownLeft,
            bg: "bg-emerald-600 dark:bg-emerald-500",
          },
          {
            label: "Money sent",
            value: formatMoney(moneyOut),
            detail: "Completed outgoing transfers",
            icon: ArrowUpRight,
            bg: "bg-indigo-600 dark:bg-indigo-500",
          },
        ].map(({ label, value, detail, icon, bg }) => (
          <View
            key={label}
            className="flex-row items-center gap-4 rounded-[22px] border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#111d2d]"
          >
            <View className={`h-11 w-11 items-center justify-center rounded-2xl ${bg}`}>
              {React.createElement(icon, { size: 20, color: "#ffffff" })}
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                {label}
              </Text>
              <Text
                numberOfLines={1}
                className="mt-0.5 text-xl font-black tracking-tight text-gray-950 dark:text-white"
              >
                {value}
              </Text>
              <Text className="mt-0.5 text-[10px] text-gray-400 dark:text-gray-500">
                {detail}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View className="mb-3 rounded-[22px] border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-[#111d2d]">
        <Text className="text-base font-black text-gray-950 dark:text-white">
          Recent activity
        </Text>
        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {visibleTransactions.length} of {transactions.length} transactions
        </Text>
        <View className="mt-4 flex-row items-center rounded-xl border border-gray-200 bg-gray-50 px-3 dark:border-white/10 dark:bg-white/[0.03]">
          <Search size={16} color={isDark ? "#94a3b8" : "#9ca3af"} />
          <TextInput
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholder="Search amount, account or status"
            placeholderTextColor={isDark ? "#64748b" : "#9ca3af"}
            accessibilityLabel="Search transactions"
            className="ml-2 h-11 flex-1 text-sm text-gray-900 dark:text-white"
          />
        </View>
      </View>

      <View className="mb-5 overflow-hidden rounded-[22px] border border-gray-200 bg-white dark:border-white/10 dark:bg-[#111d2d]">
        {visibleTransactions.length ? (
          visibleTransactions.map((tx: any, index: number) => {
            const isDebit =
              String(tx.fromAccount?._id || tx.fromAccount) === String(accountId);
            const otherAccount = isDebit ? tx.toAccount : tx.fromAccount;
            const status = String(tx.status || "unknown").toLowerCase();
            const statusBackgroundClass =
              status === "completed"
                ? "bg-emerald-50 dark:bg-emerald-400/10"
                : status === "pending"
                  ? "bg-amber-50 dark:bg-amber-400/10"
                  : "bg-red-50 dark:bg-red-400/10";
            const statusTextClass =
              status === "completed"
                ? "text-emerald-700 dark:text-emerald-300"
                : status === "pending"
                  ? "text-amber-700 dark:text-amber-300"
                  : "text-red-700 dark:text-red-300";
            const DirectionIcon = isDebit ? ArrowUpRight : ArrowDownLeft;
            return (
              <View
                key={tx._id}
                className={`p-4 ${index < visibleTransactions.length - 1 ? "border-b border-gray-100 dark:border-white/[0.06]" : ""}`}
              >
                <View className="flex-row items-center gap-3">
                  <View
                    className={`h-11 w-11 items-center justify-center rounded-2xl ${
                      isDebit
                        ? "bg-blue-50 dark:bg-blue-400/10"
                        : "bg-emerald-50 dark:bg-emerald-400/10"
                    }`}
                  >
                    {React.createElement(DirectionIcon, {
                      size: 20,
                      color:
                        isDebit
                          ? isDark
                            ? "#bfdbfe"
                            : "#1d4ed8"
                          : isDark
                            ? "#6ee7b7"
                            : "#047857",
                    })}
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text className="text-sm font-extrabold text-gray-900 dark:text-white">
                      {isDebit ? "Money sent" : "Money received"}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="mt-1 text-[11px] text-gray-500 dark:text-gray-400"
                    >
                      {isDebit ? "To" : "From"}{" "}
                      {otherAccount?.accountNumber
                        ? `account ending ${String(otherAccount.accountNumber).slice(-4)}`
                        : "NeuroBank account"}
                      {tx.note ? ` · ${tx.note}` : ""}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="mt-0.5 font-mono text-[10px] font-semibold text-gray-400 dark:text-gray-500"
                    >
                      ID: #{tx._id}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-sm font-black text-gray-950 dark:text-white">
                      {isDebit ? "−" : "+"}
                      {formatMoney(tx.amount)}
                    </Text>
                    <View className={`mt-1 rounded-full px-2 py-0.5 ${statusBackgroundClass}`}>
                      <Text className={`text-[9px] font-black uppercase tracking-wider ${statusTextClass}`}>
                        {status}
                      </Text>
                    </View>
                  </View>
                </View>
                <View className="mt-3 flex-row items-center gap-4 pl-14">
                  <View className="flex-row items-center gap-1.5">
                    <CalendarDays size={12} color={isDark ? "#64748b" : "#9ca3af"} />
                    <Text className="text-[10px] text-gray-500 dark:text-gray-400">
                      {formatDate(tx.createdAt)}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <Clock3 size={12} color={isDark ? "#64748b" : "#9ca3af"} />
                    <Text className="text-[10px] text-gray-500 dark:text-gray-400">
                      {formatTime(tx.createdAt)}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })
        ) : (
          <View className="items-center px-6 py-14">
            <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-400/10">
              <Search size={23} color={isDark ? "#93c5fd" : "#2563eb"} />
            </View>
            <Text className="text-sm font-black text-gray-900 dark:text-white">
              {searchTerm ? "No matching transactions" : "No transactions yet"}
            </Text>
            <Text className="mt-1.5 text-center text-xs leading-5 text-gray-500 dark:text-gray-400">
              {searchTerm
                ? "Try another account number, amount, or status."
                : "When you send or receive money, your activity will appear here."}
            </Text>
          </View>
        )}
      </View>

      <View className="mb-4 flex-row items-center justify-center gap-2">
        <ShieldCheck size={15} color={isDark ? "#93c5fd" : "#3b82f6"} />
        <Text className="text-center text-[10px] font-semibold text-gray-400 dark:text-gray-500">
          Your account activity is shown securely
        </Text>
      </View>
    </ScrollView>
  );
};

export default History;
