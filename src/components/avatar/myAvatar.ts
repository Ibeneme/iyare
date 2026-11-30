import { useEffect, useState } from "react";
import { getCookie, setCookie } from "../../utils/cookies";
import { isAvatarConfig, type AvatarConfig } from "./avatarModel";
import { isTeenAvatar, type TeenAvatar } from "./teenModel";

/**
 * The signed-in user's avatar state, kept in the `user` cookie (so it shows instantly on every
 * page after sign-in) and broadcast to every mounted avatar when it changes:
 *  - avatarConfig: the standard illustrated avatar;
 *  - Teen Mode (any role): a playful UI theme for the dashboard and pages. On by default for
 *    students, off for everyone else until they switch it on. While it's on, people can
 *    also pick an optional cartoon avatar (teenAvatar) from the Teen Pack.
 */
const EVENT = "yare:avatar";

export interface MyAvatarState {
  config: AvatarConfig | null;
  isStudent: boolean;
  isTeen: boolean;
  teenAvatar: TeenAvatar | null;
  /** Teen Mode is on: the lively Teen UI theme applies (and the cartoon avatar, if one is chosen). */
  teenActive: boolean;
  /** Teen Mode is on and a cartoon avatar has been chosen: show it instead of the standard avatar. */
  cartoonActive: boolean;
}

const readUser = (): Record<string, any> => {
  try {
    const raw = getCookie("user");
    return raw ? JSON.parse(raw) || {} : {};
  } catch {
    return {};
  }
};

export const readMyAvatarState = (): MyAvatarState => {
  const u = readUser();
  const role = getCookie("userType");
  const isStudent = role === "student";
  // Teen Mode: on by default for students until they switch it off; opt-in for everyone else.
  const isTeen = Boolean(role) && (isStudent ? u.isTeen !== false : u.isTeen === true);
  const teenAvatar = isTeenAvatar(u.teenAvatar) ? u.teenAvatar : null;
  return {
    config: isAvatarConfig(u.avatarConfig) ? u.avatarConfig : null,
    isStudent,
    isTeen,
    teenAvatar,
    teenActive: isTeen,
    cartoonActive: isTeen && Boolean(teenAvatar),
  };
};

export const readMyAvatar = (): AvatarConfig | null => readMyAvatarState().config;

const writeUser = (patch: Record<string, unknown>) => {
  try {
    const raw = getCookie("user");
    if (raw) setCookie("user", JSON.stringify({ ...JSON.parse(raw), ...patch }), 365);
  } catch {
    /* the server copy is still saved */
  }
  window.dispatchEvent(new CustomEvent(EVENT));
};

/** Stores the new standard avatar locally and updates every avatar on screen. */
export const publishMyAvatar = (cfg: AvatarConfig | null) => writeUser({ avatarConfig: cfg });

/** Stores Teen Mode changes (on/off and/or the cartoon avatar) and updates the screen. */
export const publishTeenState = (patch: { isTeen?: boolean; teenAvatar?: TeenAvatar | null }) => writeUser(patch);

/** React hook: the current user's full avatar state, live. */
export const useMyAvatarState = (): MyAvatarState => {
  const [st, setSt] = useState<MyAvatarState>(() => readMyAvatarState());
  useEffect(() => {
    const on = () => setSt(readMyAvatarState());
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return st;
};

/** React hook: just the standard avatar config, live. */
export const useMyAvatar = (): AvatarConfig | null => useMyAvatarState().config;

/** Adds `teen-mode` to <html> while Teen Mode is on: switches the app to the Teen UI theme (styles/teen-theme.css). */
export const useTeenModeClass = () => {
  const { teenActive } = useMyAvatarState();
  useEffect(() => {
    document.documentElement.classList.toggle("teen-mode", teenActive);
    return () => document.documentElement.classList.remove("teen-mode");
  }, [teenActive]);
};

/**
 * Once per browser tab, refreshes avatar + Teen Mode from the server so changes made on another
 * device show here too. Quiet on failure.
 */
export const syncMyAvatarOnce = async () => {
  try {
    if (sessionStorage.getItem("yare:avatar-synced")) return;
    sessionStorage.setItem("yare:avatar-synced", "1");
  } catch {
    return;
  }
  try {
    const { fetchIdentity } = await import("../../lib/identity");
    const id = await fetchIdentity();
    const before = readMyAvatarState();
    const patch: Record<string, unknown> = {};
    const remote = isAvatarConfig(id.avatarConfig) ? id.avatarConfig : null;
    if (JSON.stringify(remote) !== JSON.stringify(before.config)) patch.avatarConfig = remote;
    if (typeof id.isTeen === "boolean" && id.isTeen !== before.isTeen) patch.isTeen = id.isTeen;
    const teen = isTeenAvatar(id.teenAvatar) ? id.teenAvatar : null;
    if (JSON.stringify(teen) !== JSON.stringify(before.teenAvatar)) patch.teenAvatar = teen;
    if (Object.keys(patch).length) writeUser(patch);
  } catch {
    /* offline or signed out: keep what we have */
  }
};
