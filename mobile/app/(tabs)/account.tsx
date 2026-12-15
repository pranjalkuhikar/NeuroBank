import React from "react";
import { View, Text, ScrollView, Pressable, RefreshControl } from "react-native";
import { router } from "expo-router";
import {
  ShieldCheck,
  Zap,
  Loader2,
  ArrowRight,
  CreditCard,
  Globe,
} from "lucide-react-native";
import BrandLogo from "../../components/BrandLogo";
import { useThemePreferences } from "../../context/ThemePreferences";
import { useProfileQuery } from "../../services/auth.api.js";
import {
  useGetAccountQuery,
  useCreateAccountMutation,
} from "../../services/account.api.js";

const Account = () => {
  const { colorScheme } = useThemePreferences();
  const isDark = colorScheme === "dark";
  const primaryColor = isDark ? "#bfdbfe" : "#1d4ed8";
  const { data: profile, refetch: refetchProfile } = useProfileQuery({});
  const { data, isLoading, error, refetch: refetchAccount } = useGetAccountQuery(
    {},
  );
  const [createAccount, { isLoading: isCreating, error: createError }] = useCreateAccountMutation();

  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchProfile(), refetchAccount()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchProfile, refetchAccount]);

  const handleCreateAccount = async () => {
    try {
      await createAccount({}).unwrap();
    } catch (err) {
      console.error("Failed to create account:", err);
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#f3f6fc] dark:bg-[#091321]">
        <Loader2 size={40} color={primaryColor} />
      </View>
    );
  }

  const accountNotFound =
    (!!error && "status" in error && error.status === 404) ||
    (!error && !data?.account);

  if (!data?.account) {
    return (
      <ScrollView
        className="flex-1 bg-[#f3f6fc] dark:bg-[#091321]"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: 20,
        }}
      >
        <View className="items-center">
          <View className="mb-8">
            <BrandLogo />
          </View>

        <View className="mb-2 self-start rounded-full border border-blue-200 bg-blue-50 px-3 py-1 dark:border-blue-400/20 dark:bg-blue-400/10">
          <Text className="text-[9px] font-black uppercase tracking-wider text-blue-700 dark:text-blue-300">
            Your account
          </Text>
        </View>
        <Text className="mb-3 self-start text-3xl font-black tracking-tight text-gray-950 dark:text-white">
          {accountNotFound ? "Open your account" : "Account unavailable"}
        </Text>

        <Text className="mb-7 self-start text-sm leading-6 text-gray-500 dark:text-gray-400">
          {accountNotFound
            ? "Open a NeuroBank account to manage your balance and make transfers."
            : "We could not load your account details. Please try again."}
          </Text>

        {accountNotFound && <View className="mb-7 w-full gap-3">
          <View className="flex-row items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-[#111d2d]">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-blue-600 dark:bg-blue-500">
              <ShieldCheck size={19} color="#ffffff" />
              </View>
            <View className="flex-1">
              <Text className="mb-1 text-sm font-bold text-gray-900 dark:text-white">
                  Account overview
                </Text>
              <Text className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                  See your balance, account number, and account status.
                </Text>
              </View>
            </View>

          <View className="flex-row items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-[#111d2d]">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-blue-600 dark:bg-blue-500">
              <Zap size={19} color="#ffffff" />
              </View>
            <View className="flex-1">
              <Text className="mb-1 text-sm font-bold text-gray-900 dark:text-white">
                  Simple transfers
                </Text>
              <Text className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                  Review recipient details before confirming a transfer.
                </Text>
              </View>
            </View>
        </View>}

        {createError && accountNotFound && (
          <Text accessibilityRole="alert" className="mb-4 text-center text-sm text-red-600 dark:text-red-300">
            We could not create your account. Please try again.
          </Text>
        )}
          <Pressable
          onPress={accountNotFound ? handleCreateAccount : () => refetchAccount()}
            disabled={isCreating}
          className={`w-full flex-row items-center justify-center gap-3 rounded-xl py-4 shadow-md ${
            isCreating ? "bg-blue-400" : "bg-blue-600 dark:bg-blue-500"
            }`}
          >
            {isCreating ? (
              <Loader2
                size={24}
                color="#ffffff"
              />
            ) : (
              <>
                <Text className="text-base font-extrabold text-white">
                  {accountNotFound ? "Create account" : "Try again"}
                </Text>
                <ArrowRight
                  size={20}
                  color="#ffffff"
                />
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  const account = data.account;
  const accountIsActive =
    String(account.status || "Active").toLowerCase() === "active";
  const accountTitle =
    account.accountType === "saving" ? "Savings account" : "Everyday account";
  const accountNumber = String(account.accountNumber || "");
  const formattedAccountNumber =
    accountNumber.match(/.{1,4}/g)?.join(" ") || accountNumber;
  const currency = /^[A-Z]{3}$/.test(account.currency || "")
    ? account.currency
    : "INR";
  const formattedBalance = Number(account.balance || 0).toLocaleString("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <ScrollView
      className="flex-1 bg-[#f3f6fc] dark:bg-[#091321]"
      contentContainerStyle={{ paddingBottom: 40 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View className="mt-5 p-5 md:p-8 lg:p-12">
        {/* Header Section */}
        <View className="mb-6 flex-row flex-wrap items-end justify-between gap-3">
          <View>
            <Text className="mb-1 text-[10px] font-black uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">
              Your banking at a glance
            </Text>
            <Text className="text-3xl font-black tracking-tight text-gray-950 dark:text-white">
              My account
            </Text>
            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Account information and available balance.
            </Text>
          </View>
          <View className={`flex-row items-center gap-2 rounded-xl border px-3 py-1.5 ${
            accountIsActive
              ? "border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-400/10"
              : "border-gray-200 bg-gray-100 dark:border-white/10 dark:bg-white/10"
          }`}>
            <View className={`h-1.5 w-1.5 rounded-full ${
              accountIsActive ? "bg-emerald-500" : "bg-gray-500 dark:bg-gray-300"
            }`} />
            <Text className={`text-[9px] font-black uppercase tracking-[0.2em] ${
              accountIsActive ? "text-emerald-700 dark:text-emerald-300" : "text-gray-700 dark:text-gray-200"
            }`}>
              {account.status || "Active"}
            </Text>
          </View>
        </View>

        <View className="relative mb-5 min-h-[300px] overflow-hidden rounded-[28px] border border-blue-200/10 bg-[#111d2d] p-6 shadow-2xl">
        <View className="absolute -right-14 -top-20 h-64 w-64 rounded-full border border-blue-200/15" />
        <View className="absolute -right-2 -top-14 h-48 w-48 rounded-full border border-white/[0.06]" />
        <View className="absolute -right-10 top-4 h-40 w-40 rounded-full bg-blue-500/10" />
          <View className="flex-1 justify-between">
            <View className="flex-row items-start justify-between gap-3">
              <View>
                <BrandLogo inverse compact />
                <Text className="mt-3 text-xs font-medium text-white/55">
                  {accountTitle}
                </Text>
              </View>
              <View className={`rounded-full border px-3 py-1.5 ${
                accountIsActive
                  ? "border-emerald-300/25 bg-emerald-400/10"
                  : "border-white/15 bg-white/[0.06]"
              }`}>
                <Text className={`text-[9px] font-bold uppercase tracking-widest ${
                  accountIsActive ? "text-emerald-100" : "text-white/75"
                }`}>
                  {account.status || "Active"}
                </Text>
              </View>
            </View>

            <View className="py-7">
              <Text className="mb-1.5 text-[9px] font-black uppercase tracking-[0.18em] text-white/45">
                Available balance
              </Text>
              <Text className="text-4xl font-black tracking-tight text-white">
                {formattedBalance}
              </Text>
            </View>

            <View className="flex-row flex-wrap justify-between gap-4 border-t border-white/10 pt-4">
              <View className="flex-1">
                <Text className="mb-1 text-[8px] font-black uppercase tracking-[0.16em] text-white/40">
                  Account holder
                </Text>
                <Text className="text-xs font-semibold uppercase tracking-wide text-white">
                  {profile?.user?.fullName?.firstName || "—"}{" "}
                  {profile?.user?.fullName?.lastName || ""}
                </Text>
              </View>
              <View className="items-end">
                <Text className="mb-1 text-[8px] font-black uppercase tracking-[0.16em] text-white/40">
                  Account number
                </Text>
                <Text className="font-mono text-xs font-bold tracking-widest text-white">
                  {formattedAccountNumber || "—"}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View className="mb-8 flex-row items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#111d2d]">
          <View className="flex-1">
            <Text className="text-sm font-bold text-gray-900 dark:text-white">
              Ready to move money?
            </Text>
            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Review and confirm a transfer in a few steps.
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/(tabs)/transfer")}
            className="rounded-xl bg-blue-600 px-4 py-3 dark:bg-blue-500"
          >
            <Text className="text-xs font-bold text-white">
              Send money
            </Text>
          </Pressable>
        </View>

        <View className="mb-8 rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#111d2d]">
          <View className="mb-5">
            <Text className="text-lg font-black text-gray-900 dark:text-white">Account details</Text>
            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">Your account information at a glance</Text>
          </View>
          <View className="flex-row flex-wrap gap-3">
            {[
              { label: "Account type", value: account.accountType || "Personal", icon: CreditCard },
              { label: "Currency", value: account.currency || "INR", icon: Globe },
              { label: "Status", value: account.status || "Active", icon: ShieldCheck },
            ].map(({ label, value, icon: Icon }) => (
              <View key={label} className="min-w-[30%] flex-1 rounded-2xl border border-gray-100 bg-gray-50 p-4 dark:border-white/5 dark:bg-white/[0.04]">
                <View className={`mb-4 h-9 w-9 items-center justify-center rounded-xl ${
                  label === "Status" && accountIsActive
                    ? "bg-emerald-600 dark:bg-emerald-500"
                    : "bg-blue-600 dark:bg-blue-500"
                }`}>
                  <Icon size={17} color="#ffffff" />
                </View>
                <Text className="text-[9px] font-black uppercase tracking-widest text-gray-400">{label}</Text>
                <Text className="mt-1 text-sm font-bold capitalize text-gray-900 dark:text-white">{value}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className="flex-row items-start gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-white/10 dark:bg-white/[0.04]">
          <ShieldCheck size={18} color={primaryColor} />
          <View className="flex-1">
            <Text className="text-sm font-bold text-gray-900 dark:text-white">Keep your account details private</Text>
            <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">Only share account information with people or services you trust.</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

export default Account;
