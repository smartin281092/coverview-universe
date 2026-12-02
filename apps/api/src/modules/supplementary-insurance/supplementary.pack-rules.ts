import type {
  SupplementaryCatalog,
  SupplementaryProduct,
} from "@coverview/contracts/supplementary-insurance";
import { fold } from "./supplementary.interpret.js";

// Explicit cross-product conditions in the imported 2027 prerequisites; provenance in README.
// A group means "at least one of these products". Unknown mandatory combinations are not guessed.
export function packRequirements(
  product: SupplementaryProduct,
  catalog: SupplementaryCatalog,
): string[][] | null {
  const keys = (test: (other: SupplementaryProduct) => boolean) =>
    catalog.products
      .filter(
        (other) => other.insurer === product.insurer && other.key !== product.key && test(other),
      )
      .map((other) => other.key);
  const completa = ["swica-completa-top", "swica-completa-forte"];
  const groups: Record<string, string[][]> = {
    "helsana-completa-plus": [["helsana-completa"]],
    "swica-optima": [completa],
    "swica-supplementa": [completa],
    "swica-praevita": [completa],
    "swica-protection-juridique-sante": [[...completa, "swica-hospita"]],
    "css-soins-dentaires": [["css-myflex-ambulatoire", "css-myflex-hospitalisation"]],
    "css-livo-prevention": [keys((other) => other.key.startsWith("css-livo-"))],
    "sanitas-medical-private": [
      keys((other) => ["ambulatory_bundle", "hospital"].includes(other.category)),
    ],
    "sanitas-easy": [
      [
        "sanitas-dental",
        "sanitas-dental-basic",
        "sanitas-desir-d-enfant",
        "sanitas-salary",
        "sanitas-capital-accident",
        "sanitas-capital-maladie",
      ],
    ],
    "sympany-dental": [
      ["sympany-plus", "sympany-premium", "sympany-hospita", "sympany-hospita-flex"],
    ],
    "sympany-capita-accident": [
      ["sympany-plus", "sympany-premium", "sympany-hospita", "sympany-hospita-flex"],
    ],
    "visana-capital-maladie-cdi": [["visana-basic", "visana-hopital"]],
  };
  // Existing-base-only VIVA and the old Denta cannot be assumed suitable for a new selection.
  if (product.key.endsWith("-viva") || product.key === "atupri-denta") return null;
  if (["hospital", "combined", "other"].includes(product.category) && /accident/u.test(product.key))
    return null;
  if (groups[product.key]) return groups[product.key]!;
  const source = fold(product.prerequisites ?? "");
  if (
    /(?:uniquement.{0,80}(?:avec|combinaison)|ne peut.{0,60}(?:combinaison|qu avec)|completa.{0,60}requise|au moins une assurance complementaire active)/u.test(
      source,
    )
  )
    return null;
  return [];
}

export function compatiblePack(products: SupplementaryProduct[]) {
  const has = (key: string) => products.some((product) => product.key === key);
  if (has("swica-completa-top") && has("swica-completa-forte")) return false;
  if (
    has("sanitas-easy") &&
    products.some(
      (product) =>
        product.category === "hospital" ||
        product.key === "sanitas-vital" ||
        product.key === "sanitas-classic",
    )
  )
    return false;
  return new Set(products.map((product) => product.key)).size === products.length;
}
