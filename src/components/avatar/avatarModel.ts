/**
 * Avatar customizer data: every trait, its options, role-appropriate presets and a randomizer.
 * The server keeps the same allowlist (server/src/services/avatar.service.js); keep them in step.
 */

export type AvatarAge = "kid" | "teen" | "adult" | "mature";
export type AvatarBase = "male" | "female";
export type Role = "student" | "parent" | "teacher" | "admin";

export interface AvatarConfig {
  v: 1;
  base: AvatarBase;
  age: AvatarAge;
  skin: string;
  bg: string;
  hair: string;
  hairColor: string;
  facialHair: string;
  glasses: string;
  headwear: string;
  accessory: string;
  outfit: string;
  outfitColor: string;
  expression: string;
}

export interface Option {
  id: string;
  label: string;
  /** Who it's offered to. Missing means everyone. */
  ages?: AvatarAge[];
}

export const SKIN_TONES: (Option & { color: string; shade: string })[] = [
  { id: "porcelain", label: "Porcelain", color: "#fbe3cf", shade: "#efc9ac" },
  { id: "light", label: "Light", color: "#f6d5b8", shade: "#e6bb98" },
  { id: "warm", label: "Warm beige", color: "#e8b98d", shade: "#d49f71" },
  { id: "tan", label: "Tan", color: "#d29a6a", shade: "#b98053" },
  { id: "honey", label: "Honey", color: "#b97a4d", shade: "#9f633a" },
  { id: "brown", label: "Brown", color: "#8d5a3b", shade: "#764a2f" },
  { id: "deep", label: "Deep brown", color: "#6b4029", shade: "#57331f" },
  { id: "ebony", label: "Ebony", color: "#4a2c1c", shade: "#3a2215" },
];

export const BACKGROUNDS: (Option & { from: string; to: string })[] = [
  { id: "sunshine", label: "Sunshine", from: "#ffe27a", to: "#f6c915" },
  { id: "olive", label: "Olive", from: "#d4e09b", to: "#9fb25a" },
  { id: "mint", label: "Mint", from: "#c7f0de", to: "#7fd1ae" },
  { id: "sky", label: "Sky", from: "#cdeafe", to: "#7cc2f0" },
  { id: "lavender", label: "Lavender", from: "#e6dcff", to: "#b39cf2" },
  { id: "peach", label: "Peach", from: "#ffe0cc", to: "#ffab80" },
  { id: "rose", label: "Rose", from: "#ffd9e6", to: "#f28fb3" },
  { id: "sand", label: "Sand", from: "#f3ead2", to: "#d9c9a3" },
  { id: "slate", label: "Slate", from: "#dfe5ec", to: "#9aa8b8" },
  { id: "night", label: "Night", from: "#4a5a7a", to: "#232c45" },
];

const YOUNG: AvatarAge[] = ["kid", "teen"];
const GROWN: AvatarAge[] = ["adult", "mature"];

export const AGES: Option[] = [
  { id: "kid", label: "Kid" },
  { id: "teen", label: "Teen" },
  { id: "adult", label: "Adult" },
  { id: "mature", label: "Mature" },
];

export const HAIRSTYLES: Option[] = [
  { id: "afro", label: "Afro" },
  { id: "puffs", label: "Afro puffs" },
  { id: "fade", label: "Fade" },
  { id: "buzz", label: "Buzz cut" },
  { id: "braids", label: "Braids" },
  { id: "cornrows", label: "Cornrows" },
  { id: "locs", label: "Locs" },
  { id: "curls", label: "Curls" },
  { id: "wavy", label: "Wavy" },
  { id: "straight", label: "Straight" },
  { id: "ponytail", label: "Ponytail" },
  { id: "bun", label: "Bun" },
  { id: "bob", label: "Bob" },
  { id: "long", label: "Long" },
  { id: "mohawk", label: "Mohawk", ages: YOUNG },
  { id: "side_part", label: "Side part", ages: GROWN },
  { id: "bald", label: "Bald", ages: GROWN },
];

export const HAIR_COLORS: (Option & { color: string })[] = [
  { id: "black", label: "Black", color: "#1d1a17" },
  { id: "dark_brown", label: "Dark brown", color: "#3b2619" },
  { id: "brown", label: "Brown", color: "#6b4226" },
  { id: "auburn", label: "Auburn", color: "#8a3b1e" },
  { id: "blonde", label: "Blonde", color: "#d8a94a" },
  { id: "grey", label: "Grey", color: "#9a9a96", ages: GROWN },
  { id: "white", label: "White", color: "#e6e4df", ages: GROWN },
  { id: "blue", label: "Electric blue", color: "#3a6fe0", ages: YOUNG },
  { id: "pink", label: "Bubblegum", color: "#e56aa4", ages: YOUNG },
  { id: "purple", label: "Purple", color: "#7b4fd1", ages: YOUNG },
];

/** Facial hair is a grown-up option (teachers, parents, admins). */
export const FACIAL_HAIR: Option[] = [
  { id: "none", label: "None" },
  { id: "stubble", label: "Stubble", ages: GROWN },
  { id: "mustache", label: "Mustache", ages: GROWN },
  { id: "goatee", label: "Goatee", ages: GROWN },
  { id: "short_beard", label: "Short beard", ages: GROWN },
  { id: "full_beard", label: "Full beard", ages: GROWN },
];

export const GLASSES: Option[] = [
  { id: "none", label: "No glasses" },
  { id: "round", label: "Round" },
  { id: "square", label: "Square" },
  { id: "sunglasses", label: "Sunglasses" },
];

export const HEADWEAR: Option[] = [
  { id: "none", label: "None" },
  { id: "cap", label: "Cap" },
  { id: "beanie", label: "Beanie" },
  { id: "headband", label: "Headband" },
  { id: "headwrap", label: "Headwrap" },
  { id: "grad_cap", label: "Graduation cap" },
];

export const ACCESSORIES: Option[] = [
  { id: "none", label: "None" },
  { id: "headphones", label: "Headphones" },
  { id: "earrings", label: "Earrings" },
  { id: "bow", label: "Hair bow", ages: YOUNG },
  { id: "star_clips", label: "Star clips", ages: YOUNG },
  { id: "freckles", label: "Freckles" },
  { id: "pen", label: "Pen behind ear", ages: GROWN },
];

export const OUTFITS: Option[] = [
  { id: "tee", label: "T-shirt" },
  { id: "hoodie", label: "Hoodie" },
  { id: "uniform", label: "School uniform", ages: YOUNG },
  { id: "shirt_tie", label: "Shirt & tie", ages: GROWN },
  { id: "blazer", label: "Blazer", ages: GROWN },
  { id: "sweater", label: "Sweater" },
  { id: "kaftan", label: "Kaftan" },
];

export const OUTFIT_COLORS: (Option & { color: string })[] = [
  { id: "olive", label: "Olive", color: "#4b5a2a" },
  { id: "navy", label: "Navy", color: "#24365e" },
  { id: "teal", label: "Teal", color: "#1f7a72" },
  { id: "maroon", label: "Maroon", color: "#7a2738" },
  { id: "mustard", label: "Mustard", color: "#d9a21b" },
  { id: "coral", label: "Coral", color: "#e8735a" },
  { id: "purple", label: "Purple", color: "#6a4bb8" },
  { id: "charcoal", label: "Charcoal", color: "#33373d" },
  { id: "white", label: "White", color: "#f3f2ec" },
];

export const EXPRESSIONS: Option[] = [
  { id: "smile", label: "Smile" },
  { id: "grin", label: "Big grin" },
  { id: "calm", label: "Calm" },
  { id: "wink", label: "Wink" },
];

/** Which ages each role picks from: students look young, everyone else grown-up. */
export const agesForRole = (role?: Role | string | null): AvatarAge[] => (role === "student" ? ["kid", "teen"] : ["adult", "mature"]);

export const optionsFor = <T extends Option>(list: T[], age: AvatarAge): T[] => list.filter((o) => !o.ages || o.ages.includes(age));

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

/** Fixes a config so every trait suits the chosen age (e.g. no beard on a kid). */
export const fitToAge = (c: AvatarConfig): AvatarConfig => {
  const ok = (list: Option[], id: string, fallback: string) => (optionsFor(list, c.age).some((o) => o.id === id) ? id : fallback);
  return {
    ...c,
    hair: ok(HAIRSTYLES, c.hair, "curls"),
    hairColor: ok(HAIR_COLORS, c.hairColor, "black"),
    facialHair: ok(FACIAL_HAIR, c.facialHair, "none"),
    accessory: ok(ACCESSORIES, c.accessory, "none"),
    outfit: ok(OUTFITS, c.outfit, "tee"),
  };
};

/** A random avatar that suits the role. */
export const randomAvatar = (role?: Role | string | null): AvatarConfig => {
  const age = pick(agesForRole(role));
  const base: AvatarBase = Math.random() < 0.5 ? "male" : "female";
  const feminine = ["braids", "puffs", "ponytail", "bun", "bob", "long", "locs", "curls", "wavy", "afro"];
  const masculine = ["fade", "buzz", "afro", "cornrows", "locs", "curls", "wavy", "side_part", "straight", "mohawk", "bald"];
  const hairChoices = optionsFor(HAIRSTYLES, age).filter((h) => (base === "female" ? feminine : masculine).includes(h.id));
  const grown = age === "adult" || age === "mature";
  return fitToAge({
    v: 1,
    base,
    age,
    skin: pick(SKIN_TONES).id,
    bg: pick(BACKGROUNDS).id,
    hair: pick(hairChoices).id,
    hairColor: age === "mature" && Math.random() < 0.5 ? pick(["grey", "white"]) : pick(optionsFor(HAIR_COLORS, age).slice(0, 5)).id,
    facialHair: base === "male" && grown && Math.random() < 0.55 ? pick(FACIAL_HAIR.slice(1)).id : "none",
    glasses: Math.random() < 0.3 ? pick(GLASSES.slice(1, 3)).id : "none",
    headwear: Math.random() < 0.2 ? pick(HEADWEAR.slice(1)).id : "none",
    accessory: Math.random() < 0.35 ? pick(optionsFor(ACCESSORIES, age).slice(1)).id : "none",
    outfit: pick(optionsFor(OUTFITS, age)).id,
    outfitColor: pick(OUTFIT_COLORS).id,
    expression: pick(EXPRESSIONS).id,
  });
};

const P = (name: string, c: Omit<AvatarConfig, "v">) => ({ name, config: { v: 1 as const, ...c } });

/** Ready-made looks. Students see the young set first; everyone can browse both. */
export const PRESETS: Record<"young" | "grown", { name: string; config: AvatarConfig }[]> = {
  young: [
    P("Puff Power", { base: "female", age: "kid", skin: "deep", bg: "sunshine", hair: "puffs", hairColor: "black", facialHair: "none", glasses: "none", headwear: "none", accessory: "star_clips", outfit: "uniform", outfitColor: "navy", expression: "grin" }),
    P("Little Coder", { base: "male", age: "kid", skin: "brown", bg: "sky", hair: "fade", hairColor: "black", facialHair: "none", glasses: "round", headwear: "none", accessory: "headphones", outfit: "hoodie", outfitColor: "teal", expression: "smile" }),
    P("Braid Queen", { base: "female", age: "teen", skin: "ebony", bg: "lavender", hair: "braids", hairColor: "black", facialHair: "none", glasses: "none", headwear: "none", accessory: "earrings", outfit: "tee", outfitColor: "purple", expression: "smile" }),
    P("Cap Captain", { base: "male", age: "teen", skin: "honey", bg: "mint", hair: "curls", hairColor: "dark_brown", facialHair: "none", glasses: "none", headwear: "cap", accessory: "none", outfit: "hoodie", outfitColor: "coral", expression: "wink" }),
    P("Book Worm", { base: "female", age: "kid", skin: "light", bg: "peach", hair: "bob", hairColor: "auburn", facialHair: "none", glasses: "round", headwear: "none", accessory: "freckles", outfit: "sweater", outfitColor: "mustard", expression: "smile" }),
    P("Loc Legend", { base: "male", age: "teen", skin: "deep", bg: "olive", hair: "locs", hairColor: "black", facialHair: "none", glasses: "none", headwear: "none", accessory: "headphones", outfit: "tee", outfitColor: "charcoal", expression: "calm" }),
    P("Pony Pro", { base: "female", age: "teen", skin: "tan", bg: "rose", hair: "ponytail", hairColor: "brown", facialHair: "none", glasses: "none", headwear: "headband", accessory: "none", outfit: "uniform", outfitColor: "maroon", expression: "grin" }),
    P("Blue Streak", { base: "male", age: "teen", skin: "warm", bg: "night", hair: "mohawk", hairColor: "blue", facialHair: "none", glasses: "sunglasses", headwear: "none", accessory: "none", outfit: "hoodie", outfitColor: "navy", expression: "grin" }),
    P("Bow Bright", { base: "female", age: "kid", skin: "brown", bg: "sunshine", hair: "afro", hairColor: "black", facialHair: "none", glasses: "none", headwear: "none", accessory: "bow", outfit: "kaftan", outfitColor: "coral", expression: "smile" }),
    P("Future Grad", { base: "male", age: "teen", skin: "ebony", bg: "sand", hair: "cornrows", hairColor: "black", facialHair: "none", glasses: "square", headwear: "grad_cap", accessory: "none", outfit: "uniform", outfitColor: "olive", expression: "smile" }),
  ],
  grown: [
    P("The Professor", { base: "male", age: "mature", skin: "brown", bg: "olive", hair: "side_part", hairColor: "grey", facialHair: "short_beard", glasses: "square", headwear: "none", accessory: "pen", outfit: "blazer", outfitColor: "charcoal", expression: "smile" }),
    P("Gele Grace", { base: "female", age: "adult", skin: "deep", bg: "sunshine", hair: "bun", hairColor: "black", facialHair: "none", glasses: "none", headwear: "headwrap", accessory: "earrings", outfit: "kaftan", outfitColor: "teal", expression: "smile" }),
    P("Fresh Fade", { base: "male", age: "adult", skin: "ebony", bg: "sky", hair: "fade", hairColor: "black", facialHair: "full_beard", glasses: "none", headwear: "none", accessory: "none", outfit: "shirt_tie", outfitColor: "navy", expression: "calm" }),
    P("Coach Mom", { base: "female", age: "adult", skin: "honey", bg: "peach", hair: "ponytail", hairColor: "dark_brown", facialHair: "none", glasses: "none", headwear: "cap", accessory: "none", outfit: "hoodie", outfitColor: "coral", expression: "grin" }),
    P("Smooth Operator", { base: "male", age: "adult", skin: "tan", bg: "slate", hair: "bald", hairColor: "black", facialHair: "goatee", glasses: "round", headwear: "none", accessory: "none", outfit: "sweater", outfitColor: "maroon", expression: "smile" }),
    P("Locs & Lessons", { base: "female", age: "adult", skin: "brown", bg: "lavender", hair: "locs", hairColor: "dark_brown", facialHair: "none", glasses: "square", headwear: "none", accessory: "earrings", outfit: "blazer", outfitColor: "purple", expression: "smile" }),
    P("Silver Fox", { base: "male", age: "mature", skin: "light", bg: "mint", hair: "wavy", hairColor: "white", facialHair: "mustache", glasses: "none", headwear: "none", accessory: "none", outfit: "shirt_tie", outfitColor: "olive", expression: "calm" }),
    P("Afro Admin", { base: "female", age: "adult", skin: "deep", bg: "rose", hair: "afro", hairColor: "black", facialHair: "none", glasses: "none", headwear: "none", accessory: "headphones", outfit: "tee", outfitColor: "mustard", expression: "grin" }),
    P("Weekend Dad", { base: "male", age: "adult", skin: "warm", bg: "sand", hair: "curls", hairColor: "brown", facialHair: "stubble", glasses: "none", headwear: "beanie", accessory: "none", outfit: "hoodie", outfitColor: "charcoal", expression: "wink" }),
    P("Grand Mentor", { base: "female", age: "mature", skin: "ebony", bg: "night", hair: "bob", hairColor: "grey", facialHair: "none", glasses: "round", headwear: "none", accessory: "earrings", outfit: "kaftan", outfitColor: "maroon", expression: "smile" }),
  ],
};

/** Students get the young looks; parents, teachers and admins the grown-up ones. */
export const presetsForRole = (role?: Role | string | null) => (role === "student" ? PRESETS.young : PRESETS.grown);

/** Looks up an option's colour by id (falls back to the first). */
export const colorOf = <T extends { id: string; color: string }>(list: T[], id: string) => (list.find((o) => o.id === id) || list[0]).color;

/** Basic shape check for configs coming from cookies or the API. */
export const isAvatarConfig = (c: any): c is AvatarConfig =>
  Boolean(c && typeof c === "object" && c.v === 1 && typeof c.base === "string" && typeof c.age === "string" && typeof c.hair === "string");
