import React, { useRef, useState } from "react";
import type { ComponentRef } from "react";
import { BlurTargetView } from "expo-blur";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import {
  ArrowRight,
  Search,
  CreditCard,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  AlertCircle,
  History,
  User,
} from "lucide-react-native";
import { router } from "expo-router";
import BrandLogo from "../../components/BrandLogo";
import CelebrationBurst from "../../components/CelebrationBurst";
import TransactionPinModal from "../../components/TransactionPinModal";
import { useThemePreferences } from "../../context/ThemePreferences";
import { useProfileQuery } from "../../services/auth.api.js";
import { useGetAccountQuery, accountApi } from "../../services/account.api.js";
import {
  useCreateTransitionMutation,
  useGetHistoryQuery,
} from "../../services/transition.api.js";
import { useDispatch } from "react-redux";

const createIdempotencyKey = () =>
  `nb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const Transfer = () => {
  const { colorScheme } = useThemePreferences();
  const isDark = colorScheme === "dark";
  const primaryColor = isDark ? "#bfdbfe" : "#1d4ed8";
  const [step, setStep] = useState(1);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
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

  const dispatch = useDispatch();
  const blurTarget = useRef<ComponentRef<typeof View> | null>(null);
  const { data: profileData } = useProfileQuery({});
  const hasPin = Boolean(profileData?.user?.hasPin);

  React.useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboardVisible(true),
    );
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboardVisible(false),
    );
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);
  const { data: accountData, isLoading: isAccountLoading } = useGetAccountQuery(
    {},
  );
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
      String(formData.accountNumber).trim() ===
        String(accountData.account.accountNumber).trim()
    ) {
      setErrorMsg("You cannot transfer money to the same source account.");
      return;
    }
    setIdempotencyKey(createIdempotencyKey());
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
      const requestKey = idempotencyKey || createIdempotencyKey();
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
    } catch (err: any) {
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
        (t: any) =>
          String(t.fromAccount?._id || t.fromAccount) === String(accountId),
      )
      ?.reduce((acc: any[], current: any) => {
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

  const renderStepIcon = (stepNum: number) => {
    if (step > stepNum) return <CheckCircle2 size={20} color={primaryColor} />;
    return (
      <View
        className={`w-5 h-5 rounded-full border-2 items-center justify-center
        ${step === stepNum ? "border-blue-600 bg-blue-50 dark:border-blue-400 dark:bg-blue-400/10" : "border-gray-300 dark:border-white/15"}`}
      >
        <Text
          className={`text-[10px] font-bold ${step === stepNum ? "text-blue-700 dark:text-blue-300" : "text-gray-400"}`}
        >
          {stepNum}
        </Text>
      </View>
    );
  };

  if (isAccountLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#f3f6fc] dark:bg-[#091321]">
        <Loader2 size={32} color={primaryColor} />
      </View>
    );
  }

  const account = accountData?.account;
  const accountIsActive =
    String(account?.status || "Active").toLowerCase() === "active";

  return (
    <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      className="flex-1 bg-[#f3f6fc] dark:bg-[#091321]"
    >
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        contentContainerStyle={{ paddingBottom: keyboardVisible ? 240 : 40 }}
      >
        {/* Main Content */}
        <View className="p-5 md:p-8 lg:p-12">
          {/* Header Section */}
          <View className="mb-7 mt-4">
            <View className="mb-5">
              <BrandLogo compact />
            </View>
            <View className="mb-2 self-start rounded-full border border-blue-200 bg-blue-50 px-3 py-1 dark:border-blue-400/20 dark:bg-blue-400/10">
              <Text className="text-[9px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                Move money
              </Text>
            </View>
            <Text className="text-3xl font-black tracking-tight text-gray-900 dark:text-white">
              Transfer money
            </Text>
            <Text className="mt-2 text-sm leading-5 text-gray-500 dark:text-gray-400">
              Review recipient and amount before confirming.
            </Text>

            <View className="mt-6 flex-row items-center justify-between gap-2 rounded-2xl border border-blue-100 bg-white p-3 dark:border-white/10 dark:bg-[#111d2d]">
              {[1, 2, 3].map((s) => (
                <View key={s} className="flex-row items-center gap-2">
                  {renderStepIcon(s)}
                  <Text
                    className={`text-xs font-bold ${step >= s ? "text-gray-900 dark:text-white" : "text-gray-400"}`}
                  >
                    {s === 1 ? "Details" : s === 2 ? "Review" : "Done"}
                  </Text>
                  {s < 3 && <ArrowRight size={12} color="#d1d5db" />}
                </View>
              ))}
            </View>
          </View>

          {/* Transfer Logic */}
          {step === 1 && (
            <View className="space-y-8">
              {errorMsg ? (
                <View className="mb-4 flex-row items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-400/20 dark:bg-red-400/10">
                  <AlertCircle size={20} color="#ef4444" />
                  <Text className="flex-1 text-sm font-bold text-red-700 dark:text-red-300">
                    {errorMsg}
                  </Text>
                </View>
              ) : null}
              {/* Recent Payees */}
              <View className="mb-6 rounded-[22px] border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-[#111d2d]">
                <View className="mb-4 flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-blue-600 dark:bg-blue-500">
                    <History size={18} color="#ffffff" />
                  </View>
                  <View>
                    <Text className="text-sm font-extrabold text-gray-900 dark:text-white">
                      Recent recipients
                    </Text>
                    <Text className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                      Quickly choose an account you have used before
                    </Text>
                  </View>
                </View>

                {recentPayees.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="overflow-visible"
                  >
                    {recentPayees.map((payee: any) => (
                      <Pressable
                        key={payee.id}
                        onPress={() =>
                          setFormData({
                            ...formData,
                            recipientName: "",
                            accountNumber: payee.accountNumber,
                          })
                        }
                        className={`mr-3 min-w-[92px] items-center rounded-2xl border p-3 ${
                          formData.accountNumber === payee.accountNumber
                            ? "border-blue-300 bg-blue-50 dark:border-blue-400/40 dark:bg-blue-400/10"
                            : "border-gray-100 bg-gray-50 dark:border-white/[0.06] dark:bg-white/[0.03]"
                        }`}
                      >
                        <View className="mb-2 h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-sm dark:bg-blue-500">
                          <User size={18} color="#ffffff" />
                        </View>
                        <Text
                          className="text-xs font-bold text-gray-900 dark:text-white text-center"
                          numberOfLines={1}
                        >
                          {payee.label}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                ) : (
                  <View className="items-center rounded-2xl border border-dashed border-gray-200 px-4 py-6 dark:border-white/10">
                  <View className="mb-2 h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-400/10">
                    <Search size={18} color={isDark ? "#93c5fd" : "#2563eb"} />
                    </View>
                    <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
                      No recent users yet
                    </Text>
                  </View>
                )}
              </View>

              {/* Source Account Card */}
              <View className="relative mb-5 overflow-hidden rounded-[26px] border border-blue-200/10 bg-[#142746] p-5 shadow-xl shadow-blue-950/15">
                <View className="absolute -right-10 -top-12 h-44 w-44 rounded-full border border-blue-200/15" />
                <View className="flex-row items-center justify-between mb-6">
                  <View>
                    <Text className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-100/70">
                      Source Account
                    </Text>
                    <Text className={`mt-1 text-[11px] font-bold ${
                      accountIsActive ? "text-emerald-200" : "text-white/75"
                    }`}>
                      {account?.status || "Active"}
                    </Text>
                  </View>
                  <CreditCard size={20} color="#93c5fd" />
                </View>

                <View className="mb-6">
                  <Text className="text-2xl font-black text-white">
                    {account?.accountType === "saving" ? "Savings" : "Current"}{" "}
                    Account
                  </Text>
                  <Text className="text-sm font-medium text-white/70">
                    {account?.accountNumber
                      ? `**** ${account.accountNumber.slice(-4)}`
                      : "Loading..."}
                  </Text>
                </View>

                <View className="pt-6 border-t border-white/20">
                  <Text className="text-[10px] font-bold text-white/70 uppercase tracking-widest mb-1">
                    Available Funds
                  </Text>
                  <View className="flex-row items-baseline gap-2">
                    <Text className="text-3xl font-black text-white">
                      {account?.currency === "INR" ? "₹" : "$"}
                      {account?.balance?.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </Text>
                    <Text className="text-xs font-bold text-white/70 uppercase tracking-widest">
                      {account?.currency}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Recipient Input */}
              <View className="bg-white dark:bg-[#111d2d] rounded-[28px] border border-gray-200 dark:border-white/10 p-5 shadow-sm mb-5">
                <View className="flex-row items-center gap-3 mb-6">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-blue-600 dark:bg-blue-500">
                    <User size={18} color="#ffffff" />
                  </View>
                  <View>
                    <Text className="text-sm font-extrabold text-gray-950 dark:text-white">
                      Recipient details
                    </Text>
                    <Text className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                      Who are you sending money to?
                    </Text>
                  </View>
                </View>

                <View className="space-y-4">
                  <View className="mb-4">
                    <Text className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 px-1">
                      Recipient Name
                    </Text>
                    <TextInput
                      placeholder="Full name"
                      placeholderTextColor="#9ca3af"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-sm font-semibold text-gray-900 dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
                      value={formData.recipientName}
                      onChangeText={(text) =>
                        setFormData({ ...formData, recipientName: text })
                      }
                    />
                  </View>
                  <View>
                    <Text className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 px-1">
                      Account Number
                    </Text>
                    <View className="relative justify-center">
                      <View className="absolute left-5 z-10">
                        <Building2 size={16} color="#9ca3af" />
                      </View>
                      <TextInput
                        placeholder="Enter account number"
                        placeholderTextColor="#9ca3af"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pl-11 pr-4 text-sm font-semibold font-mono text-gray-900 dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
                        value={formData.accountNumber}
                        keyboardType="numeric"
                        onChangeText={(text) =>
                          setFormData({ ...formData, accountNumber: text })
                        }
                      />
                    </View>
                  </View>
                </View>
              </View>

              {/* Amount Selection */}
              <View className="mb-5 rounded-[22px] border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#111d2d]">
                <Text className="mb-4 text-sm font-extrabold text-gray-950 dark:text-white">
                  Transfer Amount
                </Text>

                <View className="mb-5 flex-row items-center border-b-2 border-gray-200 pb-3 dark:border-white/10">
                  <Text className="mr-2 text-4xl font-black text-blue-300 dark:text-blue-300/40">
                    {account?.currency === "INR" ? "₹" : "$"}
                  </Text>
                  <TextInput
                    placeholder="0.00"
                    placeholderTextColor="#d1d5db"
                    className="flex-1 p-0 text-4xl font-extrabold leading-none text-gray-950 dark:text-white"
                    value={formData.amount}
                    keyboardType="numeric"
                    onChangeText={(text) =>
                      setFormData({ ...formData, amount: text })
                    }
                  />
                </View>

                <View className="flex-row flex-wrap gap-3 mb-6">
                  {[100, 500, 1000, 5000].map((val) => (
                    <Pressable
                      key={val}
                      onPress={() =>
                        setFormData({ ...formData, amount: val.toString() })
                      }
                      className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 dark:border-blue-400/20 dark:bg-blue-400/10"
                    >
                      <Text className="text-[10px] font-black uppercase tracking-widest text-blue-700 dark:text-blue-300">
                        +{val}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <View>
                  <Text className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 px-1">
                    Note / Reference
                  </Text>
                  <TextInput
                    multiline
                    numberOfLines={3}
                    placeholder="What's this for?"
                    placeholderTextColor="#9ca3af"
                    className="w-full bg-gray-50/50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl px-5 py-4 text-sm font-bold text-gray-900 dark:text-white h-24"
                    style={{ textAlignVertical: "top" }}
                    value={formData.note}
                    onChangeText={(text) =>
                      setFormData({ ...formData, note: text })
                    }
                  />
                </View>
              </View>

              <View className="flex-row justify-end mt-4">
                <Pressable
                  disabled={!formData.amount || !formData.accountNumber}
                  onPress={handleNext}
                  className={`flex-row items-center gap-3 rounded-xl px-5 py-3 shadow-sm ${
                    !formData.amount || !formData.accountNumber
                      ? "bg-gray-300 dark:bg-gray-800"
                      : "bg-blue-600 dark:bg-blue-500"
                  }`}
                >
                  <Text
                    className={`text-xs font-black uppercase tracking-[0.2em] ${
                      !formData.amount || !formData.accountNumber
                        ? "text-gray-500"
                        : "text-white"
                    }`}
                  >
                    Review
                  </Text>
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                    <ArrowRight
                      size={20}
                      color={
                        !formData.amount || !formData.accountNumber
                          ? "#9ca3af"
                          : "#ffffff"
                      }
                    />
                  </View>
                </Pressable>
              </View>
            </View>
          )}

          {step === 2 && (
            <View className="space-y-5">
            <View className="overflow-hidden rounded-[26px] border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#111d2d]">
              <View className="border-b border-gray-100 bg-blue-50/70 px-5 py-5 dark:border-white/10 dark:bg-[#172944]">
                <View className="mb-3 h-10 w-10 self-center items-center justify-center rounded-xl bg-blue-600 dark:bg-blue-500">
                  <CheckCircle2 size={19} color="#ffffff" />
                </View>
                <Text className="text-center text-lg font-black text-gray-950 dark:text-white">
                    Review Transaction
                  </Text>
                <Text className="mt-1 text-center text-xs text-gray-500 dark:text-gray-400">
                  Please verify the details before sending
                  </Text>
                </View>

              <View className="p-5">
                  {errorMsg ? (
                  <View className="mb-5 flex-row items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-400/20 dark:bg-red-400/10">
                      <AlertCircle size={20} color="#ef4444" />
                    <Text className="flex-1 text-sm font-bold text-red-700 dark:text-red-300">
                        {errorMsg}
                      </Text>
                    </View>
                  ) : null}

                <View className="mb-6 items-center rounded-2xl bg-[#142746] px-4 py-6">
                  <Text className="mb-2 text-[10px] font-black uppercase tracking-[0.2em] text-blue-100/70">
                      You are sending
                    </Text>
                  <Text className="text-center text-4xl font-black tracking-tight text-white">
                      {account?.currency === "INR" ? "₹" : "$"}
                    {Number(formData.amount).toLocaleString("en-IN")}
                    </Text>
                  <Text className="mt-2 text-[10px] font-bold uppercase tracking-widest text-white/50">
                    {account?.currency || "INR"}
                  </Text>
                  </View>

                <View className="mb-6 gap-2.5">
                  <View className="mb-2 flex-row flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
                    <Text className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                        Recipient
                      </Text>
                    <Text className="text-sm font-bold text-gray-900 dark:text-white">
                      {formData.recipientName || "Recipient"}
                      </Text>
                    </View>
                  <View className="mb-2 flex-row flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
                    <Text className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                      Account number
                      </Text>
                    <Text className="break-all text-sm font-bold text-gray-900 dark:text-white font-mono">
                        {formData.accountNumber}
                      </Text>
                    </View>
                    {formData.note ? (
                    <View className="flex-row flex-wrap items-start justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
                      <Text className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                          Reference
                        </Text>
                      <Text className="max-w-[65%] text-right text-sm font-medium text-gray-700 dark:text-gray-300">
                          &quot;{formData.note}&quot;
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {!hasPin ? (
                    <View className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-400/25 dark:bg-amber-400/10">
                      <View className="flex-row items-start gap-3">
                        <KeyRound size={18} color={isDark ? "#fcd34d" : "#b45309"} />
                        <View className="flex-1">
                          <Text className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
                            4-digit Transaction PIN required
                          </Text>
                          <Text className="mt-1 text-xs leading-5 text-amber-800 dark:text-amber-200/80">
                            Set your 4-digit PIN before completing your first transfer.
                          </Text>
                          <Pressable
                            onPress={() => setShowPinSetup(true)}
                            className="mt-3 self-start flex-row items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 dark:bg-amber-500"
                          >
                            <KeyRound size={14} color="#ffffff" />
                            <Text className="text-xs font-bold text-white">
                              Set 4-digit PIN
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  ) : (
                    <View className="mb-5 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-400/20 dark:bg-blue-400/[0.06]">
                      <View className="mb-2 flex-row items-center justify-between">
                        <View className="flex-row items-center gap-1.5">
                          <KeyRound size={14} color={primaryColor} />
                          <Text className="text-[10px] font-black uppercase tracking-widest text-blue-800 dark:text-blue-200">
                            Enter 4-digit Transaction PIN
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => setShowPin((visiblePin) => !visiblePin)}
                          className="flex-row items-center gap-1"
                        >
                          {showPin ? (
                            <EyeOff size={14} color={primaryColor} />
                          ) : (
                            <Eye size={14} color={primaryColor} />
                          )}
                          <Text className="text-[11px] font-bold text-blue-700 dark:text-blue-300">
                            {showPin ? "Hide" : "Show"}
                          </Text>
                        </Pressable>
                      </View>
                      <TextInput
                        value={pin}
                        onChangeText={(text) => {
                          setErrorMsg("");
                          setPin(text.replace(/\D/g, "").slice(0, 4));
                        }}
                        keyboardType="number-pad"
                        maxLength={4}
                        secureTextEntry={!showPin}
                        placeholder="••••"
                        placeholderTextColor="#9ca3af"
                        className="rounded-xl border border-blue-200 bg-white px-4 py-3 text-center font-mono text-2xl font-black tracking-[0.6em] text-gray-950 dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                      />
                    </View>
                  )}

                  <View className="flex-row gap-3 pt-1">
                    <Pressable
                      onPress={handleBack}
                      disabled={isTransitioning}
                      className="flex-1 items-center justify-center rounded-xl border border-gray-200 py-3.5 dark:border-white/10"
                    >
                      <Text className="text-sm font-bold text-gray-700 dark:text-gray-200">
                        Back
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={handleConfirmTransfer}
                      disabled={isTransitioning}
                      className={`flex-[2] flex-row items-center justify-center gap-2 rounded-xl py-3.5 ${
                        isTransitioning ? "bg-blue-400" : "bg-blue-600 dark:bg-blue-500"
                      }`}
                    >
                      {isTransitioning ? (
                        <Loader2 size={20} color="#ffffff" />
                      ) : (
                        <>
                          <Text className="text-white text-[10px] font-black uppercase tracking-[0.2em]">
                            Confirm transfer
                          </Text>
                          <CheckCircle2 size={16} color="#ffffff" />
                        </>
                      )}
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          )}

          {step === 3 && (
            <View className="relative overflow-hidden rounded-[26px] border border-blue-100 bg-blue-50 p-5 dark:border-blue-300/10 dark:bg-[#14233a]">
              <CelebrationBurst label="Congratulations!" />

              <View className="mb-5 h-16 w-16 items-center justify-center self-center rounded-[22px] bg-blue-600 shadow-md dark:bg-blue-500">
                <CheckCircle2 size={32} color="#ffffff" />
              </View>

              <Text className="mb-2 text-center text-2xl font-black tracking-tight text-gray-950 dark:text-white">
                Transfer complete
              </Text>
              <Text className="mb-6 text-center text-sm leading-6 text-gray-600 dark:text-gray-300">
                Your transfer of{" "}
                <Text className="font-black text-gray-950 dark:text-white">
                  {account?.currency === "INR" ? "₹" : "$"}
                  {Number(formData.amount).toLocaleString("en-IN")}
                </Text>{" "}
                to{" "}
                <Text className="font-black text-gray-950 dark:text-white">
                  {formData.recipientName || "your recipient"}
                </Text>{" "}
                is complete.
              </Text>

              <View className="mb-5 gap-2 rounded-xl border border-gray-200 bg-white/80 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                    Transaction reference
                  </Text>
                  <Text
                    className="max-w-[55%] font-mono text-xs font-bold text-gray-800 dark:text-gray-200"
                    numberOfLines={1}
                  >
                    #{transitionResponse?.transition?._id?.slice(-8)}
                  </Text>
                </View>
                {formData.note ? (
                  <View className="flex-row items-center justify-between gap-3 border-t border-gray-100 pt-2 dark:border-white/10">
                    <Text className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                      Note
                    </Text>
                    <Text
                      className="max-w-[55%] text-xs font-semibold text-gray-700 dark:text-gray-300"
                      numberOfLines={1}
                    >
                      {formData.note}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View className="w-full gap-3">
                <Pressable
                  onPress={() => {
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
                  className="w-full items-center justify-center rounded-xl bg-blue-600 py-4 shadow-sm dark:bg-blue-500"
                >
                  <Text className="text-sm font-extrabold text-white">
                    New Transfer
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/(tabs)/history")}
                  className="w-full items-center justify-center rounded-xl border border-gray-200 bg-white py-3.5 dark:border-white/10 dark:bg-white/[0.05]"
                >
                  <Text className="text-sm font-extrabold text-gray-700 dark:text-gray-200">
                    View Activity
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
      <TransactionPinModal
        visible={showPinSetup}
        mode="setup"
        allowDismiss={false}
        blurTarget={blurTarget}
        onSuccess={() => {
          setShowPinSetup(false);
          setErrorMsg("");
        }}
      />
    </KeyboardAvoidingView>
    </BlurTargetView>
  );
};

export default Transfer;
