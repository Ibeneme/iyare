/**
 * The exact <head> tags for a page, as data. The browser applies them to the DOM (SEO.tsx);
 * the build serialises them into static HTML (seoPrerender plugin). One list, so what crawlers
 * see before JavaScript runs is identical to what the app writes afterwards.
 */
import { LOCALE, SITE_NAME, TWITTER_HANDLE } from "./seo";

export interface HeadInput {
  fullTitle: string;
  description: string;
  keywords: string[];
  canonicalUrl: string;
  imageUrl: string;
  imageSize: { width: number; height: number } | null;
  imageAlt: string;
  ogType: "website" | "article";
  noIndex: boolean;
}

export type HeadTag =
  | { tag: "title"; text: string }
  | { tag: "meta"; key: "name" | "property"; name: string; content: string }
  | { tag: "link"; rel: string; href: string };

const imageType = (url: string) =>
  /\.png($|\?)/i.test(url) ? "image/png" : /\.webp($|\?)/i.test(url) ? "image/webp" : "image/jpeg";

export const ROBOTS_INDEX = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
export const ROBOTS_NOINDEX = "noindex, nofollow";

export const buildHeadTags = (h: HeadInput): HeadTag[] => {
  const name = (n: string, content: string): HeadTag => ({ tag: "meta", key: "name", name: n, content });
  const prop = (n: string, content: string): HeadTag => ({ tag: "meta", key: "property", name: n, content });
  const tags: HeadTag[] = [
    { tag: "title", text: h.fullTitle },
    name("description", h.description),
    name("keywords", [...new Set(h.keywords)].join(", ")),
    name("robots", h.noIndex ? ROBOTS_NOINDEX : ROBOTS_INDEX),
    name("googlebot", h.noIndex ? ROBOTS_NOINDEX : "index, follow"),
    { tag: "link", rel: "canonical", href: h.canonicalUrl },

    prop("og:type", h.ogType),
    prop("og:site_name", SITE_NAME),
    prop("og:locale", LOCALE),
    prop("og:title", h.fullTitle),
    prop("og:description", h.description),
    prop("og:url", h.canonicalUrl),
    prop("og:image", h.imageUrl),
    prop("og:image:secure_url", h.imageUrl),
    prop("og:image:type", imageType(h.imageUrl)),
  ];
  if (h.imageSize) {
    tags.push(prop("og:image:width", String(h.imageSize.width)), prop("og:image:height", String(h.imageSize.height)));
  }
  tags.push(
    prop("og:image:alt", h.imageAlt),
    // A 1200x630 card: the large preview on X, WhatsApp, LinkedIn, Slack and iMessage.
    name("twitter:card", "summary_large_image"),
    ...(TWITTER_HANDLE ? [name("twitter:site", TWITTER_HANDLE)] : []),
    name("twitter:title", h.fullTitle),
    name("twitter:description", h.description),
    name("twitter:image", h.imageUrl),
    name("twitter:image:alt", h.imageAlt),
  );
  return tags;
};

/** Meta names/properties this module owns (used to strip stale copies before writing). */
export const isManagedMeta = (key: string, name: string) =>
  (key === "property" && name.startsWith("og:")) ||
  (key === "name" &&
    (name.startsWith("twitter:") || ["description", "keywords", "robots", "googlebot"].includes(name)));

const escAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** HTML for the build. JSON-LD is escaped so "</script>" inside data can't end the block early. */
export const serializeHeadTags = (tags: HeadTag[], jsonLd?: object) => {
  const lines = tags.map((t) =>
    t.tag === "title"
      ? `<title>${escText(t.text)}</title>`
      : t.tag === "link"
        ? `<link rel="${escAttr(t.rel)}" href="${escAttr(t.href)}" />`
        : `<meta ${t.key}="${escAttr(t.name)}" content="${escAttr(t.content)}" />`,
  );
  if (jsonLd) {
    const json = JSON.stringify(jsonLd).replace(/</g, "\\u003c");
    lines.push(`<script type="application/ld+json" id="structured-data-json-ld">${json}</script>`);
  }
  return lines.map((l) => `    ${l}`).join("\n");
};
