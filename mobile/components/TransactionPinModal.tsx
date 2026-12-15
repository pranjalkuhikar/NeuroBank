import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { Eye, EyeOff, KeyRound, ShieldCheck, X } from "lucide-react-native";
import { useThemePreferences } from "../context/ThemePreferences";
import { useSetPinMutation } from "../services/auth.api.js";

const sanitizePin = (value: string) => value.replace(/\D/g, "").slice(0, 4);

export default function TransactionPinModal({
  visible,
  mode = "setup",
  allowDismiss = false,
  onDismiss,
  onSuccess,
}: {
  visible: boolean;
  mode?: "setup" | "change";
  allowDismiss?: boolean;
  onDismiss?: () => void;
  onSuccess?: () => void;
}) {
  const { colorScheme } = useThemePreferences();
  const isDark = colorScheme === "dark";
  const [currentPin, setCurrentPin] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPins, setShowPins] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [setTransactionPin, { isLoading }] = useSetPinMutation();

  const isChange = mode === "change";

  const handleSubmit = async () => {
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
    } catch (err: any) {
      setErrorMsg(
        err?.data?.errors?.[0]?.msg ||
          err?.data?.message ||
          "Could not save your 4-digit PIN. Please try again.",
      );
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (allowDismiss) onDismiss?.();
      }}
    >
      <View className="flex-1 items-center justify-center bg-black/60 px-5">
        <View className="w-full max-w-md rounded-[26px] border border-blue-100 bg-white p-6 dark:border-white/10 dark:bg-[#111d2d]">
          {allowDismiss && (
            <Pressable
              onPress={onDismiss}
              accessibilityLabel="Close PIN setup"
              className="absolute right-4 top-4 rounded-xl p-2"
            >
              <X size={18} color={isDark ? "#94a3b8" : "#64748b"} />
            </Pressable>
          )}

          <View className="mb-4 flex-row items-center gap-3">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 dark:bg-blue-500">
              <KeyRound size={22} color="#ffffff" />
            </View>
            <View className="flex-1">
              <Text className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">
                Transfer security
              </Text>
              <Text className="text-xl font-black text-gray-950 dark:text-white">
                {isChange ? "Change 4-digit PIN" : "Create your 4-digit PIN"}
              </Text>
            </View>
          </View>

          <Text className="mb-5 text-xs leading-5 text-gray-500 dark:text-gray-400">
            {isChange
              ? "Update the personal 4-digit PIN used to authorize money transfers."
              : "Set a personal 4-digit PIN before making any transfer. Other users may also pick the same PIN (like 1234), and it is saved securely for your account."}
          </Text>

          {isChange && (
            <View className="mb-4">
              <Text className="mb-1.5 text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                Current 4-digit PIN
              </Text>
              <TextInput
                value={currentPin}
                onChangeText={(text) => setCurrentPin(sanitizePin(text))}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry={!showPins}
                placeholder="••••"
                placeholderTextColor="#9ca3af"
                className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.5em] text-gray-900 dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
              />
            </View>
          )}

          <View className="mb-4">
            <View className="mb-1.5 flex-row items-center justify-between">
              <Text className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                {isChange ? "New 4-digit PIN" : "4-digit PIN"}
              </Text>
              <Pressable
                onPress={() => setShowPins((visiblePin) => !visiblePin)}
                className="flex-row items-center gap-1"
              >
                {showPins ? (
                  <EyeOff size={14} color={isDark ? "#93c5fd" : "#1d4ed8"} />
                ) : (
                  <Eye size={14} color={isDark ? "#93c5fd" : "#1d4ed8"} />
                )}
                <Text className="text-[11px] font-bold text-blue-700 dark:text-blue-300">
                  {showPins ? "Hide" : "Show"}
                </Text>
              </Pressable>
            </View>
            <TextInput
              value={pin}
              onChangeText={(text) => setPin(sanitizePin(text))}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry={!showPins}
              placeholder="••••"
              placeholderTextColor="#9ca3af"
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.5em] text-gray-900 dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
            />
          </View>

          <View className="mb-4">
            <Text className="mb-1.5 text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
              Confirm 4-digit PIN
            </Text>
            <TextInput
              value={confirmPin}
              onChangeText={(text) => setConfirmPin(sanitizePin(text))}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry={!showPins}
              placeholder="••••"
              placeholderTextColor="#9ca3af"
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.5em] text-gray-900 dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
            />
          </View>

          {errorMsg ? (
            <View className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 dark:border-red-400/20 dark:bg-red-400/10">
              <Text className="text-xs font-bold text-red-700 dark:text-red-300">
                {errorMsg}
              </Text>
            </View>
          ) : null}

          <View className="flex-row gap-2.5 pt-1">
            {allowDismiss && (
              <Pressable
                onPress={onDismiss}
                disabled={isLoading}
                className="flex-1 items-center justify-center rounded-xl border border-gray-200 py-3 dark:border-white/10"
              >
                <Text className="text-xs font-bold text-gray-600 dark:text-gray-300">
                  Later
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={handleSubmit}
              disabled={isLoading || pin.length !== 4 || confirmPin.length !== 4}
              className={`flex-[2] flex-row items-center justify-center gap-2 rounded-xl py-3 ${
                isLoading || pin.length !== 4 || confirmPin.length !== 4
                  ? "bg-blue-400"
                  : "bg-blue-600 dark:bg-blue-500"
              }`}
            >
              {isLoading ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <ShieldCheck size={16} color="#ffffff" />
                  <Text className="text-sm font-extrabold text-white">
                    {isChange ? "Update PIN" : "Save 4-digit PIN"}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
