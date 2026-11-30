import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, Shield, Loader2, KeyRound } from "lucide-react";
import PinInput from "../../components/account/PinInput";
import FeatureHint from "../../components/common/FeatureHint";
import { pinSignIn, apiMessage } from "../../lib/identity";
import { signInUser } from "../../store/features/users/users.slice";
import { AppDispatch } from "../../store/index";
import AuthShell, { AuthNotice } from "./AuthShell";
import { PATHS } from "../../routes/paths";
import { setAuthCookies } from "../../utils/cookies";

const SignInAdmin: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [userType, setUserType] = useState<"admin" | "teacher">("admin");
  // Password is the default; Quick PIN is optional for staff who turned it on in Settings.
  const [method, setMethod] = useState<"password" | "pin">("password");
  const [pin, setPin] = useState("");

  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const type = new URLSearchParams(location.search).get("type");
    setUserType(type === "teacher" ? "teacher" : "admin");
  }, [location.search]);

  useEffect(() => {
    setError(null);
    setPin("");
  }, [method, userType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    if (method === "pin" && !/^\d{4}$/.test(pin)) {
      setError("Enter all 4 digits of your PIN.");
      return;
    }
    setLoading(true);
    try {
      const result =
        method === "pin"
          ? await pinSignIn(userType, email, pin)
          : await dispatch(signInUser({ userType, email: email.trim(), password })).unwrap();
      setSuccess(true);
      setAuthCookies({ token: result.token, user: result.data, userType });
      setTimeout(() => navigate("/app/subjects"), 800);
    } catch (err: any) {
      setError(method === "pin" ? apiMessage(err, "Sign-in failed. Try again.") : err.message || "Invalid credentials. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Staff portal"
      subtitle="Sign in with your staff credentials"
      badge={
        <span className="badge-gray">
          <Shield className="w-3.5 h-3.5" /> Signing in as {userType === "admin" ? "Administrator" : "Teacher"}
        </span>
      }
      footer={
        <p className="text-center text-sm text-muted mt-5">
          Student or parent?{" "}
          <Link to={PATHS.signIn} className="font-semibold text-primary hover:underline">
            Go to the learner sign in
          </Link>
        </p>
      }
    >
      <div role="tablist" aria-label="Account type" className="flex gap-1 p-1 bg-surface rounded-full mb-6">
        {(["admin", "teacher"] as const).map((type) => (
          <button
            key={type}
            type="button"
            role="tab"
            aria-selected={userType === type}
            onClick={() => setUserType(type)}
            className={`flex-1 py-2 px-4 rounded-full font-medium text-sm transition-all ${
              userType === type ? "bg-card text-primary shadow-card" : "text-muted hover:text-primary"
            }`}
          >
            {type === "admin" ? "Admin" : "Teacher"}
          </button>
        ))}
      </div>

      <FeatureHint id="quick-pin-signin-staff" title="New: Quick PIN sign-in" icon={<KeyRound className="w-4 h-4" />} className="mb-5">
        Turn on a 4-digit PIN in Settings → Profile, then sign in here with your email, username or user ID and that PIN. Your password always works too.
      </FeatureHint>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="staff-email" className="form-label">Email, username or user ID</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-subtle" />
            <input id="staff-email" type="text" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" placeholder="you@yare.ng or @username" value={email} onChange={(e) => setEmail(e.target.value)} required className="form-input pl-10" />
          </div>
        </div>

        <div role="radiogroup" aria-label="Sign in with" className="flex gap-1 p-1 bg-surface rounded-full text-sm">
          {([
            ["password", "Password", Lock],
            ["pin", "Quick PIN", KeyRound],
          ] as const).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={method === key}
              onClick={() => setMethod(key)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full font-medium transition-all ${
                method === key ? "bg-card text-primary shadow-card" : "text-muted hover:text-primary"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        {method === "pin" ? (
          <div className="space-y-2">
            <PinInput idPrefix="staff-pin" label="Your 4-digit PIN" value={pin} onChange={setPin} />
            <p className="text-xs text-muted">No PIN yet? Sign in with your password, then turn on Quick PIN in Settings.</p>
          </div>
        ) : (
        <>
        <div>
          <label htmlFor="staff-password" className="form-label">Password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-subtle" />
            <input id="staff-password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required className="form-input pl-10 pr-11" />
            <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-subtle hover:text-primary transition-colors">
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="text-right">
          <button type="button" onClick={() => navigate("/forgot-password", { state: { userType } })} className="text-sm text-muted hover:text-primary font-medium transition-colors">
            Forgot password?
          </button>
        </div>
        </>
        )}

        <button type="submit" disabled={loading || success} className="btn-primary w-full">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing in…</> : success ? "✓ Redirecting…" : "Sign in"}
        </button>

        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <AuthNotice tone="error">{error}</AuthNotice>
            </motion.div>
          )}
        </AnimatePresence>
      </form>
    </AuthShell>
  );
};

export default SignInAdmin;
