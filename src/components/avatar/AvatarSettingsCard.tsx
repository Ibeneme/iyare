import "../account/account.css";
import React, { useState } from "react";
import { Palette, Shuffle, Sparkles, Undo2 } from "lucide-react";
import Avatar from "../ui/Avatar";
import AvatarPicker from "./AvatarPicker";
import { randomAvatar, type AvatarConfig } from "./avatarModel";
import { publishMyAvatar, publishTeenState, useMyAvatarState } from "./myAvatar";
import { randomTeenAvatar, type TeenAvatar } from "./teenModel";
import { apiMessage, saveAvatar, saveTeenAvatar } from "../../lib/identity";
import { useToast } from "../../contexts/ToastContext";
import useAuth from "../../hooks/useAuth";

/**
 * "Your avatar" card for Profile / Account settings (every role): shows the current avatar,
 * opens the customizer, and offers a one-tap Randomize and a reset to the default face.
 */
const AvatarSettingsCard: React.FC<{ className?: string }> = ({ className = "" }) => {
  const { role, displayName, email, user } = useAuth();
  const st = useMyAvatarState();
  const mine = st.config;
  const { addToast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const persist = async (cfg: AvatarConfig | null, message: string) => {
    setSaving(true);
    try {
      const saved = await saveAvatar(cfg);
      publishMyAvatar(saved);
      addToast("success", message);
      setOpen(false);
    } catch (e) {
      addToast("error", apiMessage(e, "Couldn't save your avatar."));
    } finally {
      setSaving(false);
    }
  };

  const persistTeen = async (cfg: TeenAvatar | null, message: string) => {
    setSaving(true);
    try {
      const saved = await saveTeenAvatar(cfg);
      publishTeenState({ teenAvatar: saved });
      addToast("success", message);
      setOpen(false);
    } catch (e) {
      addToast("error", apiMessage(e, "Couldn't save your cartoon avatar."));
    } finally {
      setSaving(false);
    }
  };

  const [startOnTeen, setStartOnTeen] = useState(false);
  const openPicker = (teenTab: boolean) => {
    setStartOnTeen(teenTab);
    setOpen(true);
  };

  return (
    <section className={`identity-card ${className}`} aria-labelledby="avatar-card-title">
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => openPicker(st.cartoonActive)} className="rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-brand)]" aria-label="Change your avatar">
          <Avatar self name={displayName} email={email} src={user?.avatarUrl || user?.profilePicture} size={76} />
        </button>
        <div className="min-w-0 flex-1">
          <h3 id="avatar-card-title" className="identity-card__title">Your avatar</h3>
          <p className="identity-card__sub">
            {st.cartoonActive
              ? "You're showing an animated cartoon from the Teen Pack. Switch back to your standard avatar any time; it also returns if you turn Teen Mode off."
              : st.teenActive
                ? "Pick a look from the gallery or design your own. Teen Mode is on, so you can also choose an animated cartoon from the Teen Pack."
                : "Pick a look from the gallery or design your own. It shows on your sidebar, profile and dashboard."}
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <button type="button" className="btn-primary !py-2 !px-4 text-sm" onClick={() => openPicker(st.cartoonActive)}>
              <Palette className="w-4 h-4" /> {mine || st.cartoonActive ? "Customize" : "Choose avatar"}
            </button>
            <button
              type="button"
              className="btn-secondary !py-2 !px-4 text-sm"
              disabled={saving}
              onClick={() => void (st.cartoonActive ? persistTeen(randomTeenAvatar(), "New random cartoon saved") : persist(randomAvatar(role), "New random avatar saved"))}
            >
              <Shuffle className="w-4 h-4" /> Randomize
            </button>
            {st.teenActive && !st.cartoonActive && (
              <button type="button" className="btn-secondary !py-2 !px-4 text-sm" onClick={() => openPicker(true)}>
                <Sparkles className="w-4 h-4" /> Try a Teen Pack cartoon
              </button>
            )}
            {st.cartoonActive && (
              <button type="button" className="btn-ghost !py-2 !px-3 text-sm" disabled={saving} onClick={() => void persistTeen(null, "Back to your standard avatar")}>
                <Undo2 className="w-4 h-4" /> Use standard avatar
              </button>
            )}
            {mine && !st.cartoonActive && (
              <button type="button" className="btn-ghost !py-2 !px-3 text-sm" disabled={saving} onClick={() => void persist(null, "Back to your default picture")}>
                <Undo2 className="w-4 h-4" /> Use default
              </button>
            )}
          </div>
        </div>
      </div>
      <AvatarPicker
        open={open}
        role={role}
        initial={mine}
        saving={saving}
        onClose={() => setOpen(false)}
        onSave={(cfg) => void persist(cfg, "Avatar saved")}
        teen={{ enabled: st.teenActive, initial: st.teenAvatar, seed: `${displayName}${email || ""}`, startOnTeen, onSave: (cfg) => void persistTeen(cfg, "Cartoon avatar saved") }}
      />
    </section>
  );
};

export default AvatarSettingsCard;
