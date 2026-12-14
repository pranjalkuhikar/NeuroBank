import {
  ScrollView,
  View,
  Text,
  Image,
  Pressable,
  ActivityIndicator,
} from "react-native";
import {
  User,
  Shield,
  Bell,
  Moon,
  Key,
  LogOut,
  CheckCircle,
  ChevronRight,
} from "lucide-react-native";
import { useThemePreferences, MOBILE_ACCENTS } from "../../context/ThemePreferences";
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
  const { colorScheme, setMode, accent, setAccent, accentColor } = useThemePreferences();
  const dispatch = useDispatch();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();

  const handleLogout = async () => {
    try {
      await logout(undefined).unwrap();
      dispatch(authApi.util.resetApiState());
      dispatch(accountApi.util.resetApiState());
      dispatch(transitionApi.util.resetApiState());
      router.replace("/login");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };
  const { data: user } = useProfileQuery(undefined, {
    skip: false,
    refetchOnMountOrArgChange: true,
    refetchOnReconnect: true,
    refetchOnFocus: true,
  });
  const userStats = [
    {
      label: "Member Since",
      value: user?.user?.createdAt
        ? new Date(user.user.createdAt).toLocaleDateString("en-US", {
            month: "short",
            year: "numeric",
          })
        : "...",
    },
    { label: "Account Level", value: "Platinum Pro" },
    { label: "Safety Score", value: "98/100" },
  ];

  return (
    <ScrollView className="bg-gray-50 dark:bg-[#050714] py-10 px-4">
      <Text className="text-3xl text-center my-3 font-semibold dark:text-white">
        Profile Settings
      </Text>
      {/* Profile */}
      <View className="bg-white flex flex-col items-center gap-4 dark:bg-[#0f1221] rounded-[32px] border border-gray-200 dark:border-white/5 p-8 mb-8 relative overflow-hidden shadow-sm">
        <View className="w-20 h-20 rounded-full bg-blue-500 flex items-center justify-center border-4 border-blue-500/20">
          <Text className="text-white font-black text-5xl">
            {user?.user?.fullName?.firstName.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View className="flex-row items-center justify-center gap-2">
          <Text className="text-2xl font-semibold dark:text-white">
            {user?.user?.fullName?.firstName} {user?.user?.fullName?.lastName}
          </Text>
          <CheckCircle color="#3b82f6" size={20} />
        </View>
        <Text className="text-gray-500 dark:text-gray-400 mb-3 font-semibold">
          Verified Platinum Account
        </Text>
        <View className="flex-row justify-between gap-2 items-center">
          {userStats.map((stat, i) => (
            <View key={i} className="flex flex-col items-center gap-1 w-[33%]">
              <Text className="text-[10px] uppercase font-bold text-gray-400 tracking-widest mb-1">
                {stat.label}
              </Text>
              <Text className="text-sm font-bold text-gray-900 dark:text-white">
                {stat.value}
              </Text>
            </View>
          ))}
        </View>
      </View>
      {/* Personal Information */}
      <View className="bg-white flex flex-col items-start gap-4 dark:bg-[#0f1221] rounded-[32px] border border-gray-200 dark:border-white/5 p-8 mb-8 relative overflow-hidden shadow-sm">
        <View className="flex-row items-center justify-center gap-2">
          <User color="#3b82f6" size={20} />
          <Text className="text-2xl font-semibold dark:text-white">
            Personal Information{" "}
          </Text>
        </View>
        <Text className="text-gray-500 pl-8 dark:text-gray-400 font-semibold">
          Email Address
        </Text>
        <View className=" flex-1 flex-row items-center justify-between pl-8  p-3 hover:focus:to-blue-400 rounded-full bg-gray-100 dark:bg-white/5 w-full">
          <Text className="text-gray-900 dark:text-gray-300 font-semibold">
            {user?.user?.email}
          </Text>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </View>
      </View>
      {/* Security & Privacy */}
      <View className="bg-white flex flex-col items-start gap-4 dark:bg-[#0f1221] rounded-[32px] border border-gray-200 dark:border-white/5 p-8 mb-8 relative overflow-hidden shadow-sm">
        <View className="flex-row items-center justify-center gap-2">
          <Shield color="#3b82f6" size={20} />
          <Text className="text-2xl font-semibold dark:text-white">
            Security & Privacy
          </Text>
        </View>

        <View className=" flex-1 flex-row items-center justify-between pl-8  p-3 hover:focus:to-blue-400 rounded-full bg-gray-100 dark:bg-white/5 w-full">
          <View className="flex-row gap-2 items-center justify-center">
            <View className="w-8 h-8 p-1 flex-row items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600">
              <Key color="#059669" size={20} />
            </View>
            <Text className="text-gray-900 dark:text-gray-300 font-semibold">
              Change Password
            </Text>
          </View>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </View>
      </View>
      {/* App Preference */}
      <View className="bg-white flex flex-col items-start gap-4 dark:bg-[#0f1221] rounded-[32px] border border-gray-200 dark:border-white/5 p-8 mb-8 relative overflow-hidden shadow-sm">
        <View className="flex-row items-center justify-center gap-2">
          <Bell color="#F59E0B" size={20} />
          <Text className="text-2xl font-semibold dark:text-white">
            App Preference
          </Text>
        </View>

        <View className=" flex-1 flex-row items-center justify-between pl-8  p-3 hover:focus:to-blue-400 rounded-full bg-gray-100 dark:bg-white/5 w-full">
          <View className="flex-row gap-2 items-center justify-center">
            <View className="w-8 h-8 p-1 flex-row items-center justify-center rounded-lg bg-gray-50 dark:bg-gray-500/10 text-gray-600">
              <Moon color="#718096" size={20} />
            </View>
            <Text className="text-gray-900 dark:text-gray-300 font-semibold">
              Dark Mode
            </Text>
          </View>
          <Pressable
            onPress={() =>
              setMode(colorScheme === "dark" ? "light" : "dark")
            }
            className={`w-12 h-6 rounded-full relative p-1 cursor-pointer transition-colors ${colorScheme === "dark" ? "bg-indigo-600" : "bg-gray-200"}`}
          >
            <View
              className={`w-4 h-4 bg-white rounded-full transition-all ${colorScheme === "dark" ? "ml-auto" : ""}`}
            ></View>
          </Pressable>
        </View>
      </View>
      <View className="bg-white dark:bg-[#0f1221] rounded-[28px] border border-gray-200 dark:border-white/5 p-6 mb-8">
        <Text className="text-xl font-semibold dark:text-white mb-2">Color theme</Text>
        <Text className="text-sm text-gray-500 dark:text-gray-400 mb-5">Choose your app accent color. Your choice is saved on this device.</Text>
        <View className="flex-row justify-between gap-3">
          {Object.entries(MOBILE_ACCENTS).map(([key, palette]) => (
            <Pressable key={key} onPress={() => setAccent(key)} accessibilityRole="button" accessibilityLabel={palette.label + " accent"} accessibilityState={{ selected: accent === key }}
              className="w-11 h-11 rounded-full items-center justify-center" style={{ backgroundColor: palette.color, borderWidth: accent === key ? 3 : 0, borderColor: colorScheme === "dark" ? "#ffffff" : "#111827" }}>
              {accent === key ? <CheckCircle color="#ffffff" size={19} /> : null}
            </Pressable>
          ))}
        </View>
        <Text className="text-xs text-gray-500 dark:text-gray-400 mt-3">Selected: {MOBILE_ACCENTS[accent].label}</Text>
        <View className="h-1 rounded-full mt-4" style={{ backgroundColor: accentColor }} />
      </View>
      {/* Logout */}
      <Pressable
        onPress={handleLogout}
        disabled={isLoggingOut}
        className="flex-row items-center justify-center p-4 rounded-[2rem] bg-white dark:bg-[#0f1221] border border-gray-200 dark:border-white/5 w-full mb-8 shadow-sm"
      >
        {isLoggingOut ? (
          <ActivityIndicator color="#ef4444" />
        ) : (
          <View className="flex-row gap-3 items-center justify-center">
            <View className="w-8 h-8 rounded-lg bg-red-50 dark:bg-red-500/10 items-center justify-center">
              <LogOut color="#ef4444" size={20} />
            </View>
            <Text className="text-red-600 font-bold text-lg">Logout</Text>
          </View>
        )}
      </Pressable>
      {/* Danger Zone */}
      <View className="bg-white flex flex-col items-start gap-4 dark:bg-[#0f1221] rounded-[32px] border border-gray-200 dark:border-white/5 p-8 mb-10 relative overflow-hidden shadow-sm">
        <View className="flex-row items-center justify-center gap-2">
          <Text className="text-2xl font-semibold text-red-600 uppercase tracking-wider">
            Danger Zone
          </Text>
        </View>

        <View className=" hover:focus:to-blue-400 rounded-full w-full">
          <Text className="text-sm text-red-500/70 mb-6 leading-relaxed">
            Permanently delete your account and all associated data. This action
            cannot be undone.
          </Text>
          <Pressable
            onPress={() => {
              // Delete account logic
            }}
            className="w-full flex-row items-center justify-center gap-2 py-3 rounded-xl bg-red-600 hover:bg-red-500 shadow-lg shadow-red-600/20"
          >
            <LogOut color="#ffffff" size={20} />
            <Text className="text-white font-bold">Delete Account</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
};

export default Profile;
