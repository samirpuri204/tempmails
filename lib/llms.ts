import { articles } from "./content";
import { staticPosts } from "./blog-static";
import { db } from "./db";
import { siteUrl } from "./site-url";
import { SITE_NAME } from "./seo";
import { BRAND } from "./brand";

// Machine-readable summaries of the public site for AI assistants and
// crawlers: /llms.txt is the index (https://llmstxt.org) and /llms-full.txt
// carries every page's full text. Both are generated from the same content
// registry the site renders from, so a page cannot be missing from them.

const CORE = [
  "",
  "how-it-works",
  "faq",
  "temporary-email",
  "disposable-email",
  "anonymous-email",
  "10-minute-mail",
];

const GUIDES = [
  "how-long-does-temp-mail-last",
  "temp-mail-not-receiving-emails",
  "temporary-email-for-verification",
  "temporary-email-for-testing",
  "temporary-email-vs-email-alias",
  "how-to-choose-a-temp-mail-service",
];

const COMPANY = ["about", "company", "contact", "ai-roadmap"];

const POLICIES = ["privacy", "terms", "acceptable-use"];

const SUMMARY =
  "TempMails is a free temporary email service. A visitor gets a private, expiring inbox without signup, reads short-lived messages there, and can copy the address for one-off signups. Inboxes currently start with a 60-minute countdown and can be extended while they are active. The service is operated by an independent founder and funded by display advertising.";

const HOME = {
  title: "Temp mail — free temporary email inbox",
  description:
    "Create a free temp mail address with no signup. Receive temporary emails in a private inbox that expires on a countdown.",
  body:
    "TempMails gives you a temporary email address in one step, with no signup. Your inbox is private to this browser: an access cookie keeps it bound here, and a recovery token is the only way to reopen the same inbox on another device. New inboxes currently start with a 60-minute countdown and can be extended while they are active, up to a maximum lifetime set by the operator. Messages arrive automatically while the inbox is open, and the address stops accepting mail when the countdown ends. Use it for one-off signups, verification codes and downloads you do not want in your everyday mailbox. Do not use it for banking, payments, password recovery or any account you intend to keep.",
  faqs: [] as { question: string; answer: string }[],
};

const pageEntry = (slug: string) => (slug === "" ? HOME : articles[slug]);

type JournalPost = { slug: string; title: string; description: string; publishedAt: Date | null };

async function journalPosts(): Promise<JournalPost[]> {
  try {
    const rows = await db.blogPost.findMany({
      where: { published: true, OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }] },
      select: { slug: true, title: true, description: true, publishedAt: true },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    });
    return rows;
  } catch {
    // Database unreachable: use the published articles in this repository,
    // which are the pages the journal renders during an outage.
    return staticPosts().map((p) => ({
      slug: p.slug,
      title: p.title,
      description: p.description,
      publishedAt: p.publishedAt,
    }));
  }
}

function orderedSlugs(): string[] {
  const known = [...CORE, ...GUIDES];
  const rest = Object.keys(articles).filter((s) => !known.includes(s));
  return [...new Set([...known, ...rest])].filter((s) => s === "" || !!articles[s]);
}

function line(title: string, url: string, description: string): string {
  return `- [${title}](${url}): ${description}`;
}

export async function llmsIndex(): Promise<string> {
  const posts = await journalPosts();
  const out: string[] = [];
  out.push(`# ${SITE_NAME}`);
  out.push("");
  out.push(`> ${SUMMARY}`);
  out.push("");
  out.push(`Operator: ${BRAND.founder}, ${BRAND.country}. Contact: ${BRAND.email}.`);
  out.push("");

  out.push("## Core pages");
  out.push("");
  for (const slug of orderedSlugs().filter((s) => CORE.includes(s))) {
    const p = pageEntry(slug);
    out.push(line(p.title, siteUrl(slug ? `/${slug}` : "/"), p.description));
  }
  out.push("");

  out.push("## Guides");
  out.push("");
  for (const slug of orderedSlugs().filter((s) => GUIDES.includes(s))) {
    const p = articles[slug];
    out.push(line(p.title, siteUrl(`/${slug}`), p.description));
  }
  out.push("");

  out.push("## Journal");
  out.push("");
  out.push(line("The TempMails Journal", siteUrl("/blog"), "Source-checked guides to email privacy, changing provider features, and safer short-term communication."));
  for (const p of posts) {
    out.push(line(p.title, siteUrl(`/blog/${p.slug}`), p.description));
  }
  out.push("");

  out.push("## Company");
  out.push("");
  for (const slug of COMPANY.filter((s) => !!articles[s])) {
    const p = articles[slug];
    out.push(line(p.title, siteUrl(`/${slug}`), p.description));
  }
  out.push("");

  out.push("## Policies");
  out.push("");
  for (const slug of POLICIES.filter((s) => !!articles[s])) {
    const p = articles[slug];
    out.push(line(p.title, siteUrl(`/${slug}`), p.description));
  }
  out.push("");

  out.push("## Optional");
  out.push("");
  out.push(`- [Full text of every page](${siteUrl("/llms-full.txt")}): the complete text of each page in one file`);
  out.push(`- [Sitemap](${siteUrl("/sitemap.xml")}): every indexable URL with its last update date`);
  out.push(`- [robots.txt](${siteUrl("/robots.txt")}): crawl rules`);
  out.push("");

  return out.join("\n");
}

export async function llmsFull(): Promise<string> {
  const posts = await journalPosts();
  const out: string[] = [];
  out.push(`# ${SITE_NAME} — full text`);
  out.push("");
  out.push(`> ${SUMMARY}`);
  out.push("");
  out.push(`Operator: ${BRAND.founder}, ${BRAND.country}. Contact: ${BRAND.email}.`);
  out.push("");
  out.push("This file contains the full text of every public page on the site, in the order they appear in llms.txt.");
  out.push("");

  for (const slug of orderedSlugs()) {
    const p = pageEntry(slug);
    out.push("---");
    out.push("");
    out.push(`# ${p.title}`);
    out.push("");
    out.push(`URL: ${siteUrl(slug ? `/${slug}` : "/")}`);
    out.push("");
    out.push(`Description: ${p.description}`);
    out.push("");
    out.push(p.body.trim());
    out.push("");
    if (p.faqs?.length) {
      out.push("## Questions and answers");
      out.push("");
      for (const f of p.faqs) {
        out.push(`### ${f.question}`);
        out.push("");
        out.push(f.answer);
        out.push("");
      }
    }
  }

  for (const post of posts) {
    const full = staticPosts().find((p) => p.slug === post.slug);
    if (!full) continue;
    out.push("---");
    out.push("");
    out.push(`# ${full.title}`);
    out.push("");
    out.push(`URL: ${siteUrl(`/blog/${full.slug}`)}`);
    out.push("");
    out.push(`Description: ${full.description}`);
    out.push("");
    out.push(`Category: ${full.category}. Published: ${(full.publishedAt ?? full.createdAt).toISOString().slice(0, 10)}.`);
    out.push("");
    out.push(full.body.trim());
    out.push("");
    if (full.sources?.length) {
      out.push("## Sources");
      out.push("");
      for (const s of full.sources) out.push(`- ${s.title}: ${s.url}`);
      out.push("");
    }
  }

  return out.join("\n");
}

export function llmsHeaders(): ResponseInit {
  return {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, must-revalidate",
    },
  };
}
