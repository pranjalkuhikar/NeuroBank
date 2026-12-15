import { useRef, useState } from "react";
import type { ComponentRef } from "react";
import { Tabs, Redirect, usePathname } from "expo-router";
import { BlurTargetView } from "expo-blur";
import {
  ArrowLeftRight,
  CreditCard,
  LayoutDashboard,
  UserRound,
  WalletCards,
} from "lucide-react-native";
import { useProfileQuery } from "../../services/auth.api.js";
import { useThemePreferences } from "../../context/ThemePreferences";
import { View, Text } from "react-native";
import TransactionPinModal from "../../components/TransactionPinModal";

export default function TabLayout() {
  const { colorScheme } = useThemePreferences();
  const isDark = colorScheme === "dark";
  const activeColor = isDark ? "#60a5fa" : "#2563eb";
  const pathname = usePathname();
  const blurTarget = useRef<ComponentRef<typeof View> | null>(null);
  const [pinPromptDismissed, setPinPromptDismissed] = useState(false);
  const {
    data: user,
    isLoading,
    isError,
  } = useProfileQuery(undefined, {
    skip: false,
    refetchOnMountOrArgChange: true,
    refetchOnReconnect: true,
    refetchOnFocus: true,
  });

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#f3f6fc] dark:bg-[#091321]">
        <Text className="font-semibold text-gray-700 dark:text-gray-300">Loading your bank...</Text>
      </View>
    );
  }

  if (isError || !user) return <Redirect href="/login" />;

  const needsPin = Boolean(user?.user) && !user.user.hasPin;
  const isTransferTab = pathname?.includes("/transfer");
  const showPinPrompt = needsPin && !isTransferTab && !pinPromptDismissed;

  return (
    <View className="flex-1">
    <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: isDark ? "#8a8a8a" : "#737373",
        tabBarStyle: {
          height: 66,
          paddingTop: 7,
          paddingBottom: 8,
          backgroundColor: isDark ? "#091321" : "#ffffff",
          borderTopColor: isDark ? "#25344a" : "#e1e8f2",
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600",
          marginTop: 1,
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => <LayoutDashboard size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          tabBarIcon: ({ color }) => <WalletCards size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="transfer"
        options={{
          title: "Transfer",
          tabBarIcon: ({ color }) => <ArrowLeftRight size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: "Activity",
          tabBarIcon: ({ color }) => <CreditCard size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => <UserRound size={20} color={color} />,
        }}
      />
    </Tabs>
    </BlurTargetView>
    <TransactionPinModal
      visible={showPinPrompt}
      mode="setup"
      allowDismiss
      blurTarget={blurTarget}
      onDismiss={() => setPinPromptDismissed(true)}
      onSuccess={() => setPinPromptDismissed(true)}
    />
    </View>
  );
}
