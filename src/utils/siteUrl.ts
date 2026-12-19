const DEFAULT_SITE_URL = 'https://spectral-engine-chi.vercel.app';

/**
 * Resolves the canonical public origin for metadataBase, OpenGraph, robots.txt, and sitemap.xml.
 * Works out-of-the-box on Vercel preview/production deployments and local builds.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, '');
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    const normalized = vercelProd.startsWith('http') ? vercelProd : `https://${vercelProd}`;
    return normalized.replace(/\/+$/, '');
  }

  const vercelPreview = process.env.VERCEL_URL?.trim();
  if (vercelPreview) {
    const normalized = vercelPreview.startsWith('http') ? vercelPreview : `https://${vercelPreview}`;
    return normalized.replace(/\/+$/, '');
  }

  return DEFAULT_SITE_URL;
}
