import { useEffect } from "react";
import {
  absoluteUrl,
  cleanPath,
  DEFAULT_DESCRIPTION,
  DEFAULT_IMAGE_ALT,
  DEFAULT_KEYWORDS,
  LOGO_PATH,
  OG_IMAGE_PATH,
  OG_IMAGE_SIZE,
  SITE_NAME,
  SITE_SHORT_NAME,
  THEME_COLOR,
} from "../../config/seo";
import { buildHeadTags, isManagedMeta, type HeadTag } from "../../config/headTags";

export interface SEOProps {
  /** Page name. Rendered as "Title | Yare Height Learning Hub"; omit for the bare site name. */
  title?: string;
  description?: string;
  keywords?: string[];
  /** Path ("/pricing") or absolute URL. Defaults to the current path without query/hash. */
  canonical?: string;
  /** Path ("/og/about.png") or absolute URL. Defaults to the 1200x630 /og-image.png card. */
  ogImage?: string;
  /** Pixel size of ogImage; leave unset for a custom image of unknown size. */
  ogImageSize?: { width: number; height: number } | null;
  ogImageAlt?: string;
  ogType?: "website" | "article";
  /** Private or utility pages: adds noindex, nofollow. */
  noIndex?: boolean;
  /** JSON-LD document for this page. */
  structuredData?: object;
}

const JSON_LD_ID = "structured-data-json-ld";

function applyTag(t: HeadTag) {
  if (t.tag === "title") {
    document.title = t.text;
    return;
  }
  if (t.tag === "link") {
    let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${t.rel}"]`);
    if (!el) {
      el = document.createElement("link");
      el.rel = t.rel;
      document.head.appendChild(el);
    }
    el.href = t.href;
    return;
  }
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${t.key}="${t.name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(t.key, t.name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", t.content);
}

/** Removes managed tags this page doesn't set (e.g. og:image:width when switching to an unsized image). */
function removeStale(tags: HeadTag[]) {
  const wanted = new Set(tags.filter((t) => t.tag === "meta").map((t) => (t.tag === "meta" ? `${t.key}:${t.name}` : "")));
  document.head.querySelectorAll<HTMLMetaElement>("meta[name], meta[property]").forEach((el) => {
    const key = el.hasAttribute("property") ? "property" : "name";
    const name = el.getAttribute(key) ?? "";
    if (isManagedMeta(key, name) && !wanted.has(`${key}:${name}`)) el.remove();
  });
}

function setJsonLd(data: object) {
  let el = document.getElementById(JSON_LD_ID) as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = JSON_LD_ID;
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

/**
 * Favicon and app-icon tags. index.html already has the full set; this only fills in anything
 * missing so every page still shows the icon if index.html is ever replaced.
 */
let headAssetsDone = false;
export function ensureHeadAssets() {
  if (headAssetsDone || typeof document === "undefined") return;
  headAssetsDone = true;
  const has = (sel: string) => Boolean(document.head.querySelector(sel));
  const add = (rel: string, href: string, type?: string) => {
    const el = document.createElement("link");
    el.rel = rel;
    el.href = href;
    if (type) el.type = type;
    document.head.appendChild(el);
  };
  const meta = (name: string, content: string) => {
    const el = document.createElement("meta");
    el.name = name;
    el.content = content;
    document.head.appendChild(el);
  };
  if (!has('link[rel="icon"]')) add("icon", LOGO_PATH, "image/png");
  if (!has('link[rel="apple-touch-icon"]')) add("apple-touch-icon", LOGO_PATH);
  if (!has('meta[name="theme-color"]')) meta("theme-color", THEME_COLOR);
  if (!has('meta[name="application-name"]')) meta("application-name", SITE_NAME);
  if (!has('meta[name="apple-mobile-web-app-title"]')) meta("apple-mobile-web-app-title", SITE_SHORT_NAME);
}

/** Writes the document title, meta description, robots, canonical, Open Graph, Twitter and JSON-LD. */
const SEO: React.FC<SEOProps> = ({
  title,
  description = DEFAULT_DESCRIPTION,
  keywords = DEFAULT_KEYWORDS,
  canonical,
  ogImage = OG_IMAGE_PATH,
  ogImageSize,
  ogImageAlt = DEFAULT_IMAGE_ALT,
  ogType = "website",
  noIndex = false,
  structuredData,
}) => {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  const canonicalUrl = absoluteUrl(canonical ?? cleanPath(window.location.pathname));
  const imageUrl = absoluteUrl(ogImage);
  // Size is known for the default card; for any other image it must be passed in.
  const size = ogImageSize !== undefined ? ogImageSize : ogImage === OG_IMAGE_PATH ? OG_IMAGE_SIZE : null;
  const keywordKey = keywords.join("|");
  const jsonKey = structuredData ? JSON.stringify(structuredData) : "";
  const sizeKey = size ? `${size.width}x${size.height}` : "";

  useEffect(() => {
    ensureHeadAssets();
    const tags = buildHeadTags({
      fullTitle,
      description,
      keywords: keywordKey ? keywordKey.split("|") : [],
      canonicalUrl,
      imageUrl,
      imageSize: sizeKey ? { width: Number(sizeKey.split("x")[0]), height: Number(sizeKey.split("x")[1]) } : null,
      imageAlt: ogImageAlt,
      ogType,
      noIndex,
    });
    removeStale(tags);
    tags.forEach(applyTag);
    if (jsonKey) setJsonLd(JSON.parse(jsonKey));
  }, [fullTitle, description, keywordKey, canonicalUrl, imageUrl, sizeKey, ogImageAlt, ogType, noIndex, jsonKey]);

  return null;
};

export default SEO;
