import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const ThemeContext = createContext(null);

export const ACCENT_PALETTES = {
  mint: { label: "Mint", color: "#20b89a", soft: "rgba(32,184,154,.14)" },
  blue: { label: "Ocean", color: "#3b82f6", soft: "rgba(59,130,246,.14)" },
  violet: { label: "Violet", color: "#8b5cf6", soft: "rgba(139,92,246,.14)" },
  rose: { label: "Rose", color: "#f43f5e", soft: "rgba(244,63,94,.14)" },
  amber: { label: "Amber", color: "#d97706", soft: "rgba(217,119,6,.14)" },
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    if (typeof window === "undefined") return "dark";
    const stored = localStorage.getItem("theme");
    return stored === "light" || stored === "dark"
      ? stored
      : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });
  const [accent, setAccent] = useState(() => {
    if (typeof window === "undefined") return "mint";
    const stored = localStorage.getItem("neurobank-accent");
    return Object.hasOwn(ACCENT_PALETTES, stored) ? stored : "mint";
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.dataset.accent = accent;
    root.style.setProperty("--accent", ACCENT_PALETTES[accent].color);
    root.style.setProperty("--accent-soft", ACCENT_PALETTES[accent].soft);
    localStorage.setItem("theme", theme);
    localStorage.setItem("neurobank-accent", accent);
  }, [theme, accent]);

  const value = useMemo(() => ({
    theme,
    accent,
    setTheme,
    setAccent,
    toggleTheme: () => setTheme((current) => current === "dark" ? "light" : "dark"),
  }), [theme, accent]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
};
