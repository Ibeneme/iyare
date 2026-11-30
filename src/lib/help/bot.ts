/**
 * The support bot's brain. Pure TypeScript: it takes the user's message plus live facts the
 * widget already has (plans, payment methods, the parent's children) and returns a structured
 * reply. No network calls and no AI service: every answer comes from the knowledge base or
 * from real app data, so it can't invent policies.
 */
import { PATHS } from "../../routes/paths";
import { SUBJECT_CATEGORIES } from "../../Landing/Subjects/subjectCatalog";
import { articlesForRole, getArticle, relatedArticles, searchHelp, tokenize } from "./search";
import type { HelpArticle, HelpLink, HelpRole } from "./types";

// ── Facts the widget passes in (all optional: the bot says so when it doesn't know) ──

export interface PlanFact {
  name: string;
  prices: Partial<Record<"NGN" | "USD", number>>;
  durationDays?: number;
}

export interface ChildFact {
  name: string;
  /** Access reason from the server: trial, paid, grace, expiry_grace, lapsed, trial_ended… */
  status: string;
  readOnly: boolean;
  until?: string | null;
  daysLeft?: number | null;
  needsRenewal?: boolean;
}

export interface BotFacts {
  plans?: PlanFact[] | null;
  paymentMethods?: { paystack: boolean; bankTransfer: boolean } | null;
  children?: ChildFact[] | null;
}

export interface BotContext {
  role: HelpRole;
  firstName?: string;
  facts?: BotFacts;
}

// ── Reply shape ──

export interface BotReply {
  /** Paragraphs. */
  text: string[];
  steps?: string[];
  tips?: string[];
  /** Buttons that open a page in the app. */
  links?: HelpLink[];
  /** "You might also want…" article suggestions. */
  suggestions?: Array<{ id: string; title: string }>;
  /** Quick replies to show under the message. */
  chips?: string[];
  /** The article this answer came from (used for feedback and the WhatsApp hand-off). */
  articleId?: string;
  articleTitle?: string;
  /** A guided troubleshooter in progress: show "That fixed it" / "Still not working". */
  flow?: { articleId: string; step: number; total: number };
  /** Ask "Did this answer your question?". */
  askFeedback?: boolean;
  /** Show the WhatsApp hand-off prominently. */
  escalate?: boolean;
}

// ── Quick prompts per role ──

export const QUICK_PROMPTS: Record<HelpRole, string[]> = {
  parent: [
    "How do I add a child?",
    "My child can't join their class",
    "How do I pay by bank transfer?",
    "What plans do you offer?",
    "When does my child's trial end?",
    "I paid but it isn't showing",
    "How do I sign in with a PIN?",
    "How do I change my username?",
    "How do Ranks & Badges work?",
  ],
  student: [
    "How do I join my live class?",
    "My camera or mic isn't working",
    "When is my next class?",
    "Where is my homework?",
    "I can't sign in",
    "What does View only mean?",
    "How do I sign in with a PIN?",
    "How do I set my username?",
    "How do I earn badges?",
    "How do I turn Teen Mode on or off?",
    "Where can I see all my ranks and badges?",
    "How do I practise coding?",
  ],
};

// ── Helpers ──

const money = (amount: number, currency: "NGN" | "USD") =>
  new Intl.NumberFormat(currency === "USD" ? "en-US" : "en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);

const longDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });
};

const STATUS_WORDS: Record<string, string> = {
  trial: "on the free trial",
  paid: "paid up",
  grace: "on extra time from the school",
  expiry_grace: "in the grace period after their plan ended",
  lapsed: "on View only (access has ended)",
  trial_ended: "on View only (the free trial has ended)",
  read_only: "on View only",
};

const has = (tokens: string[], ...words: string[]) => words.some((w) => tokens.includes(w));
const norm = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ")} `;

const suggestionsFor = (a: HelpArticle, role: HelpRole) => relatedArticles(a, role).map((r) => ({ id: r.id, title: r.title }));

/** An article turned into a chat answer. Troubleshooters start their first check. */
export const replyFromArticle = (a: HelpArticle, role: HelpRole, intro?: string): BotReply => {
  if (a.kind === "troubleshoot") return startFlow(a, role, intro);
  const base: BotReply = {
    text: [intro, a.summary].filter((x): x is string => Boolean(x)),
    links: a.links,
    suggestions: suggestionsFor(a, role),
    articleId: a.id,
    articleTitle: a.title,
    askFeedback: true,
  };
  if (a.kind === "guide") return { ...base, steps: a.steps, tips: a.tips };
  // FAQ: the summary already opens the answer, so show the full paragraphs after it.
  return { ...base, text: [...base.text.slice(0, intro ? 1 : 0), ...a.answer] };
};

const startFlow = (a: HelpArticle & { kind: "troubleshoot" }, role: HelpRole, intro?: string): BotReply => ({
  text: [intro ?? a.summary, `Step 1 of ${a.checks.length}: ${a.checks[0]}`],
  links: a.links,
  articleId: a.id,
  articleTitle: a.title,
  flow: { articleId: a.id, step: 0, total: a.checks.length },
  suggestions: suggestionsFor(a, role),
});

/** Next step of a troubleshooter after "That fixed it" / "Still not working". */
export const continueFlow = (articleId: string, step: number, outcome: "fixed" | "not_fixed", role: HelpRole): BotReply => {
  const a = getArticle(articleId, role);
  if (!a || a.kind !== "troubleshoot") return fallback(role);
  if (outcome === "fixed") {
    return { text: ["Great, glad that sorted it! Anything else I can help with?"], chips: QUICK_PROMPTS[role].slice(0, 3), articleId, articleTitle: a.title };
  }
  const next = step + 1;
  if (next < a.checks.length) {
    return {
      text: [`Let's try the next thing. Step ${next + 1} of ${a.checks.length}: ${a.checks[next]}`],
      flow: { articleId, step: next, total: a.checks.length },
      articleId,
      articleTitle: a.title,
    };
  }
  return {
    text: [
      "Sorry, that didn't fix it. You've tried everything I know for this one.",
      "Our team can look at your account directly. Tap below to chat with us on WhatsApp; I'll include what you've already tried.",
    ],
    articleId,
    articleTitle: a.title,
    escalate: true,
  };
};

const fallback = (role: HelpRole): BotReply => ({
  text: [
    "I'm not sure about that one yet. Try asking in a different way, or pick one of these common questions.",
    "If it's urgent or about your account, our team can help on WhatsApp.",
  ],
  chips: QUICK_PROMPTS[role].slice(0, 4),
  links: [{ label: "Browse the Help Center", to: PATHS.help }],
  escalate: true,
});

// ── Live-data answers ──

const plansReply = (ctx: BotContext): BotReply => {
  const plans = ctx.facts?.plans;
  const links = [{ label: "Open Payments", to: PATHS.transactions }];
  if (!plans) return { text: ["Let me check the latest plans… Open Payments to see them with up-to-date prices."], links, askFeedback: true };
  if (!plans.length) return { text: ["There are no plans available to buy right now. Please check back soon, or message us on WhatsApp."], links, escalate: true };
  const lines = plans.map((p) => {
    const price = (["NGN", "USD"] as const).filter((c) => p.prices[c]).map((c) => money(p.prices[c] as number, c)).join(" or ");
    return `${p.name}: ${price}${p.durationDays ? ` (${p.durationDays} days)` : ""}, per child.`;
  });
  return {
    text: ["These are the current plans:"],
    steps: lines,
    tips: ["Each plan covers live classes for one child. Tick several children to pay for them together."],
    links,
    suggestions: [
      { id: "parent-pay-paystack", title: "Pay with Paystack" },
      { id: "parent-pay-transfer", title: "Pay by direct bank transfer" },
    ],
    askFeedback: true,
  };
};

const methodsReply = (ctx: BotContext): BotReply => {
  const m = ctx.facts?.paymentMethods;
  if (!m) return replyFromArticle(getArticle("payment-methods", "parent")!, "parent");
  const on = [m.paystack && "Paystack (card or bank, confirmed instantly)", m.bankTransfer && "direct bank transfer (upload your receipt for review)"].filter(Boolean) as string[];
  return {
    text: [on.length === 2 ? `You can pay with ${on[0]}, or by ${on[1]}.` : on.length ? `Right now you can pay by ${on[0]}.` : "Online payment isn't available right now, so please message us on WhatsApp."],
    tips: ["Plans can be paid in naira (NGN) or US dollars (USD)."],
    links: [
      { label: "Open Payments", to: PATHS.transactions },
      ...(m.bankTransfer ? [{ label: "Open Bank transfer", to: PATHS.bankTransfer }] : []),
    ],
    suggestions: [
      ...(m.paystack ? [{ id: "parent-pay-paystack", title: "Pay with Paystack" }] : []),
      ...(m.bankTransfer ? [{ id: "parent-pay-transfer", title: "Pay by direct bank transfer" }] : []),
    ],
    askFeedback: true,
    escalate: on.length === 0,
  };
};

const childrenReply = (ctx: BotContext): BotReply => {
  const kids = ctx.facts?.children;
  const links = [{ label: "Open My children", to: PATHS.wards }];
  if (!kids) return { text: ["Open My children to see each child's status and the date their trial or plan ends."], links, askFeedback: true };
  if (!kids.length) {
    return {
      text: ["You haven't added a child yet. Adding a child starts their free trial straight away."],
      links: [{ label: "Add a child", to: PATHS.wardNew }],
      suggestions: [{ id: "parent-add-child", title: "Add a child" }],
      askFeedback: true,
    };
  }
  const lines = kids.map((k) => {
    const state = STATUS_WORDS[k.status] ?? (k.readOnly ? "on View only" : "active");
    const when = k.until ? `${k.status === "trial" ? "trial ends" : "access until"} ${longDate(k.until)}` : "";
    const left = typeof k.daysLeft === "number" && k.daysLeft >= 0 && !k.readOnly ? ` (${k.daysLeft} day${k.daysLeft === 1 ? "" : "s"} left)` : "";
    return `${k.name}: ${state}${when ? `, ${when}` : ""}${left}.`;
  });
  const needs = kids.filter((k) => k.readOnly || k.needsRenewal);
  return {
    text: ["Here's where each child stands:"],
    steps: lines,
    tips: needs.length ? ["You can renew on the Payments page. Children within 7 weeks of their end date can be renewed early."] : undefined,
    links: needs.length ? [...links, { label: "Open Payments", to: PATHS.transactions }] : links,
    askFeedback: true,
  };
};

const subjectsReply = (role: HelpRole): BotReply => ({
  text: ["These are the subject groups we teach:"],
  steps: SUBJECT_CATEGORIES.map((c) => `${c.title}: ${c.items.join(", ")}.`),
  tips: [
    role === "parent"
      ? "Choose your child's subjects in My children (Edit on their card). Subjects shown depend on the class you pick."
      : "Open Subjects to see the subjects you're enrolled in and who teaches them.",
  ],
  links: [role === "parent" ? { label: "Open My children", to: PATHS.wards } : { label: "Open Subjects", to: PATHS.subjects }],
  askFeedback: true,
});

// ── Intent detection ──

const GREETING = /^\s*(hi|hello|hey|hiya|good (morning|afternoon|evening)|yo|howdy)\b[\s!.]*$/i;
const THANKS = /\b(thanks|thank you|thx|cheers|ok thanks|that helped|great|perfect)\b/i;
const HUMAN = /\b(human|agent|real person|someone|somebody|customer (care|service)|support team|talk to (you|someone|a person)|whatsapp|call me|phone number|contact (you|support)|speak (to|with))\b/i;

/** The bot's answer to a free-text message. */
export const respond = (input: string, ctx: BotContext): BotReply => {
  const { role } = ctx;
  const raw = input.trim();
  if (!raw) return { text: ["Ask me anything about Yare Height, or pick a question below."], chips: QUICK_PROMPTS[role] };

  if (GREETING.test(raw)) {
    return {
      text: [`Hi${ctx.firstName ? ` ${ctx.firstName}` : ""}! I can help with ${role === "parent" ? "your children, classes and payments" : "classes, your timetable and homework"}. What do you need?`],
      chips: QUICK_PROMPTS[role],
    };
  }
  if (HUMAN.test(raw)) {
    return {
      text: ["Of course. Tap below to chat with our team on WhatsApp. I'll include your question so you don't have to repeat it."],
      escalate: true,
    };
  }
  if (THANKS.test(raw) && raw.split(/\s+/).length <= 4) {
    return { text: ["You're welcome! Anything else?"], chips: QUICK_PROMPTS[role].slice(0, 3) };
  }

  const t = tokenize(raw);
  const n = norm(raw);

  // Money questions: parents get live data; students are pointed to their parent, never prices.
  const aboutPrice = has(t, "price") || / (plans?|packages?|subscriptions?) (do you|you) (offer|have)/.test(n);
  const aboutMethods = / (how (can|do) i pay|ways? to pay|payment (methods?|options?)|pay with|can i pay)/.test(n);
  if (role === "student" && (aboutPrice || aboutMethods || has(t, "pay"))) {
    return {
      text: [
        "Your parent or guardian looks after your account from their own dashboard, so they're the best person to ask about that.",
        "If your account says View only, let them know so they can sort it out.",
      ],
      suggestions: [{ id: "view-only", title: "What does View only mean?" }],
      askFeedback: true,
    };
  }
  if (role === "parent" && aboutPrice) return plansReply(ctx);
  if (role === "parent" && aboutMethods && !has(t, "banktransfer", "paystack", "receipt")) return methodsReply(ctx);

  // "When does my child's trial end?", "is my son's subscription active?", "how many days left"
  if (
    role === "parent" &&
    (/ (trial|access|subscription|plan) (end|ends|ending|expire|expires|active|over|left)/.test(n) ||
      / (days|time) left /.test(n) ||
      / (status of|status for) (my )?(child|children|kids?|son|daughter)/.test(n) ||
      / (my )?(child|children|kids?|son|daughter)('?s)? (status|access|trial|subscription)/.test(n))
  ) {
    return childrenReply(ctx);
  }

  // "What subjects do you teach?"
  if (/ (what|which) (subjects|courses)/.test(n) || / subjects (do you|you) (offer|teach|have)/.test(n)) return subjectsReply(role);

  // Knowledge base.
  const hits = searchHelp(raw, role, { limit: 4 });
  const top = hits[0];
  if (!top || top.score < 3) return fallback(role);

  const second = hits[1];
  const confident = !second || top.score >= second.score * 1.25;
  const reply = replyFromArticle(top.article, role, confident ? undefined : `Here's what I found for "${raw.length > 60 ? `${raw.slice(0, 57)}…` : raw}":`);
  if (!confident) {
    const others = hits.slice(1, 3).map((h) => ({ id: h.article.id, title: h.article.title }));
    reply.suggestions = [...others, ...(reply.suggestions ?? []).filter((s) => !others.some((o) => o.id === s.id))].slice(0, 3);
  }
  return reply;
};

/** Reply when the user picks a suggested article. */
export const respondWithArticle = (articleId: string, role: HelpRole): BotReply => {
  const a = getArticle(articleId, role);
  return a ? replyFromArticle(a, role) : fallback(role);
};

/** Reply after "No, that didn't help". */
export const notHelpful = (role: HelpRole, articleId?: string): BotReply => {
  const a = articleId ? getArticle(articleId, role) : undefined;
  const others = a ? relatedArticles(a, role, 2).map((r) => ({ id: r.id, title: r.title })) : [];
  return {
    text: [
      "Sorry about that. You can try one of these, or chat with our team on WhatsApp and we'll sort it out with you.",
    ],
    suggestions: others.length ? others : undefined,
    escalate: true,
  };
};

/** Total articles available to a role (shown in the widget header). */
export const articleCount = (role: HelpRole) => articlesForRole(role).length;
