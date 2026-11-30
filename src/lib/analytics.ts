import axiosInstance from "./axiosInstance";
import { hasSessionHint } from "./authSession";

/**
 * Lightweight usage analytics for signed-in users: page views and feature use. Events are
 * counted in memory, merged, and sent as one small batch a few seconds later (or when the tab
 * is hidden). Tracking is best-effort: it never throws, never blocks, and is silent on failure.
 * The server decides who is counted (it ignores accounts on ANALYTICS_EXCLUDED_EMAILS).
 */

export type FeatureId =
  | "live_class_join" | "code_sandbox" | "ranks_badges" | "timetable" | "quick_pin_login" | "support_bot"
  | "resource_download" | "assignments" | "grades" | "awards" | "payments" | "teen_mode" | "avatar_customizer" | "notifications";

type Ev = { t: "page" | "feature"; k: string; n: number };

const FLUSH_MS = 6000;
const MAX_QUEUE = 40;
const queue = new Map<string, Ev>();
let timer: ReturnType<typeof setTimeout> | null = null;
let wired = false;

const flush = () => {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (!queue.size || !hasSessionHint()) {
    queue.clear();
    return;
  }
  const events = [...queue.values()].slice(0, 50);
  queue.clear();
  axiosInstance.post("/api/analytics/track", { events }, { timeout: 8000 }).catch(() => {
    /* analytics must never bother anyone */
  });
};

const wire = () => {
  if (wired || typeof document === "undefined") return;
  wired = true;
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
  window.addEventListener("pagehide", flush);
};

const add = (t: Ev["t"], k: string) => {
  if (!hasSessionHint() || !k) return;
  wire();
  const key = `${t}:${k}`;
  const cur = queue.get(key);
  if (cur) cur.n += 1;
  else queue.set(key, { t, k, n: 1 });
  if (queue.size >= MAX_QUEUE) return flush();
  if (!timer) timer = setTimeout(flush, FLUSH_MS);
};

/** A page was opened (the server normalises ids out of the path). */
export const trackPage = (path: string) => add("page", path);

/** A feature was used. */
export const trackFeature = (id: FeatureId) => add("feature", id);

/** Pages that also count as a feature being used. */
const PATH_FEATURES: [RegExp, FeatureId][] = [
  [/^\/app\/timetable/, "timetable"],
  [/^\/app\/ranks/, "ranks_badges"],
  [/^\/app\/assignments/, "assignments"],
  [/^\/app\/grades/, "grades"],
  [/^\/app\/awards/, "awards"],
  [/^\/app\/(fees|transactions|bank-transfer|subscriptions|payment-status)/, "payments"],
  [/^\/app\/notifications/, "notifications"],
];

export const featureForPath = (path: string): FeatureId | null => PATH_FEATURES.find(([re]) => re.test(path))?.[1] ?? null;
