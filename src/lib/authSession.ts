import axios from "axios";
import { BASE_URL } from "./baseUrl";
import { getCookie, setCookie } from "../utils/cookies";

/**
 * Client side of the session:
 * - the short-lived access token lives in the `token` cookie and is sent as a Bearer header;
 * - the long-lived refresh token is an HttpOnly cookie set by the API (scripts can't read it);
 * - when the access token expires, refreshAccessToken() swaps the refresh cookie for a new pair.
 *
 * Only one refresh runs at a time per tab, and tabs share results through localStorage, so a
 * burst of requests (or several open tabs) never triggers the server's token-reuse protection.
 */

const REFRESH_URL = "/api/auth/refresh";
const LOGOUT_URL = "/api/auth/logout";
const BROADCAST_KEY = "yare:session";

/** True when the browser looks signed in (the API still decides via the refresh cookie). */
export const hasSessionHint = () => Boolean(getCookie("userType"));

/** Reads a JWT's `exp` (seconds) without verifying it. */
const expOf = (token: string | null): number | null => {
  if (!token) return null;
  try {
    const part = token.split(".")[1];
    const json = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof json.exp === "number" ? json.exp : null;
  } catch {
    return null;
  }
};

/** True when the access token is missing or expires within `skewSeconds`. */
export const accessTokenStale = (skewSeconds = 30): boolean => {
  const exp = expOf(getCookie("token"));
  return !exp || exp * 1000 - Date.now() <= skewSeconds * 1000;
};

const storeAccessToken = (token: string) => setCookie("token", token, 1);

let inFlight: Promise<string | null> | null = null;

/**
 * Gets a new access token using the refresh cookie. Resolves to the token, or null when the
 * session is over (the caller should then sign the user out).
 *
 * `rejected` is the token the server just turned down: if the cookie already holds a different,
 * fresh token (another request or tab refreshed a moment ago) that one is reused instead of
 * rotating again. A token the server rejected is never handed back, even if it looks unexpired.
 */
export const refreshAccessToken = (rejected?: string | null): Promise<string | null> => {
  const current = getCookie("token");
  if (rejected && current && current !== rejected && !accessTokenStale(60)) return Promise.resolve(current);
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      const { data } = await axios.post(
        `${BASE_URL}${REFRESH_URL}`,
        {},
        { withCredentials: true, timeout: 15000, headers: { "X-Requested-With": "XMLHttpRequest" } },
      );
      const token: string | undefined = data?.token;
      if (!token) return null;
      storeAccessToken(token);
      try {
        localStorage.setItem(BROADCAST_KEY, String(Date.now()));
      } catch {
        /* storage may be unavailable (private mode) */
      }
      return token;
    } catch (err: any) {
      // 401 = the session really ended. Network errors: keep the session and let the caller retry later.
      if (err?.response?.status === 401) return null;
      throw err;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
};

/** A usable access token, refreshing first if needed (for sockets and other non-axios callers). */
export const getFreshAccessToken = async (): Promise<string | null> => {
  if (!accessTokenStale()) return getCookie("token");
  if (!hasSessionHint()) return null;
  try {
    return await refreshAccessToken();
  } catch {
    return getCookie("token");
  }
};

/** Tells the API to revoke this device's refresh token. Never throws; waits at most ~1.5 s. */
export const revokeServerSession = async (): Promise<void> => {
  try {
    await Promise.race([
      fetch(`${BASE_URL}${LOGOUT_URL}`, {
        method: "POST",
        credentials: "include",
        keepalive: true,
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: "{}",
      }),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
  } catch {
    /* signing out locally still works if the network is down */
  }
};

/** Endpoints that must never trigger an automatic refresh (they are the auth flow itself). */
export const isAuthEndpoint = (url = "") =>
  /\/api\/auth\/|\/auth\/signin|\/api\/admin\/login|forgot-password|verify-forgot-password|reset-password|resend-otp|register-parent|register-students/.test(url);
