import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "nativewind";

export const MOBILE_ACCENTS = {
  mint: { label: "Mint", color: "#20b89a" },
  blue: { label: "Ocean", color: "#3b82f6" },
  violet: { label: "Violet", color: "#8b5cf6" },
  rose: { label: "Rose", color: "#f43f5e" },
  amber: { label: "Amber", color: "#d97706" },
};

const ThemePreferencesContext = createContext(null);

export const ThemePreferencesProvider = ({ children }) => {
  const { colorScheme, setColorScheme } = useColorScheme();
  const [accent, setAccentState] = useState("mint");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    const restore = async () => {
      try {
        const [savedMode, savedAccent] = await AsyncStorage.multiGet([
          "neurobank-theme-mode",
          "neurobank-theme-accent",
        ]);
        if (!mounted) return;
        if (savedMode[1] === "light" || savedMode[1] === "dark") {
          setColorScheme(savedMode[1]);
        }
        if (savedAccent[1] && Object.prototype.hasOwnProperty.call(MOBILE_ACCENTS, savedAccent[1])) {
          setAccentState(savedAccent[1]);
        }
      } catch (error) {
        console.warn("Unable to restore theme preferences:", error);
      } finally {
        if (mounted) setReady(true);
      }
    };
    restore();
    return () => { mounted = false; };
  }, [setColorScheme]);

  const setMode = async (mode) => {
    if (mode !== "light" && mode !== "dark") return;
    setColorScheme(mode);
    try { await AsyncStorage.setItem("neurobank-theme-mode", mode); }
    catch (error) { console.warn("Unable to save theme mode:", error); }
  };

  const setAccent = async (key) => {
    if (!Object.prototype.hasOwnProperty.call(MOBILE_ACCENTS, key)) return;
    setAccentState(key);
    try { await AsyncStorage.setItem("neurobank-theme-accent", key); }
    catch (error) { console.warn("Unable to save accent color:", error); }
  };

  const value = useMemo(() => ({
    colorScheme,
    accent,
    accentColor: MOBILE_ACCENTS[accent].color,
    setMode,
    setAccent,
    ready,
  }), [colorScheme, accent, ready]);

  return (
    <ThemePreferencesContext.Provider value={value}>
      {children}
    </ThemePreferencesContext.Provider>
  );
};

export const useThemePreferences = () => {
  const context = useContext(ThemePreferencesContext);
  if (!context) throw new Error("useThemePreferences must be used inside ThemePreferencesProvider");
  return context;
};
