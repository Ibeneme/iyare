/**
 * Appearance engine: theme mode (Light / Dim / Dark), one accent colour, and per-theme text
 * colours. Everything lives in cookies and is applied by plain DOM calls, so main.tsx can run it
 * before React renders (no flash of the wrong theme).
 *
 *  - Light: white/light surfaces, white sidebar.
 *  - Dim:   the original dark palette with the deep green sidebar.
 *  - Dark:  true black pages, cards and sidebar.
 */
import { getCookie, setCookie } from "../utils/cookies";

export type ThemeMode = "light" | "dim" | "dark";
export const THEME_MODES: ThemeMode[] = ["light", "dim", "dark"];
export interface TextColors {
  text: string | null;
  muted: string | null;
}
export type ThemeTexts = Record<ThemeMode, TextColors>;
export interface ThemeState {
  mode: ThemeMode;
  accent: string | null;
  texts: ThemeTexts;
}

export const COOKIE_MODE = "theme";
export const COOKIE_ACCENT = "theme_accent";
export const COOKIE_TEXT = "theme_text";

/** Built-in text colours and page backgrounds per theme (used for previews and contrast checks). */
export const THEME_DEFAULTS: Record<ThemeMode, { text: string; muted: string; bg: string; card: string }> = {
  light: { text: "#1d2414", muted: "#5f6853", bg: "#eceff0", card: "#ffffff" },
  dim: { text: "#f3f5e8", muted: "#aab39a", bg: "#0d1108", card: "#1a2012" },
  dark: { text: "#ffffff", muted: "#a3a3a3", bg: "#000000", card: "#0a0a0a" },
};
/** Accent used when nothing custom is chosen. */
export const DEFAULT_ACCENT: Record<ThemeMode, string> = { light: "#023009", dim: "#ffd000", dark: "#ffd000" };

export const ACCENT_PRESETS = ["#023009", "#2563eb", "#7c3aed", "#db2777", "#dc2626", "#ea580c", "#ffd000", "#0d9488"];
export const TEXT_PRESETS: Record<ThemeMode, string[]> = {
  light: ["#1d2414", "#000000", "#1f2937", "#14452b", "#1e3a8a", "#3b0764"],
  dim: ["#f3f5e8", "#ffffff", "#fef3c7", "#d1fae5", "#dbeafe", "#fce7f3"],
  dark: ["#ffffff", "#e5e5e5", "#fde68a", "#a7f3d0", "#bfdbfe", "#fbcfe8"],
};
export const MUTED_PRESETS: Record<ThemeMode, string[]> = {
  light: ["#5f6853", "#6b7280", "#475569", "#78716c", "#52525b"],
  dim: ["#aab39a", "#9ca3af", "#94a3b8", "#a8a29e", "#cbd5e1"],
  dark: ["#a3a3a3", "#9ca3af", "#737373", "#d4d4d4", "#94a3b8"],
};

const HEX = /^#[0-9a-f]{6}$/i;
/** Accepts "#abc", "abc", "#aabbcc"; returns "#aabbcc" (lower-case) or null. */
export const normalizeHex = (v: unknown): string | null => {
  if (typeof v !== "string") return null;
  let s = v.trim().toLowerCase();
  if (!s.startsWith("#")) s = "#" + s;
  if (/^#[0-9a-f]{3}$/.test(s)) s = "#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  return HEX.test(s) ? s : null;
};

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
/** WCAG contrast ratio between two #rrggbb colours. */
export const contrastRatio = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** Readable text colour (black or white) for a background colour. */
export const readableOn = (bg: string) => (contrastRatio(bg, "#ffffff") >= contrastRatio(bg, "#111111") ? "#ffffff" : "#111111");

const emptyTexts = (): ThemeTexts => ({
  light: { text: null, muted: null },
  dim: { text: null, muted: null },
  dark: { text: null, muted: null },
});

const systemMode = (): ThemeMode => (typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches ? "dim" : "light");

export const readThemeState = (): ThemeState => {
  const m = getCookie(COOKIE_MODE);
  let mode: ThemeMode = m === "light" || m === "dim" || m === "dark" ? m : systemMode();
  // Before the three-theme update, "dark" meant today's Dim palette. Migrate it once.
  if (m === "dark" && !getCookie("theme_v2")) mode = "dim";
  const texts = emptyTexts();
  try {
    const raw = JSON.parse(getCookie(COOKIE_TEXT) || "{}");
    for (const t of THEME_MODES) {
      texts[t] = { text: normalizeHex(raw?.[t]?.text), muted: normalizeHex(raw?.[t]?.muted) };
    }
  } catch {
    /* corrupted cookie: use defaults */
  }
  return { mode, accent: normalizeHex(getCookie(COOKIE_ACCENT)), texts };
};

export const saveThemeState = (s: ThemeState) => {
  setCookie("theme_v2", "1", 365);
  setCookie(COOKIE_MODE, s.mode, 365);
  if (s.accent) setCookie(COOKIE_ACCENT, s.accent, 365);
  else setCookie(COOKIE_ACCENT, "", 0);
  const any = THEME_MODES.some((t) => s.texts[t].text || s.texts[t].muted);
  if (any) setCookie(COOKIE_TEXT, JSON.stringify(s.texts), 365);
  else setCookie(COOKIE_TEXT, "", 0);
};

/** Applies the state to <html>: theme classes and the custom colour variables. Safe to call any time. */
export const applyThemeState = (s: ThemeState) => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", s.mode !== "light"); // Tailwind's dark: variant covers Dim and Dark
  root.classList.toggle("theme-light", s.mode === "light");
  root.classList.toggle("theme-dim", s.mode === "dim");
  root.classList.toggle("theme-black", s.mode === "dark");
  root.style.colorScheme = s.mode === "light" ? "light" : "dark";
  const set = (k: string, v: string | null) => (v ? root.style.setProperty(k, v) : root.style.removeProperty(k));
  set("--color-primary", s.accent);
  set("--color-primary-contrast", s.accent ? readableOn(s.accent) : null);
  const t = s.texts[s.mode];
  set("--color-text", t.text);
  set("--color-muted", t.muted);
  set("--color-secondary", t.text); // secondary headings follow the main text colour when customised
};
