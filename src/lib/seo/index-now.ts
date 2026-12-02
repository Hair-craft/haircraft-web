/**
 * IndexNow's key (SEO audit, 2026-12-02): the API sends changed product and category
 * addresses to IndexNow with this key, and IndexNow checks it here, at
 * /indexnow-key.txt. The same INDEXNOW_KEY is set on the API and the storefront; unset
 * (or malformed), the file doesn't exist and nothing is sent.
 */
const KEY = /^[A-Za-z0-9-]{8,128}$/;

export function indexNowKey(env: Record<string, string | undefined> = process.env): string | null {
  const key = env.INDEXNOW_KEY?.trim() ?? "";
  return KEY.test(key) ? key : null;
}
