import { business, endSentence } from "@/content/business";
import type { Guide } from "@/content/guides/types";
import { socialName } from "@/lib/info/social";

/**
 * `/llms.txt` (SEO audit, 2026-12-02, GEO): a short Markdown map of the shop for AI
 * assistants and answer engines (the llmstxt.org format): who Hair Craft is, where the
 * categories, guides and policies are, and how to reach the shop. Only public pages and
 * facts the site already shows; built from the live catalogue, so it never goes stale.
 * Pure, so it is unit-tested.
 */
export function llmsText(input: {
  siteUrl: string;
  description: string;
  categories: { name: string; slug: string; description: string | null }[];
  guides: Pick<Guide, "slug" | "title" | "summary">[];
  infoPages: readonly { label: string; href: string }[];
}): string {
  const url = (path: string) => new URL(path, input.siteUrl).toString();
  const line = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim();
  const out: string[] = [
    `# ${business.tradingName}`,
    "",
    `> ${line(input.description)}`,
    "",
    [
      `${business.tradingName} is an online shop in India for 100% human hair: extensions, hair toppers, wigs, hair patches and accessories.`,
      business.legalName ? endSentence(`It is run by ${business.legalName}`) : "",
      "Prices are in Indian rupees and include GST; delivery is within India.",
    ]
      .filter(Boolean)
      .join(" "),
    "",
    "## Shop",
    "",
    `- [All products](${url("/shop")}): every product, with prices, options and stock.`,
    ...input.categories.map((c) => {
      const about = line(c.description);
      return `- [${c.name}](${url(`/shop/${encodeURIComponent(c.slug)}`)})${about ? `: ${about}` : ""}`;
    }),
    "",
    "## Guides",
    "",
    ...input.guides.map(
      (g) => `- [${line(g.title)}](${url(`/guides/${g.slug}`)}): ${line(g.summary)}`,
    ),
    "",
    "## Policies and help",
    "",
    ...input.infoPages.map((p) => `- [${p.label}](${url(p.href)})`),
    "",
    "## Contact",
    "",
    `- Email: ${business.email}`,
    ...(business.phone ? [`- Phone: ${business.phone}`] : []),
    `- Hours: ${business.hours}`,
    ...business.socialProfiles.map((profile) => `- ${socialName(profile)}: ${profile}`),
    "",
  ];
  return out.join("\n");
}
