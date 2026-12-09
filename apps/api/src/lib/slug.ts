import { randomInt } from "node:crypto";

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

// Titles in scripts such as Urdu or Arabic contain no Latin letters, so they fall back to the prefix.
export async function uniqueSlug(
  text: string,
  fallbackPrefix: string,
  exists: (slug: string) => Promise<boolean>,
): Promise<string> {
  const base = slugify(text) || fallbackPrefix;
  if (!(await exists(base))) return base;

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = `${base}-${randomInt(1000, 10000)}`;
    if (!(await exists(candidate))) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}
