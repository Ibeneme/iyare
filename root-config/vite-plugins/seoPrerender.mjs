// @ts-check
/**
 * seoPrerender: build-time SEO HTML for every public page.
 *
 * After `vite build`, writes one HTML file per public URL (from src/config/seo.ts) with that
 * page's own <title>, description, canonical, Open Graph, Twitter Card and JSON-LD, so link
 * previews on WhatsApp, Facebook, X, LinkedIn and iMessage (none of which run JavaScript)
 * show the right page. It also writes sitemap.xml with <lastmod> from git history.
 *
 * The page body is still the normal app shell: React renders the content in the browser,
 * as before, and Google runs that JavaScript. No new dependencies.
 *
 * Options and environment (from the shell or .env files):
 *   VITE_SITE_URL           public origin (default https://www.yareheight.com)
 *   SEO_API_URL             API used to fetch plan prices for /pricing offers (default: src/lib/baseUrl.ts)
 *   SEO_SKIP_PRICING_FETCH  "1" to skip the price fetch (the offers are then added in the browser)
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadEnv } from "vite";

// The same modules the app uses at runtime, so static and live tags never differ.
import { listPublicPages, resolveRouteMeta, absoluteUrl, SITE_NAME, SITE_URL, DEFAULT_IMAGE_ALT } from "../src/config/seo";
import { buildStructuredData, plansFromPricing } from "../src/config/structuredData";
import { buildHeadTags, serializeHeadTags } from "../src/config/headTags";
import { BASE_URL as APP_API_URL } from "../src/lib/baseUrl";

const BEGIN = "<!-- SEO:BEGIN -->";
const END = "<!-- SEO:END -->";

/** Removes the tags we manage from a template that has no SEO markers (fallback). */
const stripManaged = (html) =>
  html
    .replace(/<title>[\s\S]*?<\/title>\s*/i, "")
    .replace(/<meta\s+(?:name|property)="(?:og:[^"]*|twitter:[^"]*|description|keywords|robots|googlebot)"[^>]*>\s*/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, "")
    .replace(/<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/gi, "");

const injectHead = (template, block) => {
  const i = template.indexOf(BEGIN);
  const j = template.indexOf(END);
  if (i !== -1 && j > i) return template.slice(0, i + BEGIN.length) + "\n" + block + "\n    " + template.slice(j);
  return stripManaged(template).replace(/<\/head>/i, `${block}\n  </head>`);
};

const fetchPlans = async (apiUrl, log) => {
  const url = `${apiUrl.replace(/\/+$/, "")}/api/pricing?kind=subscription`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25_000); // the API may be waking from sleep
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = await res.json();
    const plans = plansFromPricing(body?.data ?? body);
    log(`pricing: ${plans.length} plan(s) from ${url}`);
    return plans;
  } catch (e) {
    log(`pricing: skipped (${e?.name === "AbortError" ? "timed out" : e?.message ?? e}); offers will be added in the browser`);
    return [];
  } finally {
    clearTimeout(timer);
  }
};

/** Last commit date (YYYY-MM-DD) touching any of the sources, or null without git history. */
const gitDate = (root, sources) => {
  if (!sources?.length) return null;
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cs", "--", ...sources], { cwd: root, stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : null;
  } catch {
    return null;
  }
};

const xmlEsc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * @param {{ siteUrl?: string; apiUrl?: string; fetchPricing?: boolean }} [options]
 * @returns {import("vite").Plugin}
 */
export default function seoPrerender(options = {}) {
  let outDir = "dist";
  let root = process.cwd();
  /** @type {Record<string, string>} */
  let env = {};
  let logger = { info: (m) => console.log(m), warn: (m) => console.warn(m) };

  return {
    name: "yare-seo-prerender",
    apply: "build",
    configResolved(config) {
      root = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
      env = { ...loadEnv(config.mode, config.envDir || config.root, ""), ...process.env };
      logger = config.logger;
    },
    async closeBundle() {
      const log = (m) => logger.info(`\x1b[32m[seo]\x1b[0m ${m}`);
      const templatePath = path.join(outDir, "index.html");
      if (!existsSync(templatePath)) {
        logger.warn("[seo] dist/index.html not found; skipping pre-render");
        return;
      }
      const template = readFileSync(templatePath, "utf8");
      const siteUrl = (options.siteUrl || env.VITE_SITE_URL || SITE_URL).replace(/\/+$/, "");
      const shouldFetch = options.fetchPricing ?? env.SEO_SKIP_PRICING_FETCH !== "1";
      const plans = shouldFetch ? await fetchPlans(options.apiUrl || env.SEO_API_URL || APP_API_URL, log) : [];

      const pages = listPublicPages();
      const today = new Date().toISOString().slice(0, 10);
      const sitemap = [];

      for (const page of pages) {
        const meta = resolveRouteMeta(page.path);
        const fullTitle = `${meta.title} | ${SITE_NAME}`;
        const canonicalUrl = absoluteUrl(meta.path, siteUrl);
        const tags = buildHeadTags({
          fullTitle,
          description: meta.description,
          keywords: meta.keywords,
          canonicalUrl,
          imageUrl: absoluteUrl(meta.image, siteUrl),
          imageSize: meta.imageSize,
          imageAlt: DEFAULT_IMAGE_ALT,
          ogType: meta.ogType,
          noIndex: meta.noIndex,
        });
        const jsonLd = buildStructuredData(meta, { siteUrl, fullTitle, plans });
        const html = injectHead(template, serializeHeadTags(tags, jsonLd));

        // "/about" is written as about/index.html and about.html so any static host serves it at
        // /about without a redirect to /about/ (the canonical form has no trailing slash).
        if (meta.path === "/") {
          writeFileSync(templatePath, html);
        } else {
          const rel = meta.path.replace(/^\//, "");
          mkdirSync(path.join(outDir, rel), { recursive: true });
          writeFileSync(path.join(outDir, rel, "index.html"), html);
          writeFileSync(path.join(outDir, `${rel}.html`), html);
        }

        sitemap.push(
          `  <url>\n    <loc>${xmlEsc(canonicalUrl)}</loc>\n    <lastmod>${gitDate(root, page.sources) ?? today}</lastmod>\n` +
            `    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority.toFixed(1)}</priority>\n  </url>`,
        );
      }

      writeFileSync(
        path.join(outDir, "sitemap.xml"),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.join("\n")}\n</urlset>\n`,
      );
      log(`pre-rendered ${pages.length} public page(s) and sitemap.xml for ${siteUrl}`);
    },
  };
}
