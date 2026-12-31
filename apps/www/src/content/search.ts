import { editorialFor } from "./editorial";
import { auditCopy } from "./fr/audit";
import { contact } from "./fr/contact";
import { healthCopy } from "./fr/health-insurance";
import { healthTermination } from "./fr/health-termination";
import { hyperionCopy } from "./fr/hyperion";
import { landing } from "./fr/landing";
import { nitro } from "./fr/nitro";
import { pensionSearch } from "./fr/pension-search";
import { supplementaryCopy } from "./fr/supplementary";

// Une URL nouvelle reste fermée tant qu'elle n'est pas retenue ici.
// Le serveur de développement reste fermé même en présence de l'option de production.
export const searchEnabled =
  import.meta.env.PROD &&
  import.meta.env.MODE === "production" &&
  import.meta.env.PUBLIC_SEARCH_INDEXING === "true";

type Page = { title: string; description: string; updatedAt?: string };
const pages = new Map<string, Page>([
  ["/", nitro.seo],
  ["/contact", contact],
  ["/bilan-3e-pilier", landing.seo],
  ["/audit-3e-pilier", auditCopy.seo],
  ["/hyperion-3e-pilier", hyperionCopy.seo],
  ["/retrouver-lpp", pensionSearch.seo],
  ["/comparateur-assurance-maladie-2027", healthCopy],
  ["/comparateur-complementaires-2027", supplementaryCopy.list],
  ["/resiliation-assurance-maladie", healthTermination],
]);

// La sélection explicite est distincte du statut MDX. Aucun brouillon, exemple,
// rapport, guide fiscal ou nouvelle page ne peut se publier via son frontmatter.
for (const slug of ["services", "methode", "sebastien-martin", "benchmark", "glossaire"]) {
  const { data } = editorialFor(slug);
  if (data.fictional || !["page", "person"].includes(data.kind))
    throw new Error("Contenu non publiable : " + slug);
  pages.set("/" + slug, data);
}

export const searchablePages: ReadonlyMap<string, Page> = searchEnabled ? pages : new Map();
export const canIndex = (path: string) => searchablePages.has(path);
