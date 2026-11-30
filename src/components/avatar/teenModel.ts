/**
 * Teen Pack: bold, flat cartoon characters (blobs, sticky notes, pencils, sparkles…) with simple
 * line faces, two-tone shading and sticker accents. Used as the avatar while Teen Mode is on.
 * The server keeps the same allowlist (server/src/services/avatar.service.js → TEEN_ALLOWED).
 */

export interface TeenAvatar {
  v: 1;
  kind: "teen";
  shape: string;
  color: string;
  bg: string;
  pattern: string;
  eyes: string;
  brows: string;
  mouth: string;
  lines: string;
  accent: string;
}

export interface TeenOption {
  id: string;
  label: string;
}

/** Vivid palette: base, darker shade (for two-tone shading and patterns), and a deep tone for lines. */
export const TEEN_COLORS: (TeenOption & { base: string; shade: string; deep: string })[] = [
  { id: "sun", label: "Sun", base: "#FFCC00", shade: "#FFB000", deep: "#F29100" },
  { id: "tangerine", label: "Tangerine", base: "#FF9500", shade: "#FF7300", deep: "#D95A00" },
  { id: "leaf", label: "Leaf", base: "#2FCB64", shade: "#00A651", deep: "#007F3D" },
  { id: "sky", label: "Sky", base: "#00A3FF", shade: "#0082F0", deep: "#0052CC" },
  { id: "cobalt", label: "Cobalt", base: "#1F4BFF", shade: "#0038E0", deep: "#0026A8" },
  { id: "grape", label: "Grape", base: "#6A2BF2", shade: "#5418D6", deep: "#3B0FA0" },
  { id: "berry", label: "Berry", base: "#E2187E", shade: "#C40068", deep: "#8F004C" },
  { id: "candy", label: "Candy", base: "#FFC6E6", shade: "#FF9ED2", deep: "#E2187E" },
  { id: "snow", label: "Snow", base: "#F6F3EE", shade: "#E7E2DA", deep: "#B9B2A6" },
];

export const TEEN_SHAPES: TeenOption[] = [
  { id: "blob", label: "Blob" },
  { id: "note", label: "Sticky note" },
  { id: "pill", label: "Pill" },
  { id: "sparkle", label: "Sparkle" },
  { id: "pencil", label: "Pencil" },
  { id: "bubble", label: "Chat bubble" },
  { id: "orb", label: "Orb" },
];

export const TEEN_PATTERNS: TeenOption[] = [
  { id: "none", label: "Plain" },
  { id: "swirls", label: "Scribbles" },
  { id: "rays", label: "Tilted tiles" },
  { id: "dots", label: "Dots" },
  { id: "confetti", label: "Confetti" },
];

export const TEEN_EYES: TeenOption[] = [
  { id: "happy", label: "Happy ^^" },
  { id: "dots", label: "Dots" },
  { id: "squint", label: "Squint > <" },
  { id: "sleepy", label: "Sleepy" },
  { id: "wide", label: "Wide" },
  { id: "wink", label: "Wink" },
  { id: "stars", label: "Starry" },
];

export const TEEN_BROWS: TeenOption[] = [
  { id: "none", label: "None" },
  { id: "raised", label: "Raised" },
  { id: "determined", label: "Determined" },
  { id: "worried", label: "Worried" },
];

export const TEEN_MOUTHS: TeenOption[] = [
  { id: "smile", label: "Smile" },
  { id: "grin", label: "Grin" },
  { id: "open", label: "Ooh" },
  { id: "flat", label: "Focused" },
  { id: "tongue", label: "Cheeky" },
  { id: "smirk", label: "Smirk" },
];

export const TEEN_LINES: TeenOption[] = [
  { id: "ink", label: "Ink" },
  { id: "tone", label: "Tone-on-tone" },
  { id: "white", label: "White" },
];

export const TEEN_ACCENTS: TeenOption[] = [
  { id: "none", label: "None" },
  { id: "sparkle", label: "Sparkle" },
  { id: "check", label: "Check badge" },
  { id: "exclaim", label: "! badge" },
  { id: "blush", label: "Blush" },
  { id: "tape", label: "Tape" },
  { id: "headphones", label: "Headphones" },
];

export const teenColor = (id: string) => TEEN_COLORS.find((c) => c.id === id) || TEEN_COLORS[0];

const T = (name: string, c: Omit<TeenAvatar, "v" | "kind">) => ({ name, config: { v: 1 as const, kind: "teen" as const, ...c } });

/** Ready-made characters, in the spirit of the brand's sticker illustrations. */
export const TEEN_PRESETS: { name: string; config: TeenAvatar }[] = [
  T("Sleepy Note", { shape: "note", color: "sun", bg: "leaf", pattern: "rays", eyes: "sleepy", brows: "none", mouth: "smile", lines: "tone", accent: "sparkle" }),
  T("Scribble Pencil", { shape: "pencil", color: "tangerine", bg: "sky", pattern: "swirls", eyes: "squint", brows: "none", mouth: "flat", lines: "ink", accent: "none" }),
  T("Sunny Square", { shape: "note", color: "sun", bg: "leaf", pattern: "none", eyes: "happy", brows: "none", mouth: "smile", lines: "ink", accent: "check" }),
  T("Pink Spark", { shape: "sparkle", color: "candy", bg: "tangerine", pattern: "none", eyes: "dots", brows: "none", mouth: "smile", lines: "ink", accent: "exclaim" }),
  T("Big Idea", { shape: "bubble", color: "sky", bg: "cobalt", pattern: "confetti", eyes: "wide", brows: "raised", mouth: "open", lines: "ink", accent: "sparkle" }),
  T("Grape Blob", { shape: "blob", color: "grape", bg: "sun", pattern: "dots", eyes: "happy", brows: "none", mouth: "grin", lines: "white", accent: "blush" }),
  T("Focus Mode", { shape: "orb", color: "tangerine", bg: "cobalt", pattern: "none", eyes: "dots", brows: "determined", mouth: "flat", lines: "ink", accent: "headphones" }),
  T("Berry Pill", { shape: "pill", color: "berry", bg: "grape", pattern: "swirls", eyes: "wink", brows: "none", mouth: "tongue", lines: "white", accent: "none" }),
  T("Starry Eyes", { shape: "blob", color: "leaf", bg: "sun", pattern: "confetti", eyes: "stars", brows: "raised", mouth: "grin", lines: "ink", accent: "none" }),
  T("Cool Cloud", { shape: "bubble", color: "snow", bg: "berry", pattern: "dots", eyes: "happy", brows: "none", mouth: "smirk", lines: "ink", accent: "tape" }),
];

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** A random cartoon with a body colour that stands out from its background. */
export const randomTeenAvatar = (): TeenAvatar => {
  const color = pick(TEEN_COLORS).id;
  const bg = pick(TEEN_COLORS.filter((c) => c.id !== color && !(color === "sun" && c.id === "tangerine"))).id;
  const dark = ["cobalt", "grape", "berry"].includes(color);
  return {
    v: 1,
    kind: "teen",
    shape: pick(TEEN_SHAPES).id,
    color,
    bg,
    pattern: pick(TEEN_PATTERNS).id,
    eyes: pick(TEEN_EYES).id,
    brows: Math.random() < 0.6 ? "none" : pick(TEEN_BROWS.slice(1)).id,
    mouth: pick(TEEN_MOUTHS).id,
    lines: dark ? "white" : pick(["ink", "ink", "tone"]),
    accent: Math.random() < 0.4 ? "none" : pick(TEEN_ACCENTS.slice(1)).id,
  };
};

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Before a student picks one, Teen Mode shows a cartoon generated from their name (stable). */
export const teenAvatarFromSeed = (seed: string): TeenAvatar => TEEN_PRESETS[hash(seed || "student") % TEEN_PRESETS.length].config;

export const isTeenAvatar = (c: any): c is TeenAvatar =>
  Boolean(c && typeof c === "object" && c.v === 1 && c.kind === "teen" && typeof c.shape === "string" && typeof c.eyes === "string");
