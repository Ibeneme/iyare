/**
 * Help Center & support bot content model. Plain data (no React), so the same knowledge base
 * powers the Help Center page, the chat bot and its tests.
 */

/** Help is written for the two family-facing account types. */
export type HelpRole = "parent" | "student";

export type HelpCategory =
  | "getting-started"
  | "classes"
  | "schedule"
  | "learning"
  | "children"
  | "payments"
  | "account"
  | "troubleshooting";

/** A link into the app, rendered as a button. */
export interface HelpLink {
  label: string;
  to: string;
}

interface ArticleBase {
  id: string;
  title: string;
  /** One-line answer shown in lists and as the bot's opening sentence. */
  summary: string;
  roles: HelpRole[];
  category: HelpCategory;
  /** Extra words people use for this topic (synonyms, misspellings, phrasing). */
  keywords: string[];
  links?: HelpLink[];
  /** Other article ids to suggest next. */
  related?: string[];
}

/** Step-by-step how-to. */
export interface HelpGuide extends ArticleBase {
  kind: "guide";
  steps: string[];
  tips?: string[];
}

/** Question with a short answer. */
export interface HelpFaq extends ArticleBase {
  kind: "faq";
  /** Paragraphs. */
  answer: string[];
}

/** Guided fix: the bot walks through `checks` one at a time, then offers WhatsApp. */
export interface HelpTroubleshooter extends ArticleBase {
  kind: "troubleshoot";
  checks: string[];
}

export type HelpArticle = HelpGuide | HelpFaq | HelpTroubleshooter;

/**
 * Role-specific wording. Articles are written once; where the parent and student versions
 * differ, `byRole` replaces those fields for that role.
 */
export interface ArticleOverride {
  title?: string;
  summary?: string;
  steps?: string[];
  tips?: string[];
  answer?: string[];
  checks?: string[];
  links?: HelpLink[];
}

export type HelpArticleSource = HelpArticle & { byRole?: Partial<Record<HelpRole, ArticleOverride>> };

export interface HelpCategoryInfo {
  id: HelpCategory;
  label: string;
  description: string;
}
