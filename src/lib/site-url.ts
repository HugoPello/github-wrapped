/**
 * Absolute base URL of the deployment, used for `metadataBase` so Open Graph
 * and Twitter image URLs resolve to absolute links in social unfurls.
 */
export function getSiteUrl(): URL {
  const explicit = [process.env.SITE_URL, process.env.NEXT_PUBLIC_SITE_URL]
    .map((v) => v?.trim())
    .find(Boolean);
  const vercel = [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL]
    .map((v) => v?.trim())
    .find(Boolean);
  const candidate =
    explicit ?? (vercel ? `https://${vercel}` : `http://localhost:${process.env.PORT?.trim() || "3000"}`);
  try {
    return new URL(candidate);
  } catch {
    return new URL("http://localhost:3000");
  }
}
