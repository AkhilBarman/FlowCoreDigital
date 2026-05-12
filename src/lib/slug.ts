import { randomBytes } from "crypto";

export function slugify(input: string) {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return base.length ? base : "org";
}

export function uniqueOrgSlug(name: string) {
  return `${slugify(name)}-${randomBytes(3).toString("hex")}`;
}
