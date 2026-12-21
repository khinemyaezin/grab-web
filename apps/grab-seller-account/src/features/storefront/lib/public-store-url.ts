export function buildPublicStoreUrl(slug: string, storefrontBaseUrl?: string): string {
  const path = `/s/${encodeURIComponent(slug.trim().toLowerCase())}`;
  const origin = storefrontBaseUrl?.trim().replace(/\/$/, "");
  return origin ? `${origin}${path}` : path;
}
