import type { Plugin } from "vite";

/** Build-time SEO HTML for each public page plus sitemap.xml. See seoPrerender.mjs. */
export default function seoPrerender(options?: {
  /** Public origin; defaults to VITE_SITE_URL, then src/config/seo.ts. */
  siteUrl?: string;
  /** API origin for plan prices; defaults to SEO_API_URL, then src/lib/baseUrl.ts. */
  apiUrl?: string;
  /** Fetch plan prices for the /pricing Offer data (default true unless SEO_SKIP_PRICING_FETCH=1). */
  fetchPricing?: boolean;
}): Plugin;
