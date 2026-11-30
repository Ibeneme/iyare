/**
 * SEO metadata for every route, in one place.
 *
 * - In the browser, <RouteSEO /> (mounted once in App.tsx) applies this on every navigation.
 * - At build time, the seoPrerender Vite plugin (vite-plugins/seoPrerender.ts) reads the same
 *   data and writes a static HTML file per public route, so WhatsApp, Facebook, X, LinkedIn
 *   and iMessage (which do not run JavaScript) get each page's own title, description and image.
 *
 * Add new routes to ROUTE_SEO. Anything not listed falls back to a private (noindex) default.
 * Keep this file free of React/DOM imports: it is also loaded by Node during the build.
 */
import { activeRoles } from "../Landing/Careers/openRoles";

// ── Site-wide constants ──

export const SITE_NAME = "Yare Height Learning Hub";
export const SITE_SHORT_NAME = "Yare Height";

/** Production origin for canonical and og:url. Override per environment with VITE_SITE_URL. */
const ENV_SITE_URL = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_SITE_URL;
export const SITE_URL = (ENV_SITE_URL || "https://www.yareheight.com").replace(/\/+$/, "");

/** public/logo.png: favicon source and the Organization logo in structured data. */
export const LOGO_PATH = "/logo.png";
export const LOGO_SIZE = { width: 1252, height: 1252 };

/** Default 1200x630 share card (public/og-image.png); pages can set their own in public/og/. */
export const OG_IMAGE_PATH = "/og-image.png";
export const OG_IMAGE_SIZE = { width: 1200, height: 630 };
/** Alt text for /og-image.png: it says what the card shows (logo, name and tagline). */
export const DEFAULT_IMAGE_ALT =
  "Yare Height Learning Hub logo and title: live lessons with verified teachers, plus WAEC, JAMB and BECE prep";
const CAREERS_IMAGE_ALT = "Yare Height Learning Hub logo with the words: We're hiring. Teach and build with us";

export const THEME_COLOR = "#023009"; // --lp-green-deep in index.css
export const LOCALE = "en_NG";
export const LANGUAGE = "en-NG";
/** X/Twitter handle for twitter:site. Set to "" to omit. */
export const TWITTER_HANDLE = "@yareheight";

export const DEFAULT_DESCRIPTION =
  "Live online classes for primary and secondary students, taught in small groups by verified teachers. " +
  "Prepare for WAEC, JAMB and BECE, learn Nigerian languages, and let parents track progress from any device.";

export const DEFAULT_KEYWORDS = [
  "online school Nigeria",
  "online classes for kids",
  "live online tutoring",
  "WAEC preparation",
  "JAMB preparation",
  "BECE preparation",
  "primary school lessons online",
  "secondary school lessons online",
  "Yoruba Igbo Hausa lessons",
  "Yare Height",
];

// ── Per-route metadata ──

type Params = Record<string, string | undefined>;
type ChangeFreq = "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";

export type PageKind = "home" | "about" | "subjects" | "pricing" | "plans" | "careers" | "careerRole" | "legal" | "auth" | "app";

export interface RouteMeta {
  /** Page name; the site name is appended ("Pricing Plans | Yare Height Learning Hub"). */
  title: string | ((p: Params) => string);
  description?: string | ((p: Params) => string);
  keywords?: string[];
  /** Share image under public/ (1200x630). Defaults to /og-image.png. */
  image?: string | ((p: Params) => string);
  /** og:image:alt / twitter:image:alt: describe what the card shows. */
  imageAlt?: string | ((p: Params) => string);
  /** Short name in breadcrumbs. Defaults to the title. */
  crumb?: string;
  /** Private, signed-in or utility pages: noindex, nofollow. */
  noIndex?: boolean | ((p: Params) => boolean);
  ogType?: "website" | "article";
  /** Which structured data to add on top of the site-wide Organization + WebSite. */
  kind?: PageKind;
  /** Sitemap hints (public pages only). */
  changefreq?: ChangeFreq;
  priority?: number;
  /** Source folders whose last git commit becomes the sitemap <lastmod>. */
  sources?: string[];
}

export interface ResolvedMeta {
  title: string;
  description: string;
  keywords: string[];
  noIndex: boolean;
  ogType: "website" | "article";
  image: string;
  imageAlt: string;
  imageSize: { width: number; height: number } | null;
  kind: PageKind;
  /** Path used for canonical / og:url (query and hash removed, no trailing slash). */
  path: string;
  params: Params;
  /** Home → … → this page, as [label, path] pairs. */
  breadcrumbs: Array<[string, string]>;
}

const cap = (s?: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
const PEOPLE: Record<string, string> = { student: "Students", teacher: "Teachers", parent: "Parents", admin: "Admins" };
const people = (p: Params) => PEOPLE[p.userType ?? ""] ?? "People";
const person = (p: Params) => (p.userType ? cap(p.userType) : "Person");
const roleById = (id?: string) => activeRoles().find((r) => r.id === id);

const PRIVATE = "Your private Yare Height dashboard.";

/**
 * Patterns use the same syntax as routes/paths.ts (":param", ":param?").
 * More specific patterns must come before ones that could also match the same URL.
 */
export const ROUTE_SEO: Array<[pattern: string, meta: RouteMeta]> = [
  // ── Public: fully indexable ──
  ["/", {
    title: "Live Online Classes for Every Student",
    crumb: "Home",
    description: DEFAULT_DESCRIPTION,
    kind: "home",
    changefreq: "weekly", priority: 1.0,
    sources: ["src/Landing/Home", "src/Landing/Layout"],
  }],
  ["/about", {
    title: "About Us",
    description:
      "Why Yare Height exists: safe, joyful, structured online learning rooted in our culture, with no traffic jams and no lost school days.",
    keywords: ["about Yare Height", "online learning hub Nigeria", "African online school"],
    image: "/og/about.png",
    imageAlt: "Yare Height Learning Hub logo with the words: About us. Learning built for your home",
    kind: "about",
    changefreq: "monthly", priority: 0.8,
    sources: ["src/Landing/About"],
  }],
  ["/subjects", {
    title: "Subjects",
    description:
      "Explore subjects from English and Mathematics to sciences, French and Nigerian languages, with exam prep for WAEC, JAMB and BECE.",
    keywords: ["online subjects", "English and Maths lessons", "WAEC subjects", "Yoruba lessons", "French lessons for kids"],
    image: "/og/subjects.png",
    imageAlt: "Yare Height Learning Hub logo with the words: Maths, English, sciences, languages and coding, with WAEC, JAMB and BECE prep",
    kind: "subjects",
    changefreq: "monthly", priority: 0.9,
    sources: ["src/Landing/Subjects"],
  }],
  ["/pricing", {
    title: "Pricing Plans",
    crumb: "Pricing",
    description:
      "Simple monthly and term plans for live online classes. Pay in naira or dollars and enroll one child or the whole family.",
    keywords: ["online class pricing", "tutoring fees Nigeria", "school subscription plans"],
    image: "/og/pricing.png",
    imageAlt: "Yare Height Learning Hub logo with the words: Simple plans for every family. Monthly or termly, in naira or dollars",
    kind: "pricing",
    changefreq: "weekly", priority: 0.9,
    sources: ["src/Landing/Pricing"],
  }],
  ["/plans", {
    title: "Choose a Plan",
    crumb: "Plans",
    description: "Compare Yare Height learning plans and pick the one that fits your child's schedule and goals.",
    keywords: ["learning plans", "online tutoring plans"],
    image: "/og/plans.png",
    imageAlt: "Yare Height Learning Hub logo with the words: Choose your learning plan",
    kind: "plans",
    changefreq: "weekly", priority: 0.7,
    sources: ["src/Landing/Pricing"],
  }],
  ["/careers/:jobId", {
    title: (p) => roleById(p.jobId)?.title ?? "Role Not Found",
    description: (p) => {
      const r = roleById(p.jobId);
      return r ? `${r.type} ${r.department.toLowerCase()} role, ${r.location.label}. ${r.description}` : "This role is no longer open.";
    },
    keywords: ["Yare Height jobs", "education jobs Nigeria", "remote jobs Nigeria"],
    image: (p) => roleById(p.jobId)?.ogImage ?? "/og/careers.png",
    imageAlt: (p) => {
      const r = roleById(p.jobId);
      return r?.ogImage ? `Yare Height Learning Hub logo with the words: We're hiring. ${r.title}, ${r.location.label}` : CAREERS_IMAGE_ALT;
    },
    noIndex: (p) => !roleById(p.jobId),
    kind: "careerRole",
    changefreq: "weekly", priority: 0.6,
    sources: ["src/Landing/Careers"],
  }],
  ["/careers", {
    title: "Careers: Teach With Us",
    crumb: "Careers",
    description: "Join Yare Height as a teacher or team member and help children across Africa and the diaspora learn with confidence.",
    keywords: ["online teaching jobs Nigeria", "remote teacher jobs", "Yare Height careers"],
    image: "/og/careers.png",
    imageAlt: CAREERS_IMAGE_ALT,
    kind: "careers",
    changefreq: "weekly", priority: 0.7,
    sources: ["src/Landing/Careers"],
  }],
  ["/privacy", {
    title: "Privacy Policy",
    description: "How Yare Height collects, uses and protects the personal information of students, parents and teachers.",
    image: "/og/privacy.png",
    imageAlt: "Yare Height Learning Hub logo with the words: Privacy policy. Your family's data, kept safe",
    kind: "legal",
    changefreq: "yearly", priority: 0.3,
    sources: ["src/Landing/Legal/PrivacyPolicyPage.tsx"],
  }],
  ["/terms", {
    title: "Terms & Conditions",
    crumb: "Terms",
    description: "The rules for using Yare Height's online classes, payments and learning tools.",
    image: "/og/terms.png",
    imageAlt: "Yare Height Learning Hub logo with the words: Terms and Conditions",
    kind: "legal",
    changefreq: "yearly", priority: 0.3,
    sources: ["src/Landing/Legal/TermsPage.tsx"],
  }],

  // ── Auth & utility: reachable but not worth indexing ──
  ["/sign-in", { title: "Sign In", description: "Sign in to your Yare Height account.", noIndex: true, kind: "auth" }],
  ["/register", { title: "Create Account", description: "Create a Yare Height account for your family in minutes.", noIndex: true, kind: "auth" }],
  ["/admin-sign-in", { title: "Admin Sign In", description: "Staff sign-in for Yare Height.", noIndex: true, kind: "auth" }],
  ["/forgot-password", { title: "Reset Password", description: "Reset your Yare Height password.", noIndex: true, kind: "auth" }],
  ["/account-setup", { title: "Account Setup", description: "Finish setting up your Yare Height account.", noIndex: true, kind: "auth" }],
  ["/verify-payment", { title: "Confirming Payment", description: "Confirming your Yare Height payment.", noIndex: true, kind: "auth" }],

  // ── Signed-in app: private ──
  ["/app/subjects/:id/classes/:classId/edit", { title: "Edit Class Schedule", noIndex: true }],
  ["/app/subjects/:id/classes/new", { title: "Schedule a Class", noIndex: true }],
  ["/app/subjects/:id", { title: "Subject Details", noIndex: true }],
  ["/app/subjects", { title: "Subjects", noIndex: true }],
  ["/app/enrolled", { title: "My Courses", noIndex: true }],
  ["/app/classes/:id", { title: "Class Details", noIndex: true }],
  ["/app/classes", { title: "Classes", noIndex: true }],
  ["/app/manage/classes/new/class", { title: "New Class", noIndex: true }],
  ["/app/manage/classes/edit/:id", { title: "Edit Class", noIndex: true }],
  ["/app/manage/classes/:filter?", { title: "Manage Classes", noIndex: true }],
  ["/app/live/:classId/:classTitle/:subject", { title: (p) => (p.classTitle ? `Live: ${p.classTitle}` : "Live Class"), noIndex: true }],
  ["/app/timetable", { title: "Timetable", noIndex: true }],
  ["/app/assignments", { title: "Assignments", noIndex: true }],
  ["/app/grades/new", { title: "New Grade", noIndex: true }],
  ["/app/grades/:id/edit", { title: "Edit Grade", noIndex: true }],
  ["/app/grades", { title: "Grades", noIndex: true }],
  ["/app/fees", { title: "Lesson Fees", noIndex: true }],
  ["/app/subscriptions/history", { title: "Subscription History", noIndex: true }],
  ["/app/subscriptions/:studentId?", { title: "Subscriptions", noIndex: true }],
  ["/app/payment-status", { title: "Payment Status", noIndex: true }],
  ["/app/notifications/preferences", { title: "Notification Preferences", noIndex: true }],
  ["/app/notifications", { title: "Notifications", noIndex: true }],
  ["/app/awards/new", { title: "New Award", noIndex: true }],
  ["/app/awards/:id/edit", { title: "Edit Award", noIndex: true }],
  ["/app/awards", { title: "Awards", noIndex: true }],
  ["/app/reports", { title: "Reports", noIndex: true }],
  ["/app/users/:userType/:filter?", { title: people, noIndex: true }],
  ["/app/user/:userType/:id", { title: (p) => `${person(p)} Details`, noIndex: true }],
  ["/app/people/:userType/new", { title: (p) => `New ${person(p)}`, noIndex: true }],
  ["/app/people/:userType/:id/edit", { title: (p) => `Edit ${person(p)}`, noIndex: true }],
  ["/app/profile/edit", { title: "Edit Profile", noIndex: true }],
  ["/app/profile", { title: "My Profile", noIndex: true }],
  ["/app/students/new", { title: "Add a Student", noIndex: true }],
  ["/app/guide", { title: "Parent Guide", noIndex: true }],
  ["/app/help", { title: "Help Center", noIndex: true }],
  ["/app/settings", { title: "Settings", noIndex: true }],
  ["/app/tasks/tracker", { title: "Task Tracker", noIndex: true }],
  ["/app/tasks", { title: "Tasks", noIndex: true }],
  ["/app/wards/new", { title: "Add a Child", noIndex: true }],
  ["/app/wards", { title: "My Children", noIndex: true }],
  ["/app/account", { title: "Account", noIndex: true }],
  ["/app/transactions", { title: "Payments", noIndex: true }],
  ["/app/bank-transfer", { title: "Pay by Bank Transfer", noIndex: true }],
  ["/app/admin/pricing", { title: "Pricing Admin", noIndex: true }],
  ["/app/admin/announcements", { title: "Announcements", noIndex: true }],
  ["/app/admin/access", { title: "Access & Free Trial", noIndex: true }],
  ["/app/admin/super", { title: "Super Admin", noIndex: true }],
  ["/app/admin/bank-accounts", { title: "Bank Accounts", noIndex: true }],
  ["/app/admin/payment-approvals", { title: "Payment Approvals", noIndex: true }],
];

// ── Matching ──

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Turns "/app/users/:userType/:filter?" into a regex with named groups. */
const compile = (pattern: string) => {
  const src = pattern
    .split("/")
    .filter(Boolean)
    .map((seg) => {
      const m = /^:(\w+)(\?)?$/.exec(seg);
      if (!m) return `/${escape(seg)}`;
      return m[2] ? `(?:/(?<${m[1]}>[^/]+))?` : `/(?<${m[1]}>[^/]+)`;
    })
    .join("");
  return new RegExp(`^${src || "/"}/?$`, "i");
};

const COMPILED = ROUTE_SEO.map(([pattern, meta]) => ({ pattern, re: compile(pattern), meta }));

const decode = (v?: string) => {
  if (v === undefined) return undefined;
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
};

/**
 * Canonical form of a path: no query/hash, no duplicate slashes, no trailing slash (except "/").
 * Used for canonical URLs, og:url, the sitemap and pre-rendered file names alike.
 */
export const cleanPath = (pathname: string) => {
  const p = (pathname.split(/[?#]/)[0] || "/").replace(/\/{2,}/g, "/");
  return p.length > 1 ? p.replace(/\/+$/, "") : "/";
};

const match = (path: string) => {
  for (const c of COMPILED) {
    const m = c.re.exec(path);
    if (!m) continue;
    const params: Params = {};
    for (const [k, v] of Object.entries(m.groups ?? {})) params[k] = decode(v);
    return { ...c, params };
  }
  return null;
};

const titleOf = (meta: RouteMeta, params: Params) => (typeof meta.title === "function" ? meta.title(params) : meta.title);
const crumbOf = (path: string) => {
  const m = match(path);
  return m ? m.meta.crumb ?? titleOf(m.meta, m.params) : null;
};

/** Home → each matching ancestor → this page. Public pages only. */
const breadcrumbsFor = (path: string, ownLabel: string): Array<[string, string]> => {
  if (path === "/") return [["Home", "/"]];
  const trail: Array<[string, string]> = [["Home", "/"]];
  const segs = path.split("/").filter(Boolean);
  for (let i = 1; i < segs.length; i++) {
    const ancestor = "/" + segs.slice(0, i).join("/");
    const label = crumbOf(ancestor);
    if (label) trail.push([label, ancestor]);
  }
  trail.push([ownLabel, path]);
  return trail;
};

/** Metadata for a URL. Unknown paths (404s) and anything under /app are never indexed. */
export const resolveRouteMeta = (pathname: string): ResolvedMeta => {
  const path = cleanPath(pathname);
  const m = match(path);
  if (!m) {
    const inApp = path.startsWith("/app");
    return {
      title: inApp ? "Dashboard" : "Page Not Found",
      description: inApp ? PRIVATE : DEFAULT_DESCRIPTION,
      keywords: DEFAULT_KEYWORDS,
      noIndex: true,
      ogType: "website",
      image: OG_IMAGE_PATH,
      imageAlt: DEFAULT_IMAGE_ALT,
      imageSize: OG_IMAGE_SIZE,
      kind: inApp ? "app" : "auth",
      path,
      params: {},
      breadcrumbs: [],
    };
  }
  const { meta, params } = m;
  const title = titleOf(meta, params);
  const noIndex = (typeof meta.noIndex === "function" ? meta.noIndex(params) : Boolean(meta.noIndex)) || path.startsWith("/app");
  const description =
    (typeof meta.description === "function" ? meta.description(params) : meta.description) ?? (noIndex ? PRIVATE : DEFAULT_DESCRIPTION);
  return {
    title,
    description,
    keywords: [...(meta.keywords ?? []), ...DEFAULT_KEYWORDS],
    noIndex,
    ogType: meta.ogType ?? "website",
    // A page without its own card inherits /og-image.png and that card's alt text.
    image: (typeof meta.image === "function" ? meta.image(params) : meta.image) ?? OG_IMAGE_PATH,
    imageAlt: meta.image
      ? (typeof meta.imageAlt === "function" ? meta.imageAlt(params) : meta.imageAlt) ?? DEFAULT_IMAGE_ALT
      : DEFAULT_IMAGE_ALT,
    imageSize: OG_IMAGE_SIZE,
    kind: meta.kind ?? (path.startsWith("/app") ? "app" : "auth"),
    path,
    params,
    breadcrumbs: noIndex ? [] : breadcrumbsFor(path, meta.crumb ?? title),
  };
};

// ── Public pages: pre-render list and sitemap ──

export interface PublicPage {
  path: string;
  changefreq: ChangeFreq;
  priority: number;
  sources: string[];
}

/** Every concrete public URL: the static public routes plus one per open job. */
export const listPublicPages = (): PublicPage[] => {
  const pages: PublicPage[] = [];
  for (const { pattern, meta } of COMPILED) {
    const isNoIndex = typeof meta.noIndex === "function" ? false : Boolean(meta.noIndex);
    if (isNoIndex || pattern.startsWith("/app")) continue;
    const base = { changefreq: meta.changefreq ?? "monthly", priority: meta.priority ?? 0.5, sources: meta.sources ?? [] };
    if (pattern === "/careers/:jobId") {
      for (const r of activeRoles()) pages.push({ path: `/careers/${r.id}`, ...base });
    } else if (!pattern.includes(":")) {
      pages.push({ path: pattern, ...base });
    }
  }
  return pages;
};

/**
 * Fixed-path pages that are reachable but not indexed (sign-in, register, …). The build writes
 * them as files too, so they carry noindex before JavaScript runs and need no host rewrites.
 */
export const listShellPages = (): string[] =>
  COMPILED.filter(({ pattern, meta }) => meta.noIndex === true && !pattern.includes(":") && !pattern.startsWith("/app")).map(
    ({ pattern }) => pattern,
  );

/** Absolute URL on the public site. */
export const absoluteUrl = (urlOrPath: string, siteUrl = SITE_URL) =>
  /^https?:\/\//i.test(urlOrPath) ? urlOrPath : `${siteUrl}${urlOrPath.startsWith("/") ? "" : "/"}${urlOrPath}`;
