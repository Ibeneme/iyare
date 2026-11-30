import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import seoPrerender from "./vite-plugins/seoPrerender.mjs";

// If your existing vite.config.ts has more than this (aliases, a dev proxy, the SWC React plugin,
// etc.), keep yours and just add the two seoPrerender lines: the import above and the plugin below.
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Must run last: rewrites dist/index.html and writes a static HTML file per public page
    // (titles, descriptions, Open Graph, Twitter Card, JSON-LD) plus dist/sitemap.xml.
    seoPrerender(),
  ],
});
