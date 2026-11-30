import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { featureForPath, trackFeature, trackPage } from "../lib/analytics";

/** Counts each page the signed-in user opens (batched; see lib/analytics.ts). */
export default function usePageTracking() {
  const { pathname } = useLocation();
  const last = useRef("");
  useEffect(() => {
    if (pathname === last.current) return;
    last.current = pathname;
    trackPage(pathname);
    const f = featureForPath(pathname);
    if (f) trackFeature(f);
  }, [pathname]);
}
