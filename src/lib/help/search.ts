/**
 * Role-aware lookup and ranked search over the help knowledge base.
 * Pure functions: shared by the Help Center page, the support bot and tests.
 */
import { HELP_ARTICLES, HELP_CATEGORIES } from "./knowledgeBase";
import type { HelpArticle, HelpArticleSource, HelpCategory, HelpRole } from "./types";

// ── Role views ──

/** An article as one role sees it: role-specific wording applied, `byRole` removed. */
const forRole = (a: HelpArticleSource, role: HelpRole): HelpArticle => {
  const { byRole, ...base } = a;
  const o = byRole?.[role];
  if (!o) return base as HelpArticle;
  const merged = { ...base, ...o } as HelpArticle;
  return merged;
};

const cache = new Map<HelpRole, HelpArticle[]>();

/** Every article this role can see, with its wording applied. */
export const articlesForRole = (role: HelpRole): HelpArticle[] => {
  let list = cache.get(role);
  if (!list) {
    list = HELP_ARTICLES.filter((a) => a.roles.includes(role)).map((a) => forRole(a, role));
    cache.set(role, list);
  }
  return list;
};

export const getArticle = (id: string, role: HelpRole): HelpArticle | undefined =>
  articlesForRole(role).find((a) => a.id === id);

export const categoriesForRole = (role: HelpRole) => {
  const list = articlesForRole(role);
  return HELP_CATEGORIES.map((c) => ({ ...c, count: list.filter((a) => a.category === c.id).length })).filter((c) => c.count > 0);
};

/** Related articles the role can see, falling back to others in the same category. */
export const relatedArticles = (article: HelpArticle, role: HelpRole, limit = 3): HelpArticle[] => {
  const all = articlesForRole(role);
  const picked = (article.related ?? []).map((id) => all.find((a) => a.id === id)).filter((a): a is HelpArticle => Boolean(a));
  for (const a of all) {
    if (picked.length >= limit) break;
    if (a.id !== article.id && a.category === article.category && !picked.includes(a)) picked.push(a);
  }
  return picked.slice(0, limit);
};

/** Plain text of an article (for search and snippets). */
export const articleText = (a: HelpArticle) =>
  [a.summary, ...(a.kind === "guide" ? [...a.steps, ...(a.tips ?? [])] : a.kind === "faq" ? a.answer : a.checks)].join(" ");

// ── Text normalisation ──

/** Multi-word phrases folded into one token before splitting. */
const PHRASES: Array<[RegExp, string]> = [
  [/\blog\s?in\b|\bsign\s?in\b|\blogin\b|\bsignin\b/g, " signin "],
  [/\bsign\s?up\b|\bsignup\b/g, " register "],
  [/\bview\s?only\b|\bread\s?only\b/g, " viewonly "],
  [/\bbank\s?transfer\b|\bdirect\s?transfer\b/g, " banktransfer "],
  [/\bfree\s?trial\b/g, " trial "],
  [/\bfree\s?month\b/g, " freemonth "],
  [/\bscreen\s?share\b|\bshare\s?(my\s)?screen\b/g, " screenshare "],
  [/\braise\s?(my\s)?hand\b/g, " raisehand "],
  [/\bcan ?not\b|\bcan't\b|\bcant\b|\bunable to\b|\bwon't\b|\bwont\b|\bisn't\b|\bisnt\b|\bnot working\b|\bdoesn't work\b|\bdoesnt work\b/g, " problem "],
  [/\bhow much\b/g, " price "],
];

/** Different words for the same thing, mapped to one canonical token. */
const SYNONYMS: Record<string, string> = {
  kid: "child", kids: "child", son: "child", daughter: "child", ward: "child", wards: "child", children: "child", childs: "child", pupil: "student",
  lesson: "class", lessons: "class", session: "class", sessions: "class", lecture: "class", classroom: "class", classes: "class", call: "class",
  pay: "pay", paid: "pay", paying: "pay", payment: "pay", payments: "pay", fee: "pay", fees: "pay", money: "pay", charge: "pay", charged: "pay", debited: "pay", deducted: "pay",
  cost: "price", costs: "price", prices: "price", pricing: "price", amount: "price", expensive: "price",
  plan: "plan", plans: "plan", subscription: "plan", subscriptions: "plan", package: "plan", packages: "plan", subscribe: "plan",
  renew: "renew", renewal: "renew", renewing: "renew", extend: "renew", expire: "renew", expired: "renew", expiry: "renew", expires: "renew",
  mic: "mic", microphone: "mic", mike: "mic",
  camera: "camera", webcam: "camera", cam: "camera", video: "camera",
  audio: "audio", sound: "audio", hear: "audio", volume: "audio", speaker: "audio", echo: "audio",
  homework: "assignment", assignments: "assignment", task: "assignment", tasks: "assignment", notes: "note", materials: "note", resources: "note",
  timetable: "timetable", schedule: "timetable", calendar: "timetable", time: "timetable",
  password: "password", passcode: "password", pwd: "password",
  otp: "code", pin: "code", verification: "code", verify: "code",
  notification: "alert", notifications: "alert", alerts: "alert", reminder: "alert", reminders: "alert", email: "email", emails: "email",
  receipt: "receipt", receipts: "receipt", proof: "receipt", invoice: "receipt",
  cancel: "cancel", unsubscribe: "cancel", stop: "cancel", delete: "cancel", remove: "remove",
  locked: "viewonly", restricted: "viewonly", limited: "viewonly", paused: "viewonly",
  award: "award", awards: "award", reward: "award", rewards: "award", prize: "award", discount: "award",
  join: "join", joining: "join", enter: "join", attend: "join", start: "join",
  subject: "subject", subjects: "subject", course: "subject", courses: "subject", module: "subject", modules: "subject",
  register: "register", registration: "register", signup: "register", create: "register",
  paystack: "paystack", card: "paystack", online: "paystack",
  transfer: "banktransfer", narration: "banktransfer", account_number: "banktransfer",
  approved: "review", approve: "review", review: "review", pending: "review", awaiting: "review",
  rejected: "rejected", reject: "rejected", declined: "rejected", decline: "rejected", refused: "rejected",
  profile: "profile", details: "profile",
  broken: "problem", error: "problem", issue: "problem", wrong: "problem", stuck: "problem", failed: "problem", fail: "problem", not: "problem",
};

const STOP = new Set(
  "a an the i me my we our you your is are am was were be been do does did to of in on at for with and or but it its this that these those how what why where which who can could should would will please help hi hey hello there just get got have has had some any into from about as by so if then than also yes no ok okay".split(
    " ",
  ),
);

/** Lowercase, fold phrases and synonyms, drop filler words. */
export const tokenize = (text: string): string[] => {
  let t = ` ${text.toLowerCase().replace(/[’‘]/g, "'")} `;
  for (const [re, rep] of PHRASES) t = t.replace(re, rep);
  return t
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/'/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => SYNONYMS[w] ?? stem(w))
    .filter((w) => w.length > 1 && !STOP.has(w));
};

const stem = (w: string) => {
  const s = SYNONYMS[w];
  if (s) return s;
  if (w.length > 5 && w.endsWith("ing")) return SYNONYMS[w.slice(0, -3)] ?? w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ed")) return SYNONYMS[w.slice(0, -2)] ?? w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return SYNONYMS[w.slice(0, -1)] ?? w.slice(0, -1);
  return w;
};

// ── Index & ranking ──

interface Indexed {
  article: HelpArticle;
  fields: Array<{ tokens: Set<string>; weight: number }>;
  phrases: string[];
}

const indexCache = new Map<HelpRole, { docs: Indexed[]; idf: Map<string, number> }>();

const buildIndex = (role: HelpRole) => {
  const hit = indexCache.get(role);
  if (hit) return hit;
  const docs: Indexed[] = articlesForRole(role).map((a) => ({
    article: a,
    fields: [
      { tokens: new Set(tokenize(a.title)), weight: 4 },
      { tokens: new Set(a.keywords.flatMap(tokenize)), weight: 3 },
      { tokens: new Set(tokenize(a.summary)), weight: 2 },
      { tokens: new Set(tokenize(articleText(a))), weight: 1 },
    ],
    phrases: [a.title, ...a.keywords].map((k) => ` ${tokenize(k).join(" ")} `).filter((p) => p.trim().split(" ").length > 1),
  }));
  const df = new Map<string, number>();
  for (const d of docs) {
    const all = new Set(d.fields.flatMap((f) => [...f.tokens]));
    for (const t of all) df.set(t, (df.get(t) ?? 0) + 1);
  }
  const idf = new Map<string, number>();
  for (const [t, n] of df) idf.set(t, Math.log(1 + docs.length / n));
  const built = { docs, idf };
  indexCache.set(role, built);
  return built;
};

export interface SearchHit {
  article: HelpArticle;
  score: number;
}

/**
 * Ranked articles for a query. Scores reward words found in the title and keywords most,
 * rarer words more than common ones, and whole keyword phrases (e.g. "free trial").
 */
export const searchHelp = (
  query: string,
  role: HelpRole,
  opts: { category?: HelpCategory; limit?: number; minScore?: number } = {},
): SearchHit[] => {
  const q = [...new Set(tokenize(query))];
  if (!q.length) return [];
  const { docs, idf } = buildIndex(role);
  const qJoined = ` ${tokenize(query).join(" ")} `;
  const hits: SearchHit[] = [];
  for (const d of docs) {
    if (opts.category && d.article.category !== opts.category) continue;
    let score = 0;
    let matched = 0;
    for (const t of q) {
      const w = Math.max(0, ...d.fields.filter((f) => f.tokens.has(t)).map((f) => f.weight));
      if (w) {
        matched++;
        score += w * (idf.get(t) ?? 1);
      }
    }
    if (!matched) continue;
    for (const p of d.phrases) if (qJoined.includes(p)) score += 6;
    // Favour articles that cover more of the question.
    score *= 0.6 + 0.4 * (matched / q.length);
    // A "problem" question leans towards troubleshooters.
    if (q.includes("problem") && d.article.kind === "troubleshoot") score *= 1.25;
    hits.push({ article: d.article, score });
  }
  return hits
    .filter((h) => h.score >= (opts.minScore ?? 0))
    .sort((a, b) => b.score - a.score)
    .slice(0, opts.limit ?? 20);
};
