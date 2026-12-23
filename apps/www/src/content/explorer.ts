import { acquisition as copy, journeys, plannedPages } from "./fr/acquisition";
import { content } from "./fr/interface";
import { readableEditorialPaths } from "./editorial";
import { healthCopy } from "./fr/health-insurance";
import { hyperionCopy } from "./fr/hyperion";
import { supplementaryCopy } from "./fr/supplementary";

const status = (slug: string) =>
  readableEditorialPaths.has(slug) && !["contact", "retire", "miles"].includes(slug)
    ? copy.readable
    : copy.coming;

export const explorerGroups = [
  {
    ...copy.explorer.sections.understand,
    label: copy.explorer.understand,
    links: [
      { href: "/", label: content.home, status: copy.readable },
      { href: "/overview", label: copy.overview, status: copy.readable },
      { href: "/methode", label: copy.method, status: copy.readable },
      { href: "/sebastien-martin", label: copy.founder, status: copy.readable },
      ...plannedPages
        .filter((page) => page.group === "understand")
        .map((page) => ({
          href: `/${page.slug}`,
          label: page.label,
          status: status(page.slug),
        })),
      ...copy.editorialLinks.map((link) => ({ ...link, status: copy.readable })),
    ],
  },
  {
    ...copy.explorer.sections.tools,
    label: copy.explorer.tools,
    links: [
      { href: "/hyperion-3e-pilier", label: hyperionCopy.explorerLabel, status: copy.readable },
      { href: "/bilan-3e-pilier#simuler", label: copy.savingsTool, status: copy.freeTool },
      { href: "/bilan-3e-pilier#inflation", label: copy.inflationTool, status: copy.freeTool },
      {
        href: "/comparateur-assurance-maladie-2027",
        label: `${healthCopy.toolName} 2027`,
        status: copy.freeTool,
      },
      {
        href: "/comparateur-complementaires-2027",
        label: supplementaryCopy.explorerLabel,
        status: copy.freeTool,
      },
      ...journeys.map((page) => ({ href: `/${page.slug}`, label: page.label, status: copy.guide })),
      ...plannedPages
        .filter((page) => page.group === "tools")
        .map((page) => ({
          href: `/${page.slug}`,
          label: page.label,
          status: "ownPage" in page ? copy.freeSearch : copy.coming,
        })),
    ],
  },
  {
    ...copy.explorer.sections.spaces,
    label: copy.explorer.spaces,
    links: [
      { href: "/account", label: copy.explorer.wallet, status: copy.explorer.accountStatus },
      ...plannedPages
        .filter((page) => page.group === "spaces")
        .map((page) => ({
          href: `/${page.slug}`,
          label: page.label,
          status: copy.coming,
        })),
    ],
  },
];
