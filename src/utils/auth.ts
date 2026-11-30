import { getCookie, clearAuthCookies } from "./cookies";
import { signInPathFor } from "../config/roles";
import { revokeServerSession } from "../lib/authSession";

/**
 * Reads a JWT's `exp` claim locally — no network call — and reports whether
 * it's already passed. Lets a route guard trust the token it already has
 * instead of hitting the server and blocking the page on every navigation.
 */
export const isTokenExpired = (token: string): boolean => {
  try {
    const payload = token.split(".")[1];
    if (!payload) return true;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(decodeURIComponent(escape(atob(base64))));
    if (!decoded?.exp) return true;
    return Date.now() >= decoded.exp * 1000;
  } catch {
    return true;
  }
};

/**
 * True when the browser holds a session: either a live access token, or the sign-in hint cookies
 * (the access token is renewed from the HttpOnly refresh cookie on the next API call).
 */
export const isAuthenticated = (): boolean => {
  try {
    const userString = getCookie("user");
    if (!userString || !JSON.parse(userString)) return false;
    const tokenString = getCookie("token");
    if (tokenString && !isTokenExpired(tokenString)) return true;
    return Boolean(getCookie("userType"));
  } catch {
    return false;
  }
};

let signingOut = false;

/**
 * Sign the user out and send them to the sign-in screen for their account type
 * (admins -> /admin-sign-in, everyone else -> /sign-in?type=<role>).
 * The server is asked to revoke this device's refresh token first (best effort, never blocks
 * for more than ~1.5 s). A full page load is used on purpose so no signed-in data stays in memory.
 */
export const logout = async (): Promise<void> => {
  if (signingOut) return;
  signingOut = true;
  const role = getCookie("userType");
  clearAuthCookies();
  await revokeServerSession();
  window.location.replace(signInPathFor(role));
};
