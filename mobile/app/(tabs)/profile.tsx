import React, { useRef, useState } from "react";
import type { ComponentRef } from "react";
import { ScrollView, View, Text, Pressable, ActivityIndicator } from "react-native";
import { BlurTargetView } from "expo-blur";
import {
  CalendarDays,
  CircleHelp,
  KeyRound,
  LockKeyhole,
  LogOut,
  Mail,
  Moon,
  Sun,
  UserRound,
} from "lucide-react-native";
import { useThemePreferences } from "../../context/ThemePreferences";
import BrandLogo from "../../components/BrandLogo";
import TransactionPinModal from "../../components/TransactionPinModal";
import {
  useProfileQuery,
  useLogoutMutation,
  authApi,
} from "../../services/auth.api.js";
import { accountApi } from "../../services/account.api.js";
import { transitionApi } from "../../services/transition.api.js";
import { useDispatch } from "react-redux";
import { router } from "expo-router";

const Profile = () => {
  const { colorScheme, setMode } = useThemePreferences();
  const theme = colorScheme ?? "light";
  const isDark = theme === "dark";
  const dispatch = useDispatch();
  const blurTarget = useRef<ComponentRef<typeof View> | null>(null);
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
  const { data } = useProfileQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnReconnect: true,
    refetchOnFocus: true,
  });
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

  const handleLogout = async () => {
    try {
      await logout(undefined).unwrap();
      dispatch(authApi.util.resetApiState());
      dispatch(accountApi.util.resetApiState());
      dispatch(transitionApi.util.resetApiState());
      router.replace("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
    <ScrollView
      className="flex-1 bg-[#f3f6fc] dark:bg-[#091321]"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 52, paddingBottom: 36 }}
    >
      <View className="mb-5">
        <BrandLogo compact />
      </View>
      <View className="mb-6">
        <Text className="mb-1 text-[10px] font-black uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">
          Your account
        </Text>
        <Text className="text-3xl font-black tracking-tight text-gray-950 dark:text-white">
          Profile & settings
        </Text>
        <Text className="mt-2 text-sm leading-5 text-gray-500 dark:text-gray-400">
          Your personal details and the way NeuroBank looks on this device.
        </Text>
      </View>

      <View className="mb-5 overflow-hidden rounded-[28px] border border-blue-100 bg-blue-50 dark:border-blue-300/10 dark:bg-[#111d2d]">
        <View className="relative overflow-hidden bg-blue-50 px-5 pb-6 pt-5 dark:bg-[#152b49]">
          <View className="absolute -right-16 -top-20 h-52 w-52 rounded-full border border-blue-500/10 dark:border-blue-200/10" />
          <View className="absolute -right-5 -top-16 h-40 w-40 rounded-full border border-blue-500/10 dark:border-blue-200/10" />
          <View className="mb-7 flex-row items-center justify-between gap-2">
            <View className="rounded-full border border-blue-200 bg-white/80 px-3 py-2 dark:border-blue-300/15 dark:bg-white/[0.05]">
              <Text className="text-[9px] font-black uppercase tracking-[0.13em] text-blue-800 dark:text-blue-200">
                NeuroBank member
              </Text>
            </View>
            <View className="flex-row items-center gap-1.5 rounded-full border border-gray-200 bg-white/80 px-3 py-2 dark:border-white/10 dark:bg-white/[0.05]">
              <CalendarDays size={13} color={isDark ? "#93c5fd" : "#2563eb"} />
              <Text className="text-[10px] font-bold text-gray-600 dark:text-gray-300">
                Since {memberSince}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center gap-4">
            <View className="h-[76px] w-[76px] items-center justify-center rounded-[24px] border-[3px] border-white bg-blue-600 shadow-lg shadow-blue-900/20 dark:border-[#152b49] dark:bg-blue-500">
              <Text className="text-2xl font-black tracking-tight text-white">
                {initials}
              </Text>
            </View>
            <View className="min-w-0 flex-1">
              <Text className="mb-1 text-[9px] font-black uppercase tracking-[0.16em] text-gray-500 dark:text-gray-400">
                Banking profile
              </Text>
              <Text
                numberOfLines={1}
                className="text-xl font-black tracking-tight text-gray-950 dark:text-white"
              >
                {firstName} {lastName}
              </Text>
              <Text
                numberOfLines={1}
                className="mt-1 text-xs text-gray-600 dark:text-gray-300"
              >
                {user?.email || "Email not available"}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View className="mb-5 rounded-[28px] border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#111d2d]">
        <View className="mb-4 flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 dark:bg-blue-500">
            <UserRound size={18} color="#ffffff" />
          </View>
          <View>
            <Text className="text-base font-bold text-gray-950 dark:text-white">
              Personal information
            </Text>
            <Text className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Details linked to your profile
            </Text>
          </View>
        </View>
        {[
          { label: "Full name", value: `${firstName} ${lastName}`, icon: UserRound },
          { label: "Email address", value: user?.email || "—", icon: Mail },
        ].map(({ label, value, icon: Icon }, index) => (
          <View
            key={label}
            className={`flex-row items-center gap-3 rounded-2xl border border-gray-100 bg-gray-50 p-3.5 dark:border-white/5 dark:bg-white/[0.04] ${
              index === 0 ? "mb-3" : ""
            }`}
          >
            <View className="h-10 w-10 items-center justify-center rounded-xl border border-blue-100 bg-white dark:border-blue-300/10 dark:bg-blue-400/10">
              <Icon size={16} color={isDark ? "#bfdbfe" : "#1d4ed8"} />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-400">
                {label}
              </Text>
              <Text
                numberOfLines={2}
                className="mt-1 text-sm font-semibold text-gray-800 dark:text-gray-200"
              >
                {value}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View className="mb-5 rounded-[28px] border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#111d2d]">
        <View className="mb-4 flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 dark:bg-blue-500">
            <Sun size={18} color="#ffffff" />
          </View>
          <View>
            <Text className="text-base font-bold text-gray-950 dark:text-white">
              Appearance
            </Text>
            <Text className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Choose your display theme
            </Text>
          </View>
        </View>
        <View className="flex-row gap-3">
          {[
            { mode: "light" as const, label: "Light", description: "Bright and clear", icon: Sun },
            { mode: "dark" as const, label: "Dark", description: "Easy on the eyes", icon: Moon },
          ].map(({ mode, label, description, icon: Icon }) => {
            const selected = theme === mode;
            return (
              <Pressable
                key={mode}
                onPress={() => setMode(mode)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                className={`flex-1 rounded-2xl border p-3 ${
                  selected
                    ? "border-blue-500 bg-blue-50/70 dark:border-blue-400/70 dark:bg-blue-400/[0.08]"
                    : "border-gray-200 bg-white dark:border-white/10 dark:bg-transparent"
                }`}
              >
                <View
                  className={`mb-3 h-[68px] flex-row items-center gap-2 overflow-hidden rounded-xl border p-2 ${
                    mode === "light"
                      ? "border-gray-200 bg-[#f3f6fc]"
                      : "border-[#26364d] bg-[#091321]"
                  }`}
                >
                  <View className={`h-full w-7 items-center justify-center rounded-lg ${mode === "light" ? "bg-white" : "bg-[#111d2d]"}`}>
                    <Icon size={15} color={mode === "light" ? "#2563eb" : "#93c5fd"} />
                  </View>
                  <View className="flex-1 gap-1.5">
                    <View className={`h-1.5 w-3/4 rounded-full ${mode === "light" ? "bg-[#d5deec]" : "bg-white/20"}`} />
                    <View className={`h-1.5 w-full rounded-full ${mode === "light" ? "bg-white" : "bg-[#172a46]"}`} />
                    <View className={`h-1.5 w-2/3 rounded-full ${mode === "light" ? "bg-white" : "bg-[#172a46]"}`} />
                  </View>
                </View>
                <View className="flex-row items-center justify-between gap-1">
                  <View className="min-w-0 flex-1">
                    <Text className="text-sm font-bold text-gray-900 dark:text-white">
                      {label}
                    </Text>
                    <Text className="mt-1 text-[10px] text-gray-500 dark:text-gray-400">
                      {description}
                    </Text>
                  </View>
                  {selected && (
                    <View className="h-5 w-5 items-center justify-center rounded-full bg-blue-600 dark:bg-blue-500">
                      <Text className="text-[11px] font-black text-white">✓</Text>
                    </View>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
        <Text className="mt-4 text-xs leading-5 text-gray-500 dark:text-gray-400">
          Your theme preference is saved on this device.
        </Text>
      </View>

      <View className="mb-5 rounded-[28px] border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#111d2d]">
        <View className="mb-3 flex-row items-center justify-between gap-3">
          <View className="flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 dark:bg-blue-500">
              <KeyRound size={18} color="#ffffff" />
            </View>
            <View>
              <Text className="text-base font-bold text-gray-950 dark:text-white">
                Transaction PIN
              </Text>
              <Text className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                {hasPin ? "4-digit PIN active" : "Required before transfers"}
              </Text>
            </View>
          </View>
          <View
            className={`rounded-full px-3 py-1 ${
              hasPin
                ? "bg-emerald-50 dark:bg-emerald-400/10"
                : "bg-amber-50 dark:bg-amber-400/10"
            }`}
          >
            <Text
              className={`text-[10px] font-black uppercase tracking-wider ${
                hasPin
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-amber-700 dark:text-amber-300"
              }`}
            >
              {hasPin ? "Active" : "Not set"}
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => setPinModalVisible(true)}
          className="mt-2 items-center justify-center rounded-xl bg-blue-600 py-3 dark:bg-blue-500"
        >
          <Text className="text-xs font-extrabold text-white">
            {hasPin ? "Change 4-digit PIN" : "Set 4-digit PIN"}
          </Text>
        </Pressable>
      </View>

      <View className="mb-5 flex-row items-start gap-3 rounded-[22px] border border-blue-100 bg-blue-50 p-4 dark:border-blue-300/10 dark:bg-[#14233a]">
        <View className="h-10 w-10 items-center justify-center rounded-2xl bg-[#14243a] dark:bg-blue-400/10">
          <LockKeyhole size={17} color={isDark ? "#bfdbfe" : "#dbeafe"} />
        </View>
        <View className="flex-1">
          <Text className="mb-1 text-[9px] font-black uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300">
            Privacy reminder
          </Text>
          <Text className="text-sm font-black text-gray-900 dark:text-white">
            Your sign-in details stay private
          </Text>
          <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
            Your password is never displayed in your profile. Keep your
            sign-in details private.
          </Text>
        </View>
        <CircleHelp size={15} color={isDark ? "#93c5fd" : "#3b82f6"} />
      </View>

      <Pressable
        onPress={handleLogout}
        disabled={isLoggingOut}
        accessibilityRole="button"
        accessibilityState={{ disabled: isLoggingOut, busy: isLoggingOut }}
        className="mb-4 flex-row items-center justify-center gap-3 rounded-2xl border border-red-200 bg-red-50 py-4 dark:border-red-400/20 dark:bg-red-400/10"
      >
        {isLoggingOut ? (
          <ActivityIndicator color={isDark ? "#fca5a5" : "#b91c1c"} />
        ) : (
          <>
            <LogOut size={18} color={isDark ? "#fca5a5" : "#b91c1c"} />
            <Text className="text-sm font-bold text-red-700 dark:text-red-300">
              Sign out
            </Text>
          </>
        )}
      </Pressable>
      <TransactionPinModal
        visible={pinModalVisible}
        mode={hasPin ? "change" : "setup"}
        allowDismiss
        blurTarget={blurTarget}
        onDismiss={() => setPinModalVisible(false)}
        onSuccess={() => setPinModalVisible(false)}
      />
    </ScrollView>
    </BlurTargetView>
  );
};

export default Profile;
