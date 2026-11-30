import axios from "axios";
import axiosInstance from "./axiosInstance";
import { BASE_URL } from "./baseUrl";
import type { AvatarConfig } from "../components/avatar/avatarModel";
import type { TeenAvatar } from "../components/avatar/teenModel";

/**
 * Small API layer for usernames, school IDs, Quick PIN, Ranks & Badges and the public
 * subjects list. Errors are turned into plain messages the UI can show as-is.
 */

export const apiMessage = (err: any, fallback: string): string =>
  err?.response?.data?.message || err?.response?.data?.error || (typeof err?.message === "string" && !err.message.startsWith("Request failed") ? err.message : "") || fallback;

// ───────────── Identity ─────────────

export interface Identity {
  userType: "student" | "parent" | "teacher" | "admin";
  username: string | null;
  email: string;
  /** "School ID" for students, "User ID" for everyone else. */
  schoolId: string | null;
  quickPinEnabled: boolean;
  pinSetAt: string | null;
  avatarConfig: AvatarConfig | null;
  /** Students only: Teen Mode and the cartoon avatar shown while it's on. */
  isTeen?: boolean;
  teenAvatar?: TeenAvatar | null;
}

/** Label for the account's ID: students have a School ID, everyone else a User ID. */
export const idLabel = (userType?: string | null) => (userType === "student" ? "School ID" : "User ID");

export const fetchIdentity = async (): Promise<Identity> => (await axiosInstance.get("/api/accounts/identity")).data.data;

export interface UsernameCheck {
  available: boolean;
  reason: string | null;
  username: string;
}

/** Live availability check (public; works on registration screens too). */
export const checkUsername = async (u: string, signal?: AbortSignal): Promise<UsernameCheck> => {
  const { data } = await axiosInstance.get("/api/usernames/check", { params: { u }, signal });
  return { available: Boolean(data.available), reason: data.reason ?? null, username: data.username ?? u };
};

export const saveUsername = async (username: string): Promise<string> =>
  (await axiosInstance.put("/api/accounts/username", { username })).data.data.username;

/** Saves the illustrated avatar (or null to go back to the default face). Returns what was stored. */
export const saveAvatar = async (avatar: AvatarConfig | null): Promise<AvatarConfig | null> =>
  (await axiosInstance.put("/api/accounts/avatar", { avatar })).data.data.avatarConfig ?? null;

/** Teen Mode on/off (students). */
export const saveTeenMode = async (isTeen: boolean): Promise<boolean> =>
  Boolean((await axiosInstance.put("/api/accounts/teen-mode", { isTeen })).data.data.isTeen);

/** Saves the Teen Pack cartoon avatar (null = auto-generated one). */
export const saveTeenAvatar = async (teenAvatar: TeenAvatar | null): Promise<TeenAvatar | null> =>
  (await axiosInstance.put("/api/accounts/teen-avatar", { teenAvatar })).data.data.teenAvatar ?? null;

// ───────────── Quick PIN ─────────────

export const savePin = async (body: { pin: string; confirmPin: string; currentPin?: string; currentPassword?: string }) =>
  (await axiosInstance.post("/api/accounts/pin", body)).data;

export const turnOffPin = async (body: { currentPin?: string; currentPassword?: string }) =>
  (await axiosInstance.delete("/api/accounts/pin", { data: body })).data;

/**
 * Quick PIN sign-in for any account type: email / username / school-or-user ID + 4-digit PIN.
 * Same session as a password sign-in.
 */
export const pinSignIn = async (
  userType: "student" | "parent" | "teacher" | "admin",
  identifier: string,
  pin: string,
): Promise<{ data: any; token: string; role: string }> => {
  const { data } = await axios.post(
    `${BASE_URL}/api/auth/pin-signin`,
    { userType, identifier: identifier.trim(), pin },
    { withCredentials: true, headers: { "X-Requested-With": "XMLHttpRequest" } },
  );
  return { data: data.data, token: data.token, role: data.role };
};

// ───────────── Ranks & Badges ─────────────

export type RankRole = "student" | "parent" | "teacher";

export interface RankBadge {
  id: string;
  name: string;
  description: string;
  howTo: string;
  unlocked: boolean;
  progress: { current: number; target: number };
}

export interface RankData {
  role: RankRole;
  xp: number;
  tier: { index: number; name: string; minXp: number; of?: number };
  next: { name: string; minXp: number; xpToGo: number } | null;
  progress: number;
  tiers: { name: string; minXp: number }[];
  badges: RankBadge[];
  stats: Record<string, number>;
  /** How XP is earned: label + XP per action. */
  xpRules?: { label: string; xp: number }[];
}

export const fetchMyRank = async (): Promise<RankData | null> => (await axiosInstance.get("/api/ranks/me")).data.data;

export const fetchRankFor = async (userType: RankRole, id: string): Promise<RankData | null> =>
  (await axiosInstance.get(`/api/ranks/user/${userType}/${id}`)).data.data;

// ───────────── Public subjects ─────────────

export interface PublicSubject {
  _id: string;
  name: string;
  code: string | null;
  description: string;
  grades: string[];
  teacherCount: number;
  classCount: number;
}

export const fetchPublicSubjects = async (signal?: AbortSignal): Promise<PublicSubject[]> => {
  const { data } = await axios.get(`${BASE_URL}/api/subject/public`, { signal, timeout: 12000 });
  return Array.isArray(data?.data) ? data.data : [];
};
