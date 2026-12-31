import { searchablePages, searchEnabled } from "./search";

const origin = "https://coverview.ch";
const pages = [...searchablePages];
const urls = pages.map(
  ([path, { updatedAt }]) =>
    `<url><loc>${origin}${path}</loc>${updatedAt ? `<lastmod>${updatedAt}</lastmod>` : ""}</url>`,
);
const links = pages.map(
  ([path, { title, description }]) => `- [${title}](${origin}${path}) — ${description}`,
);
const robots = [
  "User-agent: *",
  "Allow: /",
  "Disallow: /_preview/",
  "Disallow: /__editor/",
  "",
  "User-agent: GPTBot",
  "User-agent: Google-Extended",
  "User-agent: Applebot-Extended",
  "User-agent: CCBot",
  "User-agent: ClaudeBot",
  "Disallow: /",
  "",
  `Sitemap: ${origin}/sitemap.xml`,
  "",
];

export const discovery = {
  robots: searchEnabled ? robots.join("\n") : "User-agent: *\nDisallow: /\n",
  sitemap: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
  // Les pages de service ne sont pas des publications datées.
  feed: `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>CoverView</title><link>${origin}/</link><description>Articles de CoverView sur les assurances et la prévoyance en Suisse.</description></channel></rss>`,
  llms: searchEnabled
    ? `# CoverView\n\n> Courtier en assurances et prévoyance à Genève, Suisse.\n\n## Services et ressources\n\n${links.join("\n")}\n`
    : "# CoverView\n\nPréversion locale non indexable.\n",
};
