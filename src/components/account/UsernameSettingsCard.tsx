import "./account.css";
import React, { useEffect, useState } from "react";
import { AtSign, Copy, IdCard, Loader2, Pencil } from "lucide-react";
import { useToast } from "../../contexts/ToastContext";
import UsernameField, { usernameSubmittable, type UsernameStatus } from "./UsernameField";
import { apiMessage, fetchIdentity, idLabel, saveUsername, type Identity } from "../../lib/identity";
import { getCookie, setCookie } from "../../utils/cookies";

/**
 * "@username" card for Profile Settings: shows the current username and the account's
 * school/user ID, and lets the person set or change the username with a live uniqueness check.
 */
interface Props {
  /** Called after the identity loads or changes (e.g. so the Quick PIN card can reuse it). */
  onIdentity?: (identity: Identity) => void;
  className?: string;
}

/** Keeps the `user` cookie in step so the rest of the app shows the new name straight away. */
const syncUserCookie = (username: string) => {
  try {
    const raw = getCookie("user");
    if (!raw) return;
    setCookie("user", JSON.stringify({ ...JSON.parse(raw), username }), 365);
  } catch {
    /* cosmetic only */
  }
};

const UsernameSettingsCard: React.FC<Props> = ({ onIdentity, className = "" }) => {
  const { addToast } = useToast();
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<UsernameStatus>("empty");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const id = await fetchIdentity();
      setIdentity(id);
      setLoadError("");
      onIdentity?.(id);
    } catch (e) {
      setLoadError(apiMessage(e, "Couldn't load your username."));
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startEdit = () => {
    setDraft(identity?.username || "");
    setEditing(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !usernameSubmittable(status, true) || status === "unchanged") return;
    setSaving(true);
    try {
      const username = await saveUsername(draft);
      syncUserCookie(username);
      const next = { ...(identity as Identity), username };
      setIdentity(next);
      onIdentity?.(next);
      setEditing(false);
      addToast("success", `Saved. You're now @${username}`);
    } catch (err) {
      addToast("error", apiMessage(err, "Couldn't save that username."));
    } finally {
      setSaving(false);
    }
  };

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      addToast("success", `${what} copied`);
    } catch {
      addToast("error", "Couldn't copy. Select it and copy instead.");
    }
  };

  return (
    <section className={`identity-card ${className}`} aria-labelledby="username-card-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="identity-card__icon" aria-hidden="true">
            <AtSign className="w-5 h-5" />
          </span>
          <div>
            <h3 id="username-card-title" className="identity-card__title">Username</h3>
            <p className="identity-card__sub">Unique across Yare Height. You can sign in with it instead of your email.</p>
          </div>
        </div>
        {identity && !editing && (
          <button type="button" className="btn-secondary !py-2 !px-4 text-sm" onClick={startEdit}>
            <Pencil className="w-4 h-4" /> {identity.username ? "Change" : "Set username"}
          </button>
        )}
      </div>

      {!identity && !loadError && (
        <p className="mt-4 flex items-center gap-2 text-sm text-[var(--color-muted)]">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </p>
      )}
      {loadError && (
        <p className="mt-4 text-sm text-[var(--color-danger)]">
          {loadError}{" "}
          <button type="button" className="underline font-semibold" onClick={() => void load()}>
            Try again
          </button>
        </p>
      )}

      {identity && !editing && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="identity-card__field">
            <span className="identity-card__label">Your username</span>
            {identity.username ? (
              <span className="identity-card__value">@{identity.username}</span>
            ) : (
              <span className="identity-card__value identity-card__value--empty">Not set yet</span>
            )}
          </div>
          {identity.schoolId && (
            <div className="identity-card__field">
              <span className="identity-card__label flex items-center gap-1.5">
                <IdCard className="w-3.5 h-3.5" /> {idLabel(identity.userType)}
              </span>
              <span className="flex items-center gap-2">
                <span className="identity-card__value font-mono tracking-wider">{identity.schoolId}</span>
                <button type="button" className="identity-card__copy" onClick={() => void copy(identity.schoolId!, idLabel(identity.userType))} aria-label={`Copy ${idLabel(identity.userType)}`}>
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </span>
            </div>
          )}
        </div>
      )}

      {identity && editing && (
        <form onSubmit={save} className="mt-4 space-y-3">
          <UsernameField value={draft} onChange={setDraft} onStatusChange={setStatus} current={identity.username} required label="New username" />
          <p className="text-xs text-[var(--color-muted)]">3–20 characters: letters, numbers, dots and underscores, starting with a letter.</p>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary !py-2 !px-5 text-sm" disabled={saving || !draft || status === "unchanged" || !usernameSubmittable(status, true)}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Save username
            </button>
            <button type="button" className="btn-ghost !py-2 !px-4 text-sm" onClick={() => setEditing(false)} disabled={saving}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
};

export default UsernameSettingsCard;
