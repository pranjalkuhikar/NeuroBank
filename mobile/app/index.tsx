// app/index.tsx
import { View, Text } from "react-native";
import React, { useEffect } from "react";
import { router } from "expo-router";
import BrandLogo from "../components/BrandLogo";

export default function SplashScreen() {
  useEffect(() => {
    // Wait for 2.5 seconds, then navigate to the Login screen
    const timer = setTimeout(() => {
      router.replace("/login");
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View className="flex-1 bg-white dark:bg-black items-center justify-center">
      <BrandLogo />
      <Text className="text-sm text-gray-500 dark:text-gray-400 mt-4 tracking-wide">
        Banking, made clear
      </Text>
    </View>
  );
}
