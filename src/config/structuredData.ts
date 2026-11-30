/**
 * schema.org JSON-LD for each page, built as one @graph:
 *
 *   every page   Organization (EducationalOrganization), WebSite, WebPage, BreadcrumbList
 *   /            + FAQPage (from the visible FAQ section)
 *   /subjects    + ItemList of Course (from the subject cards)
 *   /pricing     + Service with an OfferCatalog of the real plans (when prices are known)
 *   /plans       + the same Service / offers
 *   /careers     + ItemList linking to each open role
 *   /careers/:id + JobPosting (Google wants these on the role's own page, not the listing)
 *
 * Only content that is visible on the page is described here. Shared by the browser
 * (RouteSEO) and the build (seoPrerender plugin). Keep it free of React/DOM imports.
 */
import {
  absoluteUrl,
  DEFAULT_DESCRIPTION,
  LANGUAGE,
  LOGO_PATH,
  LOGO_SIZE,
  SITE_NAME,
  SITE_SHORT_NAME,
  SITE_URL,
  type ResolvedMeta,
} from "./seo";
import { CONTACT, SAME_AS } from "./site";
import { FAQS, faqAnswerText } from "../Landing/Home/faqData";
import { SUBJECT_CATEGORIES } from "../Landing/Subjects/subjectCatalog";
import { activeRoles, type Job } from "../Landing/Careers/openRoles";

type Node = Record<string, unknown>;

// ── Pricing → offers ──

export interface PlanOffer {
  name: string;
  description?: string;
  prices: Partial<Record<"NGN" | "USD", number>>;
  durationDays?: number;
}

/** Same filter the pricing page uses: active subscription plans, shortest first. */
export const plansFromPricing = (
  items: Array<{ name?: string; description?: string; isActive?: boolean; kind?: string; durationDays?: number; prices?: Partial<Record<string, number>> }>,
): PlanOffer[] =>
  (Array.isArray(items) ? items : [])
    .filter((p) => p && p.isActive === true && (!p.kind || p.kind === "subscription" || p.kind === "product") && p.name)
    .sort((a, b) => (a.durationDays ?? 0) - (b.durationDays ?? 0))
    .map((p) => ({
      name: String(p.name),
      description: p.description || undefined,
      durationDays: p.durationDays || undefined,
      prices: Object.fromEntries(
        (["NGN", "USD"] as const)
          .filter((c) => typeof p.prices?.[c] === "number" && (p.prices[c] as number) > 0)
          .map((c) => [c, p.prices![c] as number]),
      ),
    }))
    .filter((p) => Object.keys(p.prices).length > 0);

// ── Builders ──

const ids = (site: string) => ({
  org: `${site}/#organization`,
  website: `${site}/#website`,
  logo: `${site}/#logo`,
});

const organization = (site: string): Node => ({
  "@type": "EducationalOrganization",
  "@id": ids(site).org,
  name: SITE_NAME,
  alternateName: SITE_SHORT_NAME,
  url: `${site}/`,
  logo: {
    "@type": "ImageObject",
    "@id": ids(site).logo,
    url: absoluteUrl(LOGO_PATH, site),
    contentUrl: absoluteUrl(LOGO_PATH, site),
    width: LOGO_SIZE.width,
    height: LOGO_SIZE.height,
    caption: SITE_NAME,
  },
  image: { "@id": ids(site).logo },
  description: DEFAULT_DESCRIPTION,
  email: CONTACT.email,
  address: {
    "@type": "PostalAddress",
    addressLocality: CONTACT.city,
    addressRegion: CONTACT.region,
    addressCountry: CONTACT.countryCode,
  },
  sameAs: SAME_AS,
});

const website = (site: string): Node => ({
  "@type": "WebSite",
  "@id": ids(site).website,
  url: `${site}/`,
  name: SITE_NAME,
  alternateName: SITE_SHORT_NAME,
  description: DEFAULT_DESCRIPTION,
  publisher: { "@id": ids(site).org },
  inLanguage: LANGUAGE,
});

const PAGE_TYPE: Partial<Record<ResolvedMeta["kind"], string | string[]>> = {
  home: ["WebPage", "FAQPage"],
  about: "AboutPage",
  subjects: "CollectionPage",
  careers: "CollectionPage",
};

const webPage = (meta: ResolvedMeta, site: string, fullTitle: string): Node => {
  const url = absoluteUrl(meta.path, site);
  const node: Node = {
    "@type": PAGE_TYPE[meta.kind] ?? "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: fullTitle,
    description: meta.description,
    isPartOf: { "@id": ids(site).website },
    inLanguage: LANGUAGE,
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: absoluteUrl(meta.image, site),
      ...(meta.imageSize ?? {}),
    },
  };
  if (meta.kind === "home" || meta.kind === "about") node.about = { "@id": ids(site).org };
  if (meta.breadcrumbs.length > 1) node.breadcrumb = { "@id": `${url}#breadcrumb` };
  if (meta.kind === "home") {
    node.mainEntity = FAQS.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: faqAnswerText(f) },
    }));
  }
  return node;
};

const breadcrumbList = (meta: ResolvedMeta, site: string): Node => ({
  "@type": "BreadcrumbList",
  "@id": `${absoluteUrl(meta.path, site)}#breadcrumb`,
  itemListElement: meta.breadcrumbs.map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: absoluteUrl(path, site),
  })),
});

const courses = (site: string): Node => ({
  "@type": "ItemList",
  "@id": `${site}/subjects#courses`,
  name: "Subjects at Yare Height",
  numberOfItems: SUBJECT_CATEGORIES.length,
  itemListElement: SUBJECT_CATEGORIES.map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "Course",
      "@id": `${site}/subjects#${c.id}`,
      name: c.title,
      description: `${c.description} Includes ${c.items.join(", ")}.`,
      teaches: c.items,
      educationalLevel: "Primary and secondary school",
      inLanguage: "en",
      provider: { "@id": ids(site).org },
      hasCourseInstance: { "@type": "CourseInstance", courseMode: "online" },
    },
  })),
});

const service = (site: string, plans: PlanOffer[]): Node => {
  const node: Node = {
    "@type": "Service",
    "@id": `${site}/pricing#service`,
    name: "Live online classes",
    serviceType: "Online tutoring and exam preparation",
    description: DEFAULT_DESCRIPTION,
    provider: { "@id": ids(site).org },
    areaServed: [{ "@type": "Country", name: "Nigeria" }, "Worldwide"],
    audience: { "@type": "EducationalAudience", educationalRole: "student" },
    url: absoluteUrl("/pricing", site),
  };
  if (plans.length) {
    node.hasOfferCatalog = {
      "@type": "OfferCatalog",
      name: "Subscription plans",
      itemListElement: plans.flatMap((p) =>
        Object.entries(p.prices).map(([currency, price]) => ({
          "@type": "Offer",
          name: p.name,
          ...(p.description ? { description: p.description } : {}),
          price: Number(price).toFixed(2),
          priceCurrency: currency,
          availability: "https://schema.org/InStock",
          category: "Subscription",
          url: absoluteUrl("/pricing", site),
          seller: { "@id": ids(site).org },
          ...(p.durationDays
            ? { eligibleDuration: { "@type": "QuantitativeValue", value: p.durationDays, unitCode: "DAY" } }
            : {}),
        })),
      ),
    };
  }
  return node;
};

const rolesList = (site: string): Node => {
  const roles = activeRoles();
  return {
    "@type": "ItemList",
    "@id": `${site}/careers#roles`,
    name: "Open roles",
    numberOfItems: roles.length,
    itemListElement: roles.map((r, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: r.title,
      url: absoluteUrl(`/careers/${r.id}`, site),
    })),
  };
};

const EMPLOYMENT: Record<Job["type"], string> = { "Full-time": "FULL_TIME", "Part-time": "PART_TIME", Contract: "CONTRACTOR" };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Full description as HTML (Google's preferred format), built only from facts shown on the page. */
export const jobDescriptionHtml = (r: Job) =>
  [
    `<p>${esc(r.description)}</p>`,
    `<p><strong>Team:</strong> ${esc(r.department)}<br/><strong>Location:</strong> ${esc(r.location.label)}<br/>` +
      `<strong>Type:</strong> ${esc(r.type)}</p>`,
    r.perks.length ? `<p><strong>Perks:</strong></p><ul>${r.perks.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : "",
    `<p>Apply by email with your CV and a short note about why you'd like to join ${esc(SITE_NAME)}.</p>`,
  ].join("");

const jobPosting = (r: Job, site: string): Node => {
  const node: Node = {
    "@type": "JobPosting",
    "@id": `${absoluteUrl(`/careers/${r.id}`, site)}#job`,
    title: r.title,
    description: jobDescriptionHtml(r),
    identifier: { "@type": "PropertyValue", name: SITE_NAME, value: r.id },
    datePosted: r.datePosted,
    validThrough: `${r.validThrough}T23:59:59+01:00`,
    employmentType: EMPLOYMENT[r.type],
    hiringOrganization: {
      "@type": "Organization",
      name: SITE_NAME,
      sameAs: `${site}/`,
      logo: absoluteUrl(LOGO_PATH, site),
    },
    industry: "Education",
    url: absoluteUrl(`/careers/${r.id}`, site),
    directApply: false,
  };
  if (r.location.remote) {
    node.jobLocationType = "TELECOMMUTE";
    node.applicantLocationRequirements = (r.location.applicantCountries ?? ["NG"]).map((c) => ({ "@type": "Country", name: c }));
  } else {
    node.jobLocation = {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: r.location.city,
        ...(r.location.region ? { addressRegion: r.location.region } : {}),
        addressCountry: "NG",
      },
    };
  }
  if (r.salary) {
    node.baseSalary = {
      "@type": "MonetaryAmount",
      currency: r.salary.currency,
      value: {
        "@type": "QuantitativeValue",
        minValue: r.salary.min,
        maxValue: r.salary.max,
        unitText: r.salary.per === "year" ? "YEAR" : "MONTH",
      },
    };
  }
  return node;
};

export interface StructuredDataOptions {
  siteUrl?: string;
  /** Full document title (with the site name). */
  fullTitle: string;
  /** Real plans for /pricing and /plans: from the API at build time, or from Redux in the browser. */
  plans?: PlanOffer[];
}

/** The page's complete JSON-LD document. */
export const buildStructuredData = (meta: ResolvedMeta, opts: StructuredDataOptions) => {
  const site = (opts.siteUrl ?? SITE_URL).replace(/\/+$/, "");
  const graph: Node[] = [organization(site), website(site)];
  if (meta.noIndex) return { "@context": "https://schema.org", "@graph": graph };

  graph.push(webPage(meta, site, opts.fullTitle));
  if (meta.breadcrumbs.length > 1) graph.push(breadcrumbList(meta, site));

  switch (meta.kind) {
    case "subjects":
      graph.push(courses(site));
      break;
    case "pricing":
    case "plans":
      graph.push(service(site, opts.plans ?? []));
      break;
    case "careers":
      graph.push(rolesList(site));
      break;
    case "careerRole": {
      const role = activeRoles().find((r) => r.id === meta.params.jobId);
      if (role) graph.push(jobPosting(role, site));
      break;
    }
  }
  return { "@context": "https://schema.org", "@graph": graph };
};
