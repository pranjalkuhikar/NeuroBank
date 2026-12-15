import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "nativewind";

type ColorMode = "light" | "dark";
type ThemePreferencesValue = {
  colorScheme: "light" | "dark" | undefined;
  setMode: (mode: ColorMode) => Promise<void>;
  ready: boolean;
};

const ThemePreferencesContext = createContext<ThemePreferencesValue | null>(null);

export const ThemePreferencesProvider = ({ children }: { children: ReactNode }) => {
  const { colorScheme, setColorScheme } = useColorScheme();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    const restore = async () => {
      try {
        const savedMode = await AsyncStorage.getItem("neurobank-theme-mode");
        if (!mounted) return;
        if (savedMode === "light" || savedMode === "dark") {
          setColorScheme(savedMode);
        } else {
          setColorScheme("light");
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

  const setMode = useCallback(async (mode: ColorMode) => {
    if (mode !== "light" && mode !== "dark") return;
    setColorScheme(mode);
    try { await AsyncStorage.setItem("neurobank-theme-mode", mode); }
    catch (error) { console.warn("Unable to save theme mode:", error); }
  }, [setColorScheme]);

  const value = useMemo(() => ({
    colorScheme,
    setMode,
    ready,
  }), [colorScheme, setMode, ready]);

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
