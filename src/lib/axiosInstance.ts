import { beginBusy, isUserDriven } from "./loading";
import axios, { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { BASE_URL } from "./baseUrl";
import { getCookie } from "../utils/cookies";
import { logout } from "../utils/auth";
import { accessTokenStale, hasSessionHint, isAuthEndpoint, refreshAccessToken } from "./authSession";

/**
 * API client. Sends the short-lived access token as a Bearer header and, when it has expired,
 * silently renews it with the HttpOnly refresh cookie (see lib/authSession.ts), then retries.
 * The user is only signed out when the refresh itself is refused.
 *
 * The same handling is also installed on the global `axios` object, because several pages call
 * `axios.get(..., { headers: { Authorization: `Bearer ${getCookie("token")}` } })` directly.
 * For those calls the header is replaced with the current token, so they keep working after the
 * 15-minute access token rolls over.
 */
const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

type RetriableConfig = InternalAxiosRequestConfig & { __retried?: boolean; __endBusy?: () => void };

const readAuthHeader = (config: InternalAxiosRequestConfig): string | undefined => {
  const h: any = config.headers;
  return (typeof h?.get === "function" ? h.get("Authorization") : h?.Authorization) || undefined;
};

/**
 * A header the caller set on purpose that is NOT a normal sign-in token — the one-time
 * password-reset token. Those are sent untouched and never refreshed or replayed.
 */
const isSpecialToken = (header?: string): boolean => {
  if (!header?.startsWith("Bearer ")) return false;
  try {
    const part = header.slice(7).split(".")[1];
    const claims = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    return claims?.typ === "pwreset" || claims?.aud === "yare-password-reset";
  } catch {
    return false;
  }
};

/** Only our own API gets the token (never Paystack, geolocation or any other host). */
const isOurApi = (config: InternalAxiosRequestConfig): boolean => {
  const url = config.url || "";
  if (!/^https?:\/\//i.test(url)) return !config.baseURL || config.baseURL.startsWith(BASE_URL);
  return url.startsWith(BASE_URL);
};

const setBearer = (config: InternalAxiosRequestConfig, token: string) => {
  config.headers = (config.headers ?? {}) as any;
  const h: any = config.headers;
  if (typeof h.set === "function") h.set("Authorization", `Bearer ${token}`);
  else h.Authorization = `Bearer ${token}`;
};

function installAuthHandling(client: AxiosInstance, opts: { trackBusy: boolean }) {
  client.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      const url = config.url || "";
      if (isOurApi(config) && !isSpecialToken(readAuthHeader(config)) && !isAuthEndpoint(url)) {
        // Renew a stale token before sending, instead of waiting for a 401 round trip.
        if (hasSessionHint() && accessTokenStale()) {
          try {
            await refreshAccessToken();
          } catch {
            /* offline: send anyway; the response handler deals with it */
          }
        }
        const token = getCookie("token");
        if (token) setBearer(config, token);
      }
      if (opts.trackBusy && isUserDriven(config.method)) (config as RetriableConfig).__endBusy = beginBusy();
      return config;
    },
    (error: AxiosError) => Promise.reject(error),
  );

  client.interceptors.response.use(
    (response: AxiosResponse) => {
      (response.config as RetriableConfig)?.__endBusy?.();
      return response;
    },
    async (error: AxiosError) => {
      const config = error.config as RetriableConfig | undefined;
      config?.__endBusy?.();
      config && (config.__endBusy = undefined);
      const status = error.response?.status;
      const url = config?.url || "";
      const body = error.response?.data as { maintenance?: boolean; readOnly?: boolean; message?: string } | undefined;

      // Expired access token: refresh once, then replay the original request.
      const refreshable =
        status === 401 && config && isOurApi(config) && !isAuthEndpoint(url) && !isSpecialToken(readAuthHeader(config));
      if (refreshable && config) {
        if (config.__retried || !hasSessionHint()) {
          if (hasSessionHint() || getCookie("token")) logout();
          return Promise.reject(error);
        }
        config.__retried = true;
        let token: string | null = null;
        const rejected = readAuthHeader(config)?.replace(/^Bearer /, "") || null;
        try {
          token = await refreshAccessToken(rejected);
        } catch {
          return Promise.reject(error); // network trouble: don't sign the user out
        }
        if (token) {
          setBearer(config, token);
          return client(config);
        }
        logout(); // the session really ended (revoked, a year old, or signed out elsewhere)
        return Promise.reject(error);
      }

      // Server is in a blocking maintenance window: tell the page (the banner component shows it).
      if (status === 503 && body?.maintenance) {
        window.dispatchEvent(new CustomEvent("yare:maintenance", { detail: body }));
      }
      // View-only student: the server's wording is already neutral, surface it as-is.
      if (status === 403 && body?.readOnly) {
        window.dispatchEvent(new CustomEvent("yare:read-only", { detail: body }));
      }
      return Promise.reject(error);
    },
  );
}

installAuthHandling(axiosInstance, { trackBusy: true });
installAuthHandling(axios, { trackBusy: false });

export default axiosInstance;
