import "../avatar/teen.css";
import "./account.css";
import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { publishTeenState, useMyAvatarState } from "../avatar/myAvatar";
import { apiMessage, saveTeenMode } from "../../lib/identity";
import { useToast } from "../../contexts/ToastContext";

/** Tiny picture of a dashboard in each style, so people can see what the switch does. */
const ThemePreview: React.FC<{ teen: boolean }> = ({ teen }) => (
  <svg viewBox="0 0 120 80" role="img" aria-label={teen ? "Teen UI theme preview" : "Classic UI theme preview"} className="h-auto w-full rounded-2xl">
    {teen ? (
      <>
        <defs>
          <linearGradient id="tm-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff6cc" />
            <stop offset="1" stopColor="#ffe0ef" />
          </linearGradient>
          <linearGradient id="tm-hl" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffcc00" />
            <stop offset="0.5" stopColor="#ff7300" />
            <stop offset="1" stopColor="#6a2bf2" />
          </linearGradient>
        </defs>
        <rect width="120" height="80" fill="url(#tm-bg)" />
        <path d="M96 6 C97.5 16 100 18.5 110 20 C100 21.5 97.5 24 96 34 C94.5 24 92 21.5 82 20 C92 18.5 94.5 16 96 6Z" fill="#ffcc00" />
        <circle cx="12" cy="70" r="14" fill="#ffc6e6" />
        <rect x="10" y="10" width="44" height="8" rx="3" fill="url(#tm-hl)" transform="rotate(-3 32 14)" />
        <rect x="10" y="26" width="46" height="40" rx="10" fill="#fff" stroke="#6a2bf2" strokeOpacity="0.35" strokeWidth="2" />
        <rect x="10" y="64" width="46" height="4" rx="2" fill="#000" opacity="0.08" />
        <rect x="62" y="26" width="48" height="18" rx="9" fill="#2fcb64" />
        <rect x="62" y="48" width="48" height="18" rx="9" fill="#00a3ff" />
        <rect x="16" y="52" width="22" height="8" rx="4" fill="#ffcc00" />
        <path d="M18 36 q3 -3 6 0 M28 36 q3 -3 6 0 M18 42 Q26 48 34 42" stroke="#1b1b1b" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </>
    ) : (
      <>
        <rect width="120" height="80" fill="#f4f5ee" />
        <rect x="10" y="10" width="44" height="7" rx="2" fill="#4b5a2a" opacity="0.8" />
        <rect x="10" y="26" width="46" height="40" rx="7" fill="#fff" stroke="#e2e5d6" />
        <rect x="62" y="26" width="48" height="18" rx="7" fill="#fff" stroke="#e2e5d6" />
        <rect x="62" y="48" width="48" height="18" rx="7" fill="#fff" stroke="#e2e5d6" />
        <rect x="16" y="52" width="22" height="7" rx="3.5" fill="#ffd000" />
        <rect x="16" y="33" width="30" height="4" rx="2" fill="#d5d9c4" />
        <rect x="16" y="40" width="22" height="4" rx="2" fill="#e4e7d6" />
      </>
    )}
  </svg>
);

/**
 * Teen Mode switch (every role): changes the look of the dashboard and pages between the lively
 * Teen UI theme and the classic clean theme. On by default for students; anyone can switch it
 * on or off any time. Nothing else changes: classes, data and settings stay the same.
 */
const TeenModeCard: React.FC<{ className?: string }> = ({ className = "" }) => {
  const st = useMyAvatarState();
  const { addToast } = useToast();
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    const next = !st.isTeen;
    setBusy(true);
    publishTeenState({ isTeen: next }); // switches the theme instantly; rolled back if the save fails
    try {
      await saveTeenMode(next);
      addToast("success", next ? "Teen Mode is on: enjoy the new look!" : "Teen Mode is off: back to the classic look.");
    } catch (e) {
      publishTeenState({ isTeen: !next });
      addToast("error", apiMessage(e, "Couldn't change Teen Mode."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`identity-card ${className}`} aria-labelledby="teen-mode-title">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="mx-auto w-full max-w-[220px] sm:mx-0 sm:w-[120px] sm:max-w-none shrink-0">
          <ThemePreview teen={st.isTeen} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 id="teen-mode-title" className="identity-card__title flex flex-wrap items-center gap-x-2">
            Teen Mode <span className="text-sm font-medium text-[var(--color-muted)]">(page design style)</span>
          </h3>
          <p className="identity-card__sub">
            Changes how your dashboard and pages look: bright gradients, bold rounded cards, fun sticker shapes, punchier badges and bouncy
            buttons. Turn it off for the classic clean design. Your classes, data and settings stay exactly the same, and you can switch any
            time.
          </p>
          <p className="identity-card__sub mt-1">
            While it's on you can also pick an optional animated cartoon avatar from the Teen Pack (in Your avatar).
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-card-border)] px-4 py-2.5 sm:flex-col sm:justify-center sm:border-0 sm:p-0">
          <span className="text-sm font-semibold text-[var(--color-text)] sm:order-2">{st.isTeen ? "On ✨" : "Off"}</span>
          <div className="flex items-center gap-2 sm:order-1">
            {busy && <Loader2 className="w-4 h-4 animate-spin text-[var(--color-muted)]" />}
            <button type="button" role="switch" aria-checked={st.isTeen} aria-labelledby="teen-mode-title" onClick={() => void toggle()} disabled={busy} className="teen-switch">
              <span className="teen-switch__thumb" aria-hidden="true">
                {st.isTeen ? "✨" : ""}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TeenModeCard;
