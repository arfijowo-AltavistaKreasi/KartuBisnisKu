/** Slugs that belong to the app itself and must never become a card address. */
export const RESERVED_SLUGS = new Set<string>([
  "",
  "about",
  "account",
  "admin",
  "akun",
  "api",
  "assets",
  "buat",
  "contoh",
  "dashboard",
  "favicon.ico",
  "favicon.png",
  "llms.txt",
  "login",
  "logout",
  "master",
  "robots.txt",
  "sampelkartubisnisku",
  "sitemap.xml",
  "static",
]);

/** True when the slug is a system path or a file that must not be a card. */
export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(
    String(slug ?? "")
      .trim()
      .toLowerCase(),
  );
}

/** Keeps only the characters a card address may contain. */
export function sanitizeSlug(input: string): string {
  return String(input ?? "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^A-Za-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Turns a profile name into a tidy address, keeping the first letter of each word. */
export function prettySlug(text: string): string {
  const words = String(text ?? "")
    .trim()
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
  if (words.length === 0) return "";
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("-")
    .slice(0, 60);
}

/** Pattern accepted for a card address. */
export const SLUG_PATTERN = /^[A-Za-z0-9-]{1,60}$/;
