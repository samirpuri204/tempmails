import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import manifest from "@/content/blog/manifest.json";
import { STATIC_CONTENT_UPDATED_AT } from "./editorial";

// The journal's published articles as they exist in this repository. The
// database is the primary source (scripts/sync-content.ts mirrors it there),
// but a page must still render when the database is unreachable, the same way
// `getPage` falls back to the static content registry. Only entries whose
// manifest date is already set are treated as published, so a draft can never
// become visible through this path.

type ManifestEntry = {
  slug: string;
  title: string;
  metaTitle: string;
  description: string;
  category: string;
  author: string;
  publishedAt: string | null;
  reviewedAt: string | null;
  sources: { title: string; url: string }[];
  trending: boolean;
  file: string;
};

export type StaticPost = {
  slug: string;
  title: string;
  metaTitle: string | null;
  description: string;
  body: string;
  category: string;
  author: string;
  published: boolean;
  publishedAt: Date | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  sources: { title: string; url: string }[];
  trending: boolean;
};

let cached: StaticPost[] | null = null;

export function staticPosts(): StaticPost[] {
  if (cached) return cached;
  const entries = (manifest as ManifestEntry[])
    .filter((m) => !!m.publishedAt && new Date(m.publishedAt) <= new Date())
    .map((m) => {
      const raw = readFileSync(resolve(process.cwd(), "content/blog", `${m.slug}.md`), "utf8");
      const publishedAt = new Date(m.publishedAt as string);
      return {
        slug: m.slug,
        title: m.title,
        metaTitle: m.metaTitle,
        description: m.description,
        body: raw.replace(/^# .+\n+/, "").trim(),
        category: m.category,
        author: m.author,
        published: true,
        publishedAt,
        reviewedAt: m.reviewedAt ? new Date(m.reviewedAt) : null,
        createdAt: publishedAt,
        updatedAt: STATIC_CONTENT_UPDATED_AT,
        sources: m.sources,
        trending: m.trending,
      };
    })
    .sort((a, b) => b.publishedAt!.getTime() - a.publishedAt!.getTime());
  cached = entries;
  return entries;
}

export function staticPost(slug: string): StaticPost | null {
  return staticPosts().find((p) => p.slug === slug) ?? null;
}
