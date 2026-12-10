import type { MetadataRoute } from "next";
import { siteUrl } from "./site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/automated-lead-follow-up", "/privacy", "/terms"].map((path) => ({
    url: new URL(path, siteUrl).href,
  }));
}
