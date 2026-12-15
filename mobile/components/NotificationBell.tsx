import { useEffect, useMemo, useState } from "react";
import type { ComponentRef, RefObject } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { BlurView } from "expo-blur";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CheckCheck,
} from "lucide-react-native";
import { router } from "expo-router";

type NotificationBellProps = {
  transactions: any[];
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
  accountId?: string;
  userId?: string;
  currency?: string;
  isDark: boolean;
};

const NotificationBell = ({
  transactions,
  blurTarget,
  accountId,
  userId,
  currency,
  isDark,
}: NotificationBellProps) => {
  const { height: windowHeight } = useWindowDimensions();
  const storageKey = `neurobank-read-notifications:${userId || accountId || "user"}`;
  const [readState, setReadState] = useState<{
    key: string;
    ids: Set<string>;
  }>({ key: "", ids: new Set() });
  const [isOpen, setIsOpen] = useState(false);

  const items = useMemo(
    () =>
      transactions.slice(0, 12).map((transaction, index) => {
        const incoming =
          String(transaction.toAccount?._id || transaction.toAccount) ===
          String(accountId);
        const validCurrency = /^[A-Z]{3}$/.test(currency || "")
          ? currency
          : "INR";

        return {
          id: String(transaction._id || `${transaction.createdAt}-${index}`),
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
  const isLoaded = readState.key === storageKey;
  const unreadCount = isLoaded
    ? items.filter((item) => !readState.ids.has(item.id)).length
    : 0;

  useEffect(() => {
    let active = true;
    const loadReadState = async () => {
      try {
        const saved = await AsyncStorage.getItem(storageKey);
        const parsed: unknown = saved ? JSON.parse(saved) : [];
        const ids = Array.isArray(parsed) ? parsed.map(String) : [];
        if (active) setReadState({ key: storageKey, ids: new Set(ids) });
      } catch (error) {
        console.error("Unable to load notification read state:", error);
        if (active) setReadState({ key: storageKey, ids: new Set() });
      }
    };
    loadReadState();
    return () => {
      active = false;
    };
  }, [storageKey]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(
      storageKey,
      JSON.stringify(Array.from(readState.ids).slice(-100)),
    ).catch((error) =>
      console.error("Unable to save notification read state:", error),
    );
  }, [isLoaded, readState.ids, storageKey]);

  const markRead = (id: string) => {
    setReadState((current) => ({
      key: storageKey,
      ids: new Set([...(current.key === storageKey ? current.ids : []), id]),
    }));
  };

  const markAllRead = () => {
    setReadState((current) => ({
      key: storageKey,
      ids: new Set([
        ...(current.key === storageKey ? current.ids : []),
        ...items.map((item) => item.id),
      ]),
    }));
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"
        }
        accessibilityState={{ expanded: isOpen }}
        onPress={() => setIsOpen(true)}
        style={{ overflow: "visible" }}
        className="relative h-11 w-11 items-center justify-center rounded-full border border-[#e1e8f2] bg-white dark:border-[#25344a] dark:bg-[#111d2d]"
      >
        <Bell size={19} color={isDark ? "#e5e7eb" : "#334155"} />
        {unreadCount > 0 && (
          <View
            style={{
              position: "absolute",
              top: -4,
              right: -4,
              zIndex: 10,
              minWidth: 18,
              height: 18,
              borderRadius: 9,
              paddingHorizontal: 4,
              backgroundColor: "#dc2626",
              borderWidth: 2,
              borderColor: isDark ? "#111d2d" : "#ffffff",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: "800",
                color: "#ffffff",
                lineHeight: 12,
                includeFontPadding: false,
                textAlign: "center",
              }}
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </Text>
          </View>
        )}
      </Pressable>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <View
          pointerEvents="box-none"
          className="flex-1 items-center justify-center px-4 py-8"
        >
          <BlurView
            blurTarget={blurTarget}
            blurMethod="dimezisBlurView"
            intensity={70}
            tint={isDark ? "dark" : "light"}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close notifications"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isDark
                  ? "rgba(0, 0, 0, 0.12)"
                  : "rgba(15, 23, 42, 0.08)",
              },
            ]}
            onPress={() => setIsOpen(false)}
          />
          <View
            style={{ maxHeight: windowHeight * 0.7, zIndex: 1 }}
            className="w-full overflow-hidden rounded-[26px] border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#111d2d]"
          >
            <View className="flex-row items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-white/10">
              <View>
                <Text className="text-base font-bold text-gray-900 dark:text-white">
                  Notifications
                </Text>
                <Text className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  {unreadCount ? `${unreadCount} unread` : "You're all caught up"}
                </Text>
              </View>
              {unreadCount > 0 && (
                <Pressable
                  accessibilityRole="button"
                  onPress={markAllRead}
                  className="flex-row items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 dark:bg-blue-400/10"
                >
                  <CheckCheck size={14} color={isDark ? "#93c5fd" : "#1d4ed8"} />
                  <Text className="text-[11px] font-bold text-blue-700 dark:text-blue-300">
                    Mark all read
                  </Text>
                </Pressable>
              )}
            </View>

            {items.length ? (
              <ScrollView style={{ maxHeight: windowHeight * 0.54 }}>
                {items.map((item) => {
                  const unread = isLoaded && !readState.ids.has(item.id);
                  const DirectionIcon = item.incoming ? ArrowDownLeft : ArrowUpRight;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      onPress={() => {
                        markRead(item.id);
                        setIsOpen(false);
                        router.push("/(tabs)/history");
                      }}
                      className={`flex-row items-start gap-3 border-b border-gray-100 px-5 py-4 dark:border-white/5 ${
                        unread
                          ? "bg-blue-50/80 dark:bg-blue-400/[0.06]"
                          : "bg-white dark:bg-[#111d2d]"
                      }`}
                    >
                      <View className="mt-0.5 h-9 w-9 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-400/15">
                        <DirectionIcon
                          size={17}
                          color={isDark ? "#93c5fd" : "#1d4ed8"}
                        />
                      </View>
                      <View className="min-w-0 flex-1">
                        <View className="flex-row items-center gap-2">
                          <Text className="text-xs font-bold text-gray-900 dark:text-white">
                            {item.title}
                          </Text>
                          {unread && (
                            <View className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                          )}
                        </View>
                        <Text className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                          {item.amount}
                        </Text>
                        <Text className="mt-1 text-[10px] text-gray-400">
                          {new Date(item.date).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </Text>
                      </View>
                      <ArrowRight
                        size={14}
                        color={isDark ? "#9ca3af" : "#94a3b8"}
                      />
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : (
              <Text className="px-5 py-10 text-center text-xs text-gray-500 dark:text-gray-400">
                New account activity will appear here.
              </Text>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
};

export default NotificationBell;
