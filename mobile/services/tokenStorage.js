import AsyncStorage from "@react-native-async-storage/async-storage";

const TOKEN_KEY = "neurobank_auth_token";
let memoryToken = null;

export const getAuthToken = async () => {
  if (memoryToken) return memoryToken;
  try {
    const stored = await AsyncStorage.getItem(TOKEN_KEY);
    memoryToken = stored || null;
    return memoryToken;
  } catch {
    return memoryToken;
  }
};

export const setAuthToken = async (token) => {
  memoryToken = token || null;
  try {
    if (token) {
      await AsyncStorage.setItem(TOKEN_KEY, String(token));
    } else {
      await AsyncStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in non-persistent environments
  }
};

export const clearAuthToken = async () => {
  memoryToken = null;
  try {
    await AsyncStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors in non-persistent environments
  }
};
