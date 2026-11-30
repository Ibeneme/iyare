import "./account.css";
import React, { useEffect, useId, useRef, useState } from "react";
import { AtSign, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { checkUsername } from "../../lib/identity";

/**
 * Username input with a live, inline uniqueness check (debounced). Usernames are unique across
 * every account type, stored lowercase. Optional unless `required` is set.
 */
export type UsernameStatus = "empty" | "checking" | "available" | "unchanged" | "invalid" | "taken" | "error";

const LOCAL_RULE = /^[a-z][a-z0-9._]{2,19}$/;

/** Fast checks before asking the server (same rules as the API). */
export const localUsernameProblem = (u: string): string | null => {
  if (!u) return null;
  if (u.length < 3) return "Use at least 3 characters";
  if (u.length > 20) return "Use 20 characters or fewer";
  if (!/^[a-z]/.test(u)) return "Start with a letter";
  if (!LOCAL_RULE.test(u)) return "Use only letters, numbers, dots and underscores";
  if (u.includes("..")) return "Don't use two dots in a row";
  if (/[._]$/.test(u)) return "Don't end with a dot or underscore";
  return null;
};

export const normalizeUsername = (v: string) => v.trim().replace(/^@+/, "").toLowerCase();

interface Props {
  value: string;
  onChange: (value: string) => void;
  /** Reports whether the current value can be submitted. */
  onStatusChange?: (status: UsernameStatus) => void;
  /** The account's current username (counts as fine, no check needed). */
  current?: string | null;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  /** Names already used elsewhere in the same form (e.g. two children). */
  takenInForm?: string[];
  className?: string;
}

const UsernameField: React.FC<Props> = ({ value, onChange, onStatusChange, current, label = "Username", required, disabled, takenInForm = [], className = "" }) => {
  const id = useId();
  const [status, setStatus] = useState<UsernameStatus>("empty");
  const [message, setMessage] = useState<string>("");
  const reqRef = useRef<AbortController | null>(null);
  const normalized = normalizeUsername(value);
  const takenKey = takenInForm.join("|");

  useEffect(() => {
    reqRef.current?.abort();
    const set = (s: UsernameStatus, m = "") => {
      setStatus(s);
      setMessage(m);
      onStatusChange?.(s);
    };
    if (!normalized) return set("empty", required ? "Pick a username" : "Optional. You can add one later.");
    if (current && normalized === current) return set("unchanged", "This is your current username");
    const local = localUsernameProblem(normalized);
    if (local) return set("invalid", local);
    if (takenInForm.includes(normalized)) return set("taken", "You've already used this username in this form");
    set("checking", "Checking…");
    const ctrl = new AbortController();
    reqRef.current = ctrl;
    const t = window.setTimeout(async () => {
      try {
        const r = await checkUsername(normalized, ctrl.signal);
        if (ctrl.signal.aborted) return;
        if (r.available) set("available", `@${r.username} is available`);
        else set(r.reason === "That username is taken" ? "taken" : "invalid", r.reason || "Not available");
      } catch (e: any) {
        if (ctrl.signal.aborted || e?.name === "CanceledError") return;
        set("error", "Couldn't check right now. We'll check again when you save.");
      }
    }, 400);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalized, current, required, takenKey]);

  const tone =
    status === "available" || status === "unchanged"
      ? "text-[var(--color-success)]"
      : status === "invalid" || status === "taken"
        ? "text-[var(--color-danger)]"
        : "text-[var(--color-muted)]";

  return (
    <div className={className}>
      <label htmlFor={id} className="form-label">
        {label} {!required && <span className="font-normal text-[var(--color-muted)]">(optional)</span>}
      </label>
      <div className="relative">
        <AtSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-subtle pointer-events-none" aria-hidden="true" />
        <input
          id={id}
          type="text"
          inputMode="text"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="username"
          maxLength={21}
          placeholder="e.g. ada.codes"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(normalizeUsername(e.target.value))}
          aria-invalid={status === "invalid" || status === "taken"}
          aria-describedby={`${id}-status`}
          className="form-input pl-10 pr-10"
        />
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2" aria-hidden="true">
          {status === "checking" && <Loader2 className="w-4 h-4 animate-spin text-[var(--color-muted)]" />}
          {(status === "available" || status === "unchanged") && <CheckCircle2 className="w-4 h-4 text-[var(--color-success)]" />}
          {(status === "invalid" || status === "taken") && <XCircle className="w-4 h-4 text-[var(--color-danger)]" />}
        </span>
      </div>
      <p id={`${id}-status`} role="status" aria-live="polite" className={`mt-1.5 text-xs font-medium ${tone}`}>
        {message}
      </p>
    </div>
  );
};

/** True when a form may submit with this username status. */
export const usernameSubmittable = (s: UsernameStatus, required = false) =>
  s === "available" || s === "unchanged" || s === "error" || (!required && s === "empty");

export default UsernameField;
