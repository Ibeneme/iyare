/**
 * Cookie utility — replaces all localStorage auth helpers.
 * Uses secure, SameSite=Strict cookies for auth tokens and user data.
 */

const COOKIE_OPTIONS = {
  path: "/",
  sameSite: "Strict" as const,
  secure: location.protocol === "https:",
};

function serializeOptions(opts: Record<string, string | boolean>): string {
  return Object.entries(opts)
    .map(([k, v]) => (v === true ? k : v === false ? "" : `${k}=${v}`))
    .filter(Boolean)
    .join("; ");
}

export function setCookie(
  name: string,
  value: string,
  maxAgeDays = 7
): void {
  const opts: Record<string, string | boolean> = {
    path: COOKIE_OPTIONS.path,
    SameSite: COOKIE_OPTIONS.sameSite,
    "max-age": String(maxAgeDays * 24 * 60 * 60),
  };
  if (COOKIE_OPTIONS.secure) opts["Secure"] = true;
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; ${serializeOptions(opts)}`;
}

export function getCookie(name: string): string | null {
  const key = encodeURIComponent(name) + "=";
  const cookie = document.cookie
    .split("; ")
    .find((c) => c.startsWith(key));
  return cookie ? decodeURIComponent(cookie.slice(key.length)) : null;
}

export function deleteCookie(name: string): void {
  document.cookie = `${encodeURIComponent(name)}=; path=/; max-age=0`;
}

export function clearAuthCookies(): void {
  [
    "token",
    "user",
    "userType",
    "userId",
    "userEmail",
    "loginTimeReadable",
    "yareadmintoken",
  ].forEach(deleteCookie);
}

/**
 * Stores what the UI needs after sign-in. The access token is short-lived (the API renews it from
 * the HttpOnly refresh cookie); the profile hints last as long as the 1-year session so the app
 * knows to try a silent refresh instead of showing the sign-in page.
 */
export function setAuthCookies(payload: {
  token: string;
  user: any;
  userType: string;
}): void {
  const SESSION_DAYS = 365;
  setCookie("token", payload.token, 1);
  setCookie("user", JSON.stringify(payload.user), SESSION_DAYS);
  setCookie("userType", payload.userType, SESSION_DAYS);
  setCookie("userId", (payload.user as any)?._id || "", SESSION_DAYS);
  setCookie("userEmail", (payload.user as any)?.email || "", SESSION_DAYS);
  setCookie("loginTimeReadable", new Date().toISOString(), SESSION_DAYS);
}
