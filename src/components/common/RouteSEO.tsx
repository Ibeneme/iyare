import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../../store/index";
import SEO from "./SEO";
import { resolveRouteMeta, SITE_NAME } from "../../config/seo";
import { buildStructuredData, plansFromPricing } from "../../config/structuredData";

/**
 * Mount once inside <Router>. Applies config/seo.ts + config/structuredData.ts for whatever URL
 * is showing: title, description, robots, canonical, Open Graph, Twitter and JSON-LD.
 * The build writes the same tags into static HTML for each public page (seoPrerender plugin).
 */
export default function RouteSEO() {
  const { pathname } = useLocation();
  const meta = useMemo(() => resolveRouteMeta(pathname), [pathname]);
  const fullTitle = `${meta.title} | ${SITE_NAME}`;

  // Real plan prices for the pricing pages' Offer data, once the page has loaded them.
  const pricingItems = useSelector((s: RootState) => s.pricing.items);
  const wantsPlans = meta.kind === "pricing" || meta.kind === "plans";
  const plans = useMemo(() => (wantsPlans ? plansFromPricing(pricingItems) : []), [wantsPlans, pricingItems]);

  const structuredData = useMemo(
    () => buildStructuredData(meta, { fullTitle, plans }),
    [meta, fullTitle, plans],
  );

  return (
    <SEO
      title={meta.title}
      description={meta.description}
      keywords={meta.keywords}
      canonical={meta.path}
      ogImage={meta.image}
      ogImageSize={meta.imageSize}
      ogImageAlt={meta.imageAlt}
      ogType={meta.ogType}
      noIndex={meta.noIndex}
      structuredData={structuredData}
    />
  );
}
