import React from "react";
import { View, Text, ScrollView, Pressable, RefreshControl, ActivityIndicator } from "react-native";
import { BlurTargetView } from "expo-blur";
import { router } from "expo-router";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CreditCard,
  History,
  Plus,
  Send,
  ShieldCheck,
  Wallet,
} from "lucide-react-native";
import BrandLogo from "../../components/BrandLogo";
import { useProfileQuery } from "../../services/auth.api.js";
import {
  useGetAccountQuery,
  useCreateAccountMutation,
} from "../../services/account.api.js";
import { useGetHistoryQuery } from "../../services/transition.api.js";
import { useThemePreferences } from "../../context/ThemePreferences";
import NotificationBell from "../../components/NotificationBell";

const money = (amount: number, currency = "INR") =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: /^[A-Z]{3}$/.test(currency || "") ? currency : "INR",
    maximumFractionDigits: 2,
  });

const Dashboard = () => {
  const { colorScheme } = useThemePreferences();
  const isDark = colorScheme === "dark";
  const blurTarget = React.useRef<React.ComponentRef<typeof View> | null>(null);
  const primaryColor = isDark ? "#bfdbfe" : "#1d4ed8";
  const { data: profile, refetch: refetchProfile } = useProfileQuery({});
  const {
    data: accountData,
    isLoading: isAccountLoading,
    refetch: refetchAccount,
  } = useGetAccountQuery({});
  const [createAccount, { isLoading: isCreating }] = useCreateAccountMutation();
  const account = accountData?.account;
  const accountId = account?._id;
  const accountIsActive =
    String(account?.status || "Active").toLowerCase() === "active";
  const {
    data: historyData,
    isLoading: isHistoryLoading,
    refetch: refetchHistory,
  } = useGetHistoryQuery(accountId, { skip: !accountId });
  const [refreshing, setRefreshing] = React.useState(false);
  const transactions = historyData?.transitions || [];
  const firstName = profile?.user?.fullName?.firstName || "there";
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetchProfile(),
        refetchAccount(),
        accountId ? refetchHistory() : Promise.resolve(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [accountId, refetchAccount, refetchHistory, refetchProfile]);

  const isIncoming = (tx: any) =>
    String(tx.toAccount?._id || tx.toAccount) === String(accountId);
  const isOutgoing = (tx: any) =>
    String(tx.fromAccount?._id || tx.fromAccount) === String(accountId);
  const completed = transactions.filter((tx: any) => tx.status === "completed");
  const income = completed.filter(isIncoming).reduce((sum: number, tx: any) => sum + Number(tx.amount || 0), 0);
  const spending = completed.filter(isOutgoing).reduce((sum: number, tx: any) => sum + Number(tx.amount || 0), 0);

  if (isAccountLoading || (accountId && isHistoryLoading)) {
    return (
      <View className="flex-1 items-center justify-center bg-[#f3f6fc] dark:bg-[#091321]">
        <ActivityIndicator size="large" color={isDark ? "#60a5fa" : "#2563eb"} />
        <Text style={{ color: primaryColor }} className="mt-3 font-semibold">Loading your account...</Text>
      </View>
    );
  }

  if (!account) {
    return (
      <View className="flex-1 items-center justify-center bg-[#f3f6fc] px-6 dark:bg-[#091321]">
        <View className="w-full items-center rounded-[28px] border border-[#e1e8f2] bg-white p-7 dark:border-[#25344a] dark:bg-[#111d2d]">
          <View className="mb-5 h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 dark:bg-blue-500">
            <Wallet size={30} color="#ffffff" />
          </View>
          <Text className="mb-2 text-center text-2xl font-black text-black dark:text-white">Welcome, {firstName}</Text>
          <Text className="mb-6 text-center text-sm leading-6 text-gray-600 dark:text-gray-400">
            Create an account to see your balance and start banking with NeuroBank.
          </Text>
          <Pressable
            onPress={() => createAccount({})}
            disabled={isCreating}
            className="w-full flex-row items-center justify-center gap-2 rounded-xl py-4"
            style={{ backgroundColor: isDark ? "#3b82f6" : "#2563eb", opacity: isCreating ? 0.65 : 1 }}
          >
            <Plus size={18} color="#ffffff" />
            <Text className="font-bold text-white">{isCreating ? "Creating account..." : "Create account"}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
      <ScrollView
        className="flex-1 bg-[#f3f6fc] dark:bg-[#091321]"
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={primaryColor} />}
      >
      <View className="px-5 pb-2 pt-14">
        <View className="mb-5 flex-row items-center justify-between">
          <View>
            <View className="mb-2 flex-row items-center gap-2">
              <BrandLogo compact />
            </View>
            <Text className="mb-1 text-[13px] text-gray-500 dark:text-gray-400">
              {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
            </Text>
            <Text className="mb-1 text-[10px] font-black uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">
              {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
            </Text>
            <Text className="text-[26px] font-black tracking-tight text-gray-950 dark:text-white">{greeting}, {firstName}</Text>
            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">Here is your account at a glance.</Text>
          </View>
          <NotificationBell
            transactions={transactions}
            blurTarget={blurTarget}
            accountId={accountId}
            userId={profile?.user?._id}
            currency={account.currency}
            isDark={isDark}
          />
        </View>

        <View className="relative mb-4 overflow-hidden rounded-[26px] border border-blue-200/10 bg-[#142746] p-5 shadow-xl shadow-blue-950/15">
          <View className="absolute -right-12 -top-14 h-56 w-56 rounded-full border border-blue-200/15" />
          <View className="absolute -right-4 -top-8 h-40 w-40 rounded-full bg-blue-400/10" />
          <View className="relative">
            <View className="mb-6 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Wallet size={17} color="#93c5fd" />
                <Text className="text-[13px] font-bold text-white/70">Total balance</Text>
              </View>
              <View className={`rounded-full border px-2.5 py-1 ${
                accountIsActive
                  ? "border-emerald-300/25 bg-emerald-400/10"
                  : "border-white/15 bg-white/10"
              }`}>
                <Text className={`text-[10px] font-bold ${
                  accountIsActive ? "text-emerald-100" : "text-white/75"
                }`}>{account.status || "Active"}</Text>
              </View>
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit className="mb-1 text-[32px] font-black tracking-tight text-white">{money(account.balance, account.currency)}</Text>
            <Text className="mb-5 text-xs text-white/55">Account ending in {String(account.accountNumber || "").slice(-4)}</Text>
            <View className="flex-row gap-3">
              <Pressable onPress={() => router.push("/(tabs)/transfer")} className="flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-blue-500 py-3.5">
                <Send size={16} color="#ffffff" /><Text className="text-[13px] font-bold text-white">Send money</Text>
              </Pressable>
              <Pressable onPress={() => router.push("/(tabs)/account")} className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 py-3.5">
                <CreditCard size={16} color="#ffffff" /><Text className="text-[13px] font-bold text-white">Account</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View className="mb-5 flex-row gap-3">
          {[
            { label: "Money in", amount: income, icon: ArrowDownLeft, color: isDark ? "#6ee7b7" : "#047857", bg: isDark ? "#12352f" : "#ecfdf5" },
            { label: "Money out", amount: spending, icon: ArrowUpRight, color: isDark ? "#93c5fd" : "#2563eb", bg: isDark ? "#172a46" : "#eff6ff" },
          ].map(({ label, amount, icon: Icon, color, bg }) => (
            <View key={label} className="flex-1 rounded-2xl border border-[#e1e8f2] bg-white p-4 dark:border-[#25344a] dark:bg-[#111d2d]">
              <View className="mb-3 h-8 w-8 items-center justify-center rounded-xl" style={{ backgroundColor: bg }}><Icon size={16} color={color} /></View>
              <Text className="mb-1 text-[11px] text-gray-500 dark:text-gray-400">{label}</Text>
              <Text numberOfLines={1} adjustsFontSizeToFit className={`text-[17px] font-black ${label === "Money in" ? "text-emerald-700 dark:text-emerald-300" : "text-gray-950 dark:text-white"}`}>{money(amount, account.currency)}</Text>
            </View>
          ))}
        </View>

        <View className="mb-5 rounded-2xl border border-[#e1e8f2] bg-white p-4 dark:border-[#25344a] dark:bg-[#111d2d]">
          <View className="mb-3 flex-row items-center justify-between">
            <View><Text className="text-[15px] font-bold text-black dark:text-white">Quick actions</Text><Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">Your everyday banking</Text></View>
            <Plus size={17} color={primaryColor} />
          </View>
          <View className="flex-row justify-between">
            {[
              { label: "Transfer", icon: Send, route: "/(tabs)/transfer", color: isDark ? "#93c5fd" : "#2563eb", bg: isDark ? "#172a46" : "#eff6ff" },
              { label: "Account", icon: CreditCard, route: "/(tabs)/account", color: isDark ? "#93c5fd" : "#2563eb", bg: isDark ? "#172a46" : "#eff6ff" },
              { label: "Activity", icon: History, route: "/(tabs)/history", color: isDark ? "#93c5fd" : "#2563eb", bg: isDark ? "#172a46" : "#eff6ff" },
              { label: "Profile", icon: ShieldCheck, route: "/(tabs)/profile", color: isDark ? "#93c5fd" : "#2563eb", bg: isDark ? "#172a46" : "#eff6ff" },
            ].map(({ label, icon: Icon, route, color, bg }) => (
              <Pressable key={label} onPress={() => router.push(route as any)} className="items-center">
                <View className="mb-2 h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: bg }}><Icon size={19} color={color} /></View>
                <Text className="text-[10px] font-bold text-gray-600 dark:text-gray-300">{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View className="overflow-hidden rounded-2xl border border-[#e1e8f2] bg-white dark:border-[#25344a] dark:bg-[#111d2d]">
          <View className="flex-row items-center justify-between border-b border-[#e1e8f2] px-4 py-4 dark:border-[#25344a]">
            <View><Text className="text-[15px] font-bold text-black dark:text-white">Recent transactions</Text><Text className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">Your latest account activity</Text></View>
            <Pressable onPress={() => router.push("/(tabs)/history")} className="flex-row items-center gap-1"><Text className="text-xs font-bold text-black dark:text-white">View all</Text><ArrowRight size={13} color={primaryColor} /></Pressable>
          </View>
          {transactions.length ? transactions.slice(0, 4).map((tx: any, index: number, list: any[]) => {
            const incoming = isIncoming(tx);
            return (
              <View key={tx._id} className={`flex-row items-center gap-3 px-4 py-3.5 ${index !== list.length - 1 ? "border-b border-[#e1e8f2] dark:border-[#25344a]" : ""}`}>
                <View className={`h-10 w-10 items-center justify-center rounded-xl ${
                  incoming
                    ? "bg-emerald-50 dark:bg-emerald-400/10"
                    : "bg-blue-50 dark:bg-blue-400/10"
                }`}>
                  {incoming
                    ? <ArrowDownLeft size={17} color={isDark ? "#6ee7b7" : "#047857"} />
                    : <ArrowUpRight size={17} color={isDark ? "#bfdbfe" : "#1d4ed8"} />}
                </View>
                <View className="min-w-0 flex-1">
                  <Text className="text-[13px] font-bold text-black dark:text-white">{incoming ? "Money received" : "Money sent"}</Text>
                  <Text className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">{new Date(tx.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</Text>
                </View>
                <Text className={`text-[13px] font-extrabold ${incoming ? "text-emerald-700 dark:text-emerald-300" : "text-gray-950 dark:text-white"}`}>{incoming ? "+" : "−"}{money(tx.amount, account.currency)}</Text>
              </View>
            );
          }) : (
            <View className="items-center px-6 py-8">
              <Text className="text-sm font-bold text-gray-700 dark:text-gray-300">No transactions yet</Text>
              <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">Your activity will appear here.</Text>
            </View>
          )}
        </View>
      </View>
      </ScrollView>
    </BlurTargetView>
  );
};

export default Dashboard;
