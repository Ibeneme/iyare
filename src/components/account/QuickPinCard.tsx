import "./account.css";
import React, { useEffect, useState } from "react";
import { KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { useToast } from "../../contexts/ToastContext";
import PinInput from "./PinInput";
import { apiMessage, fetchIdentity, idLabel, savePin, turnOffPin, type Identity } from "../../lib/identity";

/**
 * Quick PIN (every account type): set a 4-digit PIN and confirm it, change it any time (with the
 * current PIN or the account password), or turn it off. The password always still works.
 */

/** Same rules as the server, so mistakes show before saving. */
export const localPinProblem = (pin: string): string | null => {
  if (!/^\d{4}$/.test(pin)) return "Enter all 4 digits";
  if (/^(\d)\1{3}$/.test(pin)) return "Pick a PIN that isn't the same digit four times";
  const d = pin.split("").map(Number);
  const steps = d.slice(1).map((x, i) => x - d[i]);
  if (steps.every((s) => s === 1) || steps.every((s) => s === -1)) return "Pick a PIN that isn't a straight run like 1234";
  if (pin[0] === pin[2] && pin[1] === pin[3]) return "Pick a PIN that isn't a repeated pair like 1212";
  return null;
};

type Mode = "view" | "set" | "off";

interface Props {
  identity?: Identity | null;
  className?: string;
}

const QuickPinCard: React.FC<Props> = ({ identity: given, className = "" }) => {
  const { addToast } = useToast();
  const [identity, setIdentity] = useState<Identity | null>(given ?? null);
  const [mode, setMode] = useState<Mode>("view");
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [proofBy, setProofBy] = useState<"pin" | "password">("pin");
  const [currentPin, setCurrentPin] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (given) setIdentity(given);
  }, [given]);

  useEffect(() => {
    if (given !== undefined) return;
    fetchIdentity().then(setIdentity).catch(() => setError("Couldn't load your Quick PIN settings."));
  }, [given]);

  const enabled = Boolean(identity?.quickPinEnabled);

  const reset = () => {
    setPin("");
    setConfirm("");
    setCurrentPin("");
    setCurrentPassword("");
    setError("");
  };

  const proof = () => (proofBy === "pin" ? { currentPin } : { currentPassword });

  const submitSet = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = localPinProblem(pin);
    if (problem) return setError(problem);
    if (pin !== confirm) return setError("The two PINs don't match. Enter the same 4 digits twice.");
    if (enabled && proofBy === "pin" && !/^\d{4}$/.test(currentPin)) return setError("Enter your current PIN, or use your password instead.");
    if (enabled && proofBy === "password" && !currentPassword) return setError("Enter your password, or use your current PIN instead.");
    setBusy(true);
    setError("");
    try {
      const r = await savePin({ pin, confirmPin: confirm, ...(enabled ? proof() : {}) });
      setIdentity((id) => (id ? { ...id, quickPinEnabled: true, pinSetAt: r?.data?.pinSetAt || new Date().toISOString() } : id));
      addToast("success", enabled ? "Quick PIN changed" : "Quick PIN is on. Try it next time you sign in.");
      reset();
      setMode("view");
    } catch (err) {
      setError(apiMessage(err, "Couldn't save your PIN."));
    } finally {
      setBusy(false);
    }
  };

  const submitOff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (proofBy === "pin" && !/^\d{4}$/.test(currentPin)) return setError("Enter your current PIN, or use your password instead.");
    if (proofBy === "password" && !currentPassword) return setError("Enter your password, or use your current PIN instead.");
    setBusy(true);
    setError("");
    try {
      await turnOffPin(proof());
      setIdentity((id) => (id ? { ...id, quickPinEnabled: false, pinSetAt: null } : id));
      addToast("success", "Quick PIN turned off. Sign in with your password.");
      reset();
      setMode("view");
    } catch (err) {
      setError(apiMessage(err, "Couldn't turn off your PIN."));
    } finally {
      setBusy(false);
    }
  };

  const ProofFields = (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Confirm it's you with" className="flex gap-1 p-1 bg-[var(--color-surface)] rounded-full w-fit text-sm">
        {(["pin", "password"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={proofBy === k}
            onClick={() => setProofBy(k)}
            className={`px-4 py-1.5 rounded-full font-medium transition ${proofBy === k ? "bg-[var(--color-card)] text-[var(--color-text)] shadow-sm" : "text-[var(--color-muted)]"}`}
          >
            {k === "pin" ? "Current PIN" : "Password"}
          </button>
        ))}
      </div>
      {proofBy === "pin" ? (
        <PinInput idPrefix="current-pin" label="Current PIN" value={currentPin} onChange={setCurrentPin} />
      ) : (
        <label className="block max-w-sm">
          <span className="form-label">Your password</span>
          <input type="password" autoComplete="current-password" className="form-input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
        </label>
      )}
    </div>
  );

  return (
    <section className={`identity-card ${className}`} aria-labelledby="quick-pin-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="identity-card__icon" aria-hidden="true">
            <KeyRound className="w-5 h-5" />
          </span>
          <div>
            <h3 id="quick-pin-title" className="identity-card__title">
              Quick PIN sign-in{" "}
              {identity && <span className={`pill ${enabled ? "pill--green" : ""} ml-1 align-middle text-[11px]`}>{enabled ? "On" : "Off"}</span>}
            </h3>
            <p className="identity-card__sub">
              Sign in with your email, username or {idLabel(identity?.userType).toLowerCase()} and a 4-digit PIN. Your password still works too, and stays the default.
            </p>
          </div>
        </div>
        {identity && mode === "view" && (
          <div className="flex gap-2">
            <button type="button" className="btn-primary !py-2 !px-4 text-sm" onClick={() => { reset(); setMode("set"); }}>
              {enabled ? "Change PIN" : "Set up PIN"}
            </button>
            {enabled && (
              <button type="button" className="btn-ghost !py-2 !px-4 text-sm" onClick={() => { reset(); setMode("off"); }}>
                Turn off
              </button>
            )}
          </div>
        )}
      </div>

      {!identity && !error && (
        <p className="mt-4 flex items-center gap-2 text-sm text-[var(--color-muted)]">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </p>
      )}

      {identity && mode === "view" && enabled && identity.pinSetAt && (
        <p className="mt-4 flex items-center gap-2 text-sm text-[var(--color-muted)]">
          <ShieldCheck className="w-4 h-4 text-[var(--color-success)]" /> PIN set on {new Date(identity.pinSetAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}. After 5 wrong tries it pauses for a while.
        </p>
      )}

      {mode === "set" && (
        <form onSubmit={submitSet} className="mt-5 space-y-5">
          {enabled && ProofFields}
          <div className="flex flex-wrap gap-6">
            <PinInput idPrefix="new-pin" label={enabled ? "New PIN" : "Choose a PIN"} value={pin} onChange={setPin} autoFocus={!enabled} />
            <PinInput idPrefix="confirm-pin" label="Enter it again" value={confirm} onChange={setConfirm} />
          </div>
          <p className="text-xs text-[var(--color-muted)]">Avoid easy PINs like 1234, 0000 or 1212, and don't share it with anyone.</p>
          {error && <p role="alert" className="text-sm font-semibold text-[var(--color-danger)]">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" className="btn-primary !py-2 !px-5 text-sm" disabled={busy}>
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} {enabled ? "Save new PIN" : "Turn on Quick PIN"}
            </button>
            <button type="button" className="btn-ghost !py-2 !px-4 text-sm" onClick={() => { reset(); setMode("view"); }} disabled={busy}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {mode === "off" && (
        <form onSubmit={submitOff} className="mt-5 space-y-4">
          <p className="text-sm text-[var(--color-muted)]">Confirm it's you to turn Quick PIN off.</p>
          {ProofFields}
          {error && <p role="alert" className="text-sm font-semibold text-[var(--color-danger)]">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" className="btn-secondary !py-2 !px-5 text-sm" disabled={busy}>
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} Turn off Quick PIN
            </button>
            <button type="button" className="btn-ghost !py-2 !px-4 text-sm" onClick={() => { reset(); setMode("view"); }} disabled={busy}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {mode === "view" && error && <p className="mt-3 text-sm text-[var(--color-danger)]">{error}</p>}
    </section>
  );
};

export default QuickPinCard;
