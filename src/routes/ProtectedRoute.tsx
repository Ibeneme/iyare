import { signInPathFor } from "../config/roles";
import { useEffect, useRef, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useDispatch } from "react-redux";
import { verifyAuthToken } from "../store/features/auth/auth.slice";
import { AppDispatch } from "../store/index";
import { getCookie, clearAuthCookies } from "../utils/cookies";
import { isTokenExpired } from "../utils/auth";
import { hasSessionHint, refreshAccessToken } from "../lib/authSession";
import { Loader2 } from "lucide-react";

/**
 * Lets signed-in users through. A live access token is trusted locally (no network wait).
 * When it has expired but the browser was signed in, the session is renewed silently from the
 * HttpOnly refresh cookie (valid up to a year) and then checked with the server.
 */
const ProtectedRoute = () => {
  const token = getCookie("token");
  const storedUserType = getCookie("userType");
  const looksValidLocally = !!token && !isTokenExpired(token);
  const canResume = !looksValidLocally && hasSessionHint();

  const [isValid, setIsValid] = useState(looksValidLocally);
  const [isVerifying, setIsVerifying] = useState(canResume);
  const dispatch = useDispatch<AppDispatch>();
  const hasCheckedRef = useRef(false);

  useEffect(() => {
    if (hasCheckedRef.current || looksValidLocally) return;
    hasCheckedRef.current = true;

    if (!canResume) {
      setIsVerifying(false);
      setIsValid(false);
      return;
    }

    const resume = async () => {
      try {
        const fresh = await refreshAccessToken();
        if (!fresh) {
          clearAuthCookies(); // the session ended (signed out elsewhere, revoked or a year old)
          setIsValid(false);
          return;
        }
        const resultAction = await dispatch(verifyAuthToken());
        if (verifyAuthToken.fulfilled.match(resultAction)) {
          const backendUser = resultAction.payload?.user || resultAction.payload;
          const tokenUserType = backendUser?.userType || resultAction.payload?.userType;
          if (storedUserType && tokenUserType && tokenUserType.toLowerCase() !== storedUserType.toLowerCase()) {
            clearAuthCookies();
            setIsValid(false);
          } else {
            setIsValid(true);
          }
        } else {
          // The refresh worked, so the session is real; a failed check is a server hiccup.
          setIsValid(true);
        }
      } catch {
        // Offline or the server is waking up: keep the session, let the page show its own errors.
        setIsValid(Boolean(getCookie("token")) || hasSessionHint());
      } finally {
        setIsVerifying(false);
      }
    };

    resume();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isVerifying) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-surface text-muted gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-brand" />
        <p className="text-sm font-medium">Restoring your session…</p>
      </div>
    );
  }

  if (!isValid) {
    return <Navigate to={signInPathFor(storedUserType)} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
