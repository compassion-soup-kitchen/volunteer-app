/**
 * The public pages worth a search engine's time: what robots.txt allows and
 * sitemap.xml lists. A subset of the proxy's public paths - the token-redeeming
 * pages (reset-password, verify-email) and the styleguide are public but not
 * for indexing.
 */
export const PUBLIC_PAGES = [
  "/",
  "/register",
  "/login",
  "/privacy",
  "/support",
  "/copyright",
] as const;

/**
 * The files those pages load: styles, scripts, images and the site icon.
 * Google needs them to draw a page and to show its icon in results, so
 * robots.txt allows them too. They are already public (see the matcher in
 * src/proxy.ts), and none of these prefixes is also a page.
 */
export const PUBLIC_ASSETS = [
  "/_next/static/",
  "/_next/image",
  "/app/",
  "/brand/",
  "/favicon-",
  "/apple-touch-icon.png",
] as const;
