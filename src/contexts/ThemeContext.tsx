import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { applyThemeState, readThemeState, saveThemeState, THEME_MODES, type TextColors, type ThemeMode, type ThemeState } from "../lib/theme";

interface ThemeContextValue {
  /** "light", "dim" or "dark". */
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (m: ThemeMode) => void;
  /** Quick switch used by the sidebar/navbar buttons: Light <-> your last dark theme. */
  toggleTheme: () => void;
  accent: string | null;
  setAccent: (hex: string | null) => void;
  texts: ThemeState["texts"];
  setTextColors: (mode: ThemeMode, patch: Partial<TextColors>) => void;
  /** Clears the custom text colours of every theme. */
  resetTextColors: () => void;
}

const noop = () => {};
const ThemeContext = createContext<ThemeContextValue>({
  theme: "light", isDark: false, setTheme: noop, toggleTheme: noop, accent: null, setAccent: noop,
  texts: { light: { text: null, muted: null }, dim: { text: null, muted: null }, dark: { text: null, muted: null } },
  setTextColors: noop, resetTextColors: noop,
});

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ThemeState>(readThemeState);
  const [lastDark, setLastDark] = useState<ThemeMode>(state.mode === "dark" ? "dark" : "dim");

  useEffect(() => {
    applyThemeState(state);
    saveThemeState(state);
  }, [state]);

  const setTheme = useCallback((mode: ThemeMode) => {
    if (!THEME_MODES.includes(mode)) return;
    if (mode !== "light") setLastDark(mode);
    setState((s) => ({ ...s, mode }));
  }, []);
  const toggleTheme = useCallback(() => setTheme(state.mode === "light" ? lastDark : "light"), [state.mode, lastDark, setTheme]);
  const setAccent = useCallback((accent: string | null) => setState((s) => ({ ...s, accent })), []);
  const setTextColors = useCallback(
    (mode: ThemeMode, patch: Partial<TextColors>) => setState((s) => ({ ...s, texts: { ...s.texts, [mode]: { ...s.texts[mode], ...patch } } })),
    [],
  );
  const resetTextColors = useCallback(
    () => setState((s) => ({ ...s, texts: { light: { text: null, muted: null }, dim: { text: null, muted: null }, dark: { text: null, muted: null } } })),
    [],
  );

  const value = useMemo(
    () => ({ theme: state.mode, isDark: state.mode !== "light", setTheme, toggleTheme, accent: state.accent, setAccent, texts: state.texts, setTextColors, resetTextColors }),
    [state, setTheme, toggleTheme, setAccent, setTextColors, resetTextColors],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
