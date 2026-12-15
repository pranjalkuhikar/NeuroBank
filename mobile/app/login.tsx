import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import React, { useState } from "react";
import { Link, router } from "expo-router";

import { Mail, Lock, ArrowRight, Eye, EyeOff } from "lucide-react-native";
import BrandLogo from "../components/BrandLogo";
import { useLoginMutation } from "../services/auth.api.js";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [login, { isLoading, error }] = useLoginMutation();
  const errData = (error as any)?.data;
  const validationErrors = errData?.errors
    ?.map((e: any) => e.msg || e.message)
    .filter(Boolean)
    .join("\n");
  const errorMessage =
    validationErrors ||
    errData?.message ||
    (error as any)?.error ||
    (error && "Login failed. Please try again.");

  const handleLogin = async () => {
    if (email && password && !isLoading) {
      try {
        await login({
          email,
          password,
        }).unwrap();
        router.replace("/dashboard");
      } catch (err) {
        console.log(err);
      }
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f3f6fc] dark:bg-[#091321]">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            flexGrow: 1,
            padding: 20,
            justifyContent: "center",
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Logo Section */}
          <View className="items-center justify-center mt-8 mb-9">
            <BrandLogo />
          </View>

          {/* Form Card */}
          <View className="bg-white dark:bg-[#111d2d] rounded-[28px] p-6 shadow-sm border border-gray-200 dark:border-[#25344a]">
            <Text className="text-3xl font-semibold tracking-tight text-black dark:text-white mb-2">
              Welcome back
            </Text>
            <Text className="text-gray-500 dark:text-gray-400 mb-8 leading-6">
              Sign in to continue to your secure banking dashboard.
            </Text>

            {/* Email Field */}
            <View className="mb-5">
              <Text className="text-sm font-medium text-slate-700 dark:text-gray-300 mb-2">
                Email Address
              </Text>
              <View className="flex-row items-center border border-gray-200 dark:border-[#2a3d58] rounded-xl px-3 h-12 bg-[#fafafa] dark:bg-[#0b1728] focus:border-blue-600 dark:focus:border-blue-400">
                <Mail color="#9ca3af" size={20} />
                <TextInput
                  className="flex-1 ml-2 text-base text-slate-900 dark:text-white"
                  placeholder="you@example.com"
                  placeholderTextColor="#9ca3af"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            </View>

            {/* Password Field */}
            <View className="mb-8">
              <Text className="text-sm font-medium text-slate-700 dark:text-gray-300 mb-2">
                Password
              </Text>
              <View className="flex-row items-center border border-gray-200 dark:border-[#2a3d58] rounded-xl px-3 h-12 bg-[#fafafa] dark:bg-[#0b1728] focus:border-blue-600 dark:focus:border-blue-400">
                <Lock color="#9ca3af" size={20} />
                <TextInput
                  className="flex-1 ml-2 text-base text-slate-900 dark:text-white"
                  placeholder="Create a strong password"
                  placeholderTextColor="#9ca3af"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <Pressable
                  onPress={() => setShowPassword((visible) => !visible)}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                  accessibilityState={{ selected: showPassword }}
                  className="ml-2 p-1"
                >
                  {showPassword ? (
                    <EyeOff color="#9ca3af" size={20} />
                  ) : (
                    <Eye color="#9ca3af" size={20} />
                  )}
                </Pressable>
              </View>
            </View>

            {/* Error Message */}
            {errorMessage ? (
              <Text className="text-red-500 mb-4 text-center font-medium">
                {errorMessage}
              </Text>
            ) : null}

            {/* Submit Button */}
            <Pressable
              disabled={isLoading}
              className="bg-blue-600 dark:bg-blue-500 h-14 rounded-xl flex-row items-center justify-center mb-8"
              onPress={handleLogin}
            >
              <Text className="text-white font-semibold text-lg mr-2">
                {isLoading ? "Loading..." : "Login"}
              </Text>
              {!isLoading && <ArrowRight color="#ffffff" size={20} />}
            </Pressable>

            {/* Login Link */}
            <View className="flex-row items-center justify-center">
              <Text className="text-gray-500 dark:text-gray-400 text-base">
                Don&apos;t have an account?{" "}
              </Text>
              <Link href="./register" asChild>
                <Pressable>
                  <Text className="text-black dark:text-white font-semibold text-base underline">
                    Register
                  </Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default Login;
